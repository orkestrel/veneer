import type {
	ComponentContext,
	VeneerProjectionEntry,
	VeneerIntakeBatch,
	VeneerIntakeEventMap,
	VeneerIntakeInterface,
	VeneerIntakeIssue,
	VeneerIntakeOptions,
	VeneerIntakeSnapshot,
} from './types.js'
import {
	andOf,
	attempt,
	boundsOf,
	groupOption,
	isRecord,
	isSafeInteger,
	isString,
	optionalOption,
	pickDefined,
	resolveOptions,
} from '@orkestrel/contract'
import { ATTRIBUTE_NAMES, VeneerError } from '@src/core'
import { VENEER_INTAKE_EVENTS } from './constants.js'
import {
	auditIntakeFiles,
	bindEventMap,
	buildVeneerError,
	emitVeneerEvent,
	hasIntakeFiles,
	matchesDisabledCommand,
	matchesEditableTarget,
	projectVeneerProperty,
	readIntakeInput,
	readIntakeMarkup,
	readIntakePayload,
	readIntakeSnapshot,
	restoreVeneerProperties,
} from './helpers.js'
import { isComponentHooks, isRealmDragEvent, isRealmElement, isRealmNode } from './validators.js'

/**
 * Owns atomic file admission from a contained native input, external file and folder drops, and file pastes.
 * @remarks
 * The paste listener stands on the host, so a paste reaches it only while focus is inside the host. A paste with plain text into a text field or an editable region stays with that field.
 */
export class VeneerIntake implements VeneerIntakeInterface {
	static #command = '--browse'
	static #inputs = new WeakMap<HTMLInputElement, VeneerIntake>()
	static #hosts = new WeakMap<EventTarget, VeneerIntake>()
	#element: HTMLElement
	#input: HTMLInputElement
	#context: ComponentContext<VeneerIntakeInterface>
	#limit: { readonly size?: number; readonly count?: number }
	#lifetime = new AbortController()
	#unbind: (() => void) | undefined
	#projections: readonly VeneerProjectionEntry[] = []
	// Retains unmatched file-drag entries across nested targets; neither the DOM nor the platform exposes that count.
	#depth = 0
	#busy = false

	/**
	 * Borrows the file input that the marker names and binds its admission lifetime.
	 * @param element - Host whose `data-vn-intake` holds the id of a native file input inside it.
	 * @param context - Component registry ownership.
	 * @param options - Metadata limits and hooks. Each `limit` leaf resolves the host's `data-vn-limit-size` and `data-vn-limit-count`, then this record, the last winning; a plugin lays the host's markup over its own record before it constructs.
	 * @throws Thrown for a marker that names no file input of the host with code INTAKE_INPUT, an input another live intake owns with code INTAKE_OWNER, or an invalid limit with code INTAKE_OPTIONS: VeneerError.
	 */
	constructor(
		element: HTMLElement,
		context: ComponentContext<VeneerIntakeInterface>,
		options: VeneerIntakeOptions = {},
	) {
		const realm = element.ownerDocument.defaultView ?? window
		const input = readIntakeInput(element)
		if (input?.type !== 'file')
			throw new VeneerError('The intake marker must hold the id of a file input inside the host', {
				code: 'INTAKE_INPUT',
			})
		const incumbent = VeneerIntake.#inputs.get(input)
		if (incumbent && !incumbent.destroyed)
			throw new VeneerError('The native input already has a live intake owner', {
				code: 'INTAKE_OWNER',
			})
		const resolved = resolveOptions(
			{
				...pickDefined(options),
				// A limit of another form passes through, so the check of the options refuses it.
				limit:
					options.limit === undefined || isRecord(options.limit)
						? { ...readIntakeMarkup(element), ...pickDefined(options.limit) }
						: options.limit,
			},
			{
				limit: groupOption({
					size: optionalOption(andOf(isSafeInteger, boundsOf(0)), {
						limit: 'a nonnegative safe integer',
					}),
					count: optionalOption(andOf(isSafeInteger, boundsOf(1)), {
						limit: 'a positive safe integer',
					}),
				}),
				on: optionalOption(isComponentHooks<VeneerIntakeEventMap>),
			},
			{ refuse: (fault) => buildVeneerError(fault, 'VeneerIntake', 'INTAKE_OPTIONS') },
		)
		const owner = VeneerIntake.#inputs.get(input)
		if (owner && !owner.destroyed)
			throw new VeneerError('The native input already has a live intake owner', {
				code: 'INTAKE_OWNER',
			})
		this.#element = element
		this.#input = input
		this.#context = context
		this.#limit = resolved.limit
		try {
			context.own(this)
			VeneerIntake.#inputs.set(input, this)
			VeneerIntake.#hosts.set(element, this)
			this.#unbind = bindEventMap(element, VENEER_INTAKE_EVENTS, resolved.on, (fault) =>
				buildVeneerError(fault, 'VeneerIntake', 'INTAKE_OPTIONS'),
			)
			const listenerOptions = { signal: this.#lifetime.signal }
			element.addEventListener('command', (event) => this.#invoke(event), listenerOptions)
			input.addEventListener('change', () => this.#change(), listenerOptions)
			for (const name of ['dragenter', 'dragover', 'dragleave', 'drop'])
				element.addEventListener(name, (event) => this.#drag(event), listenerOptions)
			element.addEventListener('paste', (event) => this.#paste(event), listenerOptions)
			element.ownerDocument.addEventListener('drop', () => this.#clear(), {
				...listenerOptions,
				capture: true,
			})
			element.ownerDocument.addEventListener(
				'dragleave',
				(event) => {
					if (
						event.target === element.ownerDocument ||
						event.target === element.ownerDocument.documentElement ||
						(event.target === element.ownerDocument.body &&
							event.relatedTarget === null &&
							(event.clientX <= 0 ||
								event.clientY <= 0 ||
								event.clientX >= realm.innerWidth ||
								event.clientY >= realm.innerHeight))
					)
						this.#clear()
				},
				listenerOptions,
			)
			element.ownerDocument.addEventListener(
				'keydown',
				(event) => {
					if (event.key === 'Escape' && !event.defaultPrevented && !event.isComposing) this.#clear()
				},
				listenerOptions,
			)
			element.ownerDocument.addEventListener(
				'visibilitychange',
				() => {
					if (element.ownerDocument.hidden) this.#clear()
				},
				listenerOptions,
			)
			realm.addEventListener('blur', () => this.#clear(), listenerOptions)
		} catch (error) {
			attempt(() => this.destroy())
			throw error
		}
	}

	/** Returns the intake host. */
	get element(): HTMLElement {
		return this.#element
	}
	/** Returns the borrowed native file input. */
	get input(): HTMLInputElement {
		return this.#input
	}
	/** Reports whether teardown ran. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}
	/** Reports an owned file drag over the host. */
	get over(): boolean {
		return this.#depth > 0
	}

	/** Releases listeners, projected hover, registry, and input ownership without clearing selection. */
	destroy(): void {
		if (this.destroyed) return
		this.#lifetime.abort()
		this.#depth = 0
		restoreVeneerProperties(this.#projections)
		this.#projections = []
		this.#unbind?.()
		if (VeneerIntake.#inputs.get(this.#input) === this) VeneerIntake.#inputs.delete(this.#input)
		if (VeneerIntake.#hosts.get(this.#element) === this) VeneerIntake.#hosts.delete(this.#element)
		this.#context.release(this)
	}

	#connected(): boolean {
		return (
			!this.destroyed &&
			VeneerIntake.#inputs.get(this.#input) === this &&
			this.#element.isConnected &&
			this.#input.isConnected &&
			this.#element.contains(this.#input)
		)
	}

	#disabled(drop: boolean): boolean {
		return (
			this.#input.matches(':disabled') ||
			(drop && this.#element.getAttribute('aria-disabled') === 'true')
		)
	}

	#available(drop: boolean): boolean {
		return this.#connected() && !this.#disabled(drop)
	}

	#refuse(files: readonly File[], by: VeneerIntakeBatch['by']): void {
		this.#busy = true
		try {
			const issues: readonly VeneerIntakeIssue[] = Object.freeze([
				Object.freeze({ reason: 'disabled' }),
			])
			emitVeneerEvent(
				this.#element,
				VENEER_INTAKE_EVENTS.refuse,
				Object.freeze({ files, by, issues }),
				false,
			)
		} finally {
			this.#busy = false
		}
	}

	#fieldsets(node: Element | null): readonly HTMLFieldSetElement[] {
		const fieldset = node?.closest('fieldset') ?? null
		return fieldset ? [fieldset, ...this.#fieldsets(fieldset.parentElement)] : []
	}

	#shut(records: readonly MutationRecord[]): boolean {
		return (
			this.#disabled(true) ||
			records.some(
				({ attributeName, oldValue, target }) =>
					(target === this.#element && attributeName === 'aria-disabled' && oldValue === 'true') ||
					(attributeName === 'disabled' &&
						oldValue !== null &&
						(target === this.#input ||
							(isRealmElement(target) &&
								!target.querySelector(':scope > legend')?.contains(this.#input)))),
			)
		)
	}

	#halted(off: AbortController, watch: MutationObserver): boolean {
		if (!this.#connected()) {
			if (!off.signal.aborted) off.abort('disconnected')
			return true
		}
		if (!off.signal.aborted && this.#shut(watch.takeRecords())) off.abort('disabled')
		return off.signal.aborted
	}

	#invoke(event: Event): void {
		if (matchesDisabledCommand(event)) return
		const command = 'command' in event && isString(event.command) ? event.command : ''
		if (command === VeneerIntake.#command && this.#available(false)) this.#input.click()
	}

	#change(): void {
		if (this.destroyed || this.#busy) return
		const snapshot = this.#constrain()
		const files = Object.freeze(Array.from(this.#input.files ?? []))
		if (files.length === 0) return
		this.#input.value = ''
		if (!this.#connected()) return
		// A chooser opened before the input was disabled returns its files afterwards.
		if (snapshot.disabled) {
			this.#refuse(files, 'picker')
			return
		}
		this.#admit(Object.freeze({ files, by: 'picker' }), snapshot, [])
	}

	#owner(event: Event): VeneerIntake | undefined {
		return event
			.composedPath()
			.map((target) => VeneerIntake.#hosts.get(target))
			.find((candidate) => candidate && !candidate.destroyed)
	}

	#drag(event: Event): void {
		if (this.destroyed) return
		if (!isRealmDragEvent(event) || event.dataTransfer === null) return
		if (this.#owner(event) !== this || !hasIntakeFiles(event.dataTransfer)) return
		if (event.type === 'dragleave') {
			this.#depth =
				isRealmNode(event.relatedTarget) && !this.#element.contains(event.relatedTarget)
					? 0
					: Math.max(0, this.#depth - 1)
			if (!this.over) this.#clear()
			return
		}
		event.preventDefault()
		if (event.type === 'drop') {
			this.#clear()
			this.#take(event.dataTransfer, 'drop')
		} else if (this.#available(true)) {
			if (event.type === 'dragenter') this.#depth++
			else if (!this.over) this.#depth = 1
			this.#projections = projectVeneerProperty(
				this.#projections,
				this.#element,
				ATTRIBUTE_NAMES.veneer.intake.over,
				'',
				'attribute',
			)
		} else this.#clear()
	}

	#paste(event: Event): void {
		const realm = this.#element.ownerDocument.defaultView ?? window
		if (
			this.destroyed ||
			event.defaultPrevented ||
			!(event instanceof realm.ClipboardEvent) ||
			event.clipboardData === null
		)
			return
		if (this.#owner(event) !== this || !hasIntakeFiles(event.clipboardData)) return
		// A picture copied from a page carries markup and no plain text, so plain text alone marks words.
		if (matchesEditableTarget(event.target) && event.clipboardData.getData('text/plain') !== '')
			return
		if (!this.#connected()) return
		event.preventDefault()
		this.#take(event.clipboardData, 'paste')
	}

	#take(transfer: DataTransfer, by: 'drop' | 'paste'): void {
		if (this.#busy || !this.#connected()) return
		const snapshot = this.#constrain()
		const payload = readIntakePayload(transfer)
		const entries = Array.from(transfer.items)
			.filter((item) => item.kind === 'file')
			.map((item) => item.webkitGetAsEntry())
		if (snapshot.disabled || this.#disabled(true)) {
			const files = Object.freeze(
				payload.files.filter(
					(_file, index) => !this.#isFolder(entries[payload.positions[index] ?? index] ?? null),
				),
			)
			this.#refuse(files, by)
			return
		}
		if (!entries.some((entry) => this.#isFolder(entry))) {
			this.#admit(
				Object.freeze({ files: payload.files, by }),
				snapshot,
				payload.issues,
				payload.positions,
			)
			return
		}
		// The browser empties the transfer after this event, so every entry is taken here.
		const cargo = entries.map((entry, index) =>
			this.#isFolder(entry) ? entry : (payload.files[payload.positions.indexOf(index)] ?? null),
		)
		if (this.#input.webkitdirectory) void this.#unpack(cargo, snapshot, by)
		else
			this.#deliver(
				cargo.map((entry) => (this.#isFolder(entry) ? null : entry)),
				snapshot,
				by,
			)
	}

	// A folder field hands over many files without `multiple`, so its batches carry no single-file bound.
	#constrain(): VeneerIntakeSnapshot {
		const snapshot = readIntakeSnapshot(this.#input, this.#limit)
		return this.#input.webkitdirectory ? Object.freeze({ ...snapshot, multiple: true }) : snapshot
	}

	#isFolder(entry: File | FileSystemEntry | null): entry is FileSystemDirectoryEntry {
		return entry !== null && 'isDirectory' in entry && entry.isDirectory
	}

	#isDocument(entry: FileSystemEntry): entry is FileSystemFileEntry {
		return entry.isFile
	}

	// Reads each dropped or pasted folder in place, under the constraints that stood at the event.
	async #unpack(
		cargo: ReadonlyArray<File | FileSystemDirectoryEntry | null>,
		snapshot: VeneerIntakeSnapshot,
		by: 'drop' | 'paste',
	): Promise<void> {
		if (!this.#connected()) return
		const realm = this.#element.ownerDocument.defaultView ?? window
		const off = new AbortController()
		const watch = new realm.MutationObserver((records) => {
			if (!off.signal.aborted && this.#shut(records)) off.abort('disabled')
		})
		const targets = new Set<Element>([this.#input, ...this.#fieldsets(this.#input)])
		watch.observe(this.#element, {
			attributes: true,
			attributeFilter: targets.has(this.#element)
				? ['aria-disabled', 'disabled']
				: ['aria-disabled'],
			attributeOldValue: true,
		})
		for (const target of targets)
			if (target !== this.#element)
				watch.observe(target, {
					attributes: true,
					attributeFilter: ['disabled'],
					attributeOldValue: true,
				})
		try {
			const parts: Array<ReadonlyArray<File | null>> = []
			for (const entry of cargo) {
				if (this.#halted(off, watch)) break
				parts.push(this.#isFolder(entry) ? await this.#walk(entry, off, watch) : [entry])
			}
			if (this.#halted(off, watch) || snapshot.disabled) {
				if (this.#connected() && off.signal.reason !== 'disconnected')
					this.#refuse(Object.freeze(parts.flat().filter((file) => file !== null)), by)
				return
			}
			this.#deliver(parts.flat(), snapshot, by)
		} finally {
			watch.disconnect()
		}
	}

	// Lists the files of a folder at every depth in name order, with null for each entry it cannot read.
	async #walk(
		folder: FileSystemDirectoryEntry,
		off: AbortController,
		watch: MutationObserver,
	): Promise<ReadonlyArray<File | null>> {
		if (this.#halted(off, watch)) return []
		const entries = await this.#list(folder.createReader(), off, watch)
		if (this.#halted(off, watch)) return []
		if (entries === null) return [null]
		const parts: Array<ReadonlyArray<File | null>> = []
		for (const entry of entries.toSorted((left, right) => (left.name < right.name ? -1 : 1))) {
			if (this.#halted(off, watch)) break
			if (this.#isFolder(entry)) parts.push(await this.#walk(entry, off, watch))
			else {
				const opened = this.#isDocument(entry) ? await this.#open(entry) : null
				if (this.#halted(off, watch)) break
				parts.push([opened])
			}
		}
		return parts.flat()
	}

	// The browser lists a folder in parts and marks its end with an empty one.
	async #list(
		reader: FileSystemDirectoryReader,
		off: AbortController,
		watch: MutationObserver,
	): Promise<readonly FileSystemEntry[] | null> {
		if (this.#halted(off, watch)) return null
		const part = await new Promise<readonly FileSystemEntry[] | null>((resolve) =>
			reader.readEntries(resolve, () => resolve(null)),
		)
		if (this.#halted(off, watch) || part === null || part.length === 0) return part
		const rest = await this.#list(reader, off, watch)
		return rest === null ? null : [...part, ...rest]
	}

	#open(entry: FileSystemFileEntry): Promise<File | null> {
		return new Promise((resolve) => entry.file(resolve, () => resolve(null)))
	}

	// Admits a transfer that held a folder, where null stands at the position of an entry it cannot read.
	#deliver(
		entries: ReadonlyArray<File | null>,
		snapshot: VeneerIntakeSnapshot,
		by: 'drop' | 'paste',
	): void {
		const files = Object.freeze(entries.filter((entry) => entry !== null))
		const issues: readonly VeneerIntakeIssue[] =
			entries.length === 0
				? [Object.freeze({ reason: 'unreadable' })]
				: entries.flatMap((entry, index) =>
						entry === null ? [Object.freeze({ reason: 'unreadable' as const, index })] : [],
					)
		this.#admit(
			Object.freeze({ files, by }),
			snapshot,
			issues,
			entries.flatMap((entry, index) => (entry === null ? [] : [index])),
		)
	}

	#admit(
		batch: VeneerIntakeBatch,
		snapshot: VeneerIntakeSnapshot,
		unreadable: readonly VeneerIntakeIssue[],
		positions?: readonly number[],
	): void {
		if (snapshot.disabled || !this.#available(batch.by !== 'picker')) return
		this.#busy = true
		try {
			const validation = auditIntakeFiles(batch.files, snapshot).map((issue) =>
				issue.index === undefined || positions === undefined
					? issue
					: Object.freeze({ ...issue, index: positions[issue.index] ?? issue.index }),
			)
			const count = snapshot.multiple ? snapshot.count : Math.min(1, snapshot.count ?? 1)
			const length =
				batch.files.length + unreadable.filter((issue) => issue.index !== undefined).length
			const countIssues: readonly VeneerIntakeIssue[] =
				count !== undefined &&
				length > count &&
				!validation.some((issue) => issue.reason === 'count')
					? [Object.freeze({ reason: 'count' })]
					: []
			const all = [...validation, ...unreadable]
			const issues = Object.freeze([
				...countIssues,
				...all.filter((issue) => issue.index === undefined),
				...all
					.filter((issue) => issue.index !== undefined)
					.sort((left, right) => (left.index ?? 0) - (right.index ?? 0)),
			])
			if (issues.length > 0) {
				emitVeneerEvent(this.#element, VENEER_INTAKE_EVENTS.refuse, { ...batch, issues }, false)
				return
			}
			if (
				emitVeneerEvent(this.#element, VENEER_INTAKE_EVENTS.intake, batch, true).defaultPrevented ||
				!this.#available(batch.by !== 'picker')
			)
				return
			emitVeneerEvent(this.#element, VENEER_INTAKE_EVENTS.accept, batch, false)
		} finally {
			this.#busy = false
		}
	}

	#clear(): void {
		if (this.destroyed || this.#projections.length === 0) return
		this.#depth = 0
		this.#projections = projectVeneerProperty(
			this.#projections,
			this.#element,
			ATTRIBUTE_NAMES.veneer.intake.over,
			null,
			'attribute',
		)
	}
}

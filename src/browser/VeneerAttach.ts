import type {
	ComponentContext,
	VeneerAttachInterface,
	VeneerAttachRefusal,
	VeneerAttachOptions,
	VeneerIntakeBatch,
	VeneerIntakeEventMap,
	VeneerIntakeInterface,
	VeneerAttachEventMap,
	VeneerAttachDescribeHandler,
	VeneerAttachRenderHandler,
} from './types.js'
import {
	attempt,
	optionalOption,
	resolveOptions,
	pickDefined,
	andOf,
	boundsOf,
	defaultOption,
	isSafeInteger,
} from '@orkestrel/contract'
import { ATTRIBUTE_NAMES, CLASS_NAMES, VeneerError } from '@src/core'
import { VENEER_ATTACH_EVENTS, VENEER_INTAKE_EVENTS } from './constants.js'
import {
	bindEventMap,
	collectCommandButtons,
	describeAttachFile,
	emitVeneerEvent,
	executeCleanup,
	matchesAttachFiles,
	placeNode,
	readAttachMarkup,
	resolveCollaborator,
	returnFocus,
	writeAttachFiles,
	buildVeneerError,
} from './helpers.js'
import {
	isHTMLUListElement,
	isRealmDocument,
	isRealmDocumentFragment,
	isRealmElement,
	isComponentHooks,
	isComponentHandler,
} from './validators.js'
import { VeneerIntake } from './VeneerIntake.js'

/** Owns a retained file selection that keeps an intake's accepted files in its native input across picker visits. */
export class VeneerAttach implements VeneerAttachInterface {
	#element: HTMLElement
	#context: ComponentContext<VeneerAttachInterface>
	#intake: VeneerIntakeInterface
	#owned: boolean
	#list: HTMLUListElement
	#options: VeneerAttachOptions & Required<Pick<VeneerAttachOptions, 'describe'>>
	#lifetime = new AbortController()
	#observer: MutationObserver | undefined
	#unbind: (() => void) | undefined
	#subscription: (() => void) | undefined
	#files: readonly File[] = Object.freeze([])
	#rows: ReadonlyArray<readonly [File, HTMLLIElement, HTMLButtonElement]> = []
	#resets: readonly Event[] = []
	readonly #rereads = new Set<ReturnType<typeof setTimeout>>()
	// Holds the files a prevented reset left in the input where they differ from the list.
	#returned: readonly File[] | undefined

	/**
	 * Validates the host, borrows or constructs its intake, and adopts the input's current files.
	 * @param element - Host that carries `data-vn-attach` beside its `data-vn-intake` marker and holds one empty `ul[data-vn-files]`.
	 * @param context - Component registry ownership.
	 * @param intakes - Intake registry ownership, which supplies the host's live intake or registers the one the selection constructs from the marker's input.
	 * @param options - Retained limit, row content, removal label, and hooks. The `limit` resolves the host's `data-vn-limit`, then this record, the last winning; a plugin lays the host's markup over its own record before it constructs.
	 * @throws Thrown for a host without both markers or without exactly one empty `ul[data-vn-files]`: VeneerError with code ATTACH_ANATOMY.
	 * @throws Thrown for a limit, from options or `data-vn-limit`, that is not a positive safe integer: VeneerError with code ATTACH_OPTIONS.
	 * @throws Thrown when no live intake exists and the marker names no native input: VeneerError with code INTAKE_INPUT; the intake's own construction errors pass through. Partial work is rolled back.
	 */
	constructor(
		element: HTMLElement,
		context: ComponentContext<VeneerAttachInterface>,
		intakes: ComponentContext<VeneerIntakeInterface>,
		options: VeneerAttachOptions = {},
	) {
		const names = ATTRIBUTE_NAMES.veneer.attach
		const lists = element.querySelectorAll(`[${names.files}]`)
		const list = lists[0]
		if (
			!element.hasAttribute(names.host) ||
			!element.hasAttribute(ATTRIBUTE_NAMES.veneer.intake.host) ||
			lists.length !== 1 ||
			!isHTMLUListElement(list) ||
			list.children.length !== 0 ||
			list.textContent.trim() !== ''
		)
			throw new VeneerError(
				`Attach requires a ${ATTRIBUTE_NAMES.veneer.intake.host} host with ${names.host} and one empty ul[${names.files}]`,
				{ code: 'ATTACH_ANATOMY' },
			)
		const resolved = resolveOptions(
			{ ...readAttachMarkup(element), ...pickDefined(options) },
			{
				limit: optionalOption(andOf(isSafeInteger, boundsOf(1)), {
					limit: 'a positive safe integer',
				}),
				render: optionalOption(isComponentHandler<VeneerAttachRenderHandler>),
				describe: defaultOption(
					isComponentHandler<VeneerAttachDescribeHandler>,
					describeAttachFile,
				),
				on: optionalOption(isComponentHooks<VeneerAttachEventMap>),
			},
			{ refuse: (fault) => buildVeneerError(fault, 'VeneerAttach', 'ATTACH_OPTIONS') },
		)
		const intake = resolveCollaborator(
			element,
			intakes,
			(supplied) => new VeneerIntake(element, supplied),
		)
		this.#element = element
		this.#context = context
		this.#intake = intake.component
		this.#owned = intake.owned
		this.#list = list
		this.#options = resolved
		try {
			context.own(this)
			this.#unbind = bindEventMap(element, VENEER_ATTACH_EVENTS, resolved.on, (fault) =>
				buildVeneerError(fault, 'VeneerAttach', 'ATTACH_OPTIONS'),
			)
			this.#subscription = bindEventMap<VeneerIntakeEventMap>(element, VENEER_INTAKE_EVENTS, {
				accept: (event) => this.#accept(event),
			})
			const input = this.#intake.input
			const listenerOptions = { signal: this.#lifetime.signal }
			element.addEventListener(
				'change',
				(event) => {
					if (event.target === input) this.#change()
				},
				listenerOptions,
			)
			list.addEventListener('click', (event) => this.#click(event), listenerOptions)
			element.ownerDocument.addEventListener('reset', (event) => this.#reset(event), {
				...listenerOptions,
				capture: true,
			})
			const realm = element.ownerDocument.defaultView ?? window
			// A form binding writes the input while it handles the event. The window compares after it,
			// because a pick in the same task gives the input other files than the reset did.
			realm.addEventListener('reset', () => this.#compare(), listenerOptions)
			this.#observer = new realm.MutationObserver(() => this.#render())
			const root = input.getRootNode()
			const fieldsets =
				isRealmDocument(root) || isRealmDocumentFragment(root)
					? Array.from(root.querySelectorAll('fieldset')).filter((fieldset) =>
							fieldset.contains(input),
						)
					: []
			for (const target of [input, ...fieldsets])
				this.#observer.observe(target, { attributes: true, attributeFilter: ['disabled'] })
			this.#files = Object.freeze(Array.from(input.files ?? []))
			this.#render()
		} catch (error) {
			attempt(() => this.destroy())
			throw error
		}
	}

	/** Returns the selection host. */
	get element(): HTMLElement {
		return this.#element
	}
	/** Reports whether teardown ran. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}
	/** Returns the borrowed or owned intake whose accepted batches the selection retains. */
	get intake(): VeneerIntakeInterface {
		return this.#intake
	}
	/** Returns the retained files in submission order, equal to the native input's files. */
	get files(): readonly File[] {
		return this.#stale() ? (this.#returned ?? Object.freeze([])) : this.#files
	}

	/**
	 * Removes the first retained entry that is this File reference and rewrites the native input.
	 * @param file - Retained File reference; a different reference with the same name and size is a different entry.
	 * @returns True if the input reads back the reduced list; false when the file is absent, the input is disabled, or the input refuses the write.
	 * @remarks Neither `multiple` nor the retained limit refuses a removal, so a list above either shrinks one file at a time.
	 */
	remove(file: File): boolean {
		this.#flush()
		const index = this.#files.indexOf(file)
		return index >= 0 && this.#available() && this.#drop(index)
	}

	/**
	 * Empties the retained files and the native input.
	 * @returns True if the input reads back no files; false when the input is disabled or the write is refused.
	 */
	clear(): boolean {
		this.#flush()
		return this.#available() && this.#commit(Object.freeze([]))
	}

	/** Removes the generated rows, destroys an intake the selection constructed, and releases listeners, hooks, and the registry entry while the input keeps its files. */
	destroy(): void {
		if (this.destroyed) return
		executeCleanup([
			() => this.#lifetime.abort(),
			() => this.#observer?.disconnect(),
			() => {
				for (const timer of this.#rereads) clearTimeout(timer)
			},
			() => this.#rereads.clear(),
			() => this.#subscription?.(),
			...this.#rows.map(
				([, row]) =>
					() =>
						row.remove(),
			),
			() => {
				this.#rows = []
			},
			() => {
				if (this.#owned && !this.#intake.destroyed) this.#intake.destroy()
			},
			() => this.#unbind?.(),
			() => this.#context.release(this),
		])
	}

	#available(): boolean {
		return !this.destroyed && !this.#intake.input.matches(':disabled')
	}

	#accept(event: CustomEvent<VeneerIntakeBatch>): void {
		if (this.destroyed || event.target !== this.#element) return
		this.#flush()
		const { files } = event.detail
		this.#commit(
			Object.freeze(this.#intake.input.multiple ? [...this.#files, ...files] : [...files]),
		)
	}

	#change(): void {
		this.#flush()
		const issue = this.#settle()
		if (issue !== undefined && !this.destroyed)
			emitVeneerEvent(this.#element, VENEER_ATTACH_EVENTS.refuse, issue, false)
	}

	#click(event: Event): void {
		this.#flush()
		const button = isRealmElement(event.target) ? event.target.closest('button') : null
		const index = this.#rows.findIndex(([, , remove]) => button === remove)
		if (index >= 0 && this.#available()) this.#drop(index)
	}

	#reset(event: Event): void {
		if (event.target !== this.#intake.input.form) return
		this.#resets = [...this.#resets, event]
		const timer = setTimeout(() => {
			this.#rereads.delete(timer)
			this.#compare()
			this.#flush()
		}, 0)
		this.#rereads.add(timer)
	}

	#compare(): void {
		const { input } = this.#intake
		if (this.#resets.length > 0 && !matchesAttachFiles(input, this.#files))
			this.#returned = Object.freeze(Array.from(input.files ?? []))
	}

	#flush(): void {
		if (this.destroyed || !this.#delivered()) return
		const stale = this.#stale()
		const { files } = this
		this.#resets = []
		this.#returned = undefined
		if (stale) this.#commit(files)
	}

	#delivered(): boolean {
		return this.#resets.every((event) => event.eventPhase === event.NONE)
	}

	#stale(): boolean {
		return (
			this.#delivered() &&
			(this.#returned !== undefined || this.#resets.some((event) => !event.defaultPrevented))
		)
	}

	#drop(index: number): boolean {
		return this.#commit(Object.freeze(this.#files.toSpliced(index, 1)), index)
	}

	#commit(files: readonly File[], removed?: number): boolean {
		const input = this.#intake.input
		const limit = this.#options.limit
		const reason =
			removed !== undefined
				? undefined
				: !input.multiple && !input.webkitdirectory && files.length > 1
					? 'multiple'
					: limit !== undefined && files.length > limit
						? 'limit'
						: undefined
		if (reason !== undefined) {
			this.#refuse(Object.freeze({ reason, files }))
			return false
		}
		const changed = !matchesAttachFiles(input, files)
		const written = attempt(() => writeAttachFiles(input, files))
		if (!written.success || !written.value) {
			this.#refuse(
				Object.freeze(
					written.success
						? { reason: 'write', files }
						: { reason: 'write', files, error: written.error },
				),
			)
			return false
		}
		if (removed !== undefined) {
			const row = this.#rows[removed]?.[1]
			if (row?.contains(this.#element.ownerDocument.activeElement))
				returnFocus(row, this.#rows[removed + 1]?.[2], {
					fallback: this.#heirs(),
				})
			row?.remove()
			this.#rows = this.#rows.filter(([, held]) => held !== row)
		}
		this.#store(files, changed)
		return !this.destroyed
	}

	#refuse(issue: VeneerAttachRefusal): void {
		this.#settle()
		if (!this.destroyed) emitVeneerEvent(this.#element, VENEER_ATTACH_EVENTS.refuse, issue, false)
	}

	#settle(): VeneerAttachRefusal | undefined {
		if (this.destroyed) return undefined
		const input = this.#intake.input
		const files = this.#files
		if (matchesAttachFiles(input, files)) return undefined
		if (this.#intake.destroyed) {
			this.#store(Object.freeze(Array.from(input.files ?? [])))
			return undefined
		}
		const written = attempt(() => writeAttachFiles(input, files))
		if (written.success && written.value) {
			this.#notify()
			return undefined
		}
		this.#store(Object.freeze(Array.from(input.files ?? [])))
		return Object.freeze(
			written.success
				? { reason: 'write', files }
				: { reason: 'write', files, error: written.error },
		)
	}

	#store(files: readonly File[], notify = false): void {
		if (this.destroyed) return
		const changed =
			files.length !== this.#files.length ||
			files.some((file, index) => file !== this.#files[index])
		// The held list names the last change, so a nested call that changes nothing leaves the outer report.
		if (changed) this.#files = files
		this.#render()
		if (notify) this.#notify()
		if (changed && this.#files === files && !this.destroyed)
			emitVeneerEvent(this.#element, VENEER_ATTACH_EVENTS.change, { files }, false)
	}

	// A form binding reads file inputs on `input` before its document observer repaints them.
	#notify(): void {
		if (this.destroyed) return
		const realm = this.#element.ownerDocument.defaultView ?? window
		this.#intake.input.dispatchEvent(new realm.Event('input', { bubbles: true }))
	}

	#render(): void {
		if (this.destroyed) return
		const document = this.#element.ownerDocument
		const available = this.#available()
		const { describe } = this.#options
		const previous = [...this.#rows]
		const rows = this.#files.map((file): readonly [File, HTMLLIElement, HTMLButtonElement] => {
			const index = previous.findIndex(([held]) => held === file)
			const [entry] = index >= 0 ? previous.splice(index, 1) : []
			return entry ?? this.#build(file)
		})
		for (const [, row] of previous) {
			if (row.contains(document.activeElement))
				returnFocus(row, undefined, { fallback: this.#heirs() })
			row.remove()
		}
		for (const [index, [file, row, button]] of rows.entries()) {
			const position = this.#list.children[index] ?? null
			if (row.parentNode !== this.#list) this.#list.insertBefore(row, position)
			else if (position !== row) placeNode(this.#list, row, position)
			button.disabled = !available
			button.setAttribute('aria-label', describe(file))
		}
		this.#rows = rows
	}

	#heirs(): readonly HTMLElement[] {
		return [this.#intake.input, ...collectCommandButtons(this.#element, '--browse')]
	}

	#build(file: File): readonly [File, HTMLLIElement, HTMLButtonElement] {
		const document = this.#element.ownerDocument
		const { components, utilities } = CLASS_NAMES.bootstrap
		const row = document.createElement('li')
		row.className = [
			components.list.group.item.base,
			utilities.d.flex,
			utilities.align.items.center,
			utilities.gap[2],
		].join(' ')
		const content = this.#options.render?.(file) ?? this.#label(document, file)
		const button = document.createElement('button')
		button.type = 'button'
		button.className = components.btn.close.base
		row.append(content, button)
		return [file, row, button]
	}

	#label(document: Document, file: File): HTMLSpanElement {
		const { utilities } = CLASS_NAMES.bootstrap
		const label = document.createElement('span')
		label.className = `${utilities.flex.grow[1]} ${utilities.text.break}`
		label.textContent = file.name
		return label
	}
}

import type {
	ComponentContext,
	EngineProjection,
	VeneerIntakeBatch,
	VeneerIntakeInterface,
	VeneerIntakeIssue,
	VeneerIntakeOptions,
	VeneerIntakeSnapshot,
} from './types.js'
import { attempt, isInteger } from '@orkestrel/contract'
import { ATTRIBUTE_NAMES, VeneerError } from '@src/core'
import { VENEER_INTAKE_EVENTS } from './constants.js'
import {
	auditIntakeFiles,
	bindEventMap,
	emitEngineEvent,
	hasIntakeFiles,
	projectEngineProperty,
	readIntakeMarkup,
	readIntakePayload,
	readIntakeSnapshot,
	restoreEngineProperties,
} from './helpers.js'
import { isBrowserInput, isRealmDragEvent, isRealmNode } from './validators.js'

/** Owns atomic file admission from a contained native input and external file drops. */
export class VeneerIntake implements VeneerIntakeInterface {
	static #inputs = new WeakMap<HTMLInputElement, VeneerIntake>()
	static #hosts = new WeakMap<EventTarget, VeneerIntake>()
	#element: HTMLElement
	#input: HTMLInputElement
	#context: ComponentContext<VeneerIntakeInterface>
	#limit: { readonly size?: number; readonly count?: number }
	#lifetime = new AbortController()
	#unbind: (() => void) | undefined
	#projections: readonly EngineProjection[] = []
	// Retains unmatched file-drag entries across nested targets; neither the DOM nor the platform exposes that count.
	#depth = 0
	#busy = false

	/**
	 * Borrows a contained file input and binds its admission lifetime.
	 * @param element - Marked intake host.
	 * @param input - Explicit contained native file input.
	 * @param context - Component registry ownership.
	 * @param options - Metadata limits and hooks. Each `limit` leaf resolves the host's `data-vn-size` and `data-vn-count`, then this record, the last winning; a plugin lays the host's markup over its own record before it constructs.
	 * @throws Thrown for invalid anatomy, limits, or live ownership conflicts.
	 */
	constructor(
		element: HTMLElement,
		input: HTMLInputElement,
		context: ComponentContext<VeneerIntakeInterface>,
		options: VeneerIntakeOptions = {},
	) {
		const realm = element.ownerDocument.defaultView ?? window
		if (
			!element.hasAttribute(ATTRIBUTE_NAMES.veneer.intake.host) ||
			!isBrowserInput(input) ||
			input.type !== 'file' ||
			input.ownerDocument !== element.ownerDocument ||
			!element.contains(input)
		)
			throw new VeneerError(
				'The intake requires a contained native file input in the same document',
				{
					code: 'INTAKE_INPUT',
				},
			)
		const incumbent = VeneerIntake.#inputs.get(input)
		if (incumbent && !incumbent.destroyed)
			throw new VeneerError('The native input already has a live intake owner', {
				code: 'INTAKE_OWNER',
			})
		const resolved = Object.freeze({ ...options })
		const limit = { ...readIntakeMarkup(element), ...resolved.limit }
		if (
			limit.size !== undefined &&
			(!isInteger(limit.size) || !Number.isSafeInteger(limit.size) || limit.size < 0)
		)
			throw new VeneerError('The file size limit requires a nonnegative safe integer', {
				code: 'INTAKE_LIMIT',
			})
		if (
			limit.count !== undefined &&
			(!isInteger(limit.count) || !Number.isSafeInteger(limit.count) || limit.count <= 0)
		)
			throw new VeneerError('The batch count limit requires a positive safe integer', {
				code: 'INTAKE_LIMIT',
			})
		const owner = VeneerIntake.#inputs.get(input)
		if (owner && !owner.destroyed)
			throw new VeneerError('The native input already has a live intake owner', {
				code: 'INTAKE_OWNER',
			})
		this.#element = element
		this.#input = input
		this.#context = context
		this.#limit = Object.freeze({ ...limit })
		try {
			context.own(this)
			VeneerIntake.#inputs.set(input, this)
			VeneerIntake.#hosts.set(element, this)
			this.#unbind = bindEventMap(element, VENEER_INTAKE_EVENTS, resolved.on)
			const settings = { signal: this.#lifetime.signal }
			input.addEventListener('change', () => this.#change(), settings)
			for (const name of ['dragenter', 'dragover', 'dragleave', 'drop'])
				element.addEventListener(name, (event) => this.#drag(event), settings)
			element.ownerDocument.addEventListener('drop', () => this.#clear(), {
				...settings,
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
				settings,
			)
			element.ownerDocument.addEventListener(
				'keydown',
				(event) => {
					if (event.key === 'Escape' && !event.defaultPrevented && !event.isComposing) this.#clear()
				},
				settings,
			)
			element.ownerDocument.addEventListener(
				'visibilitychange',
				() => {
					if (element.ownerDocument.hidden) this.#clear()
				},
				settings,
			)
			realm.addEventListener('blur', () => this.#clear(), settings)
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
		restoreEngineProperties(this.#projections)
		this.#projections = []
		this.#unbind?.()
		if (VeneerIntake.#inputs.get(this.#input) === this) VeneerIntake.#inputs.delete(this.#input)
		if (VeneerIntake.#hosts.get(this.#element) === this) VeneerIntake.#hosts.delete(this.#element)
		this.#context.release(this)
	}

	#available(drop: boolean): boolean {
		return (
			!this.destroyed &&
			VeneerIntake.#inputs.get(this.#input) === this &&
			this.#element.isConnected &&
			this.#input.isConnected &&
			this.#element.contains(this.#input) &&
			!this.#input.matches(':disabled') &&
			(!drop || this.#element.getAttribute('aria-disabled') !== 'true')
		)
	}

	#change(): void {
		if (this.destroyed || this.#busy) return
		const snapshot = readIntakeSnapshot(this.#input, this.#limit)
		const files = Object.freeze(Array.from(this.#input.files ?? []))
		if (files.length === 0) return
		this.#input.value = ''
		this.#admit(Object.freeze({ files, by: 'picker' }), snapshot, [])
	}

	#drag(event: Event): void {
		if (this.destroyed) return
		if (!isRealmDragEvent(event) || event.dataTransfer === null) return
		const owner = event
			.composedPath()
			.map((target) => VeneerIntake.#hosts.get(target))
			.find((candidate) => candidate && !candidate.destroyed)
		if (owner !== this || !hasIntakeFiles(event.dataTransfer)) return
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
			if (this.#busy) return
			const snapshot = readIntakeSnapshot(this.#input, this.#limit)
			const payload = readIntakePayload(event.dataTransfer)
			this.#admit(
				Object.freeze({ files: payload.files, by: 'drop' }),
				snapshot,
				payload.issues,
				payload.positions,
			)
		} else if (this.#available(true)) {
			if (event.type === 'dragenter') this.#depth++
			else if (!this.over) this.#depth = 1
			this.#projections = projectEngineProperty(
				this.#projections,
				this.#element,
				ATTRIBUTE_NAMES.veneer.intake.over,
				'',
				'attribute',
			)
		} else this.#clear()
	}

	#admit(
		batch: VeneerIntakeBatch,
		snapshot: VeneerIntakeSnapshot,
		payload: readonly VeneerIntakeIssue[],
		positions?: readonly number[],
	): void {
		if (snapshot.disabled || !this.#available(batch.by === 'drop')) return
		this.#busy = true
		try {
			const validation = auditIntakeFiles(batch.files, snapshot).map((issue) =>
				issue.index === undefined || positions === undefined
					? issue
					: Object.freeze({ reason: issue.reason, index: positions[issue.index] ?? issue.index }),
			)
			const count = snapshot.multiple ? snapshot.count : Math.min(1, snapshot.count ?? 1)
			const length =
				batch.files.length + payload.filter((issue) => issue.index !== undefined).length
			const countIssues: readonly VeneerIntakeIssue[] =
				count !== undefined &&
				length > count &&
				!validation.some((issue) => issue.reason === 'count')
					? [Object.freeze({ reason: 'count' })]
					: []
			const all = [...validation, ...payload]
			const issues = Object.freeze([
				...countIssues,
				...all.filter((issue) => issue.index === undefined),
				...all
					.filter((issue) => issue.index !== undefined)
					.sort((left, right) => (left.index ?? 0) - (right.index ?? 0)),
			])
			if (issues.length > 0) {
				emitEngineEvent(this.#element, VENEER_INTAKE_EVENTS.refuse, { ...batch, issues }, false)
				return
			}
			if (
				emitEngineEvent(this.#element, VENEER_INTAKE_EVENTS.intake, batch, true).defaultPrevented ||
				!this.#available(batch.by === 'drop')
			)
				return
			emitEngineEvent(this.#element, VENEER_INTAKE_EVENTS.accept, batch, false)
		} finally {
			this.#busy = false
		}
	}

	#clear(): void {
		if (this.destroyed || this.#projections.length === 0) return
		this.#depth = 0
		this.#projections = projectEngineProperty(
			this.#projections,
			this.#element,
			ATTRIBUTE_NAMES.veneer.intake.over,
			null,
			'attribute',
		)
	}
}

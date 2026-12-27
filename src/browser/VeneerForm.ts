import type { FieldError, FormInterface, FormSubmission } from '@orkestrel/form'
import type { FormBindingInterface, FormBindingOptions, FormControl } from '@orkestrel/form/browser'
import type {
	ComponentContext,
	VeneerProjectionEntry,
	VeneerComboboxInterface,
	VeneerFormInterface,
	VeneerFormOptions,
	VeneerFormEventMap,
} from './types.js'
import { extractChanges } from '@orkestrel/form'
import { createFormBinding, isFormControl } from '@orkestrel/form/browser'
import {
	attempt,
	optionalOption,
	resolveOptions,
	defaultOption,
	isBoolean,
	isRecord,
} from '@orkestrel/contract'
import { ATTRIBUTE_NAMES, CLASS_NAMES, VeneerError } from '@src/core'
import { VENEER_FORM_DEFAULTS, VENEER_FORM_EVENTS } from './constants.js'
import {
	bindEventMap,
	emitVeneerEvent,
	executeCleanup,
	projectVeneerProperty,
	restoreVeneerProperties,
	buildVeneerError,
} from './helpers.js'
import { isComponentHooks } from './validators.js'

/** Presents a native form binding with Bootstrap feedback, changed-control marks, and unsaved departure protection. */
export class VeneerForm implements VeneerFormInterface {
	readonly #element: HTMLFormElement
	readonly #document: FormInterface
	readonly #context: ComponentContext<VeneerFormInterface>
	readonly #comboboxes: ComponentContext<VeneerComboboxInterface>
	readonly #options: typeof VENEER_FORM_DEFAULTS & VeneerFormOptions
	readonly #lifetime = new AbortController()
	readonly #unbind: (() => void) | undefined
	readonly #render = this.#onRender.bind(this)
	readonly #clear = this.#onClear.bind(this)
	readonly #error = this.#onError.bind(this)
	readonly #prepare = this.#onPrepare.bind(this)
	readonly #validate = this.#onValidate.bind(this)
	readonly #abort = this.#onAbort.bind(this)
	readonly #accept = this.#onAccept.bind(this)
	readonly #reset = this.#onReset.bind(this)
	// Holds each element's own projections, so a write scans no other control's.
	readonly #projections = new Map<HTMLElement, readonly VeneerProjectionEntry[]>()
	#binding: FormBindingInterface | undefined
	#observed: boolean
	#refused = false
	#submitted = false
	#receipt: FormSubmission | undefined
	#aborted = false

	/** Creates a presentation adapter over an explicit borrowed form document.
	 * @param element - The native form.
	 * @param document - The caller-owned document.
	 * @param context - Registry ownership for this component kind.
	 * @param comboboxes - Combobox registry lookup, which presents each live combobox's input to the binding for its select and refreshes the combobox when the binding writes that select.
	 * @param options - Native binding, departure guard, and DOM hooks.
	 */
	constructor(
		element: HTMLFormElement,
		document: FormInterface,
		context: ComponentContext<VeneerFormInterface>,
		comboboxes: ComponentContext<VeneerComboboxInterface>,
		options: VeneerFormOptions = {},
	) {
		this.#element = element
		this.#document = document
		this.#context = context
		// The binding's first projection writes inside its constructor, so the lookup comes first.
		this.#comboboxes = comboboxes
		this.#options = resolveOptions(
			options,
			{
				binding: optionalOption((value): value is FormBindingOptions => isRecord(value)),
				guarded: defaultOption(isBoolean, VENEER_FORM_DEFAULTS.guarded),
				reserved: defaultOption(isBoolean, VENEER_FORM_DEFAULTS.reserved),
				on: optionalOption(isComponentHooks<VeneerFormEventMap>),
			},
			{ refuse: (fault) => buildVeneerError(fault, 'VeneerForm', 'FORM_OPTIONS') },
		)
		this.#observed = document.dirty
		context.own(this)
		try {
			this.#unbind = bindEventMap(element, VENEER_FORM_EVENTS, this.#options.on)
			// Track submit attempts and server refusals before the binding's own listeners run.
			element.addEventListener(
				'submit',
				(event) => {
					if (!this.destroyed && !event.defaultPrevented && this.#document.pending === undefined)
						this.#submitted = true
				},
				{ signal: this.#lifetime.signal },
			)
			document.emitter.on('prepare', this.#prepare)
			document.emitter.on('validate', this.#validate)
			document.emitter.on('abort', this.#abort)
			document.emitter.on('accept', this.#accept)
			document.emitter.on('clear', this.#reset)
			this.#binding = createFormBinding(element, document, this.#compose(this.#options.binding))
			if (this.destroyed) {
				this.#binding.destroy()
				return
			}
			this.#binding.emitter.on('render', this.#render)
			this.#binding.emitter.on('error', this.#error)
			// A clear that leaves a select's answer as it was writes nothing, yet a reset still
			// discards a refusal the person typed; this runs after the binding's own projection.
			document.emitter.on('clear', this.#clear)
			// Runs after the binding's submit handler to reveal a summary whose list was already
			// painted by a prior blur, when the binding emits no new render.
			element.addEventListener('submit', () => this.#settle(), { signal: this.#lifetime.signal })
			if (this.#options.guarded)
				element.ownerDocument.defaultView?.addEventListener(
					'beforeunload',
					(event) => {
						if (!this.destroyed && this.#document.status === 'editing' && this.#document.dirty)
							event.preventDefault()
					},
					{ signal: this.#lifetime.signal },
				)
			// The binding's first render ran inside its constructor, before this adapter could listen.
			this.#onRender()
		} catch (error) {
			attempt(() => this.destroy())
			throw error
		}
	}

	get element(): HTMLFormElement {
		return this.#element
	}
	get document(): FormInterface {
		return this.#document
	}
	get binding(): FormBindingInterface {
		if (this.#binding === undefined)
			throw new VeneerError('The native form binding is initializing', { code: 'FORM_BINDING' })
		return this.#binding
	}
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Releases presentation and binding resources while retaining the borrowed document. */
	destroy(): void {
		if (this.destroyed) return
		executeCleanup([
			() => this.#lifetime.abort(),
			() => this.#binding?.emitter.off('render', this.#render),
			() => this.#binding?.emitter.off('error', this.#error),
			() => this.#document.emitter.off('prepare', this.#prepare),
			() => this.#document.emitter.off('validate', this.#validate),
			() => this.#document.emitter.off('abort', this.#abort),
			() => this.#document.emitter.off('accept', this.#accept),
			() => this.#document.emitter.off('clear', this.#reset),
			() => this.#document.emitter.off('clear', this.#clear),
			() => this.#binding?.destroy(),
			() => restoreVeneerProperties(Array.from(this.#projections.values()).flat()),
			() => this.#projections.clear(),
			() => this.#unbind?.(),
			() => this.#context.release(this),
		])
	}

	// Hands the binding the caller's options with each live combobox presented and refreshed beside
	// the caller's own presentations and write hook.
	#compose(binding: FormBindingOptions | undefined): FormBindingOptions {
		const authored = binding?.presentations
		const hook = binding?.on?.write
		return {
			...binding,
			presentations: this.#present(authored),
			on: { ...binding?.on, write: (control) => this.#write(control, hook) },
		}
	}

	// Refreshes the combobox the binding wrote, then runs the caller's hook, whose throw reaches the
	// binding's error handler.
	#write(control: FormControl, hook: ((control: FormControl) => void) | undefined): void {
		try {
			this.#combobox(control)?.refresh()
		} finally {
			hook?.(control)
		}
	}

	// A view over the authored pairs and the live comboboxes, read at each use, so a combobox
	// constructed before or after this adapter presents its input to the binding.
	#present(
		authored: ReadonlyMap<FormControl, HTMLElement> | undefined,
	): ReadonlyMap<FormControl, HTMLElement> {
		return Object.freeze({
			get: (control: FormControl) => authored?.get(control) ?? this.#combobox(control)?.input,
			has: (control: FormControl) => this.#pairs(authored).has(control),
			forEach: (
				callback: (
					value: HTMLElement,
					key: FormControl,
					map: ReadonlyMap<FormControl, HTMLElement>,
				) => void,
				receiver?: unknown,
			) => this.#pairs(authored).forEach(callback, receiver),
			entries: () => this.#pairs(authored).entries(),
			keys: () => this.#pairs(authored).keys(),
			values: () => this.#pairs(authored).values(),
			get size(): number {
				return Array.from(this.keys()).length
			},
			[Symbol.iterator]() {
				return this.entries()
			},
		})
	}

	#pairs(
		authored: ReadonlyMap<FormControl, HTMLElement> | undefined,
	): Map<FormControl, HTMLElement> {
		return new Map<FormControl, HTMLElement>([
			...Array.from(this.#element.elements).flatMap(
				(element): ReadonlyArray<readonly [FormControl, HTMLElement]> => {
					const combobox = isFormControl(element) ? this.#combobox(element) : undefined
					return combobox === undefined ? [] : [[combobox.control, combobox.input]]
				},
			),
			...(authored ?? []),
		])
	}

	#combobox(control: FormControl): VeneerComboboxInterface | undefined {
		const host = control.closest<HTMLElement>(`[${ATTRIBUTE_NAMES.veneer.combobox.host}]`)
		const combobox = host === null ? undefined : this.#comboboxes.component(host)
		return combobox?.control === control ? combobox : undefined
	}

	#onPrepare(submission: FormSubmission): void {
		if (this.destroyed) return
		this.#receipt = submission
		this.#aborted = false
	}

	#onValidate(errors: readonly FieldError[]): void {
		if (this.destroyed) return
		const external = errors.some((error) => error.rule === undefined)
		if (
			external &&
			(this.#aborted || (this.#receipt !== undefined && this.#document.pending === this.#receipt))
		)
			this.#refused = true
	}

	#onAbort(submission: FormSubmission): void {
		if (this.destroyed || submission !== this.#receipt) return
		this.#aborted = true
		queueMicrotask(() => {
			this.#aborted = false
			if (this.#receipt === submission) this.#receipt = undefined
		})
	}

	#onAccept(submission: FormSubmission): void {
		if (this.destroyed || submission !== this.#receipt) return
		this.#receipt = undefined
		this.#aborted = false
		this.#refused = false
	}

	#onReset(): void {
		if (this.destroyed) return
		this.#refused = false
		this.#aborted = false
		this.#receipt = undefined
	}

	#settle(): void {
		if (!this.#submitted) return
		this.#submitted = false
		if (this.destroyed) return
		if (this.#document.pending !== undefined) {
			this.#receipt = this.#document.pending
			return
		}
		if (this.#refused) return
		const summary = this.#options.binding?.summary
		if (summary !== undefined && this.#listed(summary)) {
			this.#refused = true
			this.#onRender()
		}
	}

	#listed(summary: HTMLElement): boolean {
		return Array.from(summary.querySelectorAll<HTMLElement>('[data-form-summary]')).some(
			(list) => !list.hidden,
		)
	}

	#onClear(): void {
		if (this.destroyed) return
		for (const element of this.#element.elements)
			if (isFormControl(element)) this.#combobox(element)?.refresh()
	}

	#onRender(): void {
		if (this.destroyed) return
		this.#project()
		if (!this.destroyed) emitVeneerEvent(this.#element, VENEER_FORM_EVENTS.render, null, false)
	}

	#onError(error: unknown): void {
		if (!this.destroyed) emitVeneerEvent(this.#element, VENEER_FORM_EVENTS.error, { error }, false)
	}

	#project(): void {
		if (this.destroyed) return
		const present = new Set<HTMLElement>()
		const { components, utilities } = CLASS_NAMES.bootstrap
		const { touched } = this.#document
		// Each render reads the changed names afresh, so a control drawn since the last render takes its
		// mark now, and a write that changes nothing is skipped.
		const changes = extractChanges(this.#document.values, this.#document.baseline)
		for (const control of this.#element.elements) {
			if (!isFormControl(control) || this.#document.field(control.name) === undefined) continue
			this.#paint(
				[control],
				{
					[components.is.invalid]:
						touched.has(control.name) && control.getAttribute('aria-invalid') === 'true',
				},
				present,
			)
			const changed = changes.has(control.name)
			if (control.hasAttribute(ATTRIBUTE_NAMES.veneer.form.changed) !== changed)
				this.#set(control, ATTRIBUTE_NAMES.veneer.form.changed, changed, 'attribute')
		}
		for (const feedback of this.#options.binding?.feedback?.values() ?? []) {
			const visible = Array.from(
				feedback.querySelectorAll<HTMLElement>('[data-form-feedback]'),
			).some((message) => !message.hidden)
			// A reserved host stays a block one line tall at rest, so feedback fills space the page already holds.
			this.#paint(
				[feedback],
				{
					[components.invalid.feedback]: true,
					[utilities.d.block]: visible || this.#options.reserved,
					[CLASS_NAMES.veneer.utilities.min.lh['1']]: this.#options.reserved,
				},
				present,
			)
		}
		const summary = this.#options.binding?.summary
		if (summary !== undefined) {
			const listed = this.#listed(summary)
			if (!listed) this.#refused = false
			else if (this.#submitted) this.#refused = true
			const visible = listed && this.#refused
			this.#set(summary, 'hidden', !visible, 'attribute')
			this.#paint(
				[summary],
				{ [components.alert.base]: visible, [components.alert.danger]: visible },
				present,
			)
			// The binding's summary links are ordinary anchors, whose link color reads under 4.5:1 on
			// the danger alert, so each takes Bootstrap's alert-link treatment while the alert shows.
			this.#paint(
				summary.querySelectorAll<HTMLElement>('[data-form-summary] a'),
				{ [components.alert.link]: visible },
				present,
			)
			// The binding's list keeps the reboot margin below it, which doubles the alert's bottom
			// padding, so the list drops its margin while the alert shows.
			this.#paint(
				summary.querySelectorAll<HTMLElement>('[data-form-summary]'),
				{ [utilities.mb['0']]: visible },
				present,
			)
			// A heading the markup authors as a child of the summary, hidden at rest, shows with the
			// alert and hides again with it.
			this.#paint(
				summary.querySelectorAll<HTMLElement>(':scope > :is(h1, h2, h3, h4, h5, h6)'),
				{ [utilities.d.none]: !visible },
				present,
			)
		}
		for (const [element, states] of this.#projections) {
			if (present.has(element)) continue
			restoreVeneerProperties(states)
			this.#projections.delete(element)
		}
		const dirty = this.#document.dirty
		if (dirty !== this.#observed) {
			this.#observed = dirty
			emitVeneerEvent(
				this.#element,
				dirty ? VENEER_FORM_EVENTS.dirty : VENEER_FORM_EVENTS.clean,
				null,
				false,
			)
		}
	}

	// Projects one class set onto each element and records the element as present, so teardown restores
	// authored classes, and a control's changed mark, projected beside it, lasts while it stays bound.
	#paint(
		elements: Iterable<HTMLElement>,
		classes: Readonly<Record<string, boolean>>,
		present: Set<HTMLElement>,
	): void {
		for (const element of elements) {
			present.add(element)
			for (const [name, active] of Object.entries(classes))
				this.#set(element, name, active, 'class')
		}
	}

	#set(
		element: HTMLElement,
		name: string,
		active: boolean,
		category: VeneerProjectionEntry['category'],
	): void {
		const states = this.#projections.get(element) ?? []
		const value = active ? '' : null
		this.#projections.set(element, projectVeneerProperty(states, element, name, value, category))
	}
}

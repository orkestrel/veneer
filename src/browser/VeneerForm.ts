import type { FieldError, FormInterface, FormSubmission } from '@orkestrel/form'
import type { FormBindingInterface, FormBindingOptions, FormControl } from '@orkestrel/form/browser'
import type {
	ComponentContext,
	VeneerProjectionEntry,
	VeneerComboboxInterface,
	VeneerFormDocumentHandler,
	VeneerFormInterface,
	VeneerFormOptions,
	VeneerFormEventMap,
} from './types.js'
import { extractChanges } from '@orkestrel/form'
import { createFormBinding, isFormControl, readLabelText } from '@orkestrel/form/browser'
import {
	attempt,
	optionalOption,
	pickDefined,
	resolveOptions,
	defaultOption,
	isBoolean,
	isFunction,
} from '@orkestrel/contract'
import { ATTRIBUTE_NAMES, CLASS_NAMES, VeneerError } from '@src/core'
import { VENEER_FORM_DEFAULTS, VENEER_FORM_EVENTS } from './constants.js'
import {
	bindEventMap,
	emitVeneerEvent,
	executeCleanup,
	projectVeneerProperty,
	readFormDocument,
	readFormFeedback,
	readFormMarkup,
	restoreVeneerProperties,
	buildVeneerError,
} from './helpers.js'
import {
	isComponentHooks,
	isFormBindingOptions,
	isFormDocument,
	isFormMessages,
	isFormRules,
	isHTMLElement,
	isHTMLInputElement,
} from './validators.js'

/** Presents a native form binding with Bootstrap feedback, changed-control marks, and unsaved departure protection. */
export class VeneerForm implements VeneerFormInterface {
	readonly #element: HTMLFormElement
	readonly #document: FormInterface
	readonly #owned: boolean
	readonly #context: ComponentContext<VeneerFormInterface>
	readonly #comboboxes: ComponentContext<VeneerComboboxInterface>
	readonly #options: typeof VENEER_FORM_DEFAULTS & VeneerFormOptions
	readonly #feedback: ReadonlyMap<string, HTMLElement>
	readonly #authored = new Map<HTMLElement, readonly Node[]>()
	readonly #summary: HTMLElement | undefined
	readonly #lifetime = new AbortController()
	readonly #unbind: (() => void) | undefined
	readonly #submit = this.#onSubmit.bind(this)
	readonly #render = this.#onRender.bind(this)
	readonly #clear = this.#onClear.bind(this)
	readonly #error = this.#onError.bind(this)
	readonly #prepare = this.#onPrepare.bind(this)
	readonly #validate = this.#onValidate.bind(this)
	readonly #abort = this.#onAbort.bind(this)
	readonly #finish = this.#onFinish.bind(this)
	readonly #accept = this.#onAccept.bind(this)
	readonly #reset = this.#onReset.bind(this)
	// Holds each element's own projections, so a write scans no other control's.
	readonly #projections = new Map<HTMLElement, readonly VeneerProjectionEntry[]>()
	readonly #reported = new Set<string>()
	readonly #absent = new Set<string>()
	#binding: FormBindingInterface | undefined
	#observer: MutationObserver | undefined
	#observed: boolean
	#setup = false
	#released = false
	#refused = false
	#submitted = false
	#receipt: FormSubmission | undefined
	#aborted = false

	/** Creates a presentation adapter over a borrowed form document or one read from the form's markup.
	 * @param element - The native form.
	 * @param context - Registry ownership for this component kind.
	 * @param comboboxes - Combobox registry lookup, which presents each live combobox's input to the binding for its select and refreshes the combobox when the binding writes that select.
	 * @param options - Document or resolver, markup-read messages and rules, native binding, departure guard, feedback reservation, and DOM hooks.
	 */
	constructor(
		element: HTMLFormElement,
		context: ComponentContext<VeneerFormInterface>,
		comboboxes: ComponentContext<VeneerComboboxInterface>,
		options: VeneerFormOptions = {},
	) {
		this.#element = element
		this.#context = context
		// The binding's first projection writes inside its constructor, so the lookup comes first.
		this.#comboboxes = comboboxes
		this.#options = resolveOptions(
			{ ...readFormMarkup(element), ...pickDefined(options) },
			{
				document: optionalOption(
					(value): value is FormInterface | VeneerFormDocumentHandler =>
						isFunction(value) || isFormDocument(value),
				),
				messages: optionalOption(isFormMessages),
				rules: optionalOption(isFormRules),
				binding: optionalOption(isFormBindingOptions),
				guarded: defaultOption(isBoolean, VENEER_FORM_DEFAULTS.guarded),
				reserved: defaultOption(isBoolean, VENEER_FORM_DEFAULTS.reserved),
				on: optionalOption(isComponentHooks<VeneerFormEventMap>),
			},
			{ refuse: (fault) => buildVeneerError(fault, 'VeneerForm', 'FORM_OPTIONS') },
		)
		const supplied = isFunction(this.#options.document)
			? this.#options.document(element)
			: this.#options.document
		if (supplied !== undefined && !isFormDocument(supplied))
			throw new VeneerError('The form document resolver must return a form document or undefined', {
				code: 'FORM_OPTIONS',
			})
		this.#feedback = new Map([
			...readFormFeedback(element),
			...(this.#options.binding?.feedback ?? []),
		])
		const hosts = [...this.#feedback].filter(([, host]) => readLabelText(host) !== undefined)
		const [authored] = hosts
		if (supplied !== undefined && authored !== undefined)
			throw new VeneerError(
				`Feedback host "${authored[0]}" cannot hold text beside a borrowed form document`,
				{ code: 'FORM_OPTIONS', context: { field: authored[0] } },
			)
		const document =
			supplied === undefined
				? readFormDocument(element, {
						...(this.#options.rules === undefined ? {} : { rules: this.#options.rules }),
						...(this.#options.messages === undefined ? {} : { messages: this.#options.messages }),
						feedback: this.#feedback,
					})
				: supplied
		this.#document = document
		this.#owned = supplied === undefined
		this.#observed = false
		try {
			this.#summary =
				this.#options.binding?.summary ??
				element.querySelector<HTMLElement>(`[${ATTRIBUTE_NAMES.veneer.form.summary}]`) ??
				undefined
			this.#observed = document.dirty
			context.own(this)
			for (const host of new Set(hosts.map(([, target]) => target))) {
				this.#authored.set(host, [...host.childNodes])
				host.replaceChildren()
			}
			this.#unbind = bindEventMap(element, VENEER_FORM_EVENTS, this.#options.on, (fault) =>
				buildVeneerError(fault, 'VeneerForm', 'FORM_OPTIONS'),
			)
			// Track submit attempts and server refusals before the binding's own listeners run.
			element.addEventListener(
				'submit',
				(event) => {
					if (this.destroyed || event.defaultPrevented) return
					this.#reconcile()
					if (!this.destroyed && this.#document.pending === undefined) this.#submitted = true
				},
				{ signal: this.#lifetime.signal },
			)
			document.emitter.on('prepare', this.#prepare)
			document.emitter.on('validate', this.#validate)
			document.emitter.on('abort', this.#abort)
			document.emitter.on('accept', this.#accept)
			document.emitter.on('clear', this.#reset)
			this.#setup = true
			try {
				this.#binding = createFormBinding(element, document, this.#compose(this.#options.binding))
			} finally {
				this.#setup = false
			}
			if (this.destroyed) {
				try {
					this.#binding.destroy()
				} finally {
					attempt(() => this.#restore())
					this.#release()
				}
				return
			}
			this.#binding.emitter.on('submit', this.#submit)
			this.#binding.emitter.on('render', this.#render)
			this.#binding.emitter.on('error', this.#error)
			if (this.#owned) {
				const realm = element.ownerDocument.defaultView ?? window
				this.#observer = new realm.MutationObserver(() => this.#reconcile())
				this.#observer.observe(element.ownerDocument, {
					subtree: true,
					childList: true,
					attributes: true,
					attributeFilter: ['name', 'form', 'type', 'id'],
				})
			}
			// A clear that leaves a select's answer as it was writes nothing, yet a reset still
			// discards a refusal the person typed; this runs after the binding's own projection.
			document.emitter.on('clear', this.#clear)
			// Runs after the binding's abort handler so its microtask fires after the binding moves focus.
			document.emitter.on('abort', this.#finish)
			// Runs after the binding's submit handler to reveal a summary whose list was already
			// painted by a prior blur, when the binding emits no new render, and to report refusals.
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
			attempt(() => this.#restore())
			attempt(() => this.#release())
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

	/** Releases presentation and binding resources, returns each feedback host its authored content, refreshes each live combobox, and destroys a document read from markup after the binding; a borrowed one stays. */
	destroy(): void {
		if (this.destroyed) return
		this.#receipt = undefined
		this.#aborted = false
		this.#submitted = false
		this.#refused = false
		executeCleanup([
			() => this.#lifetime.abort(),
			() => this.#observer?.disconnect(),
			() => this.#binding?.emitter.off('submit', this.#submit),
			() => this.#binding?.emitter.off('render', this.#render),
			() => this.#binding?.emitter.off('error', this.#error),
			() => this.#document.emitter.off('prepare', this.#prepare),
			() => this.#document.emitter.off('validate', this.#validate),
			() => this.#document.emitter.off('abort', this.#abort),
			() => this.#document.emitter.off('abort', this.#finish),
			() => this.#document.emitter.off('accept', this.#accept),
			() => this.#document.emitter.off('clear', this.#reset),
			() => this.#document.emitter.off('clear', this.#clear),
			() => this.#binding?.destroy(),
			() => this.#restore(),
			() => this.#release(),
			() => restoreVeneerProperties(Array.from(this.#projections.values()).flat()),
			() => this.#projections.clear(),
			() => {
				if (this.#binding === undefined) return
				for (const element of this.#element.elements)
					if (isFormControl(element)) this.#combobox(element)?.refresh()
			},
			() => this.#unbind?.(),
			() => this.#context.release(this),
		])
	}

	#restore(): void {
		if (this.#setup || this.#authored.size === 0) return
		const entries = [...this.#authored]
		this.#authored.clear()
		for (const [host, nodes] of entries) host.append(...nodes)
	}

	#release(): void {
		if (!this.#owned || this.#setup || this.#released) return
		this.#released = true
		this.#document.destroy()
	}

	// Hands the binding the caller's options with markup hosts merged and each live combobox presented
	// and refreshed beside the caller's own presentations and write hook.
	#compose(binding: FormBindingOptions | undefined): FormBindingOptions {
		const authored = binding?.presentations
		const hook = binding?.on?.write
		return {
			...binding,
			...(this.#feedback.size > 0 ? { feedback: this.#feedback } : {}),
			...(this.#summary === undefined ? {} : { summary: this.#summary }),
			presentations: this.#present(authored),
			on: { ...binding?.on, write: (control) => this.#write(control, hook) },
		}
	}

	#bareSpans(): readonly HTMLElement[] {
		const candidates = new Set<Element>(this.#element.querySelectorAll('span[data-form-feedback]'))
		if (this.#element.nextElementSibling !== null) candidates.add(this.#element.nextElementSibling)
		for (const control of this.#element.elements) {
			if (!isFormControl(control) || this.#element.contains(control)) continue
			if (control.nextElementSibling !== null) candidates.add(control.nextElementSibling)
		}
		return [...candidates].filter((node): node is HTMLElement => {
			if (!isHTMLElement(node) || node.localName !== 'span') return false
			const name = node.getAttribute('data-form-feedback')
			if (name === null || this.#document.field(name) === undefined || this.#feedback.has(name))
				return false
			const before = node.previousElementSibling
			return (
				before === this.#element ||
				(isFormControl(before) && before.form === this.#element && before.name === name)
			)
		})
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
		this.#submitted = false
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
		// Closes the same-task refusal window before the binding's focus microtask runs.
		queueMicrotask(() => {
			if (this.#receipt !== submission) return
			this.#aborted = false
			if (this.#refusals(true).length === 0) this.#receipt = undefined
		})
		this.#reconcile()
	}

	#onFinish(submission: FormSubmission): void {
		if (this.destroyed || submission !== this.#receipt) return
		queueMicrotask(() => this.#finishRefusal(submission))
	}

	#finishRefusal(submission: FormSubmission): void {
		if (this.#receipt !== submission) return
		this.#aborted = false
		this.#receipt = undefined
		if (this.destroyed) return
		const fields = this.#refusals(true)
		if (fields.length > 0)
			emitVeneerEvent(this.#element, VENEER_FORM_EVENTS.refuse, { fields }, false)
	}

	#onAccept(submission: FormSubmission): void {
		if (this.destroyed || submission !== this.#receipt) return
		this.#receipt = undefined
		this.#aborted = false
		this.#refused = false
		this.#reconcile()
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
		const summary = this.#summary
		if (!this.#refused && summary !== undefined && this.#listed(summary)) {
			this.#refused = true
			this.#onRender()
		}
		if (this.destroyed) return
		const fields = this.#refusals(false)
		if (fields.length > 0)
			emitVeneerEvent(this.#element, VENEER_FORM_EVENTS.refuse, { fields }, false)
	}

	#refusals(external: boolean): readonly string[] {
		const disabled = this.#document.disabled
		const errors = new Set(
			this.#document.errors
				.filter((error) => !external || error.rule === undefined)
				.map((error) => error.field),
		)
		const native = new Set<string>()
		if (!external) {
			for (const control of this.#element.elements) {
				if (!isFormControl(control) || control.form !== this.#element) continue
				if (
					isHTMLInputElement(control) &&
					['submit', 'reset', 'button', 'image'].includes(control.type)
				)
					continue
				if (control.willValidate && !control.validity.valid) native.add(control.name)
			}
		}
		return Object.freeze(
			this.#document.schema.fields
				.filter(
					(field) =>
						!disabled.has(field.name) && (errors.has(field.name) || native.has(field.name)),
				)
				.map((field) => field.name),
		)
	}

	#listed(summary: HTMLElement): boolean {
		return Array.from(summary.querySelectorAll<HTMLElement>('[data-form-summary]')).some(
			(list) => !list.hidden,
		)
	}

	#reconcile(): void {
		if (!this.#owned || this.destroyed) return
		const declared = new Set(this.#document.schema.fields.map((field) => field.name))
		const names = new Set<string>()
		for (const control of this.#element.elements) {
			if (!isFormControl(control) || control.form !== this.#element) continue
			if (
				isHTMLInputElement(control) &&
				['submit', 'reset', 'button', 'image'].includes(control.type)
			)
				continue
			if (control.name === '') continue
			names.add(control.name)
			if (!declared.has(control.name) && !this.#reported.has(control.name)) {
				this.#reported.add(control.name)
				emitVeneerEvent(
					this.#element,
					VENEER_FORM_EVENTS.error,
					{
						error: new VeneerError(`Unknown form control "${control.name}"`, {
							code: 'FORM_MARKUP',
							context: { field: control.name },
						}),
					},
					false,
				)
				if (this.destroyed) return
			}
		}
		if (this.#document.status !== 'editing' || this.#document.pending !== undefined) return
		const disabled = this.#document.disabled
		for (const field of this.#document.schema.fields) {
			if (this.destroyed) return
			if (!names.has(field.name)) {
				if (!disabled.has(field.name)) {
					this.#absent.add(field.name)
					this.#document.disable(field.name)
				}
			} else if (this.#absent.delete(field.name)) {
				this.#document.enable(field.name)
			}
		}
	}

	#onClear(): void {
		if (this.destroyed) return
		this.#reconcile()
		if (this.destroyed) return
		for (const element of this.#element.elements)
			if (isFormControl(element)) this.#combobox(element)?.refresh()
	}

	#onSubmit(submission: FormSubmission, submitter: HTMLElement | undefined): void {
		if (!this.destroyed)
			emitVeneerEvent(this.#element, VENEER_FORM_EVENTS.submit, { submission, submitter }, false)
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
		for (const feedback of this.#feedback.values()) {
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
		for (const span of this.#bareSpans())
			this.#paint(
				[span],
				{
					[components.invalid.feedback]: true,
					[utilities.d.block]: !span.hidden,
				},
				present,
			)
		const summary = this.#summary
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

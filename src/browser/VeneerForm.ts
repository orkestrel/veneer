import type { FormInterface } from '@orkestrel/form'
import type { FormBindingInterface } from '@orkestrel/form/browser'
import type {
	ComponentContext,
	VeneerClassState,
	VeneerFormInterface,
	VeneerFormOptions,
} from './types.js'
import { createFormBinding, isFormControl } from '@orkestrel/form/browser'
import { VeneerError } from '../core/errors.js'
import { VENEER_FORM_DEFAULTS, VENEER_FORM_EVENTS } from './constants.js'
import {
	bindEventMap,
	emitEngineEvent,
	emitEvent,
	projectVeneerClasses,
	restoreVeneerClasses,
} from './helpers.js'

/** Presents a native form binding with Bootstrap feedback and unsaved departure protection. */
export class VeneerForm implements VeneerFormInterface {
	readonly #element: HTMLFormElement
	readonly #document: FormInterface
	readonly #context: ComponentContext<VeneerFormInterface>
	readonly #options: VeneerFormOptions
	readonly #lifetime = new AbortController()
	readonly #classes = new Map<Element, VeneerClassState>()
	readonly #unbind: () => void
	readonly #render = this.#onRender.bind(this)
	#binding: FormBindingInterface | undefined
	#observed: boolean

	/** Creates a presentation adapter over an explicit borrowed form document.
	 * @param element - The native form.
	 * @param document - The caller-owned document.
	 * @param context - Registry ownership for this component kind.
	 * @param options - Native binding, departure guard, and DOM hooks.
	 */
	constructor(
		element: HTMLFormElement,
		document: FormInterface,
		context: ComponentContext<VeneerFormInterface>,
		options: VeneerFormOptions = VENEER_FORM_DEFAULTS,
	) {
		this.#element = element
		this.#document = document
		this.#context = context
		this.#options = { ...options }
		this.#observed = document.dirty
		this.#unbind = bindEventMap(element, VENEER_FORM_EVENTS, options.on)
		try {
			context.own(this)
			this.#binding = createFormBinding(element, document, options.binding)
			if (this.destroyed) {
				this.#binding.destroy()
				return
			}
			this.#binding.emitter.on('render', this.#render)
			if (options.guard !== false)
				element.ownerDocument.defaultView?.addEventListener(
					'beforeunload',
					(event) => {
						if (!this.destroyed && this.#document.dirty) event.preventDefault()
					},
					{ signal: this.#lifetime.signal },
				)
			// The binding's first render ran inside its constructor, before this adapter could listen.
			this.#onRender()
		} catch (error) {
			this.destroy()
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
			throw new VeneerError('REGISTRY_COMPONENT', 'The native form binding is initializing')
		return this.#binding
	}
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Releases presentation and binding resources while retaining the borrowed document. */
	destroy(): void {
		if (this.destroyed) return
		this.#lifetime.abort()
		this.#binding?.emitter.off('render', this.#render)
		this.#binding?.destroy()
		for (const [element, state] of this.#classes) restoreVeneerClasses(element, state)
		this.#classes.clear()
		this.#unbind()
		this.#context.release(this)
	}

	#onRender(): void {
		if (this.destroyed) return
		this.#project()
		if (!this.destroyed) emitEngineEvent(this.#element, VENEER_FORM_EVENTS.render, null, false)
	}

	#project(): void {
		if (this.destroyed) return
		const present = new Set<Element>()
		for (const control of this.#element.elements) {
			if (!isFormControl(control) || this.#document.field(control.name) === undefined) continue
			present.add(control)
			this.#classes.set(
				control,
				projectVeneerClasses(
					control,
					{
						'is-invalid':
							this.#document.touched.has(control.name) &&
							control.getAttribute('aria-invalid') === 'true',
					},
					this.#classes.get(control),
				),
			)
		}
		for (const feedback of this.#options.binding?.feedback?.values() ?? []) {
			present.add(feedback)
			const visible = Array.from(
				feedback.querySelectorAll<HTMLElement>('[data-form-feedback]'),
			).some((message) => !message.hidden)
			this.#classes.set(
				feedback,
				projectVeneerClasses(
					feedback,
					{ 'invalid-feedback': true, 'd-block': visible },
					this.#classes.get(feedback),
				),
			)
		}
		const summary = this.#options.binding?.summary
		if (summary !== undefined) {
			present.add(summary)
			const visible = Array.from(summary.querySelectorAll<HTMLElement>('[data-form-summary]')).some(
				(list) => !list.hidden,
			)
			this.#classes.set(
				summary,
				projectVeneerClasses(
					summary,
					{ alert: visible, 'alert-danger': visible },
					this.#classes.get(summary),
				),
			)
			// The binding's summary links are ordinary anchors, whose link color reads under 4.5:1 on
			// the danger alert, so each takes Bootstrap's alert-link treatment while the alert shows.
			this.#paint(
				summary.querySelectorAll('[data-form-summary] a'),
				{ 'alert-link': visible },
				present,
			)
			// The binding's list keeps the reboot margin below it, which doubles the alert's bottom
			// padding, so the list drops its margin while the alert shows.
			this.#paint(summary.querySelectorAll('[data-form-summary]'), { 'mb-0': visible }, present)
			// A heading the markup authors as a child of the summary, hidden at rest, shows with the
			// alert and hides again with it.
			this.#paint(
				summary.querySelectorAll(':scope > :is(h1, h2, h3, h4, h5, h6)'),
				{ 'd-none': !visible },
				present,
			)
		}
		for (const [element, state] of this.#classes)
			if (!present.has(element)) {
				restoreVeneerClasses(element, state)
				this.#classes.delete(element)
			}
		const dirty = this.#document.dirty
		if (dirty !== this.#observed) {
			this.#observed = dirty
			emitEvent(this.#element, dirty ? VENEER_FORM_EVENTS.dirty : VENEER_FORM_EVENTS.clean)
		}
	}

	// Projects one class set onto each element and records it, so teardown restores authored classes.
	#paint(
		elements: Iterable<Element>,
		classes: Readonly<Record<string, boolean>>,
		present: Set<Element>,
	): void {
		for (const element of elements) {
			present.add(element)
			this.#classes.set(element, projectVeneerClasses(element, classes, this.#classes.get(element)))
		}
	}
}

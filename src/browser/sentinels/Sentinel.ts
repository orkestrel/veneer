import type { FieldValue, FormField, FormInterface } from '@orkestrel/form'
import type { ComponentContext } from '../types.js'
import type { SentinelInterface, SentinelOptions } from './types.js'
import { createForm, isFormError, matchesField, NAME_LIMIT } from '@orkestrel/form'
import { bindEventMap, emitEvent } from '../helpers.js'
import { SENTINEL_DEFAULTS, SENTINEL_EVENTS } from './constants.js'

/** Owns a form document and its unsaved-changes departure listener. */
export class Sentinel implements SentinelInterface {
	#element: HTMLFormElement
	#context: ComponentContext<Sentinel>
	#lifetime = new AbortController()
	#unbind: () => void
	#document: FormInterface
	// Notification history is separate from the document's derived dirty getter.
	#observed = false
	#updating = false
	#resets = new Set<number>()

	/**
	 * Binds a form's controls to a document and listens for departure.
	 * @param element - Form whose current values supply the baseline.
	 * @param context - Registry ownership for this component kind.
	 * @param options - Initial transition hooks.
	 * @throws Thrown when the form package refuses the host's schema.
	 */
	constructor(
		element: HTMLFormElement,
		context: ComponentContext<Sentinel>,
		options: SentinelOptions = SENTINEL_DEFAULTS,
	) {
		this.#element = element
		this.#context = context
		this.#document = this.#create(false)
		context.own(this)
		this.#unbind = bindEventMap(element, SENTINEL_EVENTS, options.on)
		const signal = this.#lifetime.signal
		for (const name of ['input', 'change'])
			element.ownerDocument.addEventListener(name, (event) => this.#receive(event), { signal })
		element.addEventListener('reset', (event) => this.#deferReset(event), { signal })
		element.addEventListener('submit', (event) => this.#receive(event), { signal })
		element.ownerDocument.defaultView?.addEventListener(
			'beforeunload',
			(event) => {
				if (this.dirty) event.preventDefault()
			},
			{ signal },
		)
	}

	/** Returns the guarded form. */
	get element(): HTMLFormElement {
		return this.#element
	}

	/** Reports whether teardown ran. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Reports whether the form document differs from its baseline. */
	get dirty(): boolean {
		return this.#document.dirty
	}

	/** Adopts the controls' values as the saved baseline. */
	clean(): void {
		if (!this.destroyed) this.#replace(false, false)
	}

	/** Releases the form document, listeners, and registry ownership. */
	destroy(): void {
		if (this.destroyed) return
		this.#lifetime.abort()
		const realm = this.#element.ownerDocument.defaultView ?? window
		for (const task of this.#resets) realm.clearTimeout(task)
		this.#resets.clear()
		this.#document.destroy()
		this.#context.release(this)
		this.#unbind()
	}

	#member(control: unknown): control is HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement {
		const realm = this.#element.ownerDocument.defaultView ?? window
		return (
			(control instanceof realm.HTMLInputElement ||
				control instanceof realm.HTMLSelectElement ||
				control instanceof realm.HTMLTextAreaElement) &&
			control.form === this.#element &&
			control.name.length > 0 &&
			control.name.length <= NAME_LIMIT &&
			!(
				control instanceof realm.HTMLInputElement &&
				['file', 'button', 'submit', 'reset', 'image', 'hidden'].includes(control.type)
			)
		)
	}

	#controls(): ReadonlyArray<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement> {
		return Array.from(this.#element.elements).filter((control) => this.#member(control))
	}

	#fields(): readonly FormField[] {
		const realm = this.#element.ownerDocument.defaultView ?? window
		const fields: FormField[] = []
		const controls = this.#controls()
		for (const name of new Set(controls.map((control) => control.name))) {
			const members = controls.filter((control) => control.name === name)
			const first = members[0]
			if (first === undefined) continue
			const kinds = new Set(
				members.map((control) =>
					control instanceof realm.HTMLSelectElement
						? control.multiple
							? 'multiple'
							: 'select'
						: control instanceof realm.HTMLInputElement &&
							  ['checkbox', 'radio'].includes(control.type)
							? control.type
							: 'text',
				),
			)
			if (kinds.size !== 1) continue
			if (first instanceof realm.HTMLSelectElement) {
				const choices = Array.from(
					new Set(Array.from(first.options, (option) => option.value)),
					(value) => ({ value, label: value }),
				)
				fields.push(
					first.multiple
						? { name, control: 'checkbox', choices }
						: { name, control: 'select', choices, open: true },
				)
			} else if (
				first instanceof realm.HTMLInputElement &&
				first.type === 'checkbox' &&
				members.length === 1
			)
				fields.push({ name, control: 'confirm' })
			else if (
				first instanceof realm.HTMLInputElement &&
				['checkbox', 'radio'].includes(first.type)
			) {
				const choices = Array.from(new Set(members.map((control) => control.value)), (value) => ({
					value,
					label: value,
				}))
				fields.push(
					first.type === 'checkbox'
						? { name, control: 'checkbox', choices }
						: { name, control: 'select', choices, open: true },
				)
			} else fields.push({ name, control: 'text' })
		}
		return fields
	}

	#value(field: FormField, defaults: boolean): FieldValue | undefined {
		const realm = this.#element.ownerDocument.defaultView ?? window
		const members = this.#controls().filter((control) => control.name === field.name)
		const first = members[0]
		let value: FieldValue | undefined
		if (first instanceof realm.HTMLSelectElement) {
			const selected = Array.from(first.options).filter((option) =>
				defaults ? option.defaultSelected : option.selected,
			)
			value = first.multiple ? selected.map((option) => option.value) : selected[0]?.value
		} else if (
			first instanceof realm.HTMLInputElement &&
			['checkbox', 'radio'].includes(first.type)
		) {
			const checked = members.filter(
				(control) =>
					control instanceof realm.HTMLInputElement &&
					(defaults ? control.defaultChecked : control.checked),
			)
			value =
				field.control === 'confirm'
					? defaults
						? first.defaultChecked
						: first.checked
					: field.control === 'checkbox'
						? checked.map((control) => control.value)
						: checked[0]?.value
		} else if (
			first instanceof realm.HTMLInputElement ||
			first instanceof realm.HTMLTextAreaElement
		)
			value = defaults ? first.defaultValue : first.value
		return matchesField(field, value) ? value : undefined
	}

	#create(preserve: boolean): FormInterface {
		const fields = this.#fields()
		const values = new Map<string, FieldValue>()
		for (const field of fields) {
			const value =
				preserve && this.#document.field(field.name) !== undefined
					? Object.hasOwn(this.#document.baseline, field.name)
						? this.#document.baseline[field.name]
						: undefined
					: this.#value(field, preserve)
			if (matchesField(field, value)) values.set(field.name, value)
		}
		return createForm(
			{ fields },
			{
				values: Object.fromEntries(values),
				on: { fill: () => this.#announce(), clear: () => this.#announce() },
			},
		)
	}

	#replace(preserve: boolean, submit: boolean): void {
		const document = this.#create(preserve)
		if (submit) this.#document.submit()
		this.#document.destroy()
		this.#document = document
		if (preserve) this.#sync()
		else this.#announce()
	}

	#sync(): void {
		const values = new Map<string, FieldValue>()
		const absent: string[] = []
		for (const field of this.#document.schema.fields) {
			const value = this.#value(field, false)
			if (value === undefined) absent.push(field.name)
			else values.set(field.name, value)
		}
		this.#updating = true
		try {
			this.#document.fill(Object.fromEntries(values))
			for (const name of absent) this.#document.fill(name, undefined)
		} finally {
			this.#updating = false
		}
		this.#announce()
	}

	#receive(event: Event): void {
		if (this.destroyed) return
		try {
			if (event.type === 'submit') {
				this.#replace(false, true)
				return
			}
			const target = event.target
			if (!this.#member(target)) return
			const fields = this.#fields()
			if (!fields.some((field) => field.name === target.name)) return
			if (
				fields.length !== this.#document.schema.fields.length ||
				fields.some((field) => this.#document.field(field.name) === undefined)
			) {
				this.#replace(true, false)
				return
			}
			const field = this.#document.field(target.name)
			if (field !== undefined) this.#document.fill(field.name, this.#value(field, false))
		} catch (error) {
			if (!isFormError(error)) throw error
		}
	}

	#deferReset(event: Event): void {
		const realm = this.#element.ownerDocument.defaultView ?? window
		// The reset event precedes the browser's restoration of default values.
		const task = realm.setTimeout(() => {
			this.#resets.delete(task)
			if (this.destroyed || event.defaultPrevented) return
			try {
				this.#sync()
			} catch (error) {
				if (!isFormError(error)) throw error
			}
		}, 0)
		this.#resets.add(task)
	}

	#announce(): void {
		if (this.destroyed || this.#updating) return
		const dirty = this.dirty
		if (dirty === this.#observed) return
		this.#observed = dirty
		emitEvent(this.#element, dirty ? SENTINEL_EVENTS.dirty : SENTINEL_EVENTS.clean)
	}
}

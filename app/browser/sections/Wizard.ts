import type { VeneerComponentInterface, VeneerWizardInterface } from '@src/browser'
import { isFormControl } from '@orkestrel/form/browser'
import { VENEER_WIZARD_EVENTS, createVeneerWizard } from '@src/browser'
import { paintState, showPane } from '../helpers.js'

/** Words the refusals of each form in steps, fills its review, and shows its result; nothing moves on load. */
export class Wizard implements VeneerComponentInterface {
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()
	readonly #wizards: readonly VeneerWizardInterface[]

	/** Starts every form in steps inside the host.
	 * @param element - The element that holds the specimens.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
		this.#wizards = [...element.querySelectorAll<HTMLFormElement>('form[data-vn-wizard]')].map(
			(form) => createVeneerWizard(form),
		)
		for (const wizard of this.#wizards) {
			this.#refuse(wizard)
			this.#review(wizard)
			this.#finish(wizard)
		}
	}

	/** Returns the element that holds the specimens. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Reports whether the specimens have released their listeners and their wizards. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Releases every listener and ends every wizard, so each form shows all of its steps. */
	destroy(): void {
		this.#lifetime.abort()
		for (const wizard of this.#wizards) wizard.destroy()
	}

	#refuse({ element: form }: VeneerWizardInterface): void {
		const line = form.querySelector<HTMLElement>('[data-tone]')
		const glyph = line?.querySelector('.status-dot')
		if (!line || !glyph) return
		const listenerOptions = { signal: this.#lifetime.signal, capture: true }
		form.addEventListener(
			'invalid',
			({ target }) => {
				paintState(line, glyph, 'danger')
				this.#need(target)
			},
			listenerOptions,
		)
		form.addEventListener('input', ({ target }) => this.#need(target), listenerOptions)
		form.addEventListener(
			VENEER_WIZARD_EVENTS.change,
			() => {
				paintState(line, glyph, 'secondary')
				for (const need of form.querySelectorAll('[data-wizard-need]')) need.textContent = ''
			},
			listenerOptions,
		)
	}

	// Says what a refused field needs at the end of its label, and only a check adds the words.
	#need(field: EventTarget | null): void {
		if (!(field instanceof Element) || !isFormControl(field)) return
		const need = field
			.closest('[data-wizard-field]')
			?.querySelector<HTMLElement>('[data-wizard-need]')
		if (!need) return
		const marked = field.closest('.was-validated') !== null
		need.textContent = marked && !field.validity.valid ? (need.dataset.wizardNeed ?? '') : ''
	}

	#review(wizard: VeneerWizardInterface): void {
		const form = wizard.element
		const listenerOptions = { signal: this.#lifetime.signal }
		form.addEventListener(
			VENEER_WIZARD_EVENTS.change,
			() => {
				for (const answer of wizard.step.querySelectorAll<HTMLElement>('[data-wizard-answer]')) {
					const field = form.elements.namedItem(answer.dataset.wizardAnswer ?? '')
					if (field instanceof HTMLSelectElement)
						answer.textContent = field.selectedOptions[0]?.text ?? ''
					else if (field instanceof HTMLInputElement) answer.textContent = field.value
				}
			},
			listenerOptions,
		)
		for (const button of form.querySelectorAll<HTMLElement>('[data-wizard-edit]'))
			button.addEventListener(
				'click',
				() => {
					const step = form.elements.namedItem(button.dataset.wizardEdit ?? '')
					if (step instanceof HTMLFieldSetElement) wizard.show(step)
				},
				listenerOptions,
			)
	}

	#finish(wizard: VeneerWizardInterface): void {
		const form = wizard.element
		const level = form.closest('.level')
		const first = wizard.step
		const listenerOptions = { signal: this.#lifetime.signal }
		form.addEventListener(
			'submit',
			(event) => {
				event.preventDefault()
				showPane(level, 1)
				level?.querySelector<HTMLElement>('[data-wizard-result]')?.focus()
			},
			listenerOptions,
		)
		level?.querySelector('[data-wizard-restart]')?.addEventListener(
			'click',
			() => {
				form.reset()
				showPane(level, 0)
				wizard.show(first)
			},
			listenerOptions,
		)
	}
}

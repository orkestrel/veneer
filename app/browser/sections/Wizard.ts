import type {
	VeneerComponentInterface,
	VeneerFormInterface,
	VeneerWizardInterface,
} from '@src/browser'
import { VENEER_WIZARD_EVENTS, createVeneerForm, createVeneerWizard, showPane } from '@src/browser'

/** Runs the form in steps specimens, fills each review from its form document, and shows its result; nothing moves on load. */
export class Wizard implements VeneerComponentInterface {
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()
	readonly #forms: readonly VeneerFormInterface[]
	readonly #wizards: readonly VeneerWizardInterface[]

	/** Starts every form in steps inside the host.
	 * @param element - The element that holds the specimens.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
		const entries = [...element.querySelectorAll<HTMLFormElement>('form[data-vn-wizard]')].map(
			(form) => {
				const adapter: VeneerFormInterface = createVeneerForm(form, {
					guarded: false,
					binding: {
						on: {
							submit: (receipt) => {
								const level = form.closest('.level')
								showPane(level, 1)
								level?.querySelector<HTMLElement>('[data-wizard-result]')?.focus()
								adapter.document.abort(receipt)
							},
						},
					},
				})
				return { form: adapter, wizard: createVeneerWizard(form) }
			},
		)
		this.#forms = entries.map(({ form }) => form)
		this.#wizards = entries.map(({ wizard }) => wizard)
		for (const { form, wizard } of entries) {
			this.#refuse(wizard)
			this.#review(wizard, form)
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

	/** Releases every listener, form adapter, and wizard, so each form shows all of its steps. */
	destroy(): void {
		this.#lifetime.abort()
		for (const form of this.#forms) form.destroy()
		for (const wizard of this.#wizards) wizard.destroy()
	}

	#refuse({ element: form }: VeneerWizardInterface): void {
		const line = form.querySelector<HTMLElement>('[data-vn-tone]')
		if (!line) return
		const listenerOptions = { signal: this.#lifetime.signal, capture: true }
		form.addEventListener(
			'invalid',
			() => {
				line.dataset.vnTone = 'danger'
			},
			listenerOptions,
		)
		for (const name of [VENEER_WIZARD_EVENTS.change, 'reset'])
			form.addEventListener(
				name,
				() => {
					line.dataset.vnTone = 'secondary'
				},
				listenerOptions,
			)
	}

	#review(wizard: VeneerWizardInterface, adapter: VeneerFormInterface): void {
		const form = wizard.element
		const listenerOptions = { signal: this.#lifetime.signal }
		form.addEventListener(
			VENEER_WIZARD_EVENTS.change,
			() => {
				for (const answer of wizard.step.querySelectorAll<HTMLElement>('[data-wizard-answer]')) {
					const name = answer.dataset.wizardAnswer ?? ''
					const raw = adapter.document.values[name]
					const field = adapter.document.field(name)
					const choice =
						field?.control === 'select'
							? field.choices.find((option) => option.value === raw)
							: undefined
					answer.textContent = choice?.label ?? (raw === undefined ? '' : String(raw))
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

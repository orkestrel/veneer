import type { VeneerComponentInterface } from '@src/browser'
import type { SpecimenTone } from '../types.js'
import { showPane } from '@src/browser'
import { delayAnswer, findExample, readClock, writeState } from '../helpers.js'

/** Runs the pricing, newsletter, prelaunch, and error page specimens from their own controls; nothing starts on load. */
export class Offers implements VeneerComponentInterface {
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()

	/**
	 * Binds every specimen inside the host.
	 * @param element - The element that holds the specimens.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
		for (const link of this.#collect(element, '[data-offers-page]'))
			this.#listen(link, 'click', (event) => this.#open(event, link))
		for (const choice of this.#collect(element, '[data-offers-billing]'))
			this.#listen(choice, 'change', () => this.#price(choice))
		for (const button of this.#collect(element, '[data-offers-choose]'))
			this.#listen(button, 'click', () => this.#choose(button))
		for (const host of this.#collect(element, '[data-offers-signup]')) this.#enlist(host)
		for (const form of this.#collect(element, '[data-offers-search]'))
			this.#listen(form, 'submit', (event) => this.#search(event, form))
		for (const button of this.#collect(element, '[data-offers-retry]'))
			this.#listen(button, 'click', () => this.#retry(button))
	}

	/** Returns the element that holds the specimens. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Reports whether the specimens have released their listeners. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Releases every listener and leaves each specimen as it stands. */
	destroy(): void {
		this.#lifetime.abort()
	}

	#collect(host: Element | null, selector: string): readonly HTMLElement[] {
		return [...(host?.querySelectorAll<HTMLElement>(selector) ?? [])]
	}

	#listen(target: EventTarget, name: string, execute: (event: Event) => void): void {
		target.addEventListener(name, execute, { signal: this.#lifetime.signal })
	}

	#say(part: Element, text: string, tone: SpecimenTone, busy = false): void {
		const line = findExample(part).querySelector<HTMLElement>('[data-vn-tone]')
		if (line) writeState(line, text, tone, busy)
	}

	// The specimen stands for a page of its own, so its links leave the address of the showcase alone.
	#open(event: Event, link: HTMLElement): void {
		event.preventDefault()
		this.#say(link, `Page: ${link.dataset.offersPage ?? ''}`, 'secondary')
	}

	// A year costs ten monthly payments, so the saving is the two that are left out.
	#price(choice: HTMLElement): void {
		const annual = choice instanceof HTMLInputElement && choice.value === 'annual'
		for (const plan of this.#collect(findExample(choice), '[data-offers-plan]')) {
			const monthly = Number(plan.dataset.offersPlan)
			this.#write(plan, '[data-offers-price]', this.#format(annual ? monthly * 10 : monthly))
			this.#write(plan, '[data-offers-period]', annual ? 'a year' : 'a month')
			this.#write(
				plan,
				'[data-offers-saving]',
				annual ? `Saves ${this.#format(monthly * 2)} a year` : 'Billed each month',
			)
		}
		this.#say(choice, annual ? 'A year costs ten months' : 'Prices for each month', 'secondary')
	}

	#choose(button: HTMLElement): void {
		const plan = button.closest('[data-offers-plan]')
		const [name, price, period] = ['h3', '[data-offers-price]', '[data-offers-period]'].map(
			(selector) => plan?.querySelector(selector)?.textContent ?? '',
		)
		this.#say(button, `${name} chosen, ${price} ${period}`, 'success')
	}

	#format(euros: number): string {
		return `€${euros.toLocaleString('en')}`
	}

	#write(host: Element, selector: string, text: string): void {
		const part = host.querySelector(selector)
		if (part) part.textContent = text
	}

	#enlist(host: HTMLElement): void {
		const field = host.querySelector<HTMLInputElement>('[type="email"]')
		if (!field) return
		for (const form of this.#collect(host, '[data-offers-form]')) {
			this.#listen(form, 'submit', (event) => this.#answer(event, host, field))
			this.#listen(form, 'input', ({ target }) => {
				for (const part of this.#collect(form, '[data-offers-refusal]'))
					if (target instanceof Node && part.contains(target)) this.#mark(part, false)
			})
		}
		for (const button of this.#collect(host, '[data-offers-edit]'))
			this.#listen(button, 'click', () => {
				this.#write(host, '[data-offers-address]', '')
				this.#show(host, field)
			})
		for (const button of this.#collect(host, '[data-offers-close]'))
			this.#listen(button, 'click', () => {
				showPane(host.querySelector('.level'), 2)
				this.#say(host, 'Prompt closed', 'secondary')
				host.querySelector<HTMLElement>('[data-offers-open]')?.focus()
			})
		for (const button of this.#collect(host, '[data-offers-open]'))
			this.#listen(button, 'click', () => this.#show(host, field))
	}

	#show(host: HTMLElement, field: HTMLInputElement): void {
		showPane(host.querySelector('.level'), 0)
		this.#say(host, 'No address sent', 'secondary')
		field.focus()
	}

	#answer(event: Event, host: HTMLElement, field: HTMLInputElement): void {
		event.preventDefault()
		const refused = this.#collect(host, '[data-offers-refusal]').filter((part) => {
			const invalid = this.#refuse(part)
			this.#mark(part, invalid)
			return invalid
		})
		const [first] = refused
		if (first) {
			this.#say(host, first.dataset.offersRefusal ?? '', 'danger')
			this.#inputs(first)[0]?.focus()
			return
		}
		this.#write(host, '[data-offers-address]', field.value)
		this.#write(
			host,
			'[data-offers-topics]',
			new Intl.ListFormat('en').format(
				this.#collect(host, 'fieldset :checked').map((topic) => topic.getAttribute('value') ?? ''),
			),
		)
		showPane(host.querySelector('.level'), 1)
		this.#say(host, 'Address taken', 'success')
		// The form leaves with its button, so the focus moves to the one control of the confirmation.
		host.querySelector<HTMLElement>('[data-offers-edit]')?.focus()
	}

	#inputs(part: HTMLElement): readonly HTMLInputElement[] {
		return part instanceof HTMLInputElement ? [part] : [...part.querySelectorAll('input')]
	}

	// No native rule asks a group of boxes for one choice, so the group reads its own boxes.
	#refuse(part: HTMLElement): boolean {
		return part instanceof HTMLInputElement
			? !part.checkValidity()
			: this.#inputs(part).every((box) => !box.checked)
	}

	#mark(part: HTMLElement, invalid: boolean): void {
		for (const input of this.#inputs(part)) {
			input.classList.toggle('is-invalid', invalid)
			if (invalid) input.setAttribute('aria-invalid', 'true')
			else input.removeAttribute('aria-invalid')
		}
	}

	#search(event: Event, form: HTMLElement): void {
		event.preventDefault()
		const field = form.querySelector('input')
		if (!field) return
		const words = field.value.trim()
		this.#mark(field, words === '')
		this.#say(
			form,
			words === '' ? 'Enter a word to search for' : `Page: Search for ${words}`,
			words === '' ? 'danger' : 'secondary',
		)
		field.focus()
	}

	#retry(button: HTMLElement): void {
		if (button.ariaDisabled === 'true') return
		button.ariaDisabled = 'true'
		this.#say(button, 'Loading the page', 'secondary', true)
		delayAnswer(this.#lifetime.signal, () => {
			button.ariaDisabled = null
			this.#say(button, `${button.dataset.offersRetry ?? ''} ${readClock()}`, 'danger')
		})
	}
}

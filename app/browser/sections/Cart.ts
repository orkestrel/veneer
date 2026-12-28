import type { FormSubmission } from '@orkestrel/form'
import type { VeneerComponentInterface, VeneerFormInterface } from '@src/browser'
import type { SpecimenTone } from '../types.js'
import {
	BOOTSTRAP_OFFCANVAS_EVENTS,
	createBootstrapOffcanvas,
	createVeneerForm,
	returnFocus,
	showPane,
	writeStatus,
} from '@src/browser'

/** Computes each cart and its summary in cents, and runs the checkout that takes an order over; nothing starts on load and nothing is sent. */
export class Cart implements VeneerComponentInterface {
	readonly #money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'EUR' })
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()
	readonly #adapters = new Map<HTMLFormElement, AbortController>()

	/**
	 * Binds every cart and every checkout form inside the host.
	 * @param element - The element that holds the specimens.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
		for (const host of element.querySelectorAll<HTMLElement>('[data-cart-basket]'))
			this.#basket(host)
		for (const form of element.querySelectorAll<HTMLFormElement>('[data-cart-form]'))
			this.#checkout(form)
	}

	/** Returns the element that holds the specimens. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Reports whether the specimens have released their listeners. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Releases every listener and checkout form adapter. */
	destroy(): void {
		this.#lifetime.abort()
		for (const lifetime of this.#adapters.values()) lifetime.abort()
		this.#adapters.clear()
	}

	#listen(target: EventTarget, name: string, execute: (event: Event) => void): void {
		target.addEventListener(name, execute, { signal: this.#lifetime.signal })
	}

	// Listens for a press on any control of a host that the selector matches.
	#press(
		host: HTMLElement,
		selector: string,
		execute: (control: HTMLElement, event: Event) => void,
	): void {
		this.#listen(host, 'click', (event) => {
			const control =
				event.target instanceof Element ? event.target.closest<HTMLElement>(selector) : null
			if (control !== null) execute(control, event)
		})
	}

	#say(host: HTMLElement, text: string, tone: SpecimenTone = 'secondary'): void {
		const line = host.querySelector<HTMLElement>('[data-vn-tone]')
		if (line !== null) writeStatus(line, text, tone)
	}

	#basket(host: HTMLElement): void {
		this.#press(host, '[data-cart-step]', (button) => {
			const field = button.closest('[data-cart-line]')?.querySelector('input')
			if (!field || button.ariaDisabled === 'true') return
			if (button.dataset.cartStep === 'up') field.stepUp()
			else field.stepDown()
			this.#count(host, field)
		})
		this.#listen(host, 'input', ({ target }) => {
			if (target instanceof HTMLInputElement) this.#count(host, target)
		})
		// A quantity left unreadable returns to the last one that counted.
		this.#listen(host, 'change', ({ target }) => {
			if (!(target instanceof HTMLInputElement) || target.validity.valid) return
			const line = target.closest<HTMLElement>('[data-cart-line]')
			if (line === null) return
			target.value = line.dataset.cartCount ?? target.min
			this.#mark(target)
			this.#say(host, `${this.#name(line)} stays at ${target.value}.`)
		})
		this.#press(host, '[data-cart-remove]', (button) => {
			const line = button.closest<HTMLElement>('[data-cart-line]')
			if (line === null) return
			const kept = this.#kept(host)
			const index = kept.indexOf(line)
			const next = kept[index + 1] ?? kept[index - 1]
			line.dataset.cartLine = String(this.#removed(host).length + 1)
			const total = this.#write(host)
			// The pressed button leaves with its line, so the focus moves to the next line, the one before it, or Undo.
			const heir = (next ?? host).querySelector<HTMLElement>(
				next ? '[data-cart-remove]' : '[data-cart-undo]',
			)
			if (heir !== null) returnFocus(line, undefined, { fallback: [heir] })
			this.#say(
				host,
				`${this.#name(line)} is removed. ${next ? `The total is ${total}.` : 'The cart is empty.'}`,
			)
		})
		this.#press(host, '[data-cart-undo]', (button) => {
			const line = this.#latest(host)
			if (line === undefined) return
			line.dataset.cartLine = ''
			const total = this.#write(host)
			const heir = line.querySelector<HTMLElement>('[data-cart-remove]')
			if (heir !== null) returnFocus(button, undefined, { fallback: [heir] })
			this.#say(host, `${this.#name(line)} is back. The total is ${total}.`)
		})
		this.#press(host, '[data-cart-checkout]', (button) => this.#order(host, button))
	}

	#lines(host: HTMLElement): readonly HTMLElement[] {
		return [...host.querySelectorAll<HTMLElement>('[data-cart-line]')]
	}

	#kept(host: HTMLElement): readonly HTMLElement[] {
		return this.#lines(host).filter((line) => line.dataset.cartLine === '')
	}

	#removed(host: HTMLElement): readonly HTMLElement[] {
		return this.#lines(host).filter((line) => line.dataset.cartLine !== '')
	}

	// Each removed line holds its place in the order of removal, and Undo walks that order back.
	#latest(host: HTMLElement): HTMLElement | undefined {
		const removed = this.#removed(host)
		return removed.find((line) => Number(line.dataset.cartLine) === removed.length)
	}

	#name(line: Element): string {
		return line.querySelector('[data-cart-name]')?.textContent.trim() ?? ''
	}

	#mark(field: HTMLInputElement): void {
		field.classList.toggle('is-invalid', !field.validity.valid)
		field.setAttribute('aria-invalid', String(!field.validity.valid))
	}

	#count(host: HTMLElement, field: HTMLInputElement): void {
		const line = field.closest<HTMLElement>('[data-cart-line]')
		if (line === null) return
		const name = this.#name(line)
		this.#mark(field)
		if (!field.validity.valid) {
			this.#say(host, `${name} takes a whole number from ${field.min} to ${field.max}.`, 'danger')
			return
		}
		line.dataset.cartCount = String(field.valueAsNumber)
		const total = this.#write(host)
		const amount = line.querySelector('[data-cart-amount]')?.textContent ?? ''
		this.#say(host, `${name}: ${field.valueAsNumber} for ${amount}. The total is ${total}.`)
	}

	#format(cents: number): string {
		return this.#money.format(cents / 100)
	}

	// Writes every amount, count, and part of a cart from the price and the quantity its lines hold.
	#write(host: HTMLElement): string {
		const kept = this.#kept(host)
		for (const line of this.#lines(host)) {
			line.classList.toggle('d-none', !kept.includes(line))
			const amount = line.querySelector('[data-cart-amount]')
			if (amount !== null) amount.textContent = this.#format(this.#amount(line))
			const field = line.querySelector('input')
			for (const button of line.querySelectorAll<HTMLElement>('[data-cart-step]'))
				button.ariaDisabled = String(
					line.dataset.cartCount === (button.dataset.cartStep === 'up' ? field?.max : field?.min),
				)
		}
		const subtotal = kept.reduce((sum, line) => sum + this.#amount(line), 0)
		const free = subtotal === 0 || subtotal >= Number(host.dataset.cartFree)
		const shipping = free ? 0 : Number(host.dataset.cartShipping)
		const tax = Math.round((subtotal * Number(host.dataset.cartTax)) / 100)
		const total = this.#format(subtotal + shipping + tax)
		const sums = new Map([
			['subtotal', this.#format(subtotal)],
			['shipping', free ? 'Free' : this.#format(shipping)],
			['tax', this.#format(tax)],
			['total', total],
		])
		for (const sum of host.querySelectorAll<HTMLElement>('[data-cart-sum]'))
			sum.textContent = sums.get(sum.dataset.cartSum ?? '') ?? ''
		const count = kept.reduce((sum, line) => sum + Number(line.dataset.cartCount), 0)
		for (const tally of host.querySelectorAll('[data-cart-tally]'))
			tally.textContent = String(count)
		for (const part of host.querySelectorAll('[data-cart-full]'))
			part.classList.toggle('d-none', kept.length === 0)
		for (const part of host.querySelectorAll('[data-cart-empty]'))
			part.classList.toggle('d-none', kept.length > 0)
		const undo = host.querySelector<HTMLElement>('[data-cart-undo]')
		const latest = this.#latest(host)
		undo?.classList.toggle('invisible', latest === undefined)
		if (undo && latest) undo.ariaLabel = `Undo, bring back ${this.#name(latest)}`
		return total
	}

	#amount(line: HTMLElement): number {
		return Number(line.dataset.cartPrice) * Number(line.dataset.cartCount)
	}

	// Hands the amounts of a cart to the checkout, and leads the person to its heading.
	#order(host: HTMLElement, button: HTMLElement): void {
		const form = this.#element.querySelector<HTMLFormElement>('[data-cart-form]')
		if (form === null) return
		if (form.querySelector('fieldset:disabled') !== null) this.#open(form)
		for (const sum of form.querySelectorAll<HTMLElement>('[data-cart-sum]'))
			sum.textContent =
				host.querySelector(`[data-cart-sum="${sum.dataset.cartSum ?? ''}"]`)?.textContent ?? ''
		const heading = form.querySelector<HTMLElement>('h3[tabindex]')
		const panel = button.closest<HTMLElement>('.offcanvas')
		if (panel === null) {
			heading?.focus()
			return
		}
		// The closed drawer returns the focus to its button first, so the heading takes it after that.
		panel.addEventListener(BOOTSTRAP_OFFCANVAS_EVENTS.hidden, () => heading?.focus(), {
			once: true,
			signal: this.#lifetime.signal,
		})
		createBootstrapOffcanvas(panel).hide()
	}

	#checkout(form: HTMLFormElement): void {
		const rest = form.querySelector('[role="status"]')?.textContent ?? ''
		const level = form.querySelector('.level')
		this.#bind(form)
		this.#press(form, '[data-cart-edit]', (button) => {
			for (const set of form.querySelectorAll('fieldset')) set.disabled = false
			showPane(level, 0)
			const heir = form.querySelector<HTMLElement>('input, select')
			if (heir !== null) returnFocus(button, undefined, { fallback: [heir] })
			this.#say(form, rest)
		})
		this.#press(form, '[data-cart-pay]', (_button, event) => {
			// The second press of a double tap on Review lands on Pay, and it pays nothing.
			if (event instanceof MouseEvent && event.detail > 1) return
			this.#turn(form, 2)
			this.#say(
				form,
				`Paid ${form.querySelector('[data-cart-sum="total"]')?.textContent ?? ''}.`,
				'success',
			)
		})
		this.#press(form, '[data-cart-restart]', (button) => {
			this.#open(form)
			const heir = form.querySelector<HTMLElement>('input, select')
			if (heir !== null) returnFocus(button, undefined, { fallback: [heir] })
			this.#say(form, rest)
		})
	}

	#bind(form: HTMLFormElement): void {
		const adapter: VeneerFormInterface = createVeneerForm(form, {
			guarded: false,
			binding: { on: { submit: (receipt) => this.#review(form, adapter, receipt) } },
			on: {
				refuse: ({ detail }) => {
					const count = detail.fields.length
					this.#say(
						form,
						count === 1 ? '1 field needs an answer.' : `${count} fields need an answer.`,
						'danger',
					)
				},
			},
		})
		const lifetime = new AbortController()
		this.#adapters.set(form, lifetime)
		lifetime.signal.addEventListener('abort', () => adapter.destroy(), { once: true })
	}

	#review(form: HTMLFormElement, adapter: VeneerFormInterface, receipt: FormSubmission): void {
		for (const entry of form.querySelectorAll<HTMLElement>('[data-cart-entry]'))
			entry.textContent = this.#answer(adapter, receipt, entry.dataset.cartEntry ?? '')
		for (const set of form.querySelectorAll('fieldset')) set.disabled = true
		this.#turn(form, 1)
		this.#say(form, 'Check the details, then pay.')
		adapter.document.abort(receipt)
	}

	// Returns an answer as the review shows it: the name of a choice, and the last digits of a card.
	#answer(adapter: VeneerFormInterface, receipt: FormSubmission, name: string): string {
		const raw = receipt.values[name]
		const field = adapter.document.field(name)
		if (field?.control === 'select')
			return field.choices.find((choice) => choice.value === raw)?.label ?? ''
		const text = typeof raw === 'string' ? raw : ''
		return name === 'card' ? text.replaceAll(/\D/gu, '').slice(-4) : text.trim()
	}

	// Shows a step and moves the focus to its heading, because the pressed button leaves with its step.
	#turn(form: HTMLFormElement, step: number): void {
		const level = form.querySelector('.level')
		const previous = level?.querySelector<HTMLElement>(':scope > .active')
		showPane(level, step)
		const heading = level?.children[step]?.querySelector<HTMLElement>('[tabindex="-1"]')
		if (previous && heading) returnFocus(previous, undefined, { fallback: [heading] })
	}

	// Returns the form to its sample answers and its first step.
	#open(form: HTMLFormElement): void {
		this.#adapters.get(form)?.abort()
		this.#adapters.delete(form)
		for (const set of form.querySelectorAll('fieldset')) set.disabled = false
		form.reset()
		this.#bind(form)
		showPane(form.querySelector('.level'), 0)
	}
}

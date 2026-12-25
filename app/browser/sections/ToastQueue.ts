import type {
	ComponentInterface,
	VeneerConfirmInterface,
	VeneerToasterInput,
	VeneerToasterInterface,
} from '@src/browser'
import type { SpecimenTone } from '../types.js'
import { createVeneerConfirm, createVeneerToaster } from '@src/browser'
import { writeState } from '../helpers.js'

/** Runs the toast queue specimens from their own controls, in one stack; nothing starts on load. */
export class ToastQueue implements ComponentInterface {
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()
	readonly #stack: HTMLElement | null
	// The stack's place as the page authors it, which destroy returns.
	readonly #place: string
	readonly #confirm: VeneerConfirmInterface | undefined
	#toaster: VeneerToasterInterface | undefined

	/** Binds every queue specimen inside the host.
	 * @param element - The element that holds the toast queue specimens and their stack.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
		this.#stack = element.querySelector<HTMLElement>('[data-vn-toaster]')
		this.#place = this.#stack?.className ?? ''
		this.#receipts()
		this.#confirm = this.#admission()
		this.#position()
		this.#note()
	}

	/** Returns the element that holds the toast queue specimens and their stack. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Reports whether the specimens have released their listeners and the stack. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Empties the stack, returns every control and the stack's place to the authored state, and releases every listener. */
	destroy(): void {
		if (this.destroyed) return
		this.#lifetime.abort()
		this.#confirm?.destroy()
		this.#toaster?.destroy()
		if (this.#stack !== null) this.#stack.className = this.#place
		for (const input of this.#element.querySelectorAll('input'))
			input.checked = input.defaultChecked
		this.#element.querySelector<HTMLFormElement>('[data-toast-queue-note]')?.reset()
		for (const option of this.#element.querySelectorAll('option'))
			option.selected = option.defaultSelected
		this.#write('Receipts are admitted.', 'secondary')
	}

	#listen(target: EventTarget | null, name: string, execute: (event: Event) => void): void {
		target?.addEventListener(name, execute, { signal: this.#lifetime.signal })
	}

	// A button that names a key sends its receipt five times in one press.
	#receipts(): void {
		for (const button of this.#element.querySelectorAll<HTMLElement>('[data-toast-queue-push]'))
			this.#listen(button, 'click', () => {
				const key = button.dataset.toastQueueKey
				const alert = button.dataset.vnSeverity === 'alert'
				for (let count = 0; count < (key === undefined ? 1 : 5); count += 1)
					this.#push({
						text: button.dataset.toastQueuePush ?? '',
						template: button.dataset.toastQueueTemplate ?? 'receipt',
						severity: alert ? 'alert' : 'status',
						silent: button.hasAttribute('data-vn-silent'),
						...(key === undefined ? {} : { key }),
					})
			})
	}

	#admission(): VeneerConfirmInterface | undefined {
		const clear = this.#element.querySelector<HTMLButtonElement>('[data-toast-queue-clear]')
		this.#listen(clear, 'click', () => this.#toaster?.clear())
		this.#listen(this.#element.querySelector('#toast-queue-refuse'), 'change', () => this.#rest())
		return clear === null
			? undefined
			: createVeneerConfirm(clear, {
					// With no toast in the stack the press drops nothing, so it needs no second one.
					when: () => (this.#toaster?.toasts.size ?? 0) > 0,
					on: {
						arm: () => this.#write('Press again to drop every receipt.', 'warning'),
						disarm: () => this.#rest(),
					},
				})
	}

	#position(): void {
		const place = this.#element.querySelector<HTMLSelectElement>('[data-toast-queue-position]')
		const orders = this.#element.querySelectorAll('[name="toast-queue-order"]')
		for (const control of [place, ...orders])
			this.#listen(control, 'change', () => {
				if (place === null || this.#stack === null) return
				for (const { value } of place.options) this.#stack.classList.remove(...value.split(' '))
				this.#stack.classList.add(...place.value.split(' '))
				// The order is read one time, when the stack is built.
				this.#toaster?.destroy()
				this.#toaster = undefined
				this.#pair()
			})
		this.#listen(this.#element.querySelector('[data-toast-queue-pair]'), 'click', () =>
			this.#pair(),
		)
	}

	#note(): void {
		this.#listen(this.#element.querySelector('[data-toast-queue-note]'), 'submit', (event) => {
			event.preventDefault()
			this.#push({ text: 'Note saved.' })
		})
	}

	#pair(): void {
		for (const text of ['Truck 1 checked in.', 'Truck 2 checked in.']) this.#push({ text })
	}

	#rest(): void {
		if (this.#refusing()) this.#write('Receipts are refused.', 'warning')
		else this.#write('Receipts are admitted.', 'secondary')
	}

	#refusing(): boolean {
		return this.#element.querySelector('#toast-queue-refuse:checked') !== null
	}

	#write(text: string, tone: SpecimenTone): void {
		const line = this.#element.querySelector<HTMLElement>('[data-toast-queue-line]')
		if (line !== null) writeState(line, text, tone)
	}

	#push(input: VeneerToasterInput): void {
		if (this.#stack === null) return
		const descending = this.#element.querySelector('[value="descending"]:checked') !== null
		this.#toaster ??= createVeneerToaster(this.#stack, {
			order: descending ? 'descending' : 'ascending',
			on: {
				admit: (event) => {
					if (!this.#refusing()) return
					event.preventDefault()
					this.#write('Receipt refused.', 'warning')
				},
			},
		})
		this.#toaster.push(input)
	}
}

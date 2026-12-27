import type {
	VeneerComponentInterface,
	VeneerConfirmInterface,
	VeneerToasterInput,
	VeneerToasterInterface,
} from '@src/browser'
import type { SpecimenTone } from '../types.js'
import { createVeneerConfirm, createVeneerToaster } from '@src/browser'
import { clearStacks, findExample, writeState } from '../helpers.js'

/** Runs the toast queue specimens from their own controls, each in the stack of its example; nothing starts on load. */
export class ToastQueue implements VeneerComponentInterface {
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()
	readonly #toasters = new Map<HTMLElement, VeneerToasterInterface>()
	// The place of each moved stack as the page authors it, which destroy returns.
	readonly #places = new Map<HTMLElement, string>()
	readonly #confirm: VeneerConfirmInterface | undefined

	/** Binds every queue specimen inside the host.
	 * @param element - The element that holds the toast queue specimens.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
		this.#receipts()
		this.#confirm = this.#admission()
		this.#position()
		this.#note()
	}

	/** Returns the element that holds the toast queue specimens. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Reports whether the specimens have released their listeners and their stacks. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Empties the stacks, returns every control and the place of each stack to the authored state, and releases every listener. */
	destroy(): void {
		if (this.destroyed) return
		this.#lifetime.abort()
		this.#confirm?.destroy()
		for (const toaster of this.#toasters.values()) toaster.destroy()
		for (const [stack, place] of this.#places) stack.className = place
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
					this.#push(button, {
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
		const stack = clear && this.#stack(clear)
		this.#listen(clear, 'click', () => stack && this.#toasters.get(stack)?.clear())
		this.#listen(this.#element.querySelector('#toast-queue-refuse'), 'change', () => this.#rest())
		return clear === null
			? undefined
			: createVeneerConfirm(clear, {
					// With no toast in the stack the press drops nothing, so it needs no second one.
					when: () => (stack ? (this.#toasters.get(stack)?.toasts.size ?? 0) : 0) > 0,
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
				const stack = place && this.#stack(place)
				if (!place || !stack) return
				this.#places.set(stack, this.#places.get(stack) ?? stack.className)
				for (const { value } of place.options) stack.classList.remove(...value.split(' '))
				stack.classList.add(...place.value.split(' '))
				// The order is read one time, when the stack is built.
				this.#toasters.get(stack)?.destroy()
				this.#toasters.delete(stack)
				this.#pair(place)
			})
		const pair = this.#element.querySelector<HTMLElement>('[data-toast-queue-pair]')
		this.#listen(pair, 'click', () => pair && this.#pair(pair))
	}

	#note(): void {
		const form = this.#element.querySelector<HTMLElement>('[data-toast-queue-note]')
		this.#listen(form, 'submit', (event) => {
			event.preventDefault()
			if (form) this.#push(form, { text: 'Note saved.' })
		})
	}

	#pair(control: HTMLElement): void {
		for (const text of ['Truck 1 checked in.', 'Truck 2 checked in.']) this.#push(control, { text })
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

	#stack(control: HTMLElement): HTMLElement | null {
		return findExample(control).querySelector<HTMLElement>('[data-vn-toaster]')
	}

	#push(control: HTMLElement, input: VeneerToasterInput): void {
		const stack = this.#stack(control)
		if (stack !== null) (this.#toasters.get(stack) ?? this.#open(stack)).push(input)
	}

	#open(stack: HTMLElement): VeneerToasterInterface {
		const example = findExample(stack)
		const descending = example.querySelector('[value="descending"]:checked') !== null
		const toaster = createVeneerToaster(stack, {
			order: descending ? 'descending' : 'ascending',
			on: {
				admit: (event) => {
					if (example.querySelector('#toast-queue-refuse:checked') === null) {
						clearStacks(this.#toasters, stack)
						return
					}
					event.preventDefault()
					this.#write('Receipt refused.', 'warning')
				},
			},
		})
		this.#toasters.set(stack, toaster)
		return toaster
	}
}

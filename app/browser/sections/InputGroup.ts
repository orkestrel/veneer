import { writeStatus } from '@src/browser'
import type { VeneerComponentInterface } from '@src/browser'

/** Runs the input group specimens from their own controls; nothing starts on load. */
export class InputGroup implements VeneerComponentInterface {
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()

	/** Binds every compound field inside the host.
	 * @param element - The element that holds the input group specimens.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
		this.#notes()
	}

	/** Returns the element that holds the input group specimens. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Reports whether the specimens have released their listeners. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Releases every listener. */
	destroy(): void {
		this.#lifetime.abort()
	}

	#listen(target: HTMLElement, name: string, execute: (event: Event) => void): void {
		target.addEventListener(name, execute, { signal: this.#lifetime.signal })
	}

	#notes(): void {
		for (const form of this.#element.querySelectorAll<HTMLElement>('[data-input-group-note]')) {
			const box = form.querySelector<HTMLElement>('[data-input-group-field]')
			const chip = box?.querySelector('[data-input-group-chip]')
			const name = chip?.querySelector('span')
			const remove = chip?.querySelector('button')
			const input = box?.querySelector('input')
			const line = form.querySelector<HTMLElement>('[data-input-group-line]')
			if (!box || !chip || !name || !remove || !input || !line) continue
			for (const button of form.querySelectorAll<HTMLButtonElement>('[data-input-group-pick]'))
				this.#listen(button, 'click', () => {
					const code = button.dataset.inputGroupPick ?? ''
					name.textContent = code
					remove.setAttribute('aria-label', `Remove ${code}`)
					if (!chip.isConnected) box.prepend(chip)
					writeStatus(line, 'No note added.', 'secondary')
					input.focus()
				})
			// The box wears its ring while it holds focus, so a press inside it leaves focus in the input.
			this.#listen(box, 'mousedown', (event) => {
				if (event.target === input) return
				event.preventDefault()
				input.focus()
			})
			this.#listen(box, 'click', (event) => {
				if (event.target === remove) chip.remove()
			})
			this.#listen(input, 'keydown', (event) => {
				if (event instanceof KeyboardEvent && event.key === 'Backspace' && input.value === '')
					chip.remove()
			})
			this.#listen(form, 'submit', (event) => {
				event.preventDefault()
				const open = chip.isConnected
				const written = input.value.trim() !== ''
				if (open && written) {
					writeStatus(line, `Added to ${name.textContent}.`, 'success')
					input.value = ''
				} else {
					writeStatus(line, open ? 'Enter a note first.' : 'Open a parcel first.', 'danger')
					input.focus()
				}
			})
		}
	}
}

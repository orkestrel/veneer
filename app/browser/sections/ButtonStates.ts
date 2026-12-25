import type { ComponentInterface } from '@src/browser'
import { delayAnswer, readClock, showPane, writeState } from '../helpers.js'

/** Runs the button to receipt from its own controls; nothing starts on load. */
export class ButtonStates implements ComponentInterface {
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()

	/** Binds every receipt form inside the host.
	 * @param element - The element that holds the button state specimens.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
		this.#rate()
	}

	/** Returns the element that holds the button state specimens. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Reports whether the specimens have released their listeners and the save in progress. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Drops the save in progress and releases every listener. */
	destroy(): void {
		this.#lifetime.abort()
	}

	#listen(target: HTMLElement, name: string, execute: (event: Event) => void): void {
		target.addEventListener(name, execute, { signal: this.#lifetime.signal })
	}

	#rate(): void {
		for (const form of this.#element.querySelectorAll<HTMLElement>('[data-button-states-rate]')) {
			const input = form.querySelector('input')
			const save = form.querySelector<HTMLElement>('[type="submit"]')
			const undo = form.querySelector<HTMLElement>('[data-button-states-undo]')
			const line = form.querySelector<HTMLElement>('[data-tone]')
			if (!input || !save || !undo || !line) continue
			this.#listen(form, 'submit', (event) => {
				event.preventDefault()
				if (save.getAttribute('aria-disabled') === 'true') return
				const rate = Number(input.value.trim())
				const refusal = this.#refuse(input.value.trim())
				this.#hold(save, true)
				input.readOnly = true
				undo.classList.add('invisible')
				writeState(line, '')
				delayAnswer(this.#lifetime.signal, () => {
					this.#hold(save, false)
					input.readOnly = false
					input.classList.toggle('is-invalid', refusal !== undefined)
					input.setAttribute('aria-invalid', String(refusal !== undefined))
					if (refusal !== undefined) {
						writeState(line, `Not saved. ${refusal}`, 'danger')
						return
					}
					const text = rate.toFixed(2)
					// The field's default value is the saved value, so Undo restores the value it replaced.
					undo.dataset.buttonStatesUndo = input.defaultValue
					input.defaultValue = text
					input.value = text
					writeState(line, `Saved ${text} at ${readClock()}.`, 'success')
					undo.classList.remove('invisible')
				})
			})
			this.#listen(undo, 'click', () => {
				const text = undo.dataset.buttonStatesUndo ?? ''
				input.defaultValue = text
				input.value = text
				save.focus()
				undo.classList.add('invisible')
				writeState(line, `Undone. The rate is ${text}.`, 'secondary')
			})
		}
	}

	// Returns the reason a typed rate is refused, or nothing for a rate the contract takes.
	#refuse(typed: string): string | undefined {
		if (typed !== '' && !/^(?:\d+(?:\.\d{1,2})?|\.\d{1,2})$/u.test(typed))
			return 'Enter it as 148.50.'
		if (Number(typed) === 0) return 'Enter a rate.'
		return Number(typed) > 200 ? 'The limit is 200.00.' : undefined
	}

	// Paints a button as disabled and leaves it focusable, so the person who pressed it keeps their
	// place; the listener refuses a press while the button is held.
	#hold(button: HTMLElement, held: boolean): void {
		showPane(button.querySelector('.level'), held ? 1 : 0)
		button.setAttribute('aria-disabled', String(held))
	}
}

import type { ComponentInterface } from '@src/browser'
import { delayAnswer, readClock, writeState } from '../helpers.js'

/** Runs the save state in words from its own controls; nothing starts on load. */
export class FormState implements ComponentInterface {
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()

	/** Binds every address form inside the host.
	 * @param element - The element that holds the form state specimens.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
		this.#address()
	}

	/** Returns the element that holds the form state specimens. */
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

	#address(): void {
		for (const form of this.#element.querySelectorAll<HTMLElement>('[data-form-state-address]')) {
			const input = form.querySelector('input')
			const save = form.querySelector<HTMLElement>('[type="submit"]')
			const fill = form.querySelector<HTMLElement>('[data-form-state-fill]')
			const line = form.querySelector<HTMLElement>('[data-tone]')
			if (!input || !save || !fill || !line) continue
			this.#listen(input, 'input', () => writeState(line, 'Unsaved changes', 'warning'))
			this.#listen(fill, 'click', () => {
				if (save.getAttribute('aria-disabled') === 'true') return
				input.value = fill.dataset.formStateFill ?? ''
				writeState(line, 'Unsaved changes', 'warning')
			})
			this.#listen(form, 'submit', (event) => {
				event.preventDefault()
				if (save.getAttribute('aria-disabled') === 'true') return
				save.setAttribute('aria-disabled', 'true')
				input.readOnly = true
				writeState(line, 'Saving', 'primary')
				delayAnswer(this.#lifetime.signal, () => {
					save.setAttribute('aria-disabled', 'false')
					input.readOnly = false
					if (input.value.trim() === '') writeState(line, 'Not saved. Enter an address.', 'danger')
					else writeState(line, `Saved at ${readClock()}`, 'success')
				})
			})
		}
	}
}

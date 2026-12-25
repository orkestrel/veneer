import type { ComponentInterface } from '@src/browser'
import { delayAnswer, readClock, showPane, writeState } from '../helpers.js'

/** Runs the save state in words and the settled clash from their own controls; nothing starts on load. */
export class FormState implements ComponentInterface {
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()

	/** Binds every address form and every field with a clash inside the host.
	 * @param element - The element that holds the form state specimens.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
		this.#address()
		this.#clash()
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

	#clash(): void {
		for (const field of this.#element.querySelectorAll<HTMLElement>('[data-form-state-clash]')) {
			const input = field.querySelector('input')
			const level = field.querySelector('.level')
			const settled = field.querySelector('[data-form-state-settled]')
			const keep = field.querySelector<HTMLElement>('[data-form-state-keep]')
			const accept = field.querySelector<HTMLElement>('[data-form-state-accept]')
			const undo = field.querySelector<HTMLElement>('[data-form-state-undo]')
			const line = field.closest('figure')?.querySelector<HTMLElement>('[data-tone]')
			if (!input || !settled || !keep || !accept || !undo || !line) continue
			const theirs = field.dataset.formStateClash ?? ''
			const rest = line.querySelector('[role="status"]')?.textContent ?? ''
			this.#listen(input, 'input', () => keep.setAttribute('aria-label', `Keep ${input.value}`))
			// Each choice hides the button that holds the focus, so the focus moves to the field.
			this.#listen(keep, 'click', () => {
				settled.textContent = 'Your value stands.'
				showPane(level, 1)
				input.focus()
				writeState(line, `Kept ${input.value} pallets.`, 'success')
			})
			this.#listen(accept, 'click', () => {
				undo.dataset.formStateUndo = input.value
				input.value = theirs
				settled.textContent = 'Their value stands.'
				showPane(level, 1)
				input.focus()
				writeState(line, `Accepted ${theirs} pallets.`, 'success')
			})
			// Undo gives back the value that Accept replaced, and keeps an edit that followed it.
			this.#listen(undo, 'click', () => {
				if (undo.dataset.formStateUndo && input.value === theirs)
					input.value = undo.dataset.formStateUndo
				undo.dataset.formStateUndo = ''
				keep.setAttribute('aria-label', `Keep ${input.value}`)
				showPane(level, 0)
				keep.focus()
				writeState(line, rest, 'secondary')
			})
		}
	}
}

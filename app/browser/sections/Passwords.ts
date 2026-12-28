import { writeStatus } from '@src/browser'
import type { VeneerComponentInterface } from '@src/browser'

/** Answers the forms and the passkey button of the password specimens; it sends nothing. */
export class Passwords implements VeneerComponentInterface {
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()

	/** Binds every form of a password specimen inside the host.
	 * @param element - The element that holds the specimens.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
		for (const form of element.querySelectorAll('form')) this.#answer(form)
	}

	/** Returns the element that holds the specimens. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Reports whether the specimens have released their listeners. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Releases every listener and leaves the fields as they are. */
	destroy(): void {
		this.#lifetime.abort()
	}

	// Words the state line of a form after a submission and a press of Passkey, and rests it at a key.
	#answer(form: HTMLFormElement): void {
		const listenerOptions = { signal: this.#lifetime.signal }
		const line = form.querySelector<HTMLElement>('[data-vn-tone]')
		const rest = line?.children[1]?.textContent ?? ''
		form.addEventListener(
			'submit',
			(event) => {
				event.preventDefault()
				if (line) this.#submit(form, line)
			},
			listenerOptions,
		)
		if (!line) return
		form.addEventListener('input', () => writeStatus(line, rest, 'secondary'), listenerOptions)
		const passkey = form.querySelector<HTMLElement>('[data-passwords-passkey]')
		passkey?.addEventListener(
			'click',
			() => writeStatus(line, passkey.dataset.passwordsPasskey ?? '', 'warning'),
			listenerOptions,
		)
	}

	// Moves the focus to the first field that holds the form back, and names its rule in the line.
	#submit(form: HTMLFormElement, line: HTMLElement): void {
		const field = [
			...form.querySelectorAll<HTMLInputElement>('[data-vn-password] input[name]'),
		].find((input) => input.value === '' || !input.validity.valid)
		if (!field) {
			writeStatus(line, form.dataset.passwordsDone ?? '', 'success')
			return
		}
		field.focus()
		writeStatus(
			line,
			field.validationMessage === ''
				? 'Enter your password.'
				: `Not met: ${field.validationMessage}.`,
			'danger',
		)
	}
}

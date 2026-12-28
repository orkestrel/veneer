import type { VeneerComponentInterface } from '@src/browser'
import { VENEER_PASSWORD_EVENTS } from '@src/browser'
import { writeState } from '../helpers.js'

/** Answers the forms, the passkey button, and the eye glyphs of the password specimens; it sends nothing. */
export class Passwords implements VeneerComponentInterface {
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()

	/** Binds every form of a password specimen inside the host.
	 * @param element - The element that holds the specimens.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
		const listenerOptions = { signal: this.#lifetime.signal }
		for (const form of element.querySelectorAll('form')) this.#answer(form)
		element.addEventListener(
			VENEER_PASSWORD_EVENTS.state,
			({ target }) => {
				if (target instanceof Element) this.#draw(target)
			},
			listenerOptions,
		)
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
		form.addEventListener('input', () => writeState(line, rest, 'secondary'), listenerOptions)
		const passkey = form.querySelector<HTMLElement>('[data-passwords-passkey]')
		passkey?.addEventListener(
			'click',
			() => writeState(line, passkey.dataset.passwordsPasskey ?? '', 'warning'),
			listenerOptions,
		)
	}

	// Moves the focus to the first field that holds the form back, and names its rule in the line.
	#submit(form: HTMLFormElement, line: HTMLElement): void {
		const field = [
			...form.querySelectorAll<HTMLInputElement>('[data-vn-password] input[name]'),
		].find((input) => input.value === '' || !input.validity.valid)
		if (!field) {
			writeState(line, form.dataset.passwordsDone ?? '', 'success')
			return
		}
		field.focus()
		writeState(
			line,
			field.validationMessage === ''
				? 'Enter your password.'
				: `Not met: ${field.validationMessage}.`,
			'danger',
		)
	}

	// Draws the open eye while the text hides, and the closed one while it shows.
	#draw(host: Element): void {
		const button = host.querySelector('[command="--reveal"]')
		const glyph = button?.ariaPressed === 'true' ? 'eye-slash' : 'eye'
		button?.querySelector('use')?.setAttribute('href', `#password-fields-glyph-${glyph}`)
	}
}

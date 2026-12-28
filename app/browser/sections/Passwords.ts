import type { VeneerComponentInterface, VeneerFormInterface } from '@src/browser'
import { createVeneerForm, writeStatus } from '@src/browser'

/** Answers the forms and the passkey button of the password specimens; it sends nothing. */
export class Passwords implements VeneerComponentInterface {
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()

	/** Binds every form of a password specimen inside the host.
	 * @param element - The element that holds the specimens.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
		for (const form of element.querySelectorAll<HTMLFormElement>('form[data-passwords-done]'))
			this.#answer(form)
	}

	/** Returns the element that holds the specimens. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Reports whether the specimens have released their listeners. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Releases every listener and form adapter and leaves the fields as they are. */
	destroy(): void {
		this.#lifetime.abort()
	}

	// Words the state line of a form after a submission, a refusal, and a press of Passkey, and rests it at a key.
	#answer(form: HTMLFormElement): void {
		const listenerOptions = { signal: this.#lifetime.signal }
		const line = form.querySelector<HTMLElement>('[data-vn-tone]')
		const rest = line?.children[1]?.textContent ?? ''
		const adapter: VeneerFormInterface = createVeneerForm(form, {
			guarded: false,
			binding: {
				on: {
					submit: (receipt) => {
						adapter.document.accept(receipt)
						if (line) writeStatus(line, form.dataset.passwordsDone ?? '', 'success')
					},
				},
			},
			on: {
				refuse: ({ detail }) => {
					if (!line) return
					const count = detail.fields.length
					writeStatus(
						line,
						count === 1 ? '1 field needs attention.' : `${count} fields need attention.`,
						'danger',
					)
				},
			},
		})
		this.#lifetime.signal.addEventListener('abort', () => adapter.destroy(), { once: true })
		if (!line) return
		form.addEventListener('input', () => writeStatus(line, rest, 'secondary'), listenerOptions)
		const passkey = form.querySelector<HTMLElement>('[data-passwords-passkey]')
		passkey?.addEventListener(
			'click',
			() => writeStatus(line, passkey.dataset.passwordsPasskey ?? '', 'warning'),
			listenerOptions,
		)
	}
}

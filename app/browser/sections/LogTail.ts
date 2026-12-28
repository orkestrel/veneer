import type { VeneerComponentInterface } from '@src/browser'
import { returnFocus } from '@src/browser'
import { buildElement } from '../helpers.js'

/** Streams one entry into the activity log, word by word, at a press of Stream. */
export class LogTail implements VeneerComponentInterface {
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()
	// The stream in progress, which a second press leaves alone.
	#timer: number | undefined

	/** Binds the stream button of the activity log.
	 * @param element - The element that holds the logs.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
		this.#stream()
	}

	/** Returns the element that holds the logs. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Reports whether the specimens have released their listeners. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Releases every listener and component. */
	destroy(): void {
		this.#lifetime.abort()
	}

	#stream(): void {
		for (const button of this.#element.querySelectorAll<HTMLButtonElement>('[data-follow-start]')) {
			const log = button.parentElement?.querySelector<HTMLElement>('[data-vn-follow]')
			if (!log) continue
			button.addEventListener('click', () => this.#write(log, button), {
				signal: this.#lifetime.signal,
			})
			this.#lifetime.signal.addEventListener('abort', () => this.#rest(log, button), { once: true })
		}
	}

	#write(log: HTMLElement, button: HTMLButtonElement): void {
		if (this.#timer !== undefined) return
		const document = log.ownerDocument
		const entry = buildElement(document, 'article', 'border-bottom py-2')
		const text = buildElement(document, 'p', 'small text-body-secondary mb-0')
		entry.append(buildElement(document, 'h3', 'h6 mb-1', 'Dispatch update'), text)
		log.lastElementChild?.before(entry)
		log.setAttribute('aria-busy', 'true')
		returnFocus(button, undefined, { fallback: [log] })
		button.disabled = true
		const words =
			'The loading team confirmed that every container is secured. The vessel is ready to depart from the north terminal.'.split(
				' ',
			)
		this.#timer = window.setInterval(() => {
			text.append(`${text.textContent === '' ? '' : ' '}${words.shift() ?? ''}`)
			if (words.length === 0) this.#rest(log, button)
		}, 80)
	}

	#rest(log: HTMLElement, button: HTMLButtonElement): void {
		window.clearInterval(this.#timer)
		this.#timer = undefined
		log.removeAttribute('aria-busy')
		button.disabled = false
	}
}

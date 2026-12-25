import type { ComponentInterface } from '@src/browser'
import { writeState } from '../helpers.js'

/** Runs the phone actions from their own controls; nothing starts on load. */
export class Buttons implements ComponentInterface {
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()

	/** Binds every action that names a sentence inside the host.
	 * @param element - The element that holds the button specimens.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
		this.#say()
	}

	/** Returns the element that holds the button specimens. */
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

	#say(): void {
		for (const button of this.#element.querySelectorAll<HTMLElement>('[data-buttons-say]')) {
			const line = button.closest('.card')?.querySelector<HTMLElement>('[data-tone]')
			if (!line) continue
			const tone = (['success', 'warning'] as const).find(
				(name) => name === button.dataset.buttonsTone,
			)
			button.addEventListener(
				'click',
				() => writeState(line, button.dataset.buttonsSay ?? '', tone ?? 'secondary'),
				{ signal: this.#lifetime.signal },
			)
		}
	}
}

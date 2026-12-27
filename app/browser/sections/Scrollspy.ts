import type { VeneerComponentInterface } from '@src/browser'
import { createBootstrapScrollspy } from '@src/browser'
import { findExample } from '../helpers.js'

/** Reports the mark of the voyage log, which is current at each edge of its text. */
export class Scrollspy implements VeneerComponentInterface {
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()

	/** Binds the voyage log inside the host.
	 * @param element - The element that holds the scrollspy specimens.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
		this.#voyage()
	}

	/** Returns the element that holds the scrollspy specimens. */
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

	#voyage(): void {
		for (const host of this.#element.querySelectorAll<HTMLElement>('#scrollspy-voyage')) {
			const output = findExample(host).querySelector('output')
			const spy = createBootstrapScrollspy(host, {
				edges: true,
				on: {
					activate: (event) => {
						if (output) output.value = event.relatedTarget?.textContent.trim() ?? ''
					},
				},
			})
			this.#lifetime.signal.addEventListener('abort', () => spy.dispose(), { once: true })
		}
	}
}

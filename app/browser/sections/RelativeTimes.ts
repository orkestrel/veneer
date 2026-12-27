import type { VeneerComponentInterface } from '@src/browser'
import { VENEER_TIME_EVENTS } from '@src/browser'

/** Counts how often the relative times change their words. */
export class RelativeTimes implements VeneerComponentInterface {
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()
	#count = 0

	/** Binds the count of changes inside the host.
	 * @param element - The element that holds the relative times.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
		this.#tally()
	}

	/** Returns the element that holds the relative times. */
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

	#tally(): void {
		for (const output of this.#element.querySelectorAll<HTMLOutputElement>(
			'[aria-label="Relative time changes"]',
		))
			this.#element.addEventListener(
				VENEER_TIME_EVENTS.change,
				() => {
					this.#count += 1
					output.value = `${this.#count} changes`
				},
				{ signal: this.#lifetime.signal },
			)
	}
}

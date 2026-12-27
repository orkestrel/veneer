import type { VeneerComponentInterface } from '@src/browser'

/** Shows the value of each range beside it. */
export class Ranges implements VeneerComponentInterface {
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()

	/** Binds every range that has an output after it.
	 * @param element - The element that holds the ranges.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
		this.#echo()
	}

	/** Returns the element that holds the ranges. */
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

	#echo(): void {
		for (const input of this.#element.querySelectorAll<HTMLInputElement>('input[type="range"]')) {
			const output = input.nextElementSibling
			if (!(output instanceof HTMLOutputElement)) continue
			output.value = input.value
			input.addEventListener(
				'input',
				() => {
					output.value = input.value
				},
				{ signal: this.#lifetime.signal },
			)
		}
	}
}

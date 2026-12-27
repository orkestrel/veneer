import type { VeneerComponentInterface } from '@src/browser'
import { findExample } from '../helpers.js'

/** Runs the typography specimens from their own controls; nothing starts on load. */
export class Typography implements VeneerComponentInterface {
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()

	/** Binds every typography specimen inside the host.
	 * @param element - The element that holds the typography specimens.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
		this.#number()
	}

	/** Returns the element that holds the typography specimens. */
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

	// Counts the clauses from the number a person types. A refused number leaves the last count.
	#number(): void {
		for (const list of this.#element.querySelectorAll<HTMLOListElement>(
			'ol.list-multilevel[start]',
		)) {
			const figure = findExample(list)
			const field = figure.querySelector<HTMLInputElement>('input[type="number"]')
			const line = figure.querySelector('[role="status"]')
			if (!field || !line) continue
			field.addEventListener(
				'input',
				() => {
					const valid = field.value !== '' && field.checkValidity()
					if (valid) list.start = field.valueAsNumber
					field.classList.toggle('is-invalid', !valid)
					field.setAttribute('aria-invalid', String(!valid))
					const words = valid
						? `Clauses run from ${list.start} to ${list.start + list.children.length - 1}.`
						: `Enter a whole number from ${field.min} to ${field.max}.`
					// Equal words stay unwritten, so the live region speaks each phase one time.
					if (line.textContent !== words) line.textContent = words
				},
				{ signal: this.#lifetime.signal },
			)
		}
	}
}

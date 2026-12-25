import type { ComponentInterface } from '@src/browser'

/** Runs the list group specimens from their own controls; nothing starts on load. */
export class ListGroup implements ComponentInterface {
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()

	/** Binds every row list inside the host.
	 * @param element - The element that holds the list group specimens.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
		this.#rows()
	}

	/** Returns the element that holds the list group specimens. */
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

	#rows(): void {
		for (const list of this.#element.querySelectorAll<HTMLElement>('[data-list-group-rows]')) {
			const line = list.closest('.card')?.querySelector('[data-list-group-line]')
			if (!line) continue
			const rows = list.querySelectorAll<HTMLButtonElement>('button')
			for (const row of rows)
				row.addEventListener(
					'click',
					() => {
						for (const other of rows) {
							other.classList.toggle('active', other === row)
							if (other === row) other.setAttribute('aria-current', 'true')
							else other.removeAttribute('aria-current')
						}
						line.textContent = row.dataset.listGroupDetail ?? ''
					},
					{ signal: this.#lifetime.signal },
				)
		}
	}
}

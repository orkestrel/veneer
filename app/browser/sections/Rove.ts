import type { VeneerComponentInterface } from '@src/browser'
import { VENEER_OVERFLOW_EVENTS, showPane } from '@src/browser'
import { writeState } from '../helpers.js'

/** Runs the rows that fold behind More from their own controls; on load it reads the count behind More alone. */
export class Rove implements VeneerComponentInterface {
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()

	/** Binds the width buttons and the links of every row inside the host.
	 * @param element - The element that holds the row, or the rows, and names their items in `data-rove`.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
		const listenerOptions = { signal: this.#lifetime.signal }
		element.addEventListener('click', (event) => this.#press(event), listenerOptions)
		element.addEventListener(VENEER_OVERFLOW_EVENTS.change, () => this.#tell(), listenerOptions)
		this.#tell()
	}

	/** Returns the element that holds the row. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Reports whether the specimen has released its listeners. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Releases every listener. */
	destroy(): void {
		this.#lifetime.abort()
	}

	#press(event: MouseEvent): void {
		const target = event.target instanceof Element ? event.target : undefined
		const width = target?.closest<HTMLElement>('[data-rove-width]')
		const link = target?.closest<HTMLElement>('[data-rove-link]')
		if (width) this.#size(width)
		else if (link) this.#pick(link)
	}

	#size(chosen: HTMLElement): void {
		const frame = this.#element.querySelector('[data-rove-frame]')
		for (const button of this.#element.querySelectorAll<HTMLElement>('[data-rove-width]')) {
			button.classList.toggle('active', button === chosen)
			button.setAttribute('aria-pressed', String(button === chosen))
			frame?.classList.toggle(button.dataset.roveWidth ?? '', button === chosen)
		}
	}

	#pick(chosen: HTMLElement): void {
		// A folded link stands in the menu, so its own order in the row gives its pane.
		for (const [index, link] of [
			...this.#element.querySelectorAll<HTMLElement>('[data-rove-link]'),
		].entries()) {
			link.classList.toggle('active', link === chosen)
			if (link === chosen) {
				link.setAttribute('aria-current', 'page')
				showPane(this.#element.querySelector('.level'), index)
			} else link.removeAttribute('aria-current')
		}
	}

	#tell(): void {
		const line = this.#element.querySelector<HTMLElement>('[data-vn-tone]')
		const count =
			this.#element.querySelector('[data-vn-overflow-more] .dropdown-menu')?.childElementCount ?? 0
		const noun =
			this.#element.querySelector<HTMLElement>('[data-rove-frame]')?.dataset.roveFrame ?? 'item'
		if (line)
			writeState(
				line,
				count === 0
					? `Every ${noun} is in the row.`
					: `${count} ${noun}${count === 1 ? ' is' : 's are'} behind More.`,
				'secondary',
			)
	}
}

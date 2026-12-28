import type { VeneerComponentInterface } from '@src/browser'
import { writeStatus } from '@src/browser'
import { CLASS_NAMES } from '@src/core'

/** Sends the sheet of a specimen to paper alone from the button beside it, and does nothing on load. */
export class Print implements VeneerComponentInterface {
	readonly #mark = CLASS_NAMES.veneer.components.paper.alone
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()

	/** Binds the button inside the host to the sheet beside it.
	 * @param element - The element that holds the button, the status line, and the sheet.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
		const { signal } = this.#lifetime
		element
			.querySelector('[data-print-button]')
			?.addEventListener('click', () => this.#print(), { signal })
		window.addEventListener('afterprint', () => this.#clear(), { signal })
	}

	/** Returns the element that holds the button, the status line, and the sheet. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Reports whether the specimen has released its listeners. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Releases every listener and takes the mark off the sheet. */
	destroy(): void {
		this.#lifetime.abort()
		this.#sheet?.classList.remove(this.#mark)
	}

	get #sheet(): HTMLElement | null {
		return this.#element.querySelector<HTMLElement>('[data-print-sheet]')
	}

	// `print` returns after the window closes in Chromium, so the mark and the line are written first.
	#print(): void {
		this.#sheet?.classList.add(this.#mark)
		this.#say('The sheet is in the print window.')
		window.print()
	}

	// Every print of the page ends here, so a sheet that is not marked keeps its line.
	#clear(): void {
		if (!this.#sheet?.classList.contains(this.#mark)) return
		this.#sheet.classList.remove(this.#mark)
		this.#say('The print window is closed.')
	}

	#say(text: string): void {
		const line = this.#element.querySelector<HTMLElement>('[data-vn-tone]')
		if (line) writeStatus(line, text, 'secondary')
	}
}

import type { VeneerComponentInterface } from '@src/browser'
import { createIcon } from '../factories.js'
import { findExample } from '../helpers.js'

/** Runs the capped text and the saved file of the layout specimens; no state changes on load. */
export class Layout implements VeneerComponentInterface {
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()
	#address: string | undefined

	/** Binds every capped text and every saving link inside the host.
	 * @param element - The element that holds the layout specimens.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
		this.#more()
		this.#save()
	}

	/** Returns the element that holds the layout specimens. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Reports whether the specimens have released their listeners. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Releases every listener, every observer, and the address of the last file. */
	destroy(): void {
		this.#lifetime.abort()
		this.#release()
	}

	#listen(target: HTMLElement, name: string, execute: () => void): void {
		target.addEventListener(name, execute, { signal: this.#lifetime.signal })
	}

	#release(): void {
		if (this.#address !== undefined) URL.revokeObjectURL(this.#address)
		this.#address = undefined
	}

	// A closed text is cut when its lines overflow the cap. An open one keeps its button, and a button
	// that holds the focus stays until the focus leaves it.
	#measure(button: HTMLElement, text: HTMLElement): void {
		if (button.getAttribute('aria-expanded') === 'true' || button.matches(':focus')) return
		button.classList.toggle('d-none', text.scrollHeight <= text.clientHeight + 1)
	}

	#more(): void {
		for (const button of this.#element.querySelectorAll<HTMLElement>('[data-layout-more]')) {
			const text = this.#element.querySelector<HTMLElement>(
				`#${button.getAttribute('aria-controls') ?? ''}`,
			)
			if (!text) continue
			const observer = new ResizeObserver(() => this.#measure(button, text))
			observer.observe(text)
			this.#lifetime.signal.addEventListener('abort', () => observer.disconnect(), { once: true })
			this.#listen(button, 'blur', () => this.#measure(button, text))
			this.#listen(button, 'click', () => {
				const open = button.getAttribute('aria-expanded') !== 'true'
				button.setAttribute('aria-expanded', String(open))
				for (const name of ['max-lh-3', 'overflow-hidden']) text.classList.toggle(name, !open)
				button
					.querySelector('svg')
					?.replaceWith(createIcon(button.ownerDocument, open ? 'chevron-up' : 'chevron-down'))
				// The button moves with the end of the text, so the view follows it at once: a smooth scroll
				// that the last press started would otherwise end where the button no longer stands.
				button.scrollIntoView({ block: 'nearest', behavior: 'instant' })
			})
		}
	}

	// The browser follows the address after the click, so the link carries the file by then.
	#save(): void {
		for (const link of this.#element.querySelectorAll<HTMLAnchorElement>('[data-layout-save]')) {
			const table = findExample(link).querySelector('table')
			if (!table) continue
			this.#listen(link, 'click', () => {
				const rows = [...table.rows].map((row) =>
					[...row.cells].map((cell) => this.#quote(cell.textContent.trim())).join(','),
				)
				this.#release()
				this.#address = URL.createObjectURL(
					new Blob(
						rows.map((row) => `${row}\r\n`),
						{ type: 'text/csv' },
					),
				)
				link.href = this.#address
			})
		}
	}

	#quote(text: string): string {
		return /[",\r\n]/u.test(text) ? `"${text.replaceAll('"', '""')}"` : text
	}
}

import type { VeneerComponentInterface } from '@src/browser'
import { delayAnswer, showPane, writeState } from '../helpers.js'

/** Runs the list group specimens from their own controls; nothing starts on load. */
export class ListGroup implements VeneerComponentInterface {
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()

	/** Binds every row list, long list, and preview inside the host.
	 * @param element - The element that holds the list group specimens.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
		this.#rows()
		this.#long()
		this.#preview()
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

	#long(): void {
		for (const host of this.#element.querySelectorAll('[data-list-group-long]')) {
			const list = host.querySelector('ul')
			const button = host.querySelector('button')
			const count = host.querySelector('[data-list-group-drawn]')
			const line = host.querySelector<HTMLElement>('[data-tone]')
			if (!list || !button || !count || !line) continue
			const drawn = new Set<EventTarget>()
			list.addEventListener(
				'contentvisibilityautostatechange',
				(event) => {
					if (!(event instanceof ContentVisibilityAutoStateChangeEvent) || !event.target) return
					if (event.skipped) drawn.delete(event.target)
					else drawn.add(event.target)
					// The browser draws the rows on load, so the count waits for the press.
					if (button.getAttribute('aria-disabled') === 'true')
						count.textContent = `${drawn.size} of ${list.children.length} rows drawn`
				},
				{ signal: this.#lifetime.signal },
			)
			button.addEventListener(
				'click',
				() => {
					if (button.getAttribute('aria-disabled') === 'true') return
					button.setAttribute('aria-disabled', 'true')
					const held = list.children.length
					list.append(
						...Array.from({ length: 300 }, (_, index) => this.#parcel(list, held + index)),
					)
					writeState(line, `The list holds ${held + 300} parcels.`, 'success')
				},
				{ signal: this.#lifetime.signal },
			)
		}
	}

	// Copies the row that holds the port of the parcel, under the parcel's own number.
	#parcel(list: HTMLElement, index: number): Node {
		const row = list.children[index % 4]?.cloneNode(true)
		if (!row) throw new Error('Missing parcel row')
		if (row.firstChild) row.firstChild.textContent = `HB-${3001 + index}`
		return row
	}

	#preview(): void {
		for (const host of this.#element.querySelectorAll('[data-list-group-more]')) {
			const list = host.querySelector('ul')
			const rest = host.querySelector('template')
			const button = host.querySelector('button')
			const line = host.querySelector<HTMLElement>('[data-tone]')
			if (!list || !rest || !button || !line) continue
			button.addEventListener(
				'click',
				() => {
					if (button.getAttribute('aria-disabled') === 'true') return
					for (const name of ['aria-busy', 'aria-disabled']) button.setAttribute(name, 'true')
					showPane(button.querySelector('.level'), 1)
					delayAnswer(this.#lifetime.signal, () => {
						const first = rest.content.querySelector('li')
						list.append(rest.content)
						// A person who left the button during the wait keeps the place they went to.
						if (host.ownerDocument.activeElement === button) first?.focus()
						button.setAttribute('aria-busy', 'false')
						button.classList.add('invisible')
						writeState(line, `All ${list.children.length} invoices shown.`, 'secondary')
					})
				},
				{ signal: this.#lifetime.signal },
			)
		}
	}
}

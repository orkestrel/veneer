import type { VeneerComponentInterface } from '@src/browser'
import { writeStatus } from '@src/browser'
import { findExample } from '../helpers.js'

/** Runs the counts on buttons from their own controls; nothing starts on load. */
export class Badge implements VeneerComponentInterface {
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()

	/** Binds every button count inside the host.
	 * @param element - The element that holds the badge specimens.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
		this.#count()
		this.#filter()
	}

	/** Returns the element that holds the badge specimens. */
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

	#count(): void {
		for (const read of this.#element.querySelectorAll<HTMLElement>('[data-badge-read]')) {
			const badge = read.querySelector<HTMLElement>('[data-badge-count]')
			const [figure, noun] = badge?.children ?? []
			if (!badge || !figure || !noun) continue
			const adds = read.closest('.card')?.querySelectorAll<HTMLElement>('[data-badge-add]') ?? []
			for (const button of [read, ...adds])
				button.addEventListener(
					'click',
					() => {
						const count =
							button === read
								? 0
								: Number(badge.dataset.badgeCount) + Number(button.dataset.badgeAdd)
						badge.dataset.badgeCount = String(count)
						badge.classList.toggle('invisible', count === 0)
						figure.textContent = count > 99 ? '99+' : String(count)
						noun.textContent = count === 1 ? ' unread notice' : ' unread notices'
					},
					{ signal: this.#lifetime.signal },
				)
		}
	}

	// The button shows an icon alone, so its name and its title carry the count the badge shows.
	#filter(): void {
		for (const panel of this.#element.querySelectorAll<HTMLElement>('[data-badge-filters]')) {
			const figure = findExample(panel)
			const button = figure.querySelector<HTMLElement>('[data-bs-toggle="collapse"]')
			const badge = button?.querySelector('.badge')
			const line = figure.querySelector<HTMLElement>('[data-vn-tone]')
			if (!button || !badge || !line) continue
			panel.addEventListener(
				'change',
				() => {
					const count = panel.querySelectorAll('input:checked').length
					const phrase = `${count} ${count === 1 ? 'filter' : 'filters'}`
					const name = count === 0 ? 'Filters' : phrase
					badge.textContent = String(count)
					badge.classList.toggle('invisible', count === 0)
					button.setAttribute('aria-label', name)
					button.title = name
					writeStatus(
						line,
						count === 0 ? 'No filter is on.' : `${phrase} ${count === 1 ? 'is' : 'are'} on.`,
						'secondary',
					)
				},
				{ signal: this.#lifetime.signal },
			)
		}
	}
}

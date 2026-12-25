import type { ComponentInterface } from '@src/browser'

/** Runs the count beside a button from its own controls; nothing starts on load. */
export class Badge implements ComponentInterface {
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()

	/** Binds every button count inside the host.
	 * @param element - The element that holds the badge specimens.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
		this.#count()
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
}

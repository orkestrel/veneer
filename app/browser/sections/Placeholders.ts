import type { ComponentInterface } from '@src/browser'
import { delayAnswer, showPane } from '../helpers.js'

/** Runs the loading block from its own controls; nothing starts on load. */
export class Placeholders implements ComponentInterface {
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()

	/** Binds every loading block inside the host.
	 * @param element - The element that holds the placeholder specimens.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
		this.#block()
	}

	/** Returns the element that holds the placeholder specimens. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Reports whether the specimens have released their listeners and the load in progress. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Drops the load in progress and releases every listener. */
	destroy(): void {
		this.#lifetime.abort()
	}

	#block(): void {
		for (const block of this.#element.querySelectorAll<HTMLElement>('[data-placeholders-block]')) {
			const card = block.closest('.card')
			const load = card?.querySelector<HTMLElement>('[data-placeholders-load]')
			const retry = block.querySelector<HTMLElement>('[data-placeholders-retry]')
			const offline = card?.querySelector('input')
			if (!load || !retry || !offline) continue
			for (const button of [load, retry])
				button.addEventListener(
					'click',
					() => {
						if (block.getAttribute('aria-busy') === 'true') return
						// Retry leaves with the failed pane, so focus moves to the button that stays.
						if (button === retry) load.focus()
						load.setAttribute('aria-disabled', 'true')
						block.setAttribute('aria-busy', 'true')
						showPane(block.firstElementChild, 0)
						delayAnswer(this.#lifetime.signal, () => {
							load.setAttribute('aria-disabled', 'false')
							block.setAttribute('aria-busy', 'false')
							showPane(block.firstElementChild, offline.checked ? 2 : 1)
						})
					},
					{ signal: this.#lifetime.signal },
				)
		}
	}
}

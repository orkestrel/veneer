import type { VeneerComponentInterface } from '@src/browser'
import { returnFocus, showPane, writeStatus } from '@src/browser'
import { delayAnswer, findExample } from '../helpers.js'

/** Runs the loading block and the loading layouts from their own controls; nothing starts on load. */
export class Placeholders implements VeneerComponentInterface {
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()

	/** Binds every loading block and every set of loading layouts inside the host.
	 * @param element - The element that holds the placeholder specimens.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
		this.#block()
		this.#layouts()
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

	#layouts(): void {
		for (const reload of this.#element.querySelectorAll<HTMLElement>(
			'[data-placeholders-reload]',
		)) {
			const figure = findExample(reload)
			const line = figure.querySelector<HTMLElement>('[data-vn-tone]')
			const layouts = figure.querySelectorAll<HTMLElement>('[data-placeholders-layout]')
			if (!line || !layouts) continue
			reload.addEventListener(
				'click',
				() => {
					if (reload.ariaDisabled === 'true') return
					this.#swap(reload, layouts, true)
					writeStatus(line, 'Loading', 'primary', true)
					delayAnswer(this.#lifetime.signal, () => {
						this.#swap(reload, layouts, false)
						writeStatus(line, 'Loaded', 'success')
					})
				},
				{ signal: this.#lifetime.signal },
			)
		}
	}

	// Shows the placeholders of every layout while the load runs, and the content of each after it.
	#swap(reload: HTMLElement, layouts: Iterable<HTMLElement>, busy: boolean): void {
		reload.ariaDisabled = String(busy)
		for (const layout of layouts) {
			layout.ariaBusy = String(busy)
			showPane(layout.firstElementChild, busy ? 0 : 1)
		}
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
						if (button === retry) returnFocus(retry, undefined, { fallback: [load] })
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

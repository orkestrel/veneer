import type { VeneerComponentInterface } from '@src/browser'
import { VENEER_SPLITTER_EVENTS, createVeneerSplitter } from '@src/browser'

/** Names each event of the side-by-side panes with its values. */
export class Splitter implements VeneerComponentInterface {
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()

	/** Binds the readout of the side-by-side panes.
	 * @param element - The element that holds the splitter specimens.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
		this.#word()
		this.#report()
	}

	/** Returns the element that holds the splitter specimens. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Reports whether the specimens have released their listeners. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Releases every listener and component. */
	destroy(): void {
		this.#lifetime.abort()
	}

	#word(): void {
		for (const host of this.#element.querySelectorAll<HTMLElement>('#splitter-horizontal-host')) {
			const splitter = createVeneerSplitter(host, {
				describe: (size) => (size === 0 ? 'List hidden' : `List takes ${Math.round(size)} percent`),
			})
			this.#lifetime.signal.addEventListener('abort', () => splitter.destroy(), { once: true })
		}
	}

	#report(): void {
		for (const host of this.#element.querySelectorAll('#splitter-horizontal-host')) {
			const output = host.parentElement?.querySelector(':scope > output')
			if (!(output instanceof HTMLOutputElement)) continue
			for (const name of Object.values(VENEER_SPLITTER_EVENTS))
				host.addEventListener(
					name,
					(event) => {
						const detail: unknown = event instanceof CustomEvent ? event.detail : undefined
						// A dragged share carries the pointer's full fraction, so the readout keeps one decimal.
						output.value = `${event.type} ${JSON.stringify(detail, (_, value: unknown) =>
							typeof value === 'number' ? Math.round(value * 10) / 10 : value,
						)}`
					},
					{ signal: this.#lifetime.signal },
				)
		}
	}
}

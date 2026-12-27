import type { VeneerComponentInterface, VeneerModeChange } from '@src/browser'
import { VENEER_MODE_CHOICES, createVeneerMode } from '@src/browser'

/** Paints the chosen mode on its own frame, so the page keeps the mode of its header. */
export class ColorModes implements VeneerComponentInterface {
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()

	/** Binds the frame that has a mode of its own.
	 * @param element - The element that holds the color mode specimens.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
		this.#choose()
	}

	/** Returns the element that holds the color mode specimens. */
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

	#choose(): void {
		for (const host of this.#element.querySelectorAll<HTMLElement>('[data-vn-mode]')) {
			const mode = createVeneerMode(host, {
				on: { change: ({ detail }) => this.#tell(host, detail) },
			})
			this.#tell(host, mode)
			for (const button of host.querySelectorAll<HTMLButtonElement>('button[value]')) {
				const choice = VENEER_MODE_CHOICES.find((candidate) => candidate === button.value)
				if (choice !== undefined)
					button.addEventListener('click', () => mode.select(choice), {
						signal: this.#lifetime.signal,
					})
			}
			this.#lifetime.signal.addEventListener('abort', () => mode.destroy(), { once: true })
		}
	}

	#tell(host: HTMLElement, { choice, mode }: VeneerModeChange): void {
		for (const button of host.querySelectorAll<HTMLButtonElement>('button[value]')) {
			button.classList.toggle('active', button.value === choice)
			button.setAttribute('aria-pressed', String(button.value === choice))
		}
		const output = host.querySelector('output')
		if (output) output.value = `Choice: ${choice}. Mode: ${mode}.`
	}
}

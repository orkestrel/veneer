import type { VeneerComponentInterface, VeneerModeChange } from '@src/browser'
import { createVeneer, createVeneerMode, createVeneerModePlugin } from '@src/browser'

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
			const group = host.querySelector<HTMLElement>('[role="group"]')
			const scope =
				group === null ? undefined : createVeneer(group, { plugins: [createVeneerModePlugin()] })
			this.#tell(host, mode)
			this.#lifetime.signal.addEventListener(
				'abort',
				() => {
					scope?.destroy()
					mode.destroy()
				},
				{ once: true },
			)
		}
	}

	#tell(host: HTMLElement, { choice, mode }: VeneerModeChange): void {
		const output = host.querySelector('output')
		if (output) output.value = `Choice: ${choice}. Mode: ${mode}.`
	}
}

import type { VeneerComponentInterface } from '@src/browser'
import { createVeneerFullscreen } from '@src/browser'
import { FULLSCREEN_STATUS } from '../constants.js'
import { writeState } from '../helpers.js'

/** Names in words whether the dispatch preview fills the screen. */
export class Fullscreen implements VeneerComponentInterface {
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()

	/** Binds the dispatch preview inside the host.
	 * @param element - The element that holds the preview.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
		this.#preview()
	}

	/** Returns the element that holds the preview. */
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

	#preview(): void {
		for (const host of this.#element.querySelectorAll<HTMLElement>('#fullscreen-preview')) {
			const line = host.querySelector<HTMLElement>('[data-vn-tone]')
			if (!line) continue
			const fullscreen = createVeneerFullscreen(host, {
				on: {
					change: ({ detail }) =>
						detail.active
							? writeState(line, 'Fullscreen', 'success')
							: writeState(line, 'Windowed', 'secondary'),
					// A refused request leaves the preview windowed, and the line names the refusal.
					error: () => writeState(line, FULLSCREEN_STATUS.refused, 'danger'),
				},
			})
			this.#lifetime.signal.addEventListener('abort', () => fullscreen.destroy(), { once: true })
		}
	}
}

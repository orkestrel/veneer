import type { VeneerComponentInterface } from '@src/browser'
import { createVeneerForm } from '@src/browser'
import { createForm } from '@orkestrel/form'
import { BERTH_SCHEMA } from '../constants.js'

/** Accepts the berth booking at Enter, so the mark of each changed field clears. */
export class FlushControls implements VeneerComponentInterface {
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()

	/** Binds the booking form inside the host.
	 * @param element - The element that holds the flush controls.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
		this.#book()
	}

	/** Returns the element that holds the flush controls. */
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

	#book(): void {
		for (const host of this.#element.querySelectorAll<HTMLFormElement>('form[data-vn-form]')) {
			const model = createForm(BERTH_SCHEMA)
			const form = createVeneerForm(host, { document: model, guarded: false })
			form.binding.emitter.on('submit', (submission) => model.accept(submission))
			this.#lifetime.signal.addEventListener(
				'abort',
				() => {
					form.destroy()
					model.destroy()
				},
				{ once: true },
			)
		}
	}
}

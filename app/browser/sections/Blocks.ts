import type { VeneerComponentInterface } from '@src/browser'
import type { SpecimenTone } from '../types.js'

import { createVeneerForm, writeStatus } from '@src/browser'
import { findExample } from '../helpers.js'

/** Names the page that each link of a page block opens and answers its sign-up form; nothing starts on load. */
export class Blocks implements VeneerComponentInterface {
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()

	/** Binds every page link and every sign-up form inside the host.
	 * @param element - The element that holds the specimens.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
		const { signal } = this.#lifetime
		for (const link of element.querySelectorAll<HTMLElement>('[data-blocks-page]'))
			link.addEventListener('click', (event) => this.#open(event, link), { signal })
		for (const form of element.querySelectorAll<HTMLFormElement>('[data-blocks-form]')) {
			const field = form.querySelector('input')
			if (!field) continue
			const adapter = createVeneerForm(form, {
				guarded: false,
				on: {
					submit: ({ detail: { submission } }) => {
						adapter.document.accept(submission)
						this.#say(field, `Rates go to ${submission.values.email}`, 'success')
						field.focus()
					},
				},
			})
			signal.addEventListener('abort', () => adapter.destroy(), { once: true })
		}
	}

	/** Returns the element that holds the specimens. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Reports whether the specimens have released their listeners. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Releases every listener and leaves each specimen as it stands. */
	destroy(): void {
		this.#lifetime.abort()
	}

	// The specimen stands for a page of its own, so its links leave the address of the showcase alone.
	#open(event: Event, link: HTMLElement): void {
		event.preventDefault()
		this.#say(link, `Page: ${link.dataset.blocksPage ?? ''}`, 'secondary')
	}

	#say(part: Element, text: string, tone: SpecimenTone): void {
		const line = findExample(part).querySelector<HTMLElement>('[data-vn-tone]')
		if (line) writeStatus(line, text, tone)
	}
}

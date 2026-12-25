import type { BootstrapScrollspyInterface } from '@src/browser'
import type { PageInterface } from './types.js'
import { createBootstrapScrollspy } from '@src/browser'

/**
 * Composes the engineering journal page over the shared scope's popover, relative time, copy, and
 * fullscreen plugins and its own scrollspy.
 *
 * @remarks
 * Restores the fixed sample link at mount and enables its copy button. Copier writes each copy result into
 * the output beside the button that asked for it. The contents spy marks the first section at rest
 * and the last at the page end, so no spacer has to carry the last section to the band. Every other
 * behavior belongs to a plugin that discovers its markup.
 */
export class Article implements PageInterface {
	readonly #link: HTMLInputElement
	readonly #copy: HTMLButtonElement
	readonly #spy: BootstrapScrollspyInterface
	readonly #lifetime = new AbortController()

	/**
	 * Binds the page link, its copy button, and the contents spy.
	 *
	 * @param _document - The owning document, retained for the page constructor contract.
	 * @param stage - The mounted Article page stage.
	 * @throws Error when the stage lacks the page link, the link's copy button, or the article body.
	 */
	constructor(_document: Document, stage: HTMLElement) {
		const link = stage.querySelector<HTMLInputElement>('input#article-link')
		const copy = stage.querySelector<HTMLButtonElement>('[data-article-copy="link"]')
		const body = stage.querySelector<HTMLElement>('[data-article-body]')
		if (link === null || copy === null || body === null)
			throw new Error('Article fragment is incomplete')
		this.#link = link
		this.#copy = copy
		this.#spy = createBootstrapScrollspy(body, { edges: true })
		this.#write()
	}

	/** Restores the fixed sample address on arrival. */
	reveal(): void {
		if (this.#lifetime.signal.aborted) return
		this.#write()
	}

	/** Releases the contents spy. */
	destroy(): void {
		this.#lifetime.abort()
		this.#spy.destroy()
	}

	#write(): void {
		this.#link.value = this.#link.defaultValue
		this.#copy.disabled = false
	}
}

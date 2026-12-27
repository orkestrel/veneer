import type { BootstrapOffcanvasInterface, BootstrapScrollspyInterface } from '@src/browser'
import type { PageInterface } from './types.js'
import { createBootstrapOffcanvas, createBootstrapScrollspy } from '@src/browser'

/**
 * Composes the engineering journal page over the shared scope's popover, relative time, copy, and
 * fullscreen plugins, its own scrollspy, and the contents drawer.
 *
 * @remarks
 * Restores the fixed sample link at mount and enables its copy button. Copier writes each copy result into
 * the output beside the button that asked for it. The contents spy marks the first section at rest
 * and the last at the page end, so no spacer has to carry the last section to the band. The contents
 * are one list: an `offcanvas-lg` panel that is a drawer below `lg`, which a followed link closes, and
 * stands beside the article from `lg`. Every other behavior belongs to a plugin that discovers its
 * markup.
 */
export class Article implements PageInterface {
	readonly #link: HTMLInputElement
	readonly #copy: HTMLButtonElement
	readonly #spy: BootstrapScrollspyInterface
	readonly #contents: BootstrapOffcanvasInterface
	readonly #lifetime = new AbortController()

	/**
	 * Binds the page link, its copy button, the contents spy, and the contents drawer.
	 *
	 * @param document - The owning document, whose window reports each followed link.
	 * @param stage - The mounted Article page stage.
	 * @throws Error when the stage lacks the page link, the link's copy button, the article body, or the contents.
	 */
	constructor(document: Document, stage: HTMLElement) {
		const link = stage.querySelector<HTMLInputElement>('input#article-link')
		const copy = stage.querySelector<HTMLButtonElement>('[data-article-copy="link"]')
		const body = stage.querySelector<HTMLElement>('[data-article-body]')
		const contents = stage.querySelector<HTMLElement>('[data-article-contents]')
		if (link === null || copy === null || body === null || contents === null)
			throw new Error('Article fragment is incomplete')
		this.#link = link
		this.#copy = copy
		this.#spy = createBootstrapScrollspy(body, { edges: true })
		// The panel gives the focus back only while it still holds it, so a followed section keeps it.
		this.#contents = createBootstrapOffcanvas(contents, { returnFocus: true })
		const signal = this.#lifetime.signal
		// `data-bs-dismiss` on a link prevents its navigation, so the change of address closes the drawer.
		document.defaultView?.addEventListener('hashchange', () => this.#leave(document), { signal })
		contents.addEventListener('click', (event) => this.#follow(event), { signal })
		this.#write()
	}

	/** Restores the fixed sample address on arrival. */
	reveal(): void {
		if (this.#lifetime.signal.aborted) return
		this.#write()
	}

	/** Releases the contents spy and the contents drawer. */
	destroy(): void {
		this.#lifetime.abort()
		this.#spy.dispose()
		this.#contents.dispose()
	}

	// A link to the section that the address already names changes no address, and an open drawer takes
	// focus back from the section, so the press closes the drawer before the navigation.
	#follow(event: Event): void {
		if (event.target instanceof Element && event.target.closest('a') !== null) this.#contents.hide()
	}

	// Back and a typed address reach an open drawer with no press. The section takes the focus here,
	// because focus on the button that opened the drawer would scroll the page back to the bar.
	#leave(document: Document): void {
		if (!this.#contents.isShown()) return
		this.#contents.hide()
		document
			.querySelector<HTMLElement>('[data-article-body] :target')
			?.focus({ preventScroll: true })
	}

	#write(): void {
		this.#link.value = this.#link.defaultValue
		this.#copy.disabled = false
	}
}

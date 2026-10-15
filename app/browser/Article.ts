import type { ScrollspyInterface } from '@src/browser'
import type { PageInterface } from './types.js'
import { Registry, TIP_EVENTS, createPopoverPlugin, createScrollspy } from '@src/browser'

/**
 * Composes the engineering journal page over the shared scope's popover, relative time, copy, and
 * fullscreen plugins and its own scrollspy.
 *
 * @remarks
 * Writes the page link at mount and enables its copy button. The shell writes each copy result into
 * the output beside the button that asked for it. The contents spy marks the first section at rest
 * and the last at the page end, so no spacer has to carry the last section to the band. Every other
 * behavior belongs to a plugin that discovers its markup.
 */
export class Article implements PageInterface {
	readonly #stage: HTMLElement
	readonly #link: HTMLElement
	readonly #copy: HTMLButtonElement
	readonly #spy: ScrollspyInterface
	readonly #lifetime = new AbortController()

	/**
	 * Binds the page link and the footnote dismissal listeners.
	 *
	 * @param document - The owning document.
	 * @param stage - The mounted Article page stage.
	 * @throws Error when the stage lacks the page link, the link's copy button, or the article body.
	 */
	constructor(document: Document, stage: HTMLElement) {
		const link = stage.querySelector<HTMLElement>('#article-link')
		const copy = stage.querySelector<HTMLButtonElement>('[data-article-copy="link"]')
		const body = stage.querySelector<HTMLElement>('[data-article-body]')
		if (link === null || copy === null || body === null)
			throw new Error('Article fragment is incomplete')
		this.#stage = stage
		this.#link = link
		this.#copy = copy
		this.#spy = createScrollspy(body, { edges: true })
		const settings = { signal: this.#lifetime.signal }
		stage.addEventListener(
			'click',
			(event) =>
				this.#dismiss(event.target instanceof Element ? event.target.closest('button') : null),
			settings,
		)
		stage.addEventListener(
			'keydown',
			(event) => {
				if (event.key === 'Escape') this.#dismiss(null)
			},
			settings,
		)
		this.#write(document)
	}

	/** Rewrites the page link so a copy carries the address the page has now. */
	reveal(): void {
		if (this.#lifetime.signal.aborted) return
		this.#write(this.#stage.ownerDocument)
	}

	/** Releases the contents spy and the footnote listeners. */
	destroy(): void {
		this.#lifetime.abort()
		this.#spy.destroy()
	}

	#write(document: Document): void {
		const location = document.defaultView?.location
		if (location === undefined) return
		this.#link.textContent = `${location.origin}${location.pathname}${location.search}#article`
		this.#copy.disabled = false
	}

	// A footnote stays open until its own trigger, Escape, or another click closes it, so one open
	// footnote never hides the next. A close that arrives while a footnote is still opening waits
	// for the opening to finish and then hides it, so the person's request is kept, not dropped.
	#dismiss(keep: Element | null): void {
		const registry = new Registry(this.#stage.ownerDocument)
		for (const trigger of this.#stage.querySelectorAll<HTMLElement>('[data-bs-toggle="popover"]')) {
			if (trigger === keep) continue
			const popover = registry.component(createPopoverPlugin(), trigger)
			if (popover === undefined) continue
			if (popover.phase === 'shown') popover.hide()
			else if (popover.phase === 'showing')
				trigger.addEventListener(
					TIP_EVENTS.popover.open,
					() => {
						if (popover.phase === 'shown') popover.hide()
					},
					{ once: true, signal: this.#lifetime.signal },
				)
		}
	}
}

import type { PageInterface } from './types.js'
import { COPIER_EVENTS, Registry, createPopoverPlugin } from '@src/browser'
import { isObject } from '@orkestrel/contract'
import { COPY_STATUS } from './constants.js'
import { describeCopyFailure } from './helpers.js'

/**
 * Composes the engineering journal page over the shared scope's scrollspy, popover, relative time,
 * copy, and fullscreen plugins.
 *
 * @remarks
 * Writes the page link at mount, enables its copy button, and reports each copy result in one
 * polite status. Every other behavior belongs to a plugin that discovers its markup.
 */
export class Article implements PageInterface {
	readonly #stage: HTMLElement
	readonly #link: HTMLElement
	readonly #status: HTMLOutputElement
	readonly #copy: HTMLButtonElement
	readonly #lifetime = new AbortController()

	/**
	 * Binds the page link, the copy status, and the copy result listener.
	 *
	 * @param document - The owning document.
	 * @param stage - The mounted Article page stage.
	 * @throws Error when the stage lacks the page link, the link's copy button, or the status.
	 */
	constructor(document: Document, stage: HTMLElement) {
		const link = stage.querySelector<HTMLElement>('#article-link')
		const copy = stage.querySelector<HTMLButtonElement>('[data-article-copy="link"]')
		const status = stage.querySelector<HTMLOutputElement>('[data-article-status]')
		if (link === null || copy === null || status === null)
			throw new Error('Article fragment is incomplete')
		this.#stage = stage
		this.#link = link
		this.#copy = copy
		this.#status = status
		const settings = { signal: this.#lifetime.signal }
		stage.addEventListener(COPIER_EVENTS.result, (event) => this.#report(event), settings)
		// A reported copy describes the clipboard at that moment, so the next interaction retires it.
		stage.addEventListener(
			'click',
			(event) => {
				this.#retire(event.target)
				this.#dismiss(event.target instanceof Element ? event.target.closest('button') : null)
			},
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
		this.#status.textContent = ''
	}

	/** Releases the copy listeners and clears the status. */
	destroy(): void {
		if (this.#lifetime.signal.aborted) return
		this.#lifetime.abort()
		this.#status.textContent = ''
	}

	#write(document: Document): void {
		const location = document.defaultView?.location
		if (location === undefined) return
		this.#link.textContent = `${location.origin}${location.pathname}${location.search}#article`
		this.#copy.disabled = false
	}

	#report(event: Event): void {
		if (!(event instanceof CustomEvent) || !(event.target instanceof Element)) return
		const detail: unknown = event.detail
		const realm = event.target.ownerDocument.defaultView ?? window
		this.#status.textContent =
			isObject(detail) && 'error' in detail
				? describeCopyFailure({
						error: detail.error,
						secure: realm.isSecureContext,
						missing: realm.navigator.clipboard === undefined,
					})
				: COPY_STATUS.copied
	}

	// A footnote stays open until its own trigger, Escape, or another click closes it, so one open
	// footnote never hides the next.
	#dismiss(keep: Element | null): void {
		const registry = new Registry(this.#stage.ownerDocument)
		for (const trigger of this.#stage.querySelectorAll<HTMLElement>('[data-bs-toggle="popover"]')) {
			if (trigger === keep) continue
			const popover = registry.component(createPopoverPlugin(), trigger)
			if (popover?.phase === 'shown') popover.hide()
		}
	}

	#retire(target: EventTarget | null): void {
		if (!(target instanceof Element) || target.closest('[data-article-copy]') !== null) return
		this.#status.textContent = ''
	}
}

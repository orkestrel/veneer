import type { EngineRegistryInterface, ScrollspyInterface, ScrollspyOptions } from './types.js'
import { Engine } from './Engine.js'
import { CLASS_NAMES } from '../core/constants.js'
import { BROWSER_DEFAULTS, WIRE_EVENTS } from './constants.js'
import { bindEventMap, emitEvent, readInput, resolveScrollspyOptions } from './helpers.js'
import { isBrowserElement, isDisabled, isVisible } from './validators.js'

/** Owns section observation, navigation activation, and smooth scrolling within an engine scope. */
export class Scrollspy implements ScrollspyInterface {
	#element: HTMLElement
	#owner: EngineRegistryInterface
	#target: HTMLElement
	#root: HTMLElement | undefined
	#options: ScrollspyOptions
	#controller = new AbortController()
	#unbind: () => void
	#observer: IntersectionObserver
	#clicks: AbortController | undefined
	#links = new Map<string, HTMLAnchorElement>()
	#sections = new Map<string, HTMLElement>()
	// Bootstrap clears this latch on every non-intersecting entry, independently of active classes.
	#processed: HTMLAnchorElement | undefined
	#previousTop = 0
	#previousScroll = 0

	/** Initializes the observer and binds the activation hooks.
	 * @param element - Container whose descendant sections are observed.
	 * @param options - Resolved navigation, intersection, scrolling, and hook options.
	 * @param owner - Registry context supplied by the factory.
	 */
	constructor(element: HTMLElement, owner: EngineRegistryInterface, options: ScrollspyOptions) {
		this.#element = element
		this.#owner = owner
		this.#target = options.target ?? element.ownerDocument.body
		this.#root = getComputedStyle(element).overflowY === 'visible' ? undefined : element
		this.#options = options
		this.#unbind = bindEventMap(element, WIRE_EVENTS.scrollspy, options.on)
		const intersection = options.intersection
		const realm = element.ownerDocument.defaultView ?? window
		this.#observer = new realm.IntersectionObserver((entries) => this.#observe(entries), {
			root: this.#root ?? null,
			rootMargin: intersection?.offset
				? `${intersection.offset}px 0px -30%`
				: (intersection?.margin ?? BROWSER_DEFAULTS.scrollspy.margin),
			threshold: [...(intersection?.threshold ?? BROWSER_DEFAULTS.scrollspy.threshold)],
		})
		this.refresh()
		owner.own('scrollspy', this)
	}

	/** Returns the observed section container. */
	get element(): HTMLElement {
		return this.#element
	}
	/** Reports whether teardown has aborted this lifetime. */
	get destroyed(): boolean {
		return this.#controller.signal.aborted
	}
	/** Returns the active section link, after any active ancestor links. */
	get current(): HTMLAnchorElement | undefined {
		return [...this.#links.values()].findLast((link) =>
			link.classList.contains(CLASS_NAMES.bootstrap.composables.active),
		)
	}

	/** Rereads eligible links and visible sections and reconnects the observer. */
	refresh(): void {
		if (this.destroyed) return
		this.#links.clear()
		this.#sections.clear()
		const realm = this.#element.ownerDocument.defaultView ?? window
		for (const anchor of this.#target.querySelectorAll('[href]')) {
			if (!(anchor instanceof realm.HTMLAnchorElement) || !anchor.hash || isDisabled(anchor))
				continue
			const section = this.#element.querySelector(decodeURI(anchor.hash))
			if (!isVisible(section)) continue
			this.#links.set(decodeURI(anchor.hash), anchor)
			this.#sections.set(anchor.hash, section)
		}
		if (this.#options.scroll?.smooth) {
			this.#clicks?.abort()
			this.#clicks = new AbortController()
			// Bootstrap delegates in capture phase and reads the original target's hash.
			this.#target.addEventListener('click', (event) => this.#scroll(event), {
				capture: true,
				signal: this.#clicks.signal,
			})
		}
		this.#observer.disconnect()
		for (const section of this.#sections.values()) this.#observer.observe(section)
	}

	/** Disconnects observation, removes listeners, and releases the registry entry. */
	destroy(): void {
		if (this.destroyed) return
		this.#controller.abort()
		this.#observer.disconnect()
		this.#clicks?.abort()
		this.#unbind()
		this.#owner.release('scrollspy', this)
	}

	#observe(entries: readonly IntersectionObserverEntry[]): void {
		if (this.destroyed) return
		const scroll = (this.#root ?? this.#element.ownerDocument.documentElement).scrollTop
		const down = scroll >= this.#previousScroll
		this.#previousScroll = scroll
		for (const entry of entries) {
			const link = this.#links.get(`#${entry.target.id}`)
			if (!link || !isBrowserElement(entry.target)) continue
			if (!entry.isIntersecting) {
				this.#processed = undefined
				this.#clear(link)
				continue
			}
			const lower = entry.target.offsetTop >= this.#previousTop
			if ((down && lower) || (!down && !lower)) {
				this.#previousTop = entry.target.offsetTop
				this.#activate(link)
				if (this.destroyed || (down && !scroll)) return
			}
		}
	}

	#activate(link: HTMLAnchorElement): void {
		if (this.#processed === link) return
		this.#clear(this.#target)
		this.#processed = link
		const active = CLASS_NAMES.bootstrap.composables.active
		const classes = CLASS_NAMES.bootstrap.components
		link.classList.add(active)
		if (link.classList.contains(classes.dropdown.item.base)) {
			link
				.closest(`.${classes.dropdown.base}`)
				?.querySelector(`.${classes.dropdown.toggle.base}`)
				?.classList.add(active)
		} else {
			const lists = `.${classes.nav.base}, .${classes.list.group.base}`
			const links = `.${classes.nav.link}, .${classes.nav.item} > .${classes.nav.link}, .${classes.list.group.item.base}`
			for (
				let list = link.parentElement?.closest(lists);
				list;
				list = list.parentElement?.closest(lists)
			) {
				for (
					let previous = list.previousElementSibling;
					previous;
					previous = previous.previousElementSibling
				) {
					if (!previous.matches(links)) continue
					previous.classList.add(active)
					break
				}
			}
		}
		emitEvent(this.#element, WIRE_EVENTS.scrollspy.activate, { related: link })
	}

	#clear(parent: Element): void {
		const active = CLASS_NAMES.bootstrap.composables.active
		parent.classList.remove(active)
		for (const link of parent.querySelectorAll(`[href].${active}`)) link.classList.remove(active)
	}

	#scroll(event: MouseEvent): void {
		const realm = this.#element.ownerDocument.defaultView ?? window
		if (!(event.target instanceof realm.HTMLAnchorElement)) return
		const section = this.#sections.get(event.target.hash)
		if (!section) return
		event.preventDefault()
		;(this.#root ?? realm).scrollTo({
			top: section.offsetTop - this.#element.offsetTop,
			behavior: 'smooth',
		})
	}
	static {
		Engine.install('scrollspy', {
			create: (element, owner) =>
				new Scrollspy(
					element,
					owner,
					resolveScrollspyOptions(readInput(element, 'scrollspy'), {}, element.ownerDocument),
				),
			dispatch: () => {},
		})
	}
}

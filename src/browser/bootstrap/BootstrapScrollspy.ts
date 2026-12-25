import type {
	ComponentContext,
	BootstrapScrollspyInterface,
	BootstrapScrollspyOptions,
} from '../types.js'
import { parseInput } from '../parsers.js'
import { CLASS_NAMES } from '@src/core'
import { BOOTSTRAP_SCROLLSPY_DEFAULTS, BOOTSTRAP_SCROLLSPY_EVENTS } from '../constants.js'
import {
	bindEventMap,
	emitEvent,
	resolveScrollspyOptions,
	isDisabled,
	isVisible,
	findSibling,
	collectAncestors,
} from '../helpers.js'
import { isBrowserElement, isBrowserAnchor, isBrowserArea, isRealmElement } from '../validators.js'

/** Owns section observation, navigation activation, and smooth scrolling within an engine scope. */
export class BootstrapScrollspy implements BootstrapScrollspyInterface {
	#element: HTMLElement
	#context: ComponentContext<BootstrapScrollspyInterface>
	#target: HTMLElement
	#root: HTMLElement | undefined
	#options: BootstrapScrollspyOptions
	#controller = new AbortController()
	#unbind: () => void
	#observer: IntersectionObserver
	#clicks: AbortController | undefined
	#links = new Map<string, HTMLAnchorElement | HTMLAreaElement>()
	#sections = new Map<string, HTMLElement>()
	// Bootstrap clears this latch on every non-intersecting entry, independently of active classes.
	#processed: HTMLAnchorElement | HTMLAreaElement | undefined
	#previousTop = 0
	#previousScroll = 0
	// The link the observer's band last chose, and the edge link shown over it while the scroll
	// position sits at an edge.
	#base: HTMLAnchorElement | HTMLAreaElement | undefined
	#pinned: HTMLAnchorElement | HTMLAreaElement | undefined

	/** Initializes the observer and binds the activation hooks.
	 * @param element - Container whose descendant sections are observed.
	 * @param options - Typed navigation, intersection, scrolling, and hook leaves overriding markup.
	 * @param context - Context for lookup and ownership of this kind.
	 */
	constructor(
		element: HTMLElement,
		context: ComponentContext<BootstrapScrollspyInterface>,
		options: BootstrapScrollspyOptions = {},
	) {
		this.#element = element
		this.#context = context
		const resolved = resolveScrollspyOptions(parseInput(element), options, element.ownerDocument)
		this.#target = resolved.target ?? element.ownerDocument.body
		this.#root = getComputedStyle(element).overflowY === 'visible' ? undefined : element
		this.#options = resolved
		context.own(this)
		this.#unbind = bindEventMap(element, BOOTSTRAP_SCROLLSPY_EVENTS, resolved.on)
		const intersection = resolved.intersection
		const realm = element.ownerDocument.defaultView ?? window
		this.#observer = new realm.IntersectionObserver((entries) => this.#observe(entries), {
			root: this.#root ?? null,
			rootMargin: intersection?.offset
				? `${intersection.offset}px 0px -30%`
				: (intersection?.margin ?? BOOTSTRAP_SCROLLSPY_DEFAULTS.margin),
			threshold: [...(intersection?.threshold ?? BOOTSTRAP_SCROLLSPY_DEFAULTS.threshold)],
		})
		// Edges follow the scroll position, which the observer reports only when a section crosses the band.
		if (resolved.edges)
			(this.#root ?? realm).addEventListener('scroll', () => this.#settle(), {
				passive: true,
				signal: this.#controller.signal,
			})
		this.refresh()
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
	get current(): HTMLAnchorElement | HTMLAreaElement | undefined {
		return [...this.#links.values()].findLast((link) =>
			link.classList.contains(CLASS_NAMES.bootstrap.composables.active),
		)
	}

	/** Rereads eligible links and visible sections and reconnects the observer. */
	refresh(): void {
		if (this.destroyed) return
		this.#links.clear()
		this.#sections.clear()
		for (const anchor of this.#target.querySelectorAll('[href]')) {
			if (!(isBrowserAnchor(anchor) || isBrowserArea(anchor)) || !anchor.hash || isDisabled(anchor))
				continue
			const section = this.#element.querySelector(decodeURI(anchor.hash))
			if (!isBrowserElement(section) || !isVisible(section)) continue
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
		this.#pinned = undefined
		this.#base = undefined
		this.#settle()
	}

	/** Disconnects observation, removes listeners, and releases the registry entry. */
	destroy(): void {
		if (this.destroyed) return
		this.#controller.abort()
		this.#observer.disconnect()
		this.#clicks?.abort()
		this.#unbind()
		this.#context.release(this)
	}

	#observe(entries: readonly IntersectionObserverEntry[]): void {
		if (this.destroyed) return
		this.#visit(entries)
		this.#settle()
	}

	#visit(entries: readonly IntersectionObserverEntry[]): void {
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
				this.#base = link
				// An edge link holds the mark until the position leaves its edge.
				if (this.#pinned === undefined || this.#pinned === link) this.#activate(link)
				if (this.destroyed || (down && !scroll)) return
			}
		}
	}

	// Shows the edge link while the position sits at an edge and hands the mark back to the band's link
	// when it leaves.
	#settle(): void {
		if (!this.#options.edges || this.destroyed) return
		const edge = this.#edge()
		const previous = this.#pinned
		this.#pinned = edge
		if (edge !== undefined) {
			if (edge !== previous || !edge.classList.contains(CLASS_NAMES.bootstrap.composables.active))
				this.#activate(edge)
		} else if (previous !== undefined && this.#base !== undefined) this.#activate(this.#base)
	}

	// The first link at the scroll start and the last at the scroll end, each while its section is in view.
	#edge(): HTMLAnchorElement | HTMLAreaElement | undefined {
		const realm = this.#element.ownerDocument.defaultView ?? window
		const scroller = this.#root ?? this.#element.ownerDocument.documentElement
		const links = [...this.#links.values()]
		const link =
			scroller.scrollTop <= 0
				? links.at(0)
				: scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 1
					? links.at(-1)
					: undefined
		const section = link === undefined ? undefined : this.#sections.get(link.hash)
		if (link === undefined || section === undefined) return undefined
		const box = section.getBoundingClientRect()
		const frame = this.#root?.getBoundingClientRect() ?? { top: 0, bottom: realm.innerHeight }
		return box.bottom > frame.top && box.top < frame.bottom ? link : undefined
	}

	#activate(link: HTMLAnchorElement | HTMLAreaElement): void {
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
			this.#activateAncestors(link, lists, links)
		}
		emitEvent(this.#element, BOOTSTRAP_SCROLLSPY_EVENTS.activate, { related: link })
	}

	#activateAncestors(element: Element, lists: string, links: string): void {
		const ancestors = collectAncestors(element)
			.slice(1)
			.filter((ancestor) => ancestor.matches(lists))
		for (const list of ancestors) {
			const sibling: unknown = Reflect.get(Element.prototype, 'previousElementSibling', list)
			const previous = findSibling(
				isRealmElement(sibling) ? sibling : null,
				'previousElementSibling',
				(candidate) => candidate.matches(links),
			)
			previous?.classList.add(CLASS_NAMES.bootstrap.composables.active)
		}
	}

	#clear(parent: Element): void {
		const active = CLASS_NAMES.bootstrap.composables.active
		parent.classList.remove(active)
		for (const link of parent.querySelectorAll(`[href].${active}`)) link.classList.remove(active)
	}

	#scroll(event: MouseEvent): void {
		const realm = this.#element.ownerDocument.defaultView ?? window
		if (!(isBrowserAnchor(event.target) || isBrowserArea(event.target))) return
		const section = this.#sections.get(event.target.hash)
		if (!section) return
		event.preventDefault()
		const behavior = realm.matchMedia('(prefers-reduced-motion: reduce)').matches
			? 'instant'
			: 'smooth'
		// Bootstrap hands the window this distance inside the region, which is no position on the page.
		if (this.#root)
			this.#root.scrollTo({ top: section.offsetTop - this.#element.offsetTop, behavior })
		else section.scrollIntoView({ behavior, block: 'start' })
	}
}

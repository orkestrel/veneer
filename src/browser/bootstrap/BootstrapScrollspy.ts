import type {
	ComponentContext,
	ComponentKey,
	BootstrapScrollspyInterface,
	BootstrapScrollspyOptions,
} from '../types.js'
import { attempt, isInstance } from '@orkestrel/contract'
import { parseBootstrapInput } from '../parsers.js'
import { CLASS_NAMES } from '@src/core'
import { BOOTSTRAP_SCROLLSPY_DEFAULTS, BOOTSTRAP_SCROLLSPY_EVENTS } from '../constants.js'
import {
	bindEventMap,
	emitBootstrapEvent,
	resolveScrollspyOptions,
	matchesDisabledElement,
	matchesVisibleElement,
	findSibling,
	collectAncestors,
} from '../helpers.js'
import { VeneerRegistry } from '../VeneerRegistry.js'
import {
	isHTMLElement,
	isHTMLAnchorElement,
	isHTMLAreaElement,
	isRealmElement,
} from '../validators.js'

/** Owns section observation, navigation activation, and smooth scrolling within an engine scope. */
export class BootstrapScrollspy implements BootstrapScrollspyInterface {
	static #key: ComponentKey<BootstrapScrollspyInterface> = Object.freeze({
		name: 'scrollspy',
		is: (value: unknown): value is BootstrapScrollspy => isInstance(value, BootstrapScrollspy),
	})
	#element: HTMLElement
	#context: ComponentContext<BootstrapScrollspyInterface>
	#target: HTMLElement
	#root: HTMLElement | undefined
	#options: BootstrapScrollspyOptions
	#lifetime = new AbortController()
	#unbind: () => void
	#observer: IntersectionObserver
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
		const resolved = resolveScrollspyOptions(
			parseBootstrapInput(element),
			options,
			element.ownerDocument,
		)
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
			(this.#root ?? realm).addEventListener('scroll', () => this.#settle(this.#measure()), {
				passive: true,
				signal: this.#lifetime.signal,
			})
		// Bootstrap delegates in capture phase and reads the original target's hash.
		if (resolved.scroll?.smooth)
			this.#target.addEventListener('click', (event) => this.#scroll(event), {
				capture: true,
				signal: this.#lifetime.signal,
			})
		this.refresh()
	}

	/**
	 * Returns the live component of a host.
	 * @param element - Host, or a selector of the global document.
	 * @returns The live component, or null when the host has none.
	 */
	static getInstance(element: string | Element): BootstrapScrollspyInterface | null {
		return VeneerRegistry.find(BootstrapScrollspy.#key, element) ?? null
	}

	/**
	 * Returns the live component of a host, and creates it when the host has none.
	 * @param element - Host, or a selector of the global document.
	 * @param config - Options of a created component; a live component keeps its own.
	 * @returns The live component.
	 * @throws Thrown when no HTML element matches: VeneerError with code COMPONENT_ELEMENT.
	 */
	static getOrCreateInstance(
		element: string | Element,
		config: BootstrapScrollspyOptions = {},
	): BootstrapScrollspyInterface {
		return VeneerRegistry.resolve(
			BootstrapScrollspy.#key,
			element,
			config,
			(host, context) => new BootstrapScrollspy(host, context, config),
		)
	}

	/** Returns the observed section container. */
	get element(): HTMLElement {
		return this.#element
	}
	/** Reports whether teardown has aborted this lifetime. */
	isDisposed(): boolean {
		return this.#lifetime.signal.aborted
	}
	/** Returns the active section link, after any active ancestor links. */
	get current(): HTMLAnchorElement | HTMLAreaElement | undefined {
		return [...this.#links.values()].findLast((link) =>
			link.classList.contains(CLASS_NAMES.bootstrap.composables.active),
		)
	}

	/** Rereads eligible links and visible sections and reconnects the observer. */
	refresh(): void {
		if (this.isDisposed()) return
		this.#links = new Map()
		this.#sections.clear()
		for (const anchor of this.#target.querySelectorAll('[href]')) {
			if (
				!(isHTMLAnchorElement(anchor) || isHTMLAreaElement(anchor)) ||
				!anchor.hash ||
				matchesDisabledElement(anchor)
			)
				continue
			const id = attempt(() => decodeURI(anchor.hash.slice(1)))
			if (!id.success) continue
			const section = this.#element.querySelector(`#${CSS.escape(id.value)}`)
			if (!isHTMLElement(section) || !matchesVisibleElement(section)) continue
			this.#links.set(`#${id.value}`, anchor)
			this.#sections.set(anchor.hash, section)
		}
		this.#observer.disconnect()
		for (const section of this.#sections.values()) this.#observer.observe(section)
		this.#pinned = undefined
		this.#base = undefined
		this.#settle(this.#measure())
	}

	/** Disconnects observation, removes listeners, and releases the registry entry. */
	dispose(): void {
		if (this.isDisposed()) return
		this.#lifetime.abort()
		this.#observer.disconnect()
		this.#unbind()
		this.#context.release(this)
	}

	#observe(entries: readonly IntersectionObserverEntry[]): void {
		if (this.isDisposed()) return
		// Every position is read before the first class write, because a read after one forces a layout.
		const scroll = (this.#root ?? this.#element.ownerDocument.documentElement).scrollTop
		const tops = new Map(
			entries
				.filter((entry) => entry.isIntersecting)
				.map(({ target }) => target)
				.filter(isHTMLElement)
				.map((section) => [section, section.offsetTop]),
		)
		const edge = this.#measure()
		const links = this.#links
		this.#visit(entries, scroll, tops)
		// An activate listener can refresh the spy, and that refresh settles the mark on the links it read.
		if (this.#links === links) this.#settle(edge)
	}

	#visit(
		entries: readonly IntersectionObserverEntry[],
		scroll: number,
		tops: ReadonlyMap<Element, number>,
	): void {
		const down = scroll >= this.#previousScroll
		this.#previousScroll = scroll
		for (const entry of entries) {
			const link = this.#links.get(`#${entry.target.id}`)
			if (!link) continue
			if (!entry.isIntersecting) {
				this.#processed = undefined
				this.#clear(link)
				continue
			}
			const top = tops.get(entry.target)
			if (top === undefined) continue
			const lower = top >= this.#previousTop
			if ((down && lower) || (!down && !lower)) {
				this.#previousTop = top
				this.#base = link
				// An edge link holds the mark until the position leaves its edge.
				if (this.#pinned === undefined || this.#pinned === link) this.#activate(link)
				if (this.isDisposed() || (down && !scroll)) return
			}
		}
	}

	// Reads the edge link. A position that leaves its edge while the section of the band's link is out of
	// view keeps the edge link as the band's, because no other section has entered the band.
	#measure(): HTMLAnchorElement | HTMLAreaElement | undefined {
		if (!this.#options.edges) return undefined
		const edge = this.#edge()
		if (edge !== undefined || this.#pinned === undefined) return edge
		const base = this.#base === undefined ? undefined : this.#sections.get(this.#base.hash)
		if (base !== undefined && this.#isInView(base)) return undefined
		this.#base = this.#pinned
		this.#previousTop = this.#sections.get(this.#pinned.hash)?.offsetTop ?? this.#previousTop
		return undefined
	}

	// Shows the edge link while the position sits at an edge and hands the mark back to the band's link
	// when it leaves.
	#settle(edge: HTMLAnchorElement | HTMLAreaElement | undefined): void {
		if (!this.#options.edges || this.isDisposed()) return
		const previous = this.#pinned
		this.#pinned = edge
		if (edge !== undefined) {
			if (edge !== previous || !edge.classList.contains(CLASS_NAMES.bootstrap.composables.active))
				this.#activate(edge)
		} else if (previous !== undefined && this.#base !== undefined) this.#activate(this.#base)
	}

	// The first link at the scroll start and the last at the scroll end, each while its section is in view.
	#edge(): HTMLAnchorElement | HTMLAreaElement | undefined {
		const scroller = this.#root ?? this.#element.ownerDocument.documentElement
		const links = [...this.#links.values()]
		const link =
			scroller.scrollTop <= 0
				? links.at(0)
				: scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 1
					? links.at(-1)
					: undefined
		const section = link === undefined ? undefined : this.#sections.get(link.hash)
		return section !== undefined && this.#isInView(section) ? link : undefined
	}

	#isInView(section: HTMLElement): boolean {
		const realm = this.#element.ownerDocument.defaultView ?? window
		const box = section.getBoundingClientRect()
		const frame = this.#root?.getBoundingClientRect() ?? { top: 0, bottom: realm.innerHeight }
		return box.bottom > frame.top && box.top < frame.bottom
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
		emitBootstrapEvent(this.#element, BOOTSTRAP_SCROLLSPY_EVENTS.activate, { relatedTarget: link })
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
		if (!(isHTMLAnchorElement(event.target) || isHTMLAreaElement(event.target))) return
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

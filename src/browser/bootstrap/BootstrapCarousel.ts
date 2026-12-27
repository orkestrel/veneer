import type {
	VeneerHoldInterface,
	BootstrapCarouselInterface,
	BootstrapCarouselOptions,
	ComponentContext,
	ComponentKey,
	BootstrapCarouselDirection,
	BootstrapSwipeInterface,
} from '../types.js'
import { isInstance } from '@orkestrel/contract'
import { parseBootstrapInput } from '../parsers.js'
import {
	resolveCarouselOptions,
	awaitTransition,
	bindEventMap,
	emitBootstrapEvent,
	findNeighbor,
	reflow,
	matchesVisibleElement,
	supportsTouch,
} from '../helpers.js'
import { VeneerRegistry } from '../VeneerRegistry.js'
import { CLASS_NAMES } from '@src/core'
import { BOOTSTRAP_CAROUSEL_EVENTS, UNDECLARED_CLASS_NAMES } from '../constants.js'
import { isHTMLElement } from '../validators.js'
import { BootstrapSwipe } from './BootstrapSwipe.js'
import { VeneerHold } from '../VeneerHold.js'

/** Owns carousel selection, slide transitions, cycling, and interaction pauses. */
export class BootstrapCarousel implements BootstrapCarouselInterface {
	static #key: ComponentKey<BootstrapCarouselInterface> = Object.freeze({
		name: 'carousel',
		is: (value: unknown): value is BootstrapCarousel => isInstance(value, BootstrapCarousel),
	})
	#element: HTMLElement
	#context: ComponentContext<BootstrapCarouselInterface>
	#options: ReturnType<typeof resolveCarouselOptions>
	#lifetime = new AbortController()
	#unbind: (() => void) | undefined
	#timer: number | undefined
	#resumption: number | undefined
	#interval: number
	#epoch = 0
	#swipe: BootstrapSwipeInterface | undefined
	#hold: VeneerHoldInterface = new VeneerHold()
	#pending:
		| {
				readonly controller: AbortController
				readonly active: HTMLElement
				readonly next: HTMLElement
				readonly forward: boolean
				readonly to: number
		  }
		| undefined

	/**
	 * Binds resolved options and owns the host's motion lifetime.
	 * @param element - Bootstrap carousel host.
	 * @param context - Registry scope owning this carousel.
	 * @param options - Typed leaves overriding markup.
	 */
	constructor(
		element: HTMLElement,
		context: ComponentContext<BootstrapCarouselInterface>,
		options: BootstrapCarouselOptions = {},
	) {
		this.#element = element
		this.#context = context
		const resolved = resolveCarouselOptions(parseBootstrapInput(element), options)
		this.#options = resolved
		this.#interval = resolved.interval
		context.own(this)
		for (const item of this.#items()) this.#acquireItem(item)
		for (const indicator of element.querySelectorAll<HTMLElement>(
			`.${CLASS_NAMES.bootstrap.components.carousel.indicators} [data-bs-slide-to]`,
		)) {
			this.#hold.classes.acquire(indicator, CLASS_NAMES.bootstrap.composables.active)
			this.#hold.attributes.acquire(indicator, 'aria-current')
		}
		this.#unbind = bindEventMap(element, BOOTSTRAP_CAROUSEL_EVENTS, resolved.on)
		const signal = this.#lifetime.signal
		if (resolved.keyboard)
			element.addEventListener(
				'keydown',
				(event) => {
					if (isHTMLElement(event.target) && /input|textarea/i.test(event.target.tagName)) return
					if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
					event.preventDefault()
					this.#slide(
						(event.key === 'ArrowRight') !== (element.ownerDocument.documentElement.dir === 'rtl'),
					)
				},
				{ signal },
			)
		if (resolved.pause === 'hover') {
			element.addEventListener('mouseenter', () => this.pause(), { signal })
			element.addEventListener('mouseleave', () => this.resume(), { signal })
		}
		if (resolved.touch && supportsTouch(element.ownerDocument)) {
			for (const image of element.querySelectorAll(
				`.${CLASS_NAMES.bootstrap.components.carousel.item.base} img`,
			))
				image.addEventListener('dragstart', (event) => event.preventDefault(), { signal })
			this.#swipe = new BootstrapSwipe(element, {
				left: () => this.#slide(element.ownerDocument.documentElement.dir !== 'rtl'),
				right: () => this.#slide(element.ownerDocument.documentElement.dir === 'rtl'),
				end: () => {
					if (resolved.pause !== 'hover') return
					this.pause()
					window.clearTimeout(this.#resumption)
					this.#resumption = window.setTimeout(() => {
						this.#resumption = undefined
						this.resume()
					}, 500 + this.#interval)
				},
			})
		}
		if (resolved.ride === 'carousel') this.cycle()
	}

	/**
	 * Returns the live component of a host.
	 * @param element - Host, or a selector of the global document.
	 * @returns The live component, or null when the host has none.
	 */
	static getInstance(element: string | Element): BootstrapCarouselInterface | null {
		return VeneerRegistry.find(BootstrapCarousel.#key, element) ?? null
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
		config: BootstrapCarouselOptions = {},
	): BootstrapCarouselInterface {
		return VeneerRegistry.resolve(
			BootstrapCarousel.#key,
			element,
			config,
			(host, context) => new BootstrapCarousel(host, context, config),
		)
	}

	/** Returns the gesture controller, absent when touch is disabled or unsupported. The parent owns its lifetime and retains the destroyed controller after teardown. */
	get swipe(): BootstrapSwipeInterface | undefined {
		return this.#swipe
	}

	/** Returns the DOM restoration owner. Present from construction and retained after release or destruction; the parent owns its lifetime. */
	get hold(): VeneerHoldInterface {
		return this.#hold
	}

	/** Returns the carousel host. */
	get element(): HTMLElement {
		return this.#element
	}
	/** Reports whether teardown has run. */
	isDisposed(): boolean {
		return this.#lifetime.signal.aborted
	}
	/** Derives the active index from the host's item classes. */
	get index(): number | undefined {
		const index = this.#items().findIndex((element) =>
			element.classList.contains(CLASS_NAMES.bootstrap.composables.active),
		)
		return index < 0 ? undefined : index
	}
	/** Reports whether a cycling interval is live. */
	isCycling(): boolean {
		return this.#timer !== undefined
	}
	/** Reports whether a slide wait is pending. */
	isSliding(): boolean {
		return this.#pending !== undefined
	}

	/** Slides to the following item when no transition is pending. */
	next(): void {
		if (!this.isDisposed() && !this.isSliding()) this.#slide(true)
	}
	/** Slides to the following item when the document is visible and the carousel is in view, as each tick of `cycle` does. */
	nextWhenVisible(): void {
		if (!this.#element.ownerDocument.hidden && matchesVisibleElement(this.#element)) this.next()
	}
	/** Slides to the preceding item when no transition is pending. */
	prev(): void {
		if (!this.isDisposed() && !this.isSliding()) this.#slide(false)
	}
	/**
	 * Selects an item after a pending slide finishes.
	 * @param index - Zero-based item index; an index that names no item does nothing.
	 */
	to(index: number): void {
		const selected = this.#items()[index]
		if (this.isDisposed() || !selected) return
		if (this.isSliding()) {
			this.#element.addEventListener(BOOTSTRAP_CAROUSEL_EVENTS.slid, () => this.to(index), {
				once: true,
				signal: this.#lifetime.signal,
			})
			return
		}
		if (this.index === index) return
		this.#slide(index > (this.index ?? -1), selected)
	}
	/** Starts cycling at the incoming or active item's configured interval. */
	cycle(): void {
		if (this.isDisposed()) return
		this.#clear()
		const active = this.#pending?.next ?? this.#active()
		if (active)
			this.#interval =
				Number.parseInt(active.getAttribute('data-bs-interval') ?? '', 10) || this.#options.interval
		this.#timer = window.setInterval(() => this.nextWhenVisible(), this.#interval)
	}
	/** Suspends cycling, lets a slide in flight finish its transition, and voids a `resume` that waits for that slide. */
	pause(): void {
		if (this.isDisposed()) return
		this.#epoch += 1
		this.#clear()
	}
	/** Resumes ride-enabled cycling after the pending slide finishes. */
	resume(): void {
		if (this.isDisposed() || !this.#options.ride) return
		if (!this.isSliding()) {
			this.cycle()
			return
		}
		const epoch = this.#epoch
		this.#element.addEventListener(
			BOOTSTRAP_CAROUSEL_EVENTS.slid,
			() => {
				if (epoch === this.#epoch) this.cycle()
			},
			{ once: true, signal: this.#lifetime.signal },
		)
	}
	/** Releases waits, intervals, gesture input, hooks, and registry ownership. */
	dispose(): void {
		if (this.isDisposed()) return
		this.#lifetime.abort()
		this.#clear()
		window.clearTimeout(this.#resumption)
		this.#resumption = undefined
		this.#pending?.controller.abort()
		this.#pending = undefined
		this.#swipe?.dispose()
		this.#hold.release()
		this.#unbind?.()
		this.#context.release(this)
	}

	#items(): readonly HTMLElement[] {
		return Array.from(
			this.#element.querySelectorAll<HTMLElement>(
				`.${CLASS_NAMES.bootstrap.components.carousel.item.base}`,
			),
		)
	}
	#active(): HTMLElement | undefined {
		return this.#items().find((element) =>
			element.classList.contains(CLASS_NAMES.bootstrap.composables.active),
		)
	}
	#clear(): void {
		window.clearInterval(this.#timer)
		this.#timer = undefined
	}
	#acquireItem(element: HTMLElement): void {
		const names = CLASS_NAMES.bootstrap.components.carousel.item
		for (const name of [
			CLASS_NAMES.bootstrap.composables.active,
			names.next,
			names.prev,
			names.start,
			names.end,
		])
			this.#hold.classes.acquire(element, name)
	}
	#direction(forward: boolean): BootstrapCarouselDirection {
		return forward !== (this.#element.ownerDocument.documentElement.dir === 'rtl')
			? 'left'
			: 'right'
	}
	#slide(forward: boolean, selected?: HTMLElement): void {
		if (this.isDisposed() || this.isSliding()) return
		const items = this.#items()
		const active = this.#active()
		const next =
			selected ?? findNeighbor<HTMLElement | undefined>(items, active, forward, this.#options.wrap)
		// Bootstrap's missing active selector is null, distinct from an empty list's undefined next item.
		if (next && next === active) return
		const to = next ? items.indexOf(next) : -1
		const event = emitBootstrapEvent(this.#element, BOOTSTRAP_CAROUSEL_EVENTS.slide, {
			relatedTarget: next,
			direction: this.#direction(forward),
			from: active ? items.indexOf(active) : -1,
			to,
		})
		if (event.defaultPrevented || this.isDisposed() || !active || !next) return
		// A listener of the event can slide the carousel itself, and that slide replaces this one.
		if (this.isSliding() || this.#active() !== active) return
		const cycling = this.isCycling()
		// A pause voids the resume that waits for a slide, and this slide must keep that resume.
		this.#clear()
		const controller = new AbortController()
		this.#pending = { controller, active, next, forward, to }
		const names = CLASS_NAMES.bootstrap.components.carousel
		const indicators = this.#element.querySelector(`.${names.indicators}`)
		if (indicators) {
			const previous = indicators.querySelector<HTMLElement>(
				`.${CLASS_NAMES.bootstrap.composables.active}`,
			)
			if (previous) {
				this.#hold.classes.acquire(previous, CLASS_NAMES.bootstrap.composables.active)
				this.#hold.attributes.acquire(previous, 'aria-current')
			}
			previous?.classList.remove(CLASS_NAMES.bootstrap.composables.active)
			previous?.removeAttribute('aria-current')
			const indicator = indicators.querySelector<HTMLElement>(`[data-bs-slide-to="${to}"]`)
			if (indicator) {
				this.#hold.classes.acquire(indicator, CLASS_NAMES.bootstrap.composables.active)
				this.#hold.attributes.acquire(indicator, 'aria-current')
				indicator.classList.add(CLASS_NAMES.bootstrap.composables.active)
				indicator.setAttribute('aria-current', 'true')
			}
		}
		const order = forward ? names.item.next : names.item.prev
		const direction = forward ? names.item.start : names.item.end
		this.#acquireItem(next)
		this.#acquireItem(active)
		next.classList.add(order)
		reflow(next)
		active.classList.add(direction)
		next.classList.add(direction)
		// An unanimated slide completes inside this call, so a listener's pause must find the cycle running.
		if (cycling) this.cycle()
		if (this.#element.classList.contains(UNDECLARED_CLASS_NAMES.slide))
			void this.#wait(active, controller)
		else this.#complete()
	}
	async #wait(active: HTMLElement, controller: AbortController): Promise<void> {
		await awaitTransition(active, true, controller.signal)
		if (!controller.signal.aborted) this.#complete()
	}
	#complete(): void {
		const pending = this.#pending
		if (!pending || this.isDisposed()) return
		const { active, next, forward, to } = pending
		const names = CLASS_NAMES.bootstrap.components.carousel.item
		const order = forward ? names.next : names.prev
		const direction = forward ? names.start : names.end
		next.classList.remove(direction, order)
		next.classList.add(CLASS_NAMES.bootstrap.composables.active)
		active.classList.remove(CLASS_NAMES.bootstrap.composables.active, order, direction)
		this.#pending = undefined
		emitBootstrapEvent(this.#element, BOOTSTRAP_CAROUSEL_EVENTS.slid, {
			relatedTarget: next,
			direction: this.#direction(forward),
			from: this.#items().indexOf(active),
			to,
		})
	}
}

import type {
	VeneerHoldInterface,
	BootstrapCarouselInterface,
	BootstrapCarouselOptions,
	ComponentContext,
	SlideDirection,
	BootstrapSwipeInterface,
} from '../types.js'
import { parseInput } from '../parsers.js'
import {
	resolveCarouselOptions,
	awaitTransition,
	bindEventMap,
	emitEvent,
	findNext,
	reflow,
	isVisible,
	supportsTouch,
} from '../helpers.js'
import { CLASS_NAMES } from '@src/core'
import {
	BOOTSTRAP_CAROUSEL_DEFAULTS,
	BOOTSTRAP_CAROUSEL_EVENTS,
	UNDECLARED_CLASS_NAMES,
} from '../constants.js'
import { isBrowserElement } from '../validators.js'
import { BootstrapSwipe } from './BootstrapSwipe.js'
import { VeneerHold } from '../VeneerHold.js'

/** Owns carousel selection, slide transitions, cycling, and interaction pauses. */
export class BootstrapCarousel implements BootstrapCarouselInterface {
	#element: HTMLElement
	#context: ComponentContext<BootstrapCarouselInterface>
	#options: BootstrapCarouselOptions
	#lifetime = new AbortController()
	#unbind: () => void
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
		const resolved = resolveCarouselOptions(parseInput(element), options)
		this.#options = resolved
		this.#interval = resolved.autoplay?.interval ?? BOOTSTRAP_CAROUSEL_DEFAULTS.interval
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
		if (resolved.keyboard ?? true)
			element.addEventListener(
				'keydown',
				(event) => {
					if (isBrowserElement(event.target) && /input|textarea/i.test(event.target.tagName)) return
					if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
					event.preventDefault()
					this.#slide(
						(event.key === 'ArrowRight') !== (element.ownerDocument.documentElement.dir === 'rtl'),
					)
				},
				{ signal },
			)
		if (resolved.autoplay?.hover ?? true) {
			element.addEventListener('mouseenter', () => this.pause(), { signal })
			element.addEventListener('mouseleave', () => this.resume(), { signal })
		}
		if ((resolved.touch ?? true) && supportsTouch(element.ownerDocument)) {
			for (const image of element.querySelectorAll(
				`.${CLASS_NAMES.bootstrap.components.carousel.item.base} img`,
			))
				image.addEventListener('dragstart', (event) => event.preventDefault(), { signal })
			this.#swipe = new BootstrapSwipe(element, {
				left: () => this.#slide(element.ownerDocument.documentElement.dir !== 'rtl'),
				right: () => this.#slide(element.ownerDocument.documentElement.dir === 'rtl'),
				end: () => {
					if (!(this.#options.autoplay?.hover ?? true)) return
					this.pause()
					window.clearTimeout(this.#resumption)
					this.#resumption = window.setTimeout(() => {
						this.#resumption = undefined
						this.resume()
					}, 500 + this.#interval)
				},
			})
		}
		if (resolved.autoplay?.ride === 'load') this.start()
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
	get destroyed(): boolean {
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
	get cycling(): boolean {
		return this.#timer !== undefined
	}
	/** Reports whether a slide wait is pending. */
	get sliding(): boolean {
		return this.#pending !== undefined
	}

	/** Slides to the following item when no transition is pending. */
	next(): void {
		if (!this.destroyed && !this.sliding) this.#slide(true)
	}
	/** Slides to the preceding item when no transition is pending. */
	previous(): void {
		if (!this.destroyed && !this.sliding) this.#slide(false)
	}
	/**
	 * Selects an item after a pending slide finishes.
	 * @param index - Zero-based item index; an index that names no item does nothing.
	 */
	select(index: number): void {
		const selected = this.#items()[index]
		if (this.destroyed || !selected) return
		if (this.sliding) {
			this.#element.addEventListener(BOOTSTRAP_CAROUSEL_EVENTS.change, () => this.select(index), {
				once: true,
				signal: this.#lifetime.signal,
			})
			return
		}
		if (this.index === index) return
		this.#slide(index > (this.index ?? -1), selected)
	}
	/** Starts cycling at the incoming or active item's configured interval. */
	start(): void {
		if (this.destroyed) return
		this.#clear()
		const active = this.#pending?.next ?? this.#active()
		if (active)
			this.#interval =
				Number.parseInt(active.getAttribute('data-bs-interval') ?? '', 10) ||
				(this.#options.autoplay?.interval ?? BOOTSTRAP_CAROUSEL_DEFAULTS.interval)
		this.#timer = window.setInterval(() => {
			if (!this.#element.ownerDocument.hidden && isVisible(this.#element)) this.next()
		}, this.#interval)
	}
	/** Suspends cycling, lets a slide in flight finish its transition, and voids a `resume` that waits for that slide. */
	pause(): void {
		if (this.destroyed) return
		this.#epoch += 1
		this.#clear()
	}
	/** Resumes ride-enabled cycling after the pending slide finishes. */
	resume(): void {
		if (this.destroyed || !this.#options.autoplay?.ride) return
		if (!this.sliding) {
			this.start()
			return
		}
		const epoch = this.#epoch
		this.#element.addEventListener(
			BOOTSTRAP_CAROUSEL_EVENTS.change,
			() => {
				if (epoch === this.#epoch) this.start()
			},
			{ once: true, signal: this.#lifetime.signal },
		)
	}
	/** Releases waits, intervals, gesture input, hooks, and registry ownership. */
	destroy(): void {
		if (this.destroyed) return
		this.#lifetime.abort()
		this.#clear()
		window.clearTimeout(this.#resumption)
		this.#resumption = undefined
		this.#pending?.controller.abort()
		this.#pending = undefined
		this.#swipe?.destroy()
		this.#hold.release()
		this.#unbind()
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
	#direction(forward: boolean): SlideDirection {
		return forward !== (this.#element.ownerDocument.documentElement.dir === 'rtl')
			? 'left'
			: 'right'
	}
	#slide(forward: boolean, selected?: HTMLElement): void {
		if (this.destroyed || this.sliding) return
		const items = this.#items()
		const active = this.#active()
		const next =
			selected ??
			findNext<HTMLElement | undefined>(items, active, forward, this.#options.wrap ?? true)
		// Bootstrap's missing active selector is null, distinct from an empty list's undefined next item.
		if (next && next === active) return
		const to = next ? items.indexOf(next) : -1
		const event = emitEvent(
			this.#element,
			BOOTSTRAP_CAROUSEL_EVENTS.slide,
			{
				...(next ? { related: next } : {}),
				direction: this.#direction(forward),
				from: active ? items.indexOf(active) : -1,
				to,
			},
			{ relatedTarget: next },
		)
		if (event.defaultPrevented || this.destroyed || !active || !next) return
		// A listener of the event can slide the carousel itself, and that slide replaces this one.
		if (this.sliding || this.#active() !== active) return
		const cycling = this.cycling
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
		if (cycling) this.start()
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
		if (!pending || this.destroyed) return
		const { active, next, forward, to } = pending
		const names = CLASS_NAMES.bootstrap.components.carousel.item
		const order = forward ? names.next : names.prev
		const direction = forward ? names.start : names.end
		next.classList.remove(direction, order)
		next.classList.add(CLASS_NAMES.bootstrap.composables.active)
		active.classList.remove(CLASS_NAMES.bootstrap.composables.active, order, direction)
		this.#pending = undefined
		emitEvent(this.#element, BOOTSTRAP_CAROUSEL_EVENTS.change, {
			related: next,
			direction: this.#direction(forward),
			from: this.#items().indexOf(active),
			to,
		})
	}
}

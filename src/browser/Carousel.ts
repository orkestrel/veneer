import type {
	CarouselInterface,
	CarouselOptions,
	EngineRegistryInterface,
	SlideDirection,
	SwipeInterface,
} from './types.js'
import { parseDatum } from './parsers.js'
import { readInput, resolveCarouselOptions } from './helpers.js'
import { Engine } from './Engine.js'
import { CLASS_NAMES } from '../core/constants.js'
import { BROWSER_DEFAULTS, WIRE_EVENTS } from './constants.js'
import { awaitTransition, bindEventMap, emitEvent, findNext, reflow } from './helpers.js'
import { isBrowserElement, isVisible } from './validators.js'
import { Swipe } from './Swipe.js'

/** Owns carousel selection, slide transitions, cycling, and interaction holds. */
export class Carousel implements CarouselInterface {
	#element: HTMLElement
	#owner: EngineRegistryInterface
	#options: CarouselOptions
	#lifetime = new AbortController()
	#unbind: () => void
	#timer: number | undefined
	#touch: number | undefined
	#interval: number
	#swipe: SwipeInterface | undefined
	#snapshots = new Map<HTMLElement, Map<string, string | null>>()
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
	 * @param owner - Registry scope owning this carousel.
	 * @param options - Resolved markup and typed options.
	 */
	constructor(element: HTMLElement, owner: EngineRegistryInterface, options: CarouselOptions = {}) {
		this.#element = element
		this.#owner = owner
		this.#options = options
		this.#interval = options.autoplay?.interval ?? BROWSER_DEFAULTS.carousel.interval
		this.#unbind = bindEventMap(element, WIRE_EVENTS.carousel, options.on)
		const signal = this.#lifetime.signal
		if (options.keyboard ?? true)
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
		if (options.autoplay?.hover ?? true) {
			element.addEventListener('mouseenter', () => this.pause(), { signal })
			element.addEventListener('mouseleave', () => this.resume(), { signal })
		}
		const realm = element.ownerDocument.defaultView ?? window
		if (
			(options.touch ?? true) &&
			('ontouchstart' in element.ownerDocument.documentElement ||
				realm.navigator.maxTouchPoints > 0)
		) {
			for (const image of element.querySelectorAll(
				`.${CLASS_NAMES.bootstrap.components.carousel.item.base} img`,
			))
				image.addEventListener('dragstart', (event) => event.preventDefault(), { signal })
			this.#swipe = new Swipe(element, {
				left: () => this.#slide(element.ownerDocument.documentElement.dir !== 'rtl'),
				right: () => this.#slide(element.ownerDocument.documentElement.dir === 'rtl'),
				end: () => {
					if (!(this.#options.autoplay?.hover ?? true)) return
					this.pause()
					window.clearTimeout(this.#touch)
					this.#touch = window.setTimeout(() => {
						this.#touch = undefined
						this.resume()
					}, 500 + this.#interval)
				},
			})
		}
		owner.own('carousel', this)
		if (options.autoplay?.ride === 'load') this.start()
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
	 * @param index - Zero-based item index; out-of-range indexes do nothing.
	 */
	select(index: number): void {
		if (this.destroyed || index < 0 || index > this.#items().length - 1) return
		if (this.sliding) {
			this.#element.addEventListener(WIRE_EVENTS.carousel.change, () => this.select(index), {
				once: true,
				signal: this.#lifetime.signal,
			})
			return
		}
		if (this.index === index) return
		this.#slide(index > (this.index ?? -1), this.#items()[index])
	}
	/** Starts cycling at the incoming or active item's configured interval. */
	start(): void {
		if (this.destroyed) return
		this.#clear()
		const active =
			this.#pending?.next ??
			this.#items().find((element) =>
				element.classList.contains(CLASS_NAMES.bootstrap.composables.active),
			)
		if (active)
			this.#interval =
				Number.parseInt(active.getAttribute('data-bs-interval') ?? '', 10) ||
				(this.#options.autoplay?.interval ?? BROWSER_DEFAULTS.carousel.interval)
		this.#timer = window.setInterval(() => {
			if (!this.#element.ownerDocument.hidden && isVisible(this.#element)) this.next()
		}, this.#interval)
	}
	/** Finishes an in-flight slide without a synthetic event and suspends cycling. */
	pause(): void {
		if (this.destroyed) return
		const pending = this.#pending
		if (pending) {
			pending.controller.abort()
			const realm = this.#element.ownerDocument.defaultView ?? window
			for (const element of [pending.active, pending.next])
				for (const animation of element.getAnimations())
					if (
						animation instanceof realm.CSSTransition &&
						animation.effect instanceof realm.KeyframeEffect &&
						animation.effect.target === element &&
						!animation.effect.pseudoElement
					)
						animation.finish()
			this.#complete()
		}
		this.#clear()
	}
	/** Resumes ride-enabled cycling after the pending slide finishes. */
	resume(): void {
		if (this.destroyed || !this.#options.autoplay?.ride) return
		if (this.sliding)
			this.#element.addEventListener(WIRE_EVENTS.carousel.change, () => this.start(), {
				once: true,
				signal: this.#lifetime.signal,
			})
		else this.start()
	}
	/** Releases waits, intervals, gesture input, hooks, and registry ownership. */
	destroy(): void {
		if (this.destroyed) return
		this.#lifetime.abort()
		this.#clear()
		window.clearTimeout(this.#touch)
		this.#touch = undefined
		this.#pending?.controller.abort()
		this.#pending = undefined
		this.#swipe?.destroy()
		for (const [element, attributes] of this.#snapshots)
			for (const [name, value] of attributes)
				if (value === null) element.removeAttribute(name)
				else element.setAttribute(name, value)
		this.#snapshots.clear()
		this.#unbind()
		this.#owner.release('carousel', this)
	}

	#items(): readonly HTMLElement[] {
		return Array.from(
			this.#element.querySelectorAll<HTMLElement>(
				`.${CLASS_NAMES.bootstrap.components.carousel.item.base}`,
			),
		)
	}
	#clear(): void {
		window.clearInterval(this.#timer)
		this.#timer = undefined
	}
	#remember(element: HTMLElement, names: readonly string[]): void {
		const attributes = this.#snapshots.get(element) ?? new Map<string, string | null>()
		for (const name of names)
			if (!attributes.has(name)) attributes.set(name, element.getAttribute(name))
		this.#snapshots.set(element, attributes)
	}
	#direction(forward: boolean): SlideDirection {
		return forward !== (this.#element.ownerDocument.documentElement.dir === 'rtl')
			? 'left'
			: 'right'
	}
	#slide(forward: boolean, selected?: HTMLElement): void {
		if (this.destroyed || this.sliding) return
		const items = this.#items()
		const active = items.find((element) =>
			element.classList.contains(CLASS_NAMES.bootstrap.composables.active),
		)
		const next =
			selected ??
			findNext<HTMLElement | undefined>(items, active, forward, this.#options.wrap ?? true)
		// Bootstrap's missing active selector is null, distinct from an empty list's undefined next item.
		if (next && next === active) return
		const to = next ? items.indexOf(next) : -1
		const event = emitEvent(
			this.#element,
			WIRE_EVENTS.carousel.slide,
			{
				...(next ? { related: next } : {}),
				direction: this.#direction(forward),
				from: active ? items.indexOf(active) : -1,
				to,
			},
			{ relatedTarget: next },
		)
		if (event.defaultPrevented || this.destroyed || !active || !next) return
		const cycling = this.cycling
		this.pause()
		const controller = new AbortController()
		this.#pending = { controller, active, next, forward, to }
		const names = CLASS_NAMES.bootstrap.components.carousel
		const indicators = this.#element.querySelector(`.${names.indicators}`)
		if (indicators) {
			const previous = indicators.querySelector<HTMLElement>(
				`.${CLASS_NAMES.bootstrap.composables.active}`,
			)
			if (previous) this.#remember(previous, ['class', 'aria-current'])
			previous?.classList.remove(CLASS_NAMES.bootstrap.composables.active)
			previous?.removeAttribute('aria-current')
			const indicator = indicators.querySelector<HTMLElement>(`[data-bs-slide-to="${to}"]`)
			if (indicator) {
				this.#remember(indicator, ['class', 'aria-current'])
				indicator.classList.add(CLASS_NAMES.bootstrap.composables.active)
				indicator.setAttribute('aria-current', 'true')
			}
		}
		const order = forward ? names.item.next : names.item.prev
		const direction = forward ? names.item.start : names.item.end
		this.#remember(next, ['class'])
		this.#remember(active, ['class'])
		next.classList.add(order)
		reflow(next)
		active.classList.add(direction)
		next.classList.add(direction)
		if (this.#element.classList.contains('slide')) void this.#wait(active, controller)
		else this.#complete()
		if (cycling) this.start()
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
		emitEvent(this.#element, WIRE_EVENTS.carousel.change, {
			related: next,
			direction: this.#direction(forward),
			from: this.#items().indexOf(active),
			to,
		})
	}
	static {
		Engine.install('carousel', {
			create: (element, owner) =>
				new Carousel(element, owner, resolveCarouselOptions(readInput(element, 'carousel'))),
			dispatch(component, interaction) {
				if (!(component instanceof Carousel) || interaction.route.action === 'load') return
				const index = interaction.trigger.getAttribute('data-bs-slide-to')
				if (index) component.select(Number(index))
				else if (parseDatum(interaction.trigger.getAttribute('data-bs-slide')) === 'next')
					component.next()
				else component.previous()
				component.resume()
			},
		})
	}
}

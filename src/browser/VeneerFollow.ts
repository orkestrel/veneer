import type {
	VeneerHoldInterface,
	ComponentContext,
	VeneerFollowInterface,
	VeneerFollowOptions,
	VeneerFollowEventMap,
} from './types.js'
import { ATTRIBUTE_NAMES, VeneerError } from '@src/core'
import { attempt, optionalOption, resolveOptions } from '@orkestrel/contract'
import { VENEER_FOLLOW_EVENTS } from './constants.js'
import { bindEventMap, emitVeneerEvent, buildVeneerError } from './helpers.js'
import { VeneerHold } from './VeneerHold.js'
import { isHTMLElement, isComponentHooks } from './validators.js'

/** Owns settled anchored state and the focus handoff from a Jump control. */
export class VeneerFollow implements VeneerFollowInterface {
	#element: HTMLElement
	#end: HTMLElement
	#context: ComponentContext<VeneerFollowInterface>
	#lifetime = new AbortController()
	#hold: VeneerHoldInterface = new VeneerHold()
	#unbind: (() => void) | undefined
	#frame: number | undefined
	// Hears the end enter or leave the view where nothing scrolls.
	#observer: IntersectionObserver | undefined
	// Owns the committed anchored state projected onto the DOM; external projection writes do not change the committed state.
	#anchored: boolean

	/**
	 * Binds a marked log and its direct end sentinel without assigning live-region semantics.
	 * @param element - Scroll host carrying data-vn-follow and a final data-vn-follow-end child.
	 * @param context - Registry ownership for this component.
	 * @param options - Initial settled-transition hooks.
	 * @throws Thrown when the marked host has no final sentinel: VeneerError with code FOLLOW_ANATOMY.
	 */
	constructor(
		element: HTMLElement,
		context: ComponentContext<VeneerFollowInterface>,
		options: VeneerFollowOptions = {},
	) {
		const realm = element.ownerDocument.defaultView ?? window
		const end = element.lastElementChild
		if (
			!element.hasAttribute(ATTRIBUTE_NAMES.veneer.follow.host) ||
			!isHTMLElement(end) ||
			!end.hasAttribute(ATTRIBUTE_NAMES.veneer.follow.end)
		)
			throw new VeneerError('The follow host requires a final end sentinel', {
				code: 'FOLLOW_ANATOMY',
			})
		const resolved = resolveOptions(
			options,
			{
				on: optionalOption(isComponentHooks<VeneerFollowEventMap>),
			},
			{ refuse: (fault) => buildVeneerError(fault, 'VeneerFollow', 'FOLLOW_OPTIONS') },
		)
		this.#element = element
		this.#end = end
		this.#context = context
		this.#anchored = element.hasAttribute(ATTRIBUTE_NAMES.veneer.follow.anchored)
		context.own(this)
		try {
			this.#unbind = bindEventMap(element, VENEER_FOLLOW_EVENTS, resolved.on, (fault) =>
				buildVeneerError(fault, 'VeneerFollow', 'FOLLOW_OPTIONS'),
			)
			this.#hold.attributes.acquire(element, ATTRIBUTE_NAMES.veneer.follow.anchored)
			if (!element.hasAttribute('tabindex')) {
				this.#hold.attributes.acquire(element, 'tabindex')
				element.tabIndex = -1
			}
			element.addEventListener(
				'scrollend',
				(event) => {
					// A scroll can end after its log hides, and a log with no box measures as one at its end.
					if (event.target !== element || element.getClientRects().length === 0) return
					this.#settle(true)
					this.#renew()
				},
				{
					signal: this.#lifetime.signal,
				},
			)
			this.#frame = realm.requestAnimationFrame(() => {
				this.#settle(false)
				this.#watch(realm)
			})
		} catch (error) {
			attempt(() => this.destroy())
			throw error
		}
	}

	/** Returns the DOM restoration owner. Present from construction and retained after release or destruction; the parent owns its lifetime. */
	get hold(): VeneerHoldInterface {
		return this.#hold
	}

	/** Returns the scroll host. */
	get element(): HTMLElement {
		return this.#element
	}
	/** Reports whether teardown ran. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}
	/** Reports the committed anchored state, settled on the first animation frame, on `scrollend`, when the end sentinel enters or leaves the view of a rendered host, and by `jump()` on a settled scroller. Before the first frame it reads the authored `data-vn-anchored` presence; external marker writes do not change the committed state. */
	get anchored(): boolean {
		return this.#anchored
	}

	/** Scrolls to the sentinel using the surface's motion policy and focuses the log before hiding Jump. */
	jump(): void {
		if (this.destroyed) return
		const options = {
			block: 'end',
			inline: 'nearest',
			behavior: 'auto',
			container: 'nearest',
		} as const
		this.#end.scrollIntoView(options)
		this.#element.focus({ preventScroll: true })
		// An already settled scroller emits no scrollend.
		if (!this.#arrived()) return
		this.#settle(true)
		this.#renew()
	}

	/** Releases listeners and restores the host's attributes and every borrowed Jump's hidden state. */
	destroy(): void {
		if (this.destroyed) return
		this.#lifetime.abort()
		if (this.#frame !== undefined)
			(this.#element.ownerDocument.defaultView ?? window).cancelAnimationFrame(this.#frame)
		this.#observer?.disconnect()
		this.#unbind?.()
		this.#hold.release()
		this.#context.release(this)
	}

	// Starts after the first reading, which settles in silence. A log that renders no box measures as one at its end.
	#watch(realm: Window & typeof globalThis): void {
		if (this.destroyed) return
		const host = this.#element
		this.#observer = new realm.IntersectionObserver(
			(entries) => {
				if (host.getClientRects().length === 0) return
				this.#settle(true)
				const measured = entries.at(-1)?.boundingClientRect.bottom
				const bottom = this.#end.getBoundingClientRect().bottom
				if (measured !== undefined && Math.abs(measured - bottom) > 1) this.#renew()
			},
			{ root: host },
		)
		this.#observer.observe(this.#end)
	}

	// The observer reports a change against the frame it measured last, and a reading can stand on a
	// later layout. A fresh observation reports again, so a log that returns to its end is not missed.
	#renew(): void {
		if (this.destroyed) return
		this.#observer?.unobserve(this.#end)
		this.#observer?.observe(this.#end)
	}

	// Reads whether the scroll stands at the sentinel, which the host's bottom padding keeps short of the scrolled size.
	#arrived(): boolean {
		const host = this.#element
		const view = host.ownerDocument.defaultView ?? window
		const padding = Number.parseFloat(view.getComputedStyle(host).paddingBottom) || 0
		return host.scrollHeight - host.clientHeight - host.scrollTop <= padding + 1
	}

	#settle(notify: boolean): void {
		if (this.destroyed) return
		const host = this.#element
		const anchored = this.#arrived()
		const changed = anchored !== this.#anchored
		this.#anchored = anchored
		host.toggleAttribute(ATTRIBUTE_NAMES.veneer.follow.anchored, anchored)
		for (const button of host.ownerDocument.querySelectorAll<HTMLButtonElement>(
			'button[command="--follow"][commandfor]',
		)) {
			if (button.commandForElement !== host || host.contains(button)) continue
			this.#hold.attributes.acquire(button, 'hidden')
			if (anchored && host.ownerDocument.activeElement === button)
				host.focus({ preventScroll: true })
			button.hidden = anchored
		}
		if (notify && changed)
			emitVeneerEvent(
				host,
				anchored ? VENEER_FOLLOW_EVENTS.follow : VENEER_FOLLOW_EVENTS.leave,
				{},
				false,
			)
	}
}

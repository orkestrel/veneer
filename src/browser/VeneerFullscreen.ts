import type { ComponentContext } from './types.js'
import type { VeneerFullscreenInterface, VeneerFullscreenOptions } from './types.js'
import { bindEventMap, emitEvent } from './helpers.js'
import { VENEER_FULLSCREEN_DEFAULTS, VENEER_FULLSCREEN_EVENTS } from './constants.js'

/** Owns a host's cancelable fullscreen requests and platform notifications. */
export class VeneerFullscreen implements VeneerFullscreenInterface {
	#element: HTMLElement
	#context: ComponentContext<VeneerFullscreenInterface>
	#lifetime = new AbortController()
	#unbind: () => void
	// Retains notification history, while active always reads the platform.
	#observed: boolean
	#pending = 0

	/**
	 * Registers a host and listens for its platform transitions.
	 * @param element - Fullscreen host.
	 * @param context - Registry ownership for this component kind.
	 * @param options - Initial lifecycle hooks.
	 */
	constructor(
		element: HTMLElement,
		context: ComponentContext<VeneerFullscreenInterface>,
		options: VeneerFullscreenOptions = VENEER_FULLSCREEN_DEFAULTS,
	) {
		this.#element = element
		this.#context = context
		this.#observed = this.active
		context.own(this)
		this.#unbind = bindEventMap(element, VENEER_FULLSCREEN_EVENTS, options.on)
		const signal = this.#lifetime.signal
		element.ownerDocument.addEventListener('fullscreenchange', () => this.#change(), { signal })
		element.ownerDocument.addEventListener('fullscreenerror', (event) => this.#error(event), {
			signal,
		})
	}

	/** Returns the fullscreen host. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Reports whether teardown ran. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Reports whether this host is the document's fullscreen element. */
	get active(): boolean {
		return this.#element.ownerDocument.fullscreenElement === this.#element
	}

	/**
	 * Requests fullscreen after a cancelable notification and reports any rejection.
	 * @remarks
	 * Requires transient user activation and fullscreen permission. Rejections retain the platform's
	 * value in the error event and never reject this promise. Teardown suppresses pending notifications.
	 * The change notification precedes settlement.
	 * @returns Completion of the attempt, including prevention or failure.
	 */
	async enter(): Promise<void> {
		if (this.destroyed || this.active) return
		if (emitEvent(this.#element, VENEER_FULLSCREEN_EVENTS.enter).defaultPrevented || this.destroyed)
			return
		this.#pending += 1
		try {
			await this.#element.requestFullscreen({ navigationUI: 'hide' })
			this.#pending -= 1
			this.#change()
		} catch (error) {
			// A refused request queues fullscreenerror after rejecting its promise.
			if (!this.destroyed) emitEvent(this.#element, VENEER_FULLSCREEN_EVENTS.error, { error })
		}
	}

	/**
	 * Exits this host's fullscreen session after a cancelable notification.
	 * @remarks The change notification precedes settlement.
	 * @returns Completion of the attempt, including prevention or failure.
	 */
	async exit(): Promise<void> {
		if (this.destroyed || !this.active) return
		if (emitEvent(this.#element, VENEER_FULLSCREEN_EVENTS.exit).defaultPrevented || this.destroyed)
			return
		try {
			await this.#element.ownerDocument.exitFullscreen()
			this.#change()
		} catch (error) {
			if (!this.destroyed) emitEvent(this.#element, VENEER_FULLSCREEN_EVENTS.error, { error })
		}
	}

	/**
	 * Enters or exits according to the platform's current fullscreen element.
	 * @returns Completion of the selected attempt.
	 */
	async toggle(): Promise<void> {
		if (this.active) await this.exit()
		else await this.enter()
	}

	/** Releases listeners and registry ownership without ending a granted fullscreen session. */
	destroy(): void {
		if (this.destroyed) return
		this.#lifetime.abort()
		this.#context.release(this)
		this.#unbind()
	}

	#change(): void {
		const active = this.active
		if (this.destroyed || active === this.#observed) return
		this.#observed = active
		emitEvent(this.#element, VENEER_FULLSCREEN_EVENTS.change, { active })
	}

	#error(event: Event): void {
		if (
			this.destroyed ||
			(event.target !== this.#element &&
				!(
					event.target === this.#element.ownerDocument &&
					!this.#element.isConnected &&
					this.#pending > 0
				))
		)
			return
		if (this.#pending > 0) this.#pending -= 1
		else emitEvent(this.#element, VENEER_FULLSCREEN_EVENTS.error, { error: undefined })
	}
}

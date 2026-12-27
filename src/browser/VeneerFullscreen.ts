import type { ComponentContext } from './types.js'
import type { VeneerFullscreenInterface, VeneerFullscreenOptions } from './types.js'
import { attempt } from '@orkestrel/contract'
import { CLASS_NAMES } from '@src/core'
import { bindEventMap, emitEngineEvent } from './helpers.js'
import { VENEER_FULLSCREEN_DEFAULTS, VENEER_FULLSCREEN_EVENTS } from './constants.js'
import { VeneerHold } from './VeneerHold.js'
import { isBrowserButton } from './validators.js'

/** Owns a host's cancelable fullscreen requests and platform notifications. */
export class VeneerFullscreen implements VeneerFullscreenInterface {
	#element: HTMLElement
	#context: ComponentContext<VeneerFullscreenInterface>
	#lifetime = new AbortController()
	#unbind: (() => void) | undefined
	#hold = new VeneerHold()
	// Retains the last notified state, a fact neither the DOM nor the platform holds, so a change notifies once per transition; active always reads the platform.
	#observed: boolean
	#refusals = 0
	readonly #exits = new Set<Promise<void>>()

	/**
	 * Registers a host and listens for its platform transitions.
	 * @param element - Fullscreen host. Any host element is admitted, because the fullscreen route resolves its host from `commandfor`.
	 * @param context - Registry ownership for this component kind.
	 * @param options - Initial lifecycle hooks.
	 */
	constructor(
		element: HTMLElement,
		context: ComponentContext<VeneerFullscreenInterface>,
		options: VeneerFullscreenOptions = {},
	) {
		const resolved = Object.freeze({ ...VENEER_FULLSCREEN_DEFAULTS, ...options })
		this.#element = element
		this.#context = context
		this.#observed = this.active
		context.own(this)
		try {
			this.#unbind = bindEventMap(element, VENEER_FULLSCREEN_EVENTS, resolved.on)
			const signal = this.#lifetime.signal
			element.ownerDocument.addEventListener('fullscreenchange', () => this.#change(), { signal })
			element.ownerDocument.addEventListener('fullscreenerror', (event) => this.#error(event), {
				signal,
			})
		} catch (error) {
			attempt(() => this.destroy())
			throw error
		}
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
		if (
			emitEngineEvent(this.#element, VENEER_FULLSCREEN_EVENTS.enter, null, true).defaultPrevented ||
			this.destroyed
		)
			return
		try {
			await this.#element.requestFullscreen({ navigationUI: 'hide' })
			this.#change()
		} catch (error) {
			// A refused request queues fullscreenerror after rejecting its promise.
			this.#refusals += 1
			if (!this.destroyed)
				emitEngineEvent(this.#element, VENEER_FULLSCREEN_EVENTS.error, { error }, false)
		}
	}

	/**
	 * Exits this host's fullscreen session after a cancelable notification.
	 * @remarks The change notification precedes settlement.
	 * @returns Completion of the attempt, including prevention or failure.
	 */
	async exit(): Promise<void> {
		if (this.destroyed || !this.active) return
		if (
			this.#exits.size === 0 &&
			(emitEngineEvent(this.#element, VENEER_FULLSCREEN_EVENTS.exit, null, true).defaultPrevented ||
				this.destroyed)
		)
			return
		if (this.#exits.size > 0) {
			await Promise.all(this.#exits)
			return
		}
		const exit = this.#leave()
		this.#exits.add(exit)
		try {
			await exit
		} finally {
			this.#exits.delete(exit)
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

	/** Releases listeners, the projected `aria-pressed` values and `active` classes, and registry ownership last, without ending a granted fullscreen session. */
	destroy(): void {
		if (this.destroyed) return
		this.#lifetime.abort()
		this.#unbind?.()
		this.#hold.release()
		this.#context.release(this)
	}

	async #leave(): Promise<void> {
		try {
			await this.#element.ownerDocument.exitFullscreen()
			this.#change()
		} catch (error) {
			if (!this.destroyed)
				emitEngineEvent(this.#element, VENEER_FULLSCREEN_EVENTS.error, { error }, false)
		}
	}

	#change(): void {
		const active = this.active
		if (this.destroyed || active === this.#observed) return
		this.#observed = active
		this.#project(active)
		if (this.destroyed) return
		emitEngineEvent(this.#element, VENEER_FULLSCREEN_EVENTS.change, { active }, false)
		this.#project(this.active)
	}

	// Writes the active state onto each bound button that can wear `aria-pressed`, with the class that paints it, and holds the authored values for destroy.
	#project(active: boolean): void {
		if (this.destroyed) return
		for (const button of this.#element.ownerDocument.querySelectorAll(
			'button[command="--fullscreen"][commandfor]',
		)) {
			if (this.destroyed) return
			// ARIA admits `aria-pressed` on a button only, so a bound button that wears another
			// role, such as a palette option, keeps its own state.
			const role = button.getAttribute('role')
			if (
				isBrowserButton(button) &&
				button.commandForElement === this.#element &&
				(role === null || role === 'button')
			) {
				const paint = CLASS_NAMES.bootstrap.composables.active
				this.#hold.attributes.acquire(button, 'aria-pressed')
				this.#hold.classes.acquire(button, paint)
				button.classList.toggle(paint, active)
				button.setAttribute('aria-pressed', String(active))
			}
		}
	}

	#error(event: Event): void {
		if (
			this.destroyed ||
			(event.target !== this.#element &&
				!(
					event.target === this.#element.ownerDocument &&
					!this.#element.isConnected &&
					this.#refusals > 0
				))
		)
			return
		if (this.#refusals > 0) this.#refusals -= 1
		else emitEngineEvent(this.#element, VENEER_FULLSCREEN_EVENTS.error, { error: undefined }, false)
	}
}

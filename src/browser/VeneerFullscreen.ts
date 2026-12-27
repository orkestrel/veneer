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
	readonly #moves = new Map<Promise<void>, 'enter' | 'exit'>()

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
			// A session that already runs sends no change of its own.
			if (this.#observed) this.#project(true)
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
		await this.#move('enter', () => this.#request())
	}

	/**
	 * Exits this host's fullscreen session after a cancelable notification.
	 * @remarks The change notification precedes settlement.
	 * @returns Completion of the attempt, including prevention or failure.
	 */
	async exit(): Promise<void> {
		if (this.destroyed || !this.active) return
		await this.#move('exit', () => this.#element.ownerDocument.exitFullscreen())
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

	// Joins a second call for a direction to the move that runs there; the other direction runs beside it.
	async #move(direction: 'enter' | 'exit', execute: () => Promise<void>): Promise<void> {
		const pending = [...this.#moves].find(([, entry]) => entry === direction)
		if (pending !== undefined) {
			await pending[0]
			return
		}
		// The move stands before its event, so a call from a listener joins it.
		const { promise, resolve } = Promise.withResolvers<void>()
		this.#moves.set(promise, direction)
		try {
			const name = VENEER_FULLSCREEN_EVENTS[direction]
			const proposal = emitEngineEvent(this.#element, name, null, true)
			if (proposal.defaultPrevented || this.destroyed) return
			await execute()
			this.#change()
		} catch (error) {
			// A refused move leaves before its event, so a listener can ask again.
			this.#moves.delete(promise)
			if (!this.destroyed)
				emitEngineEvent(this.#element, VENEER_FULLSCREEN_EVENTS.error, { error }, false)
		} finally {
			this.#moves.delete(promise)
			resolve()
		}
	}

	async #request(): Promise<void> {
		try {
			await this.#element.requestFullscreen({ navigationUI: 'hide' })
		} catch (error) {
			// A refused request queues fullscreenerror after rejecting its promise.
			this.#refusals += 1
			throw error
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

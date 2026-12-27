import type { ComponentContext } from './types.js'
import type { VeneerWakeInterface, VeneerWakeOptions } from './types.js'
import { attempt } from '@orkestrel/contract'
import { CLASS_NAMES } from '@src/core'
import { bindEventMap, emitEngineEvent } from './helpers.js'
import { VENEER_WAKE_DEFAULTS, VENEER_WAKE_EVENTS } from './constants.js'
import { VeneerHold } from './VeneerHold.js'
import { isBrowserButton } from './validators.js'

/** Owns a host's screen wake lock, retained intent, and visibility lifetime. */
export class VeneerWake implements VeneerWakeInterface {
	#element: HTMLElement
	#context: ComponentContext<VeneerWakeInterface>
	#lifetime = new AbortController()
	#unbind: (() => void) | undefined
	#hold = new VeneerHold()
	#sentinel: WakeLockSentinel | undefined
	// Retains the requested lock across a platform release, a fact neither the DOM nor the platform holds; active reads the sentinel.
	#pressed = false
	readonly #requests = new Set<AbortController>()

	/**
	 * Registers a host and listens for visible-document recovery.
	 * @param element - Host associated with the screen lock. Any host element is admitted, because the wake route resolves its host from `commandfor`.
	 * @param context - Registry ownership for this component kind.
	 * @param options - Initial lifecycle hooks.
	 */
	constructor(
		element: HTMLElement,
		context: ComponentContext<VeneerWakeInterface>,
		options: VeneerWakeOptions = {},
	) {
		const resolved = Object.freeze({ ...VENEER_WAKE_DEFAULTS, ...options })
		this.#element = element
		this.#context = context
		context.own(this)
		try {
			this.#unbind = bindEventMap(element, VENEER_WAKE_EVENTS, resolved.on)
			element.ownerDocument.addEventListener(
				'visibilitychange',
				() => {
					if (this.#pressed && element.ownerDocument.visibilityState === 'visible')
						void this.acquire()
				},
				{ signal: this.#lifetime.signal },
			)
		} catch (error) {
			attempt(() => this.destroy())
			throw error
		}
	}

	/** Returns the associated host. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Reports whether teardown ran. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Reports whether a live sentinel is held. */
	get active(): boolean {
		return this.#sentinel !== undefined && !this.#sentinel.released
	}

	/** Reports whether the screen lock remains requested after a platform release. */
	get pressed(): boolean {
		return this.#pressed
	}

	/**
	 * Requests a screen wake lock after a cancelable notification.
	 * @remarks
	 * Requires a secure context and screen-wake-lock permission. Reports the unchanged platform
	 * rejection, a `NotAllowedError` DOMException in an insecure context, or a `NotSupportedError`
	 * DOMException when a secure context has no wake lock API, through the error event, and clears
	 * intent. Teardown suppresses pending notifications.
	 * @returns Completion of the attempt, including prevention or failure.
	 */
	async acquire(): Promise<void> {
		if (this.destroyed || this.active) return
		if ([...this.#requests].some(({ signal }) => !signal.aborted)) return
		const request = new AbortController()
		const { signal } = request
		this.#requests.add(request)
		try {
			const proposal = emitEngineEvent(this.#element, VENEER_WAKE_EVENTS.acquire, null, true)
			if (proposal.defaultPrevented || signal.aborted) return
			this.#press(true)
			if (signal.aborted) return
			const realm = this.#element.ownerDocument.defaultView ?? window
			if (!realm.isSecureContext)
				throw new realm.DOMException(
					'The screen wake lock needs a secure context',
					'NotAllowedError',
				)
			if (realm.navigator.wakeLock === undefined)
				throw new realm.DOMException(
					'This browser does not support the screen wake lock',
					'NotSupportedError',
				)
			const sentinel = await realm.navigator.wakeLock.request('screen')
			if (signal.aborted) {
				await sentinel.release()
				return
			}
			// A settled request leaves before its events, so a listener can ask again.
			this.#requests.delete(request)
			this.#sentinel = sentinel
			sentinel.addEventListener(
				'release',
				() => {
					if (this.destroyed || this.#sentinel !== sentinel) return
					this.#sentinel = undefined
					this.#project()
					if (this.destroyed) return
					emitEngineEvent(this.#element, VENEER_WAKE_EVENTS.change, { active: false }, false)
					this.#project()
				},
				{ once: true, signal: this.#lifetime.signal },
			)
			this.#project()
			if (this.destroyed) return
			emitEngineEvent(this.#element, VENEER_WAKE_EVENTS.change, { active: this.active }, false)
			this.#project()
		} catch (error) {
			if (signal.aborted) return
			this.#requests.delete(request)
			this.#press(false)
			if (this.destroyed) return
			emitEngineEvent(this.#element, VENEER_WAKE_EVENTS.error, { error }, false)
			this.#project()
		} finally {
			this.#requests.delete(request)
		}
	}

	/**
	 * Clears the intent and releases a held sentinel after a cancelable notification.
	 * @returns Completion of the attempt, including prevention or failure.
	 */
	async release(): Promise<void> {
		if (this.destroyed) return
		const sentinel = this.#sentinel
		if (
			this.active &&
			(emitEngineEvent(this.#element, VENEER_WAKE_EVENTS.release, null, true).defaultPrevented ||
				this.destroyed)
		)
			return
		for (const request of this.#requests) request.abort()
		this.#press(false)
		try {
			await sentinel?.release()
		} catch (error) {
			if (!this.destroyed) {
				emitEngineEvent(this.#element, VENEER_WAKE_EVENTS.error, { error }, false)
				this.#project()
			}
		}
	}

	/**
	 * Acquires or releases according to the retained intent.
	 * @returns Completion of the selected attempt.
	 */
	async toggle(): Promise<void> {
		if (this.#pressed) await this.release()
		else await this.acquire()
	}

	/** Releases the sentinel, listeners, and the projected `aria-pressed` values and `active` classes, suppresses pending notifications, and releases registry ownership last. */
	destroy(): void {
		if (this.destroyed) return
		this.#lifetime.abort()
		for (const request of this.#requests) request.abort()
		this.#pressed = false
		const sentinel = this.#sentinel
		this.#sentinel = undefined
		void sentinel?.release()
		this.#unbind?.()
		this.#hold.release()
		this.#context.release(this)
	}

	#press(pressed: boolean): void {
		this.#pressed = pressed
		this.#project()
	}

	// Writes the retained intent onto each bound button that can wear `aria-pressed`, with the class that paints it, and holds the authored values for destroy.
	#project(): void {
		if (this.destroyed) return
		for (const button of this.#element.ownerDocument.querySelectorAll(
			'button[command="--wake"][commandfor]',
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
				button.classList.toggle(paint, this.#pressed)
				button.setAttribute('aria-pressed', String(this.#pressed))
			}
		}
	}
}

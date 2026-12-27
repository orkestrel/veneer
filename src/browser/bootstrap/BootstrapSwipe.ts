import type {
	VeneerHoldInterface,
	BootstrapSwipeInterface,
	BootstrapSwipeOptions,
} from '../types.js'
import { CLASS_NAMES } from '@src/core'
import { supportsTouch } from '../helpers.js'
import { VeneerHold } from '../VeneerHold.js'

/** Owns Bootstrap's horizontal touch and pen recognition and its release callbacks. */
export class BootstrapSwipe implements BootstrapSwipeInterface {
	#element: HTMLElement
	#options: BootstrapSwipeOptions
	#lifetime = new AbortController()
	#origin: { readonly pointer: number; readonly x: number } | undefined
	#hold: VeneerHoldInterface = new VeneerHold()

	/**
	 * Binds gesture input when the host document supports touch.
	 * @param element - Gesture host.
	 * @param options - Physical direction and release callbacks.
	 */
	constructor(element: HTMLElement, options: BootstrapSwipeOptions = {}) {
		this.#element = element
		this.#options = options
		if (!supportsTouch(element.ownerDocument)) return
		const signal = this.#lifetime.signal
		element.addEventListener(
			'pointerdown',
			(event) => {
				if (event.pointerType !== 'touch' && event.pointerType !== 'pen') return
				// A primary press replaces an origin whose release never reached the host.
				if (this.#origin === undefined || event.isPrimary)
					this.#origin = { pointer: event.pointerId, x: event.clientX }
			},
			{ signal },
		)
		element.addEventListener('pointerup', (event) => this.#finish(event), { signal })
		element.addEventListener(
			'pointercancel',
			(event) => {
				if (this.#origin?.pointer === event.pointerId) this.#origin = undefined
			},
			{ signal },
		)
		this.#hold.classes.acquire(element, CLASS_NAMES.bootstrap.composables.pointer.event)
		element.classList.add(CLASS_NAMES.bootstrap.composables.pointer.event)
	}

	/** Returns the DOM restoration owner. Present from construction and retained after release or destruction; the parent owns its lifetime. */
	get hold(): VeneerHoldInterface {
		return this.#hold
	}

	/** Returns the gesture host. */
	get element(): HTMLElement {
		return this.#element
	}
	/** Reports whether teardown has released the listeners. */
	isDisposed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Removes listeners and restores the pointer class this lifetime added. */
	dispose(): void {
		if (this.isDisposed()) return
		this.#lifetime.abort()
		this.#hold.release()
	}

	#finish(event: PointerEvent): void {
		const origin = this.#origin
		if (origin?.pointer === event.pointerId) {
			this.#origin = undefined
			const distance = event.clientX - origin.x
			if (distance > 40) this.#options.right?.()
			else if (distance < -40) this.#options.left?.()
		}
		if (!this.isDisposed()) this.#options.end?.()
	}
}

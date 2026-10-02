import type { SwipeInterface, SwipeOptions } from './types.js'
import { CLASS_NAMES } from '../core/constants.js'

/** Owns Bootstrap's horizontal touch and pen recognition and its release callbacks. */
export class Swipe implements SwipeInterface {
	#element: HTMLElement
	#options: SwipeOptions
	#lifetime = new AbortController()
	#delta = 0
	#added = false

	/**
	 * Binds gesture input when the host document supports touch.
	 * @param element - Gesture host.
	 * @param options - Physical direction and release callbacks.
	 */
	constructor(element: HTMLElement, options: SwipeOptions = {}) {
		this.#element = element
		this.#options = options
		const realm = element.ownerDocument.defaultView ?? window
		if (
			!('ontouchstart' in element.ownerDocument.documentElement) &&
			!realm.navigator.maxTouchPoints
		)
			return
		const signal = this.#lifetime.signal
		if (realm.PointerEvent) {
			element.addEventListener(
				'pointerdown',
				(event) => {
					if (event.pointerType === 'touch' || event.pointerType === 'pen')
						this.#delta = event.clientX
				},
				{ signal },
			)
			element.addEventListener(
				'pointerup',
				(event) => {
					if (event.pointerType === 'touch' || event.pointerType === 'pen')
						this.#delta = event.clientX - this.#delta
					this.#finish()
				},
				{ signal },
			)
			this.#added = !element.classList.contains(CLASS_NAMES.bootstrap.composables.pointer.event)
			element.classList.add(CLASS_NAMES.bootstrap.composables.pointer.event)
		} else {
			element.addEventListener(
				'touchstart',
				(event) => {
					this.#delta = event.touches[0]?.clientX ?? 0
				},
				{ signal },
			)
			element.addEventListener(
				'touchmove',
				(event) => {
					this.#delta =
						event.touches.length > 1 ? 0 : (event.touches[0]?.clientX ?? 0) - this.#delta
				},
				{ signal },
			)
			element.addEventListener('touchend', () => this.#finish(), { signal })
		}
	}

	/** Returns the gesture host. */
	get element(): HTMLElement {
		return this.#element
	}
	/** Reports whether teardown has released the listeners. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Removes listeners and restores the pointer class this lifetime added. */
	destroy(): void {
		if (this.destroyed) return
		this.#lifetime.abort()
		if (this.#added) this.#element.classList.remove(CLASS_NAMES.bootstrap.composables.pointer.event)
	}

	#finish(): void {
		if (Math.abs(this.#delta) > 40) {
			const right = this.#delta > 0
			this.#delta = 0
			if (right) this.#options.right?.()
			else this.#options.left?.()
		}
		if (!this.destroyed) this.#options.end?.()
	}
}

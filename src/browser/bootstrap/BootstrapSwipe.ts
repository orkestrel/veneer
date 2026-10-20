import type {
	VeneerHoldInterface,
	BootstrapSwipeInterface,
	BootstrapSwipeOptions,
} from '../types.js'
import { CLASS_NAMES } from '../../core/constants.js'
import { VeneerHold } from '../VeneerHold.js'

/** Owns Bootstrap's horizontal touch and pen recognition and its release callbacks. */
export class BootstrapSwipe implements BootstrapSwipeInterface {
	#element: HTMLElement
	#options: BootstrapSwipeOptions
	#lifetime = new AbortController()
	#delta = 0
	#hold: VeneerHoldInterface = new VeneerHold()

	/**
	 * Binds gesture input when the host document supports touch.
	 * @param element - Gesture host.
	 * @param options - Physical direction and release callbacks.
	 */
	constructor(element: HTMLElement, options: BootstrapSwipeOptions = {}) {
		this.#element = element
		this.#options = options
		const realm = element.ownerDocument.defaultView ?? window
		if (
			!('ontouchstart' in element.ownerDocument.documentElement) &&
			!realm.navigator.maxTouchPoints
		)
			return
		const signal = this.#lifetime.signal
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
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Removes listeners and restores the pointer class this lifetime added. */
	destroy(): void {
		if (this.destroyed) return
		this.#lifetime.abort()
		this.#hold.release()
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

import type { ComponentContext, VeneerHoldInterface, VeneerStickyInterface } from './types.js'
import { TOKEN_NAMES } from '@src/core'
import { attempt } from '@orkestrel/contract'
import { VeneerHold } from './VeneerHold.js'

/** Writes the rendered height of a part fixed over the page as the root's sticky size. */
export class VeneerSticky implements VeneerStickyInterface {
	#element: HTMLElement
	#context: ComponentContext<VeneerStickyInterface>
	#hold: VeneerHoldInterface = new VeneerHold()
	#observer: ResizeObserver | undefined
	#destroyed = false
	// Retains the last written height, which the root carries only as a serialized length; absent
	// until the construction measure writes it.
	#size: number | undefined

	/**
	 * Measures the part once before it observes, so the root carries the size before the first paint
	 * and before the browser's own fragment scroll on load.
	 * @param element - The part fixed over the page, such as a `fixed-top` banner.
	 * @param context - Registry ownership for this component.
	 */
	constructor(element: HTMLElement, context: ComponentContext<VeneerStickyInterface>) {
		const realm = element.ownerDocument.defaultView ?? window
		this.#element = element
		this.#context = context
		context.own(this)
		try {
			this.#hold.styles.acquire(
				element.ownerDocument.documentElement,
				TOKEN_NAMES.veneer.sticky.size,
			)
			this.#write(element.getBoundingClientRect().height)
			this.#observer = new realm.ResizeObserver((entries) => {
				const box = entries.at(-1)?.borderBoxSize[0]
				if (box !== undefined) this.#write(box.blockSize)
			})
			this.#observer.observe(element)
		} catch (error) {
			attempt(() => this.destroy())
			throw error
		}
	}

	/** Returns the DOM restoration owner. Present from construction and retained after destruction; it restores the root's sticky size. */
	get hold(): VeneerHoldInterface {
		return this.#hold
	}

	/** Returns the part whose height the root carries. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Reports whether teardown ran. */
	get destroyed(): boolean {
		return this.#destroyed
	}

	/** Reports the rendered height in CSS pixels last written as the root's sticky size. */
	get size(): number {
		return this.#size ?? 0
	}

	/** Stops observing and restores the root's sticky size as it stood before construction. */
	destroy(): void {
		if (this.#destroyed) return
		this.#destroyed = true
		this.#observer?.disconnect()
		this.#hold.release()
		this.#context.release(this)
	}

	#write(size: number): void {
		if (this.#destroyed || size === this.#size) return
		this.#size = size
		this.#element.ownerDocument.documentElement.style.setProperty(
			TOKEN_NAMES.veneer.sticky.size,
			`${size}px`,
		)
	}
}

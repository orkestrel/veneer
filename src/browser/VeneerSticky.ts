import type { ComponentContext, VeneerHoldInterface, VeneerStickyInterface } from './types.js'
import { TOKEN_NAMES } from '@src/core'
import { attempt } from '@orkestrel/contract'
import { VeneerHold } from './VeneerHold.js'

/**
 * Writes the rendered height of a part over the page, plus its computed top when it is fixed or sticky, as the root's sticky size.
 * @remarks
 * Measuring `top` restores the root's pre-start `--vn-sticky-size` inline value so the size this
 * engine wrote never feeds back into its own measure, while a value the root carried before start
 * still counts.
 */
export class VeneerSticky implements VeneerStickyInterface {
	#element: HTMLElement
	#context: ComponentContext<VeneerStickyInterface>
	#hold: VeneerHoldInterface = new VeneerHold()
	#observer: ResizeObserver | undefined
	#destroyed = false
	// Retains the last written sticky size, absent until the construction measure writes it.
	#size: number | undefined
	// Retains the root's pre-start inline sticky size so later measures exclude this engine's write.
	readonly #authored: readonly [value: string, priority: string]

	/**
	 * Measures the part before it observes, so the root carries the size before the first paint and
	 * before the browser's own fragment scroll on load.
	 * @param element - The part fixed over the page, such as a `fixed-top` banner.
	 * @param context - Registry ownership for this component.
	 */
	constructor(element: HTMLElement, context: ComponentContext<VeneerStickyInterface>) {
		const realm = element.ownerDocument.defaultView ?? window
		const root = element.ownerDocument.documentElement
		const name = TOKEN_NAMES.veneer.sticky.size
		this.#element = element
		this.#context = context
		const authored: readonly [string, string] = [
			root.style.getPropertyValue(name),
			root.style.getPropertyPriority(name),
		]
		this.#authored = Object.freeze(authored)
		context.own(this)
		try {
			this.#hold.styles.acquire(root, name)
			this.#write(this.#measure(element.getBoundingClientRect().height))
			this.#observer = new realm.ResizeObserver((entries) => {
				const box = entries.at(-1)?.borderBoxSize[0]
				if (box !== undefined) this.#write(this.#measure(box.blockSize))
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

	/** Returns the part whose sticky size the root carries. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Reports whether teardown ran. */
	get destroyed(): boolean {
		return this.#destroyed
	}

	/** Reports the sticky size in CSS pixels last written on the root. */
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

	#measure(height: number): number {
		if (height <= 0) return 0
		const root = this.#element.ownerDocument.documentElement
		const name = TOKEN_NAMES.veneer.sticky.size
		const active = this.#size !== undefined
		const currentValue = active ? root.style.getPropertyValue(name) : ''
		const currentPriority = active ? root.style.getPropertyPriority(name) : ''
		if (active) {
			if (this.#authored[0] !== '')
				root.style.setProperty(name, this.#authored[0], this.#authored[1])
			else root.style.removeProperty(name)
		}
		try {
			const realm = this.#element.ownerDocument.defaultView ?? window
			const style = realm.getComputedStyle(this.#element)
			if (style.position !== 'fixed' && style.position !== 'sticky') return height
			// Typed OM reports `auto` with no authored `top`, whereas CSSOM reports the used offset.
			const top =
				typeof this.#element.computedStyleMap === 'function'
					? this.#element.computedStyleMap().get('top')
					: undefined
			if (top !== undefined && String(top) === 'auto') return height
			if (!style.top.endsWith('px')) return height
			return Math.max(0, height + Number.parseFloat(style.top))
		} finally {
			if (active) {
				if (currentValue !== '') root.style.setProperty(name, currentValue, currentPriority)
				else root.style.removeProperty(name)
			}
		}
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

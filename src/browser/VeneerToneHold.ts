import type { VeneerTone, VeneerToneHoldInterface } from './types.js'
import { ATTRIBUTE_NAMES } from '@src/core'

/**
 * Holds `data-vn-tone` values for one owner until it releases them, keeping the authored tone across overlapping owners.
 * @example
 * const hold = new VeneerToneHold()
 * hold.acquire(document.createElement('div'), 'danger')
 * hold.release()
 */
export class VeneerToneHold implements VeneerToneHoldInterface {
	static #entries = new WeakMap<
		HTMLElement,
		{
			readonly rest: string | null
			readonly holds: ReadonlyArray<{ readonly owner: VeneerToneHold; readonly tone: VeneerTone }>
			readonly written: VeneerTone
		}
	>()

	readonly #elements = new Set<HTMLElement>()

	/**
	 * Holds a tone on an element for this owner and writes `data-vn-tone` where it differs.
	 * @param element - Element that carries `data-vn-tone`.
	 * @param tone - Theme-color key to hold on the element.
	 */
	acquire(element: HTMLElement, tone: VeneerTone): void {
		const toneAttribute = ATTRIBUTE_NAMES.veneer.tone
		const live = element.getAttribute(toneAttribute)
		const last = VeneerToneHold.#entries.get(element)
		const shared = last !== undefined && live === last.written
		const rest = shared ? last.rest : live
		const prior = shared ? last.holds.filter((hold) => hold.owner !== this) : []
		const holds = [...prior, { owner: this, tone }]
		VeneerToneHold.#entries.set(element, { rest, holds, written: tone })
		this.#elements.add(element)
		if (live !== tone) element.setAttribute(toneAttribute, tone)
	}

	/** Ends every hold of this owner, restoring the top hold that is left or the authored tone where the keeper's last write still stands. */
	release(): void {
		if (this.#elements.size === 0) return
		const toneAttribute = ATTRIBUTE_NAMES.veneer.tone
		const elements = [...this.#elements]
		this.#elements.clear()
		for (const element of elements) {
			const current = VeneerToneHold.#entries.get(element)
			if (current === undefined || !current.holds.some((hold) => hold.owner === this)) continue
			const active = element.getAttribute(toneAttribute)
			if (active !== current.written) {
				VeneerToneHold.#entries.delete(element)
				continue
			}
			const next = current.holds.filter((hold) => hold.owner !== this)
			const top = next.at(-1)
			if (top === undefined) {
				VeneerToneHold.#entries.delete(element)
				if (current.rest === null) element.removeAttribute(toneAttribute)
				else if (active !== current.rest) element.setAttribute(toneAttribute, current.rest)
				continue
			}
			VeneerToneHold.#entries.set(element, { rest: current.rest, holds: next, written: top.tone })
			if (active !== top.tone) element.setAttribute(toneAttribute, top.tone)
		}
	}
}

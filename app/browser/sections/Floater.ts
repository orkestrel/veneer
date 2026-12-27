import type { VeneerComponentInterface, VeneerFloaterSpot } from '@src/browser'
import { isObject } from '@orkestrel/contract'
import {
	VENEER_FLOATER_EVENTS,
	createVeneerFloater,
	isFloaterPlace,
	isFloaterPoint,
} from '@src/browser'

/** Stands the window tools by the switch, keeps their place in storage, and restores it at the next visit. */
export class Floater implements VeneerComponentInterface {
	static readonly #storage = 'veneer.floater.place'
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()

	/** Binds the window tools switch, storage, and status line.
	 * @param element - The element that holds the floater specimens.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
		this.#window()
	}

	/** Returns the element that holds the floater specimens. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Reports whether the specimens have released their listeners. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Hides the window tools, clears their banner offset, and releases every listener. */
	destroy(): void {
		this.#lifetime.abort()
	}

	#window(): void {
		for (const toggle of this.#element.querySelectorAll<HTMLInputElement>(
			'[data-floater-toggle]',
		)) {
			const host = this.#element.querySelector<HTMLElement>('[data-floater-window]')
			const status = this.#element.querySelector<HTMLOutputElement>('[data-floater-status]')
			if (!host || !status) continue
			const floater = createVeneerFloater(host)
			const stored = this.#recall()
			if (stored !== undefined) {
				floater.move(stored)
				if (isFloaterPlace(stored) && floater.place === stored)
					status.value = `Kept for the next visit: ${stored}.`
			}
			toggle.addEventListener(
				'change',
				() => {
					const shown = toggle.checked
					host.classList.toggle('d-none', !shown)
					host.classList.toggle('d-flex', shown)
					if (shown) host.style.setProperty('--vn-floater-top', 'var(--vn-sticky-size, 0px)')
					else {
						host.style.removeProperty('--vn-floater-top')
						if (host.getAttribute('style') === '') host.removeAttribute('style')
					}
				},
				{ signal: this.#lifetime.signal },
			)
			host.addEventListener(
				VENEER_FLOATER_EVENTS.change,
				(event) => {
					const detail: unknown = event instanceof CustomEvent ? event.detail : undefined
					const spot: unknown = isObject(detail) ? Reflect.get(detail, 'to') : undefined
					if (!isFloaterPlace(spot) && !isFloaterPoint(spot)) return
					this.#remember(spot)
					const place = isFloaterPlace(spot) ? spot : (host.getAttribute('data-vn-place') ?? '')
					if (place !== '') status.value = `Kept for the next visit: ${place}.`
				},
				{ signal: this.#lifetime.signal },
			)
			this.#lifetime.signal.addEventListener(
				'abort',
				() => {
					toggle.checked = false
					host.classList.add('d-none')
					host.classList.remove('d-flex')
					host.style.removeProperty('--vn-floater-top')
					if (host.getAttribute('style') === '') host.removeAttribute('style')
					floater.destroy()
				},
				{ once: true },
			)
		}
	}

	#recall(): VeneerFloaterSpot | undefined {
		try {
			const raw = localStorage.getItem(Floater.#storage)
			if (raw === null) return undefined
			const parsed: unknown = JSON.parse(raw)
			return isFloaterPlace(parsed) || isFloaterPoint(parsed) ? parsed : undefined
		} catch {
			return undefined
		}
	}

	#remember(spot: VeneerFloaterSpot): void {
		try {
			localStorage.setItem(Floater.#storage, JSON.stringify(spot))
		} catch {
			// Storage can refuse writes in private or full contexts; the tools keep working without it.
		}
	}
}

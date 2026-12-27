import type { VeneerComponentInterface } from '@src/browser'
import {
	BOOTSTRAP_CAROUSEL_EVENTS,
	BOOTSTRAP_MODAL_EVENTS,
	createBootstrapCarousel,
} from '@src/browser'
import { isNumber, isObject } from '@orkestrel/contract'
import { findExample, showPane, writeState } from '../helpers.js'

/** Opens each picture of a gallery large, moves the divider between two versions of a picture, and matches the pins of a map to its list; nothing moves on load. */
export class Pictures implements VeneerComponentInterface {
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()
	// Holds the value each comparison's range had at its last press.
	readonly #shares = new Map<HTMLInputElement, string>()

	/** Binds every gallery, comparison, and map inside the host.
	 * @param element - The element that holds the specimens.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
		for (const dialog of this.#find('.modal', element)) this.#gallery(dialog)
		for (const frame of this.#find('[data-pictures-compare]', element)) this.#compare(frame)
		for (const map of this.#find('[data-pictures-map]', element)) this.#map(map)
	}

	/** Returns the element that holds the specimens. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Reports whether the specimens have released their listeners. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Releases every listener and leaves each specimen as it stands. */
	destroy(): void {
		this.#lifetime.abort()
	}

	#find(selector: string, root: Element | null | undefined): readonly HTMLElement[] {
		return [...(root?.querySelectorAll<HTMLElement>(selector) ?? [])]
	}

	#listen(target: EventTarget, name: string, execute: (event: Event) => void): void {
		target.addEventListener(name, execute, { signal: this.#lifetime.signal })
	}

	#gallery(dialog: HTMLElement): void {
		const host = dialog.querySelector<HTMLElement>('.carousel')
		if (!host) return
		const pictures = this.#find('[data-bs-toggle="modal"]', findExample(dialog))
		this.#listen(dialog, BOOTSTRAP_MODAL_EVENTS.show, (event) => {
			const detail: unknown = event instanceof CustomEvent ? event.detail : undefined
			const related = isObject(detail) && 'related' in detail ? detail.related : undefined
			const index = pictures.findIndex((picture) => picture === related)
			if (index >= 0) this.#stand(dialog, host, index)
		})
		// The thumbnail takes its mark as the slide starts to move, and the line speaks as it rests.
		this.#listen(host, BOOTSTRAP_CAROUSEL_EVENTS.slide, (event) => {
			const detail: unknown = event instanceof CustomEvent ? event.detail : undefined
			if (event.defaultPrevented || !isObject(detail)) return
			if ('to' in detail && isNumber(detail.to)) this.#pick(dialog, detail.to)
		})
		this.#listen(host, BOOTSTRAP_CAROUSEL_EVENTS.slid, () => this.#count(dialog, host))
		// The carousel answers the arrow keys while it holds the focus, and the dialog does the rest.
		this.#listen(dialog, 'keydown', (event) => {
			if (!(event instanceof KeyboardEvent) || event.defaultPrevented) return
			if (event.key === 'ArrowRight') createBootstrapCarousel(host).next()
			if (event.key === 'ArrowLeft') createBootstrapCarousel(host).prev()
		})
	}

	// Stands the pressed picture in the dialog before it opens, so no slide moves as it does.
	#stand(dialog: HTMLElement, host: HTMLElement, index: number): void {
		const carousel = createBootstrapCarousel(host)
		if (carousel.isSliding()) {
			carousel.to(index)
			return
		}
		showPane(host.querySelector('.carousel-inner'), index)
		this.#pick(dialog, index)
		this.#count(dialog, host)
	}

	#pick(dialog: HTMLElement, index: number): void {
		for (const [position, button] of this.#find('[data-bs-slide-to]', dialog).entries()) {
			button.classList.toggle('active', position === index)
			if (position === index) button.setAttribute('aria-current', 'true')
			else button.removeAttribute('aria-current')
		}
	}

	#count(dialog: HTMLElement, host: HTMLElement): void {
		const line = dialog.querySelector<HTMLElement>('[data-tone]')
		const pictures = [...host.querySelectorAll('img')]
		const index = pictures.findIndex((picture) => picture.closest('.active') !== null)
		const name = pictures[index]?.alt
		if (line && name !== undefined)
			writeState(line, `${index + 1} of ${pictures.length}: ${name}`, 'secondary')
	}

	#compare(frame: HTMLElement): void {
		const range = frame.querySelector('input')
		const pane = frame.querySelector<HTMLElement>('[data-vn-share]')
		if (!range || !pane) return
		this.#listen(range, 'input', () => {
			const share = range.valueAsNumber
			pane.dataset.vnShare = String(share)
			range.setAttribute('aria-valuetext', `Before ${share}%, after ${100 - share}%`)
			const [before, after] = this.#find('[data-pictures-share]', frame.parentElement)
			if (before) before.textContent = `${share}%`
			if (after) after.textContent = `${100 - share}%`
		})
		// A finger that lands on the range moves its value before the browser takes the touch for a scroll.
		this.#listen(range, 'pointerdown', () => this.#shares.set(range, range.value))
		this.#listen(range, 'pointercancel', () => {
			range.value = this.#shares.get(range) ?? range.value
			range.dispatchEvent(new Event('input', { bubbles: true }))
		})
	}

	#map(map: HTMLElement): void {
		const pins = this.#find('[data-pictures-pin]', map)
		const places = this.#find('[data-pictures-place]', map)
		for (const controls of [pins, places])
			for (const [index, control] of controls.entries()) {
				this.#listen(control, 'click', () => this.#choose(map, pins, places, index))
				for (const name of ['mouseenter', 'mouseleave', 'focus', 'blur'])
					this.#listen(control, name, () => this.#match(pins, places))
			}
	}

	#choose(
		map: HTMLElement,
		pins: readonly HTMLElement[],
		places: readonly HTMLElement[],
		index: number,
	): void {
		for (const [position, place] of places.entries()) {
			const pin = pins[position]
			const chosen = position === index
			for (const control of pin ? [pin, place] : [place]) {
				if (chosen) control.setAttribute('aria-current', 'true')
				else control.removeAttribute('aria-current')
			}
			place.classList.toggle('active', chosen)
			const mark = pin?.firstElementChild
			mark?.classList.toggle('text-bg-primary', chosen)
			mark?.classList.toggle('bg-body', !chosen)
		}
		// The rings follow the marks, so they read the chosen place after every pin has taken its own.
		this.#match(pins, places)
		showPane(map.querySelector('.level'), index)
		const line = map.querySelector<HTMLElement>('[data-tone]')
		const words = places[index]?.dataset.picturesPlace
		if (line && words !== undefined) writeState(line, words, 'secondary')
	}

	// Rings the pin and underlines the row of each place under the pointer or the focus. The chosen
	// pin keeps a whole ring, and a matched one takes a dashed ring.
	#match(pins: readonly HTMLElement[], places: readonly HTMLElement[]): void {
		for (const [index, place] of places.entries()) {
			const pin = pins[index]
			const matched = [pin, place].some((control) => control?.matches(':hover, :focus-visible'))
			const chosen = place.getAttribute('aria-current') === 'true'
			const ring = pin?.closest('svg')?.querySelector('circle')
			ring?.classList.toggle('invisible', !matched && !chosen)
			ring?.setAttribute('stroke-dasharray', chosen ? 'none' : '5 4')
			place
				.querySelector('[data-pictures-name]')
				?.classList.toggle('text-decoration-underline', matched)
		}
	}
}

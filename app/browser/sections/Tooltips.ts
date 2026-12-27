import type { BootstrapTooltipInterface, VeneerComponentInterface } from '@src/browser'
import { createBootstrapTooltip } from '@src/browser'
import { writeState } from '../helpers.js'

/** Runs the toolbar of icons from its own buttons, and lets each file name show its tooltip only while its column cuts it. */
export class Tooltips implements VeneerComponentInterface {
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()
	// The tooltips of the file names, which the width of their column enables.
	readonly #names = new Map<HTMLElement, BootstrapTooltipInterface>()
	#observer: ResizeObserver | undefined
	#page = 2
	#pages = 4

	/** Binds the toolbar and observes every file name inside the host.
	 * @param element - The element that holds the tooltip specimens.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
		this.#toolbar()
		this.#watch()
	}

	/** Returns the element that holds the tooltip specimens. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Reports whether the specimens have released their listeners and their tooltips. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Stops the observer, releases the tooltips of the file names, and returns the toolbar to its authored page. */
	destroy(): void {
		if (this.destroyed) return
		this.#lifetime.abort()
		this.#observer?.disconnect()
		for (const [name, tooltip] of this.#names) {
			tooltip.dispose()
			name.removeAttribute('tabindex')
		}
		this.#names.clear()
		this.#turn(2, 4)
		for (const button of this.#element.querySelectorAll('[data-tooltips-page]'))
			button.removeAttribute('aria-disabled')
	}

	#toolbar(): void {
		const { signal } = this.#lifetime
		for (const button of this.#element.querySelectorAll<HTMLElement>('[data-tooltips-page]'))
			button.addEventListener(
				'click',
				() => this.#turn(this.#page + Number(button.dataset.tooltipsPage), this.#pages),
				{ signal },
			)
		this.#element
			.querySelector('[data-tooltips-add]')
			?.addEventListener('click', () => this.#turn(this.#pages + 1, this.#pages + 1), { signal })
	}

	// Turns to a page the manifest holds. The button with no page left keeps the focus and its tooltip.
	#turn(page: number, pages: number): void {
		if (page < 1 || page > pages) return
		this.#page = page
		this.#pages = pages
		for (const button of this.#element.querySelectorAll<HTMLElement>('[data-tooltips-page]')) {
			const next = page + Number(button.dataset.tooltipsPage)
			button.setAttribute('aria-disabled', String(next < 1 || next > pages))
		}
		const line = this.#element.querySelector<HTMLElement>('[data-tooltips-line]')
		if (line) writeState(line, `Page ${page} of ${pages}`, 'secondary')
	}

	#watch(): void {
		this.#observer = new ResizeObserver((entries) => {
			for (const { target } of entries) if (target instanceof HTMLElement) this.#measure(target)
		})
		for (const name of this.#element.querySelectorAll('[data-tooltips-name]'))
			this.#observer.observe(name)
	}

	// A cut name takes the focus, so that the keyboard reaches its tooltip; a whole name needs neither.
	#measure(name: HTMLElement): void {
		const tooltip = createBootstrapTooltip(name)
		this.#names.set(name, tooltip)
		if (name.scrollWidth > name.clientWidth) {
			tooltip.enable()
			name.tabIndex = 0
			return
		}
		tooltip.disable()
		tooltip.hide()
		name.removeAttribute('tabindex')
	}
}

import type { VeneerComponentInterface } from '@src/browser'
import { findExample, writeState } from '../helpers.js'

/** Runs the menu specimens from their own items and keys; nothing starts on load. */
export class Menus implements VeneerComponentInterface {
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()

	/** Binds the press and the shortcut of every menu item inside the host.
	 * @param element - The element that holds the menu specimens.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
		const listenerOptions = { signal: this.#lifetime.signal }
		for (const item of element.querySelectorAll<HTMLElement>('[data-menus-say]'))
			item.addEventListener(
				'click',
				() => this.#say(item, item.dataset.menusSay ?? ''),
				listenerOptions,
			)
		for (const item of element.querySelectorAll<HTMLElement>('[role="menuitemcheckbox"]'))
			item.addEventListener('click', () => this.#tick(item), listenerOptions)
		element.addEventListener('keydown', (event) => this.#key(event), listenerOptions)
	}

	/** Returns the element that holds the menu specimens. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Reports whether the specimens have released their listeners. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Releases every listener. */
	destroy(): void {
		this.#lifetime.abort()
	}

	// Each figure holds one state line, which speaks for every item of the figure.
	#say(item: Element, text: string): void {
		const line = findExample(item).querySelector('[role="status"]')?.parentElement
		if (line) writeState(line, text)
	}

	#tick(item: HTMLElement): void {
		const checked = item.getAttribute('aria-checked') !== 'true'
		item.setAttribute('aria-checked', String(checked))
		item.querySelector('svg')?.classList.toggle('invisible', !checked)
		const count =
			item.closest('.dropdown-menu')?.querySelectorAll('[aria-checked="true"]').length ?? 0
		this.#say(
			item,
			`${item.textContent.trim()} ${checked ? 'shows' : 'is hidden'}. The table has ${count} ${count === 1 ? 'column' : 'columns'}.`,
		)
	}

	// A key works while the focus is in the figure of its item, whether the menu is open or closed.
	#key(event: KeyboardEvent): void {
		if (event.defaultPrevented || event.repeat || event.isComposing) return
		if (event.altKey || event.ctrlKey || event.metaKey) return
		const figure = event.target instanceof Element ? findExample(event.target) : undefined
		const item = [
			...(figure?.querySelectorAll<HTMLElement>('.dropdown-item[aria-keyshortcuts]') ?? []),
		].find((candidate) => candidate.getAttribute('aria-keyshortcuts') === event.key.toUpperCase())
		if (item === undefined) return
		event.preventDefault()
		item.click()
	}
}

import type { VeneerComponentInterface } from '@src/browser'
import { showPane } from '@src/browser'
import { writeState } from '../helpers.js'

/** Runs the steps and timeline specimens from their own controls; nothing starts on load. */
export class Timeline implements VeneerComponentInterface {
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()

	/** Binds every change of a history inside the host.
	 * @param element - The element that holds the steps and timeline specimens.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
		this.#history()
	}

	/** Returns the element that holds the steps and timeline specimens. */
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

	#history(): void {
		for (const host of this.#element.querySelectorAll('[data-timeline-history]')) {
			const line = host.querySelector<HTMLElement>('[data-vn-tone]')
			if (!line) continue
			for (const row of host.querySelectorAll<HTMLElement>('[data-timeline-change]')) {
				const value = host.querySelector(`[data-timeline-value="${row.dataset.timelineChange}"]`)
				const button = row.querySelector('button')
				if (!value || !button) continue
				button.addEventListener('click', () => this.#swap(row, button, value, line), {
					signal: this.#lifetime.signal,
				})
			}
		}
	}

	// Sets the value before the change or the value after it, and turns the button to the other one.
	#swap(row: HTMLElement, button: HTMLElement, value: Element, line: HTMLElement): void {
		const name = row.querySelector('[data-timeline-name]')?.textContent ?? ''
		const before = row.querySelector('del')?.textContent ?? ''
		const undone = value.textContent === before
		const text = undone ? (row.querySelector('ins')?.textContent ?? '') : before
		value.textContent = text
		showPane(button.querySelector('.level'), undone ? 0 : 1)
		writeState(line, undone ? `${name} is ${text}.` : `${name} is ${text} again.`, 'success')
	}
}

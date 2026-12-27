import type { VeneerComponentInterface } from '@src/browser'
import { writeState } from '../helpers.js'

/** Sends a code again after a wait and names the color a set of swatches picks; nothing starts on load. */
export class Entry implements VeneerComponentInterface {
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()
	readonly #timers = new Map<HTMLElement, number>()

	/** Binds every resend card and every swatch set inside the host.
	 * @param element - The element that holds the specimens.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
		this.#resend()
		this.#swatches()
	}

	/** Returns the element that holds the specimens. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Reports whether the specimens have released their listeners and their waits. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Releases every listener and ends every wait, so no button stays disabled. */
	destroy(): void {
		this.#lifetime.abort()
		for (const [button, timer] of this.#timers) {
			window.clearTimeout(timer)
			this.#hold(button, false)
		}
		this.#timers.clear()
	}

	#resend(): void {
		for (const card of this.#element.querySelectorAll<HTMLElement>('[data-entry-resend]')) {
			const button = card.querySelector<HTMLElement>('[data-entry-send]')
			const line = card.querySelector<HTMLElement>('[data-tone]')
			if (!button || !line) continue
			button.addEventListener(
				'click',
				() => {
					if (this.#timers.has(button)) return
					this.#hold(button, true)
					writeState(line, 'Code sent again. The next send is in 30 s.', 'success')
					this.#count(button, line, performance.now() + 30_000)
				},
				{ signal: this.#lifetime.signal },
			)
		}
	}

	// Writes the seconds left until the deadline, and offers the button again when none is left.
	#count(button: HTMLElement, line: HTMLElement, deadline: number): void {
		const left = deadline - performance.now()
		if (left <= 0) {
			this.#timers.delete(button)
			this.#hold(button, false)
			writeState(line, 'You can send the code again.', 'secondary')
			return
		}
		const seconds = Math.ceil(left / 1000)
		const wait = button.querySelector('[data-entry-wait]')
		// A figure space takes the place of a missing digit, so the button keeps its width.
		if (wait) wait.textContent = String(seconds).padStart(2, '\u2007')
		this.#timers.set(
			button,
			window.setTimeout(
				() => this.#count(button, line, deadline),
				Math.max(0, left - (seconds - 1) * 1000),
			),
		)
	}

	// Shows the label of the wait or of the command, and keeps the button in the focus order.
	#hold(button: HTMLElement, held: boolean): void {
		button.ariaDisabled = String(held)
		for (const [index, label] of button.querySelectorAll('.tab-pane').entries())
			label.classList.toggle('active', (index === 1) === held)
	}

	#swatches(): void {
		for (const set of this.#element.querySelectorAll<HTMLElement>('[data-entry-swatches]')) {
			const line = set.parentElement?.querySelector<HTMLElement>('[data-tone]')
			if (!line) continue
			set.addEventListener(
				'change',
				({ target }) => {
					if (target instanceof HTMLInputElement)
						writeState(line, `${set.dataset.entrySwatches} ${target.value}.`, 'secondary')
				},
				{ signal: this.#lifetime.signal },
			)
		}
	}
}

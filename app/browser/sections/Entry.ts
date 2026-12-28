import type { VeneerComponentInterface, VeneerTimerInterface } from '@src/browser'
import { createVeneerTimer, showPane } from '@src/browser'
import { writeState } from '../helpers.js'

/** Sends a code again after a wait and names the color a set of swatches picks; nothing starts on load. */
export class Entry implements VeneerComponentInterface {
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()
	readonly #timers = new Map<HTMLElement, VeneerTimerInterface>()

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
			timer.destroy()
			this.#hold(button, false)
		}
		this.#timers.clear()
	}

	#resend(): void {
		for (const card of this.#element.querySelectorAll<HTMLElement>('[data-entry-resend]')) {
			const button = card.querySelector<HTMLElement>('[data-entry-send]')
			const line = card.querySelector<HTMLElement>('[data-vn-tone]')
			if (!button || !line) continue
			const timer = createVeneerTimer(button, {
				duration: 30_000,
				on: {
					end: () => {
						this.#hold(button, false)
						writeState(line, 'You can send the code again.', 'secondary')
					},
				},
			})
			this.#timers.set(button, timer)
			button.addEventListener(
				'click',
				() => {
					if (timer.phase === 'active') return
					this.#hold(button, true)
					writeState(line, 'Code sent again. The next send is in 30 s.', 'success')
					timer.clear()
					timer.start()
				},
				{ signal: this.#lifetime.signal },
			)
		}
	}

	// Shows the label of the wait or of the command, and keeps the button in the focus order.
	#hold(button: HTMLElement, held: boolean): void {
		button.ariaDisabled = String(held)
		showPane(button.querySelector('.level'), held ? 1 : 0)
	}

	#swatches(): void {
		for (const set of this.#element.querySelectorAll<HTMLElement>('[data-entry-swatches]')) {
			const line = set.parentElement?.querySelector<HTMLElement>('[data-vn-tone]')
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

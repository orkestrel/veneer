import type { VeneerComponentInterface } from '@src/browser'
import type { SpecimenTone } from '../types.js'
import { findExample, writeState } from '../helpers.js'

/** Runs the alert, checklist, and banner specimens from their own controls; nothing starts on load. */
export class Alerts implements VeneerComponentInterface {
	static readonly #shares: readonly string[] = Object.freeze(['w-25', 'w-50', 'w-75', 'w-100'])
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()

	/** Binds every specimen control inside the host.
	 * @param element - The element that holds the alert specimens.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
		this.#act()
		this.#check()
		this.#close()
	}

	/** Returns the element that holds the alert specimens. */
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

	#find(selector: string): readonly HTMLElement[] {
		return [...this.#element.querySelectorAll<HTMLElement>(selector)]
	}

	#listen(target: HTMLElement, name: string, execute: (event: Event) => void): void {
		target.addEventListener(name, execute, { signal: this.#lifetime.signal })
	}

	// Each figure holds one state line, which speaks for every control of the figure.
	#say(control: Element, text: string, tone: SpecimenTone): void {
		const line = findExample(control).querySelector<HTMLElement>('[data-vn-tone]')
		if (line) writeState(line, text, tone)
	}

	#tone(control: HTMLElement): SpecimenTone {
		return control.dataset.alertsTone === 'success' ? 'success' : 'secondary'
	}

	#act(): void {
		for (const button of this.#find('[data-alerts-say]'))
			this.#listen(button, 'click', () =>
				this.#say(button, button.dataset.alertsSay ?? '', this.#tone(button)),
			)
	}

	// The bar takes a quarter of its track for each checked step, because the width utilities step so.
	#check(): void {
		for (const list of this.#find('[data-alerts-steps]')) {
			const bar = list.querySelector('.progress')
			const count = list.querySelector('[data-alerts-count]')
			const boxes = [...list.querySelectorAll('input')]
			this.#listen(list, 'change', ({ target }) => {
				if (!(target instanceof HTMLInputElement)) return
				const done = boxes.filter((box) => box.checked).length
				const left = boxes.length - done
				bar?.setAttribute('aria-valuenow', String(done))
				bar?.setAttribute('aria-valuetext', `${done} of ${boxes.length} steps done`)
				bar?.firstElementChild?.classList.remove(...Alerts.#shares)
				if (done > 0) bar?.firstElementChild?.classList.add(Alerts.#shares[done - 1] ?? 'w-100')
				if (count) count.textContent = `${done} of ${boxes.length}`
				const label = target.labels?.[0]?.textContent.trim() ?? ''
				this.#say(
					list,
					left === 0
						? 'The account is ready.'
						: `${label}: ${target.checked ? 'done' : 'open'}. ${left} ${left === 1 ? 'step' : 'steps'} left.`,
					left === 0 ? 'success' : 'secondary',
				)
			})
		}
	}

	// A closed banner keeps its box at the foot of its page frame, so the page moves up into its place
	// and the frame holds its height. The page takes the focus, because the pressed button leaves.
	#close(): void {
		for (const button of this.#find('[data-alerts-close]')) {
			const banner = button.closest('[data-alerts-banner]')
			const frame = button.closest<HTMLElement>('[data-alerts-page]')
			if (!banner || !frame) continue
			this.#listen(button, 'click', () => {
				frame.focus({ preventScroll: true })
				banner.classList.add('invisible', 'order-last')
				this.#say(button, button.dataset.alertsClose ?? '', this.#tone(button))
			})
		}
		for (const reset of this.#find('[data-alerts-reset]'))
			this.#listen(reset, 'click', () => {
				for (const banner of findExample(reset).querySelectorAll(
					'[data-alerts-banner].invisible',
				)) {
					banner.classList.remove('invisible', 'order-last')
					this.#say(reset, 'The banners are back.', 'secondary')
				}
			})
	}
}

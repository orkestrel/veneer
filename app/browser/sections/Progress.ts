import { writeStatus } from '@src/browser'
import type { VeneerComponentInterface } from '@src/browser'
import type { SpecimenTone } from '../types.js'

/** Moves the progress bars and the ring from their own controls; nothing starts on load. */
export class Progress implements VeneerComponentInterface {
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()

	/** Binds every driven bar and ring inside the host.
	 * @param element - The element that holds the progress specimens.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
		this.#load()
		this.#label()
		this.#ring()
	}

	/** Returns the element that holds the progress specimens. */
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

	#load(): void {
		for (const card of this.#element.querySelectorAll<HTMLElement>('[data-progress-load]')) {
			const bar = card.querySelector<HTMLElement>('[role="progressbar"]')
			const line = card.querySelector<HTMLElement>('[data-vn-tone]')
			const add = card.querySelector<HTMLElement>('[data-progress-add]')
			const reset = card.querySelector<HTMLElement>('[data-progress-reset]')
			if (!bar || !line || !add || !reset) continue
			for (const [button, step] of [
				[add, 25],
				[reset, -100],
			] as const)
				button.addEventListener(
					'click',
					() => {
						const value = Math.max(0, Math.min(100, Number(bar.ariaValueNow) + step))
						bar.ariaValueNow = String(value)
						this.#fill(bar.firstElementChild, (value / 100) * 12)
						add.setAttribute('aria-disabled', String(value === 100))
						const [word, tone] = this.#describe(value)
						writeStatus(line, `${word}, ${value}%`, tone)
					},
					{ signal: this.#lifetime.signal },
				)
		}
	}

	#describe(value: number): readonly [string, SpecimenTone] {
		if (value === 0) return ['Not started', 'secondary']
		return value === 100 ? ['Loaded', 'success'] : ['Loading', 'primary']
	}

	#label(): void {
		for (const card of this.#element.querySelectorAll<HTMLElement>('[data-progress-label]'))
			this.#bind(card, 'stops', (value) => {
				for (const part of card.querySelectorAll('[data-progress-share]')) this.#fill(part, value)
			})
	}

	#ring(): void {
		for (const card of this.#element.querySelectorAll<HTMLElement>('[data-progress-ring]'))
			this.#bind(card, 'pallets', (value, limit) => {
				card
					.querySelector('.progress-ring-bar')
					?.setAttribute('stroke-dasharray', `${(value * 100) / limit} 100`)
			})
	}

	// Writes the value of the card's range to its progress bar in numbers and words, then draws it.
	#bind(card: HTMLElement, unit: string, draw: (value: number, limit: number) => void): void {
		const range = card.querySelector('input')
		const bar = card.querySelector('[role="progressbar"]')
		const count = card.querySelector('[data-progress-value]')
		if (!range || !bar || !count) return
		range.addEventListener(
			'input',
			() => {
				const words = `${range.value} of ${range.max}`
				count.textContent = words
				bar.ariaValueNow = range.value
				for (const part of [bar, range]) part.ariaValueText = `${words} ${unit}`
				draw(range.valueAsNumber, Number(range.max))
			},
			{ signal: this.#lifetime.signal },
		)
	}

	// Gives a part the grid column class of its share, so no part takes an inline width.
	#fill(part: Element | null, share: number): void {
		part?.classList.remove(...[...part.classList].filter((name) => /^col-\d+$/u.test(name)))
		if (share > 0) part?.classList.add(`col-${share}`)
	}
}

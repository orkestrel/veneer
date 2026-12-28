import type { VeneerComponentInterface } from '@src/browser'
import { findExample, writeState } from '../helpers.js'

/** Runs the card specimens from their own controls; nothing starts on load. */
export class Cards implements VeneerComponentInterface {
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()

	/** Binds every card specimen inside the host.
	 * @param element - The element that holds the card specimens.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
		this.#toggle()
		this.#step()
		this.#view()
		this.#check()
		this.#fit()
		this.#align()
		this.#close()
		this.#shop()
	}

	/** Returns the element that holds the card specimens. */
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

	#listen(target: HTMLElement, name: string, execute: () => void): void {
		target.addEventListener(name, execute, { signal: this.#lifetime.signal })
	}

	// Writes the one live line of a specimen. Equal words stay unwritten, so each state is spoken one
	// time.
	#say(control: HTMLElement, words = ''): void {
		const line = findExample(control).querySelector('[role="status"]')
		if (line && line.textContent !== words) line.textContent = words
	}

	// Shows one pane of a level swap, whose cell keeps the size of its largest pane.
	#swap(level: Element | null | undefined, index: number): void {
		for (const [position, pane] of [...(level?.children ?? [])].entries())
			pane.classList.toggle('active', position === index)
	}

	// A two-state action: its label swaps in place, its count moves by one, and the primary fill
	// belongs to the offer alone.
	#toggle(): void {
		for (const button of this.#element.querySelectorAll<HTMLElement>('[data-cards-toggle]')) {
			const level = button.querySelector('.level')
			const tally = button.closest('.card')?.querySelector('[data-cards-tally]')
			this.#listen(button, 'click', () => {
				const taken = level?.lastElementChild?.classList.contains('active') !== true
				this.#swap(level, taken ? 1 : 0)
				if (button.dataset.cardsToggle === 'primary') {
					button.classList.toggle('btn-primary', !taken)
					button.classList.toggle('btn-body', taken)
				}
				if (tally) tally.textContent = String(Number(tally.textContent) + (taken ? 1 : -1))
				this.#say(button, taken ? button.dataset.cardsOn : button.dataset.cardsOff)
			})
		}
	}

	// Moves a course one lesson at a time. The spent button keeps the focus and refuses the press.
	#step(): void {
		for (const button of this.#element.querySelectorAll<HTMLElement>('[data-cards-step]')) {
			const card = button.closest('.card')
			const bar = card?.querySelector('progress')
			const count = card?.querySelector('[data-cards-count]')
			if (!bar || !count) continue
			this.#listen(button, 'click', () => {
				if (bar.value === bar.max) return
				bar.value += 1
				count.textContent = `${bar.value} of ${bar.max}`
				const finished = bar.value === bar.max
				if (finished) {
					this.#swap(card?.querySelector('[data-cards-state]'), 1)
					button.setAttribute('aria-disabled', 'true')
				}
				this.#say(
					button,
					finished ? `All ${bar.max} lessons are done.` : `Lesson ${bar.value} is done.`,
				)
			})
		}
	}

	// Shows the same pane in every level swap of the specimen that the pressed choice names.
	#view(): void {
		for (const input of this.#element.querySelectorAll<HTMLInputElement>('[data-cards-view]')) {
			this.#listen(input, 'change', () => {
				const levels = findExample(input).querySelectorAll('.level')
				for (const level of levels ?? []) this.#swap(level, Number(input.dataset.cardsView))
				this.#say(input, input.dataset.cardsWords)
			})
		}
	}

	// Counts the checks of a task from the boxes themselves, so the count and its tag never disagree.
	#check(): void {
		for (const list of this.#element.querySelectorAll<HTMLElement>('[data-cards-checks]')) {
			const card = list.closest('.card')
			const count = card?.querySelector('[data-cards-count]')
			if (!count) continue
			this.#listen(list, 'change', () => {
				const total = list.querySelectorAll('input').length
				const done = list.querySelectorAll('input:checked').length
				count.textContent = `${done} of ${total}`
				this.#swap(card?.querySelector('[data-cards-state]'), done === total ? 1 : 0)
				this.#say(
					list,
					done === total ? `All ${total} checks are done.` : `${done} of ${total} checks are done.`,
				)
			})
		}
	}

	#fit(): void {
		for (const input of this.#element.querySelectorAll<HTMLInputElement>('[data-cards-fit]')) {
			this.#listen(input, 'change', () => {
				const shown = Number(input.dataset.cardsFit)
				const row = findExample(input).querySelector('.row-cols-fit')
				for (const [index, cell] of [...(row?.children ?? [])].entries())
					cell.classList.toggle('d-none', index >= shown)
				this.#say(input, `${shown} lanes shown.`)
			})
		}
	}

	#align(): void {
		for (const input of this.#element.querySelectorAll<HTMLInputElement>('[data-cards-align]')) {
			this.#listen(input, 'change', () => {
				for (const card of findExample(input).querySelectorAll('.card')) {
					card.classList.toggle('card-subgrid', input.checked)
					card.classList.toggle('h-100', !input.checked)
				}
				this.#say(
					input,
					input.checked ? 'The cards share their rows.' : 'Each card sizes its own parts.',
				)
			})
		}
	}

	// Writes the outcome of a closing action into the state line of the footer.
	#close(): void {
		for (const button of this.#element.querySelectorAll<HTMLElement>('[data-cards-say]')) {
			const line = button.closest('.card')?.querySelector<HTMLElement>('[data-vn-tone]')
			if (!line) continue
			const tone = (['success', 'warning'] as const).find(
				(name) => name === button.dataset.cardsTone,
			)
			this.#listen(button, 'click', () =>
				writeState(line, button.dataset.cardsSay ?? '', tone ?? 'secondary'),
			)
		}
	}

	// Adds the chosen size and color of a product, and keeps it for later, on the state line of its card.
	#shop(): void {
		for (const add of this.#element.querySelectorAll<HTMLElement>('[data-cards-add]')) {
			const card = add.closest('.card')
			const wish = card?.querySelector<HTMLElement>('[data-cards-wish]')
			const line = card?.querySelector<HTMLElement>('[data-vn-tone]')
			if (!card || !wish || !line) continue
			this.#listen(add, 'click', () => {
				const count = Number(add.dataset.cardsAdd) + 1
				const choices = [...card.querySelectorAll<HTMLInputElement>('input:checked')]
				add.dataset.cardsAdd = String(count)
				writeState(
					line,
					`Added ${choices.map(({ value }) => value).join(', ')}. ${count} in the cart.`,
					'success',
				)
			})
			const level = wish.querySelector('.level')
			this.#listen(wish, 'click', () => {
				const kept = level?.lastElementChild?.classList.contains('active') !== true
				this.#swap(level, kept ? 1 : 0)
				writeState(
					line,
					kept ? 'Saved to your wish list.' : 'Taken off your wish list.',
					kept ? 'success' : 'secondary',
				)
			})
		}
	}
}

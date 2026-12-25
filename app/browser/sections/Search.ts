import type {
	ComponentInterface,
	VeneerAutocompleteInterface,
	VeneerPaletteInterface,
} from '@src/browser'
import type { FieldTone } from '../types.js'
import { computeMatch, createVeneerAutocomplete, createVeneerPalette } from '@src/browser'
import { describeFound } from '../helpers.js'

/** Runs the search specimens from their own controls; nothing starts on load. */
export class Search implements ComponentInterface {
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()
	readonly #fields = new Set<VeneerAutocompleteInterface>()
	readonly #palettes = new Set<VeneerPaletteInterface>()
	// The text of the field when a result is chosen, because the choice empties the field.
	#query = ''

	/** Binds every search specimen inside the host.
	 * @param element - The element that holds the search specimens.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
		this.#bar()
		this.#browse()
		this.#results()
		this.#icon()
		this.#tally()
		this.#facts()
		this.#phone()
	}

	/** Returns the element that holds the search specimens. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Reports whether the specimens have released their listeners, suggestion fields, and palettes. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Releases every listener, every suggestion field, and every palette. */
	destroy(): void {
		if (this.destroyed) return
		this.#lifetime.abort()
		for (const field of this.#fields) field.destroy()
		this.#fields.clear()
		for (const palette of this.#palettes) palette.destroy()
		this.#palettes.clear()
	}

	#listen(target: Element, name: string, execute: (event: Event) => void): void {
		target.addEventListener(name, execute, { signal: this.#lifetime.signal })
	}

	#hosts(name: string): readonly HTMLElement[] {
		return [...this.#element.querySelectorAll<HTMLElement>(`[data-search-${name}]`)]
	}

	// Writes the state line of a specimen: its tint, its dot, and its words. Equal words stay
	// unwritten, so the live region speaks each state one time.
	#say(host: Element, text: string, tone: FieldTone = 'secondary'): void {
		const state = host.querySelector<HTMLElement>('[data-search-state]')
		const [dot, words] = state?.children ?? []
		if (!state || !dot || !words) return
		const held = state.dataset.searchState
		state.classList.remove(`bg-${held}-subtle`, `text-${held}-emphasis`)
		dot.classList.remove(`status-dot-${held}`)
		state.classList.toggle(`bg-${tone}-subtle`, tone !== 'secondary')
		state.classList.add(`text-${tone}-emphasis`)
		dot.classList.add(`status-dot-${tone}`)
		state.dataset.searchState = tone
		if (words.textContent !== text) words.textContent = text
	}

	// Shows one pane of a level swap, whose cell keeps the size of its largest pane.
	#swap(level: Element | null | undefined, index: number): void {
		for (const [position, pane] of [...(level?.children ?? [])].entries())
			pane.classList.toggle('active', position === index)
	}

	// Shows the page of a record, or the shared page under a title and a sentence of its own.
	#show(card: Element, title: string, text = ''): void {
		const pages = [...card.querySelectorAll<HTMLElement>('[data-search-page]')]
		const own = pages.findIndex((page) => page.dataset.searchPage === title)
		const shared = pages.findIndex((page) => page.dataset.searchPage === '')
		this.#swap(pages[0]?.parentElement, own === -1 ? shared : own)
		if (own !== -1) return
		const [heading, sentence] = pages[shared]?.children ?? []
		if (heading) heading.textContent = title
		if (sentence) sentence.textContent = text
	}

	// Puts the open record in the field as its one chip; an empty name takes the chip out.
	#hold(card: Element, name: string): void {
		const chip = card.querySelector('.chip')
		const [label, close] = chip?.children ?? []
		chip?.classList.toggle('d-none', name === '')
		if (label) label.textContent = name
		close?.setAttribute('aria-label', `Close ${name}`)
	}

	// Returns the name of the open record, or an empty text when none is open.
	#held(card: Element): string {
		return card.querySelector('.chip')?.firstElementChild?.textContent ?? ''
	}

	#open(card: Element, name: string): void {
		this.#hold(card, name)
		this.#show(card, name)
		this.#say(card, `Open: ${name}`)
	}

	#close(card: Element): void {
		this.#hold(card, '')
		this.#show(card, 'No open record', 'Open a record from the field or from Browse.')
		this.#say(card, 'Open: none')
	}

	#ask(card: Element, query: string): void {
		if (query === '') {
			this.#say(card, 'Enter a question.', 'danger')
			return
		}
		const held = this.#held(card)
		this.#show(
			card,
			query,
			held === ''
				? 'Your answering service writes its answer here.'
				: `Your answering service writes its answer about ${held} here.`,
		)
		this.#say(card, `Asked: ${query}`)
	}

	#bar(): void {
		for (const card of this.#hosts('bar')) {
			const form = card.querySelector('form')
			const host = form?.querySelector<HTMLElement>('[data-vn-autocomplete]')
			const box = host?.querySelector('.tags')
			const input = box?.querySelector('input')
			const close = box?.querySelector('.chip-remove')
			if (!form || !host || !box || !input || !close) continue
			this.#fields.add(
				createVeneerAutocomplete(host, {
					on: {
						select: () => {
							this.#query = input.value.trim()
						},
						change: (event) => this.#choose(card, event.detail.option),
					},
				}),
			)
			this.#listen(input, 'input', () => {
				for (const echo of card.querySelectorAll('[data-search-echo]'))
					echo.textContent = input.value.trim()
			})
			this.#listen(input, 'keydown', (event) => {
				if (
					event instanceof KeyboardEvent &&
					event.key === 'Backspace' &&
					input.value === '' &&
					this.#held(card) !== ''
				)
					this.#close(card)
			})
			// The box is one field to the person, so a press on any part of it lands in the input.
			this.#listen(box, 'mousedown', (event) => {
				if (event.target === input) return
				event.preventDefault()
				input.focus()
			})
			this.#listen(close, 'click', () => this.#close(card))
			this.#listen(form, 'submit', (event) => {
				event.preventDefault()
				this.#ask(card, input.value.trim())
				input.value = ''
				input.dispatchEvent(new InputEvent('input', { bubbles: true }))
				input.focus()
			})
		}
	}

	#choose(card: Element, option: HTMLElement): void {
		const { searchOpen, searchMore } = option.dataset
		if (searchOpen !== undefined) this.#open(card, searchOpen)
		else if (searchMore === undefined) this.#ask(card, this.#query)
		else this.#carry(searchMore)
	}

	// Takes the text to the page of results, as an application follows a link to that page.
	#carry(id: string): void {
		const card = this.#hosts('results').find((host) => host.id === id)
		const input = card?.querySelector('input')
		if (!card || !input) return
		input.value = this.#query
		this.#find(card)
		card.querySelector<HTMLElement>('[data-search-heading]')?.focus()
	}

	#browse(): void {
		for (const card of this.#hosts('bar')) {
			const toggle = card.querySelector<HTMLElement>('.dropdown-toggle')
			for (const item of card.querySelectorAll<HTMLElement>('.dropdown .dropdown-item'))
				this.#listen(item, 'click', (event) => {
					event.preventDefault()
					const { searchOpen, searchGo = '', searchText } = item.dataset
					if (searchOpen === undefined) {
						this.#hold(card, '')
						this.#show(card, searchGo, searchText)
						this.#say(card, `Open: ${searchGo}`)
					} else this.#open(card, searchOpen)
					toggle?.focus()
				})
		}
	}

	#results(): void {
		for (const card of this.#hosts('results')) {
			const form = card.querySelector('form')
			const input = form?.querySelector('input')
			const clear = card.querySelector('[data-search-clear]')
			if (!form || !input || !clear) continue
			this.#listen(form, 'submit', (event) => {
				event.preventDefault()
				this.#find(card)
				input.focus()
			})
			this.#listen(clear, 'click', () => {
				input.value = ''
				this.#find(card)
				input.focus()
			})
			for (const row of card.querySelectorAll<HTMLElement>('[data-search-open]'))
				this.#listen(row, 'click', () => {
					this.#mark(card, row)
					this.#say(card, `Open: ${row.dataset.searchOpen}`)
				})
		}
	}

	// Marks the open row of a list; no row clears the mark.
	#mark(card: Element, row?: Element): void {
		for (const other of card.querySelectorAll('[data-search-open]')) {
			other.classList.toggle('active', other === row)
			if (other === row) other.setAttribute('aria-current', 'true')
			else other.removeAttribute('aria-current')
		}
	}

	// Shows the rows that match the text of the field, with a count for each group; blank text
	// matches every row.
	#find(card: Element): void {
		const query = card.querySelector('input')?.value.trim() ?? ''
		const heading = card.querySelector('[data-search-heading]')
		const level = card.querySelector('.level')
		this.#mark(card)
		for (const row of card.querySelectorAll('li'))
			row.classList.toggle('d-none', computeMatch(row.textContent, query) === undefined)
		for (const group of card.querySelectorAll('[data-search-group]')) {
			const count = group.querySelectorAll('li:not(.d-none)').length
			const figure = group.querySelector('[data-search-count]')
			if (figure) figure.textContent = String(count)
			group.classList.toggle('d-none', count === 0)
		}
		const total = card.querySelectorAll('li:not(.d-none)').length
		if (heading) heading.textContent = query === '' ? 'All results' : `Results for “${query}”`
		this.#swap(level, total === 0 ? 1 : 0)
		level?.parentElement?.scrollTo({ top: 0 })
		if (total === 0) this.#say(card, 'No results', 'warning')
		else this.#say(card, total === 1 ? '1 result' : `${total} results`)
	}

	#icon(): void {
		for (const card of this.#hosts('icon')) {
			const level = card.querySelector('.level')
			const form = level?.querySelector('form')
			const input = form?.querySelector('input')
			const close = form?.querySelector('button')
			const open = level?.querySelector('button')
			if (!level || !form || !input || !close || !open) continue
			this.#listen(open, 'click', () => {
				this.#swap(level, 1)
				input.focus()
			})
			this.#listen(close, 'click', () => {
				this.#swap(level, 0)
				open.focus()
			})
			this.#listen(form, 'keydown', (event) => {
				if (!(event instanceof KeyboardEvent) || event.key !== 'Escape') return
				event.preventDefault()
				this.#swap(level, 0)
				open.focus()
			})
		}
	}

	// Returns the sample records of a specimen, where an application asks its service.
	#records(card: Element): readonly HTMLElement[] {
		const store = card.querySelector<HTMLTemplateElement>('template[data-search-records]')
		return [...(store?.content.querySelectorAll<HTMLElement>('span') ?? [])]
	}

	#tally(): void {
		for (const card of this.#hosts('tally')) {
			const form = card.querySelector('form')
			const input = form?.querySelector('input')
			const select = form?.querySelector('select')
			if (!form || !input) continue
			this.#listen(form, 'submit', (event) => {
				event.preventDefault()
				if (input.value.trim() === '') this.#say(card, 'Enter a code or a name.', 'danger')
				else this.#count(card, input.value.trim(), select?.value ?? '')
				input.focus()
			})
			if (select)
				this.#listen(select, 'change', () => this.#count(card, input.value.trim(), select.value))
		}
	}

	#count(card: Element, query: string, department: string): void {
		const records = this.#records(card).filter(
			(record) => department === '' || record.dataset.searchDepartment === department,
		)
		const count = records.filter(
			(record) => computeMatch(record.textContent, query) !== undefined,
		).length
		if (query === '') {
			this.#say(card, `${count} records in ${department === '' ? 'all departments' : department}.`)
			return
		}
		const place = department === '' ? '' : ` in ${department}`
		if (count === 0) this.#say(card, `No record${place} matches ${query}.`, 'warning')
		else if (count === 1) this.#say(card, `1 record${place} matches ${query}.`, 'success')
		else this.#say(card, `${count} records${place} match ${query}.`, 'success')
	}

	#facts(): void {
		for (const card of this.#hosts('facts')) {
			const form = card.querySelector('form')
			const [from, to] = form?.querySelectorAll('select') ?? []
			const [date, pallets] = form?.querySelectorAll('input') ?? []
			if (!form || !from || !to || !date || !pallets) continue
			this.#listen(form, 'submit', (event) => {
				event.preventDefault()
				const need = /^\d+$/u.test(pallets.value.trim()) ? Number(pallets.value) : 0
				const refusals = [
					{ field: to, refused: from.value === to.value, text: 'Choose two different ports.' },
					{ field: date, refused: !date.validity.valid, text: 'Choose a pickup date.' },
					{ field: pallets, refused: need < 1 || need > 33, text: 'Enter 1 to 33 pallets.' },
				]
				const first = refusals.find((entry) => entry.refused)
				for (const { field } of refusals) {
					field.classList.toggle('border-danger', field === first?.field)
					field.setAttribute('aria-invalid', String(field === first?.field))
				}
				if (first) {
					this.#say(card, first.text, 'danger')
					first.field.focus()
					return
				}
				const count = this.#records(card).filter(
					({ dataset }) =>
						dataset.searchFrom === from.value &&
						dataset.searchTo === to.value &&
						dataset.searchDate === date.value &&
						Number(dataset.searchRoom) >= need,
				).length
				const load = need === 1 ? '1 pallet' : `${need} pallets`
				if (count === 0) this.#say(card, `No truck has room for ${load}.`, 'warning')
				else if (count === 1) this.#say(card, `1 truck has room for ${load}.`, 'success')
				else this.#say(card, `${count} trucks have room for ${load}.`, 'success')
			})
		}
	}

	#phone(): void {
		for (const card of this.#hosts('phone')) {
			const host = card.querySelector<HTMLElement>('[data-vn-palette]')
			if (!host) continue
			const words = host.querySelector('[data-vn-empty]')?.textContent ?? ''
			for (const option of host.querySelectorAll<HTMLElement>('[role="option"]'))
				this.#listen(option, 'click', () => this.#say(card, `Open: ${option.dataset.searchOpen}`))
			this.#palettes.add(
				createVeneerPalette(host, {
					describe: (count, query, barred, more) =>
						describeFound(words, count, query, barred, more),
				}),
			)
		}
	}
}

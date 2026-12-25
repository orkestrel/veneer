import type { ComponentInterface } from '@src/browser'
import type { StatusTone } from '../types.js'

/** Runs the checkbox menu, chip field, and filter specimens from their own controls; nothing starts on load. */
export class Options implements ComponentInterface {
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()
	// Holds what Undo restores in each figure, until the next change there.
	readonly #restores = new Map<Element, () => void>()

	/** Binds every pattern inside the host.
	 * @param element - The element that holds the option specimens.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
		this.#menus()
		this.#tokens()
		this.#filters()
		for (const undo of element.querySelectorAll<HTMLElement>('[data-options-undo]'))
			this.#listen(undo, 'click', () => {
				const figure = undo.closest('figure')
				if (figure) this.#restores.get(figure)?.()
			})
	}

	/** Returns the element that holds the option specimens. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Reports whether the patterns have released their listeners. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Releases every listener. */
	destroy(): void {
		if (this.destroyed) return
		this.#lifetime.abort()
		this.#restores.clear()
	}

	#listen(target: HTMLElement, name: string, execute: (event: Event) => void): void {
		target.addEventListener(name, execute, { signal: this.#lifetime.signal })
	}

	// Writes the state line of a pattern: its tint, its glyph, and its words, with Undo beside them
	// while a removal can be restored. The neutral tone keeps its glyph and takes no fill.
	#report(within: Element, text: string, tone: StatusTone, restore?: () => void): void {
		const figure = within.closest('figure')
		const line = figure?.querySelector<HTMLElement>('[data-options-state]')
		const [glyph, words] = line?.children ?? []
		if (!figure || !line || !glyph || !words) return
		const held = line.dataset.optionsState
		line.classList.remove(`bg-${held}-subtle`, `text-${held}-emphasis`)
		line.classList.toggle(`bg-${tone}-subtle`, tone !== 'secondary')
		line.classList.add(`text-${tone}-emphasis`)
		glyph.classList.replace(`status-dot-${held}`, `status-dot-${tone}`)
		line.dataset.optionsState = tone
		words.textContent = text
		if (restore) this.#restores.set(figure, restore)
		else this.#restores.delete(figure)
		figure.querySelector('[data-options-undo]')?.classList.toggle('invisible', !restore)
	}

	#menus(): void {
		for (const menu of this.#element.querySelectorAll<HTMLElement>('[data-options-menu]')) {
			const boxes = menu.querySelectorAll('input')
			const clear = menu.querySelector<HTMLElement>('[data-options-clear]')
			this.#listen(menu, 'change', () => this.#pick(menu))
			if (!clear) continue
			this.#listen(clear, 'click', () => {
				if (clear.getAttribute('aria-disabled') === 'true') return
				for (const box of boxes) box.checked = false
				this.#pick(menu)
			})
		}
	}

	// Names and counts the picks on the closed menu, and speaks the count.
	#pick(menu: HTMLElement): void {
		const boxes = [...menu.querySelectorAll('input')]
		const picked = boxes.filter((box) => box.checked)
		const value = menu.querySelector<HTMLElement>('[data-options-value]')
		const count = menu.querySelector('[data-options-count]')
		const line = menu.querySelector('[role="status"]')
		if (!value || !count || !line) return
		value.textContent =
			picked.map((box) => box.value).join(', ') || (value.dataset.optionsValue ?? '')
		count.textContent = String(picked.length)
		count.classList.toggle('invisible', picked.length === 0)
		menu
			.querySelector('[data-options-clear]')
			?.setAttribute('aria-disabled', String(picked.length === 0))
		line.textContent = `${picked.length} of ${boxes.length} statuses picked.`
	}

	// Draws a chip from a template of the section.
	#chip(kind: 'chip' | 'fault', name: string): HTMLElement | undefined {
		const template = this.#element.querySelector<HTMLTemplateElement>(
			`template[data-options-${kind}]`,
		)
		const chip = template?.content.querySelector<HTMLElement>('.chip')?.cloneNode(true)
		if (!(chip instanceof HTMLElement)) return undefined
		const text = chip.querySelector('[data-options-name]')
		if (text) text.textContent = name
		if (kind === 'fault') text?.setAttribute('aria-label', `Correct ${name}`)
		chip.querySelector('.chip-remove')?.setAttribute('aria-label', `Remove ${name}`)
		return chip
	}

	#name(chip: Element): string {
		return chip.querySelector('[data-options-name]')?.textContent.trim() ?? ''
	}

	#tokens(): void {
		for (const group of this.#element.querySelectorAll<HTMLElement>('[data-options-tokens]')) {
			const box = group.querySelector<HTMLElement>('.tags')
			const input = box?.querySelector('input')
			if (!box || !input) continue
			for (const button of group.querySelectorAll<HTMLElement>('[data-options-add]'))
				this.#listen(button, 'click', () => {
					if (button.getAttribute('aria-disabled') !== 'true')
						this.#add(group, input, button.dataset.optionsAdd ?? '')
				})
			// The box wears its ring while it holds focus, so a press on its own surface goes to the input.
			this.#listen(box, 'mousedown', (event) => {
				if (event.target === input) return
				if (event.target instanceof Element && event.target.closest('button')) return
				event.preventDefault()
				input.focus()
			})
			this.#listen(box, 'click', (event) => {
				const button = event.target instanceof Element ? event.target.closest('button') : null
				const chip = button?.closest('.chip')
				if (!button || !chip) return
				if (button.matches('.chip-remove')) {
					const focus = this.#neighbor(chip) ?? input
					this.#take(group, input, chip)
					focus.focus()
				} else this.#correct(group, input, chip)
			})
			this.#listen(input, 'keydown', (event) => {
				if (!(event instanceof KeyboardEvent) || event.isComposing) return
				const text = input.value.trim()
				const last = [...box.querySelectorAll('.chip')].at(-1)
				if (event.key === 'Enter') {
					event.preventDefault()
					input.value = ''
					if (text !== '') this.#add(group, input, text)
				} else if (event.key === 'Backspace' && input.value === '' && last)
					this.#take(group, input, last)
			})
		}
	}

	// Adds a listed name with the glyph and the tint of its suggestion, and any other text as a fault.
	#add(group: HTMLElement, input: HTMLInputElement, text: string): void {
		const source = [...group.querySelectorAll<HTMLElement>('[data-options-add]')].find(
			(button) => button.dataset.optionsAdd?.toLowerCase() === text.toLowerCase(),
		)
		const name = source?.dataset.optionsAdd ?? text
		if ([...group.querySelectorAll('.chip')].some((chip) => this.#name(chip) === name)) {
			this.#report(group, `${name} is already added.`, 'warning')
			return
		}
		const chip = this.#chip(source ? 'chip' : 'fault', name)
		if (!chip) return
		if (source?.firstElementChild) chip.prepend(source.firstElementChild.cloneNode(true))
		const tone = source?.dataset.optionsTone
		if (tone !== undefined)
			chip.classList.add(`bg-${tone}-subtle`, `text-${tone}-emphasis`, `border-${tone}-subtle`)
		input.before(chip)
		this.#spend(group)
		if (source) this.#report(group, `${name} added.`, 'success')
		else this.#report(group, `${name} is not on the list.`, 'danger')
	}

	// Removes a chip and offers it back where it stood.
	#take(group: HTMLElement, input: HTMLInputElement, chip: Element): void {
		const name = this.#name(chip)
		const next = chip.nextElementSibling ?? input
		chip.remove()
		this.#spend(group)
		this.#report(group, `${name} removed.`, 'secondary', () => {
			next.before(chip)
			this.#spend(group)
			input.focus()
			this.#report(group, `${name} is back.`, 'secondary')
		})
	}

	// Puts the text of a fault back in the field; text already typed there becomes a chip first.
	#correct(group: HTMLElement, input: HTMLInputElement, chip: Element): void {
		const name = this.#name(chip)
		const typed = input.value.trim()
		if (typed !== '') this.#add(group, input, typed)
		chip.remove()
		input.value = name
		input.focus()
		this.#report(group, `Correct ${name}, then press Enter.`, 'warning')
	}

	// Rests each suggestion whose chip stands in the field; the button keeps its place and its focus.
	#spend(group: HTMLElement): void {
		const names = new Set([...group.querySelectorAll('.chip')].map((chip) => this.#name(chip)))
		for (const button of group.querySelectorAll<HTMLElement>('[data-options-add]'))
			button.setAttribute('aria-disabled', String(names.has(button.dataset.optionsAdd ?? '')))
	}

	// Finds the remove button that takes the focus of a chip that leaves: the next, or the previous.
	#neighbor(chip: Element): HTMLElement | undefined {
		return (
			[chip.nextElementSibling, chip.previousElementSibling]
				.map((side) => side?.querySelector<HTMLElement>('.chip-remove'))
				.find((button) => button !== null && button !== undefined) ?? undefined
		)
	}

	#filters(): void {
		for (const group of this.#element.querySelectorAll<HTMLElement>('[data-options-filters]')) {
			const inputs = [...group.querySelectorAll<HTMLInputElement>('[data-options-filter]')]
			const row = group.querySelector<HTMLElement>('[data-options-applied]')
			const clear = group.querySelector<HTMLElement>('[data-options-clear]')
			if (!row || !clear) continue
			for (const input of inputs)
				this.#listen(input, 'change', () => this.#report(group, this.#apply(group), 'secondary'))
			this.#listen(row, 'click', (event) => {
				const button = event.target instanceof Element ? event.target.closest('.chip-remove') : null
				const chip = button?.closest('.chip')
				if (!chip) return
				const place = [...row.querySelectorAll('.chip')].indexOf(chip)
				const input = inputs.find((each) => each.value === this.#name(chip))
				if (!input) return
				this.#drop(group, clear, 'Removed', [input])
				const buttons = [...row.querySelectorAll<HTMLElement>('.chip-remove')]
				const next = buttons[place] ?? buttons.at(-1) ?? input
				next.focus()
			})
			this.#listen(clear, 'click', () => {
				if (clear.getAttribute('aria-disabled') !== 'true')
					this.#drop(
						group,
						clear,
						'Cleared',
						inputs.filter((input) => input.checked),
					)
			})
		}
	}

	// Turns filters off and offers them back.
	#drop(
		group: HTMLElement,
		clear: HTMLElement,
		word: string,
		inputs: readonly HTMLInputElement[],
	): void {
		for (const input of inputs) input.checked = false
		this.#report(group, `${word}. ${this.#apply(group)}`, 'secondary', () => {
			for (const input of inputs) input.checked = true
			const count = this.#apply(group)
			clear.focus()
			this.#report(group, `Restored. ${count}`, 'secondary')
		})
	}

	// Draws the applied row and the glyph of each toggle, and counts the parcels: any filter of a set
	// admits a parcel, and every set with a filter on has to admit it.
	#apply(group: HTMLElement): string {
		const inputs = [...group.querySelectorAll<HTMLInputElement>('[data-options-filter]')]
		const on = inputs.filter((input) => input.checked)
		const row = group.querySelector('[data-options-applied]')
		const none = group.querySelector('[data-options-none]')
		for (const chip of row?.querySelectorAll('.chip') ?? []) chip.remove()
		row?.append(...on.flatMap((input) => this.#chip('chip', input.value) ?? []))
		none?.classList.toggle('d-none', on.length > 0)
		const total = group.querySelector('[data-options-count]')
		if (total) total.textContent = String(on.length)
		group
			.querySelector('[data-options-clear]')
			?.setAttribute('aria-disabled', String(on.length === 0))
		for (const input of inputs)
			input.labels?.[0]
				?.querySelector('use')
				?.setAttribute('href', `#tags-input-glyph-${input.checked ? 'check-lg' : 'plus-lg'}`)
		const parcels = (group.dataset.optionsFilters ?? '').split(' ')
		const sets = [...new Set(on.map((input) => input.name))].map(
			(name) =>
				new Set(
					on
						.filter((input) => input.name === name)
						.flatMap((input) => (input.dataset.optionsFilter ?? '').split(' ')),
				),
		)
		const count = parcels.filter((parcel) => sets.every((set) => set.has(parcel))).length
		return `${count} of ${parcels.length} parcels match.`
	}
}

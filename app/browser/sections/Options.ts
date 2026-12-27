import type { VeneerComponentInterface } from '@src/browser'
import type { StatusTone } from '../types.js'
import { ATTRIBUTE_NAMES } from '@src/core'
import {
	computeFolding,
	createBootstrapDropdown,
	createBootstrapModal,
	createVeneerAutocomplete,
	createVeneerCombobox,
	createVeneerConfirm,
	createVeneerTagger,
	describeTaggerNotice,
} from '@src/browser'
import { describeMatches, fillReset, findExample, writeState } from '../helpers.js'

/** Runs the suggestion field, checkbox menu, chip field, and filter specimens from their own controls; nothing starts on load. */
export class Options implements VeneerComponentInterface {
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()
	// Holds what Undo restores in each figure, until the next change there.
	readonly #restores = new Map<Element, () => void>()
	// Holds the steps that return each specimen to its authored state.
	readonly #resets: Array<() => void> = []

	/** Binds every pattern inside the host.
	 * @param element - The element that holds the option specimens.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
		this.#autocompletes()
		this.#comboboxes()
		this.#forms()
		this.#menus()
		this.#tokens()
		this.#filters()
		this.#lines()
		for (const undo of element.querySelectorAll<HTMLElement>('[data-options-undo]'))
			this.#listen(undo, 'click', () => {
				const figure = findExample(undo)
				this.#restores.get(figure)?.()
			})
		this.#reviewers()
		this.#recipients()
		this.#source()
	}

	/** Returns the element that holds the option specimens. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Reports whether the patterns have released their listeners. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Releases every listener and every suggestion field, and returns each specimen to its authored state. */
	destroy(): void {
		if (this.destroyed) return
		this.#lifetime.abort()
		for (const reset of this.#resets) reset()
		this.#restores.clear()
	}

	#listen(target: HTMLElement, name: string, execute: (event: Event) => void): void {
		target.addEventListener(name, execute, { signal: this.#lifetime.signal })
	}

	// Writes the state line of a pattern, with Undo beside it while a removal can be restored.
	#report(within: Element, text: string, tone: StatusTone, restore?: () => void): void {
		const figure = findExample(within)
		const line = figure.querySelector<HTMLElement>('[data-options-state]')
		if (!line) return
		writeState(line, text, tone)
		if (restore) this.#restores.set(figure, restore)
		else this.#restores.delete(figure)
		figure.querySelector('[data-options-undo]')?.classList.toggle('invisible', !restore)
	}

	// Remembers the words and the tone of each state line as the page wrote them.
	#lines(): void {
		for (const line of this.#element.querySelectorAll<HTMLElement>('[data-options-state]')) {
			const text = line.children[1]?.textContent ?? ''
			const held = line.dataset.tone
			const tone = (['success', 'warning', 'danger'] as const).find((name) => name === held)
			this.#resets.push(() => this.#report(line, text, tone ?? 'secondary'))
		}
	}

	// Words the count of each text field that names its noun, and keeps the recent picks of a field
	// that has a group for them.
	#autocompletes(): void {
		for (const host of this.#element.querySelectorAll<HTMLElement>(
			'[data-vn-autocomplete][data-options-nouns]',
		)) {
			const nouns = host.dataset.optionsNouns ?? ''
			const recent = host.querySelector('[data-options-recent]')
			const rest = host.querySelector('[data-options-rest]')
			const options = [...(rest?.querySelectorAll('[role="option"]') ?? [])]
			const authored = [recent, rest].map((group) => [...(group?.childNodes ?? [])])
			const field = createVeneerAutocomplete(host, {
				describe: (count, query, barred) => describeMatches(nouns, count, query, barred),
				on: {
					change: (event) => {
						if (!recent || !rest) return
						const picks = [
							event.detail.option,
							...[...recent.querySelectorAll('[role="option"]')].filter(
								(option) => option !== event.detail.option,
							),
						].slice(0, 3)
						recent.append(...picks)
						rest.append(...options.filter((option) => !picks.some((pick) => pick === option)))
					},
				},
			})
			this.#resets.push(() => {
				field.destroy()
				field.input.value = field.input.defaultValue
				for (const [place, group] of [recent, rest].entries())
					group?.replaceChildren(...(authored[place] ?? []))
			})
		}
	}

	// Words the count and the refusal of each searchable select that names its noun.
	#comboboxes(): void {
		for (const host of this.#element.querySelectorAll<HTMLElement>(
			'[data-vn-combobox][data-options-nouns]',
		)) {
			const nouns = host.dataset.optionsNouns ?? ''
			const field = createVeneerCombobox(host, {
				describe: (count, query, barred) => describeMatches(nouns, count, query, barred),
				message: host.querySelector('.invalid-feedback')?.textContent.trim() ?? '',
				on: {
					select: (event) => {
						if (event.detail.value !== 'create' || !host.hasAttribute('data-options-create')) return
						event.preventDefault()
						// The field refuses to close until the pick it is settling has ended.
						queueMicrotask(() => this.#create(host))
					},
				},
			})
			const { control, input } = field
			const authored = [...control.childNodes]
			this.#resets.push(() => {
				field.destroy()
				control.replaceChildren(...authored)
				control.selectedIndex = 0
				input.value = input.defaultValue
			})
		}
	}

	// Adds the typed name to the list as the chosen option, and offers to take it out again.
	#create(host: HTMLElement): void {
		if (this.destroyed) return
		const field = createVeneerCombobox(host)
		const { control, input } = field
		const name = input.value.trim()
		const folded = computeFolding(name).text
		const listed = [...control.options].find(
			(option) => option.value !== '' && computeFolding(option.label).text === folded,
		)
		field.hide()
		if (name === '' || listed) {
			this.#report(
				host,
				listed ? `${listed.label} is on the list.` : 'Type a name first.',
				'warning',
			)
			return
		}
		const before = control.value
		const option = new Option(name, name)
		control.querySelector('[data-vn-pinned]')?.before(option)
		this.#choose(control, name)
		this.#report(host, `${name} added.`, 'success', () => {
			const { value } = control
			option.remove()
			this.#choose(control, value === name ? before : value)
			input.focus()
			this.#report(host, `${name} taken out.`, 'secondary')
		})
	}

	// Chooses an option as a script does: the event carries the choice to the field over the select.
	#choose(control: HTMLSelectElement, value: string): void {
		control.value = value
		control.dispatchEvent(new Event('change', { bubbles: true }))
	}

	// Answers the submit of a form that holds one required field; a form inside a modal then closes it.
	#forms(): void {
		for (const form of this.#element.querySelectorAll<HTMLFormElement>('[data-options-form]')) {
			const select = form.querySelector('select')
			const modal = form.closest<HTMLElement>('.modal')
			this.#listen(form, 'submit', (event) => {
				event.preventDefault()
				const valid = form.checkValidity()
				form.classList.toggle('was-validated', !valid)
				if (!valid) {
					form.querySelector<HTMLElement>('[data-vn-combobox] > input')?.focus()
					return
				}
				const label = select?.selectedOptions[0]?.label ?? ''
				this.#report(form, `${form.dataset.optionsForm ?? ''} ${label}.`, 'success')
				if (modal) createBootstrapModal(modal).hide()
			})
			this.#resets.push(() => form.classList.remove('was-validated'))
		}
	}

	#menus(): void {
		for (const menu of this.#element.querySelectorAll<HTMLElement>('[data-options-menu]')) {
			const boxes = menu.querySelectorAll('input')
			const clear = menu.querySelector<HTMLElement>('[data-options-clear]')
			this.#listen(menu, 'change', () => this.#pick(menu))
			this.#resets.push(() => {
				for (const box of boxes) box.checked = box.defaultChecked
				this.#pick(menu)
				menu.querySelector('[role="status"]')?.replaceChildren()
			})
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
	// Fills the chip that the example of the group holds in a template.
	#chip(group: HTMLElement, kind: 'chip' | 'fault', name: string): HTMLElement | undefined {
		const template = findExample(group).querySelector<HTMLTemplateElement>(
			`template[data-options-${kind}]`,
		)
		const chip = template?.content.querySelector<HTMLElement>('.chip')?.cloneNode(true)
		if (!(chip instanceof HTMLElement)) return undefined
		const text = chip.querySelector('[data-options-name]')
		if (text) text.textContent = name
		if (kind === 'fault') text?.setAttribute('aria-label', `${name}, correct`)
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
			const authored = [...box.childNodes]
			this.#resets.push(() => {
				box.replaceChildren(...authored)
				input.value = input.defaultValue
				this.#spend(group)
			})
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
		const chip = this.#chip(group, source ? 'chip' : 'fault', name)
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
			this.#resets.push(() => {
				for (const input of inputs) input.checked = input.defaultChecked
				this.#apply(group)
			})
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
		row?.append(...on.flatMap((input) => this.#chip(group, 'chip', input.value) ?? []))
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

	#reviewers(): void {
		for (const host of this.#element.querySelectorAll<HTMLElement>(
			`[${ATTRIBUTE_NAMES.veneer.tagger.host}][${ATTRIBUTE_NAMES.veneer.tagger.limit}]`,
		)) {
			const tags = createVeneerTagger(host, {
				describe: (notice) =>
					notice.reason === 'limit'
						? `Only ${notice.limit} reviewers fit here.`
						: describeTaggerNotice(notice),
			})
			this.#lifetime.signal.addEventListener('abort', () => tags.destroy(), { once: true })
		}
	}

	#recipients(): void {
		for (const reset of this.#element.querySelectorAll<HTMLButtonElement>('[data-tags-reset]')) {
			const select = reset.form?.querySelector('select')
			const line = reset.form?.querySelector<HTMLElement>('[data-tone]')
			if (!select || !line) continue
			// The engine removes the options it created and restores the authored selection on reset, so
			// Reset loses work only while the options differ from the ones the markup authored.
			const authored = new Set(select.options)
			const rest = line.children[1]?.textContent ?? ''
			const confirm = createVeneerConfirm(reset, {
				kept: true,
				when: () =>
					[...select.options].some(
						(option) => !authored.has(option) || option.selected !== option.defaultSelected,
					),
				on: {
					arm: () => {
						fillReset(reset, true)
						writeState(
							line,
							'Press Reset again to return the recipients to Harbor desk.',
							'warning',
						)
					},
					disarm: () => {
						fillReset(reset, false)
						writeState(line, rest, 'secondary')
					},
				},
			})
			this.#lifetime.signal.addEventListener('abort', () => confirm.destroy(), { once: true })
		}
	}

	// The option of a script wins over each source in the markup.
	#source(): void {
		for (const toggle of this.#element.querySelectorAll<HTMLElement>('#options-script')) {
			const dropdown = createBootstrapDropdown(toggle, { autoClose: 'outside' })
			this.#lifetime.signal.addEventListener('abort', () => dropdown.dispose(), { once: true })
		}
	}
}

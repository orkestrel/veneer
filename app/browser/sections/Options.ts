import type { VeneerComponentInterface } from '@src/browser'
import type { StatusTone } from '../types.js'
import { ATTRIBUTE_NAMES } from '@src/core'
import {
	computeFold,
	computeMatch,
	createBootstrapDropdown,
	createBootstrapModal,
	createVeneerAutocomplete,
	createVeneerCombobox,
	createVeneerConfirm,
	createVeneerForm,
	createVeneerTagger,
	describeTaggerNotice,
	writeStatus,
} from '@src/browser'
import { TAGGER_CARRIERS } from '../constants.js'
import { buildElement, delayAnswer, describeMatches, findExample } from '../helpers.js'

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
		this.#chips()
		this.#filters()
		this.#lines()
		for (const undo of element.querySelectorAll<HTMLElement>('[data-options-undo]'))
			this.#listen(undo, 'click', () => this.#restores.get(findExample(undo))?.())
		this.#reviewers()
		this.#recipients()
		this.#carriers()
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
		for (const reset of this.#resets.toReversed()) reset()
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
		writeStatus(line, text, tone)
		if (restore) this.#restores.set(figure, restore)
		else this.#restores.delete(figure)
		figure.querySelector('[data-options-undo]')?.classList.toggle('invisible', !restore)
	}

	// Remembers the words and the tone of each state line as the page wrote them.
	#lines(): void {
		for (const line of this.#element.querySelectorAll<HTMLElement>('[data-options-state]')) {
			const text = line.children[1]?.textContent ?? ''
			const held = line.dataset.vnTone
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
		const folded = computeFold(name).text
		const listed = [...control.options].find(
			(option) => option.value !== '' && computeFold(option.label).text === folded,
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
			const adapter = createVeneerForm(form, {
				guarded: false,
				binding: { defer: true },
				on: {
					submit: ({ detail: { submission } }) => {
						const label = select?.selectedOptions[0]?.label ?? ''
						this.#report(form, `${form.dataset.optionsForm ?? ''} ${label}.`, 'success')
						adapter.document.accept(submission)
						if (modal) createBootstrapModal(modal).hide()
					},
				},
			})
			this.#resets.push(() => adapter.destroy())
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

	#chip(group: HTMLElement, name: string): HTMLElement | undefined {
		const chip = group.querySelector('template')?.content.firstElementChild?.cloneNode(true)
		if (!(chip instanceof HTMLElement)) return undefined
		const text = chip.querySelector('[data-options-name]')
		if (text) text.textContent = name
		chip.querySelector('.chip-remove')?.setAttribute('aria-label', `Remove ${name}`)
		return chip
	}

	#name(chip: Element): string {
		return chip.querySelector('[data-options-name]')?.textContent.trim() ?? ''
	}

	#chips(): void {
		for (const host of this.#element.querySelectorAll<HTMLElement>('[data-options-chips]')) {
			const document = host.ownerDocument
			const fault = findExample(host).querySelector<HTMLTemplateElement>(
				'template[data-options-fault]',
			)
			const tags = createVeneerTagger(host, {
				render: ({ value, label }) => {
					const mark = [...host.querySelectorAll<HTMLElement>('[data-vn-value]')]
						.find((option) => option.dataset.vnValue === value)
						?.querySelector('[data-vn-aside]')
					const content = document.createDocumentFragment()
					if (mark) {
						content.append(mark.cloneNode(true), buildElement(document, 'span', '', label))
						return content
					}
					if (fault) content.append(document.importNode(fault.content, true))
					const button = content.querySelector('button')
					if (!button) return content
					button.textContent = label
					button.ariaLabel = `${label}, correct`
					// Text in progress becomes a chip first, so a correction drops nothing.
					this.#listen(button, 'click', () => {
						if (!tags.remove(value)) return
						if (tags.input.value.trim() !== '') tags.add(tags.input.value.trim())
						tags.input.value = label
						tags.input.focus()
					})
					return content
				},
			})
			this.#resets.push(() => tags.destroy())
		}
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
		row?.append(...on.flatMap((input) => this.#chip(group, input.value) ?? []))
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
			if (!select) continue
			// The engine removes the options it created and restores the authored selection on reset, so
			// Reset loses work only while the options differ from the ones the markup authored.
			const authored = new Set(select.options)
			const confirm = createVeneerConfirm(reset, {
				when: () =>
					[...select.options].some(
						(option) => !authored.has(option) || option.selected !== option.defaultSelected,
					),
				describe: () => 'Press Reset again to return the recipients to Harbor desk.',
			})
			this.#lifetime.signal.addEventListener('abort', () => confirm.destroy(), { once: true })
		}
	}

	// Answers the remote carrier field from TAGGER_CARRIERS after a short wait; Retry asks again.
	#carriers(): void {
		for (const host of this.#element.querySelectorAll<HTMLElement>(
			`[${ATTRIBUTE_NAMES.veneer.tagger.host}][data-options-carriers]`,
		)) {
			const document = host.ownerDocument
			const tags = createVeneerTagger(host, {
				on: {
					query: ({ detail: { query, signal } }) => {
						delayAnswer(signal, () => {
							const matches = TAGGER_CARRIERS.filter(
								({ label }) => computeMatch(label, query) !== undefined,
							).map(({ value, label }) => {
								const option = document.createElement('div')
								option.setAttribute('role', 'option')
								option.className = 'dropdown-item'
								option.setAttribute(ATTRIBUTE_NAMES.veneer.listbox.value, value)
								option.textContent = label
								return option
							})
							tags.listbox.replaceChildren(...matches)
							host.setAttribute('aria-busy', 'false')
						})
					},
				},
			})
			const retry = host.querySelector<HTMLElement>('[data-options-retry]')
			if (retry) this.#listen(retry, 'click', () => tags.choices?.retry())
			this.#resets.push(() => {
				tags.destroy()
				tags.listbox.replaceChildren()
				tags.control.replaceChildren()
				tags.input.value = tags.input.defaultValue
			})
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

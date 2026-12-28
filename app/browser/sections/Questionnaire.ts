import type { FormInterface } from '@orkestrel/form'
import type {
	VeneerComponentInterface,
	VeneerConfirmInterface,
	VeneerFormInterface,
} from '@src/browser'
import type { AnswerState } from '../types.js'
import {
	BOOTSTRAP_COLLAPSE_EVENTS,
	VENEER_FORM_EVENTS,
	VeneerMarkupPolicy,
	VeneerRegistry,
	createBootstrapCollapsePlugin,
	createVeneerConfirm,
	createVeneerForm,
	writeStatus,
} from '@src/browser'

/** Runs the questionnaire specimens from their own controls; nothing starts on load. */
export class Questionnaire implements VeneerComponentInterface {
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()
	readonly #confirms = new Map<Element, VeneerConfirmInterface>()
	readonly #forms = new Map<Element, VeneerFormInterface>()
	// Numbers the ids of each driver added, so no id returns after a removal.
	#serial = 0

	/** Binds every pattern inside the host.
	 * @param element - The element that holds the questionnaire specimens.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
		this.#questions()
		this.#tiles()
		this.#drivers()
		this.#folds()
		this.#total()
		this.#offer()
		this.#answers()
	}

	/** Returns the element that holds the questionnaire specimens. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Reports whether the questionnaire has released its listeners. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Releases every listener, every form, and every confirmation. */
	destroy(): void {
		this.#lifetime.abort()
		for (const confirm of this.#confirms.values()) confirm.destroy()
		this.#confirms.clear()
		for (const form of this.#forms.values()) form.destroy()
		this.#forms.clear()
	}

	#listen(target: HTMLElement, name: string, execute: (event: Event) => void): void {
		target.addEventListener(name, execute, { signal: this.#lifetime.signal })
	}

	// Derives a field's progress mark from the form document's errors and values.
	#state(document: FormInterface, name: string): AnswerState {
		if (document.errors.some((error) => error.field === name)) return 'To check'
		return document.values[name] === undefined ? 'Unanswered' : 'Answered'
	}

	// Writes a state three ways: the tint of the mark, its glyph, and its word. Every glyph takes the
	// same width, so no state moves the words beside the mark.
	#mark(host: HTMLElement, state: AnswerState): void {
		const mark = host.querySelector('[data-questionnaire-mark]')
		const word = host.querySelector('[data-questionnaire-word]')
		if (!mark || !word) return
		mark.classList.toggle('bg-body-secondary', state === 'Unanswered')
		mark.classList.toggle('text-body', state === 'Unanswered')
		mark.classList.toggle('bg-success-subtle', state === 'Answered')
		mark.classList.toggle('text-success-emphasis', state === 'Answered')
		mark.classList.toggle('bg-danger-subtle', state === 'To check')
		mark.classList.toggle('text-danger-emphasis', state === 'To check')
		for (const glyph of mark.querySelectorAll<SVGElement>('[data-questionnaire-glyph]'))
			glyph.classList.toggle('d-none', glyph.dataset.questionnaireGlyph !== state)
		word.textContent = state
	}

	#questions(): void {
		for (const form of this.#element.querySelectorAll<HTMLFormElement>(
			'form[data-questionnaire-fleet]',
		)) {
			const rows = [...form.querySelectorAll<HTMLElement>('[data-questionnaire-question]')].flatMap(
				(row) => {
					const field = row.querySelector<HTMLInputElement | HTMLSelectElement>('input, select')
					const next = row.nextElementSibling
					const followup =
						next instanceof HTMLElement && next.dataset.questionnaireFollowup !== undefined
							? next
							: undefined
					return field && field.name !== '' ? [{ row, name: field.name, followup }] : []
				},
			)
			const adapter = createVeneerForm(form, {
				guarded: false,
				rules: {
					trucks: { minimum: 1 },
					cover: { minimum: 100_000 },
				},
			})
			this.#forms.set(form, adapter)
			this.#listen(form, VENEER_FORM_EVENTS.render, () =>
				this.#syncQuestions(rows, adapter.document),
			)
			// The specimen opens with question 3 already in the To check state.
			for (const { field } of adapter.document.errors) adapter.document.touch(field)
			this.#syncQuestions(rows, adapter.document)
		}
	}

	#syncQuestions(
		rows: ReadonlyArray<{
			readonly row: HTMLElement
			readonly name: string
			readonly followup: HTMLElement | undefined
		}>,
		document: FormInterface,
	): void {
		for (const { row, name, followup } of rows) {
			this.#mark(row, this.#state(document, name))
			if (followup)
				followup.classList.toggle(
					'd-none',
					document.values[name] !== followup.dataset.questionnaireFollowup,
				)
		}
	}

	#tiles(): void {
		for (const form of this.#element.querySelectorAll<HTMLFormElement>(
			'form[data-questionnaire-lanes]',
		)) {
			const adapter = createVeneerForm(form, { guarded: false })
			this.#forms.set(form, adapter)
			// The specimen opens with the region group showing its refusal until the first choice.
			for (const { field } of adapter.document.errors) adapter.document.touch(field)
		}
	}

	#drivers(): void {
		const host = this.#element.querySelector<HTMLElement>('[data-questionnaire-drivers]')
		const list = host?.querySelector<HTMLElement>('[data-questionnaire-list]')
		const add = host?.querySelector<HTMLElement>('[data-questionnaire-add]')
		const line = host?.querySelector<HTMLElement>('[data-questionnaire-count]')
		const first = list?.firstElementChild
		if (!list || !add || !line || !first) return
		const model = first.outerHTML
		this.#serial = list.children.length
		for (const card of list.children) {
			if (card instanceof HTMLFormElement) this.#bindDriver(card, true)
			this.#confirm(card, line)
		}
		this.#listen(add, 'click', () => {
			this.#serial += 1
			list.insertAdjacentHTML(
				'beforeend',
				new VeneerMarkupPolicy(list.ownerDocument.defaultView ?? window).trust(
					model.replaceAll('driver-1', `driver-${this.#serial}`),
				),
			)
			const card = list.lastElementChild
			if (!(card instanceof HTMLFormElement)) return
			for (const field of card.querySelectorAll('input')) field.value = ''
			for (const field of card.querySelectorAll('select')) field.value = ''
			const adapter = this.#bindDriver(card, false)
			this.#describe(card, adapter.document)
			this.#number(list, line)
			this.#confirm(card, line)
			card.querySelector('input')?.focus()
		})
		this.#listen(list, 'click', (event) => {
			const button =
				event.target instanceof Element ? event.target.closest('[data-questionnaire-remove]') : null
			const card = button?.closest('[data-questionnaire-driver]')
			if (!card) return
			if (button instanceof HTMLElement && button.id !== '')
				line.querySelector('output')?.htmlFor.remove(button.id)
			this.#confirms.get(card)?.destroy()
			this.#confirms.delete(card)
			this.#forms.get(card)?.destroy()
			this.#forms.delete(card)
			const before = card.previousElementSibling?.querySelector<HTMLElement>('h2 button')
			const panel = card.querySelector<HTMLElement>('.collapse, .collapsing')
			if (panel)
				new VeneerRegistry(panel.ownerDocument)
					.component(createBootstrapCollapsePlugin(), panel)
					?.dispose()
			card.remove()
			this.#number(list, line)
			;(before ?? add).focus()
		})
	}

	#bindDriver(card: HTMLFormElement, reveal: boolean): VeneerFormInterface {
		const adapter = createVeneerForm(card, {
			guarded: false,
			rules: {
				medical: { minimum: '2027-01-14' },
			},
		})
		this.#forms.set(card, adapter)
		this.#listen(card, VENEER_FORM_EVENTS.render, () => this.#describe(card, adapter.document))
		if (reveal) for (const { field } of adapter.document.errors) adapter.document.touch(field)
		this.#describe(card, adapter.document)
		return adapter
	}

	// Holds Remove back until a second press. The button keeps its word and its box, and the line that
	// counts the drivers says what the second press does.
	#confirm(card: Element, line: HTMLElement): void {
		const remove = card.querySelector<HTMLButtonElement>('[data-questionnaire-remove]')
		if (!remove) return
		if (remove.id !== '') line.querySelector('output')?.htmlFor.add(remove.id)
		this.#confirms.set(
			card,
			createVeneerConfirm(remove, {
				kept: true,
				describe: () =>
					`Press Remove again to delete driver ${remove.querySelector('[data-questionnaire-number]')?.textContent}.`,
			}),
		)
	}

	// Turns the chevron of each block that folds, a driver or the side summary.
	#folds(): void {
		for (const [name, folded] of [
			[BOOTSTRAP_COLLAPSE_EVENTS.show, false],
			[BOOTSTRAP_COLLAPSE_EVENTS.hide, true],
		] as const)
			this.#listen(this.#element, name, (event) => {
				const host = event.target instanceof Element ? event.target.parentElement : null
				for (const glyph of host?.querySelectorAll<SVGElement>('[data-questionnaire-fold]') ?? [])
					glyph.classList.toggle(
						'd-none',
						(glyph.dataset.questionnaireFold === 'closed') !== folded,
					)
			})
	}

	// Writes the one-line summary and the state of a driver from its form document.
	#describe(card: HTMLElement, document: FormInterface): void {
		const line = card.querySelector('[data-questionnaire-line]')
		if (!line) return
		const names = ['name', 'licence', 'medical'] as const
		const states = names.map((name) => this.#state(document, name))
		const { name, licence, medical } = document.values
		const written = [
			typeof name === 'string' ? name : '',
			typeof licence === 'string' ? `licence ${licence}` : '',
			typeof medical === 'string' ? `medical to ${medical}` : '',
		].filter((text) => text !== '')
		line.textContent = written.length === 0 ? 'No answers' : written.join(', ')
		this.#mark(
			card,
			(['To check', 'Unanswered'] as const).find((state) => states.includes(state)) ?? 'Answered',
		)
	}

	// Numbers every driver by its place and says how many stand.
	#number(list: HTMLElement, line: HTMLElement): void {
		const count = list.children.length
		for (const [index, card] of [...list.children].entries())
			for (const number of card.querySelectorAll('[data-questionnaire-number]'))
				number.textContent = String(index + 1)
		writeStatus(
			line,
			`${count === 0 ? 'No' : count} ${count === 1 ? 'driver' : 'drivers'} listed.`,
			'secondary',
		)
	}

	#total(): void {
		const host = this.#element.querySelector<HTMLElement>('[data-questionnaire-total]')
		const verdict = host?.querySelector<HTMLElement>('[data-questionnaire-verdict]')
		const words = verdict?.querySelector('[data-questionnaire-words]')
		const sum = verdict?.querySelector('[data-questionnaire-sum]')
		const glyphs = verdict?.querySelector('[data-questionnaire-glyphs]')
		if (!host || !verdict || !words || !sum || !glyphs) return
		const target = Number(host.dataset.questionnaireTotal)
		this.#listen(host, 'input', () => {
			const amounts = [...host.querySelectorAll('input')].map((input) => Number(input.value))
			// Rounds to hundredths, so shares such as 33.3, 33.3, and 33.4 meet the target exactly.
			const total = Math.round(amounts.reduce((held, amount) => held + amount, 0) * 100) / 100
			const left = Math.round((target - total) * 100) / 100
			verdict.classList.toggle('text-secondary-emphasis', left > 0)
			verdict.classList.toggle('bg-success-subtle', left === 0)
			verdict.classList.toggle('text-success-emphasis', left === 0)
			verdict.classList.toggle('bg-danger-subtle', left < 0)
			verdict.classList.toggle('text-danger-emphasis', left < 0)
			glyphs.classList.toggle('invisible', left > 0)
			glyphs.firstElementChild?.classList.toggle('d-none', left < 0)
			glyphs.lastElementChild?.classList.toggle('d-none', left >= 0)
			const text = left > 0 ? `${left}% left` : left < 0 ? `${-left}% over` : 'On target'
			if (words.textContent !== text) words.textContent = text
			sum.textContent = `${total}%`
		})
	}

	#offer(): void {
		const line = this.#element.querySelector<HTMLElement>('[data-questionnaire-offer]')
		const button = line?.querySelector('button')
		const link = line?.querySelector('a')
		const added = this.#element.querySelector(`#${line?.dataset.questionnaireOffer}`)
		if (!line || !button || !link || !added) return
		this.#listen(button, 'click', () => {
			added.classList.remove('d-none')
			for (const pane of line.querySelectorAll('.tab-pane'))
				pane.classList.toggle('active', pane.contains(link))
			link.focus()
		})
	}

	#answers(): void {
		const host = this.#element.querySelector<HTMLElement>('[data-questionnaire-answers]')
		const search = host?.querySelector('input')
		const select = host?.querySelector('select')
		const line = host?.querySelector('[data-questionnaire-matches]')
		if (!host || !search || !select || !line) return
		for (const field of [search, select])
			this.#listen(field, 'input', () => {
				const term = search.value.trim().toLowerCase()
				const state = select.value
				const filtered = term !== '' || state !== ''
				const rows = [...host.querySelectorAll<HTMLElement>('[data-questionnaire-answer]')]
				const matches = new Set(
					rows.filter(
						(row) =>
							(state === '' || row.dataset.questionnaireAnswer === state) &&
							[...row.querySelectorAll('dt, dd > span')].some((text) =>
								text.textContent.toLowerCase().includes(term),
							),
					),
				)
				for (const row of rows) row.classList.toggle('d-none', !matches.has(row))
				for (const section of host.querySelectorAll<HTMLDetailsElement>(
					'[data-questionnaire-section]',
				)) {
					const held = section.dataset.questionnaireHeld
					const matched = [...matches].some((row) => section.contains(row))
					section.classList.toggle('d-none', !matched)
					// The filter holds the place each section had, and gives it back when the filter clears.
					if (filtered) {
						if (held === undefined) section.dataset.questionnaireHeld = String(section.open)
						section.open = matched
					} else if (held !== undefined) {
						section.open = held === 'true'
						delete section.dataset.questionnaireHeld
					}
				}
				const text = !filtered
					? `${rows.length} questions listed.`
					: matches.size === 0
						? 'No question matches this filter.'
						: `${matches.size} of ${rows.length} questions ${matches.size === 1 ? 'matches' : 'match'}.`
				if (line.textContent !== text) line.textContent = text
			})
	}
}

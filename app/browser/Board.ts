import type { FieldValue, FormInterface, FormSchema, FormSubmission } from '@orkestrel/form'
import type {
	VeneerConfirmInterface,
	VeneerDragCommitHandler,
	VeneerDragProposal,
	VeneerDragTransfer,
	VeneerDragInterface,
	VeneerDragRefuseHandler,
	VeneerDragSelectionHandler,
	VeneerFormInterface,
	BootstrapDropdownInterface,
	BootstrapModalInterface,
} from '@src/browser'
import type { BoardCard, BoardColumn, SpecimenTone } from './types.js'
import { Form } from '@orkestrel/form'
import {
	createVeneerConfirm,
	createVeneerDrag,
	createVeneerForm,
	createBootstrapDropdown,
	createBootstrapModal,
	BOOTSTRAP_MODAL_EVENTS,
	shiftCalendarDay,
} from '@src/browser'
import { BOARD_COLUMNS, BOARD_MOVEMENTS } from './constants.js'
import { createIcon } from './factories.js'
import { buildElement, fillReset, holdButton, showPane, writeState } from './helpers.js'
import { BOARD_TEMPLATE } from './templates.js'

/**
 * Owns the page-session board model and its keyed drag projection.
 *
 * @remarks
 * While the card editor's fields differ from what it opened with, Cancel confirms with a second
 * press, and Close, Escape, and the backdrop arm Cancel instead of closing; the footer's state line
 * turns to the discard warning while it is armed. A card that waits for other cards shows a lock
 * beside their names, and the last column refuses it by every input until each of them stands there
 * or moves there beside it. A column with `limit` shows its count over the limit in its badge and
 * warns in the state line without refusing moves. Each lane ends in a quick-add form whose Enter
 * adds a card and keeps focus in the field. The top label filter hides non-matching cards with
 * `hidden` and holds drag still until cleared, because hidden items hold zero-height boxes that
 * place dropped cards after hidden siblings. The state line of the toolbar reports each move,
 * refusal, addition, limit warning, and edit.
 */
export class Board {
	readonly #host: HTMLElement
	readonly #lifetime = new AbortController()
	readonly #refuse: VeneerDragRefuseHandler = this.#hold.bind(this)
	readonly #controllers: VeneerDragInterface[] = []
	readonly #menus: BootstrapDropdownInterface[] = []
	readonly #nodes = new Map<string, HTMLElement>()
	readonly #lists = new Map<string, HTMLElement>()
	readonly #dialog: BootstrapModalInterface
	readonly #form: HTMLFormElement
	readonly #cancel: HTMLButtonElement
	readonly #warning: HTMLElement
	readonly #state: HTMLElement
	readonly #confirm: VeneerConfirmInterface
	readonly #commit: VeneerDragCommitHandler = this.#move.bind(this)
	readonly #selection: VeneerDragSelectionHandler = this.#members.bind(this)
	readonly #people: readonly string[] = Object.freeze(['Kai Ito', 'Mira Haddad', 'Dana Ortiz'])
	readonly #tags: readonly string[]
	readonly #today: string
	readonly #short = new Intl.DateTimeFormat('en-GB', {
		day: 'numeric',
		month: 'short',
		timeZone: 'UTC',
	})
	#columns: readonly BoardColumn[]
	#selected: readonly string[] = []
	#filter = ''
	#editKey: string | undefined
	#document: FormInterface | undefined
	#adapter: VeneerFormInterface | undefined
	// Why the last column refused the gesture that runs; absent while it refused nothing.
	#reason: string | undefined
	#sequence = 0

	/** Mounts the board and binds one commit callback across its columns.
	 * @param host - Empty example region for this lifetime.
	 */
	constructor(host: HTMLElement) {
		this.#host = host
		const clock = new Date()
		this.#today = `${clock.getFullYear()}-${String(clock.getMonth() + 1).padStart(2, '0')}-${String(clock.getDate()).padStart(2, '0')}`
		this.#columns = BOARD_COLUMNS.map((column) => ({
			...column,
			cards: column.cards.map((card) =>
				card.due === undefined && card.days !== undefined
					? { ...card, due: shiftCalendarDay(this.#today, card.days) }
					: card,
			),
		}))
		this.#sequence = Math.max(
			0,
			...this.#columns.flatMap((column) =>
				column.cards.map((card) => Number(card.id.replace(/\D/gu, '')) || 0),
			),
		)
		host.insertAdjacentHTML('beforeend', BOARD_TEMPLATE)
		const document = host.ownerDocument
		const columns = host.querySelector('[data-board-columns]')
		const dialog = host.querySelector<HTMLElement>('#board-editor')
		const editorForm = dialog?.querySelector<HTMLFormElement>('#board-editor-form') ?? null
		const selection = host.querySelector('[data-board-selection]')
		const clear = host.querySelector('[data-board-clear]')
		const cancel = host.querySelector<HTMLButtonElement>('button[data-board-cancel]')
		const warning = host.querySelector<HTMLElement>('[data-board-warning]')
		const state = host.querySelector<HTMLElement>('[data-board-state]')
		const filter = host.querySelector<HTMLSelectElement>('[data-board-filter]')
		if (
			columns === null ||
			dialog === null ||
			editorForm === null ||
			selection === null ||
			clear === null ||
			cancel === null ||
			warning === null ||
			state === null ||
			filter === null
		)
			throw new Error(
				'Board template is incomplete: columns, editor, selection, clear, the label filter, the state line, and the editor footer are required',
			)
		this.#dialog = createBootstrapModal(dialog, { returnFocus: { fallback: [filter] } })
		this.#form = editorForm
		this.#tags = Object.freeze(
			Array.from(
				editorForm.querySelectorAll<HTMLOptionElement>('#board-tag option'),
				(option) => option.value,
			),
		)
		this.#cancel = cancel
		this.#warning = warning
		this.#state = state
		this.#confirm = createVeneerConfirm(cancel, {
			kept: true,
			when: () => this.#document?.dirty === true,
			on: { arm: () => this.#warn(), disarm: () => this.#warn() },
		})

		for (const column of this.#columns) {
			const frame = buildElement(document, 'div', 'col-12 col-lg-4')
			const panel = buildElement(document, 'section', 'card bg-body-tertiary h-100')
			// The region reads its title and its count, so a reader entering a column hears how full it is.
			panel.setAttribute('aria-labelledby', `board-${column.id}-title board-${column.id}-total`)
			const header = buildElement(
				document,
				'div',
				'card-header bg-transparent d-flex justify-content-between align-items-center',
			)
			const heading = buildElement(document, 'h2', 'h6 mb-0 d-flex align-items-center gap-2')
			heading.append(createIcon(document, column.mark), column.title)
			heading.id = `board-${column.id}-title`
			const total = buildElement(document, 'span', 'badge text-bg-secondary rounded-pill')
			total.id = `board-${column.id}-total`
			total.setAttribute('data-board-badge', column.id)
			const count = document.createElement('span')
			count.setAttribute('data-board-count', column.id)
			// The badge shows the figure alone; the hidden noun lets the region name read "2 cards".
			total.append(count, buildElement(document, 'span', 'visually-hidden'))
			header.append(heading, total)
			const body = buildElement(document, 'div', 'card-body d-flex flex-column p-2')
			const list = buildElement(
				document,
				'ul',
				'drag-primary list-unstyled d-flex flex-column gap-2 flex-grow-1 mb-0',
			)
			list.id = `board-${column.id}`
			list.setAttribute('aria-label', column.title)
			list.setAttribute('data-vn-drag', 'release-board')
			list.setAttribute('data-vn-hint', 'Drop a card here, or use its menu.')
			this.#lists.set(column.id, list)
			body.append(list)
			const foot = buildElement(document, 'div', 'card-footer bg-transparent p-2')
			const form = buildElement(document, 'form')
			form.noValidate = true
			form.setAttribute('data-board-quick', column.id)
			const row = buildElement(document, 'div', 'd-flex gap-2 align-items-start')
			const field = buildElement(document, 'div', 'flex-grow-1 min-w-0')
			const caption = buildElement(document, 'label', 'visually-hidden', `Add to ${column.title}`)
			caption.htmlFor = `board-quick-${column.id}`
			const input = buildElement(document, 'input', 'form-control form-control-sm')
			input.id = `board-quick-${column.id}`
			input.type = 'text'
			input.name = 'title'
			input.placeholder = 'Card title'
			input.autocomplete = 'off'
			input.maxLength = 120
			input.required = true
			input.setAttribute('aria-describedby', `board-quick-${column.id}-error`)
			const feedback = buildElement(document, 'div', 'invalid-feedback', 'Enter a card title.')
			feedback.id = `board-quick-${column.id}-error`
			field.append(caption, input, feedback)
			const add = buildElement(document, 'button', 'btn btn-sm btn-body flex-shrink-0')
			add.type = 'submit'
			add.setAttribute('aria-label', `Add to ${column.title}`)
			add.title = `Add to ${column.title}`
			add.append(createIcon(document, 'plus-lg'))
			row.append(field, add)
			form.append(row)
			form.addEventListener('submit', (event) => this.#quick(event, column.id, input), {
				signal: this.#lifetime.signal,
			})
			input.addEventListener(
				'input',
				() => {
					if (input.value.trim() !== '') {
						input.classList.remove('is-invalid')
						input.removeAttribute('aria-invalid')
					}
				},
				{ signal: this.#lifetime.signal },
			)
			foot.append(form)
			panel.append(header, body, foot)
			frame.append(panel)
			columns.append(frame)
		}
		this.#render()
		for (const list of this.#lists.values()) {
			this.#controllers.push(
				createVeneerDrag(list, {
					commit: this.#commit,
					selection: this.#selection,
					refuse: this.#refuse,
					limited: true,
					on: {
						start: (event) => {
							if (this.#filter !== '') {
								event.preventDefault()
								this.#announce('Clear the label filter to move cards.', 'warning')
								return
							}
							this.#reason = undefined
						},
						end: (event) => {
							if (event.detail.outcome === 'interrupted') {
								this.#announce('Move interrupted. Check the cards and try again.', 'danger')
								return
							}
							if (event.detail.outcome !== 'moved') {
								if (this.#reason !== undefined) this.#announce(this.#reason, 'warning')
								return
							}
							this.#lock()
							const card = event.detail.anchor
							const members = event.detail.members
							const destination = card.parentElement
							const lane = this.#columns.find(
								(column) => this.#lists.get(column.id) === destination,
							)
							const first =
								destination === null ? -1 : [...destination.children].indexOf(members[0] ?? card)
							const freed = this.#free(members)
							const moved =
								freed.length > 0
									? `${this.#name(freed)} can move to ${this.#columns.at(-1)?.title}.`
									: members.length === 1
										? `${card.getAttribute('aria-label') ?? 'Card'} moved to ${destination?.getAttribute('aria-label') ?? 'the board'}.`
										: `${members.length} cards moved to ${destination?.getAttribute('aria-label') ?? 'the board'}, positions ${first + 1}–${first + members.length}.`
							const over =
								lane !== undefined && lane.limit !== undefined && lane.cards.length > lane.limit
							this.#announce(
								over ? `${moved} ${lane.title} is over its limit of ${lane.limit}.` : moved,
								over ? 'warning' : 'success',
							)
						},
					},
				}),
			)
			// The state line shows each result, so the engine's own position sentence is spoken alone.
			list.nextElementSibling?.classList.add('visually-hidden')
		}
		this.#lock()
		filter.addEventListener('change', () => this.#narrow(filter.value), {
			signal: this.#lifetime.signal,
		})
		host.addEventListener(
			'click',
			(event) => {
				// The confirmation lets a press of Cancel reach this listener only while the fields are
				// unchanged or on its second press.
				if (event.target instanceof Element && event.target.closest('[data-board-cancel]') !== null)
					this.#discard()
				else this.#open(event)
			},
			{ signal: this.#lifetime.signal },
		)
		host.addEventListener('change', (event) => this.#select(event), {
			signal: this.#lifetime.signal,
		})
		clear.addEventListener(
			'click',
			() => {
				const [first] = this.#selected
				this.#selected = []
				this.#render()
				// Clear leaves with the selection, so the focus returns to a card that held it.
				this.#nodes
					.get(first ?? '')
					?.querySelector<HTMLInputElement>('[data-board-select]')
					?.focus({ preventScroll: true })
			},
			{ signal: this.#lifetime.signal },
		)
		dialog.addEventListener(BOOTSTRAP_MODAL_EVENTS.hide, (event) => this.#guard(event), {
			signal: this.#lifetime.signal,
		})
		dialog.addEventListener(BOOTSTRAP_MODAL_EVENTS.hidden, () => this.#release(), {
			signal: this.#lifetime.signal,
		})
	}

	/** Releases controllers, the Cancel confirmation, and the editor without persisting session data. */
	destroy(): void {
		this.#lifetime.abort()
		this.#confirm.destroy()
		this.#warn()
		this.#release()
		for (const controller of this.#controllers) controller.destroy()
		for (const menu of this.#menus) menu.dispose()
		this.#dialog.dispose()
		this.#selected = []
		this.#nodes.clear()
		this.#lists.clear()
	}

	#members(source: HTMLElement): readonly HTMLElement[] {
		return [...source.children].filter(
			(child): child is HTMLElement =>
				child instanceof HTMLElement &&
				!child.hidden &&
				this.#selected.includes(child.getAttribute('data-vn-key') ?? '') &&
				child.querySelector<HTMLInputElement>('[data-board-select]')?.checked === true,
		)
	}

	// Names the cards in one phrase, in board order.
	#name(cards: readonly BoardCard[]): string {
		return new Intl.ListFormat('en').format(cards.map((card) => card.title))
	}

	// Lists the cards that a card needs and that neither stand in the last column nor move with it.
	#blockers(card: BoardCard, moved: readonly string[] = []): readonly BoardCard[] {
		return this.#columns
			.slice(0, -1)
			.flatMap((column) => column.cards)
			.filter(({ id }) => card.needs?.includes(id) === true && !moved.includes(id))
	}

	// Refuses, for the last column, the first member that still waits for a card. The engine speaks
	// the sentence, and the state line shows it at the end of the gesture.
	#hold({ members, target }: VeneerDragTransfer): string | undefined {
		if (target !== this.#lists.get(this.#columns.at(-1)?.id ?? '')) return undefined
		const keys = members.map((member) => member.getAttribute('data-vn-key') ?? '')
		const held = this.#columns
			.flatMap((column) => column.cards)
			.filter((card) => keys.includes(card.id))
			.find((card) => this.#blockers(card, keys).length > 0)
		const count = held === undefined ? 0 : this.#blockers(held, keys).length
		this.#reason =
			held === undefined
				? undefined
				: `${held.title} waits for ${count} ${count === 1 ? 'card' : 'cards'}.`
		return this.#reason
	}

	// Lists the cards outside the last column whose last open need the members met.
	#free(members: readonly HTMLElement[]): readonly BoardCard[] {
		const last = this.#columns.at(-1)
		const keys = members
			.map((member) => member.getAttribute('data-vn-key') ?? '')
			.filter((key) => last?.cards.some((card) => card.id === key) === true)
		return this.#columns
			.slice(0, -1)
			.flatMap((column) => column.cards)
			.filter(
				(card) =>
					card.needs?.some((need) => keys.includes(need)) === true &&
					this.#blockers(card).length === 0,
			)
	}

	// Reports whether a card reaches another through the cards it needs, itself included.
	#leads(id: string, other: string): boolean {
		return (
			id === other ||
			this.#columns
				.flatMap((column) => column.cards)
				.find((card) => card.id === id)
				?.needs?.some((need) => this.#leads(need, other)) === true
		)
	}

	#narrow(label: string): void {
		this.#filter = label
		this.#selected =
			label === ''
				? this.#selected
				: this.#selected.filter(
						(key) =>
							this.#columns.flatMap((column) => column.cards).find((card) => card.id === key)
								?.tag === label,
					)
		this.#render()
		this.#announce(
			label === ''
				? 'Ready. Drag a card by its grip, or open its menu.'
				: `Showing ${label} cards. Drag is held while filtered.`,
			'secondary',
		)
	}

	#quick(event: Event, columnId: string, input: HTMLInputElement): void {
		event.preventDefault()
		const title = input.value.trim()
		if (title === '') {
			input.classList.add('is-invalid')
			input.setAttribute('aria-invalid', 'true')
			input.focus()
			return
		}
		input.classList.remove('is-invalid')
		input.removeAttribute('aria-invalid')
		const id = `RB-${++this.#sequence}`
		const card: BoardCard = {
			id,
			title,
			notes: '',
			tag: this.#filter === '' ? 'Content' : this.#filter,
		}
		this.#columns = this.#columns.map((column) =>
			column.id === columnId ? { ...column, cards: [...column.cards, card] } : column,
		)
		input.value = ''
		this.#render()
		input.focus({ preventScroll: true })
		const lane = this.#columns.find((column) => column.id === columnId)
		if (lane === undefined) return
		const over = lane.limit !== undefined && lane.cards.length > lane.limit
		this.#announce(
			over
				? `Added ${id} to ${lane.title}. ${lane.title} is over its limit of ${lane.limit}.`
				: `Added ${id} to ${lane.title}.`,
			over ? 'warning' : 'success',
		)
	}

	#select(event: Event): void {
		const checkbox = event.target
		if (!(checkbox instanceof HTMLInputElement) || !checkbox.hasAttribute('data-board-select'))
			return
		const id = checkbox.getAttribute('data-board-select')
		const column = this.#columns.find((candidate) => candidate.cards.some((card) => card.id === id))
		if (
			id === null ||
			column === undefined ||
			this.#nodes.get(id)?.querySelector('[data-board-select]') !== checkbox
		)
			return
		if (checkbox.checked) {
			this.#selected = [
				...this.#selected.filter(
					(key) => key !== id && column.cards.some((card) => card.id === key),
				),
				id,
			]
		} else this.#selected = this.#selected.filter((key) => key !== id)
		this.#render()
	}

	#move(proposal: VeneerDragProposal): boolean {
		const source = this.#columns.find((column) => this.#lists.get(column.id) === proposal.source)
		const target = this.#columns.find((column) => this.#lists.get(column.id) === proposal.target)
		if (
			source === undefined ||
			target === undefined ||
			proposal.keys.length === 0 ||
			!proposal.keys.includes(proposal.anchor) ||
			new Set(proposal.keys).size !== proposal.keys.length ||
			proposal.source.getAttribute('data-vn-drag') !== proposal.target.getAttribute('data-vn-drag')
		)
			return false
		const keys = new Set(proposal.keys)
		const members = source.cards.filter((card) => keys.has(card.id))
		if (
			members.length !== proposal.keys.length ||
			proposal.from.length !== members.length ||
			members.some(
				(card, index) =>
					card.id !== proposal.keys[index] ||
					source.cards.findIndex((candidate) => candidate.id === card.id) !==
						proposal.from[index] ||
					this.#nodes.get(card.id)?.parentElement !== proposal.source,
			)
		)
			return false
		const others = target.cards.filter((card) => !keys.has(card.id))
		const index =
			proposal.before === undefined
				? others.length
				: others.findIndex((card) => card.id === proposal.before)
		if (index < 0 || index !== proposal.to || !Number.isInteger(proposal.to)) return false
		this.#columns = this.#columns.map((column) => {
			if (column.id === target.id)
				return {
					...column,
					cards: [...others.slice(0, index), ...members, ...others.slice(index)],
				}
			if (column.id === source.id)
				return { ...column, cards: column.cards.filter((card) => !keys.has(card.id)) }
			return column
		})
		this.#render()
		return true
	}

	// Formats an ISO `YYYY-MM-DD` date in the short day-and-month form, such as `22 Jan`.
	#format(iso: string): string {
		const date = new Date(`${iso}T00:00:00Z`)
		return Number.isNaN(date.getTime()) ? iso : this.#short.format(date)
	}

	#render(): void {
		const document = this.#host.ownerDocument
		const scope = this.#columns.find((column) =>
			column.cards.some((card) => this.#selected.includes(card.id)),
		)
		const selection = this.#host.querySelector('[data-board-selection]')
		if (selection !== null) {
			selection.textContent =
				this.#selected.length === 0
					? ''
					: `${this.#selected.length} ${this.#selected.length === 1 ? 'card' : 'cards'} selected in ${scope?.title ?? 'the board'}.`
			showPane(selection.closest('.level'), this.#selected.length === 0 ? 0 : 1)
		}
		const all = this.#columns.flatMap((column) => column.cards)
		const shown =
			this.#filter === '' ? all.length : all.filter((card) => card.tag === this.#filter).length
		const total = this.#host.querySelector('[data-board-total]')
		if (total !== null)
			total.textContent =
				this.#filter === ''
					? `${all.length} ${all.length === 1 ? 'card' : 'cards'}`
					: `${shown} of ${all.length} ${all.length === 1 ? 'card' : 'cards'} shown`
		for (const [columnIndex, column] of this.#columns.entries()) {
			const badge = this.#host.querySelector<HTMLElement>(`[data-board-badge="${column.id}"]`)
			const count = this.#host.querySelector(`[data-board-count="${column.id}"]`)
			if (badge !== null && count !== null) {
				const size = column.cards.length
				const limit = column.limit
				count.textContent = limit === undefined ? String(size) : `${size} of ${limit}`
				badge.classList.remove('text-bg-secondary', 'text-bg-warning', 'text-bg-danger')
				badge.classList.add(
					limit === undefined || size < limit
						? 'text-bg-secondary'
						: size === limit
							? 'text-bg-warning'
							: 'text-bg-danger',
				)
				const noun = count.nextElementSibling
				if (noun !== null) noun.textContent = limit === undefined && size === 1 ? ' card' : ' cards'
			}
			const list = this.#lists.get(column.id)
			if (list === undefined) continue
			for (const [index, card] of column.cards.entries()) {
				const node = this.#nodes.get(card.id) ?? this.#build(document, card)
				node.hidden = this.#filter !== '' && card.tag !== this.#filter
				node.setAttribute('aria-label', card.title)
				node.classList.toggle('border-primary', this.#selected.includes(card.id))
				node.classList.toggle('bg-primary-subtle', this.#selected.includes(card.id))
				const tag = node.querySelector('[data-card-tag]')
				const title = node.querySelector('[data-card-title]')
				const notes = node.querySelector('[data-card-notes]')
				if (tag !== null) tag.textContent = card.tag
				if (title !== null) title.textContent = card.title
				if (notes !== null) notes.textContent = card.notes
				this.#foot(document, node, card)
				const lock = node.querySelector<HTMLElement>('[data-card-lock]')
				const needs = node.querySelector<HTMLElement>('[data-card-needs]')
				const open = columnIndex === this.#columns.length - 1 ? [] : this.#blockers(card)
				if (lock !== null) {
					lock.classList.toggle('d-flex', open.length > 0)
					lock.classList.toggle('d-none', open.length === 0)
				}
				if (needs !== null) needs.textContent = `Needs ${this.#name(open)}.`
				const checkbox = node.querySelector<HTMLInputElement>('[data-board-select]')
				if (checkbox !== null) checkbox.checked = this.#selected.includes(card.id)
				for (const button of node.querySelectorAll('button')) {
					const name = `${button.getAttribute('data-board-label') ?? button.textContent} ${card.title}`
					button.setAttribute('aria-label', name)
					if (button.hasAttribute('command')) button.setAttribute('commandfor', list.id)
					else {
						// Each button of the card shows its glyph alone, so its title states its name.
						button.title = name
						// The tint of a checked card shows through the buttons at rest.
						button.classList.toggle('bg-transparent', this.#selected.includes(card.id))
					}
				}
				if (list.children[index] !== node) list.insertBefore(node, list.children[index] ?? null)
			}
			list.setAttribute(
				'data-vn-hint',
				this.#filter === '' ? 'Drop a card here, or use its menu.' : 'No cards with this label.',
			)
		}
		for (const controller of this.#controllers) controller.refresh()
		this.#lock()
	}

	// VeneerDrag's `limited` checks list and group ends alone, so this disables Next stage on cards
	// in the penultimate lane whose open needs still bar them from the last lane.
	#lock(): void {
		const lane = this.#columns.at(-2)
		for (const card of lane?.cards ?? []) {
			const node = this.#nodes.get(card.id)
			const button = node?.querySelector<HTMLButtonElement>('button[command="--forward"]')
			const keys = this.#selected.includes(card.id) ? this.#selected : [card.id]
			if (button !== null && button !== undefined)
				holdButton(
					button,
					lane?.cards.some(
						(entry) => keys.includes(entry.id) && this.#blockers(entry, keys).length > 0,
					) === true,
					node?.querySelector<HTMLElement>('[draggable="true"]'),
				)
		}
	}

	// Updates the single-line card foot: id, short due date with overdue mark, and owner stack.
	#foot(document: Document, node: HTMLElement, card: BoardCard): void {
		const due = node.querySelector<HTMLElement>('[data-card-due]')
		if (due !== null) {
			const present = card.due !== undefined && card.due !== ''
			due.classList.toggle('d-inline-flex', present)
			due.classList.toggle('d-none', !present)
			due.hidden = !present
			if (present && card.due !== undefined) {
				const late = card.due < this.#today
				due.classList.toggle('text-danger-emphasis', late)
				due.classList.toggle('text-body-secondary', !late)
				const time = document.createElement('time')
				time.dateTime = card.due
				time.textContent = this.#format(card.due)
				const words = document.createElement('span')
				words.append(late ? 'Overdue, ' : 'Due ', time)
				due.replaceChildren(
					createIcon(document, late ? 'exclamation-octagon' : 'calendar-event'),
					words,
				)
			} else due.replaceChildren()
		}
		const group = node.querySelector<HTMLElement>('[data-card-owners]')
		if (group !== null) {
			const owners = card.owners ?? []
			const present = owners.length > 0
			group.classList.toggle('d-none', !present)
			group.hidden = !present
			if (present) {
				group.setAttribute('aria-label', `Owners: ${owners.join(', ')}`)
				group.replaceChildren(
					...owners.map((owner) => {
						const chip = buildElement(
							document,
							'span',
							'avatar avatar-ring bg-secondary-subtle text-secondary-emphasis fw-semibold',
							owner.trim().slice(0, 1).toUpperCase(),
						)
						chip.setAttribute('aria-hidden', 'true')
						return chip
					}),
				)
			} else {
				group.removeAttribute('aria-label')
				group.replaceChildren()
			}
		}
	}

	// Builds one card's node with its grip, Edit, move menu, and single-line foot, and keeps it for
	// later renders.
	#build(document: Document, card: BoardCard): HTMLElement {
		const node = buildElement(document, 'li', 'card')
		node.setAttribute('data-vn-key', card.id)
		const body = buildElement(document, 'div', 'card-body ps-3 pe-2 py-2 text-break')
		const metadata = buildElement(document, 'div', 'd-flex align-items-center gap-2 mb-1')
		const tag = buildElement(
			document,
			'span',
			'badge rounded-pill bg-secondary-subtle text-secondary-emphasis',
			card.tag,
		)
		tag.setAttribute('data-card-tag', '')
		const lock = buildElement(document, 'p', 'd-flex gap-2 small text-warning-emphasis mt-1 mb-0')
		lock.setAttribute('data-card-lock', '')
		const glyph = buildElement(document, 'span', 'flex-shrink-0')
		glyph.append(createIcon(document, 'lock'))
		const needs = buildElement(document, 'span', 'min-w-0')
		needs.setAttribute('data-card-needs', '')
		lock.append(glyph, needs)
		const notes = buildElement(document, 'p', 'small text-body-secondary mb-0')
		notes.setAttribute('data-card-notes', '')
		const check = buildElement(document, 'div', 'form-check mb-0')
		const checkbox = buildElement(document, 'input', 'form-check-input')
		checkbox.type = 'checkbox'
		checkbox.id = `board-select-${card.id}`
		checkbox.setAttribute('data-board-select', card.id)
		const caption = buildElement(document, 'label', 'form-check-label fw-semibold')
		caption.htmlFor = checkbox.id
		caption.setAttribute('data-board-select-label', '')
		const title = buildElement(document, 'span')
		title.setAttribute('data-card-title', '')
		caption.append(buildElement(document, 'span', 'visually-hidden', 'Select '), title)
		check.append(checkbox, caption)
		const actions = buildElement(document, 'div', 'd-flex flex-shrink-0 ms-auto')
		const grip = buildElement(document, 'button', 'btn btn-sm btn-body border-0')
		grip.append(createIcon(document, 'grip-vertical'))
		grip.setAttribute('data-board-label', 'Drag')
		grip.type = 'button'
		grip.draggable = true
		const edit = buildElement(document, 'button', 'btn btn-sm btn-body border-0')
		edit.append(createIcon(document, 'pencil'))
		edit.type = 'button'
		edit.setAttribute('data-board-label', 'Edit')
		edit.setAttribute('data-board-edit', card.id)
		const movements = buildElement(document, 'div', 'dropdown')
		const toggle = buildElement(document, 'button', 'btn btn-sm btn-body border-0')
		toggle.append(createIcon(document, 'three-dots'))
		toggle.type = 'button'
		toggle.setAttribute('data-board-label', 'Move')
		toggle.setAttribute('data-bs-toggle', 'dropdown')
		toggle.setAttribute('aria-expanded', 'false')
		const menu = buildElement(document, 'ul', 'dropdown-menu dropdown-menu-end')
		for (const group of BOARD_MOVEMENTS) {
			const heading = buildElement(document, 'li')
			heading.append(
				buildElement(
					document,
					'h3',
					'small text-uppercase fw-semibold font-monospace text-body-secondary mb-0 px-3 pt-2 pb-1',
					group.label,
				),
			)
			menu.append(heading)
			for (const [command, label] of group.commands) {
				if (command === undefined || label === undefined) continue
				const button = buildElement(document, 'button', 'dropdown-item', label)
				button.type = 'button'
				button.setAttribute('command', command)
				button.setAttribute('data-board-label', label)
				button.title = label
				const item = buildElement(document, 'li')
				item.append(button)
				menu.append(item)
			}
		}
		movements.append(toggle, menu)
		actions.append(edit, movements, grip)
		metadata.append(tag, actions)
		const foot = buildElement(document, 'div', 'd-flex align-items-center gap-2 mt-2')
		foot.setAttribute('data-card-foot', '')
		const key = buildElement(
			document,
			'span',
			'small text-body-secondary text-truncate min-w-0',
			card.id,
		)
		key.setAttribute('data-card-id', '')
		const due = buildElement(
			document,
			'span',
			'd-none align-items-center gap-1 small text-nowrap flex-shrink-0 text-body-secondary',
		)
		due.setAttribute('data-card-due', '')
		const owners = buildElement(document, 'div', 'avatar-group small flex-shrink-0 ms-auto d-none')
		owners.setAttribute('role', 'group')
		owners.setAttribute('data-card-owners', '')
		foot.append(key, due, owners)
		body.append(metadata, check, notes, lock, foot)
		node.append(body)
		this.#menus.push(createBootstrapDropdown(toggle, { returnFocus: true }))
		this.#nodes.set(card.id, node)
		return node
	}

	#open(event: Event): void {
		const target = event.target
		if (!(target instanceof Element)) return
		const button = target.closest<HTMLElement>('[data-board-edit]')
		if (button === null || this.#dialog.phase !== 'hidden') return
		this.#editKey = button.getAttribute('data-board-edit') ?? undefined
		const card = this.#columns
			.flatMap((column) => column.cards)
			.find((candidate) => candidate.id === this.#editKey)
		const owners = this.#host.querySelector('[data-board-owners]')
		const needs = this.#host.querySelector('[data-board-needs]')
		if (card === undefined || owners === null || needs === null) return
		this.#release()
		this.#boxes(
			owners,
			'owners',
			this.#people.map((person) => [person, person]),
		)
		// A card that already waits for this one is no choice, because the two would hold each other.
		const candidates = this.#columns
			.flatMap((column) => column.cards)
			.filter(({ id }) => this.#editKey === undefined || !this.#leads(id, this.#editKey))
		this.#boxes(
			needs,
			'needs',
			candidates.map(({ id, title: name }) => [id, name]),
		)
		const cardNeeds = (card.needs ?? []).filter((need) =>
			candidates.some((candidate) => candidate.id === need),
		)
		const values: Record<string, FieldValue> = {
			title: card.title,
			tag: card.tag,
			...(card.due !== undefined && card.due !== '' ? { due: card.due } : {}),
			...(card.notes.trim() !== '' ? { notes: card.notes } : {}),
			...(card.owners !== undefined && card.owners.length > 0 ? { owners: card.owners } : {}),
			...(cardNeeds.length > 0 ? { needs: cardNeeds } : {}),
		}
		const document = new Form(this.#schema(candidates), {
			values,
			messages: {
				required: 'Enter a card title.',
				maximum: 'Use {limit} characters or fewer.',
			},
		})
		const titleFeedback = this.#form.querySelector<HTMLElement>('[data-board-feedback="title"]')
		const feedback = titleFeedback === null ? undefined : new Map([['title', titleFeedback]])
		this.#document = document
		try {
			this.#adapter = createVeneerForm(this.#form, document, {
				binding: {
					defer: true,
					...(feedback === undefined ? {} : { feedback }),
					on: { submit: (receipt) => this.#save(receipt) },
				},
			})
		} catch (error) {
			document.destroy()
			this.#document = undefined
			throw error
		}
		this.#dialog.show(button)
	}

	#boxes(root: Element, name: string, items: ReadonlyArray<readonly [string, string]>): void {
		root.replaceChildren(
			...items.map(([value, text]) => {
				const label = buildElement(
					root.ownerDocument,
					'label',
					'd-flex align-items-center gap-2 lh-lg py-2',
				)
				const box = buildElement(root.ownerDocument, 'input', 'form-check-input flex-shrink-0 m-0')
				box.type = 'checkbox'
				box.name = name
				box.value = value
				label.append(box, buildElement(root.ownerDocument, 'span', '', text))
				return label
			}),
		)
	}

	#schema(candidates: readonly BoardCard[]): FormSchema {
		return {
			label: 'Card editor',
			fields: [
				{
					control: 'text',
					name: 'title',
					label: 'Card title',
					rule: { required: true, maximum: 120 },
				},
				{
					control: 'select',
					name: 'tag',
					label: 'Label',
					default: this.#tags[0] ?? 'Content',
					choices: this.#tags.map((value) => ({ value, label: value })),
				},
				{ control: 'date', name: 'due', label: 'Due' },
				{ control: 'editor', name: 'notes', label: 'Notes', rule: { maximum: 800 } },
				{
					control: 'checkbox',
					name: 'owners',
					label: 'Owners',
					choices: this.#people.map((value) => ({ value, label: value })),
				},
				{
					control: 'checkbox',
					name: 'needs',
					label: 'Needs',
					choices: candidates.map(({ id, title }) => ({ value: id, label: title })),
				},
			],
		}
	}

	// A clean or confirmed Cancel drops the draft before the editor hides, so the hide guard lets it
	// close.
	#discard(): void {
		if (this.#dialog.phase !== 'shown') return
		this.#release()
		this.#dialog.hide()
	}

	// Changed fields turn Close, Escape, and the backdrop into an arming press of Cancel, so every exit
	// that would lose them passes through Cancel's second press.
	#guard(event: Event): void {
		if (this.#document?.dirty !== true) return
		event.preventDefault()
		if (!this.#confirm.armed) this.#cancel.click()
	}

	// One state line holds the note and the discard warning, and the armed Cancel keeps its word, so
	// arming moves neither button.
	#warn(): void {
		const armed = this.#confirm.armed
		fillReset(this.#cancel, armed)
		writeState(
			this.#warning,
			armed ? 'Press Cancel again to drop your changes.' : 'Changes last for this page session.',
			armed ? 'warning' : 'secondary',
		)
	}

	#save(receipt: FormSubmission): void {
		const document = this.#document
		const id = this.#editKey
		if (
			document === undefined ||
			id === undefined ||
			document.pending !== receipt ||
			receipt.signal.aborted
		)
			return
		const values = receipt.values
		const due = typeof values.due === 'string' ? values.due.trim() : ''
		const owners = Array.isArray(values.owners)
			? values.owners.filter((entry): entry is string => typeof entry === 'string')
			: []
		const needs = Array.isArray(values.needs)
			? values.needs.filter((entry): entry is string => typeof entry === 'string')
			: []
		const card: BoardCard = {
			id,
			title: String(values.title ?? '').trim(),
			notes: String(values.notes ?? '').trim(),
			tag: String(values.tag ?? this.#tags[0] ?? 'Content'),
			...(due === '' ? {} : { due }),
			...(owners.length === 0 ? {} : { owners }),
			...(needs.length === 0 ? {} : { needs }),
		}
		if (!document.accept(receipt)) return
		this.#columns = this.#columns.map((column) => ({
			...column,
			cards: column.cards.map((candidate) => (candidate.id === id ? card : candidate)),
		}))
		if (this.#filter !== '' && card.tag !== this.#filter)
			this.#selected = this.#selected.filter((key) => key !== id)
		this.#render()
		this.#announce(`${card.title} updated.`, 'success')
		this.#dialog.hide()
	}

	#release(): void {
		const document = this.#document
		if (document?.pending !== undefined) document.abort(document.pending)
		this.#adapter?.destroy()
		document?.destroy()
		this.#adapter = undefined
		this.#document = undefined
	}

	#announce(message: string, tone: SpecimenTone): void {
		writeState(this.#state, message, tone)
	}
}

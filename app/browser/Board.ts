import type {
	VeneerConfirmInterface,
	VeneerDragCommitHandler,
	VeneerDragProposal,
	VeneerDragTransfer,
	VeneerDragInterface,
	VeneerDragRefuseHandler,
	VeneerDragSelectionHandler,
	BootstrapDropdownInterface,
	BootstrapModalInterface,
} from '@src/browser'
import type { BoardCard, BoardColumn, SpecimenTone } from './types.js'
import {
	createVeneerConfirm,
	createVeneerDrag,
	createBootstrapDropdown,
	createBootstrapModal,
	BOOTSTRAP_MODAL_EVENTS,
} from '@src/browser'
import { BOARD_COLUMNS, BOARD_MOVEMENTS } from './constants.js'
import { createIcon } from './factories.js'
import { buildElement, showPane, writeState } from './helpers.js'
import { BOARD_TEMPLATE } from './templates.js'

/**
 * Owns the page-session board model and its keyed drag projection.
 *
 * @remarks
 * While the card editor's fields differ from what it opened with, Cancel confirms with a second
 * press, and Close, Escape, and the backdrop arm Cancel instead of closing; the footer's state line
 * turns to the discard warning while it is armed. A card that waits for other cards shows a lock
 * beside their names, and the last column refuses it by every input until each of them stands there
 * or moves there beside it. The state line of the toolbar reports each move, refusal, and edit.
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
	readonly #cancel: HTMLButtonElement
	readonly #warning: HTMLElement
	readonly #state: HTMLElement
	readonly #confirm: VeneerConfirmInterface
	readonly #commit: VeneerDragCommitHandler = this.#move.bind(this)
	readonly #selection: VeneerDragSelectionHandler = this.#members.bind(this)
	#columns: readonly BoardColumn[] = BOARD_COLUMNS
	#selected: readonly string[] = []
	#editing: string | undefined
	#opener: HTMLElement | undefined
	// What the editor's fields held when it opened; absent while no draft is open.
	#baseline: Pick<BoardCard, 'title' | 'notes' | 'needs'> | undefined
	// Why the last column refused the gesture that runs; absent while it refused nothing.
	#reason: string | undefined
	#sequence = 0

	/** Mounts the board and binds one commit callback across its columns.
	 * @param host - Empty example region for this lifetime.
	 */
	constructor(host: HTMLElement) {
		this.#host = host
		host.insertAdjacentHTML('beforeend', BOARD_TEMPLATE)
		const document = host.ownerDocument
		const columns = host.querySelector('[data-board-columns]')
		const dialog = host.querySelector<HTMLElement>('#board-editor')
		const selection = host.querySelector('[data-board-selection]')
		const clear = host.querySelector('[data-board-clear]')
		const cancel = host.querySelector<HTMLButtonElement>('button[data-board-cancel]')
		const warning = host.querySelector<HTMLElement>('[data-board-warning]')
		const state = host.querySelector<HTMLElement>('[data-board-state]')
		if (
			columns === null ||
			dialog === null ||
			selection === null ||
			clear === null ||
			cancel === null ||
			warning === null ||
			state === null
		)
			throw new Error(
				'Board template is incomplete: columns, editor, selection, clear, the state line, and the editor footer are required',
			)
		this.#dialog = createBootstrapModal(dialog)
		this.#cancel = cancel
		this.#warning = warning
		this.#state = state
		this.#confirm = createVeneerConfirm(cancel, {
			kept: true,
			when: () => this.#dirty(),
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
			const count = document.createElement('span')
			count.setAttribute('data-board-count', column.id)
			// The badge shows the figure alone; the hidden noun lets the region name read "2 cards".
			total.append(count, buildElement(document, 'span', 'visually-hidden'))
			header.append(heading, total)
			const body = buildElement(
				document,
				'div',
				'card-body d-flex flex-column position-relative p-2',
			)
			// The hint stands one card high, and the empty list covers the whole column to take a drop.
			const hint = buildElement(
				document,
				'p',
				'small text-body-secondary mb-0 py-5 px-3 border border-dashed rounded text-center',
				'Drop a card here, or use its menu.',
			)
			hint.setAttribute('data-board-empty', column.id)
			hint.hidden = true
			const list = buildElement(
				document,
				'ul',
				'drag-primary list-unstyled d-flex flex-column gap-2 flex-grow-1 mb-0',
			)
			list.id = `board-${column.id}`
			list.setAttribute('aria-label', column.title)
			list.setAttribute('data-vn-drag', 'release-board')
			this.#lists.set(column.id, list)
			body.append(hint, list)
			panel.append(header, body)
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
					on: {
						start: () => {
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
							const card = event.detail.anchor
							const members = event.detail.members
							const destination = card.parentElement
							const first =
								destination === null ? -1 : [...destination.children].indexOf(members[0] ?? card)
							const freed = this.#free(members)
							this.#announce(
								freed.length > 0
									? `${this.#name(freed)} can move to ${this.#columns.at(-1)?.title}.`
									: members.length === 1
										? `${card.getAttribute('aria-label') ?? 'Card'} moved to ${destination?.getAttribute('aria-label') ?? 'the board'}.`
										: `${members.length} cards moved to ${destination?.getAttribute('aria-label') ?? 'the board'}, positions ${first + 1}–${first + members.length}.`,
								'success',
							)
						},
					},
				}),
			)
			// The state line shows each result, so the engine's own position sentence is spoken alone.
			list.nextElementSibling?.classList.add('visually-hidden')
		}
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
		dialog
			.querySelector('form')
			?.addEventListener('submit', (event) => this.#save(event), { signal: this.#lifetime.signal })
		dialog.addEventListener(
			BOOTSTRAP_MODAL_EVENTS.shown,
			() => dialog.querySelector<HTMLInputElement>('#board-card-title')?.focus(),
			{ signal: this.#lifetime.signal },
		)
		dialog.addEventListener(BOOTSTRAP_MODAL_EVENTS.hide, (event) => this.#guard(event), {
			signal: this.#lifetime.signal,
		})
		dialog.addEventListener(
			BOOTSTRAP_MODAL_EVENTS.hidden,
			() => {
				this.#baseline = undefined
				this.#opener?.focus()
			},
			{ signal: this.#lifetime.signal },
		)
	}

	/** Releases controllers, the Cancel confirmation, and the editor without persisting session data. */
	destroy(): void {
		this.#lifetime.abort()
		this.#confirm.destroy()
		this.#warn()
		this.#baseline = undefined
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
				this.#selected.includes(child.getAttribute('data-vn-key') ?? '') &&
				child.querySelector<HTMLInputElement>('[data-board-select]')?.checked === true,
		)
	}

	// Names the cards in one phrase, in board order.
	#name(cards: readonly BoardCard[]): string {
		return new Intl.ListFormat('en').format(cards.map((card) => card.title))
	}

	// Lists the cards that a card needs and that neither stand in the last column nor move with it.
	#pending(card: BoardCard, moved: readonly string[] = []): readonly BoardCard[] {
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
			.find((card) => this.#pending(card, keys).length > 0)
		const count = held === undefined ? 0 : this.#pending(held, keys).length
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
					this.#pending(card).length === 0,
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
		const remaining = target.cards.filter((card) => !keys.has(card.id))
		const index =
			proposal.before === undefined
				? remaining.length
				: remaining.findIndex((card) => card.id === proposal.before)
		if (index < 0 || index !== proposal.to || !Number.isInteger(proposal.to)) return false
		this.#columns = this.#columns.map((column) => {
			if (column.id === target.id)
				return {
					...column,
					cards: [...remaining.slice(0, index), ...members, ...remaining.slice(index)],
				}
			if (column.id === source.id)
				return { ...column, cards: column.cards.filter((card) => !keys.has(card.id)) }
			return column
		})
		this.#render()
		return true
	}

	#render(): void {
		const document = this.#host.ownerDocument
		const focused = document.activeElement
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
		const total = this.#host.querySelector('[data-board-total]')
		const size = this.#columns.flatMap((column) => column.cards).length
		if (total !== null) total.textContent = `${size} ${size === 1 ? 'card' : 'cards'}`
		for (const [columnIndex, column] of this.#columns.entries()) {
			const count = this.#host.querySelector(`[data-board-count="${column.id}"]`)
			if (count !== null) {
				count.textContent = String(column.cards.length)
				const noun = count.nextElementSibling
				if (noun !== null) noun.textContent = column.cards.length === 1 ? ' card' : ' cards'
			}
			const list = this.#lists.get(column.id)
			if (list === undefined) continue
			for (const [index, card] of column.cards.entries()) {
				const node = this.#nodes.get(card.id) ?? this.#build(document, card)
				node.setAttribute('aria-label', card.title)
				node.classList.toggle('border-primary', this.#selected.includes(card.id))
				node.classList.toggle('bg-primary-subtle', this.#selected.includes(card.id))
				const title = node.querySelector('[data-card-title]')
				const notes = node.querySelector('[data-card-notes]')
				if (title !== null) title.textContent = card.title
				if (notes !== null) notes.textContent = card.notes
				const lock = node.querySelector<HTMLElement>('[data-card-lock]')
				const needs = node.querySelector<HTMLElement>('[data-card-needs]')
				const open = columnIndex === this.#columns.length - 1 ? [] : this.#pending(card)
				if (lock !== null) {
					lock.classList.toggle('d-flex', open.length > 0)
					lock.classList.toggle('d-none', open.length === 0)
				}
				if (needs !== null) needs.textContent = `Needs ${this.#name(open)}.`
				const checkbox = node.querySelector<HTMLInputElement>('[data-board-select]')
				if (checkbox !== null) checkbox.checked = this.#selected.includes(card.id)
				const indexes = this.#selected.includes(card.id)
					? column.cards.flatMap((candidate, position) =>
							this.#selected.includes(candidate.id) ? [position] : [],
						)
					: [index]
				const first = indexes[0] ?? index
				const last = indexes[indexes.length - 1] ?? index
				for (const button of node.querySelectorAll('button')) {
					const name = `${button.getAttribute('data-board-label') ?? button.textContent} ${card.title}`
					button.setAttribute('aria-label', name)
					const command = button.getAttribute('command')
					// Each button of the card shows its glyph alone, so its title states its name.
					if (command === null) {
						button.title = name
						// The tint of a checked card shows through the buttons at rest.
						button.classList.toggle('bg-transparent', this.#selected.includes(card.id))
						continue
					}
					button.setAttribute('commandfor', list.id)
					button.disabled =
						(command === '--previous' && first === 0) ||
						(command === '--next' && last === column.cards.length - 1) ||
						(command === '--first' && indexes.every((position, offset) => position === offset)) ||
						(command === '--last' &&
							indexes.every(
								(position, offset) => position === column.cards.length - indexes.length + offset,
							)) ||
						(command === '--backward' && columnIndex === 0) ||
						(command === '--forward' && columnIndex === this.#columns.length - 1)
				}
				list.append(node)
			}
			const vacant = column.cards.length === 0
			for (const name of [
				'position-absolute',
				'top-0',
				'end-0',
				'bottom-0',
				'start-0',
				'm-2',
				'rounded',
			])
				list.classList.toggle(name, vacant)
			const hint = this.#host.querySelector<HTMLElement>(`[data-board-empty="${column.id}"]`)
			if (hint !== null) hint.hidden = !vacant
		}
		if (focused instanceof HTMLElement && focused.isConnected) {
			if (focused instanceof HTMLButtonElement && focused.disabled)
				focused.closest('[data-vn-key]')?.querySelector<HTMLButtonElement>('[draggable]')?.focus()
			else focused.focus({ preventScroll: true })
		}
	}

	// Builds one card's node with its grip, Edit, and move menu, and keeps it for later renders.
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
		metadata.append(
			tag,
			buildElement(document, 'span', 'small text-body-secondary min-w-0', card.id),
			actions,
		)
		body.append(metadata, check, notes, lock)
		node.append(body)
		this.#menus.push(
			createBootstrapDropdown(toggle, {
				on: {
					hidden: (event) => {
						const target = event.clickEvent?.target
						if (
							target instanceof Element &&
							menu.contains(target) &&
							target.closest('button[command]') !== null
						)
							grip.focus({ preventScroll: true })
					},
				},
			}),
		)
		this.#nodes.set(card.id, node)
		return node
	}

	#open(event: Event): void {
		const target = event.target
		if (!(target instanceof Element)) return
		const button = target.closest<HTMLElement>('[data-board-add], [data-board-edit]')
		if (button === null) return
		this.#editing = button.getAttribute('data-board-edit') ?? undefined
		this.#opener = button
		const card = this.#columns
			.flatMap((column) => column.cards)
			.find((candidate) => candidate.id === this.#editing)
		const title = this.#host.querySelector<HTMLInputElement>('#board-card-title')
		const notes = this.#host.querySelector<HTMLTextAreaElement>('#board-notes')
		const heading = this.#host.querySelector('#board-editor-title')
		const needs = this.#host.querySelector('[data-board-needs]')
		if (title === null || notes === null || heading === null || needs === null) return
		title.value = card?.title ?? ''
		notes.value = card?.notes ?? ''
		// A card that already waits for this one is no choice, because the two would hold each other.
		needs.replaceChildren(
			...this.#columns
				.flatMap((column) => column.cards)
				.filter(({ id }) => this.#editing === undefined || !this.#leads(id, this.#editing))
				.map(({ id, title: name }) => {
					const label = buildElement(
						needs.ownerDocument,
						'label',
						'd-flex align-items-center gap-2 lh-lg py-2',
					)
					const box = buildElement(
						needs.ownerDocument,
						'input',
						'form-check-input flex-shrink-0 m-0',
					)
					box.type = 'checkbox'
					box.value = id
					box.checked = card?.needs?.includes(id) === true
					label.append(box, buildElement(needs.ownerDocument, 'span', '', name))
					return label
				}),
		)
		title.classList.remove('is-invalid')
		title.removeAttribute('aria-invalid')
		heading.textContent = card === undefined ? 'Add card' : 'Edit card'
		this.#baseline = { title: title.value, notes: notes.value, needs: this.#picked() }
		this.#dialog.show(button)
	}

	// Lists the ids of the cards checked under Needs in the editor.
	#picked(): readonly string[] {
		return Array.from(
			this.#host.querySelectorAll<HTMLInputElement>('[data-board-needs] input:checked'),
			(box) => box.value,
		)
	}

	// Reports whether the editor's fields differ from what it opened with.
	#dirty(): boolean {
		const baseline = this.#baseline
		const title = this.#host.querySelector<HTMLInputElement>('#board-card-title')
		const notes = this.#host.querySelector<HTMLTextAreaElement>('#board-notes')
		return (
			baseline !== undefined &&
			(title?.value !== baseline.title ||
				notes?.value !== baseline.notes ||
				this.#picked().join(' ') !== baseline.needs?.join(' '))
		)
	}

	// A clean or confirmed Cancel drops the draft before the editor hides, so the hide guard lets it
	// close.
	#discard(): void {
		if (this.#dialog.phase !== 'shown') return
		this.#baseline = undefined
		this.#dialog.hide()
	}

	// Changed fields turn Close, Escape, and the backdrop into an arming press of Cancel, so every exit
	// that would lose them passes through Cancel's second press.
	#guard(event: Event): void {
		if (!this.#dirty()) return
		event.preventDefault()
		if (!this.#confirm.armed) this.#cancel.click()
	}

	// One state line holds the note and the discard warning, and the armed Cancel keeps its word, so
	// arming moves neither button.
	#warn(): void {
		const armed = this.#confirm.armed
		this.#cancel.classList.toggle('btn-danger', armed)
		this.#cancel.classList.toggle('btn-body', !armed)
		writeState(
			this.#warning,
			armed ? 'Press Cancel again to drop your changes.' : 'Changes last for this page session.',
			armed ? 'warning' : 'secondary',
		)
	}

	#save(event: Event): void {
		event.preventDefault()
		const title = this.#host.querySelector<HTMLInputElement>('#board-card-title')
		const notes = this.#host.querySelector<HTMLTextAreaElement>('#board-notes')
		if (title === null || notes === null) return
		if (title.value.trim() === '') {
			title.classList.add('is-invalid')
			title.setAttribute('aria-invalid', 'true')
			title.focus()
			return
		}
		const id = this.#editing ?? `card-${++this.#sequence}`
		const existing = this.#columns
			.flatMap((column) => column.cards)
			.find((candidate) => candidate.id === id)
		const needs = this.#picked()
		const card = {
			id,
			title: title.value.trim(),
			notes: notes.value.trim(),
			tag: existing?.tag ?? 'Task',
			...(needs.length === 0 ? {} : { needs }),
		}
		this.#columns = this.#columns.map((column, index) => ({
			...column,
			cards:
				this.#editing === undefined && index === 0
					? [...column.cards, card]
					: column.cards.map((candidate) => (candidate.id === id ? card : candidate)),
		}))
		this.#render()
		this.#opener =
			this.#nodes.get(id)?.querySelector<HTMLButtonElement>('[data-board-edit]') ?? this.#opener
		this.#announce(
			`${card.title} ${this.#editing === undefined ? `added to ${this.#columns[0]?.title}` : 'updated'}.`,
			'success',
		)
		this.#baseline = undefined
		this.#dialog.hide()
	}

	#announce(message: string, tone: SpecimenTone): void {
		writeState(this.#state, message, tone)
	}
}

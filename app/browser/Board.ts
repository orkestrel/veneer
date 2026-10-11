import type { DragCommitHandler, DragProposal, DragInterface, ModalInterface } from '@src/browser'
import type { BoardColumn } from './types.js'
import { createDrag, createModal, MODAL_EVENTS } from '@src/browser'
import { BOARD_COLUMNS, BOARD_MOVEMENTS } from './constants.js'
import { buildElement } from './helpers.js'
import { BOARD_TEMPLATE } from './templates.js'

/** Owns the page-session board model and its keyed drag projection. */
export class Board {
	readonly #host: HTMLElement
	readonly #lifetime = new AbortController()
	readonly #controllers: DragInterface[] = []
	readonly #nodes = new Map<string, HTMLElement>()
	readonly #lists = new Map<string, HTMLElement>()
	readonly #dialog: ModalInterface
	readonly #commit: DragCommitHandler = this.#move.bind(this)
	#columns: readonly BoardColumn[] = BOARD_COLUMNS
	#editing: string | undefined
	#opener: HTMLElement | undefined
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
		if (columns === null || dialog === null) throw new Error('Board template is incomplete')
		this.#dialog = createModal(dialog)

		for (const column of this.#columns) {
			const frame = buildElement(document, 'div', 'col-12 col-lg-4 workbench-column')
			const panel = buildElement(document, 'div', 'bg-body-tertiary rounded p-3 h-100')
			const heading = buildElement(
				document,
				'h2',
				'h6 d-flex align-items-center justify-content-between gap-2 mb-3',
				column.title,
			)
			const count = buildElement(document, 'span', 'badge bg-body-secondary text-body rounded-pill')
			count.setAttribute('data-board-count', column.id)
			heading.append(count)
			const list = buildElement(
				document,
				'ul',
				'board-target list-unstyled d-flex flex-column gap-3 mb-0',
			)
			list.id = `board-${column.id}`
			list.setAttribute('aria-label', column.title)
			list.setAttribute('aria-describedby', 'board-help')
			list.setAttribute('data-vn-drag', 'release-board')
			this.#lists.set(column.id, list)
			panel.append(heading, list)
			frame.append(panel)
			columns.append(frame)
		}
		this.#render()
		for (const list of this.#lists.values()) {
			this.#controllers.push(
				createDrag(list, {
					commit: this.#commit,
					on: {
						end: (event) => {
							if (!event.detail.moved) return
							const card = event.detail.item
							this.#announce(
								`${card.getAttribute('aria-label') ?? 'Card'} moved to ${card.parentElement?.getAttribute('aria-label') ?? 'the board'}.`,
							)
						},
					},
				}),
			)
		}
		host.addEventListener('click', (event) => this.#open(event), { signal: this.#lifetime.signal })
		dialog
			.querySelector('form')
			?.addEventListener('submit', (event) => this.#save(event), { signal: this.#lifetime.signal })
		dialog.addEventListener(
			MODAL_EVENTS.open,
			() => dialog.querySelector<HTMLInputElement>('#board-card-title')?.focus(),
			{ signal: this.#lifetime.signal },
		)
		dialog.addEventListener(MODAL_EVENTS.close, () => this.#opener?.focus(), {
			signal: this.#lifetime.signal,
		})
	}

	/** Releases controllers and the editor without persisting session data. */
	destroy(): void {
		this.#lifetime.abort()
		for (const controller of this.#controllers) controller.destroy()
		this.#dialog.destroy()
	}

	#move(proposal: DragProposal): boolean {
		const source = this.#columns.find((column) => this.#lists.get(column.id) === proposal.source)
		const target = this.#columns.find((column) => this.#lists.get(column.id) === proposal.target)
		const card = source?.cards.find((candidate) => candidate.id === proposal.key)
		if (source === undefined || target === undefined || card === undefined) return false
		if (
			proposal.before !== undefined &&
			!target.cards.some(
				(candidate) => candidate.id === proposal.before && candidate.id !== card.id,
			)
		)
			return false
		this.#columns = this.#columns.map((column) => {
			const cards = column.cards.filter((candidate) => candidate.id !== card.id)
			if (column.id !== target.id) return { ...column, cards }
			const index =
				proposal.before === undefined
					? cards.length
					: cards.findIndex((candidate) => candidate.id === proposal.before)
			if (index < 0) return column
			return { ...column, cards: [...cards.slice(0, index), card, ...cards.slice(index)] }
		})
		this.#render()
		return true
	}

	#render(): void {
		const document = this.#host.ownerDocument
		const focused = document.activeElement
		for (const [columnIndex, column] of this.#columns.entries()) {
			const count = this.#host.querySelector(`[data-board-count="${column.id}"]`)
			if (count !== null) {
				count.textContent = String(column.cards.length)
				count.setAttribute('aria-label', `${column.cards.length} cards`)
			}
			const list = this.#lists.get(column.id)
			if (list === undefined) continue
			for (const [index, card] of column.cards.entries()) {
				let node = this.#nodes.get(card.id)
				if (node === undefined) {
					node = buildElement(document, 'li', 'board-card card')
					node.setAttribute('data-vn-key', card.id)
					const body = buildElement(document, 'div', 'card-body p-3')
					const title = buildElement(document, 'h3', 'h6 mb-2')
					title.setAttribute('data-card-title', '')
					const notes = buildElement(document, 'p', 'small text-body-secondary mb-3')
					notes.setAttribute('data-card-notes', '')
					const actions = buildElement(document, 'div', 'd-flex flex-wrap gap-2')
					const grip = buildElement(document, 'button', 'btn btn-sm btn-outline-secondary', 'Move')
					grip.type = 'button'
					grip.draggable = true
					const edit = buildElement(document, 'button', 'btn btn-sm btn-link', 'Edit')
					edit.type = 'button'
					edit.setAttribute('data-board-edit', card.id)
					actions.append(grip, edit)
					const movements = buildElement(
						document,
						'div',
						'd-flex flex-wrap gap-3 border-top pt-2 mt-3',
					)
					for (const group of BOARD_MOVEMENTS) {
						const cluster = buildElement(document, 'div', 'd-flex align-items-center gap-2')
						cluster.append(buildElement(document, 'span', 'small text-body-secondary', group.label))
						const buttons = buildElement(document, 'div', 'btn-group btn-group-sm')
						buttons.setAttribute('role', 'group')
						buttons.setAttribute('aria-label', group.label)
						for (const [command, label, glyph] of group.commands) {
							if (command === undefined || label === undefined) continue
							const button = buildElement(
								document,
								'button',
								'btn btn-sm btn-outline-secondary',
								glyph,
							)
							button.type = 'button'
							button.setAttribute('command', command)
							button.setAttribute('data-board-label', label)
							button.title = label
							buttons.append(button)
						}
						cluster.append(buttons)
						movements.append(cluster)
					}
					body.append(title, notes, actions, movements)
					node.append(body)
					this.#nodes.set(card.id, node)
				}
				node.setAttribute('aria-label', card.title)
				const title = node.querySelector('[data-card-title]')
				const notes = node.querySelector('[data-card-notes]')
				if (title !== null) title.textContent = card.title
				if (notes !== null) notes.textContent = card.notes
				for (const button of node.querySelectorAll('button')) {
					button.setAttribute(
						'aria-label',
						`${button.getAttribute('data-board-label') ?? button.textContent} ${card.title}`,
					)
					const command = button.getAttribute('command')
					if (command === null) continue
					button.setAttribute('commandfor', list.id)
					button.disabled =
						(command === '--previous' && index === 0) ||
						(command === '--next' && index === column.cards.length - 1) ||
						(command === '--backward' && columnIndex === 0) ||
						(command === '--forward' && columnIndex === this.#columns.length - 1)
				}
				list.append(node)
			}
		}
		if (focused instanceof HTMLElement && focused.isConnected) {
			if (focused instanceof HTMLButtonElement && focused.disabled)
				focused.closest('li')?.querySelector<HTMLButtonElement>('[draggable]')?.focus()
			else focused.focus({ preventScroll: true })
		}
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
		if (title === null || notes === null || heading === null) return
		title.value = card?.title ?? ''
		notes.value = card?.notes ?? ''
		title.classList.remove('is-invalid')
		title.removeAttribute('aria-invalid')
		heading.textContent = card === undefined ? 'Add card' : 'Edit card'
		this.#dialog.show(button)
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
		const card = { id, title: title.value.trim(), notes: notes.value.trim() }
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
		this.#announce(`${card.title} ${this.#editing === undefined ? 'added' : 'updated'}.`)
		this.#dialog.hide()
	}

	#announce(message: string): void {
		const output = this.#host.querySelector<HTMLOutputElement>('output[aria-label="Board status"]')
		if (output !== null) output.value = message
	}
}

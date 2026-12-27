import type { GridInterface, GridRow } from '@orkestrel/table'
import type {
	VeneerConfirmInterface,
	VeneerResizerInterface,
	VeneerTableInterface,
} from '@src/browser'
import type { SpecimenTone } from './types.js'
import { createGrid } from '@orkestrel/table'
import { createVeneerConfirm, createVeneerResizer, createVeneerTable } from '@src/browser'
import { RECORD_ROWS, RECORD_SCHEMA } from './constants.js'
import {
	buildElement,
	matchesText,
	renderRecordDetail,
	renderRecordRow,
	showPane,
	writeState,
} from './helpers.js'
import { RECORDS_TEMPLATE } from './templates.js'

/**
 * Composes session records through Table managers, the native Bootstrap adapter, and resizable columns.
 *
 * @remarks
 * Reset returns every record to the sample and drops the held Undo. While a status differs from the
 * sample or Undo is held it confirms with a second press, and the status names the consequence while
 * it is armed; otherwise it only clears the filters and acts at once.
 */
export class Records {
	readonly #host: HTMLElement
	readonly #document: GridInterface
	readonly #binding: VeneerTableInterface
	readonly #resizer: VeneerResizerInterface
	readonly #state: HTMLElement
	readonly #search: HTMLInputElement
	readonly #wipe: HTMLElement
	readonly #confirm: VeneerConfirmInterface
	readonly #lifetime = new AbortController()
	#undo: readonly GridRow[] | undefined
	// Whether the state line shows the warning of an armed Reset in the place of the last result.
	#warned = false
	// The last result, which returns when Reset disarms.
	#result: readonly [string, SpecimenTone] = ['Ready. Check records to review them.', 'secondary']

	/** Mounts the resettable records example.
	 * @param host - Example region with its title and lead already mounted.
	 */
	constructor(host: HTMLElement) {
		this.#host = host
		host.insertAdjacentHTML('beforeend', RECORDS_TEMPLATE)
		const table = host.querySelector('table')
		const reset = host.querySelector<HTMLButtonElement>('button[data-record-reset]')
		const state = host.querySelector<HTMLElement>('[data-record-state]')
		const search = host.querySelector<HTMLInputElement>('#records-search')
		const wipe = host.querySelector<HTMLElement>('[data-record-wipe]')
		if (table === null || reset === null || state === null || search === null || wipe === null)
			throw new Error('Records template is incomplete')
		this.#state = state
		this.#search = search
		this.#wipe = wipe
		this.#document = createGrid(RECORD_SCHEMA, {
			rows: RECORD_ROWS,
			matchers: { title: matchesText },
			limit: 5,
			on: {
				write: () => this.#refresh(),
				select: () => this.#refresh(),
				filter: () => {
					this.#refresh()
					this.#rewind()
				},
				paginate: () => {
					this.#refresh()
					this.#rewind()
				},
				sort: (orders) => {
					this.#refresh()
					this.#rewind()
					const order = orders[0]
					this.#announce(
						order === undefined
							? 'Sample order restored.'
							: `Sorted by ${order.column}, ${order.direction}.`,
					)
				},
			},
		})
		this.#binding = createVeneerTable(table, this.#document, {
			binding: {
				row: renderRecordRow,
				detail: renderRecordDetail,
				scope: host,
				describe: {
					range: (range) =>
						range.count === 0
							? 'No matching records'
							: `${range.first}–${range.last} of ${range.count} records`,
				},
				// The page items follow the buttons the binding drew last.
				on: { render: () => this.#pager() },
			},
		})
		this.#resizer = createVeneerResizer(table)
		this.#confirm = createVeneerConfirm(reset, {
			kept: true,
			when: () => this.#changed(),
			on: {
				arm: () => {
					reset.classList.replace('btn-body', 'btn-danger')
					this.#warned = true
					writeState(this.#state, 'Press Reset again to drop your reviews.', 'warning')
				},
				disarm: () => {
					reset.classList.replace('btn-danger', 'btn-body')
					if (this.#warned) this.#announce(...this.#result)
				},
			},
		})
		host.addEventListener(
			'input',
			(event) => {
				if (event.target === this.#search && (!(event instanceof InputEvent) || !event.isComposing))
					this.#filter()
			},
			{ signal: this.#lifetime.signal },
		)
		host.addEventListener('compositionend', () => this.#filter(), { signal: this.#lifetime.signal })
		host.addEventListener(
			'change',
			(event) => {
				if (!(event.target instanceof HTMLSelectElement)) return
				if (event.target.id === 'records-status') this.#filter()
			},
			{ signal: this.#lifetime.signal },
		)
		host.addEventListener('click', (event) => this.#act(event), { signal: this.#lifetime.signal })
		this.#refresh()
	}

	/** Releases the Reset confirmation, the resizer, and the borrowed binding before destroying the owned Table document. */
	destroy(): void {
		this.#lifetime.abort()
		this.#confirm.destroy()
		this.#resizer.destroy()
		this.#binding.destroy()
		this.#document.destroy()
	}

	#filter(): void {
		const status = this.#host.querySelector<HTMLSelectElement>('#records-status')
		if (status === null) return
		const text = this.#search.value.trim()
		this.#document.filter.remove()
		if (text !== '') this.#document.filter.set({ column: 'title', operator: 'contains', text })
		if (status.value !== '')
			this.#document.filter.set({ column: 'status', operator: 'equals', value: status.value })
		this.#document.pagination.move(1)
		this.#refresh()
		const { count } = this.#document
		this.#announce(`${count} matching ${count === 1 ? 'record' : 'records'}.`)
	}

	// Returns the selected records, whichever page or filter hides them, that a review would change.
	#unreviewed(): readonly GridRow[] {
		return this.#document.rows
			.rows()
			.filter(
				(row) =>
					typeof row.id === 'string' &&
					this.#document.selection.keys.has(row.id) &&
					row.status !== 'Reviewed',
			)
	}

	// Reports whether Reset would lose work: a status that differs from the sample, or a held Undo.
	#changed(): boolean {
		const sample = new Map(RECORD_ROWS.map((row) => [row.id, row.status]))
		return (
			this.#undo !== undefined ||
			this.#document.rows.rows().some((row) => sample.get(row.id) !== row.status)
		)
	}

	#act(event: Event): void {
		if (!(event.target instanceof Element)) return
		const button = event.target.closest('button')
		if (button === null || button.disabled) return
		if (button.hasAttribute('data-record-clear') || button.hasAttribute('data-record-reset')) {
			const status = this.#host.querySelector<HTMLSelectElement>('#records-status')
			this.#search.value = ''
			if (status !== null) status.value = ''
			if (button.hasAttribute('data-record-reset')) {
				this.#document.clear()
				this.#document.rows.add(RECORD_ROWS)
				this.#document.pagination.resize(5)
				this.#undo = undefined
			}
			this.#filter()
			this.#search.focus()
		} else if (button.hasAttribute('data-record-review')) {
			const unreviewed = this.#unreviewed()
			if (unreviewed.length === 0) return
			this.#undo = unreviewed
			this.#document.rows.update(unreviewed.map((row) => ({ ...row, status: 'Reviewed' })))
			this.#announce(
				`${unreviewed.length} selected ${unreviewed.length === 1 ? 'record' : 'records'} marked reviewed.`,
				'success',
			)
			this.#refresh()
		} else if (button.hasAttribute('data-record-undo') && this.#undo !== undefined) {
			this.#document.rows.replace(this.#undo)
			this.#undo = undefined
			this.#announce('Review undone. Previous statuses restored.')
			this.#refresh()
		}
	}

	#refresh(): void {
		const table = this.#document
		const held = this.#host.ownerDocument.activeElement
		const selected = this.#host.querySelector('[data-record-selected]')
		const { size } = table.selection.keys
		// The count takes the place of the caption beside the check box while records are selected.
		if (selected !== null) {
			selected.replaceChildren(
				...(size === 0
					? []
					: [
							`${size} selected`,
							buildElement(selected.ownerDocument, 'span', 'd-none d-sm-inline', ' across pages'),
						]),
			)
			showPane(selected.parentElement, size === 0 ? 0 : 1)
		}
		const review = this.#host.querySelector<HTMLButtonElement>('[data-record-review]')
		if (review !== null) review.disabled = this.#unreviewed().length === 0
		const undo = this.#host.querySelector<HTMLButtonElement>('[data-record-undo]')
		if (undo !== null) undo.disabled = this.#undo === undefined
		// A filter that matches nothing folds the header and the rows into one row inside the frame, and
		// the sideways hint goes with the columns it describes.
		const none = table.count === 0
		this.#host.querySelector('table')?.classList.toggle('h-100', none)
		const body = this.#host.querySelector('tbody')
		if (body !== null) body.hidden = none
		const empty = this.#host.querySelector<HTMLElement>('[data-record-empty]')
		if (empty !== null) empty.hidden = !none
		const header = this.#host.querySelector('table')?.tHead
		if (header !== null && header !== undefined) header.hidden = none
		const hint = this.#host.querySelector<HTMLElement>('#records-table-help')
		if (hint !== null) hint.hidden = none
		this.#wipe.classList.toggle('invisible', this.#search.value === '')
		const checkbox = this.#host.querySelector<HTMLInputElement>('[data-table-page]')
		if (checkbox !== null) checkbox.disabled = table.view.length === 0
		// Focus leaves a control that went inactive for the one that answers it, or the search field.
		if (held instanceof HTMLButtonElement && held.disabled && (held === review || held === undo)) {
			const partner = held === review ? undo : review
			const target = partner !== null && !partner.disabled ? partner : this.#search
			target.focus()
		}
	}

	// Marks each page item disabled with the button the binding disabled.
	#pager(): void {
		for (const button of this.#host.querySelectorAll<HTMLButtonElement>('[data-table-move]'))
			button.closest('.page-item')?.classList.toggle('disabled', button.disabled)
	}

	// Opens the rows from their top after a change that keeps the region's height and its sideways offset.
	#rewind(): void {
		const region = this.#host.querySelector<HTMLElement>('.table-responsive')
		if (region !== null) region.scrollTop = 0
	}

	#announce(message: string, tone: SpecimenTone = 'secondary'): void {
		this.#warned = false
		this.#result = [message, tone]
		writeState(this.#state, message, tone)
	}
}

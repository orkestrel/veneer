import type { GridInterface, GridRow } from '@orkestrel/table'
import type {
	VeneerConfirmInterface,
	VeneerResizerInterface,
	VeneerTableInterface,
} from '@src/browser'
import type { SpecimenTone } from './types.js'
import { createGrid } from '@orkestrel/table'
import {
	VeneerMarkupPolicy,
	createVeneerConfirm,
	createVeneerResizer,
	createVeneerTable,
	returnFocus,
	showPane,
	writeStatus,
} from '@src/browser'
import { RECORD_ROWS, RECORD_SCHEMA } from './constants.js'
import { buildElement, matchesText, renderRecordDetail, renderRecordRow } from './helpers.js'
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
	readonly #confirm: VeneerConfirmInterface
	readonly #lifetime = new AbortController()
	#undo: readonly GridRow[] | undefined

	/** Mounts the resettable records example.
	 * @param host - Example region with its title and lead already mounted.
	 */
	constructor(host: HTMLElement) {
		this.#host = host
		host.insertAdjacentHTML(
			'beforeend',
			new VeneerMarkupPolicy(host.ownerDocument.defaultView ?? window).trust(RECORDS_TEMPLATE),
		)
		const table = host.querySelector('table')
		const reset = host.querySelector<HTMLButtonElement>('button[data-record-reset]')
		const state = host.querySelector<HTMLElement>('[data-record-state]')
		const search = host.querySelector<HTMLInputElement>('#records-search')
		if (table === null || reset === null || state === null || search === null)
			throw new Error('Records template is incomplete')
		this.#state = state
		this.#search = search
		this.#document = createGrid(RECORD_SCHEMA, {
			rows: RECORD_ROWS,
			matchers: { title: matchesText },
			limit: 5,
			on: {
				write: () => this.#refresh(),
				select: () => this.#refresh(),
				filter: () => this.#refresh(),
				paginate: () => this.#refresh(),
				sort: (orders) => {
					this.#refresh()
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
			},
		})
		this.#resizer = createVeneerResizer(table)
		this.#confirm = createVeneerConfirm(reset, {
			when: () => this.#changed(),
			describe: () => 'Press Reset again to drop your reviews.',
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
			if (button.hasAttribute('data-record-clear'))
				returnFocus(button, undefined, { fallback: [this.#search] })
			else this.#search.focus()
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
		const undo = this.#host.querySelector<HTMLButtonElement>('[data-record-undo]')
		const reviewOff = this.#unreviewed().length === 0
		const undoOff = this.#undo === undefined
		if (review !== null && !reviewOff) review.disabled = false
		if (undo !== null && !undoOff) undo.disabled = false
		if (review !== null && reviewOff && !review.disabled) {
			returnFocus(review, undefined, { fallback: [...(undo ? [undo] : []), this.#search] })
			review.disabled = true
		}
		if (undo !== null && undoOff && !undo.disabled) {
			returnFocus(undo, undefined, { fallback: [...(review ? [review] : []), this.#search] })
			undo.disabled = true
		}
		// The sideways hint goes with the columns when the table folds into its empty part.
		const hint = this.#host.querySelector<HTMLElement>('#records-table-help')
		if (hint !== null) hint.hidden = table.count === 0
	}

	#announce(message: string, tone: SpecimenTone = 'secondary'): void {
		writeStatus(this.#state, message, tone)
	}
}

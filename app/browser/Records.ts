import type { TableInterface, TableRow } from '@orkestrel/table'
import type { VeneerTableInterface } from '@src/browser'
import { createTable } from '@orkestrel/table'
import { createVeneerTable } from '@src/browser'
import { RECORD_ROWS, RECORD_SCHEMA } from './constants.js'
import { createIcon } from './factories.js'
import { renderRecordDetail, renderRecordRow } from './helpers.js'
import { RECORDS_TEMPLATE } from './templates.js'

/** Composes session records through Table managers and the native Bootstrap adapter. */
export class Records {
	readonly #host: HTMLElement
	readonly #document: TableInterface
	readonly #binding: VeneerTableInterface
	readonly #lifetime = new AbortController()
	#undo: readonly TableRow[] | undefined

	/** Mounts the resettable records example.
	 * @param host - Example region with its title and lead already mounted.
	 */
	constructor(host: HTMLElement) {
		this.#host = host
		host.insertAdjacentHTML('beforeend', RECORDS_TEMPLATE)
		const table = host.querySelector('table')
		if (table === null) throw new Error('Records template is incomplete')
		this.#document = createTable(RECORD_SCHEMA, {
			rows: RECORD_ROWS,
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
				// The chevrons follow the rows the binding drew last, which are fresh on a page's first visit.
				on: { render: () => this.#glyph() },
			},
		})
		host.addEventListener(
			'input',
			(event) => {
				if (
					event.target instanceof HTMLInputElement &&
					event.target.id === 'records-search' &&
					(!(event instanceof InputEvent) || !event.isComposing)
				)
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
				if (event.target.hasAttribute('data-record-limit'))
					this.#document.pagination.resize(Number(event.target.value))
			},
			{ signal: this.#lifetime.signal },
		)
		host.addEventListener('click', (event) => this.#act(event), { signal: this.#lifetime.signal })
		this.#refresh()
	}

	/** Releases the borrowed binding before destroying the owned Table document. */
	destroy(): void {
		this.#lifetime.abort()
		this.#binding.destroy()
		this.#document.destroy()
	}

	#filter(): void {
		const search = this.#host.querySelector<HTMLInputElement>('#records-search')
		const status = this.#host.querySelector<HTMLSelectElement>('#records-status')
		if (search === null || status === null) return
		this.#document.filter.remove()
		if (search.value.trim() !== '')
			this.#document.filter.set({
				column: 'title',
				operator: 'contains',
				text: search.value.trim(),
			})
		if (status.value !== '')
			this.#document.filter.set({ column: 'status', operator: 'equals', value: status.value })
		this.#document.pagination.move(1)
		this.#refresh()
		this.#announce(`${this.#document.count} matching records.`)
	}

	// Returns the selected records, whichever page or filter hides them, that a review would change.
	#pending(): readonly TableRow[] {
		return this.#document.rows
			.rows()
			.filter(
				(row) =>
					typeof row.id === 'string' &&
					this.#document.selection.keys.has(row.id) &&
					row.status !== 'Reviewed',
			)
	}

	#act(event: Event): void {
		if (!(event.target instanceof Element)) return
		const button = event.target.closest('button')
		if (button === null || button.disabled) return
		if (button.hasAttribute('data-record-previous'))
			this.#document.pagination.move(this.#document.pagination.page - 1)
		else if (button.hasAttribute('data-record-next'))
			this.#document.pagination.move(this.#document.pagination.page + 1)
		else if (button.hasAttribute('data-record-clear') || button.hasAttribute('data-record-reset')) {
			const search = this.#host.querySelector<HTMLInputElement>('#records-search')
			const status = this.#host.querySelector<HTMLSelectElement>('#records-status')
			if (search !== null) search.value = ''
			if (status !== null) status.value = ''
			if (button.hasAttribute('data-record-reset')) {
				this.#document.clear()
				this.#document.rows.add(RECORD_ROWS)
				this.#document.pagination.resize(5)
				const limit = this.#host.querySelector<HTMLSelectElement>('[data-record-limit]')
				if (limit !== null) limit.value = '5'
				this.#undo = undefined
			}
			this.#filter()
			search?.focus()
		} else if (button.hasAttribute('data-record-review')) {
			const pending = this.#pending()
			if (pending.length === 0) return
			this.#undo = pending
			this.#document.rows.update(pending.map((row) => ({ ...row, status: 'Reviewed' })))
			this.#announce(
				`${pending.length} selected ${pending.length === 1 ? 'record' : 'records'} marked reviewed. Undo is available.`,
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
		const count = selected?.querySelector('.badge')
		if (count !== null && count !== undefined) count.textContent = String(table.selection.keys.size)
		const review = this.#host.querySelector<HTMLButtonElement>('[data-record-review]')
		if (review !== null) review.disabled = this.#pending().length === 0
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
		const page = this.#host.querySelector('[data-record-page]')
		if (page !== null)
			page.textContent = none
				? 'No matching records'
				: `${table.pagination.offset + 1}–${table.pagination.offset + table.view.length} of ${table.count} records · Page ${table.pagination.page}`
		const previous = this.#host.querySelector<HTMLButtonElement>('[data-record-previous]')
		const next = this.#host.querySelector<HTMLButtonElement>('[data-record-next]')
		if (previous !== null) previous.disabled = table.pagination.page <= 1
		if (next !== null) next.disabled = table.pagination.page >= table.pagination.count
		for (const button of [previous, next])
			button?.closest('.page-item')?.classList.toggle('disabled', button.disabled)
		const checkbox = this.#host.querySelector<HTMLInputElement>('[data-table-page]')
		if (checkbox !== null) checkbox.disabled = table.view.length === 0
		// Focus leaves a control that went inactive for the one that answers it, or the search field.
		if (held instanceof HTMLButtonElement && held.disabled && this.#host.contains(held)) {
			const partner =
				held === review
					? undo
					: held === undo
						? review
						: held === previous
							? next
							: held === next
								? previous
								: null
			const target =
				partner !== null && !partner.disabled
					? partner
					: this.#host.querySelector<HTMLInputElement>('#records-search')
			target?.focus()
		}
	}

	// Draws each Details chevron from the document's expansion, which is also what sets `aria-expanded`.
	#glyph(): void {
		for (const button of this.#host.querySelectorAll<HTMLButtonElement>(
			'button[data-table-expand]',
		)) {
			const key = button.closest('tr')?.getAttribute('data-table-key')
			const slot = button.querySelector('[data-record-glyph]')
			if (key === null || key === undefined || slot === null) continue
			const name = this.#document.expansion.keys.has(key) ? 'chevron-down' : 'chevron-right'
			if (slot.firstElementChild?.classList.contains(`bi-${name}`) !== true)
				slot.replaceChildren(createIcon(this.#host.ownerDocument, name))
		}
	}

	// Opens the rows from their top after a change that keeps the region's height and its sideways offset.
	#rewind(): void {
		const region = this.#host.querySelector<HTMLElement>('.table-responsive')
		if (region !== null) region.scrollTop = 0
	}

	#announce(message: string): void {
		const output = this.#host.querySelector<HTMLOutputElement>(
			'output[aria-label="Records status"]',
		)
		if (output !== null) output.value = message
	}
}

import type { TableInterface, TableRow } from '@orkestrel/table'
import type { VeneerTableInterface } from '@src/browser'
import { createTable } from '@orkestrel/table'
import { createVeneerTable } from '@src/browser'
import { RECORD_ROWS, RECORD_SCHEMA } from './constants.js'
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
			binding: { row: renderRecordRow, detail: renderRecordDetail, scope: host },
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
			const selected = this.#document.rows
				.rows()
				.filter((row) => typeof row.id === 'string' && this.#document.selection.keys.has(row.id))
			if (selected.length === 0) return
			this.#undo = selected
			this.#document.rows.update(selected.map((row) => ({ ...row, status: 'Reviewed' })))
			this.#announce(`${selected.length} selected records marked reviewed. Undo is available.`)
			this.#refresh()
		} else if (button.hasAttribute('data-record-undo') && this.#undo !== undefined) {
			this.#document.rows.replace(this.#undo)
			this.#undo = undefined
			this.#announce('Review undone. Previous statuses restored.')
			this.#refresh()
			this.#host.querySelector<HTMLButtonElement>('[data-record-review]')?.focus()
		}
	}

	#refresh(): void {
		const table = this.#document
		const selected = this.#host.querySelector('[data-record-selected]')
		if (selected !== null)
			selected.textContent = `${table.selection.keys.size} selected across pages`
		const review = this.#host.querySelector<HTMLButtonElement>('[data-record-review]')
		if (review !== null) review.disabled = table.selection.keys.size === 0
		const undo = this.#host.querySelector<HTMLButtonElement>('[data-record-undo]')
		if (undo !== null) undo.disabled = this.#undo === undefined
		const empty = this.#host.querySelector<HTMLElement>('[data-record-empty]')
		if (empty !== null) empty.hidden = table.count !== 0
		const page = this.#host.querySelector('[data-record-page]')
		if (page !== null)
			page.textContent =
				table.count === 0
					? 'No matching records'
					: `${table.pagination.offset + 1}–${table.pagination.offset + table.view.length} of ${table.count} records · Page ${table.pagination.page}`
		const previous = this.#host.querySelector<HTMLButtonElement>('[data-record-previous]')
		const next = this.#host.querySelector<HTMLButtonElement>('[data-record-next]')
		if (previous !== null) previous.disabled = table.pagination.page <= 1
		if (next !== null) next.disabled = table.pagination.page >= table.pagination.count
		const checkbox = this.#host.querySelector<HTMLInputElement>('[data-table-page]')
		if (checkbox !== null) checkbox.disabled = table.view.length === 0
	}

	#announce(message: string): void {
		const output = this.#host.querySelector<HTMLOutputElement>(
			'output[aria-label="Records status"]',
		)
		if (output !== null) output.value = message
	}
}

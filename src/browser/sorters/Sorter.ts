import type {
	CellComparator,
	TableColumn,
	TableInterface,
	TableOrder,
	TableRow,
	TableDirection,
} from '@orkestrel/table'
import type { ComponentContext } from '../types.js'
import type { SorterInterface, SorterOptions } from './types.js'
import { attempt } from '@orkestrel/contract'
import { createTable, TableError, STRING_LIMIT } from '@orkestrel/table'
import { bindEventMap, emitEvent } from '../helpers.js'
import { SORTER_DECIMAL, SORTER_DEFAULTS, SORTER_EVENTS, SORTER_KEY } from './constants.js'
import { readSorterCell, readSorterColumns } from './helpers.js'

/** Owns a table document and projects its column order onto direct body rows. */
export class Sorter implements SorterInterface {
	static #sequence = 0
	#id = ++Sorter.#sequence
	#count = 0
	#element: HTMLTableElement
	#context: ComponentContext<Sorter>
	#options: SorterOptions
	#lifetime = new AbortController()
	#unbind: () => void
	#document: TableInterface
	#columns: readonly TableColumn[]
	#headers = new Map<HTMLTableCellElement, string | null>()
	#rows = new Map<string, HTMLTableRowElement>()
	#keys = new WeakMap<HTMLTableRowElement, string>()
	#body: HTMLTableSectionElement | undefined
	#observer: MutationObserver
	#pending = false
	#requesting = false

	/**
	 * Binds header buttons and body mutations to a table document.
	 * @param element - Table whose direct rows supply the document.
	 * @param context - Registry ownership for this component kind.
	 * @param options - Initial hooks and table error reporting.
	 * @throws Thrown when the host structure or table document is refused.
	 */
	constructor(
		element: HTMLTableElement,
		context: ComponentContext<Sorter>,
		options: SorterOptions = SORTER_DEFAULTS,
	) {
		this.#element = element
		this.#context = context
		this.#options = options
		this.#columns = readSorterColumns(element)
		this.#body = element.tBodies[0]
		const locale =
			element.closest('[lang]')?.getAttribute('lang') ||
			element.ownerDocument.documentElement.lang ||
			undefined
		const collator = new Intl.Collator(locale, { numeric: true })
		const comparators = Object.fromEntries(
			this.#columns
				.filter((column) => column.cell === 'text')
				.map((column): readonly [string, CellComparator] => [
					column.key,
					(left, right) =>
						left === undefined
							? right === undefined
								? 0
								: -1
							: right === undefined
								? 1
								: collator.compare(String(left), String(right)),
				]),
		)
		for (const row of this.#body?.rows ?? []) {
			const key = `${this.#id}:${++this.#count}`
			this.#keys.set(row, key)
			this.#rows.set(key, row)
		}
		this.#document = createTable(
			{
				key: SORTER_KEY,
				columns: [{ key: SORTER_KEY, cell: 'text', hidden: true }, ...this.#columns],
			},
			{
				rows: Array.from(this.#rows, ([key, row]) => this.#readRow(key, row)),
				comparators,
				...(options.error === undefined ? {} : { error: options.error }),
			},
		)
		context.own(this)
		this.#unbind = bindEventMap(element, SORTER_EVENTS, options.on)
		for (const header of element.tHead?.rows[0]?.cells ?? []) {
			const buttons = Array.from(header.querySelectorAll('button')).filter(
				(button) => button.closest('table') === element,
			)
			if (buttons.length === 0) continue
			this.#headers.set(header, header.getAttribute('aria-sort'))
			const authored = header.getAttribute('aria-sort')
			if (this.order === undefined && (authored === 'ascending' || authored === 'descending'))
				this.#document.sort.set({ column: String(header.cellIndex), direction: authored })
			for (const button of buttons)
				button.addEventListener(
					'click',
					() => {
						if (button.closest('table') !== this.#element) return
						const direction = this.#document.sort.order(String(header.cellIndex))?.direction
						this.sort(
							header.cellIndex,
							direction === undefined
								? 'ascending'
								: direction === 'ascending'
									? 'descending'
									: undefined,
						)
					},
					{ signal: this.#lifetime.signal },
				)
		}
		this.#writeHeaders()
		this.#document.emitter.on('sort', () => this.#schedule())
		const realm = element.ownerDocument.defaultView ?? window
		this.#observer = new realm.MutationObserver(() => this.#reconcile())
		if (this.#body !== undefined)
			this.#observer.observe(this.#body, {
				childList: true,
				characterData: true,
				subtree: true,
				attributes: true,
				attributeFilter: ['value', 'datetime'],
			})
	}

	/** Returns the bound table. */
	get element(): HTMLTableElement {
		return this.#element
	}

	/** Reports whether teardown ran. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Returns the active column term, or undefined in store order. */
	get order(): TableOrder | undefined {
		return this.#document.sort.orders()[0]
	}

	/**
	 * Requests a column order through the cancelable sort event.
	 * @param column - Header cell index to sort.
	 * @param direction - Requested direction; omitted to restore store order.
	 * @throws Thrown when the column is not declared.
	 */
	sort(column: number, direction?: TableDirection): void {
		if (this.destroyed || this.#requesting) return
		const key = String(column)
		if (!this.#columns.some((entry) => entry.key === key))
			throw new TableError('COLUMN', 'The sorter column is not declared', { column })
		this.#requesting = true
		try {
			const detail = direction === undefined ? { column } : { column, direction }
			if (emitEvent(this.#element, SORTER_EVENTS.sort, detail).defaultPrevented || this.destroyed)
				return
			if (direction === undefined || this.order?.column !== key) this.#document.sort.remove()
			if (direction !== undefined) this.#document.sort.set({ column: key, direction })
		} finally {
			this.#requesting = false
		}
	}

	/** Releases the table document and restores authored header attributes. */
	destroy(): void {
		if (this.destroyed) return
		this.#lifetime.abort()
		this.#unbind()
		this.#observer.disconnect()
		this.#pending = false
		this.#document.destroy()
		for (const [header, value] of this.#headers)
			if (value === null) header.removeAttribute('aria-sort')
			else header.setAttribute('aria-sort', value)
		this.#context.release(this)
	}

	#readRow(key: string, row: HTMLTableRowElement): TableRow {
		const cells: Record<string, string | number> = { [SORTER_KEY]: key }
		for (const column of this.#columns) {
			const value = readSorterCell(row.cells[Number(column.key)])
			if (value !== undefined)
				cells[column.key] =
					column.cell === 'number' && value.length <= STRING_LIMIT && SORTER_DECIMAL.test(value)
						? Number(value)
						: value
		}
		return cells
	}

	#reconcile(): void {
		if (this.destroyed) return
		const result = attempt(() => {
			readSorterColumns(this.#element)
			const current = new Set(this.#body?.rows ?? [])
			const retained = Array.from(this.#rows).filter(([, row]) => current.has(row))
			const updates = retained.map(([key, row]) => this.#readRow(key, row))
			const omitted = updates.some((row) => {
				const key = row[SORTER_KEY]
				const previous = typeof key === 'string' ? this.#document.rows.row(key) : undefined
				return (
					previous !== undefined &&
					Object.keys(previous).some((column) => !Object.hasOwn(row, column))
				)
			})
			this.#document.rows.update(updates)
			const added = new Map<string, HTMLTableRowElement>()
			for (const row of current) {
				const key = this.#keys.get(row) ?? `${this.#id}:${++this.#count}`
				if (!this.#rows.has(key)) added.set(key, row)
			}
			const additions = Array.from(added, ([key, row]) => this.#readRow(key, row))
			this.#document.rows.add(additions)
			for (const [key, row] of added) {
				this.#keys.set(row, key)
				this.#rows.set(key, row)
			}
			for (const [key, row] of this.#rows)
				if (!current.has(row)) {
					this.#document.rows.remove(key)
					this.#rows.delete(key)
				}
			if (omitted) {
				// Updates retain omitted cells; the validated rows replace the store in its own order.
				this.#document.rows.remove()
				this.#document.rows.add([...updates, ...additions])
			}
		})
		if (!result.success) attempt(() => this.#options.error?.(result.error, 'write'))
		else if (this.order !== undefined) this.#schedule()
	}

	#schedule(): void {
		if (this.destroyed || this.#pending) return
		this.#pending = true
		queueMicrotask(() => {
			if (this.destroyed || !this.#pending) return
			if (this.#observer.takeRecords().length > 0) this.#reconcile()
			this.#pending = false
			const body = this.#body
			if (body !== undefined)
				for (const [index, row] of this.#document.view.entries()) {
					const key = row[SORTER_KEY]
					const element = typeof key === 'string' ? this.#rows.get(key) : undefined
					if (
						element !== undefined &&
						element.parentElement === body &&
						body.rows[index] !== element
					)
						body.moveBefore(element, body.rows[index] ?? null)
				}
			this.#observer.takeRecords()
			this.#writeHeaders()
		})
	}

	#writeHeaders(): void {
		const order = this.order
		for (const header of this.#headers.keys())
			if (order?.column === String(header.cellIndex))
				header.setAttribute('aria-sort', order.direction)
			else header.removeAttribute('aria-sort')
	}
}

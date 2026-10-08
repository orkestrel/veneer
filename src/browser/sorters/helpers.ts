import type { TableColumn } from '@orkestrel/table'
import { VeneerError } from '../../core/errors.js'
import { SORTER_DECIMAL } from './constants.js'

/**
 * Reads a cell's data value, time datetime, or trimmed text, omitting blank values.
 * @param cell - Cell whose own content supplies the key.
 * @returns The trimmed value, or undefined for a missing or blank cell.
 * @example
 * readSorterCell(document.createElement('td')) // undefined
 */
export function readSorterCell(cell: HTMLTableCellElement | undefined): string | undefined {
	if (cell === undefined) return undefined
	const data = Array.from(cell.querySelectorAll('data')).find(
		(element) => element.closest('td, th') === cell,
	)
	const time = Array.from(cell.querySelectorAll('time')).find(
		(element) => element.closest('td, th') === cell,
	)
	const value = (data?.value ?? time?.dateTime ?? cell.textContent).trim()
	return value.length === 0 ? undefined : value
}

/**
 * Reads positional column kinds from the first header row and first body.
 * @param host - Table whose direct rows supply the schema.
 * @returns The visible columns, with numeric kinds fixed at binding.
 * @throws Thrown when the header is missing, bodies repeat, or cells span positions.
 * @example
 * readSorterColumns(table)
 */
export function readSorterColumns(host: HTMLTableElement): readonly TableColumn[] {
	const head = host.tHead?.rows[0]
	if (head === undefined)
		throw new VeneerError('REGISTRY_COMPONENT', 'The sorter host must have a thead row')
	if (host.tBodies.length > 1)
		throw new VeneerError('REGISTRY_COMPONENT', 'The sorter host must have at most one tbody')
	const rows = Array.from(host.tBodies[0]?.rows ?? [])
	for (const row of [head, ...rows])
		for (const cell of row.cells)
			if (cell.colSpan > 1 || cell.rowSpan > 1)
				throw new VeneerError('REGISTRY_COMPONENT', 'The sorter host must have unspanned cells')
	return Array.from(head.cells, (header): TableColumn => {
		const cells = rows.map((row) => row.cells[header.cellIndex])
		const values = cells.map(readSorterCell).filter((value) => value !== undefined)
		const temporal = cells.some(
			(cell) =>
				cell !== undefined &&
				!Array.from(cell.querySelectorAll('data')).some(
					(data) => data.closest('td, th') === cell,
				) &&
				Array.from(cell.querySelectorAll('time')).some((time) => time.closest('td, th') === cell),
		)
		return {
			key: String(header.cellIndex),
			cell: !temporal && values.every((value) => SORTER_DECIMAL.test(value)) ? 'number' : 'text',
		}
	})
}

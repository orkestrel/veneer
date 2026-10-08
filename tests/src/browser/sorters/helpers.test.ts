import { requireValue } from '@orkestrel/test'
import { render } from '@orkestrel/test/browser'
import { readSorterCell, readSorterColumns } from '@src/browser'
import { expect, it } from 'vitest'

it('reads data before time before trimmed text and omits missing or blank cells', () => {
	const cell = document.createElement('td')
	expect(readSorterCell(undefined)).toBeUndefined()
	expect(readSorterCell(cell)).toBeUndefined()
	cell.textContent = '  Cargo  '
	expect(readSorterCell(cell)).toBe('Cargo')
	cell.innerHTML = '<time datetime="2026-10-08">Today</time><data value=" 9 ">Nine</data>'
	expect(readSorterCell(cell)).toBe('9')
	requireValue(cell.querySelector('data')).remove()
	expect(readSorterCell(cell)).toBe('2026-10-08')
	cell.innerHTML = '<data value="  ">Visible text</data>'
	expect(readSorterCell(cell)).toBeUndefined()
	cell.innerHTML =
		'<table><tbody><tr><td><data value="wrong">Nested</data></td></tr></tbody></table>'
	expect(readSorterCell(cell)).toBe('Nested')
})

it('fixes numeric kinds by strict decimal grammar and keeps time keys as text', () => {
	const root = render(
		'<table><thead><tr><th>Number</th><th>Mixed</th><th>Year</th><th>Blank</th></tr></thead><tbody><tr><td>+9.5</td><td>1e3</td><td><time datetime="2026">Year</time></td><td> </td></tr><tr><td>-10</td><td>20</td><td><time datetime="2025">Earlier</time></td></tr></tbody></table>',
	)
	const table = requireValue(root.querySelector('table'))
	expect(readSorterColumns(table)).toEqual([
		{ key: '0', cell: 'number' },
		{ key: '1', cell: 'text' },
		{ key: '2', cell: 'text' },
		{ key: '3', cell: 'number' },
	])
	expect(table.querySelector('[data-key]')).toBeNull()
	requireValue(table.tBodies[0]?.rows[0]?.cells[0]).innerHTML =
		'<data value="9">Nine</data><time datetime="2026">Year</time>'
	expect(readSorterColumns(table)[0]?.cell).toBe('number')
	for (const value of ['1e3', '0x10', '.5', '9.', 'Infinity', 'NaN']) {
		requireValue(table.tBodies[0]?.rows[0]?.cells[0]).textContent = value
		expect(readSorterColumns(table)[0]?.cell).toBe('text')
	}
})

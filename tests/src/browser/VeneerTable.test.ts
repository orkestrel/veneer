import { renderDetailTable } from '../../setupBrowser.js'
import type {
	VeneerTableEventMap,
	PluginInterface,
	VeneerTableInterface,
	VeneerRegistryInterface,
} from '@src/browser'
import { createAdapterTableDocument } from '../../setupBrowser.js'
import { attempt } from '@orkestrel/contract'
import { STRING_LIMIT } from '@orkestrel/contract'
import { createRecorder, requireValue, waitForCondition, waitForDelay } from '@orkestrel/test'
import { render } from '@orkestrel/test/browser'
import type { GridInterface } from '@orkestrel/table'
import type { TableBindingOptions } from '@orkestrel/table/browser'
import { createGrid } from '@orkestrel/table'
import { readTable } from '@orkestrel/table/browser'
import {
	VeneerListbox,
	VeneerTable,
	createBootstrapCollapse,
	createBootstrapCollapsePlugin,
	createVeneerCombobox,
	createVeneerTable,
	createVeneerTablePlugin,
	readListboxAnatomy,
	VeneerRegistry,
	VENEER_TABLE_EVENTS,
	buildPlugin,
	createVeneer,
} from '@src/browser'
import { userEvent } from 'vitest/browser'
import { describe, expect, it } from 'vitest'
import 'bootstrap/dist/css/bootstrap.css'

const AMBIGUOUS_METADATA_CASES = [
	{
		invalid: 'duplicate-key',
		mutate: (rows: HTMLCollectionOf<HTMLTableRowElement>) =>
			rows[1]?.setAttribute('data-table-key', 'row-0'),
	},
	{
		invalid: 'duplicate-cell',
		mutate: (rows: HTMLCollectionOf<HTMLTableRowElement>) => {
			const cell = requireValue(rows[0]).insertCell()
			cell.setAttribute('data-table-column', '0')
			cell.textContent = 'Duplicate'
		},
	},
	{
		invalid: 'unknown-cell',
		mutate: (rows: HTMLCollectionOf<HTMLTableRowElement>) =>
			rows[0]?.cells[0]?.setAttribute('data-table-column', 'missing'),
	},
]

// The parts that the card of the enterprise-veneer skill names, over a column of each cell kind.
const LOADS = `<section>
	<input type="search" aria-label="Loads" data-table-filter="load">
	<input type="text" aria-label="States" data-table-filter="state">
	<input type="checkbox" aria-label="Page" data-table-page>
	<button type="button" data-table-expand="page">Open the page</button>
	<table class="table" data-table-key="load">
		<thead><tr>
			<th><input type="checkbox" aria-label="Select the page" data-table-page></th>
			<th data-table-column="load" data-table-cell="text"><button type="button" data-table-sort="load">Load</button></th>
			<th data-table-column="pallets" data-table-cell="number"><button type="button" data-table-sort="pallets">Pallets</button></th>
			<th data-table-column="sealed" data-table-cell="flag"><button type="button" data-table-sort="sealed">Sealed</button></th>
			<th data-table-column="state" data-table-cell="choice" data-table-choices='[{"value":"held","label":"On hold"},{"value":"active","label":"Active"}]'><button type="button" data-table-sort="state">State</button></th>
			<th data-table-column="due" data-table-cell="text"><button type="button" data-table-sort="due">Due</button></th>
		</tr></thead>
		<tbody>
			<tr data-table-key="NL-3">
				<td><input type="checkbox" aria-label="Select NL-3" data-table-select><button type="button" data-table-expand>NL-3</button></td>
				<td data-table-column="load">NL-3</td><td data-table-column="pallets"><data value="1280">1,280</data></td>
				<td data-table-column="sealed">true</td><td data-table-column="state"><data value="active">Active</data></td>
				<td data-table-column="due"><time datetime="2026-10-08T09:00:00Z">09:00</time></td>
			</tr>
			<tr data-table-key="NL-1">
				<td><input type="checkbox" aria-label="Select NL-1" data-table-select><button type="button" data-table-expand>NL-1</button></td>
				<td data-table-column="load">NL-1</td><td data-table-column="pallets">9</td>
				<td data-table-column="sealed">false</td><td data-table-column="state"><data value="held">On hold</data></td>
				<td data-table-column="due"><time datetime="2026-10-07T10:00:00Z">10:00</time></td>
			</tr>
			<tr data-table-key="NL-2">
				<td><input type="checkbox" aria-label="Select NL-2" data-table-select><button type="button" data-table-expand>NL-2</button></td>
				<td data-table-column="load">NL-2</td><td></td>
				<td data-table-column="sealed">true</td><td data-table-column="state"><data value="held">On hold</data></td>
				<td data-table-column="due"><time datetime="2026-10-09T08:00:00Z">08:00</time></td>
			</tr>
		</tbody>
	</table>
	<p data-vn-empty hidden>No load</p>
	<select aria-label="Rows of a page" data-table-limit><option value="1">1</option><option value="2">2</option><option value="">All</option><option value="0">None</option></select>
	<output data-table-range></output>
	<button type="button" data-table-move="previous">Previous</button>
	<button type="button" data-table-move="next">Next</button>
</section>`

// Each change follows the ones before it over a page of two rows, beside the view that it leaves.
const LOAD_CHANGES: ReadonlyArray<readonly [(model: GridInterface) => unknown, string]> = [
	[(model) => model.rows.remove('NL-3'), 'NL-1 NL-2'],
	[(model) => model.rows.add({ load: 'NL-0' }), 'NL-1 NL-2'],
	[(model) => model.sort.set({ column: 'load', direction: 'ascending' }), 'NL-0 NL-1'],
	[(model) => model.pagination.move(2), 'NL-2'],
	[(model) => model.filter.set({ column: 'load', operator: 'equals', value: 'NL-1' }), 'NL-1'],
	[(model) => model.selection.select('NL-1'), 'NL-1 selected'],
]

// The filter leaves out the last load, which stands alone on the second page of the sorted loads.
const VIEW_CHANGES: ReadonlyArray<(model: GridInterface) => unknown> = [
	(model) => model.sort.set({ column: 'load', direction: 'ascending' }),
	(model) => model.filter.set({ column: 'load', operator: 'contains', text: 'NL-1' }),
	(model) => model.filter.remove(),
	(model) => model.pagination.move(2),
]

// Each tie leaves the table, the model, and the binding at odds with one another.
const REFUSED_TIES: ReadonlyArray<
	readonly [string, (host: HTMLTableElement, model: GridInterface) => TableBindingOptions]
> = [
	[
		'a model with a row that the table lacks',
		(host) => {
			host.tBodies[0]?.deleteRow(0)
			return {}
		},
	],
	[
		'a header of another cell',
		(host) => {
			host.querySelector('[data-table-column="pallets"]')?.setAttribute('data-table-cell', 'text')
			return {}
		},
	],
	[
		'a destroyed model',
		(_host, model) => {
			model.destroy()
			return {}
		},
	],
	[
		'a table with no body',
		(host) => {
			host.tBodies[0]?.remove()
			return {}
		},
	],
	[
		'a table with a second body',
		(host) => {
			host.createTBody()
			return {}
		},
	],
	['authored rows beside binding.row', () => ({ row: () => undefined })],
	['a scope beside the table', () => ({ scope: document.createElement('section') })],
]

const LOAD_FAILURE = new Error('The load failed')

// Each function of the binding that an author writes, as it throws.
const LOAD_FAILURES: readonly TableBindingOptions[] = [
	{
		row: () => {
			throw LOAD_FAILURE
		},
	},
	{
		detail: () => {
			throw LOAD_FAILURE
		},
	},
	{
		describe: {
			range: () => {
				throw LOAD_FAILURE
			},
		},
	},
]

describe('VeneerTable', () => {
	it.each([
		['load', ['NL-1', 'NL-2', 'NL-3'], ['NL-3', 'NL-2', 'NL-1']],
		['pallets', ['NL-2', 'NL-1', 'NL-3'], ['NL-3', 'NL-1', 'NL-2']],
		['sealed', ['NL-1', 'NL-3', 'NL-2'], ['NL-3', 'NL-2', 'NL-1']],
		['state', ['NL-1', 'NL-2', 'NL-3'], ['NL-3', 'NL-1', 'NL-2']],
		['due', ['NL-1', 'NL-3', 'NL-2'], ['NL-2', 'NL-3', 'NL-1']],
	] as const)(
		'reads the cells of the parts, and sorts by the %s column that a button names: ascending, descending, then the first order',
		(column, ascending, descending) => {
			const root = render(LOADS)
			const scope = requireValue(root.querySelector('section'))
			const host = requireValue(root.querySelector('table'))
			const { schema, rows } = readTable(host)
			const model = createGrid(schema, { rows })
			const adapter = createVeneerTable(host, model, { binding: { scope } })
			const header = requireValue(host.querySelector(`th[data-table-column="${column}"]`))
			const views: ReadonlyArray<readonly [string | null, readonly string[]]> = [
				['ascending', ascending],
				['descending', descending],
				[null, ['NL-3', 'NL-1', 'NL-2']],
			]
			try {
				expect(rows).toStrictEqual([
					{
						load: 'NL-3',
						pallets: 1280,
						sealed: true,
						state: 'active',
						due: '2026-10-08T09:00:00Z',
					},
					{ load: 'NL-1', pallets: 9, sealed: false, state: 'held', due: '2026-10-07T10:00:00Z' },
					{ load: 'NL-2', sealed: true, state: 'held', due: '2026-10-09T08:00:00Z' },
				])
				for (const [order, keys] of views) {
					requireValue(header.querySelector('button')).click()
					adapter.binding.refresh()
					expect(
						Array.from(requireValue(host.tBodies[0]).rows, (row) => row.dataset.tableKey),
					).toStrictEqual(keys)
					expect(header.getAttribute('aria-sort')).toBe(order)
				}
			} finally {
				adapter.destroy()
				model.destroy()
				root.remove()
			}
		},
	)

	it('selects a row by its checkbox, and each row of the page by one in the header or in the scope, and paints each', async () => {
		const root = render(LOADS)
		const host = requireValue(root.querySelector('table'))
		const { schema, rows } = readTable(host)
		const model = createGrid(schema, { rows, limit: 2 })
		const scope = requireValue(root.querySelector('section'))
		const adapter = createVeneerTable(host, model, { binding: { scope } })
		const boxes = Array.from(root.querySelectorAll<HTMLInputElement>('input[type="checkbox"]'))
		try {
			expect(boxes.map((box) => box.classList.contains('form-check-input'))).toStrictEqual(
				boxes.map(() => true),
			)
			await userEvent.click(requireValue(host.querySelector('[data-table-select]')))
			adapter.binding.refresh()
			expect([...model.selection.keys]).toStrictEqual(['NL-3'])
			expect(
				Array.from(host.querySelectorAll('.table-active'), (row) =>
					row.getAttribute('data-table-key'),
				),
			).toStrictEqual(['NL-3'])
			model.selection.clear()
			adapter.binding.refresh()
			for (const box of boxes.filter((each) => each.hasAttribute('data-table-page'))) {
				await userEvent.click(box)
				adapter.binding.refresh()
				expect([...model.selection.keys]).toStrictEqual(['NL-3', 'NL-1'])
				expect(host.querySelectorAll('.table-active')).toHaveLength(2)
				await userEvent.click(box)
				adapter.binding.refresh()
				expect([...model.selection.keys]).toStrictEqual([])
				expect(host.querySelectorAll('.table-active')).toHaveLength(0)
			}
			await userEvent.click(requireValue(host.querySelector('[data-table-select]')))
			for (const change of VIEW_CHANGES) {
				change(model)
				adapter.binding.refresh()
				expect([...model.selection.keys]).toStrictEqual(['NL-3'])
			}
			expect(
				Array.from(host.querySelectorAll('.table-active'), (row) =>
					row.getAttribute('data-table-key'),
				),
			).toStrictEqual(['NL-3'])
		} finally {
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('opens the detail of a row by its button, and the details of the page by the button of the scope', () => {
		const root = render(LOADS)
		const host = requireValue(root.querySelector('table'))
		const { schema, rows } = readTable(host)
		const model = createGrid(schema, { rows, limit: 2 })
		const adapter = createVeneerTable(host, model, {
			binding: {
				scope: requireValue(root.querySelector('section')),
				detail: (element, row) => {
					requireValue(element.cells[0]).textContent = `Notes of ${String(row.load)}`
				},
			},
		})
		const [first, second] = host.querySelectorAll('tbody [data-table-expand]')
		const page = requireValue(root.querySelector<HTMLElement>('[data-table-expand="page"]'))
		try {
			expect(first?.getAttribute('aria-expanded')).toBe('false')
			first?.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
			adapter.binding.refresh()
			const detail = requireValue(host.querySelector('tbody tr:not([data-table-key])'))
			expect(detail.previousElementSibling?.getAttribute('data-table-key')).toBe('NL-3')
			expect(detail.textContent).toBe('Notes of NL-3')
			expect([
				first?.getAttribute('aria-expanded'),
				first?.getAttribute('aria-controls'),
				second?.getAttribute('aria-expanded'),
				page.getAttribute('aria-expanded'),
			]).toStrictEqual(['true', detail.id, 'false', 'false'])
			page.click()
			adapter.binding.refresh()
			expect([...model.expansion.keys]).toStrictEqual(['NL-3', 'NL-1'])
			expect(host.querySelectorAll('tbody tr:not([data-table-key])')).toHaveLength(2)
			expect(page.getAttribute('aria-expanded')).toBe('true')
			page.click()
			adapter.binding.refresh()
			expect(model.expansion.keys.size).toBe(0)
			expect(host.querySelector('tbody tr:not([data-table-key])')).toBeNull()
		} finally {
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('moves through the pages, disables each move button at its end, and writes the range of each view, one with no limit included', async () => {
		const root = render(LOADS)
		const host = requireValue(root.querySelector('table'))
		const { schema, rows } = readTable(host)
		const model = createGrid(schema, { rows, limit: 2 })
		const scope = requireValue(root.querySelector('section'))
		const adapter = createVeneerTable(host, model, { binding: { scope } })
		const range = requireValue(root.querySelector('output'))
		const size = requireValue(root.querySelector('select'))
		const [previous, next] = root.querySelectorAll<HTMLButtonElement>('[data-table-move]')
		try {
			await waitForCondition('the first range', () => range.value === '1 to 2 of 3')
			expect([size.value, previous?.disabled, next?.disabled]).toStrictEqual(['2', true, false])
			next?.click()
			await waitForCondition('the last range', () => range.value === '3 to 3 of 3')
			expect([model.pagination.page, previous?.disabled, next?.disabled]).toStrictEqual([
				2,
				false,
				true,
			])
			previous?.click()
			await waitForCondition('the first range again', () => range.value === '1 to 2 of 3')
			await userEvent.selectOptions(size, '1')
			await waitForCondition('a page of one row', () => range.value === '1 to 1 of 3')
			expect(host.querySelectorAll('tbody tr:not([hidden])')).toHaveLength(1)
			await userEvent.selectOptions(size, '')
			await waitForCondition('every row', () => range.value === '1 to 3 of 3')
			expect(host.querySelectorAll('tbody tr:not([hidden])')).toHaveLength(3)
			expect([previous?.disabled, next?.disabled]).toStrictEqual([true, true])
			model.filter.set({ column: 'load', operator: 'contains', text: 'DE' })
			await waitForCondition('no row', () => range.value === '0 to 0 of 0')
		} finally {
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('filters the text or choice column that a field names by its typed text in the same case, or by the matcher of the column, from page 1, and empties the field as the filter ends', async () => {
		const root = render(LOADS)
		const host = requireValue(root.querySelector('table'))
		const { schema, rows } = readTable(host)
		const model = createGrid(schema, {
			rows,
			limit: 1,
			matchers: {
				due: (cell, filter) =>
					filter.operator === 'contains' && String(cell).toLowerCase().includes(filter.text),
			},
		})
		const errors = createRecorder<readonly [Event]>()
		const adapter = createVeneerTable(host, model, {
			binding: { scope: requireValue(root.querySelector('section')) },
			on: { error: errors.handler },
		})
		const [loads, states] = [...root.querySelectorAll<HTMLInputElement>('[data-table-filter]')]
		try {
			model.pagination.move(2)
			await userEvent.fill(requireValue(loads), 'NL')
			expect([model.count, model.pagination.page]).toStrictEqual([3, 1])
			await userEvent.fill(requireValue(loads), 'nl')
			expect(model.count).toBe(0)
			await userEvent.fill(requireValue(loads), 'NL-1')
			expect(model.view.map(({ load }) => load)).toStrictEqual(['NL-1'])
			model.filter.remove('load')
			adapter.binding.refresh()
			expect([loads?.value, model.count]).toStrictEqual(['', 3])
			await userEvent.fill(requireValue(states), 'held')
			expect(model.count).toBe(2)
			await userEvent.fill(requireValue(states), 'On hold')
			expect(model.count).toBe(0)
			model.filter.remove()
			states?.setAttribute('data-table-filter', 'due')
			await userEvent.fill(requireValue(states), 't10')
			expect(model.view.map(({ load }) => load)).toStrictEqual(['NL-1'])
			expect(errors.count).toBe(0)
			model.filter.remove()
			loads?.setAttribute('data-table-filter', 'pallets')
			await userEvent.fill(requireValue(loads), '9')
			expect([errors.count, model.count]).toStrictEqual([1, 3])
			loads?.setAttribute('data-table-filter', 'load')
			loads?.setAttribute('type', 'email')
			await userEvent.fill(requireValue(loads), 'NL-1')
			expect([errors.count, model.count]).toStrictEqual([1, 3])
		} finally {
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('hides each authored row that the filter or the page leaves out after the rows in view, and keys no detail row', () => {
		const root = render(LOADS)
		const host = requireValue(root.querySelector('table'))
		const body = requireValue(host.tBodies[0])
		const { schema, rows } = readTable(host)
		const model = createGrid(schema, { rows })
		const adapter = createVeneerTable(host, model, {
			binding: {
				detail: (element) => {
					requireValue(element.cells[0]).textContent = 'Notes'
				},
			},
		})
		try {
			model.expansion.expand('NL-2')
			model.filter.set({ column: 'load', operator: 'equals', value: 'NL-2' })
			adapter.binding.refresh()
			expect(
				Array.from(body.rows, (row) => [row.getAttribute('data-table-key'), row.hidden]),
			).toStrictEqual([
				['NL-2', false],
				[null, false],
				['NL-3', true],
				['NL-1', true],
			])
			expect(
				Array.from(host.querySelectorAll('tbody tr[data-table-key]:not([hidden])'), (row) =>
					row.textContent.includes('NL-2'),
				),
			).toStrictEqual([true])
			model.filter.remove()
			model.pagination.resize(1)
			model.pagination.move(2)
			adapter.binding.refresh()
			expect(
				Array.from(body.rows, (row) => [row.getAttribute('data-table-key'), row.hidden]),
			).toStrictEqual([
				['NL-1', false],
				['NL-3', true],
				['NL-2', true],
			])
		} finally {
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('keeps one tr for each record that binding.row fills, fills it again after a value changed alone, and takes it out while the view leaves it out', () => {
		const root = render(LOADS)
		const host = requireValue(root.querySelector('table'))
		const body = requireValue(host.tBodies[0])
		const { schema, rows } = readTable(host)
		body.replaceChildren()
		const model = createGrid(schema, { rows })
		const fills = createRecorder<readonly [HTMLTableRowElement, unknown]>()
		const adapter = createVeneerTable(host, model, {
			binding: {
				row: (element, row) => {
					fills.handler(element, row.load)
					element.textContent = String(row.pallets)
				},
			},
		})
		try {
			const [third, first, second] = [...body.rows]
			expect(Array.from(body.rows, (row) => row.getAttribute('data-table-key'))).toStrictEqual([
				'NL-3',
				'NL-1',
				'NL-2',
			])
			expect(fills.count).toBe(3)
			model.sort.set({ column: 'load', direction: 'ascending' })
			adapter.binding.refresh()
			expect([...body.rows]).toStrictEqual([first, second, third])
			expect(fills.count).toBe(3)
			model.filter.set({ column: 'load', operator: 'equals', value: 'NL-1' })
			adapter.binding.refresh()
			expect([...body.rows]).toStrictEqual([first])
			model.filter.remove()
			model.rows.update({ load: 'NL-1', pallets: 12 })
			adapter.binding.refresh()
			expect([...body.rows]).toStrictEqual([first, second, third])
			expect(fills.calls.slice(3)).toStrictEqual([[first, 'NL-1']])
			expect(first?.textContent).toBe('12')
		} finally {
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('keeps the order of the model where a comparator returns 0, and drops the selection with the rows that remove() takes', async () => {
		const root = render(LOADS)
		const host = requireValue(root.querySelector('table'))
		const body = requireValue(host.tBodies[0])
		const { schema, rows } = readTable(host)
		body.replaceChildren()
		const model = createGrid(schema, { rows, comparators: { load: () => 0 } })
		const sorts = createRecorder<readonly [VeneerTableEventMap['sort']]>()
		const adapter = createVeneerTable(host, model, {
			binding: { row: (element, row) => element.replaceChildren(String(row.load)) },
			on: { sort: sorts.handler },
		})
		const button = requireValue(host.querySelector<HTMLElement>('[data-table-sort="load"]'))
		try {
			for (const direction of ['ascending', 'descending']) {
				button.click()
				adapter.binding.refresh()
				expect(sorts.calls.at(-1)?.[0].detail.orders).toStrictEqual([{ column: 'load', direction }])
				expect(Array.from(body.rows, (row) => row.textContent)).toStrictEqual([
					'NL-3',
					'NL-1',
					'NL-2',
				])
			}
			model.selection.select('NL-1')
			model.rows.remove()
			model.rows.add(rows.toReversed())
			adapter.binding.refresh()
			expect(model.selection.keys.size).toBe(0)
			expect(Array.from(body.rows, (row) => row.textContent)).toStrictEqual([
				'NL-2',
				'NL-1',
				'NL-3',
			])
		} finally {
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('draws the rows again after each change of the rows, the order, the filter, the selection, and the page', async () => {
		const root = render(LOADS)
		const host = requireValue(root.querySelector('table'))
		const { schema, rows } = readTable(host)
		requireValue(host.tBodies[0]).replaceChildren()
		const model = createGrid(schema, { rows, limit: 2 })
		const renders = createRecorder<readonly [Event]>()
		const adapter = createVeneerTable(host, model, {
			binding: { row: (element, row) => element.replaceChildren(String(row.load)) },
			on: { render: renders.handler },
		})
		try {
			for (const [change, view] of LOAD_CHANGES) {
				const count = renders.count
				change(model)
				await waitForCondition(`a draw of ${view}`, () => renders.count > count)
				expect(
					Array.from(
						requireValue(host.tBodies[0]).rows,
						(row) => `${row.textContent}${row.matches('.table-active') ? ' selected' : ''}`,
					).join(' '),
				).toBe(view)
			}
		} finally {
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('hands every member of binding to the tie of its table and its model, words each range that changed one time, and draws at a refresh', async () => {
		const root = render(LOADS)
		const host = requireValue(root.querySelector('table'))
		const { schema, rows } = readTable(host)
		requireValue(host.tBodies[0]).replaceChildren()
		const model = createGrid(schema, { rows, limit: 2 })
		const ranges = createRecorder<readonly [string]>()
		const failures = createRecorder<readonly [unknown, string]>()
		const failure = new Error('A listener of the binding failed')
		const adapter = createVeneerTable(host, model, {
			binding: {
				scope: requireValue(root.querySelector('section')),
				row: (element, row) => {
					element.insertCell().textContent = String(row.load)
				},
				detail: (element, row) => {
					requireValue(element.cells[0]).textContent = `Notes of ${String(row.load)}`
				},
				describe: {
					range: ({ first, last, count }) => {
						ranges.handler(`${first}-${last}/${count}`)
						return `Loads ${first} to ${last} of ${count}`
					},
				},
				on: {
					expand: () => {
						throw failure
					},
				},
				error: (error, event) => failures.handler(error, event),
			},
		})
		const output = requireValue(root.querySelector('output'))
		try {
			expect([adapter.binding.element, adapter.binding.document]).toStrictEqual([host, model])
			await waitForCondition('the first range', () => output.value === 'Loads 1 to 2 of 3')
			model.selection.select('NL-3')
			adapter.binding.refresh()
			expect(ranges.calls).toStrictEqual([['1-2/3']])
			model.pagination.move(2)
			adapter.binding.refresh()
			expect(host.tBodies[0]?.textContent).toBe('NL-2')
			expect(ranges.calls).toStrictEqual([['1-2/3'], ['3-3/3']])
			await waitForCondition('the last range', () => output.value === 'Loads 3 to 3 of 3')
			requireValue(root.querySelector<HTMLElement>('[data-table-expand="page"]')).click()
			adapter.binding.refresh()
			expect(host.tBodies[0]?.textContent).toBe('NL-2Notes of NL-2')
			expect(failures.calls).toStrictEqual([[failure, 'expand']])
		} finally {
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('reports a refused cell, a refused control, and a failed row, detail, or describe function, and a failure of each draw one time to the hook of the binding and to its own, the first draw included', async () => {
		for (const binding of LOAD_FAILURES) {
			const root = render(LOADS)
			const host = requireValue(root.querySelector('table'))
			const { schema, rows } = readTable(host)
			host.tBodies[0]?.replaceChildren()
			const model = createGrid(schema, { rows })
			const native = createRecorder<readonly [unknown]>()
			const errors = createRecorder<readonly [VeneerTableEventMap['error']]>()
			const renders = createRecorder<readonly [VeneerTableEventMap['render']]>()
			model.expansion.expand('NL-3')
			const adapter = createVeneerTable(host, model, {
				binding: { row: () => undefined, ...binding, on: { error: native.handler } },
				on: { error: errors.handler, render: renders.handler },
			})
			try {
				expect(native.calls).toStrictEqual([[LOAD_FAILURE]])
				expect(errors.calls.map(([event]) => event.detail.error)).toStrictEqual([LOAD_FAILURE])
				adapter.binding.refresh()
				expect(native.calls).toStrictEqual([[LOAD_FAILURE], [LOAD_FAILURE]])
				expect(errors.calls.map(([event]) => event.detail.error)).toStrictEqual([
					LOAD_FAILURE,
					LOAD_FAILURE,
				])
				expect(renders.count).toBe(0)
			} finally {
				adapter.destroy()
				model.destroy()
				root.remove()
			}
		}
		const root = render(LOADS)
		const host = requireValue(root.querySelector('table'))
		const { schema, rows } = readTable(host)
		const model = createGrid(schema, { rows })
		const errors = createRecorder<readonly [VeneerTableEventMap['error']]>()
		const adapter = createVeneerTable(host, model, {
			binding: { scope: requireValue(root.querySelector('section')) },
			on: { error: errors.handler },
		})
		try {
			await userEvent.selectOptions(requireValue(root.querySelector('select')), '0')
			expect(errors.count).toBe(1)
			requireValue(host.querySelector('data')).value = 'many'
			await waitForCondition('the refused cell', () => errors.count === 2)
			expect(errors.calls.at(-1)?.[0].detail.error).toMatchObject({ code: 'STRUCTURE' })
		} finally {
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('refuses a binding or hooks that are no record, and an option it does not take, with TABLE_OPTIONS', () => {
		const root = render(LOADS)
		const host = requireValue(root.querySelector('table'))
		const { schema, rows } = readTable(host)
		const model = createGrid(schema, { rows })
		const markup = host.outerHTML
		for (const text of ['{"binding":"scope"}', '{"on":"sort"}', '{"scope":{}}'])
			expect(() => createVeneerTable(host, model, JSON.parse(text))).toThrow(
				expect.objectContaining({ code: 'TABLE_OPTIONS' }),
			)
		expect(host.outerHTML).toBe(markup)
		model.destroy()
		root.remove()
	})

	it.each(REFUSED_TIES)('refuses %s with the STRUCTURE of a TableBindingError', (_refused, tie) => {
		const root = render(LOADS)
		const host = requireValue(root.querySelector('table'))
		const { schema, rows } = readTable(host)
		const model = createGrid(schema, { rows })
		const binding = tie(host, model)
		try {
			expect(() => createVeneerTable(host, model, { binding })).toThrow(
				expect.objectContaining({ name: 'TableBindingError', code: 'STRUCTURE' }),
			)
		} finally {
			model.destroy()
			root.remove()
		}
	})

	it('returns every authored row in the first order of the model on destroy, without its details, and leaves the model live', async () => {
		const root = render(LOADS)
		const host = requireValue(root.querySelector('table'))
		const body = requireValue(host.tBodies[0])
		const empty = requireValue(root.querySelector<HTMLElement>('[data-vn-empty]'))
		const { schema, rows } = readTable(host)
		const model = createGrid(schema, { rows })
		const adapter = createVeneerTable(host, model, {
			binding: {
				scope: requireValue(root.querySelector('section')),
				detail: (element) => {
					requireValue(element.cells[0]).innerHTML = '<div class="collapse">Notes</div>'
				},
			},
		})
		const authored = [...body.rows]
		try {
			model.expansion.expand('NL-1')
			model.sort.set({ column: 'load', direction: 'ascending' })
			model.pagination.resize(1)
			adapter.binding.refresh()
			expect(Array.from(body.rows, (row) => row.hidden)).toStrictEqual([false, false, true, true])
			model.filter.set({ column: 'load', operator: 'equals', value: 'NL-9' })
			adapter.binding.refresh()
			expect([empty.hidden, authored.every((row) => row.hidden)]).toStrictEqual([false, true])
			adapter.destroy()
			expect([...body.rows]).toStrictEqual(authored)
			expect(authored.map((row) => row.hidden)).toStrictEqual([false, false, false])
			expect([empty.hidden, model.destroyed]).toStrictEqual([true, false])
			model.filter.remove()
			const second = createVeneerTable(host, model, { binding: { detail: () => undefined } })
			expect(body.rows).toHaveLength(4)
			second.destroy()
			expect([...body.rows]).toStrictEqual(authored)
			model.rows.remove('NL-2')
			expect(model.count).toBe(2)
			await waitForDelay()
			expect([...body.rows]).toStrictEqual(authored)
		} finally {
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('leaves alone an empty part in a nested table, in a listbox, and beside one', () => {
		const root = render(LOADS)
		const scope = requireValue(root.querySelector('section'))
		const host = requireValue(root.querySelector('table'))
		requireValue(host.querySelector('tbody td')).insertAdjacentHTML(
			'beforeend',
			'<table><tbody><tr><td data-vn-empty hidden>No stop</td></tr></tbody></table>',
		)
		scope.insertAdjacentHTML(
			'beforeend',
			'<div><div role="listbox"><p data-vn-empty hidden>No port</p></div><p data-vn-empty hidden>No berth</p></div>',
		)
		const { schema, rows } = readTable(host)
		const model = createGrid(schema, { rows })
		const adapter = createVeneerTable(host, model, { binding: { scope } })
		try {
			model.filter.set({ column: 'load', operator: 'equals', value: 'NL-9' })
			adapter.binding.refresh()
			expect(
				Array.from(root.querySelectorAll<HTMLElement>('[data-vn-empty]'), (part) => [
					part.textContent,
					part.hidden,
				]),
			).toStrictEqual([
				['No stop', true],
				['No load', false],
				['No port', true],
				['No berth', true],
			])
		} finally {
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('completes table teardown after owned collapse releases throw and releases the parent last', () => {
		const root = render(
			'<table><thead><tr><th>Name</th></tr></thead><tbody><tr><td>Port</td></tr><tr><td>Harbor</td></tr></tbody></table>',
		)
		const host = requireValue(root.querySelector('table'))
		const model = createAdapterTableDocument(host)
		model.expansion.expand('row-0')
		model.expansion.expand('row-1')
		model.selection.toggle('row-0')
		const registry = new VeneerRegistry(document)
		const plugin = createVeneerTablePlugin(() => model)
		const context = registry.context(plugin)
		const collapses = registry.context(createBootstrapCollapsePlugin())
		const releases = createRecorder<readonly [string]>()
		const first = new Error('First collapse release')
		const later = new Error('Later cleanup')
		const adapter = new VeneerTable(
			host,
			model,
			{
				...context,
				release: (component) => {
					releases.handler('table')
					context.release(component)
					throw later
				},
			},
			{
				...collapses,
				release: (component) => {
					releases.handler('collapse')
					collapses.release(component)
					throw releases.count === 1 ? first : later
				},
			},
			{
				binding: {
					detail: (row) => {
						const panel = document.createElement('div')
						panel.className = 'collapse'
						requireValue(row.cells[0]).append(panel)
					},
				},
			},
		)
		const children = [...adapter.collapses.values()]
		const binding = adapter.binding
		const selected = requireValue(host.querySelector('[data-table-key="row-0"]'))
		try {
			expect(children).toHaveLength(2)
			expect(selected.classList.contains('table-active')).toBe(true)
			const result = attempt(() => adapter.destroy())
			expect(result.success).toBe(false)
			expect(result.success ? undefined : result.error).toBe(first)
			expect(children.map((component) => component.isDisposed())).toEqual([true, true])
			expect(binding.destroyed).toBe(true)
			expect(selected.classList.contains('table-active')).toBe(false)
			expect(adapter.collapses.size).toBe(0)
			expect(releases.calls).toEqual([['collapse'], ['collapse'], ['table']])
			expect(context.component(host)).toBeUndefined()
			const fresh = createVeneerTable(host, model)
			expect(fresh.destroyed).toBe(false)
			fresh.destroy()
			expect(model.destroyed).toBe(false)
		} finally {
			attempt(() => adapter.destroy())
			for (const child of children) attempt(() => child.dispose())
			model.destroy()
			root.remove()
		}
	})

	it.each([false, true])(
		'survives its owner destroying a borrowed collapse and ignores its replacement on release or destroy: release=%s',
		async (release) => {
			const root = render(
				'<table><thead><tr><th>Name</th><th>Open</th></tr></thead><tbody><tr><td>Port</td><td><button type="button" data-table-expand>Details</button></td></tr></tbody></table>',
			)
			const host = requireValue(root.querySelector('table'))
			const model = createAdapterTableDocument(host)
			const panel = document.createElement('div')
			panel.className = 'collapse'
			const borrowed = createBootstrapCollapse(panel, { toggle: false })
			const registry = new VeneerRegistry(document)
			const plugin = createBootstrapCollapsePlugin()
			const adapter = createVeneerTable(host, model, {
				binding: { detail: (row) => requireValue(row.cells[0]).append(panel) },
			})
			try {
				const key = requireValue(
					host.querySelector('[data-table-key]')?.getAttribute('data-table-key'),
				)
				model.expansion.expand(key)
				await waitForCondition('the borrowed collapse opens', () => borrowed.phase === 'shown')
				expect(adapter.collapses.get(panel)).toBe(borrowed)
				borrowed.dispose()
				expect(adapter.destroyed).toBe(false)
				expect(adapter.collapses.has(panel)).toBe(false)
				const replacement = createBootstrapCollapse(panel, { toggle: false })
				replacement.show()
				await waitForCondition(
					'the replacement collapse opens',
					() => replacement.phase === 'shown',
				)
				const markup = panel.outerHTML
				expect.soft(adapter.collapses.has(panel)).toBe(false)
				const buttons = release
					? [requireValue(host.querySelector<HTMLButtonElement>('[data-table-expand]'))]
					: []
				for (const button of buttons) {
					button.click()
					await waitForCondition(
						'the row releases the dead collaborator',
						() => !model.expansion.keys.has(key),
					)
				}
				expect(adapter.destroyed).toBe(false)
				expect(() => adapter.destroy()).not.toThrow()
				expect(replacement.isDisposed()).toBe(false)
				expect(registry.component(plugin, panel)).toBe(replacement)
				expect(panel.outerHTML).toBe(markup)
				expect(model.destroyed).toBe(false)
			} finally {
				adapter.destroy()
				registry.component(plugin, panel)?.dispose()
				borrowed.dispose()
				model.destroy()
				root.remove()
			}
		},
	)

	it.each([false, true])(
		'keeps a destroyed borrowed collapse tracked through an expanded-row render: replacement=%s',
		async (replace) => {
			const root = render(
				'<table><thead><tr><th>Name</th></tr></thead><tbody><tr><td>Port</td></tr></tbody></table>',
			)
			const host = requireValue(root.querySelector('table'))
			const model = createAdapterTableDocument(host)
			const panel = document.createElement('div')
			panel.className = 'collapse'
			const borrowed = createBootstrapCollapse(panel, { toggle: false })
			const registry = new VeneerRegistry(document)
			const plugin = createBootstrapCollapsePlugin()
			const collapses = registry.context(plugin)
			const lookups = createRecorder<readonly [HTMLElement]>()
			const renders = createRecorder<readonly [Event]>()
			const adapter = new VeneerTable(
				host,
				model,
				registry.context(createVeneerTablePlugin(() => model)),
				Object.freeze({
					...collapses,
					component: (element: HTMLElement) => {
						lookups.handler(element)
						return collapses.component(element)
					},
				}),
				{
					binding: { detail: (row) => requireValue(row.cells[0]).append(panel) },
					on: { render: renders.handler },
				},
			)
			try {
				const key = requireValue(
					host.querySelector('[data-table-key]')?.getAttribute('data-table-key'),
				)
				model.expansion.expand(key)
				await waitForCondition('the borrowed collapse opens', () => borrowed.phase === 'shown')
				expect(adapter.collapses.get(panel)).toBe(borrowed)
				expect(lookups.count).toBe(1)
				expect(lookups.calls[0]?.[0]).toBe(panel)
				borrowed.dispose()
				const replacement = replace ? createBootstrapCollapse(panel, { toggle: false }) : undefined
				const markup = panel.outerHTML
				const before = renders.count
				model.selection.toggle(key)
				await waitForCondition(
					'the expanded row renders its selection',
					() => renders.count > before,
				)
				expect(model.selection.keys.has(key)).toBe(true)
				expect(model.expansion.keys.has(key)).toBe(true)
				expect(host.contains(panel)).toBe(true)
				expect.soft(adapter.collapses.has(panel)).toBe(false)
				expect.soft(lookups.count).toBe(1)
				expect.soft(registry.component(plugin, panel)).toBe(replacement)
				expect.soft(panel.outerHTML).toBe(markup)
			} finally {
				adapter.destroy()
				registry.component(plugin, panel)?.dispose()
				borrowed.dispose()
				model.destroy()
				root.remove()
			}
		},
	)

	it('reveals detail panels across table bodies and carries the preceding key across the boundary', () => {
		const root = render(
			'<table><thead><tr><th>Name</th></tr></thead><tbody><tr><td>Port</td></tr><tr><td>Harbor</td></tr></tbody></table>',
		)
		const host = requireValue(root.querySelector('table'))
		const model = createAdapterTableDocument(host)
		model.expansion.expand('row-0')
		model.expansion.expand('row-1')
		const adapter = createVeneerTable(host, model, {
			binding: {
				detail: (row) => {
					const panel = document.createElement('div')
					panel.className = 'collapse'
					panel.textContent = 'Details'
					requireValue(row.cells[0]).append(panel)
				},
				on: {
					render: () => {
						// Native construction admits one body; its rendered rows supply the second section.
						const body = requireValue(host.tBodies[0])
						const rows = Array.from(body.rows)
						const second = host.createTBody()
						second.append(...rows.slice(1))
					},
				},
			},
		})
		try {
			expect(host.tBodies).toHaveLength(2)
			expect(host.tBodies[0]?.rows[0]?.getAttribute('data-table-key')).toBe('row-0')
			expect(host.tBodies[1]?.rows[0]?.hasAttribute('data-table-key')).toBe(false)
			expect(host.tBodies[1]?.rows[1]?.getAttribute('data-table-key')).toBe('row-1')
			const panels = Array.from(host.querySelectorAll<HTMLElement>('td > div'))
			expect(panels).toHaveLength(2)
			for (const panel of panels) expect(adapter.collapses.get(panel)?.isShown()).toBe(true)
		} finally {
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('exposes detached collapse snapshots while preserving borrowed ownership', async () => {
		const root = render(
			'<table><thead><tr><th>Name</th></tr></thead><tbody><tr><td>Port</td></tr></tbody></table>',
		)
		const host = requireValue(root.querySelector('table'))
		const model = createAdapterTableDocument(host)
		const borrowedPanel = document.createElement('div')
		borrowedPanel.className = 'collapse'
		const createdPanel = document.createElement('div')
		createdPanel.className = 'collapse'
		const borrowed = createBootstrapCollapse(borrowedPanel, { toggle: false })
		const registry = new VeneerRegistry(document)
		const plugin = createBootstrapCollapsePlugin()
		const adapter = createVeneerTable(host, model, {
			binding: { detail: (row) => requireValue(row.cells[0]).append(borrowedPanel, createdPanel) },
		})
		try {
			expect(adapter.collapses.size).toBe(0)
			expect(registry.component(plugin, createdPanel)).toBeUndefined()
			const key = requireValue(
				host.querySelector('[data-table-key]')?.getAttribute('data-table-key'),
			)
			model.expansion.expand(key)
			await waitForCondition(
				'exported detail panels open',
				() =>
					adapter.collapses.size === 2 &&
					[...adapter.collapses.values()].every((collapse) => collapse.phase === 'shown'),
			)
			const retained = adapter.collapses
			const created = requireValue(retained.get(createdPanel))
			expect(retained.get(borrowedPanel)).toBe(borrowed)
			expect(created).toBe(registry.component(plugin, createdPanel))
			expect(borrowedPanel.classList.contains('show')).toBe(true)
			expect(createdPanel.classList.contains('show')).toBe(true)
			const cleared = adapter.collapses
			if (!(cleared instanceof Map)) throw new Error('Expected a map snapshot')
			cleared.clear()
			expect(adapter.collapses.get(createdPanel)).toBe(created)
			expect(adapter.collapses.get(borrowedPanel)).toBe(borrowed)
			created.dispose()
			expect(registry.component(plugin, createdPanel)).toBeUndefined()
			const withoutCreated = adapter.collapses
			expect(withoutCreated.has(createdPanel)).toBe(false)
			expect(withoutCreated.get(borrowedPanel)).toBe(borrowed)
			expect(registry.component(plugin, createdPanel)).toBeUndefined()
			model.expansion.clear(key)
			await waitForCondition(
				'exported detail membership clears',
				() => adapter.collapses.size === 0,
			)
			expect(created.isDisposed()).toBe(true)
			expect(borrowed.isDisposed()).toBe(false)
			expect(retained.get(createdPanel)).toBe(created)
			expect(retained.get(borrowedPanel)).toBe(borrowed)
			model.expansion.expand(key)
			await waitForCondition(
				'exported detail membership returns',
				() => adapter.collapses.size === 2,
			)
			const replacement = requireValue(adapter.collapses.get(createdPanel))
			expect(replacement).not.toBe(created)
			const snapshot = adapter.collapses
			if (!(snapshot instanceof Map)) throw new Error('Expected a map snapshot')
			snapshot.clear()
			adapter.destroy()
			expect(adapter.collapses.size).toBe(0)
			expect(replacement.isDisposed()).toBe(true)
			expect(borrowed.isDisposed()).toBe(false)
			expect(model.destroyed).toBe(false)
			expect(registry.component(plugin, borrowedPanel)).toBe(borrowed)
		} finally {
			adapter.destroy()
			borrowed.dispose()
			model.destroy()
			root.remove()
		}
	})

	it('releases a scoped detail panel early and leaves its caller replacement alive', async () => {
		const root = render(
			'<table data-vn-table><thead><tr><th>Name</th></tr></thead><tbody><tr><td>Port</td></tr></tbody></table>',
		)
		const host = requireValue(root.querySelector('table'))
		const model = createAdapterTableDocument(host)
		const panel = document.createElement('div')
		panel.className = 'collapse'
		panel.textContent = 'Port details'
		const plugin = createVeneerTablePlugin(() => model, {
			binding: { detail: (row) => requireValue(row.cells[0]).append(panel) },
		})
		const scope = createVeneer(root, { plugins: [plugin] })
		const registry = new VeneerRegistry(document)
		const collapses = createBootstrapCollapsePlugin()
		try {
			const key = requireValue(
				host.querySelector('[data-table-key]')?.getAttribute('data-table-key'),
			)
			model.expansion.expand(key)
			await waitForCondition(
				'the panel is registered',
				() => registry.component(collapses, panel) !== undefined,
			)
			const collapse = requireValue(registry.component(collapses, panel))
			model.expansion.clear(key)
			await waitForCondition('the panel releases early', () => collapse.isDisposed())
			expect(registry.component(collapses, panel)).toBeUndefined()
			const replacement = createBootstrapCollapse(panel, { toggle: false })
			scope.destroy()
			expect(replacement.isDisposed()).toBe(false)
			expect(registry.component(collapses, panel)).toBe(replacement)
			expect(model.destroyed).toBe(false)
			replacement.dispose()
		} finally {
			scope.destroy()
			registry.component(collapses, panel)?.dispose()
			model.destroy()
			root.remove()
		}
	})

	it.each([false, true])(
		'tracks detail panels through the scope while preserving creator ownership: borrowed=%s',
		async (borrowed) => {
			const root = render(
				'<table data-vn-table><thead><tr><th>Name</th></tr></thead><tbody><tr><td>Port</td></tr></tbody></table>',
			)
			const host = requireValue(root.querySelector('table'))
			const model = createAdapterTableDocument(host)
			const registries = createRecorder<readonly [VeneerRegistryInterface]>()
			const tablePlugin = createVeneerTablePlugin(() => model, {
				binding: {
					detail: (row) => {
						const cell = requireValue(row.cells[0])
						if (cell.firstElementChild) return
						const panel = document.createElement('div')
						panel.className = 'collapse'
						panel.textContent = 'Port details'
						cell.append(panel)
						if (borrowed) createBootstrapCollapse(panel, { toggle: false })
					},
				},
			})
			const plugin = buildPlugin({
				name: tablePlugin.name,
				is: tablePlugin.is,
				create: (element, _context, registry) => {
					registries.handler(registry)
					return tablePlugin.create(element, registry)
				},
				boot: { selector: 'table[data-vn-table]' },
			})
			const scope = createVeneer(root, { plugins: [plugin] })
			const plain = new VeneerRegistry(document)
			const adapter = requireValue(plain.component(plugin, host))
			const collapses = createBootstrapCollapsePlugin()
			try {
				const key = requireValue(
					host.querySelector('[data-table-key]')?.getAttribute('data-table-key'),
				)
				model.expansion.expand(key)
				await waitForCondition(
					'the scoped detail panel exists',
					() => host.querySelector('.collapse') !== null,
				)
				const panel = requireValue(host.querySelector<HTMLElement>('.collapse'))
				await waitForCondition(
					'the scoped disclosure is registered',
					() => plain.component(collapses, panel) !== undefined,
				)
				const collapse = requireValue(plain.component(collapses, panel))
				requireValue(registries.calls[0]?.[0]).context(plugin).release(adapter)
				scope.destroy()
				expect(adapter.destroyed).toBe(false)
				expect(collapse.isDisposed()).toBe(!borrowed)
				adapter.destroy()
				expect(adapter.binding.destroyed).toBe(true)
				expect(collapse.isDisposed()).toBe(!borrowed)
				expect(model.destroyed).toBe(false)
				model.expansion.clear(key)
				expect(model.expansion.keys.size).toBe(0)
				collapse.dispose()
			} finally {
				scope.destroy()
				adapter.destroy()
				for (const panel of root.querySelectorAll<HTMLElement>('td > div'))
					plain.component(collapses, panel)?.dispose()
				model.destroy()
				root.remove()
			}
		},
	)

	it('opens a newly expanded detail panel through Collapse, keeps a hidden open row open, and closes a collapsed row back to hidden', async () => {
		const root = render(
			'<table><thead><tr><th>Name</th><th>Open</th></tr></thead><tbody><tr><td>B</td><td><button type="button" data-table-expand>Details</button></td></tr><tr><td>A</td><td><button type="button" data-table-expand>Details</button></td></tr></tbody></table>',
		)
		const host = requireValue(root.querySelector('table'))
		const body = requireValue(host.tBodies[0])
		const model = createAdapterTableDocument(host)
		const adapter = createVeneerTable(host, model, {
			binding: {
				detail: (element, row) => {
					const cell = requireValue(element.cells[0])
					if (cell.firstElementChild !== null) return
					const panel = document.createElement('div')
					panel.className = 'collapse'
					panel.textContent = `Notes for ${String(row['0'])}`
					cell.append(panel)
				},
			},
		})
		const button = requireValue(body.rows[0]?.querySelector('button'))
		const collapses = new VeneerRegistry(document)
		try {
			await userEvent.click(button)
			await waitForCondition('the detail row opens', () => body.rows.length === 3)
			const detail = requireValue(body.rows[1])
			const panel = requireValue(detail.querySelector<HTMLElement>('div'))
			// The panel opens through Collapse's measured height transition, which the binding's controls
			// describe: the button keeps the binding's expanded state and points at the detail row.
			expect(panel.classList.contains('collapsing')).toBe(true)
			expect(collapses.component(createBootstrapCollapsePlugin(), panel)?.phase).toBe('showing')
			expect(button.getAttribute('aria-expanded')).toBe('true')
			expect(button.getAttribute('aria-controls')).toBe(detail.id)
			await waitForCondition('the panel settles open', () => panel.classList.contains('show'))
			expect(panel.style.height).toBe('')
			// A filter that hides the open row keeps its panel open, so the row returns without a transition.
			model.filter.set({ column: '0', operator: 'equals', value: 'A' })
			await waitForCondition(
				'the open row leaves the view',
				() => body.querySelectorAll('tr:not([hidden])').length === 1,
			)
			model.filter.remove()
			await waitForCondition(
				'the open row returns',
				() => body.querySelectorAll('tr:not([hidden])').length === 3,
			)
			expect([panel.classList.contains('show'), panel.classList.contains('collapsing')]).toEqual([
				true,
				false,
			])
			// Closing the row holds the detail row through Collapse's hide, then returns the retained panel
			// to the authored hidden state, and a second press during the transition is refused.
			await userEvent.click(button)
			expect(body.rows.length).toBe(3)
			expect(panel.classList.contains('collapsing')).toBe(true)
			expect(collapses.component(createBootstrapCollapsePlugin(), panel)?.phase).toBe('hiding')
			expect(model.expansion.keys.size).toBe(1)
			await userEvent.click(button)
			expect(body.rows.length).toBe(3)
			expect(model.expansion.keys.size).toBe(1)
			await waitForCondition('the detail row closes', () => body.rows.length === 2)
			expect(model.expansion.keys.size).toBe(0)
			expect(panel.className).toBe('collapse')
			expect(collapses.component(createBootstrapCollapsePlugin(), panel)).toBeUndefined()
			await userEvent.click(button)
			await waitForCondition('the detail row opens again', () => body.rows.length === 3)
			expect(body.rows[1]).toBe(detail)
			expect(panel.classList.contains('collapsing')).toBe(true)
			adapter.destroy()
			expect(collapses.component(createBootstrapCollapsePlugin(), panel)).toBeUndefined()
			expect(panel.className).toBe('collapse')
		} finally {
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('holds every shown detail row through its hide on a page close and removes each after hidden', async () => {
		const { root, body, model, adapter, page } = renderDetailTable()
		try {
			await userEvent.click(page)
			await waitForCondition('both detail rows settle open', () =>
				Array.from(body.querySelectorAll('td > div')).every((panel) =>
					panel.classList.contains('show'),
				),
			)
			expect(body.rows.length).toBe(4)
			await userEvent.click(page)
			const panels = Array.from(body.querySelectorAll('td > div'))
			expect(body.rows.length).toBe(4)
			expect(panels.map((panel) => panel.classList.contains('collapsing'))).toEqual([true, true])
			expect(model.expansion.keys.size).toBe(2)
			await waitForCondition('both detail rows close', () => body.rows.length === 2)
			expect(model.expansion.keys.size).toBe(0)
		} finally {
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('completes a close and clears the key when the transition is off, then shows the retained panel on the next open', async () => {
		const { root, body, model, adapter, rows } = renderDetailTable({ motion: false })
		const button = requireValue(rows[0])
		try {
			await userEvent.click(button)
			await waitForCondition('the detail row opens', () => body.rows.length === 3)
			const panel = requireValue(body.querySelector<HTMLElement>('td > div'))
			await waitForCondition('the panel settles open', () => panel.classList.contains('show'))
			await userEvent.click(button)
			await waitForCondition('the detail row closes', () => body.rows.length === 2)
			expect(model.expansion.keys.size).toBe(0)
			expect(panel.className).toBe('collapse')
			await userEvent.click(button)
			await waitForCondition('the detail row opens again', () => body.rows.length === 3)
			await waitForCondition('the retained panel shows again', () =>
				panel.classList.contains('show'),
			)
		} finally {
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	// The panel belongs to the app, so its hide outlives the table. The guard under test is the table's
	// close listener, removed with the table's lifetime signal: a late hidden clears no key. The emptied
	// panel and closing sets back it up, so no single removal turns this red.
	it('leaves the key open when an app-owned panel finishes hiding after the table is destroyed', async () => {
		const { root, body, model, adapter, rows } = renderDetailTable({ owned: true })
		const button = requireValue(rows[0])
		try {
			await userEvent.click(button)
			await waitForCondition('the detail row opens', () => body.rows.length === 3)
			const panel = requireValue(body.querySelector<HTMLElement>('td > div'))
			await waitForCondition('the panel settles open', () => panel.classList.contains('show'))
			await userEvent.click(button)
			expect(panel.classList.contains('collapsing')).toBe(true)
			adapter.destroy()
			expect(panel.classList.contains('collapsing')).toBe(true)
			await waitForCondition(
				'the app-owned panel finishes hiding',
				() => panel.className === 'collapse',
			)
			await waitForDelay(50)
			expect(model.expansion.keys.size).toBe(1)
		} finally {
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('keeps a row whose filter hides it during the close from reopening over a hidden panel', async () => {
		const { root, body, model, adapter, rows } = renderDetailTable()
		const button = requireValue(rows[0])
		try {
			await userEvent.click(button)
			await waitForCondition('the detail row opens', () => body.rows.length === 3)
			const panel = requireValue(body.querySelector<HTMLElement>('td > div'))
			await waitForCondition('the panel settles open', () => panel.classList.contains('show'))
			await userEvent.click(button)
			model.filter.set({ column: '0', operator: 'equals', value: 'A' })
			await waitForDelay(500)
			model.filter.remove()
			await waitForCondition('the rows return', () => body.rows.length === 2)
			expect(model.expansion.keys.size).toBe(0)
		} finally {
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('holds no released panel in the closing set, so a later outside hide clears no key', async () => {
		const { root, body, model, adapter, rows } = renderDetailTable()
		const button = requireValue(rows[0])
		try {
			await userEvent.click(button)
			await waitForCondition('the detail row opens', () => body.rows.length === 3)
			const panel = requireValue(body.querySelector<HTMLElement>('td > div'))
			await waitForCondition('the panel settles open', () => panel.classList.contains('show'))
			await userEvent.click(button)
			model.expansion.clear()
			await waitForCondition('the reset removes the detail row', () => body.rows.length === 2)
			await userEvent.click(button)
			await waitForCondition('the row opens again', () => body.rows.length === 3)
			await waitForCondition('the panel settles open again', () => panel.classList.contains('show'))
			createBootstrapCollapse(panel).hide()
			await waitForCondition('the outside hide completes', () => panel.className === 'collapse')
			await waitForDelay(50)
			expect(model.expansion.keys.size).toBe(1)
			await userEvent.click(button)
			await waitForCondition('the later close clears', () => body.rows.length === 2)
			expect(model.expansion.keys.size).toBe(0)
		} finally {
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('hides every panel a detail row holds and clears the key once, after the last hidden', async () => {
		const { root, body, model, adapter, rows } = renderDetailTable({ panels: 2 })
		const button = requireValue(rows[0])
		try {
			await userEvent.click(button)
			await waitForCondition('the detail row opens', () => body.rows.length === 3)
			const panels = Array.from(body.querySelectorAll<HTMLElement>('td > div'))
			expect(panels.length).toBe(2)
			await waitForCondition('both panels settle open', () =>
				panels.every((panel) => panel.classList.contains('show')),
			)
			await userEvent.click(button)
			expect(panels.map((panel) => panel.classList.contains('collapsing'))).toEqual([true, true])
			expect(model.expansion.keys.size).toBe(1)
			await waitForCondition('the detail row closes', () => body.rows.length === 2)
			expect(model.expansion.keys.size).toBe(0)
			expect(panels.map((panel) => panel.className)).toEqual(['collapse', 'collapse'])
		} finally {
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('applies the opening entries of a prevented request that also closes a row', async () => {
		const { root, body, model, adapter, rows } = renderDetailTable()
		const button = requireValue(rows[0])
		try {
			await userEvent.click(button)
			await waitForCondition('the detail row opens', () => body.rows.length === 3)
			const panel = requireValue(body.querySelector<HTMLElement>('td > div'))
			await waitForCondition('the panel settles open', () => panel.classList.contains('show'))
			const closing = requireValue(Array.from(model.expansion.keys)[0])
			const opening = requireValue(
				Array.from(body.rows, (row) => row.getAttribute('data-table-key')).find(
					(key) => key !== null && key !== closing,
				),
			)
			const request = new CustomEvent('table-expand', {
				cancelable: true,
				detail: [
					{ key: closing, expanded: false },
					{ key: opening, expanded: true },
				],
			})
			adapter.binding.emitter.emit('expand', request)
			expect(request.defaultPrevented).toBe(true)
			expect(model.expansion.keys.has(opening)).toBe(true)
			await waitForCondition('the closed row leaves', () => !model.expansion.keys.has(closing))
			expect(Array.from(model.expansion.keys)).toEqual([opening])
		} finally {
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('clears a key that holds no panel inside a prevented page close', async () => {
		const { root, body, model, adapter, page } = renderDetailTable({ bare: 'A' })
		try {
			await userEvent.click(page)
			await waitForCondition('both keys open and the panel settles', () =>
				Array.from(body.querySelectorAll('td > div')).every((panel) =>
					panel.classList.contains('show'),
				),
			)
			expect(model.expansion.keys.size).toBe(2)
			await userEvent.click(page)
			expect(model.expansion.keys.size).toBe(1)
			await waitForCondition('the held row closes', () => model.expansion.keys.size === 0)
		} finally {
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('leaves the key and holds nothing when a panel vetoes its hide', async () => {
		const { root, body, model, adapter, rows } = renderDetailTable()
		const button = requireValue(rows[0])
		try {
			await userEvent.click(button)
			await waitForCondition('the detail row opens', () => body.rows.length === 3)
			const panel = requireValue(body.querySelector<HTMLElement>('td > div'))
			await waitForCondition('the panel settles open', () => panel.classList.contains('show'))
			const vetoes = createRecorder<readonly [Event]>()
			panel.addEventListener('hide.bs.collapse', (event) => {
				vetoes.handler(event)
				event.preventDefault()
			})
			await userEvent.click(button)
			expect(vetoes.count).toBe(1)
			expect(model.expansion.keys.size).toBe(1)
			expect(panel.classList.contains('show')).toBe(true)
			// A hidden event the vetoed hide never produced finds nothing held.
			panel.dispatchEvent(new CustomEvent('hidden.bs.collapse', { bubbles: true }))
			expect(model.expansion.keys.size).toBe(1)
			expect(body.rows.length).toBe(3)
		} finally {
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('leaves the key open when one of several panels vetoes its hide, until the last one hides', async () => {
		const { root, body, model, adapter, rows } = renderDetailTable({ panels: 2 })
		const button = requireValue(rows[0])
		const stop = new AbortController()
		try {
			await userEvent.click(button)
			await waitForCondition('the detail row opens', () => body.rows.length === 3)
			const [first, second] = body.querySelectorAll<HTMLElement>('td > div')
			await waitForCondition('both panels settle open', () =>
				[first, second].every((panel) => panel?.classList.contains('show')),
			)
			requireValue(second).addEventListener('hide.bs.collapse', (event) => event.preventDefault(), {
				signal: stop.signal,
			})
			await userEvent.click(button)
			await waitForCondition('the first panel hides', () => first?.className === 'collapse')
			expect(model.expansion.keys.size).toBe(1)
			expect(second?.classList.contains('show')).toBe(true)
			expect(body.rows.length).toBe(3)
			stop.abort()
			await userEvent.click(button)
			await waitForCondition('the detail row closes', () => body.rows.length === 2)
			expect(model.expansion.keys.size).toBe(0)
		} finally {
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('closes the row when a panel the page was already hiding ends after the pressed ones', async () => {
		const { root, body, model, adapter, rows } = renderDetailTable({ panels: 2 })
		const button = requireValue(rows[0])
		try {
			await userEvent.click(button)
			await waitForCondition(
				'both panels settle open',
				() => Array.from(adapter.collapses.values(), ({ phase }) => phase).join() === 'shown,shown',
			)
			const [first, second] = adapter.collapses.values()
			requireValue(first).element.style.transition = 'none'
			requireValue(second).hide()
			button.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
			expect(requireValue(second).phase).toBe('hiding')
			await waitForCondition('the detail row closes', () => body.rows.length === 2)
			expect(model.expansion.keys.size).toBe(0)
		} finally {
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('ignores replacement completion after the owner destroys a borrowed collapse during close', async () => {
		const { root, body, model, adapter } = renderDetailTable({ owned: true })
		const button = requireValue(body.querySelector<HTMLButtonElement>('button[data-table-expand]'))
		try {
			await userEvent.click(button)
			const panel = requireValue(body.querySelector<HTMLElement>('td > div'))
			const borrowed = requireValue(adapter.collapses.get(panel))
			await waitForCondition('the borrowed panel settles open', () => borrowed.phase === 'shown')
			const key = requireValue(button.closest('tr')?.getAttribute('data-table-key'))
			button.click()
			expect(borrowed.phase).toBe('hiding')
			borrowed.dispose()
			const replacement = createBootstrapCollapse(panel, { toggle: false })
			try {
				replacement.show()
				await waitForCondition('the replacement settles open', () => replacement.phase === 'shown')
				replacement.hide()
				await waitForCondition(
					'the replacement settles closed',
					() => replacement.phase === 'hidden',
				)
				expect(model.expansion.keys.has(key)).toBe(true)
				expect(adapter.destroyed).toBe(false)
				expect(adapter.collapses.has(panel)).toBe(false)
				button.click()
				expect(model.expansion.keys.has(key)).toBe(false)
			} finally {
				replacement.dispose()
			}
		} finally {
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('clears no key when a collapse nested in the panel reports hidden during the close', async () => {
		const { root, body, model, adapter, rows } = renderDetailTable()
		const button = requireValue(rows[0])
		try {
			await userEvent.click(button)
			await waitForCondition('the detail row opens', () => body.rows.length === 3)
			const panel = requireValue(body.querySelector<HTMLElement>('td > div'))
			await waitForCondition('the panel settles open', () => panel.classList.contains('show'))
			const nested = document.createElement('div')
			nested.className = 'collapse'
			panel.append(nested)
			await userEvent.click(button)
			expect(panel.classList.contains('collapsing')).toBe(true)
			nested.dispatchEvent(new CustomEvent('hidden.bs.collapse', { bubbles: true }))
			expect(model.expansion.keys.size).toBe(1)
			expect(body.rows.length).toBe(3)
			await waitForCondition('the detail row closes', () => body.rows.length === 2)
			expect(model.expansion.keys.size).toBe(0)
		} finally {
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('accepts unambiguous spanned metadata and releases reentrant initial native rendering', () => {
		const root = render(
			'<table><thead><tr><th colspan="2">Name</th></tr></thead><tbody><tr><td colspan="2">B</td></tr><tr><td>A</td></tr></tbody></table>',
		)
		const host = requireValue(root.querySelector('table'))
		const model = createAdapterTableDocument(host)
		const registry = new VeneerRegistry(document)
		const plugin: PluginInterface<VeneerTableInterface> = createVeneerTablePlugin(() => model, {
			binding: { on: { render: () => registry.component(plugin, host)?.destroy() } },
		})
		const adapter = plugin.create(host, registry)
		try {
			expect(adapter.destroyed).toBe(true)
			expect(adapter.binding.destroyed).toBe(true)
			expect(registry.component(plugin, host)).toBeUndefined()
			expect(model.destroyed).toBe(false)
			expect(model.rows.rows()).toHaveLength(2)
		} finally {
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('refuses a binding read from the initial native render hook with its family code', () => {
		const root = render(
			'<table><thead><tr><th>Name</th></tr></thead><tbody><tr><td>B</td></tr><tr><td>A</td></tr></tbody></table>',
		)
		const host = requireValue(root.querySelector('table'))
		const model = createAdapterTableDocument(host)
		const registry = new VeneerRegistry(document)
		const reads = createRecorder<readonly [unknown]>()
		const plugin: PluginInterface<VeneerTableInterface> = createVeneerTablePlugin(() => model, {
			binding: {
				on: {
					render: () => reads.handler(attempt(() => registry.component(plugin, host)?.binding)),
				},
			},
		})
		const adapter = plugin.create(host, registry)
		try {
			expect(reads.calls).toEqual([
				[
					{
						success: false,
						error: expect.objectContaining({
							code: 'TABLE_BINDING',
							message: 'The native table binding is initializing',
						}),
					},
				],
			])
			expect(adapter.destroyed).toBe(false)
			expect(adapter.binding.destroyed).toBe(false)
		} finally {
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('projects selection classes and borrowed manager state without losing authored classes', async () => {
		const root = render(
			'<section><input type="checkbox" data-table-page><table><thead><tr><th><button>Name</button></th></tr></thead><tbody><tr class="authored"><td>B<input type="checkbox" data-table-select></td></tr><tr class="table-active"><td>A<input type="checkbox" data-table-select></td></tr></tbody></table></section>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector('table'))
		const body = requireValue(host.tBodies[0])
		const original = Array.from(body.rows)
		const model = createAdapterTableDocument(host)
		const adapter = createVeneerTable(host, model, { binding: { scope: root } })
		try {
			expect(original[1]?.classList.contains('table-active')).toBe(false)
			const checkbox = requireValue(body.querySelector('input'))
			expect(checkbox.classList.contains('form-check-input')).toBe(true)
			await userEvent.click(checkbox)
			expect(model.selection.keys.has('row-0')).toBe(true)
			expect(original[0]?.classList.contains('table-active')).toBe(true)
			model.filter.set({ column: '0', operator: 'equals', value: 'A' })
			await waitForCondition(
				'filter projects its selected view',
				() => body.querySelectorAll('tr:not([hidden])').length === 1,
			)
			expect([...body.querySelectorAll('tr:not([hidden])')]).toEqual([original[1]])
			model.selection.clear()
			model.filter.remove()
			await waitForCondition(
				'filter removal restores retained nodes',
				() => body.querySelectorAll('tr:not([hidden])').length === 2,
			)
			expect(Array.from(body.rows)).toEqual(original)
			expect(checkbox).toHaveProperty('checked', false)
			expect(original[0]?.classList.contains('table-active')).toBe(false)
			model.sort.set({ column: '0', direction: 'ascending' })
			await waitForCondition(
				'sort projects the requested order',
				() => body.rows[0] === original[1],
			)
			expect(Array.from(body.rows)).toEqual([original[1], original[0]])
			expect(original[0]?.classList.contains('authored')).toBe(true)
			adapter.destroy()
			expect(adapter.binding.destroyed).toBe(true)
			expect(original[0]?.className).toBe('authored')
			expect(original[1]?.className).toBe('table-active')
			expect(checkbox.classList.contains('form-check-input')).toBe(false)
			model.selection.clear()
			expect(model.selection.keys.size).toBe(0)
		} finally {
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('emits one render after the construction projection, as the form does', async () => {
		const root = render(
			'<table><thead><tr><th>Name</th></tr></thead><tbody><tr><td>B<input type="checkbox" data-table-select></td></tr></tbody></table>',
		)
		const host = requireValue(root.querySelector('table'))
		const checkbox = requireValue(host.querySelector('input'))
		const model = createAdapterTableDocument(host)
		const native = createRecorder<readonly []>()
		const renders = createRecorder<readonly [Event]>()
		const projected: boolean[] = []
		host.addEventListener(VENEER_TABLE_EVENTS.render, () =>
			projected.push(checkbox.classList.contains('form-check-input')),
		)
		const adapter = createVeneerTable(host, model, {
			binding: { on: { render: native.handler } },
			on: { render: renders.handler },
		})
		try {
			expect([native.count, renders.count]).toEqual([1, 1])
			expect(projected).toEqual([true])
			expect(renders.calls[0]?.[0]).toMatchObject({
				type: VENEER_TABLE_EVENTS.render,
				detail: null,
				bubbles: true,
				cancelable: false,
			})
			model.selection.toggle('row-0')
			await waitForCondition('the binding renders the selection', () => native.count === 2)
			expect(renders.count).toBe(2)
			expect(projected).toEqual([true, true])
		} finally {
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('dispatches every table event with the cancelability its event map declares', async () => {
		const root = render(
			'<table><thead><tr><th><button>Name</button></th></tr></thead><tbody><tr><td>B</td></tr><tr><td>A</td></tr></tbody></table>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector('table'))
		const model = createAdapterTableDocument(host)
		const declared: ReadonlyArray<readonly [keyof VeneerTableEventMap, boolean]> = [
			['sort', true],
			['render', false],
			['error', false],
		]
		const seen = new Map<string, boolean>()
		for (const [name] of declared)
			host.addEventListener(VENEER_TABLE_EVENTS[name], (event) =>
				seen.set(event.type, event.cancelable),
			)
		const heard = declared.map(([name]) => [name, createRecorder<readonly [Event]>()] as const)
		const adapter = createVeneerTable(host, model, {
			binding: {
				detail: () => {
					throw new Error('detail')
				},
			},
			on: Object.fromEntries(heard.map(([name, { handler }]) => [name, handler])),
		})
		try {
			await userEvent.click(requireValue(host.querySelector('button')))
			model.expansion.expand('row-0')
			await waitForCondition('the native error reaches the host', () => seen.has('error.vn.table'))
			for (const [name, cancelable] of declared)
				expect([name, seen.get(VENEER_TABLE_EVENTS[name])]).toEqual([name, cancelable])
			expect(
				heard.map(([, { calls }]) => [...new Set(calls.map(([event]) => event.type))]),
			).toStrictEqual([['sort.vn.table'], ['render.vn.table'], ['error.vn.table']])
		} finally {
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('keeps the document order and freezes the detail when a hook prevents a sort', async () => {
		const root = render(
			'<table><thead><tr><th scope="col"><button>Reference</button></th></tr></thead><tbody><tr><td>B</td></tr><tr><td>A</td></tr></tbody></table>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector('table'))
		const header = requireValue(host.tHead?.rows[0]?.cells[0])
		const body = requireValue(host.tBodies[0])
		const original = Array.from(body.rows)
		const events = createRecorder<readonly [VeneerTableEventMap['sort']]>()
		const sorter = createVeneerTable(host, createAdapterTableDocument(host), {
			on: { sort: events.handler },
		})
		host.addEventListener(VENEER_TABLE_EVENTS.sort, (event) => event.preventDefault())
		try {
			await userEvent.click(requireValue(header.querySelector('button')))
			expect(events.count).toBe(1)
			const request = requireValue(events.calls[0]?.[0])
			expect(request.cancelable).toBe(true)
			expect(request.defaultPrevented).toBe(true)
			expect(Object.isFrozen(request.detail.orders)).toBe(true)
			expect(request.detail).toEqual({ orders: [{ column: '0', direction: 'ascending' }] })
			expect(sorter.document.sort.orders()[0]).toBeUndefined()
			expect(Array.from(body.rows)).toEqual(original)
			expect(header.hasAttribute('aria-sort')).toBe(false)
		} finally {
			sorter.destroy()
			root.remove()
		}
	})

	it.each(AMBIGUOUS_METADATA_CASES)(
		'refuses ambiguous authored metadata before mutating the borrowed document: $invalid',
		({ mutate }) => {
			const root = render(
				'<table><thead><tr><th>Name</th></tr></thead><tbody><tr><td>B</td></tr><tr><td>A</td></tr></tbody></table>',
			)
			const host = requireValue(root.querySelector('table'))
			const model = createAdapterTableDocument(host)
			mutate(requireValue(host.tBodies[0]).rows)
			const markup = host.innerHTML
			const before = model.rows.rows()
			try {
				expect(() => createVeneerTable(host, model)).toThrow(
					expect.objectContaining({ code: 'STRUCTURE' }),
				)
				expect(model.rows.rows()).toEqual(before)
				expect(host.innerHTML).toBe(markup)
			} finally {
				model.destroy()
				root.remove()
			}
		},
	)

	it('retains an inserted row across redraws while another sorter stays independent', async () => {
		const root = render(
			'<table><thead><tr><th><button>Reference</button></th></tr></thead><tbody><tr><td>C</td></tr><tr><td>A</td></tr></tbody></table><table><thead><tr><th><button>Other reference</button></th></tr></thead><tbody><tr><td>Z</td></tr><tr><td>X</td></tr></tbody></table>',
		)
		document.body.append(root)
		const hosts = root.querySelectorAll('table')
		const first = requireValue(hosts[0])
		const second = requireValue(hosts[1])
		const body = requireValue(first.tBodies[0])
		const other = requireValue(second.tBodies[0])
		const original = Array.from(body.rows)
		const untouched = Array.from(other.rows)
		const sorter = createVeneerTable(first, createAdapterTableDocument(first))
		const independent = createVeneerTable(second, createAdapterTableDocument(second))
		try {
			await userEvent.click(requireValue(first.querySelector('button')))
			const added = body.insertRow()
			added.setAttribute('data-table-key', 'added')
			added.insertCell().setAttribute('data-table-column', '0')
			requireValue(added.cells[0]).textContent = 'B'
			await waitForCondition('the inserted row reaches the middle', () => body.rows[1] === added)
			await userEvent.click(requireValue(first.querySelector('button')))
			expect(Array.from(body.rows)).toEqual([original[0], added, original[1]])
			expect(Array.from(other.rows)).toEqual(untouched)
			await userEvent.click(requireValue(second.querySelector('button')))
			expect(Array.from(other.rows)).toEqual([untouched[1], untouched[0]])
			expect(Array.from(body.rows)).toEqual([original[0], added, original[1]])
			await userEvent.click(requireValue(first.querySelector('button')))
			expect(Array.from(body.rows)).toEqual([...original, added])
		} finally {
			sorter.destroy()
			independent.destroy()
			root.remove()
		}
	})

	it('cycles ascending, descending, and store order through real header clicks', async () => {
		const root = render(
			'<table><thead><tr><th><button>Parcels</button></th><th><button>Service</button></th></tr></thead><tbody><tr><td>9</td><td>C</td></tr><tr><td>10</td><td>A</td></tr><tr><td> </td><td>B</td></tr></tbody><tfoot><tr><td>Footer</td></tr></tfoot></table>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector('table'))
		const body = requireValue(host.tBodies[0])
		const original = Array.from(body.rows)
		const header = requireValue(host.tHead?.rows[0]?.cells[0])
		const button = requireValue(header.querySelector('button'))
		const events = createRecorder<readonly [VeneerTableEventMap['sort']]>()
		const sorter = createVeneerTable(host, createAdapterTableDocument(host, ['number', 'text']), {
			on: { sort: events.handler },
		})
		try {
			await userEvent.click(button)
			expect(Array.from(body.rows)).toEqual([original[2], original[0], original[1]])
			expect(header.getAttribute('aria-sort')).toBe('ascending')
			expect(host.querySelectorAll('[aria-sort]')).toHaveLength(1)
			expect(events.count).toBe(1)
			expect(events.calls[0]?.[0]).toMatchObject({
				type: VENEER_TABLE_EVENTS.sort,
				cancelable: true,
				detail: { orders: [{ column: '0', direction: 'ascending' }] },
			})
			expect(sorter.document.sort.orders()[0]).toEqual({ column: '0', direction: 'ascending' })
			await userEvent.click(button)
			expect(Array.from(body.rows)).toEqual([original[1], original[0], original[2]])
			expect(header.getAttribute('aria-sort')).toBe('descending')
			await userEvent.click(button)
			expect(Array.from(body.rows)).toEqual(original)
			expect(header.hasAttribute('aria-sort')).toBe(false)
			expect(sorter.document.sort.orders()[0]).toBeUndefined()
			expect(events.count).toBe(3)
			expect(events.calls[2]?.[0].detail).toEqual({ orders: [] })
			expect(host.tFoot?.rows[0]?.textContent).toBe('Footer')
			expect(host.querySelector('[data-key], [aria-rowindex], [aria-rowcount]')).toBeNull()
			console.info(
				'sorter-cycle',
				JSON.stringify({
					browser: navigator.userAgent,
					ascending: ['blank', '9', '10'],
					descending: ['10', '9', 'blank'],
					cleared: 'store',
					events: events.count,
				}),
			)
		} finally {
			sorter.destroy()
			root.remove()
		}
	})

	it('switches to a single column and batches remove plus set into one redraw', async () => {
		const root = render(
			'<table><thead><tr><th><button>Reference</button></th><th><button>Parcels</button></th></tr></thead><tbody><tr><td>C</td><td>1</td></tr><tr><td>A</td><td>3</td></tr><tr><td>B</td><td>2</td></tr></tbody></table>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector('table'))
		const body = requireValue(host.tBodies[0])
		const original = Array.from(body.rows)
		const headers = requireValue(host.tHead?.rows[0])
		const sorter = createVeneerTable(host, createAdapterTableDocument(host, ['text', 'number']))
		const mutations = createRecorder<readonly [readonly MutationRecord[]]>()
		const observer = new MutationObserver(mutations.handler)
		try {
			await userEvent.click(requireValue(headers.cells[0]?.querySelector('button')))
			expect(Array.from(body.rows)).toEqual([original[1], original[2], original[0]])
			observer.observe(body, { childList: true })
			await userEvent.click(requireValue(headers.cells[1]?.querySelector('button')))
			expect(Array.from(body.rows)).toEqual([original[0], original[2], original[1]])
			expect(headers.cells[0]?.hasAttribute('aria-sort')).toBe(false)
			expect(headers.cells[1]?.getAttribute('aria-sort')).toBe('ascending')
			expect(sorter.document.sort.orders()[0]).toEqual({ column: '1', direction: 'ascending' })
			expect(mutations.count).toBe(1)
			expect(mutations.calls[0]?.[0]).toHaveLength(4)
			mutations.clear()
			sorter.document.sort.set({ column: '1', direction: 'ascending' })
			await waitForDelay()
			expect(mutations.count).toBe(0)
		} finally {
			observer.disconnect()
			sorter.destroy()
			root.remove()
		}
	})

	it('orders mixed values transitively with a natural collator and stable ties', async () => {
		const root = render(
			'<div lang="en"><table><thead><tr><th><button>Value</button></th></tr></thead><tbody><tr><td>20</td></tr><tr><td>1f</td></tr><tr><td>1e3</td></tr><tr><td>1f</td></tr><tr><td></td></tr></tbody></table></div>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector('table'))
		const body = requireValue(host.tBodies[0])
		const original = Array.from(body.rows)
		const sorter = createVeneerTable(host, createAdapterTableDocument(host))
		try {
			await userEvent.click(requireValue(host.querySelector('button')))
			expect(Array.from(body.rows)).toEqual([
				original[4],
				original[2],
				original[1],
				original[3],
				original[0],
			])
			await userEvent.click(requireValue(host.querySelector('button')))
			expect(Array.from(body.rows)).toEqual([
				original[0],
				original[1],
				original[3],
				original[2],
				original[4],
			])
		} finally {
			sorter.destroy()
			root.remove()
		}
	})

	it('uses the consumer collation language and keeps accents distinct', async () => {
		const root = render(
			'<div lang="sv"><table><thead><tr><th><button>Name</button></th></tr></thead><tbody><tr><td>ä</td></tr><tr><td>z</td></tr><tr><td>a</td></tr></tbody></table></div>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector('table'))
		const body = requireValue(host.tBodies[0])
		const sorter = createVeneerTable(host, createAdapterTableDocument(host, ['text'], 'sv'))
		try {
			await userEvent.click(requireValue(host.querySelector('button')))
			expect(Array.from(body.rows, (row) => row.textContent)).toEqual(['a', 'z', 'ä'])
		} finally {
			sorter.destroy()
			root.remove()
		}
	})

	it('takes data and datetime keys before visible text and ignores nested headers', async () => {
		const root = render(
			'<table><thead><tr><th><button>Parcels</button></th><th><button>Updated</button></th><th>Detail</th></tr></thead><tbody><tr><td><data value="10">One</data></td><td><time datetime="2026-10-08T08:00:00Z">Later</time></td><td><table><thead><tr><th aria-sort="descending"><button>Nested</button></th></tr></thead><tbody><tr><td>Nest</td></tr></tbody></table></td></tr><tr><td><data value="9">Twenty</data></td><td><time datetime="2026-10-08T09:00:00Z">Earlier</time></td><td>Other</td></tr></tbody></table>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector('table'))
		const body = requireValue(host.tBodies[0])
		const original = Array.from(body.rows)
		const nested = requireValue(body.querySelector('table'))
		const nestedMarkup = nested.innerHTML
		const sorter = createVeneerTable(host, createAdapterTableDocument(host, ['number', 'text']))
		try {
			await userEvent.click(requireValue(host.tHead?.rows[0]?.cells[0]?.querySelector('button')))
			expect(Array.from(body.rows)).toEqual([original[1], original[0]])
			await userEvent.click(requireValue(host.tHead?.rows[0]?.cells[1]?.querySelector('button')))
			expect(Array.from(body.rows)).toEqual(original)
			await userEvent.click(requireValue(nested.querySelector('button')))
			expect(sorter.document.sort.orders()[0]).toEqual({ column: '1', direction: 'ascending' })
			expect(nested.innerHTML).toBe(nestedMarkup)
			sorter.destroy()
			expect(nested.innerHTML).toBe(nestedMarkup)
		} finally {
			sorter.destroy()
			root.remove()
		}
	})

	it('honors a canceled request and ignores clicks outside the header button', async () => {
		const root = render(
			'<table><thead><tr><th scope="col"><button>Reference</button><a href="#">Help</a><span>Outside button</span></th></tr></thead><tbody><tr><td>B</td></tr><tr><td>A</td></tr></tbody></table>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector('table'))
		const header = requireValue(host.tHead?.rows[0]?.cells[0])
		const body = requireValue(host.tBodies[0])
		const original = Array.from(body.rows)
		const events = createRecorder<readonly [VeneerTableEventMap['sort']]>()
		const sorter = createVeneerTable(host, createAdapterTableDocument(host), {
			on: { sort: events.handler },
		})
		try {
			host.addEventListener(VENEER_TABLE_EVENTS.sort, (event) => event.preventDefault(), {
				once: true,
			})
			await userEvent.click(requireValue(header.querySelector('button')))
			expect(events.count).toBe(1)
			expect(sorter.document.sort.orders()[0]).toBeUndefined()
			expect(Array.from(body.rows)).toEqual(original)
			expect(header.hasAttribute('aria-sort')).toBe(false)
			await userEvent.click(requireValue(header.querySelector('span')))
			expect(events.count).toBe(1)
			expect(header.hasAttribute('tabindex')).toBe(false)
			expect(header.tabIndex).toBe(-1)
			await userEvent.click(requireValue(header.querySelector('button')))
			expect(Array.from(body.rows)).toEqual([original[1], original[0]])
			host.addEventListener(VENEER_TABLE_EVENTS.sort, (event) => event.preventDefault(), {
				once: true,
			})
			requireValue(header.querySelector('button')).click()
			expect(sorter.document.sort.orders()[0]?.direction).toBe('ascending')
			expect(header.getAttribute('aria-sort')).toBe('ascending')
		} finally {
			sorter.destroy()
			root.remove()
		}
	})

	it('projects an explicit core direction and restores authored attributes on destroy', async () => {
		const root = render(
			'<table><thead><tr><th aria-sort="ascending"><button>Reference</button></th><th aria-sort="none"><button>Parcels</button></th><th aria-sort="other">Plain</th></tr></thead><tbody><tr><td>B</td><td>2</td><td>Other</td></tr><tr><td>A</td><td>1</td><td>Plain</td></tr></tbody></table>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector('table'))
		const header = requireValue(host.tHead?.rows[0])
		const body = requireValue(host.tBodies[0])
		const original = Array.from(body.rows)
		const model = createAdapterTableDocument(host)
		model.sort.set({ column: '0', direction: 'ascending' })
		const sorter = createVeneerTable(host, model)
		try {
			await waitForDelay()
			expect(Array.from(body.rows)).toEqual([original[1], original[0]])
			expect(sorter.document.sort.orders()[0]).toEqual({ column: '0', direction: 'ascending' })
			await userEvent.click(requireValue(header.cells[1]?.querySelector('button')))
			expect(Array.from(body.rows)).toEqual([original[1], original[0]])
			expect(sorter.document.sort.orders()[0]).toEqual({ column: '1', direction: 'ascending' })
			sorter.destroy()
			expect(Array.from(header.cells, (cell) => cell.getAttribute('aria-sort'))).toEqual([
				'ascending',
				'none',
				'other',
				null,
			])
			expect(Array.from(body.rows)).toEqual(original)
			await userEvent.click(requireValue(header.cells[0]?.querySelector('button')))
			expect(Array.from(body.rows)).toEqual(original)
			expect(() => sorter.document.sort.set({ column: '0', direction: 'descending' })).not.toThrow()
		} finally {
			sorter.destroy()
			root.remove()
		}
	})

	it('preserves focus in moved rows and stops later projections after teardown', async () => {
		const root = render(
			'<table><thead><tr><th><button>Parcels</button></th></tr></thead><tbody><tr><td>2</td></tr><tr><td><data value="1">One</data><button>Row action</button></td></tr></tbody></table>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector('table'))
		const body = requireValue(host.tBodies[0])
		const original = Array.from(body.rows)
		const focus = requireValue(body.querySelector('button'))
		const sorter = createVeneerTable(host, createAdapterTableDocument(host, ['number', 'text']))
		try {
			await userEvent.click(focus)
			sorter.document.sort.set({ column: '0', direction: 'ascending' })
			await waitForCondition('the focused row moves', () => body.rows[1] === original[0])
			expect(document.activeElement).toBe(focus)
			sorter.destroy()
			sorter.document.sort.set({ column: '0', direction: 'descending' })
			await waitForDelay()
			expect(Array.from(body.rows)).toEqual(original)
			expect(document.activeElement).toBe(focus)
		} finally {
			sorter.destroy()
			root.remove()
		}
	})

	it('ignores none and other as seeds and uses native Enter and Space activation', async () => {
		const root = render(
			'<table><thead><tr><th aria-sort="none"><button>Number</button></th><th aria-sort="other"><button>Name</button></th></tr><tr><th colspan="2">Second header row</th></tr></thead><tbody><tr><td>2</td><td>B</td></tr><tr><td>1</td><td>A</td></tr></tbody></table>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector('table'))
		const header = requireValue(host.tHead?.rows[0]?.cells[0])
		const button = requireValue(header.querySelector('button'))
		const body = requireValue(host.tBodies[0])
		const original = Array.from(body.rows)
		const sorter = createVeneerTable(host, createAdapterTableDocument(host, ['number', 'text']))
		try {
			expect(sorter.document.sort.orders()[0]).toBeUndefined()
			await userEvent.tab()
			expect(document.activeElement).toBe(button)
			await userEvent.keyboard('{Enter}')
			expect(Array.from(body.rows)).toEqual([original[1], original[0]])
			expect(header.getAttribute('aria-sort')).toBe('ascending')
			await userEvent.keyboard(' ')
			expect(Array.from(body.rows)).toEqual(original)
			expect(header.getAttribute('aria-sort')).toBe('descending')
			expect(host.tHead?.rows[1]?.textContent).toBe('Second header row')
		} finally {
			sorter.destroy()
			root.remove()
		}
	})

	it('stops a request whose event destroys the controller and refuses undeclared columns', () => {
		const root = render(
			'<table><thead><tr><th><button>Name</button></th></tr></thead><tbody><tr><td>B</td></tr><tr><td>A</td></tr></tbody></table>',
		)
		const host = requireValue(root.querySelector('table'))
		const sorter = createVeneerTable(host, createAdapterTableDocument(host))
		try {
			expect(() => sorter.document.sort.set({ column: '5', direction: 'ascending' })).toThrow(
				expect.objectContaining({ code: 'COLUMN' }),
			)
			host.addEventListener(VENEER_TABLE_EVENTS.sort, () => sorter.destroy(), { once: true })
			expect(() => requireValue(host.querySelector('button')).click()).not.toThrow()
			expect(sorter.destroyed).toBe(true)
			expect(sorter.document.sort.orders()[0]).toBeUndefined()
		} finally {
			sorter.destroy()
		}
	})

	it('reconciles inserted, removed, edited, and cleared cells while a term is set', async () => {
		const root = render(
			'<table><thead><tr><th><button>Parcels</button></th></tr></thead><tbody><tr><td>3</td></tr><tr><td><data value="1">One</data></td></tr></tbody></table>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector('table'))
		const body = requireValue(host.tBodies[0])
		const original = Array.from(body.rows)
		const sorter = createVeneerTable(host, createAdapterTableDocument(host, ['number', 'text']))
		try {
			await userEvent.click(requireValue(host.querySelector('button')))
			const added = body.insertRow()
			added.setAttribute('data-table-key', 'added')
			added.insertCell().setAttribute('data-table-column', '0')
			requireValue(added.cells[0]).textContent = '2'
			await waitForCondition('inserted row joins the sorted view', () => body.rows[1] === added)
			requireValue(original[0]?.cells[0]).firstChild?.replaceWith(document.createTextNode('0'))
			await waitForCondition('edited text reorders the row', () => body.rows[0] === original[0])
			requireValue(original[1]?.querySelector('data')).value = '4'
			await waitForCondition('data value reorders the row', () => body.rows[2] === original[1])
			requireValue(original[1]).remove()
			await waitForCondition('removed row stays removed', () => body.rows.length === 2)
			requireValue(added.cells[0]).removeAttribute('data-table-column')
			requireValue(added.cells[0]).textContent = ''
			await waitForCondition('cleared cell becomes absent', () => body.rows[0] === added)
			sorter.document.sort.remove()
			await waitForCondition(
				'clear restores store order after live changes',
				() => body.rows[0] === original[0],
			)
			expect(Array.from(body.rows)).toEqual([original[0], added])
			requireValue(added.cells[0]).setAttribute('data-table-column', '0')
			requireValue(added.cells[0]).textContent = '-2'
			await waitForDelay()
			expect(Array.from(body.rows)).toEqual([original[0], added])
			await userEvent.click(requireValue(host.querySelector('button')))
			expect(Array.from(body.rows)).toEqual([added, original[0]])
		} finally {
			sorter.destroy()
			root.remove()
		}
	})

	it('observes character data and datetime changes without observing its own moves again', async () => {
		const root = render(
			'<table><thead><tr><th><button>Updated</button></th></tr></thead><tbody><tr><td><time datetime="2026-10-08">First</time></td></tr><tr><td>2026-10-09</td></tr></tbody></table>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector('table'))
		const body = requireValue(host.tBodies[0])
		const original = Array.from(body.rows)
		const sorter = createVeneerTable(host, createAdapterTableDocument(host))
		try {
			await userEvent.click(requireValue(host.querySelector('button')))
			requireValue(body.querySelector('time')).dateTime = '2026-10-10'
			await waitForCondition('datetime moves the row', () => body.rows[1] === original[0])
			requireValue(original[1]?.cells[0]?.firstChild).nodeValue = '2026-10-11'
			await waitForCondition('character data moves the row', () => body.rows[0] === original[0])
			sorter.document.sort.remove()
			await waitForDelay()
			expect(Array.from(body.rows)).toEqual(original)
		} finally {
			sorter.destroy()
			root.remove()
		}
	})

	it('reports a refused live value through the error hook and recovers on a valid edit', async () => {
		const root = render(
			'<table><thead><tr><th><button>Name</button></th></tr></thead><tbody><tr><td>B</td></tr><tr><td>A</td></tr></tbody></table>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector('table'))
		const body = requireValue(host.tBodies[0])
		const original = Array.from(body.rows)
		const errors = createRecorder<readonly [unknown]>()
		const sorter = createVeneerTable(host, createAdapterTableDocument(host), {
			binding: { on: { error: errors.handler } },
		})
		try {
			await userEvent.click(requireValue(host.querySelector('button')))
			requireValue(original[0]?.cells[0]).textContent = 'x'.repeat(STRING_LIMIT + 1)
			await waitForCondition('the table reports the refused cell', () => errors.count === 1)
			expect(errors.calls[0]?.[0]).toMatchObject({ code: 'STRUCTURE' })
			requireValue(original[0]?.cells[0]).textContent = '0'
			await waitForCondition('a valid edit recovers the view', () => body.rows[0] === original[0])
		} finally {
			sorter.destroy()
			root.remove()
		}
	})

	it.each([false, true])(
		'rolls back table hook getters and preserves the error when cleanup throws: %s',
		(throwing) => {
			const host = document.createElement('table')
			host.innerHTML = '<thead><tr><th>Name</th></tr></thead><tbody><tr><td>Port</td></tr></tbody>'
			const model = createAdapterTableDocument(host)
			const registry = new VeneerRegistry(document)
			const plugin = createVeneerTablePlugin(() => model)
			const context = registry.context(plugin)
			const owned = createRecorder<readonly [VeneerTableInterface]>()
			const released = createRecorder<readonly [boolean]>()
			const failure = new Error('Hook getter failed')
			const cleanup = new Error('Release failed')
			const markup = host.outerHTML
			try {
				const result = attempt(
					() =>
						new VeneerTable(
							host,
							model,
							{
								...context,
								own: (component) => {
									context.own(component)
									owned.handler(component)
								},
								release: (component) => {
									context.release(component)
									released.handler(component.destroyed)
									if (throwing) throw cleanup
								},
							},
							registry.context(createBootstrapCollapsePlugin()),
							{
								on: {
									get render(): never {
										throw failure
									},
								},
							},
						),
				)
				expect(result.success).toBe(false)
				if (result.success) throw new Error('Expected construction refusal')
				expect.soft(result.error).toBe(failure)
				expect.soft(requireValue(owned.calls[0]?.[0]).destroyed).toBe(true)
				expect.soft(released.calls).toEqual([[true]])
				expect.soft(registry.component(plugin, host)).toBeUndefined()
				expect(host.outerHTML).toBe(markup)
				expect(model.destroyed).toBe(false)
			} finally {
				for (const [component] of owned.calls) {
					attempt(() => component.destroy())
					context.release(component)
				}
				model.destroy()
				host.remove()
			}
		},
	)

	it('shows empty parts in the table and its scope only while the view holds no row, keeps a page past the end hidden, and restores authored hidden state on destroy', async () => {
		const root = render(`
			<div data-table-scope>
				<table data-table-key="name">
					<thead><tr><th data-table-column="name" data-table-cell="text">Name</th></tr></thead>
					<tbody>
						<tr data-table-key="Harbour"><td data-table-column="name">Harbour</td></tr>
						<tr data-table-key="Coastal"><td data-table-column="name">Coastal</td></tr>
						<tr data-table-key="Northbound"><td data-table-column="name">Northbound</td></tr>
					</tbody>
					<tfoot><tr><td data-vn-empty hidden>No rows in table</td></tr></tfoot>
				</table>
				<p id="scope-hidden" data-vn-empty hidden>No matching rows</p>
				<p id="scope-shown" data-vn-empty>Second empty note</p>
			</div>
			<p id="apart-hidden" data-vn-empty hidden>Outside hidden</p>
			<p id="apart-shown" data-vn-empty>Outside shown</p>
		`)
		const scope = requireValue(root.querySelector<HTMLElement>('[data-table-scope]'))
		const host = requireValue(scope.querySelector('table'))
		const inTable = requireValue(host.querySelector<HTMLElement>('tfoot [data-vn-empty]'))
		const scopeHidden = requireValue(root.querySelector<HTMLElement>('#scope-hidden'))
		const scopeShown = requireValue(root.querySelector<HTMLElement>('#scope-shown'))
		const apartHidden = requireValue(root.querySelector<HTMLElement>('#apart-hidden'))
		const apartShown = requireValue(root.querySelector<HTMLElement>('#apart-shown'))
		const model = createGrid(
			{
				key: 'name',
				columns: [{ key: 'name', cell: 'text' }],
			},
			{
				limit: 2,
				rows: [{ name: 'Harbour' }, { name: 'Coastal' }, { name: 'Northbound' }],
			},
		)
		const adapter = createVeneerTable(host, model, { binding: { scope } })
		try {
			expect([
				inTable.hidden,
				scopeHidden.hidden,
				scopeShown.hidden,
				apartHidden.hidden,
				apartShown.hidden,
			]).toStrictEqual([true, true, true, true, false])
			model.pagination.move(5)
			await waitForDelay(0)
			expect([model.count, inTable.hidden, scopeHidden.hidden, scopeShown.hidden]).toStrictEqual([
				3,
				true,
				true,
				true,
			])
			model.filter.set({ column: 'name', operator: 'contains', text: 'zzz' })
			await waitForCondition('empty parts show on empty view', () => !scopeHidden.hidden)
			expect([
				model.count,
				inTable.hidden,
				scopeHidden.hidden,
				scopeShown.hidden,
				apartHidden.hidden,
				apartShown.hidden,
			]).toStrictEqual([0, false, false, false, true, false])
			model.filter.remove()
			await waitForCondition(
				'empty parts hide after filter clears',
				() => scopeHidden.hidden === true,
			)
			expect([inTable.hidden, scopeHidden.hidden, scopeShown.hidden]).toStrictEqual([
				true,
				true,
				true,
			])
			model.rows.remove()
			await waitForCondition('empty parts show after rows clear', () => !scopeHidden.hidden)
			expect([inTable.hidden, scopeHidden.hidden, scopeShown.hidden]).toStrictEqual([
				false,
				false,
				false,
			])
			adapter.destroy()
			expect([
				inTable.hidden,
				scopeHidden.hidden,
				scopeShown.hidden,
				apartHidden.hidden,
				apartShown.hidden,
			]).toStrictEqual([true, true, false, true, false])
		} finally {
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('opens with empty parts shown for an empty document and leaves nested table empty parts alone', async () => {
		const root = render(`
			<div data-table-scope>
				<table id="outer" data-table-key="name">
					<thead><tr><th data-table-column="name" data-table-cell="text">Name</th></tr></thead>
					<tbody></tbody>
				</table>
				<table id="inner">
					<tfoot>
						<tr>
							<td id="nested-hidden" data-vn-empty hidden>Nested hidden</td>
							<td id="nested-shown" data-vn-empty>Nested shown</td>
						</tr>
					</tfoot>
				</table>
				<p id="outer-empty" data-vn-empty hidden>Outer empty</p>
			</div>
		`)
		const scope = requireValue(root.querySelector<HTMLElement>('[data-table-scope]'))
		const host = requireValue(root.querySelector<HTMLTableElement>('#outer'))
		const outerEmpty = requireValue(root.querySelector<HTMLElement>('#outer-empty'))
		const nestedHidden = requireValue(root.querySelector<HTMLElement>('#nested-hidden'))
		const nestedShown = requireValue(root.querySelector<HTMLElement>('#nested-shown'))
		const model = createGrid({
			key: 'name',
			columns: [{ key: 'name', cell: 'text' }],
		})
		const adapter = createVeneerTable(host, model, {
			binding: {
				scope,
				row: (tr, record) => {
					const cell = tr.cells[0] ?? tr.insertCell()
					cell.setAttribute('data-table-column', 'name')
					cell.textContent = String(record.name ?? '')
				},
			},
		})
		try {
			expect([outerEmpty.hidden, nestedHidden.hidden, nestedShown.hidden]).toStrictEqual([
				false,
				true,
				false,
			])
			model.rows.add({ name: 'Harbour' })
			await waitForCondition(
				'outer empty part hides after row arrives',
				() => outerEmpty.hidden === true,
			)
			expect([outerEmpty.hidden, nestedHidden.hidden, nestedShown.hidden]).toStrictEqual([
				true,
				true,
				false,
			])
			adapter.destroy()
			expect([outerEmpty.hidden, nestedHidden.hidden, nestedShown.hidden]).toStrictEqual([
				true,
				true,
				false,
			])
		} finally {
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('leaves the empty part of a listbox inside a table scope alone, and keeps a table empty part inside a combobox frame out of the combobox', async () => {
		const first = render(`
			<div data-table-scope>
				<div id="combo" data-vn-combobox>
					<select aria-label="Port">
						<option value="a">Alpha</option>
					</select>
					<input type="text" autocomplete="off" aria-label="Port">
					<div popover="manual">
						<div role="listbox"></div>
						<p id="combo-empty" data-vn-empty hidden>No port</p>
					</div>
				</div>
				<div id="plain">
					<input type="text" autocomplete="off" aria-label="Berth">
					<div>
						<div role="listbox">
							<div role="option" data-vn-value="b">Berth 1</div>
						</div>
						<p id="plain-empty" data-vn-empty hidden>No berth</p>
					</div>
				</div>
				<table data-table-key="name">
					<thead><tr><th data-table-column="name" data-table-cell="text">Name</th></tr></thead>
					<tbody><tr data-table-key="Harbour"><td data-table-column="name">Harbour</td></tr></tbody>
				</table>
				<p id="table-empty" data-vn-empty hidden>No consignment</p>
			</div>
		`)
		const second = render(`
			<div id="outer-combo" data-vn-combobox>
				<select aria-label="Vessel">
					<option value="a">Alpha</option>
				</select>
				<input type="text" autocomplete="off" aria-label="Vessel">
				<div popover="manual">
					<div role="listbox"></div>
					<p id="outer-combo-empty" data-vn-empty hidden>No vessel</p>
					<div id="inner-scope">
						<table data-table-key="name">
							<thead><tr><th data-table-column="name" data-table-cell="text">Name</th></tr></thead>
							<tbody><tr data-table-key="Harbour"><td data-table-column="name">Harbour</td></tr></tbody>
							<tfoot><tr><td id="inner-table-empty" data-vn-empty hidden>No cargo in table</td></tr></tfoot>
						</table>
					</div>
				</div>
			</div>
		`)
		const firstModel = createGrid(
			{
				key: 'name',
				columns: [{ key: 'name', cell: 'text' }],
			},
			{ rows: [{ name: 'Harbour' }] },
		)
		const secondModel = createGrid(
			{
				key: 'name',
				columns: [{ key: 'name', cell: 'text' }],
			},
			{ rows: [{ name: 'Harbour' }] },
		)
		const combo = createVeneerCombobox(requireValue(first.querySelector<HTMLElement>('#combo')))
		const plain = new VeneerListbox(
			readListboxAnatomy(requireValue(first.querySelector<HTMLElement>('#plain'))),
			{ select: (option) => option.click() },
		)
		const firstTable = createVeneerTable(requireValue(first.querySelector('table')), firstModel, {
			binding: { scope: requireValue(first.querySelector<HTMLElement>('[data-table-scope]')) },
		})
		const outerCombo = createVeneerCombobox(
			requireValue(second.querySelector<HTMLElement>('#outer-combo')),
		)
		const secondTable = createVeneerTable(
			requireValue(second.querySelector('table')),
			secondModel,
			{ binding: { scope: requireValue(second.querySelector<HTMLElement>('#inner-scope')) } },
		)
		try {
			const comboEmpty = requireValue(first.querySelector<HTMLElement>('#combo-empty'))
			const plainEmpty = requireValue(first.querySelector<HTMLElement>('#plain-empty'))
			const tableEmpty = requireValue(first.querySelector<HTMLElement>('#table-empty'))
			firstModel.filter.set({ column: 'name', operator: 'contains', text: 'zzz' })
			await waitForCondition('table empty part shows', () => !tableEmpty.hidden)
			expect([tableEmpty.hidden, comboEmpty.hidden, plainEmpty.hidden]).toStrictEqual([
				false,
				true,
				true,
			])
			firstModel.filter.remove()
			await waitForCondition('table empty part hides', () => tableEmpty.hidden === true)
			await userEvent.click(combo.input)
			await userEvent.fill(combo.input, 'zzz')
			expect([tableEmpty.hidden, comboEmpty.hidden, plainEmpty.hidden]).toStrictEqual([
				true,
				false,
				true,
			])
			const outerComboEmpty = requireValue(second.querySelector<HTMLElement>('#outer-combo-empty'))
			const innerTableEmpty = requireValue(second.querySelector<HTMLElement>('#inner-table-empty'))
			await userEvent.click(outerCombo.input)
			await userEvent.fill(outerCombo.input, 'zzz')
			expect([outerComboEmpty.hidden, innerTableEmpty.hidden]).toStrictEqual([false, true])
			secondModel.filter.set({ column: 'name', operator: 'contains', text: 'zzz' })
			await waitForCondition('inner table empty part shows', () => !innerTableEmpty.hidden)
			await userEvent.fill(outerCombo.input, 'Alpha')
			expect([outerComboEmpty.hidden, innerTableEmpty.hidden]).toStrictEqual([true, false])
		} finally {
			secondTable.destroy()
			outerCombo.destroy()
			firstTable.destroy()
			plain.destroy()
			combo.destroy()
			secondModel.destroy()
			firstModel.destroy()
			second.remove()
			first.remove()
		}
	})

	it('rewinds the nearest block scroller on a changed page, filter, or order while keeping the inline offset', async () => {
		const root = render(`
			<div id="outer" style="height: 240px; overflow-y: auto">
				<div style="height: 120px">Header</div>
				<div id="inner" style="height: 120px; width: 180px; overflow: auto">
					<table id="nested-table" style="width: 480px" data-table-key="id">
						<thead><tr><th data-table-column="id" data-table-cell="text">ID</th><th data-table-column="name" data-table-cell="text">Name</th></tr></thead>
						<tbody></tbody>
					</table>
				</div>
				<div style="height: 240px">Footer</div>
			</div>
			<div id="pane" style="height: 120px; width: 220px; overflow-y: auto">
				<div id="responsive" class="table-responsive">
					<table id="pane-table" style="width: 480px" data-table-key="id">
						<thead><tr><th data-table-column="id" data-table-cell="text">ID</th><th data-table-column="name" data-table-cell="text">Name</th></tr></thead>
						<tbody></tbody>
					</table>
				</div>
			</div>
		`)
		const outer = requireValue(root.querySelector<HTMLElement>('#outer'))
		const inner = requireValue(root.querySelector<HTMLElement>('#inner'))
		const nestedHost = requireValue(root.querySelector<HTMLTableElement>('#nested-table'))
		const pane = requireValue(root.querySelector<HTMLElement>('#pane'))
		const responsive = requireValue(root.querySelector<HTMLElement>('#responsive'))
		const paneHost = requireValue(root.querySelector<HTMLTableElement>('#pane-table'))
		const rows = Array.from({ length: 24 }, (_, index) => {
			const label = String(index + 1).padStart(2, '0')
			return { id: `row-${label}`, name: `Row ${label}` }
		})
		const nestedModel = createGrid(
			{
				key: 'id',
				columns: [
					{ key: 'id', cell: 'text' },
					{ key: 'name', cell: 'text' },
				],
			},
			{ limit: 12, rows },
		)
		const paneModel = createGrid(
			{
				key: 'id',
				columns: [
					{ key: 'id', cell: 'text' },
					{ key: 'name', cell: 'text' },
				],
			},
			{ rows },
		)
		const renders = createRecorder<readonly [Event]>()
		const nestedAdapter = createVeneerTable(nestedHost, nestedModel, {
			on: { render: renders.handler },
			binding: {
				row: (tr, record) => {
					tr.style.height = '32px'
					const first = tr.cells[0] ?? tr.insertCell()
					const second = tr.cells[1] ?? tr.insertCell()
					first.setAttribute('data-table-column', 'id')
					second.setAttribute('data-table-column', 'name')
					first.textContent = String(record.id ?? '')
					second.textContent = String(record.name ?? '')
				},
			},
		})
		const paneRenders = createRecorder<readonly [Event]>()
		const paneAdapter = createVeneerTable(paneHost, paneModel, {
			on: { render: paneRenders.handler },
			binding: {
				row: (tr, record) => {
					tr.style.height = '32px'
					const first = tr.cells[0] ?? tr.insertCell()
					const second = tr.cells[1] ?? tr.insertCell()
					first.setAttribute('data-table-column', 'id')
					second.setAttribute('data-table-column', 'name')
					first.textContent = String(record.id ?? '')
					second.textContent = String(record.name ?? '')
				},
			},
		})
		try {
			outer.scrollTop = 48
			inner.scrollTop = 120
			inner.scrollLeft = 40
			expect(inner.scrollTop).toBeGreaterThan(0)
			expect(inner.scrollLeft).toBeGreaterThan(0)
			const pageCount = renders.count
			nestedModel.pagination.move(2)
			await waitForCondition('page render arrives', () => renders.count > pageCount)
			expect(inner.scrollHeight).toBeGreaterThan(inner.clientHeight)
			expect([inner.scrollTop, inner.scrollLeft, outer.scrollTop]).toStrictEqual([0, 40, 48])

			inner.scrollTop = 100
			inner.scrollLeft = 36
			const filterCount = renders.count
			nestedModel.filter.set({ column: 'name', operator: 'contains', text: 'Row' })
			await waitForCondition('filter render arrives', () => renders.count > filterCount)
			expect(inner.scrollHeight).toBeGreaterThan(inner.clientHeight)
			expect([inner.scrollTop, inner.scrollLeft, outer.scrollTop]).toStrictEqual([0, 36, 48])

			inner.scrollTop = 90
			inner.scrollLeft = 32
			const sortCount = renders.count
			nestedModel.sort.set({ column: 'name', direction: 'descending' })
			await waitForCondition('sort render arrives', () => renders.count > sortCount)
			expect(inner.scrollHeight).toBeGreaterThan(inner.clientHeight)
			expect([inner.scrollTop, inner.scrollLeft, outer.scrollTop]).toStrictEqual([0, 32, 48])

			pane.scrollTop = 110
			responsive.scrollLeft = 28
			expect([pane.scrollTop, responsive.scrollLeft]).toStrictEqual([110, 28])
			const paneSortCount = paneRenders.count
			paneModel.sort.set({ column: 'name', direction: 'descending' })
			await waitForCondition('pane sort render arrives', () => paneRenders.count > paneSortCount)
			expect([pane.scrollTop, responsive.scrollLeft]).toStrictEqual([0, 28])
		} finally {
			paneAdapter.destroy()
			nestedAdapter.destroy()
			paneModel.destroy()
			nestedModel.destroy()
			root.remove()
		}
	})

	it('keeps focus on a retained row while rewinding it out of the block scroller viewport', async () => {
		const root = render(`
			<div id="scroller" style="height: 100px; width: 240px; overflow-y: auto">
				<table data-table-key="id">
					<thead><tr><th data-table-column="id" data-table-cell="text">ID</th><th data-table-column="name" data-table-cell="text">Name</th></tr></thead>
					<tbody></tbody>
				</table>
			</div>
		`)
		const scroller = requireValue(root.querySelector<HTMLElement>('#scroller'))
		const host = requireValue(root.querySelector('table'))
		const rows = Array.from({ length: 15 }, (_, index) => {
			const label = String(index + 1).padStart(2, '0')
			return { id: `row-${label}`, name: `Row ${label}` }
		})
		const model = createGrid(
			{
				key: 'id',
				columns: [
					{ key: 'id', cell: 'text' },
					{ key: 'name', cell: 'text' },
				],
			},
			{ rows },
		)
		const renders = createRecorder<readonly [Event]>()
		const adapter = createVeneerTable(host, model, {
			on: { render: renders.handler },
			binding: {
				row: (tr, record) => {
					tr.tabIndex = -1
					tr.style.height = '36px'
					const first = tr.cells[0] ?? tr.insertCell()
					const second = tr.cells[1] ?? tr.insertCell()
					first.setAttribute('data-table-column', 'id')
					second.setAttribute('data-table-column', 'name')
					first.textContent = String(record.id ?? '')
					second.textContent = String(record.name ?? '')
				},
			},
		})
		try {
			const target = requireValue(
				host.querySelector<HTMLTableRowElement>('tr[data-table-key="row-12"]'),
			)
			scroller.scrollTop = 360
			target.focus()
			const beforeFrame = scroller.getBoundingClientRect()
			const beforeRow = target.getBoundingClientRect()
			expect(document.activeElement).toBe(target)
			expect(beforeRow.top).toBeLessThan(beforeFrame.bottom)
			expect(beforeRow.bottom).toBeGreaterThan(beforeFrame.top)

			const count = renders.count
			model.filter.set({ column: 'id', operator: 'between', minimum: 'row-01', maximum: 'row-14' })
			await waitForCondition('filtered render arrives', () => renders.count > count)
			const afterFrame = scroller.getBoundingClientRect()
			const afterRow = target.getBoundingClientRect()
			expect(scroller.scrollTop).toBe(0)
			expect(document.activeElement).toBe(target)
			expect(afterRow.top).toBeGreaterThanOrEqual(afterFrame.bottom)
		} finally {
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('leaves the document scroller and unscrolled ancestors alone on a changed page, filter, or order', async () => {
		const root = render(`
			<div id="plain">
				<table data-table-key="id">
					<thead><tr><th data-table-column="id" data-table-cell="text">ID</th><th data-table-column="name" data-table-cell="text">Name</th></tr></thead>
					<tbody></tbody>
				</table>
				<div style="height: 2400px">Spacer</div>
			</div>
		`)
		const host = requireValue(root.querySelector('table'))
		const rows = Array.from({ length: 24 }, (_, index) => {
			const label = String(index + 1).padStart(2, '0')
			return { id: `row-${label}`, name: `Row ${label}` }
		})
		const model = createGrid(
			{
				key: 'id',
				columns: [
					{ key: 'id', cell: 'text' },
					{ key: 'name', cell: 'text' },
				],
			},
			{ limit: 12, rows },
		)
		const renders = createRecorder<readonly [Event]>()
		const adapter = createVeneerTable(host, model, {
			on: { render: renders.handler },
			binding: {
				row: (tr, record) => {
					tr.style.height = '32px'
					const first = tr.cells[0] ?? tr.insertCell()
					const second = tr.cells[1] ?? tr.insertCell()
					first.setAttribute('data-table-column', 'id')
					second.setAttribute('data-table-column', 'name')
					first.textContent = String(record.id ?? '')
					second.textContent = String(record.name ?? '')
				},
			},
		})
		try {
			window.scrollTo({ top: 240, behavior: 'instant' })
			const before = document.documentElement.scrollTop
			expect(before).toBeGreaterThan(0)

			const pageCount = renders.count
			model.pagination.move(2)
			await waitForCondition('document page render arrives', () => renders.count > pageCount)
			expect(document.documentElement.scrollTop).toBe(before)

			const filterCount = renders.count
			model.filter.set({ column: 'name', operator: 'contains', text: 'Row' })
			await waitForCondition('document filter render arrives', () => renders.count > filterCount)
			expect(document.documentElement.scrollTop).toBe(before)

			const sortCount = renders.count
			model.sort.set({ column: 'name', direction: 'descending' })
			await waitForCondition('document sort render arrives', () => renders.count > sortCount)
			expect(document.documentElement.scrollTop).toBe(before)
		} finally {
			window.scrollTo({ top: 0, behavior: 'instant' })
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('keeps the block scroller offset on first render, equal view values, a row edit, a selection, and changes after destroy', async () => {
		const root = render(`
			<div id="scroller" style="height: 120px; width: 180px; overflow: auto">
				<div style="height: 260px; width: 480px">Lead</div>
				<table style="width: 480px" data-table-key="id">
					<thead><tr><th data-table-column="id" data-table-cell="text">ID</th><th data-table-column="name" data-table-cell="text">Name</th></tr></thead>
					<tbody></tbody>
				</table>
			</div>
		`)
		const scroller = requireValue(root.querySelector<HTMLElement>('#scroller'))
		const host = requireValue(root.querySelector('table'))
		const rows = Array.from({ length: 24 }, (_, index) => {
			const label = String(index + 1).padStart(2, '0')
			return { id: `row-${label}`, name: `Row ${label}` }
		})
		const model = createGrid(
			{
				key: 'id',
				columns: [
					{ key: 'id', cell: 'text' },
					{ key: 'name', cell: 'text' },
				],
			},
			{ limit: 12, rows },
		)
		model.filter.set({ column: 'name', operator: 'contains', text: 'Row' })
		model.sort.set({ column: 'name', direction: 'ascending' })
		scroller.scrollTop = 100
		scroller.scrollLeft = 24
		expect([scroller.scrollTop, scroller.scrollLeft]).toStrictEqual([100, 24])

		const renders = createRecorder<readonly [Event]>()
		const adapter = createVeneerTable(host, model, {
			on: { render: renders.handler },
			binding: {
				row: (tr, record) => {
					tr.style.height = '32px'
					const first = tr.cells[0] ?? tr.insertCell()
					const second = tr.cells[1] ?? tr.insertCell()
					first.setAttribute('data-table-column', 'id')
					second.setAttribute('data-table-column', 'name')
					first.textContent = String(record.id ?? '')
					second.textContent = String(record.name ?? '')
				},
			},
		})
		try {
			expect([scroller.scrollTop, scroller.scrollLeft]).toStrictEqual([100, 24])

			const sameCount = renders.count
			model.filter.set({ column: 'name', operator: 'contains', text: 'Row' })
			model.sort.set({ column: 'name', direction: 'ascending' })
			model.pagination.move(1)
			adapter.binding.refresh()
			await waitForCondition('same-value render arrives', () => renders.count > sameCount)
			expect([scroller.scrollTop, scroller.scrollLeft]).toStrictEqual([100, 24])

			const editCount = renders.count
			model.rows.update({ id: 'row-01', name: 'Row 01 edited' })
			await waitForCondition('edit render arrives', () => renders.count > editCount)
			expect([scroller.scrollTop, scroller.scrollLeft]).toStrictEqual([100, 24])

			const selectCount = renders.count
			model.selection.toggle('row-01')
			await waitForCondition('select render arrives', () => renders.count > selectCount)
			expect([scroller.scrollTop, scroller.scrollLeft]).toStrictEqual([100, 24])

			adapter.destroy()
			model.pagination.move(2)
			model.filter.remove()
			model.sort.set({ column: 'name', direction: 'descending' })
			await waitForDelay(0)
			expect([scroller.scrollTop, scroller.scrollLeft]).toStrictEqual([100, 24])
		} finally {
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('emits render.vn.table before error.vn.table when a binding render listener causes a control error on the first draw, and emits no render when the first draw fails', () => {
		const root = render(LOADS)
		const host = requireValue(root.querySelector('table'))
		requireValue(host.querySelector('thead th')).insertAdjacentHTML(
			'beforeend',
			'<button type="button" data-table-sort="missing">Missing</button>',
		)
		const control = requireValue(
			host.querySelector<HTMLButtonElement>('[data-table-sort="missing"]'),
		)
		const { schema, rows } = readTable(host)
		const model = createGrid(schema, { rows })
		const events = createRecorder<readonly [string]>()
		const fired: Array<true> = []
		const adapter = createVeneerTable(host, model, {
			binding: {
				on: {
					render: () => {
						for (const button of fired.length === 0 ? [control] : []) {
							fired.push(true)
							button.click()
						}
					},
				},
			},
			on: {
				render: (event) => events.handler(event.type),
				error: (event) => events.handler(event.type),
			},
		})
		const brokenRoot = render(LOADS)
		const brokenHost = requireValue(brokenRoot.querySelector('table'))
		brokenHost.tBodies[0]?.replaceChildren()
		const brokenModel = createGrid(schema, { rows })
		const brokenEvents = createRecorder<readonly [string]>()
		const brokenAdapter = createVeneerTable(brokenHost, brokenModel, {
			binding: {
				row: () => {
					throw LOAD_FAILURE
				},
			},
			on: {
				render: (event) => brokenEvents.handler(event.type),
				error: (event) => brokenEvents.handler(event.type),
			},
		})
		try {
			expect(events.calls.map(([type]) => type)).toStrictEqual([
				'render.vn.table',
				'error.vn.table',
			])
			expect(brokenEvents.calls.map(([type]) => type)).toStrictEqual(['error.vn.table'])
		} finally {
			brokenAdapter.destroy()
			brokenModel.destroy()
			brokenRoot.remove()
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})
})

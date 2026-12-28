import { createRecorder, requireValue, waitForCondition } from '@orkestrel/test'
import {
	clickAccessible,
	parseCSSColor,
	pressKeys,
	readClasses,
	readRing,
	readStyle,
	render,
} from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { Tables, collectNames } from '@app/browser'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { PACK_STORAGE } from '../../../../app/browser/constants.js'
import data from '../../../../app/browser/sections/data-tables.html?raw'
import plain from '../../../../app/browser/sections/tables.html?raw'
import {
	COMPONENT_WAIT,
	applyPack,
	applyTheme,
	buildShowcase,
	enterShowcaseRegion,
	readLineBoxes,
	readOffsetBoxes,
	readShownRows,
	resetShowcase,
	resolveSpecimen,
	waitForPaint,
} from '../../../setupBrowser.js'

const VIEWPORT = Object.freeze({ width: innerWidth, height: innerHeight })
const LOOKS = [
	['default', 'light', false],
	['default', 'dark', false],
	['One Half', 'light', true],
	['One Half', 'dark', true],
] as const
const PLAIN_TITLES = [
	'Totals in the foot',
	'Groups with subtotals',
	'Plan comparison',
	'Avatars, bars, and charts in cells',
	'Header and first column that stay',
]
const DATA_TITLES = [
	'Groups that fold',
	'Rows inside rows',
	'Table toolbar',
	'Loading and failure',
	'Rows that save themselves',
]
const SCREENS = LOOKS.flatMap(
	(look) =>
		[
			['Tables', ...look, PLAIN_TITLES],
			['Data tables', ...look, DATA_TITLES],
		] as const,
)

describe('Tables', () => {
	// The way into a section reads its title at the width of a desk, so each entry returns to the phone.
	describe.each(SCREENS)(
		'the page %s at 390 px in %s, %s',
		(section, _pack, theme, half, titles) => {
			beforeAll(async () => {
				await page.viewport(1280, 844)
				await buildShowcase()
				await applyPack(half)
				await applyTheme(theme)
				await enterShowcaseRegion(section)
				await page.viewport(390, 844)
				await waitForPaint()
			}, 120_000)

			afterAll(async () => {
				localStorage.removeItem(PACK_STORAGE)
				await resetShowcase(VIEWPORT)
			})

			it.each(titles)(
				'keeps the figure %s inside the page, with room between its label, its controls, and its lines',
				(title) => {
					const figure = resolveSpecimen(title)
					expect(document.documentElement.scrollWidth).toBe(390)
					expect(figure.getBoundingClientRect().right).toBeLessThanOrEqual(390)
					const body = requireValue(figure.querySelector('.card-body'))
					expect(body.scrollWidth).toBeLessThanOrEqual(body.clientWidth)
					const boxes = [...body.children]
						.filter((block) => block.getClientRects().length > 0)
						.map((block) => block.getBoundingClientRect())
					expect(boxes.length).toBeGreaterThan(1)
					for (const [index, box] of boxes.slice(1).entries())
						expect(box.top - requireValue(boxes[index]).bottom).toBeGreaterThanOrEqual(7.5)
				},
			)
		},
	)

	describe.each(LOOKS)('specimens of Tables at 390 px in %s, %s', (_pack, theme, half) => {
		beforeAll(async () => {
			await page.viewport(1280, 844)
			await buildShowcase()
			await applyPack(half)
			await applyTheme(theme)
			await enterShowcaseRegion('Tables')
			await page.viewport(390, 844)
			await waitForPaint()
		}, 120_000)

		afterAll(async () => {
			localStorage.removeItem(PACK_STORAGE)
			await resetShowcase(VIEWPORT)
		})

		it('adds up every invoice in the foot, and sums the checked invoices in one line while no cell moves', async () => {
			const figure = resolveSpecimen('Totals in the foot')
			const line = requireValue(figure.querySelector('[role="status"]'))
			const table = requireValue(figure.querySelector('table'))
			const amounts = [...requireValue(table.tBodies[0]).rows].map((row) =>
				[2, 3].map((index) =>
					Number(requireValue(row.cells[index]).textContent.replaceAll(',', '')),
				),
			)
			expect(
				[...requireValue(table.tFoot?.rows[0]).cells].map((cell) => cell.textContent.trim()),
			).toStrictEqual([
				'',
				'Total',
				String(amounts.reduce((sum, [parcels = 0]) => sum + parcels, 0)),
				amounts
					.reduce((sum, [, amount = 0]) => sum + amount, 0)
					.toLocaleString('en-US', { minimumFractionDigits: 2 }),
			])
			// An element without a box reads its place from the scroll, so the case holds the drawn ones.
			const drawn = [...figure.querySelectorAll('*')].filter((element) => element.checkVisibility())
			const rest = readOffsetBoxes(drawn, figure)
			const box = requireValue(table.querySelector('input'))
			box.focus()
			await pressKeys(' ')
			expect(line.textContent).toBe('1 checked: 14 parcels, 2,072.00 euros.')
			expect(document.activeElement).toBe(box)
			await clickAccessible('checkbox', 'Check INV-3081')
			expect(line.textContent).toBe('2 checked: 17 parcels, 2,558.50 euros.')
			expect([...table.rows].map((row) => row.classList.contains('table-active'))).toStrictEqual([
				false,
				true,
				true,
				false,
				false,
			])
			expect(readOffsetBoxes(drawn, figure)).toStrictEqual(rest)
			await clickAccessible('checkbox', 'Check INV-3079')
			await clickAccessible('checkbox', 'Check INV-3081')
			expect(line.textContent).toBe('No invoice is checked.')
		}, 60_000)

		it('sums each lane under its heading row, and every lane in the foot', () => {
			const table = requireValue(resolveSpecimen('Groups with subtotals').querySelector('table'))
			const sums = [...table.tBodies].map((body) => {
				expect(body.querySelector('th[scope="rowgroup"]')?.closest('tr')).toBe(body.rows[0])
				const lines = [...body.rows]
					.slice(1)
					.map((row) =>
						[...row.cells].slice(-2).map((cell) => Number(cell.textContent.replaceAll(',', ''))),
					)
				const sum = [0, 1].map((index) =>
					lines.slice(0, -1).reduce((total, line) => total + requireValue(line[index]), 0),
				)
				expect(lines.at(-1)).toStrictEqual(sum)
				return sum
			})
			expect(
				[...requireValue(table.tFoot?.rows[0]).cells]
					.slice(-2)
					.map((cell) => Number(cell.textContent.replaceAll(',', ''))),
			).toStrictEqual(
				[0, 1].map((index) => sums.reduce((total, line) => total + requireValue(line[index]), 0)),
			)
		})

		it('stands the pallets and the euros of each row of the grouped table 16 px apart or more', () => {
			const table = requireValue(resolveSpecimen('Groups with subtotals').querySelector('table'))
			const gaps = [...table.rows]
				.filter((row) => row.cells.length > 1)
				.map((row) => {
					const [pallets, euros] = [...row.cells].slice(-2).map((cell) => readLineBoxes(cell)[0])
					return requireValue(euros).left - requireValue(pallets).right
				})
			expect(gaps).toHaveLength(8)
			expect(gaps.filter((gap) => gap < 16)).toStrictEqual([])
		})

		it('marks one plan with a tint in every row and a badge, and gives each glyph a word', () => {
			const table = requireValue(resolveSpecimen('Plan comparison').querySelector('table'))
			for (const row of table.rows) {
				expect([...row.cells].map((cell) => cell.classList.contains('table-active'))).toStrictEqual(
					[false, false, true, false],
				)
				const [, solo, team] = row.cells
				expect(readStyle(requireValue(team), 'box-shadow')).not.toBe(
					readStyle(requireValue(solo), 'box-shadow'),
				)
			}
			expect(table.tHead?.querySelector('.badge')?.textContent).toBe('Chosen')
			const glyphs = [...table.querySelectorAll('.status-dot')]
			expect(glyphs).toHaveLength(9)
			for (const glyph of glyphs)
				expect(glyph.nextElementSibling?.textContent).toBe(
					glyph.classList.contains('status-dot-success') ? 'Included' : 'Not included',
				)
		})

		it('draws the load bar and the chart bars at the share their words give', () => {
			const table = requireValue(
				resolveSpecimen('Avatars, bars, and charts in cells').querySelector('table'),
			)
			const bars = [...table.querySelectorAll('[role="progressbar"]')]
			expect(bars).toHaveLength(3)
			for (const bar of bars) {
				const track = bar.getBoundingClientRect()
				const fill = requireValue(bar.firstElementChild).getBoundingClientRect()
				expect(track.width).toBeGreaterThan(40)
				expect(Math.round((fill.width / track.width) * 100)).toBe(
					Number(bar.getAttribute('aria-valuenow')),
				)
				expect(bar.nextElementSibling?.textContent).toBe(`${bar.getAttribute('aria-valuenow')}%`)
			}
			const charts = [...table.querySelectorAll('[role="img"]')]
			expect(charts).toHaveLength(3)
			for (const chart of charts) {
				const heights = [...chart.children].map((column) => {
					const track = column.getBoundingClientRect()
					const fill = requireValue(column.firstElementChild).getBoundingClientRect()
					expect(fill.bottom).toBeCloseTo(track.bottom, 0)
					return Math.round((fill.height / track.height) * 8)
				})
				// The label names each count, and the tallest day of eight loads fills its track.
				expect(chart.getAttribute('aria-label')).toBe(
					`Loads a day over 5 days: ${heights.slice(0, -1).join(', ')}, and ${heights.at(-1)}`,
				)
			}
			for (const row of requireValue(table.tBodies[0]).rows)
				expect(
					requireValue(row.cells[1]).querySelectorAll('.avatar + div > .d-block'),
				).toHaveLength(2)
		})

		it('scrolls the ports both ways by key while the header row and the port names stay, with a ring on the region', async () => {
			const figure = resolveSpecimen('Header and first column that stay')
			const region = requireValue(figure.querySelector<HTMLElement>('[role="region"]'))
			const hint = requireValue(region.previousElementSibling)
			expect(
				hint.matches('p.d-flex.d-lg-none.align-items-center.gap-2.small.text-body-secondary.mb-2'),
			).toBe(true)
			expect(hint.querySelector('svg')).not.toBeNull()
			expect(hint.textContent.trim()).toBe('Scroll sideways')
			const table = requireValue(region.querySelector('table'))
			expect(region.scrollWidth).toBeGreaterThan(region.clientWidth)
			expect(region.scrollHeight).toBeGreaterThan(region.clientHeight)
			region.scrollIntoView({ block: 'center', behavior: 'instant' })
			region.focus()
			const size = readOffsetBoxes([region, figure], figure)
			await pressKeys('{ArrowDown}{ArrowRight}')
			await waitForCondition(
				'the keys scroll the region both ways',
				() => region.scrollTop > 0 && region.scrollLeft > 0,
				COMPONENT_WAIT,
			)
			expect(readRing(region)).not.toBeUndefined()
			region.scrollTo({ left: 100, top: 90, behavior: 'instant' })
			const edge = region.getBoundingClientRect()
			const corner = requireValue(table.rows[0]?.cells[0]).getBoundingClientRect()
			const port = requireValue(table.rows[5]?.cells[0])
			const box = port.getBoundingClientRect()
			expect([corner.left - edge.left, corner.top - edge.top]).toStrictEqual([1, 1])
			expect(box.left - edge.left).toBe(1)
			expect(parseCSSColor(readStyle(port, 'background-color'))?.[3]).toBe(1)
			// The point over the port name reads the name, never a cell that passes under it.
			expect(document.elementFromPoint(box.left + 4, box.top + box.height / 2)).toBe(port)
			expect(readOffsetBoxes([region, figure], figure)).toStrictEqual(size)
		}, 60_000)
	})

	describe.each(LOOKS)('specimens of Data tables at 390 px in %s, %s', (_pack, theme, half) => {
		beforeAll(async () => {
			await page.viewport(1280, 844)
			await buildShowcase()
			await applyPack(half)
			await applyTheme(theme)
			await enterShowcaseRegion('Data tables')
			await page.viewport(390, 844)
			await waitForPaint()
		}, 120_000)

		afterAll(async () => {
			localStorage.removeItem(PACK_STORAGE)
			await resetShowcase(VIEWPORT)
		})

		it('stands the pallets and the euros of each row of the folding table 16 px apart or more, and keeps each load code on one line', () => {
			const table = requireValue(resolveSpecimen('Groups that fold').querySelector('table'))
			expect(
				[...table.querySelectorAll('tbody th[scope="row"]')].map(
					(cell) => readLineBoxes(cell).length,
				),
			).toStrictEqual([1, 1, 1, 1])
			const gaps = [...table.rows].map((row) => {
				const [pallets, euros] = [...row.cells].slice(-2).map((cell) => readLineBoxes(cell)[0])
				return requireValue(euros).left - requireValue(pallets).right
			})
			expect(gaps).toHaveLength(8)
			expect(gaps.filter((gap) => gap < 16)).toStrictEqual([])
		})

		it('folds a lane to its heading and its sums, and opens it again, while the button and the columns hold', async () => {
			const figure = resolveSpecimen('Groups that fold')
			const table = requireValue(figure.querySelector('table'))
			const held = [...figure.querySelectorAll('thead th, tbody:first-of-type button')]
			const rest = readOffsetBoxes(held, figure)
			const lanes = ['Baltic', 'LF-2101', 'LF-2102', 'Iberia', 'LF-2107', 'LF-2108']
			expect(readShownRows(table)).toStrictEqual(lanes)
			const button = requireValue(figure.querySelector('button'))
			for (const key of requireValue(button.getAttribute('aria-controls')).split(' '))
				expect(document.getElementById(key)?.closest('tbody')).toBe(button.closest('tbody'))
			button.focus()
			await pressKeys('{Enter}')
			expect(button.getAttribute('aria-expanded')).toBe('false')
			expect(document.activeElement).toBe(button)
			expect(readShownRows(table)).toStrictEqual(['Baltic', 'Iberia', 'LF-2107', 'LF-2108'])
			expect(button.closest('tr')?.lastElementChild?.textContent).toBe('1,980.00')
			expect(readOffsetBoxes(held, figure)).toStrictEqual(rest)
			await pressKeys(' ')
			expect(button.getAttribute('aria-expanded')).toBe('true')
			expect(readShownRows(table)).toStrictEqual(lanes)
			expect(readOffsetBoxes(held, figure)).toStrictEqual(rest)
		}, 60_000)

		it('opens a lane to its loads and a load to its parcels, and keeps the fold of a load while its lane is closed', async () => {
			const figure = resolveSpecimen('Rows inside rows')
			const table = requireValue(figure.querySelector('table'))
			const held = [...figure.querySelectorAll('thead th, tbody tr:first-child *')]
			const rest = readOffsetBoxes(held, figure)
			const [baltic, load] = figure.querySelectorAll('button')
			if (!baltic || !load) throw new Error('Missing button')
			const closed = ['Baltic', 'LF-3301', 'LF-3302', 'Iberia']
			const opened = ['Baltic', 'LF-3301', 'P-118', 'P-119', 'LF-3302', 'Iberia']
			expect(readShownRows(table)).toStrictEqual(closed)
			await userEvent.click(load)
			expect(readShownRows(table)).toStrictEqual(opened)
			// Each level starts its words further in than the level over it.
			const starts = [...figure.querySelectorAll('tbody th')]
				.slice(0, 3)
				.map((cell) => Number.parseFloat(readStyle(cell, 'padding-left')))
			expect(starts).toStrictEqual([...new Set(starts)].sort((first, second) => first - second))
			await userEvent.click(baltic)
			expect(readShownRows(table)).toStrictEqual(['Baltic', 'Iberia'])
			expect(load.getAttribute('aria-expanded')).toBe('true')
			expect(document.activeElement).toBe(baltic)
			await userEvent.click(baltic)
			expect(readShownRows(table)).toStrictEqual(opened)
			await userEvent.click(load)
			expect(readShownRows(table)).toStrictEqual(closed)
			expect(readOffsetBoxes(held, figure)).toStrictEqual(rest)
			expect(figure.querySelector('[role="treegrid"]')).toBeNull()
		}, 60_000)

		it('hides a column, tightens the rows, saves both under a name, and says each action while the toolbar holds', async () => {
			const figure = resolveSpecimen('Table toolbar')
			const line = requireValue(figure.querySelector('[role="status"]'))
			const table = requireValue(figure.querySelector('table'))
			const select = requireValue(figure.querySelector('select'))
			const compact = requireValue(figure.querySelector<HTMLElement>('[data-tables-compact]'))
			const name = requireValue(figure.querySelector<HTMLInputElement>('#data-tables-view-name'))
			const lane = requireValue(figure.querySelector<HTMLInputElement>('#data-tables-view-lane'))
			const held = [
				...figure.querySelectorAll('.card-body button:not(table *), select, form input'),
				requireValue(figure.querySelector('[data-vn-tone]')),
			]
			expect(held).toHaveLength(7)
			const rest = readOffsetBoxes(held, figure)
			const row = requireValue(table.tBodies[0]?.rows[0])
			const height = row.offsetHeight
			await clickAccessible('button', 'Columns')
			await waitForCondition(
				'the column menu opens',
				() => lane.getClientRects().length > 0,
				COMPONENT_WAIT,
			)
			lane.focus()
			await pressKeys(' ')
			expect(line.textContent).toBe('Lane is hidden.')
			expect(document.activeElement).toBe(lane)
			expect(select.selectedOptions[0]?.text).toBe('Unsaved')
			await pressKeys('{Escape}')
			await clickAccessible('button', 'Compact')
			expect(line.textContent).toBe('Compact rows are on.')
			expect(compact.getAttribute('aria-pressed')).toBe('true')
			expect(row.offsetHeight).toBeLessThan(height)
			expect(
				[...table.rows].map((shown) =>
					[...shown.cells].map((cell) => cell.getClientRects().length > 0),
				),
			).toStrictEqual([...table.rows].map(() => [true, true, false, true]))

			const feedback = requireValue(figure.querySelector<HTMLElement>('[data-vn-feedback="name"]'))
			await clickAccessible('button', 'Save')
			expect(line.textContent).toBe('The view is not saved.')
			expect(feedback.innerText.trim()).toBe('Enter a name for the view.')
			expect(document.activeElement).toBe(name)
			expect(name.getAttribute('aria-invalid')).toBe('true')
			await userEvent.type(name, 'standard')
			await pressKeys('{Enter}')
			expect(line.textContent).toBe('The view is not saved.')
			expect(feedback.innerText.trim()).toBe('standard is taken. Enter another name.')
			expect(document.activeElement).toBe(name)
			expect(readOffsetBoxes(held, figure)).toStrictEqual(rest)
			await userEvent.clear(name)
			await userEvent.type(name, 'Prices')
			await pressKeys('{Enter}')
			expect(line.textContent).toBe('The view Prices is saved.')
			expect(feedback.innerText.trim()).toBe('')
			expect([select.selectedOptions[0]?.text, name.value]).toStrictEqual(['Prices', ''])
			expect(name.getAttribute('aria-invalid')).toBeNull()

			await userEvent.selectOptions(select, 'Standard')
			expect(line.textContent).toBe('The view Standard is open.')
			expect([row.offsetHeight, lane.checked]).toStrictEqual([height, true])
			await userEvent.selectOptions(select, 'Prices')
			expect(line.textContent).toBe('The view Prices is open.')
			expect([table.classList.contains('table-sm'), lane.checked]).toStrictEqual([true, false])
			await userEvent.selectOptions(select, 'Standard')
			expect(readOffsetBoxes(held, figure)).toStrictEqual(rest)
		}, 60_000)

		it('copies the shown rows and columns as CSV in the shown order, and says how the copy ended', async () => {
			const figure = resolveSpecimen('Table toolbar')
			const line = requireValue(figure.querySelector('[role="status"]'))
			const button = requireValue(figure.querySelector<HTMLElement>('[data-tables-export]'))
			const lane = requireValue(figure.querySelector<HTMLInputElement>('#data-tables-view-lane'))
			const sort = requireValue(figure.querySelector<HTMLElement>('[data-table-sort="amount"]'))
			const size = readOffsetBoxes([button], figure)
			const written = createRecorder<readonly [string]>()
			const listener = new AbortController()
			Object.defineProperty(navigator, 'clipboard', {
				value: { writeText: written.handler },
				configurable: true,
			})
			try {
				sort.click()
				await waitForPaint()
				expect(line.textContent).toBe('Sorted by Euros, ascending.')
				await clickAccessible('button', 'Export')
				await waitForCondition(
					'the copy is said',
					() => line.textContent === '3 rows copied as CSV.',
					COMPONENT_WAIT,
				)
				expect(document.activeElement).toBe(button)
				lane.click()
				button.click()
				await waitForCondition(
					'the second copy is written',
					() => written.count === 2,
					COMPONENT_WAIT,
				)
				expect(written.calls).toStrictEqual([
					[
						'Load,Carrier,Lane,Euros\nLF-4411,Skagen Cargo,"Aarhus, Oslo",615.50\nLF-4412,Fenwick Transport,"Bilbao, Lisbon",780.00\nLF-4410,Tern Haulage,"Gdansk, Riga",940.00',
					],
					[
						'Load,Carrier,Euros\nLF-4411,Skagen Cargo,615.50\nLF-4412,Fenwick Transport,780.00\nLF-4410,Tern Haulage,940.00',
					],
				])
				lane.click()
				// Without the clipboard and with the selection copy canceled, every copy fails.
				document.addEventListener('copy', (event) => event.preventDefault(), {
					signal: listener.signal,
				})
				Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true })
				await clickAccessible('button', 'Export')
				await waitForCondition(
					'the failed copy is said',
					() => line.textContent === 'The rows are not copied.',
					COMPONENT_WAIT,
				)
				expect(document.activeElement).toBe(button)
				sort.click()
				sort.click()
				await waitForPaint()
				expect(line.textContent).toBe('The first order is back.')
				expect(readOffsetBoxes([button], figure)).toStrictEqual(size)
			} finally {
				Reflect.deleteProperty(navigator, 'clipboard')
				listener.abort()
			}
		}, 60_000)

		it('stands placeholder rows in while the rates load, then a failure with Retry, then the rates, at one height', async () => {
			const figure = resolveSpecimen('Loading and failure')
			const line = requireValue(figure.querySelector('[role="status"]'))
			const table = requireValue(figure.querySelector('table'))
			const [loaded, waiting] = table.tBodies
			if (!loaded || !waiting) throw new Error('Missing row group')
			const reload = requireValue(figure.querySelector<HTMLElement>('[data-tables-reload]'))
			const retry = requireValue(figure.querySelector<HTMLElement>('[data-tables-retry]'))
			const held = [
				...figure.querySelectorAll('[data-tables-reload], .level, [data-vn-tone], th'),
			].filter((node) => !loaded.contains(node))
			const rest = readOffsetBoxes(held, figure)
			await clickAccessible('button', 'Reload')
			expect(line.textContent).toBe('Loading the rates.')
			expect([loaded, waiting].map((body) => body.checkVisibility())).toStrictEqual([false, true])
			expect(table.getAttribute('aria-busy')).toBe('true')
			expect(readOffsetBoxes(held, figure)).toStrictEqual(rest)
			await waitForCondition(
				'the source fails',
				() => line.textContent === 'The rates did not load.',
				COMPONENT_WAIT,
			)
			expect(
				[retry, table].map((node) => node.checkVisibility({ visibilityProperty: true })),
			).toStrictEqual([true, false])
			expect(readOffsetBoxes(held, figure)).toStrictEqual(rest)
			retry.focus()
			await pressKeys('{Enter}')
			expect(document.activeElement).toBe(reload)
			expect(waiting.checkVisibility({ visibilityProperty: true })).toBe(true)
			await waitForCondition(
				'the source answers',
				() => line.textContent === 'The rates are loaded.',
				COMPONENT_WAIT,
			)
			expect(
				[loaded, waiting, retry].map((node) => node.checkVisibility({ visibilityProperty: true })),
			).toStrictEqual([true, false, false])
			expect(table.getAttribute('aria-busy')).toBe('false')
			expect(document.activeElement).toBe(reload)
			expect(readOffsetBoxes(held, figure)).toStrictEqual(rest)
		}, 60_000)

		it('counts the errors of a row, prices a changed row behind a spinner, and saves again on Retry, while no cell moves', async () => {
			const figure = resolveSpecimen('Rows that save themselves')
			const region = requireValue(figure.querySelector<HTMLElement>('.table-responsive'))
			const hint = requireValue(region.previousElementSibling)
			expect(
				hint.matches('p.d-flex.d-lg-none.align-items-center.gap-2.small.text-body-secondary.mb-2'),
			).toBe(true)
			expect(hint.querySelector('svg.bi-arrow-left-right')).not.toBeNull()
			expect(hint.textContent.trim()).toBe('Scroll sideways')
			const line = requireValue(figure.querySelector('[role="status"]'))
			const table = requireValue(figure.querySelector('table'))
			const [, second, third] = requireValue(table.tBodies[0]).rows
			if (!second || !third) throw new Error('Missing row')
			const [pallets, kilos] = second.querySelectorAll('input')
			if (!pallets || !kilos) throw new Error('Missing input')
			// The region scrolls to the field that takes the focus, so the cells read from their table.
			const cells = [...table.querySelectorAll('th, td, input')]
			const parts = [...figure.querySelectorAll('.table-responsive, [data-vn-tone]')]
			const rest = [readOffsetBoxes(cells, table), readOffsetBoxes(parts, figure)]
			expect(line.textContent).toBe('This table saves itself.')
			expect(
				[...table.querySelectorAll('.tab-pane.active')].map((pane) => pane.textContent.trim()),
			).toStrictEqual(['Saved', '1 error', 'Retry'])
			await userEvent.clear(kilos)
			await userEvent.type(kilos, '0')
			await pressKeys('{Tab}')
			expect(line.textContent).toBe('LF-702 has 2 errors and is not saved.')
			expect(second.querySelector('.tab-pane.active')?.textContent.trim()).toBe('2 errors')
			expect([readOffsetBoxes(cells, table), readOffsetBoxes(parts, figure)]).toStrictEqual(rest)
			await userEvent.fill(kilos, '3600')
			await userEvent.fill(pallets, '8')
			await pressKeys('{Tab}')
			expect(document.activeElement).toBe(kilos)
			expect(line.textContent).toBe('Saving LF-702.')
			expect(second.querySelector('.tab-pane.active .spinner-border')).not.toBeNull()
			expect([readOffsetBoxes(cells, table), readOffsetBoxes(parts, figure)]).toStrictEqual(rest)
			await waitForCondition(
				'the changed row is saved',
				() => line.textContent === 'LF-702 is saved.',
				COMPONENT_WAIT,
			)
			expect(second.lastElementChild?.textContent).toBe('540.00')
			expect(second.querySelector('.tab-pane.active')?.textContent.trim()).toBe('Saved')
			expect(document.activeElement).toBe(kilos)

			await clickAccessible('button', 'Retry LF-703')
			expect(document.activeElement).toBe(third.querySelector('input'))
			await waitForCondition(
				'the retried row is saved',
				() => line.textContent === 'LF-703 is saved.',
				COMPONENT_WAIT,
			)
			expect(third.lastElementChild?.textContent).toBe('475.00')
			expect([readOffsetBoxes(cells, table), readOffsetBoxes(parts, figure)]).toStrictEqual(rest)
		}, 60_000)

		it('shows a dash in the box of the header while part of the page is selected, and selects the page from it', async () => {
			const figure = resolveSpecimen('Selection, filter, and pages')
			const all = requireValue(figure.querySelector<HTMLInputElement>('[data-table-page]'))
			const held = [...figure.querySelectorAll('th, td, input, button, select')].filter((part) =>
				part.checkVisibility(),
			)
			const rest = readOffsetBoxes(held, figure)
			expect([all.checked, all.indeterminate]).toStrictEqual([false, false])
			await clickAccessible('checkbox', 'Select Harbour')
			expect([all.checked, all.indeterminate]).toStrictEqual([false, true])
			await clickAccessible('checkbox', 'Select this page')
			expect([all.checked, all.indeterminate]).toStrictEqual([true, false])
			expect(document.activeElement).toBe(all)
			expect(
				[...figure.querySelectorAll<HTMLInputElement>('[data-table-select]')]
					.filter((box) => box.getClientRects().length > 0)
					.map((box) => box.checked),
			).toStrictEqual([true, true, true])
			await clickAccessible('checkbox', 'Select this page')
			expect([all.checked, all.indeterminate]).toStrictEqual([false, false])
			expect(readOffsetBoxes(held, figure)).toStrictEqual(rest)
		}, 60_000)

		it('shows the domain empty message when consignment search matches no row and hides it when cleared', async () => {
			const figure = resolveSpecimen('Selection, filter, and pages')
			const empty = requireValue(figure.querySelector<HTMLElement>('[data-vn-empty]'))
			const find = requireValue(figure.querySelector<HTMLInputElement>('#data-tables-find'))
			expect([empty.hidden, empty.textContent.trim()]).toStrictEqual([
				true,
				'No consignment matches that search.',
			])
			await userEvent.fill(find, 'NoSuchConsignment')
			await waitForCondition('consignment empty message shows', () => !empty.hidden)
			expect(empty.checkVisibility()).toBe(true)
			await userEvent.clear(find)
			await waitForCondition('consignment empty message hides', () => empty.hidden === true)
			expect(empty.checkVisibility()).toBe(false)
		}, 60_000)
	})

	it.each([
		['tables', plain],
		['data-tables', data],
	])('styles the %s markup from the registry alone, with no style attribute', (_name, markup) => {
		const fixture = render(markup)
		try {
			expect(fixture.querySelectorAll('[style], style')).toHaveLength(0)
			const names = new Set(collectNames(CLASS_NAMES))
			expect(
				[...readClasses(fixture)].filter((name) => !names.has(name) && !/^bi(?:-|$)/u.test(name)),
			).toStrictEqual([])
		} finally {
			fixture.remove()
		}
	})

	it('starts nothing until a press, drops a running request on destroy, and answers no control after it', async () => {
		const host = render(data)
		const root = requireValue(host.querySelector<HTMLElement>('[data-tables]'))
		const load = requireValue(root.querySelector('#data-tables-load'))
		const table = requireValue(load.querySelector('table'))
		const line = requireValue(load.querySelector('[role="status"]'))
		const row = requireValue(root.querySelector('[data-tables-name="LF-703"]'))
		const viewed = requireValue(root.querySelector('#data-tables-view table'))
		const fold = requireValue(root.querySelector<HTMLElement>('[data-tables-fold]'))
		const words = line.textContent
		const tables = new Tables(root)
		try {
			expect([tables.element, tables.destroyed]).toStrictEqual([root, false])
			await waitForPaint()
			expect(line.textContent).toBe(words)
			requireValue(load.querySelector<HTMLElement>('[data-tables-reload]')).click()
			requireValue(row.querySelector('button')).click()
			expect([table, row].map((node) => node.getAttribute('aria-busy'))).toStrictEqual([
				'true',
				'true',
			])
			expect(viewed.hasAttribute('data-vn-table')).toBe(true)
			tables.destroy()
			tables.destroy()
			expect(tables.destroyed).toBe(true)
			expect([table, row].map((node) => node.getAttribute('aria-busy'))).toStrictEqual([
				'false',
				'false',
			])
			expect(row.querySelector('.tab-pane.active')?.textContent.trim()).toBe('Retry')
			expect(viewed.hasAttribute('data-vn-table')).toBe(false)
			fold.click()
			expect(fold.getAttribute('aria-expanded')).toBe('true')
		} finally {
			tables.destroy()
			host.remove()
		}
	})

	it('keeps the totals table and compact density button geometry at 390 px and 1200 px', async () => {
		const rects: Record<string, readonly number[]> = {}
		await page.viewport(1280, 844)
		await buildShowcase()
		await applyPack(false)
		await applyTheme('light')
		try {
			await enterShowcaseRegion('Tables')
			const totals = resolveSpecimen('Totals in the foot')
			const sumTable = requireValue(totals.querySelector('table'))
			const firstBox = requireValue(
				sumTable.querySelector<HTMLInputElement>('input[type="checkbox"]'),
			)
			for (const width of [390, 1200]) {
				await page.viewport(width, 844)
				await waitForPaint()
				const tableBox = sumTable.getBoundingClientRect()
				const rowBox = requireValue(sumTable.tBodies[0]?.rows[0]).getBoundingClientRect()
				rects[`sum-${width}`] = [
					Math.round(tableBox.width * 10) / 10,
					Math.round(tableBox.height * 10) / 10,
					Math.round(rowBox.height * 10) / 10,
				]
			}
			await userEvent.click(firstBox)
			await waitForCondition(
				'checked invoice row takes table-active',
				() => requireValue(sumTable.tBodies[0]?.rows[0]).classList.contains('table-active'),
				COMPONENT_WAIT,
			)
			await page.viewport(1280, 844)
			await enterShowcaseRegion('Data tables')
			const toolbar = resolveSpecimen('Table toolbar')
			const compact = requireValue(toolbar.querySelector<HTMLElement>('[data-tables-compact]'))
			const viewTable = requireValue(toolbar.querySelector('table'))
			for (const width of [390, 1200]) {
				await page.viewport(width, 844)
				await waitForPaint()
				const compactBox = compact.getBoundingClientRect()
				const rowBox = requireValue(viewTable.tBodies[0]?.rows[0]).getBoundingClientRect()
				rects[`compact-off-${width}`] = [
					Math.round(compactBox.width * 10) / 10,
					Math.round(compactBox.height * 10) / 10,
					Math.round(rowBox.height * 10) / 10,
				]
			}
			await userEvent.click(compact)
			expect([
				compact.getAttribute('aria-pressed'),
				compact.classList.contains('active'),
				viewTable.classList.contains('table-sm'),
			]).toStrictEqual(['true', true, true])
			for (const width of [390, 1200]) {
				await page.viewport(width, 844)
				await waitForPaint()
				const compactBox = compact.getBoundingClientRect()
				const rowBox = requireValue(viewTable.tBodies[0]?.rows[0]).getBoundingClientRect()
				rects[`compact-on-${width}`] = [
					Math.round(compactBox.width * 10) / 10,
					Math.round(compactBox.height * 10) / 10,
					Math.round(rowBox.height * 10) / 10,
				]
			}
			expect(rects).toStrictEqual({
				'sum-390': [324, 166, 33],
				'sum-1200': [380, 166, 33],
				'compact-off-390': [94.6, 38, 41],
				'compact-off-1200': [94.6, 38, 41],
				'compact-on-390': [94.6, 38, 33],
				'compact-on-1200': [94.6, 38, 33],
			})
		} finally {
			localStorage.removeItem(PACK_STORAGE)
			await resetShowcase(VIEWPORT)
		}
	}, 60_000)

	it('filters consignments through data-table-filter, resets to page 1, waits for composition to end, and restores page 1 when cleared', async () => {
		const host = render(data)
		const root = requireValue(host.querySelector<HTMLElement>('[data-tables]'))
		const tables = new Tables(root)
		try {
			const scope = requireValue(root.querySelector<HTMLElement>('[data-table-scope]'))
			const find = requireValue(scope.querySelector<HTMLInputElement>('#data-tables-find'))
			const range = requireValue(scope.querySelector<HTMLOutputElement>('[data-table-range]'))
			const next = requireValue(
				scope.querySelector<HTMLButtonElement>('button[data-table-move="next"]'),
			)
			const table = requireValue(scope.querySelector<HTMLTableElement>('table'))
			expect(find.getAttribute('data-table-filter')).toBe('reference')
			await waitForCondition(
				'page 1 range paints',
				() => range.value === '1–3 of 5 · Page 1',
				COMPONENT_WAIT,
			)
			await userEvent.click(next)
			await waitForCondition(
				'page 2 draws',
				() =>
					range.value === '4–5 of 5 · Page 2' &&
					[...table.querySelectorAll('tbody tr:not([hidden])')]
						.map((row) => row.getAttribute('data-table-key'))
						.join() === 'Skagerrak,Fjord',
				COMPONENT_WAIT,
			)
			find.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }))
			find.value = 'Fjord'
			find.dispatchEvent(new InputEvent('input', { bubbles: true, isComposing: true }))
			await waitForPaint()
			expect(range.value).toBe('4–5 of 5 · Page 2')
			find.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }))
			await waitForCondition(
				'composition end filters to Fjord on page 1',
				() =>
					range.value === '1–1 of 1 · Page 1' &&
					[...table.querySelectorAll('tbody tr:not([hidden])')]
						.map((row) => row.getAttribute('data-table-key'))
						.join() === 'Fjord',
				COMPONENT_WAIT,
			)
			expect([find.value, range.value]).toStrictEqual(['Fjord', '1–1 of 1 · Page 1'])
			await userEvent.clear(find)
			await waitForCondition(
				'clearing restores page 1 rows',
				() =>
					range.value === '1–3 of 5 · Page 1' &&
					[...table.querySelectorAll('tbody tr:not([hidden])')]
						.map((row) => row.getAttribute('data-table-key'))
						.join() === 'Harbour,Coastal,Northbound',
				COMPONENT_WAIT,
			)
			expect([find.value, range.value]).toStrictEqual(['', '1–3 of 5 · Page 1'])
		} finally {
			tables.destroy()
			host.remove()
		}
	})
})

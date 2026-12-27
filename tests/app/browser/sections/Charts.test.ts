import { requireValue, waitForCondition, waitForDelay } from '@orkestrel/test'
import {
	pressKeys,
	readAccessibilityNode,
	readClasses,
	readColorContrast,
	readStyle,
	render,
	sendTouch,
} from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { Charts, collectNames } from '@app/browser'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { PACK_STORAGE } from '../../../../app/browser/constants.js'
import charts from '../../../../app/browser/sections/charts.html?raw'
import {
	readPaintedContrast,
	applyPack,
	applyTheme,
	buildShowcase,
	enterShowcaseRegion,
	readLineBoxes,
	readOffsetBoxes,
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
const SPECIMENS = [
	'Bars from table cells',
	'Bars with a forecast',
	'Thin bars under numbers',
	'Shares of one total',
	'Two lines over a year',
	'Area under one line',
	'Small charts in table cells',
	'Tile with a trend',
	'Year of days',
	'Classes and attributes',
] as const
const FOLDED_CHARTS = [
	'Shares of one total',
	'Two lines over a year',
	'Area under one line',
	'Small charts in table cells',
	'Tile with a trend',
] as const
const NAMED_CHARTS = ['Bars from table cells', 'Bars with a forecast', ...FOLDED_CHARTS] as const
const HELD = '.card-body, .card-body *:not(.chart *, .status-dot), figcaption'
// The classes of a day's step, from a day without loads to the days with the most.
const STEPS = [
	[0, 'bg-body-secondary'],
	[2, 'bg-success bg-opacity-10'],
	[4, 'bg-success bg-opacity-25'],
	[6, 'bg-success bg-opacity-50'],
	[9, 'bg-success text-white'],
] as const
const DAY = 86_400_000

describe('Charts', () => {
	describe.each(LOOKS)('specimens in the %s pack and %s mode at 390 px', (_pack, mode, packed) => {
		// One mount serves every case of a look: each case enters the section and drives its own figure.
		beforeAll(async () => {
			await page.viewport(1280, 844)
			await buildShowcase()
			await applyPack(packed)
			await applyTheme(mode)
			await page.viewport(390, 844)
			await waitForPaint()
		}, 120_000)

		beforeEach(async () => {
			await page.viewport(390, 844)
			await enterShowcaseRegion('Charts')
			await waitForPaint()
		})

		afterAll(async () => {
			localStorage.removeItem(PACK_STORAGE)
			await resetShowcase(VIEWPORT)
		})

		it.each(SPECIMENS)(
			'keeps the specimen %s inside its frame with a gap between its blocks at 390 px and 1280 px, its controls at 44 px, its text over 4.5:1, and its marks over 3:1',
			async (title) => {
				const root = document.documentElement
				const figure = resolveSpecimen(title)
				const body = requireValue(figure.querySelector('.card-body'))
				const folds = [...figure.querySelectorAll('details')]
				for (const fold of folds) fold.open = true
				for (const width of [390, 1280]) {
					await page.viewport(width, 844)
					await waitForPaint()
					expect(root.scrollWidth).toBe(root.clientWidth)
					const edge = body.getBoundingClientRect().right
					const regions = [...body.querySelectorAll('.table-responsive')].flatMap(readLineBoxes)
					expect(
						readLineBoxes(body)
							.filter((box) => box.right > edge)
							.filter(
								(box) => !regions.some(({ left, top }) => left === box.left && top === box.top),
							),
					).toStrictEqual([])
					for (const control of body.querySelectorAll('input, summary'))
						expect(control.getBoundingClientRect().height).toBeGreaterThanOrEqual(44)
					const blocks = [body, ...body.querySelectorAll('.d-flex, .vstack, td > .row')].map(
						(block) =>
							[...block.children]
								.filter((child) => child.checkVisibility())
								.map((child) => child.getBoundingClientRect()),
					)
					expect(
						blocks
							.flatMap((boxes) =>
								boxes.slice(1).map((box, index) => {
									const last = requireValue(boxes[index])
									return Math.max(box.top - last.bottom, box.left - last.right)
								}),
							)
							// The columns of a row meet, and their padding is the gap.
							.filter((space) => space < 0 || (space > 0 && space < 4)),
					).toStrictEqual([])
				}
				const texts = [...figure.querySelectorAll('*')].filter(
					(element) =>
						element.checkVisibility() &&
						[...element.childNodes].some((node) => node instanceof Text && node.data.trim() !== ''),
				)
				expect(texts.some((element) => element.closest('.card-body') !== null)).toBe(true)
				expect(
					texts
						.filter((element) => readPaintedContrast(element) < 4.5)
						.map((element) => element.outerHTML),
				).toStrictEqual([])
				expect(
					[...body.querySelectorAll('.chart[class*="text-"], .chart [class*="text-"], .chart-bar')]
						.filter((mark) => readColorContrast(body, readStyle(mark, 'color')) < 3)
						.map((mark) => mark.outerHTML),
				).toStrictEqual([])
				for (const fold of folds) fold.open = false
			},
			60_000,
		)

		it('names each chart, states the highest and the lowest value of its table, and opens that table from the keys', async () => {
			const readings = NAMED_CHARTS.flatMap((title) =>
				[...resolveSpecimen(title).querySelectorAll('[role="img"], table[aria-describedby]')].map(
					(chart) => ({ title, chart }),
				),
			)
			expect(readings.map(({ title }) => title)).toStrictEqual([
				'Bars from table cells',
				'Bars with a forecast',
				'Shares of one total',
				'Two lines over a year',
				'Area under one line',
				...[1, 2, 3].map(() => 'Small charts in table cells'),
				'Tile with a trend',
			])
			for (const { title, chart } of readings) {
				const figure = resolveSpecimen(title)
				const fold = figure.querySelector('details')
				const table = requireValue(fold?.querySelector('table') ?? figure.querySelector('table'))
				const trends = [...figure.querySelectorAll('[data-charts-trend]')]
				const column = trends.indexOf(chart) + 1
				const values = [...table.tBodies]
					.flatMap((section) => [...section.rows])
					.flatMap((row) =>
						[...row.cells]
							.slice(column === 0 ? 1 : column, column === 0 ? undefined : column + 1)
							.map((cell) => ({
								name: [...requireValue(row.cells[0]).childNodes]
									.filter((node) => node instanceof Text)
									.map((node) => node.data)
									.join('')
									.trim(),
								value: Number(cell.textContent.replace('%', '').replaceAll(',', '')),
							})),
					)
					// The Shares table holds a percent beside each count.
					.filter((_, index) => title !== 'Shares of one total' || index % 2 === 0)
					.toSorted((left, right) => right.value - left.value)
				const node = await readAccessibilityNode(chart)
				expect(node.name).not.toBe('')
				const text = (
					chart.getAttribute('aria-description') ??
					requireValue(document.getElementById(chart.getAttribute('aria-describedby') ?? ''))
						.innerText
				).split('. ')
				for (const [index, word] of ['Highest', 'Lowest'].entries()) {
					const { name, value } = requireValue(values.at(index === 0 ? 0 : -1))
					expect(text[index]).toMatch(
						new RegExp(`^${word}: ${value.toLocaleString('en')}\\b.*${name}`, 'u'),
					)
				}
			}
			for (const title of FOLDED_CHARTS) {
				const fold = requireValue(resolveSpecimen(title).querySelector('details'))
				const summary = requireValue(fold.querySelector('summary'))
				expect([summary.innerText.trim(), fold.open]).toStrictEqual(['Data', false])
				summary.focus()
				await pressKeys('{Enter}')
				await waitForPaint()
				expect([
					fold.open,
					document.activeElement,
					requireValue(fold.querySelector('table')).checkVisibility(),
				]).toStrictEqual([true, summary, true])
				await pressKeys('{Enter}')
				expect(fold.open).toBe(false)
			}
		}, 60_000)

		it('draws each bar to the share its count has of a full bar, and says the day and the count in the row', () => {
			const figure = resolveSpecimen('Bars from table cells')
			const bars = [...figure.querySelectorAll('.chart-bar')]
			const counts = bars.map((bar) => Number(requireValue(bar.closest('td')).innerText.trim()))
			expect(counts).toStrictEqual([412, 438, 465, 451, 390, 124, 62])
			expect(bars.map((bar) => bar.closest('tr')?.querySelector('th')?.innerText)).toStrictEqual([
				'Monday',
				'Tuesday',
				'Wednesday',
				'Thursday',
				'Friday',
				'Saturday',
				'Sunday',
			])
			expect(new Set(bars.map((bar) => bar.getBoundingClientRect().left)).size).toBe(1)
			for (const [index, bar] of bars.entries()) {
				const room = requireValue(bar.parentElement)
				const box = bar.getBoundingClientRect()
				const full =
					room.clientWidth -
					Number.parseFloat(readStyle(room, 'padding-left')) -
					Number.parseFloat(readStyle(room, 'padding-right'))
				expect(box.width / full).toBeCloseTo(requireValue(counts[index]) / 500, 2)
				expect(box.right).toBeLessThanOrEqual(room.getBoundingClientRect().right)
			}
		})

		it('sets the forecast bars under a dashed Forecast heading with a spoken suffix, at each share of 500, over 3:1 and apart from actual', () => {
			const figure = resolveSpecimen('Bars with a forecast')
			const body = requireValue(figure.querySelector('.card-body'))
			const table = requireValue(figure.querySelector('table'))
			const [actualBody, forecastBody] = [...table.tBodies]
			const actualRows = [...requireValue(actualBody).rows]
			const forecastRows = [...requireValue(forecastBody).rows]
			const actualHead = requireValue(actualRows[0]?.querySelector('th[scope="rowgroup"]'))
			const forecastHead = requireValue(forecastRows[0]?.querySelector('th[scope="rowgroup"]'))
			expect(actualHead.textContent.trim()).toBe('Actual')
			expect(forecastHead.textContent.trim()).toBe('Forecast')
			expect(Number.parseFloat(readStyle(forecastHead, 'border-top-width'))).toBeGreaterThan(0)
			expect(readStyle(forecastHead, 'border-top-style')).toBe('dashed')
			expect(
				actualRows.slice(1).map((row) => requireValue(row.querySelector('th')).textContent.trim()),
			).toStrictEqual(['2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11'])
			expect(
				forecastRows
					.slice(1)
					.map((row) => requireValue(row.querySelector('th')).textContent.trim()),
			).toStrictEqual(['2026-12, forecast', '2027-01, forecast', '2027-02, forecast'])
			const bars = [...figure.querySelectorAll('.chart-bar')]
			const counts = bars.map((bar) => Number(requireValue(bar.closest('td')).innerText.trim()))
			expect(counts).toStrictEqual([320, 345, 370, 360, 395, 410, 455, 400, 380])
			expect(new Set(bars.map((bar) => bar.getBoundingClientRect().left)).size).toBe(1)
			for (const [index, bar] of bars.entries()) {
				const room = requireValue(bar.parentElement)
				const box = bar.getBoundingClientRect()
				const full =
					room.clientWidth -
					Number.parseFloat(readStyle(room, 'padding-left')) -
					Number.parseFloat(readStyle(room, 'padding-right'))
				expect(box.width / full).toBeCloseTo(requireValue(counts[index]) / 500, 2)
				expect(box.right).toBeLessThanOrEqual(room.getBoundingClientRect().right)
			}
			const actualColor = readStyle(requireValue(bars[0]), 'color')
			const forecastColor = readStyle(requireValue(bars[6]), 'color')
			expect(forecastColor).not.toBe(actualColor)
			expect(readColorContrast(body, forecastColor)).toBeGreaterThanOrEqual(3)
			expect(
				requireValue(document.getElementById('charts-forecast-label')).textContent.trim(),
			).toBe('Loads per month, 2026-06 to 2027-02')
			expect(requireValue(document.getElementById('charts-forecast-range')).innerText).toBe(
				'Highest: 455 in 2026-12, a forecast. Lowest: 320 in 2026-06. The forecast starts in 2026-12.',
			)
		})

		it('stands each thin bar under its number at 0.375 em height, hidden from assistive technology, to the share the number states', () => {
			const figure = resolveSpecimen('Thin bars under numbers')
			const items = [...figure.querySelectorAll('li')]
			expect(items).toHaveLength(4)
			const shares = [94, 86, 78, 62]
			for (const [index, item] of items.entries()) {
				const number = requireValue(item.querySelector('.font-tabular'))
				const bar = requireValue(item.querySelector('.chart-bar.chart-bar-sm'))
				const expected = requireValue(shares[index])
				expect(number.textContent.trim()).toBe(`${expected}%`)
				expect(bar.getAttribute('aria-hidden')).toBe('true')
				expect(bar.getAttribute('data-vn-share')).toBe(String(expected))
				const textBox = number.getBoundingClientRect()
				const barBox = bar.getBoundingClientRect()
				const fontSize = Number.parseFloat(readStyle(bar, 'font-size'))
				expect(barBox.top).toBeGreaterThanOrEqual(textBox.bottom)
				expect(barBox.height).toBeCloseTo(fontSize * 0.375, 1)
				expect(barBox.width / item.getBoundingClientRect().width).toBeCloseTo(expected / 100, 2)
			}
		})

		it('draws each line and the area to the numbers of the table under it, with axis texts that never touch at 320, 390, and 1280 px', async () => {
			for (const [title, count] of [
				['Two lines over a year', 2],
				['Area under one line', 1],
			] as const) {
				const figure = resolveSpecimen(title)
				const chart = requireValue(figure.querySelector<SVGSVGElement>('svg[role="img"]'))
				const rows = [...figure.querySelectorAll<HTMLTableRowElement>('details tbody tr')]
				expect(rows).toHaveLength(12)
				for (const width of [320, 390, 1280]) {
					await page.viewport(width, 844)
					await waitForPaint()
					await waitForCondition(
						'the chart draws at its width',
						() => chart.viewBox.baseVal.width === chart.clientWidth,
					)
					const frame = chart.getBoundingClientRect()
					expect(frame.right).toBeLessThanOrEqual(width)
					const texts = [...chart.querySelectorAll('text')]
					const boxes = texts.map((text) => text.getBoundingClientRect())
					expect(
						boxes.filter(
							(box) =>
								box.left < frame.left - 0.5 ||
								box.right > frame.right + 0.5 ||
								box.top < frame.top - 0.5 ||
								box.bottom > frame.bottom + 0.5,
						),
					).toStrictEqual([])
					expect(
						boxes.flatMap((box, index) =>
							boxes
								.slice(index + 1)
								.filter(
									(next) =>
										next.left < box.right + 4 &&
										box.left < next.right + 4 &&
										next.top < box.bottom &&
										box.top < next.bottom,
								),
						),
					).toStrictEqual([])
					const levels = texts
						.filter((text) => /^\d+$/u.test(text.textContent))
						.map((text) => ({ value: Number(text.textContent), y: Number(text.getAttribute('y')) }))
					const [floor, roof] = [requireValue(levels[0]), requireValue(levels.at(-1))]
					expect(floor.value).toBe(0)
					expect(levels.length).toBeGreaterThan(2)
					const lines = [...chart.querySelectorAll<SVGPolylineElement>('g > polyline')]
					expect(lines).toHaveLength(count)
					for (const [index, line] of lines.entries()) {
						const points = Array.from({ length: line.points.numberOfItems }, (_, at) =>
							line.points.getItem(at),
						)
						expect(points).toHaveLength(12)
						for (const [at, point] of points.entries())
							expect(
								Math.abs(
									((floor.y - point.y) / (floor.y - roof.y)) * roof.value -
										Number(rows[at]?.cells[index + 1]?.textContent),
								),
							).toBeLessThan(1)
						// A month name stands under the point of its row.
						const months = texts.filter((text) => /^\d{4}-\d{2}$/u.test(text.textContent))
						expect(months.length).toBeGreaterThan(2)
						for (const month of months) {
							const at = rows.findIndex(
								(row) => row.cells[0]?.textContent.trim() === month.textContent,
							)
							expect(Number(month.getAttribute('x'))).toBeCloseTo(requireValue(points[at]).x, 0)
						}
					}
				}
			}
			const [solid, dashed] = resolveSpecimen('Two lines over a year').querySelectorAll(
				'svg[role="img"] g > polyline',
			)
			expect([solid, dashed].map((line) => line?.getAttribute('stroke-dasharray'))).toStrictEqual([
				null,
				'6 4',
			])
		}, 60_000)

		it('marks a month from the keys, the pointer, and a touch, says its numbers one time in the line, keeps the focus, and holds every box', async () => {
			const figure = resolveSpecimen('Two lines over a year')
			const chart = requireValue(figure.querySelector<SVGSVGElement>('svg[role="img"]'))
			const range = requireValue(figure.querySelector('input'))
			const line = requireValue(figure.querySelector<HTMLElement>('[role="status"]'))
			const rows = [...figure.querySelectorAll<HTMLTableRowElement>('details tbody tr')]
			const held = [...figure.querySelectorAll(HELD)]
			await waitForCondition(
				'the chart draws at its width',
				() => chart.viewBox.baseVal.width === chart.clientWidth,
			)
			const rest = readOffsetBoxes(held, figure)
			const { points } = requireValue(chart.querySelector<SVGPolylineElement>('g > polyline'))
			const spots = Array.from({ length: points.numberOfItems }, (_, at) => points.getItem(at).x)
			const node = await readAccessibilityNode(range)
			expect([node.role, node.name, range.getAttribute('aria-valuetext')]).toStrictEqual([
				'slider',
				'Month',
				'2026-12',
			])
			expect(line.innerText).toBe('2026-12: Harbor Haulage 486, Baltic Freight 412.')
			const guide = requireValue(
				chart.querySelector<SVGPolylineElement>(':scope > polyline'),
			).points
			const circle = requireValue(chart.querySelector('circle')).cx.baseVal
			const square = requireValue(chart.querySelector('rect')).x.baseVal
			const spoken: Array<Readonly<Record<'words' | 'text' | 'month' | 'focus', unknown>>> = []
			const drawn: number[][] = []
			// The line changes in the turn of its event, so each change records what the chart shows with it.
			const observer = new MutationObserver(() => {
				spoken.push({
					words: line.textContent,
					text: range.getAttribute('aria-valuetext'),
					month: range.value,
					focus: document.activeElement?.id,
				})
				drawn.push([circle.value, square.value + 4, guide.getItem(0).x, guide.getItem(1).x])
			})
			observer.observe(line, { childList: true, characterData: true, subtree: true })
			try {
				range.focus()
				expect(range.matches(':focus-visible')).toBe(true)
				await pressKeys('{Home}{ArrowRight}{ArrowRight}')
				await userEvent.hover(chart, {
					position: { x: Math.round(requireValue(spots[6])), y: 60 },
				})
				await waitForCondition('the pointer marks its month', () => range.value === '6')
				await sendTouch('touchStart', chart, { x: Math.round(requireValue(spots[9])), y: 60 })
				await sendTouch('touchEnd')
				await waitForCondition('the touch marks its month', () => range.value === '9')
				await waitForPaint()
				const months = [0, 1, 2, 6, 9]
				const cells = months.map((month) =>
					[...requireValue(rows[month]).cells].map((cell) => cell.textContent.trim()),
				)
				expect(spoken).toStrictEqual(
					months.map((month, index) => ({
						words: `${cells[index]?.[0]}: Harbor Haulage ${cells[index]?.[1]}, Baltic Freight ${cells[index]?.[2]}.`,
						text: cells[index]?.[0],
						month: String(month),
						focus: range.id,
					})),
				)
				for (const [index, places] of drawn.entries())
					for (const place of places)
						expect(place).toBeCloseTo(requireValue(spots[months[index] ?? 0]), 1)
				expect(line.innerText).toBe(spoken.at(-1)?.words)
				expect(document.activeElement).toBe(range)
				expect(readOffsetBoxes(held, figure)).toStrictEqual(rest)
			} finally {
				observer.disconnect()
				range.value = '11'
				range.dispatchEvent(new Event('input', { bubbles: true }))
			}
		}, 60_000)

		it('sets the arcs of the donut to the shares of its table, each with its percent beside it, a gap after it, and the total in the middle', () => {
			const figure = resolveSpecimen('Shares of one total')
			const rows = [...figure.querySelectorAll<HTMLTableRowElement>('details tbody tr')]
			const counts = rows.map((row) => Number(row.cells[1]?.textContent))
			const total = counts.reduce((sum, count) => sum + count, 0)
			const shares = counts.map((count) => (count * 100) / total)
			expect(rows.map((row) => row.cells[2]?.textContent.trim())).toStrictEqual(
				shares.map((share) => `${share}%`),
			)
			const arcs = [...figure.querySelectorAll('.progress-ring-bar')]
			const starts = shares.map((_, index) =>
				shares.slice(0, index).reduce((sum, share) => sum + share, 0),
			)
			expect(
				arcs.map((arc) => [
					arc.getAttribute('stroke-dasharray'),
					Number(arc.getAttribute('stroke-dashoffset')),
				]),
			).toStrictEqual(
				shares.map((share, index) => [`${share - 1} 100`, -0.5 - (starts[index] ?? 0)]),
			)
			expect(new Set(arcs.map((arc) => readStyle(arc, 'stroke'))).size).toBe(4)
			const texts = [...figure.querySelectorAll<SVGTextElement>('svg[role="img"] > text')]
			expect(texts.map((text) => text.textContent.trim())).toStrictEqual([
				total.toLocaleString('en'),
				'parcels',
				...shares.map((share) => `${share}%`),
			])
			const ring = requireValue(figure.querySelector('.progress-ring')).getBoundingClientRect()
			const middle = [ring.left + ring.width / 2, ring.top + ring.height / 2] as const
			for (const [index, text] of texts.slice(2).entries()) {
				const box = text.getBoundingClientRect()
				const angle = Math.atan2(
					box.left + box.width / 2 - middle[0],
					middle[1] - box.top - box.height / 2,
				)
				const turn = ((angle / (2 * Math.PI)) * 100 + 100) % 100
				expect(Math.abs(turn - (starts[index] ?? 0) - (shares[index] ?? 0) / 2)).toBeLessThan(1.5)
			}
			expect(
				[...figure.querySelectorAll('.card-body li')].map((item) =>
					item.textContent.replaceAll(/\s+/gu, ' ').trim(),
				),
			).toStrictEqual(
				rows.map(
					(row) => `${row.cells[0]?.textContent.trim()} ${row.cells[2]?.textContent.trim()}`,
				),
			)
			expect(
				[...figure.querySelectorAll('.card-body li svg')].map((key) => readStyle(key, 'color')),
			).toStrictEqual(arcs.map((arc) => readStyle(arc, 'stroke')))
		})

		it('draws each small chart from its column, between the lowest and the highest value, with a mark on the last one, which the cell or the tile repeats', () => {
			for (const title of ['Small charts in table cells', 'Tile with a trend']) {
				const figure = resolveSpecimen(title)
				const rows = [...figure.querySelectorAll<HTMLTableRowElement>('details tbody tr')]
				const trends = [...figure.querySelectorAll<SVGSVGElement>('[data-charts-trend]')]
				for (const [index, trend] of trends.entries()) {
					const words = rows.map((row) => requireValue(row.cells[index + 1]).textContent.trim())
					const values = words.map((word) => Number(word.replaceAll(',', '')))
					const { points } = requireValue(trend.querySelector('polyline'))
					const drawn = Array.from({ length: points.numberOfItems }, (_, at) => points.getItem(at))
					expect(drawn).toHaveLength(6)
					const [low, high] = [Math.min(...values), Math.max(...values)]
					const [foot, top] = [
						Math.max(...drawn.map(({ y }) => y)),
						Math.min(...drawn.map(({ y }) => y)),
					]
					expect(foot - top).toBeGreaterThan(10)
					for (const [at, point] of drawn.entries())
						expect((foot - point.y) / (foot - top)).toBeCloseTo(
							(requireValue(values[at]) - low) / (high - low),
							1,
						)
					const mark = requireValue(trend.querySelector('circle')).getBBox()
					expect(mark.x + mark.width / 2).toBeCloseTo(requireValue(drawn.at(-1)).x, 0)
					expect(mark.y + mark.height / 2).toBeCloseTo(requireValue(drawn.at(-1)).y, 0)
					const place = requireValue(trend.closest('tr, .d-flex'))
					expect(place.textContent).toContain(requireValue(words.at(-1)))
				}
			}
		})

		it('shades every day of the year by its count, says its date and count, names each month over its weeks, and scrolls sideways alone', async () => {
			const figure = resolveSpecimen('Year of days')
			const region = requireValue(figure.querySelector<HTMLElement>('.table-responsive'))
			const table = requireValue(region.querySelector('table'))
			const rows = [...requireValue(table.tBodies[0]).rows]
			const days = rows.flatMap((row, weekday) =>
				[...row.cells].slice(1).flatMap((cell, week) => {
					const [, date = '', count = ''] =
						/^(\d{4}-\d{2}-\d{2}): (\d) loads?$/u.exec(cell.ariaLabel ?? '') ?? []
					return cell.ariaLabel === null ? [] : [{ cell, weekday, week, date, count }]
				}),
			)
			expect(rows.map((row) => row.cells[0]?.textContent.trim())).toStrictEqual([
				'Mon',
				'Tue',
				'Wed',
				'Thu',
				'Fri',
				'Sat',
				'Sun',
			])
			const first = Date.UTC(2026, 0, 1)
			expect(days.map(({ date }) => date).toSorted()).toStrictEqual(
				Array.from({ length: 365 }, (_, index) =>
					new Date(first + index * DAY).toISOString().slice(0, 10),
				),
			)
			for (const { cell, weekday, week, date, count } of days) {
				const at = (Date.parse(date) - first) / DAY + 3
				expect([week, weekday, cell.textContent.trim()]).toStrictEqual([
					Math.floor(at / 7),
					at % 7,
					count,
				])
				expect(cell.className).toBe(STEPS.find(([most]) => Number(count) <= most)?.[1])
			}
			const heads = [...requireValue(table.tHead?.rows[0]).cells].slice(1)
			expect(heads.map((head) => head.innerText.trim())).toStrictEqual([
				...['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
			])
			for (const [index, head] of heads.entries()) {
				const month = `2026-${String(index + 1).padStart(2, '0')}`
				expect(head.querySelector('time')?.dateTime).toBe(month)
				const day = requireValue(days.find(({ date }) => date === `${month}-01`)).cell
				expect(
					Math.abs(head.getBoundingClientRect().left - day.getBoundingClientRect().left),
				).toBeLessThan(1)
			}
			expect(
				[...figure.querySelectorAll('.card-body li')].map((item) => [
					item.textContent.trim(),
					item.firstElementChild?.className.replace(/^border px-2 /u, '') ?? '',
				]),
			).toStrictEqual([
				['Less', ''],
				['0', STEPS[0][1]],
				['1–2', STEPS[1][1]],
				['3–4', STEPS[2][1]],
				['5–6', STEPS[3][1]],
				['7–9', STEPS[4][1]],
				['More', ''],
			])
			expect(requireValue(region.previousElementSibling).textContent.trim()).toBe(
				'Scroll sideways to see every week.',
			)
			for (const width of [1920, 1280, 390]) {
				await page.viewport(width, 844)
				await waitForPaint()
				expect(region.scrollWidth).toBeGreaterThan(region.clientWidth)
			}
			const root = document.documentElement
			const name = requireValue(rows[0]?.cells[0])
			const { left } = name.getBoundingClientRect()
			region.scrollIntoView({ block: 'center', behavior: 'instant' })
			region.focus({ preventScroll: true })
			await waitForPaint()
			const { scrollY } = window
			await pressKeys('{ArrowRight}{ArrowRight}')
			await waitForCondition('the weeks scroll', () => region.scrollLeft > 20)
			expect(Math.abs(name.getBoundingClientRect().left - left)).toBeLessThan(1)
			expect([root.scrollLeft, window.scrollY, document.activeElement]).toStrictEqual([
				0,
				scrollY,
				region,
			])
			region.scrollLeft = 0
		}, 60_000)
	})

	it('carries no style attribute and only registry classes', () => {
		const host = document.createElement('div')
		host.innerHTML = charts
		const registry = new Set<string>(collectNames(CLASS_NAMES))
		expect(host.querySelectorAll('.chart, .chart-bar').length).toBeGreaterThan(10)
		expect(host.querySelectorAll('[style]')).toHaveLength(0)
		expect(
			[...readClasses(host)].filter((name) => !registry.has(name) && !/^bi(?:-|$)/u.test(name)),
		).toStrictEqual([])
	})

	it('draws again at another width with attributes alone, and answers no control and no width after destroy', async () => {
		const fixture = render(charts)
		const host = requireValue(fixture.querySelector<HTMLElement>('[data-charts]'))
		const chart = requireValue(host.querySelector<SVGSVGElement>('[data-charts-plot]'))
		const range = requireValue(host.querySelector<HTMLInputElement>('input[type="range"]'))
		const line = requireValue(host.querySelector('[role="status"]'))
		const drawing = new Charts(host)
		try {
			expect([drawing.element, drawing.destroyed]).toStrictEqual([host, false])
			await waitForCondition(
				'the chart draws at its width',
				() => chart.viewBox.baseVal.width === chart.clientWidth,
			)
			chart.setAttribute('width', '240')
			await waitForCondition('the chart draws at 240 px', () => chart.viewBox.baseVal.width === 240)
			expect(chart.querySelectorAll('line').length).toBeGreaterThan(2)
			expect(host.querySelectorAll('[style]')).toHaveLength(0)
			drawing.destroy()
			drawing.destroy()
			expect(drawing.destroyed).toBe(true)
			const after = host.innerHTML
			range.value = '3'
			range.dispatchEvent(new Event('input', { bubbles: true }))
			chart.dispatchEvent(new PointerEvent('pointermove', { clientX: 40, bubbles: true }))
			expect(host.innerHTML).toBe(after)
			chart.setAttribute('width', '300')
			// A size watch answers in the next frame, so a short window shows that none does.
			await waitForDelay(100)
			expect(chart.viewBox.baseVal.width).toBe(240)
			expect(line.textContent).toBe('2026-12: Harbor Haulage 486, Baltic Freight 412.')
		} finally {
			drawing.destroy()
			fixture.remove()
		}
	})
})

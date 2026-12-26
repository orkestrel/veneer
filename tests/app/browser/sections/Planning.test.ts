import { requireValue, waitForCondition } from '@orkestrel/test'
import {
	measureContrast,
	parkPointer,
	pressKeys,
	readAccessibilityNode,
	readClasses,
	readColorContrast,
	readRing,
	readShotPixel,
	readStyle,
	releaseMedia,
	render,
	sendTouch,
	stageMedia,
} from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { Planning, collectNames } from '@app/browser'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { PACK_STORAGE } from '../../../../app/browser/constants.js'
import agenda from '../../../../app/browser/sections/agenda.html?raw'
import gantt from '../../../../app/browser/sections/gantt.html?raw'
import schedule from '../../../../app/browser/sections/schedule.html?raw'
import {
	COMPONENT_WAIT,
	applyPack,
	applyTheme,
	buildShowcase,
	enterShowcaseRegion,
	readPaintedContrast,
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
	['Agenda', 'Week strip and agenda'],
	['Schedule', 'Week of bookings'],
	['Schedule', 'Docks on one day'],
	['Schedule', 'Weekly availability'],
	['Gantt chart', 'Plan across twelve months'],
] as const
// Each day of the agenda: its strip label, its tile, its weekday, and its events with their places.
const DAYS = [
	[
		'Mon 1',
		'1 Mar',
		'Monday',
		['08:00 to 10:00 Load NL-4108 Dock 3', '13:00 to 14:30 Invoice review Accounts office'],
	],
	[
		'Tue 2',
		'2 Mar',
		'Tuesday',
		['09:00 to 10:30 Driver briefing Depot hall', '10:30 to 12:00 Lane review Room 2'],
	],
	[
		'Wed 3',
		'3 Mar',
		'Wednesday Today',
		[
			'08:30 to 10:00 Dock audit Dock 1',
			'10:30 to 13:00 Load NL-4116 Dock 2',
			'14:00 to 15:30 Carrier call Room 2',
		],
	],
	[
		'Thu 4',
		'4 Mar',
		'Thursday',
		['08:00 to 09:30 Rate call Room 1', '13:00 to 16:00 Load NL-4121 Dock 3'],
	],
	[
		'Fri 5',
		'5 Mar',
		'Friday',
		['10:00 to 11:30 Rate review Room 1', '14:00 to 15:30 Week close Depot hall'],
	],
	['Sat 6', '6 Mar', 'Saturday', ['09:00 to 11:00 Trailer check Yard']],
	['Sun 7', '7 Mar', 'Sunday', []],
] as const
// Each table of hours: its figure, its columns, the column a phone opens on, and the bookings of each.
const GRIDS = [
	[
		'Week of bookings',
		2,
		[
			[
				'Mon 1',
				'Monday 2027-03-01',
				['08:00 to 10:00 Load NL-4108', '13:00 to 14:30 Invoice review'],
			],
			[
				'Tue 2',
				'Tuesday 2027-03-02',
				['09:00 to 10:30 Driver briefing', '10:30 to 12:00 Lane review'],
			],
			[
				'Wed 3 Today',
				'Wednesday 2027-03-03',
				['08:30 to 10:00 Dock audit', '10:30 to 13:00 Load NL-4116', '14:00 to 15:30 Carrier call'],
			],
			['Thu 4', 'Thursday 2027-03-04', ['08:00 to 09:30 Rate call', '13:00 to 16:00 Load NL-4121']],
			['Fri 5', 'Friday 2027-03-05', ['10:00 to 11:30 Rate review', '14:00 to 15:30 Week close']],
		],
	],
	[
		'Docks on one day',
		0,
		[
			['Dock 1', 'Dock 1', ['08:30 to 10:00 Dock audit', '10:00 to 12:30 Load NL-4117']],
			['Dock 2', 'Dock 2', ['10:30 to 13:00 Load NL-4116', '14:00 to 15:30 Gate repair']],
			[
				'Dock 3',
				'Dock 3',
				[
					'08:00 to 10:00 Unload HB-2057',
					'10:00 to 11:30 Unload HB-2061',
					'14:00 to 16:00 Load NL-4118',
				],
			],
		],
	],
] as const
// Each task of the plan: its name, its dates, its state, and its first and last month.
const TASKS = [
	['Renew carriers', ['2027-01-11', '2027-03-26'], 'Done', 1, 3],
	['Fit out Dock 4', ['2027-03-01', '2027-06-30'], 'Active', 3, 6],
	['Train drivers', ['2027-04-05', '2027-05-28'], 'Late', 4, 5],
	['Open Dock 4', ['2027-07-01'], 'Milestone', 7, 7],
	['Set winter rates', ['2027-09-01', '2027-11-30'], 'Planned', 9, 11],
] as const

describe('Planning specimens', () => {
	// One mount serves every look and the behavior: a look changes the paint alone, and each case
	// enters its section and drives its own figure.
	beforeAll(async () => {
		await page.viewport(1280, 844)
		await buildShowcase()
	}, 120_000)

	beforeEach(async () => {
		await page.viewport(390, 844)
		await waitForPaint()
	})

	afterAll(async () => {
		localStorage.removeItem(PACK_STORAGE)
		await resetShowcase(VIEWPORT)
	})

	describe.each(LOOKS)('in the %s pack and %s mode', (_pack, mode, packed) => {
		beforeAll(async () => {
			await page.viewport(1280, 844)
			await applyPack(packed)
			await applyTheme(mode)
		}, 60_000)

		it.each(SPECIMENS)(
			'keeps, in the section %s, the specimen %s inside its frame with a gap between its blocks at 390 px, 768 px, and 1280 px, and its text over 4.5:1',
			async (section, title) => {
				await enterShowcaseRegion(section)
				const root = document.documentElement
				const figure = resolveSpecimen(title)
				const body = requireValue(figure.querySelector('.card-body'))
				for (const width of [390, 768, 1280]) {
					await page.viewport(width, 844)
					await waitForPaint()
					expect(root.scrollWidth).toBe(root.clientWidth)
					const edge = body.getBoundingClientRect().right
					expect(
						[...body.children]
							.filter((block) => !block.matches('.table-responsive'))
							.flatMap((block) => readLineBoxes(block))
							.filter((box) => box.right > edge),
					).toStrictEqual([])
					const blocks = [...body.children]
						.filter((block) => block.checkVisibility())
						.map((block) => block.getBoundingClientRect())
					expect(blocks.length).toBeGreaterThan(0)
					expect(
						blocks
							.slice(1)
							.map((box, index) => box.top - requireValue(blocks[index]).bottom)
							.filter((space) => space < 4),
					).toStrictEqual([])
				}
				expect(figure.querySelectorAll('.btn-primary').length).toBeLessThan(2)
				const texts = [...figure.querySelectorAll('*')].filter(
					(element) =>
						element.checkVisibility() &&
						element.closest('.visually-hidden') === null &&
						[...element.childNodes].some((node) => node instanceof Text && node.data.trim() !== ''),
				)
				expect(texts.some((element) => element.closest('.card-body') !== null)).toBe(true)
				expect(
					texts
						.filter((element) => readPaintedContrast(element) < 4.5)
						.map((element) => element.outerHTML),
				).toStrictEqual([])
			},
			60_000,
		)

		it('gives every control of the three sections a target of 44 px on a phone', async () => {
			for (const [section, title] of SPECIMENS) {
				await enterShowcaseRegion(section)
				const targets = [
					...resolveSpecimen(title).querySelectorAll('.card-body :is(a, button, label)'),
				]
				expect(
					targets
						.filter((target) => target.checkVisibility())
						.map((target) => [target.outerHTML, target.getBoundingClientRect()] as const)
						.filter(([, box]) => Math.min(box.width, box.height) < 44)
						.map(([markup]) => markup),
				).toStrictEqual([])
			}
		}, 60_000)

		it('marks the present day of the strip alone in the solid paint', async () => {
			await enterShowcaseRegion('Agenda')
			const links = [
				...resolveSpecimen('Week strip and agenda').querySelectorAll<HTMLElement>('nav a'),
			]
			expect(links.filter((link) => link.ariaCurrent === 'date')).toStrictEqual([links[2]])
			const fill = readStyle(requireValue(links[2]), 'background-color')
			expect(links.filter((link) => readStyle(link, 'background-color') === fill)).toStrictEqual([
				links[2],
			])
		})

		it.each(GRIDS)(
			'stands every booking of the %s on its hours with no overlap in a column at 390 px, 768 px, and 1280 px, one column at a time under md',
			async (title, first, columns) => {
				await enterShowcaseRegion('Schedule')
				const figure = resolveSpecimen(title)
				const table = requireValue(figure.querySelector('table'))
				const heads = [...table.querySelectorAll('thead th')].slice(1)
				expect(heads.map((head) => head.textContent.replace(/\s+/gu, ' ').trim())).toStrictEqual(
					columns.map(([head]) => head),
				)
				const rows = new Map(
					[...table.querySelectorAll('tbody tr')].map((row) => [
						requireValue(row.querySelector('th time')).textContent,
						row,
					]),
				)
				expect([...rows.keys()]).toStrictEqual(
					Array.from(
						{ length: 16 },
						(_, index) =>
							`${String(8 + Math.floor(index / 2)).padStart(2, '0')}:${index % 2 === 0 ? '00' : '30'}`,
					),
				)
				for (const width of [390, 768, 1280]) {
					await page.viewport(width, 844)
					await waitForPaint()
					const shown = heads.filter((head) => head.checkVisibility())
					expect(shown).toStrictEqual(width === 390 ? [heads[first]] : heads)
					const lengths = [...rows.values()].map((row) => row.getBoundingClientRect().height)
					expect(Math.max(...lengths) - Math.min(...lengths)).toBeLessThan(2)
					for (const head of shown) {
						const { left, right } = head.getBoundingClientRect()
						const boxes = [...table.querySelectorAll('td > div')]
							.map((booking) => [booking, booking.getBoundingClientRect()] as const)
							.filter(([, box]) => box.width > 0 && box.left > left && box.right < right)
							.sort(([, one], [, other]) => one.top - other.top)
						expect(
							boxes.map(([booking]) => booking.textContent.replace(/\s+/gu, ' ').trim()),
						).toStrictEqual([...requireValue(columns[heads.indexOf(head)])[2]])
						for (const [index, [booking, box]] of boxes.entries()) {
							const [start = '', end = ''] = [...booking.querySelectorAll('time')].map(
								(time) => time.dateTime,
							)
							const from = requireValue(rows.get(start)).getBoundingClientRect().top
							const to =
								rows.get(end)?.getBoundingClientRect().top ?? table.getBoundingClientRect().bottom
							expect(box.top - from).toBeGreaterThanOrEqual(0)
							expect(box.top - from).toBeLessThan(8)
							expect(to - box.bottom).toBeGreaterThanOrEqual(0)
							expect(to - box.bottom).toBeLessThan(8)
							expect(booking.scrollHeight).toBeLessThanOrEqual(booking.clientHeight)
							expect(box.top).toBeGreaterThan(boxes[index - 1]?.[1].bottom ?? 0)
							expect(
								readColorContrast(
									requireValue(booking.parentElement),
									readStyle(booking, 'border-top-color'),
								),
							).toBeGreaterThanOrEqual(3)
						}
					}
				}
			},
			60_000,
		)

		it('draws the line of the present time at 3:1 or more over the free hours and every booking it crosses at 390 px, 768 px, and 1280 px', async () => {
			await enterShowcaseRegion('Schedule')
			for (const [title] of GRIDS) {
				const table = requireValue(resolveSpecimen(title).querySelector('table'))
				const line = requireValue(table.querySelector('tbody th .badge')?.nextElementSibling)
				for (const width of [390, 768, 1280]) {
					await page.viewport(width, 844)
					await waitForPaint()
					const { top, bottom } = line.getBoundingClientRect()
					const crossed = [...table.querySelectorAll('td > div')].filter((booking) => {
						const box = booking.getBoundingClientRect()
						return box.width > 0 && box.top < top && box.bottom > bottom
					})
					expect(crossed.length).toBeGreaterThan(0)
					const ink = readStyle(line, 'border-top-color')
					for (const ground of [requireValue(table.querySelector('td:empty')), ...crossed])
						expect(readColorContrast(ground, ink)).toBeGreaterThanOrEqual(3)
				}
			}
		}, 60_000)

		it('draws each task from its first month to its last in the color of its state beside the name, the dates, and the state in words, and one milestone as a mark', async () => {
			await enterShowcaseRegion('Gantt chart')
			const figure = resolveSpecimen('Plan across twelve months')
			const table = requireValue(figure.querySelector('table'))
			const months = [...table.querySelectorAll('thead th')].slice(1)
			expect(months.map((month) => month.textContent.replace(/\s+/gu, ''))).toStrictEqual(
				Array.from({ length: 12 }, (_, index) => `2027-${String(index + 1).padStart(2, '0')}`),
			)
			const rows = [...table.querySelectorAll('tbody tr')]
			expect(rows).toHaveLength(TASKS.length)
			for (const width of [390, 1280]) {
				await page.viewport(width, 844)
				await waitForPaint()
				const widths = months.map((month) => month.getBoundingClientRect().width)
				expect(Math.max(...widths) - Math.min(...widths)).toBeLessThan(2)
				for (const [index, [name, dates, state, first, last]] of TASKS.entries()) {
					const row = requireValue(rows[index])
					const head = requireValue(row.querySelector('th'))
					expect(head.textContent.replace(/\s+/gu, ' ').trim()).toBe(
						`${name} ${dates.join(' to ')} ${state}`,
					)
					expect([...head.querySelectorAll('time')].map((time) => time.dateTime)).toStrictEqual([
						...dates,
					])
					const cells = [...row.querySelectorAll('td')]
					expect(cells.reduce((sum, cell) => sum + cell.colSpan, 0)).toBe(12)
					const filled = cells.filter((cell) => cell.childElementCount > 0)
					expect(filled).toHaveLength(1)
					const cell = requireValue(filled[0])
					const mark = requireValue(cell.firstElementChild)
					const box = mark.getBoundingClientRect()
					const start = requireValue(months[first - 1]).getBoundingClientRect()
					const end = requireValue(months[last - 1]).getBoundingClientRect()
					expect(box.left).toBeGreaterThanOrEqual(start.left)
					expect(box.right).toBeLessThanOrEqual(end.right)
					expect(mark.textContent.replace(/\s+/gu, ' ').trim()).toBe(
						state === 'Milestone' ? 'Milestone on 2027-07-01.' : `${state}, ${dates.join(' to ')}.`,
					)
					const bar = state !== 'Milestone'
					// A bar fills its months edge to edge, and the milestone stands in the middle of its month.
					expect(Math.abs(box.left - start.left - (end.right - box.right))).toBeLessThan(2)
					expect(box.width > end.right - start.left - 10).toBe(bar)
					expect(
						readColorContrast(cell, readStyle(mark, bar ? 'background-color' : 'color')),
					).toBeGreaterThanOrEqual(3)
				}
				const paints = rows.map((row) =>
					readStyle(requireValue(row.querySelector('td > *')), 'background-color'),
				)
				expect(new Set(paints).size).toBe(TASKS.length)
			}
		}, 60_000)

		it('stands the dates of each task on two lines at most at 390 px, the word to beside the last date and each date whole', async () => {
			await enterShowcaseRegion('Gantt chart')
			await page.viewport(390, 844)
			await waitForPaint()
			const figure = resolveSpecimen('Plan across twelve months')
			const heads = [...figure.querySelectorAll('tbody th')]
			expect(heads).toHaveLength(TASKS.length)
			for (const [index, [name, dates]] of TASKS.entries()) {
				const times = [...requireValue(heads[index]).querySelectorAll('time')]
				const row = requireValue(requireValue(times[0]).closest('.d-block'))
				const words = [row, ...row.querySelectorAll('span')]
					.flatMap((element) => [...element.childNodes])
					.filter((node) => node.textContent?.trim() === 'to')
				// The boxes of one line can differ in height, so the middle of a box names its line.
				const [whole, first, ...rest] = [row, ...times, ...words].map((node) => {
					const range = document.createRange()
					range.selectNodeContents(node)
					const boxes = [...range.getClientRects()].filter(({ width }) => width > 0)
					return [...new Set(boxes.map(({ top, bottom }) => Math.round((top + bottom) / 2)))]
				})
				expect(whole, `${name} in full`).toHaveLength(dates.length)
				expect(first, `${name} first date`).toHaveLength(1)
				expect(rest, `${name} last date and its word`).toStrictEqual(
					dates.slice(1).flatMap(() => [whole?.slice(1), whole?.slice(1)]),
				)
			}
		}, 60_000)
	})

	// A look changes no box and no answer, so the states of a control run in one look.
	describe('behavior', () => {
		beforeAll(async () => {
			await page.viewport(1280, 844)
			await applyPack(false)
			await applyTheme('light')
		}, 60_000)

		it('lists the events of each day under its tile, and scrolls the region to a day from the strip while the page and every box hold', async () => {
			await enterShowcaseRegion('Agenda')
			const figure = resolveSpecimen('Week strip and agenda')
			const strip = requireValue(figure.querySelector('nav'))
			const links = [...strip.querySelectorAll('a')]
			const region = requireValue(figure.querySelector<HTMLElement>('[role="region"]'))
			const days = [...requireValue(region.querySelector('ol')).children]
			expect(links.map((link) => link.textContent.replace(/\s+/gu, ' ').trim())).toStrictEqual(
				DAYS.map(([label]) => label),
			)
			expect(
				days.map((day) => {
					const tile = requireValue(day.querySelector('h4'))
					return [
						tile.textContent.replace(/\s+/gu, ' ').trim(),
						requireValue(tile.nextElementSibling?.querySelector('p'))
							.textContent.replace(/\s+/gu, ' ')
							.trim(),
						[...day.querySelectorAll('li')].map((event) =>
							event.textContent.replace(/\s+/gu, ' ').trim(),
						),
					]
				}),
			).toStrictEqual(DAYS.map(([, tile, name, events]) => [tile, name, [...events]]))
			// The number of a tile stands over its month, and the tile stands beside its events.
			for (const day of days) {
				const [number, month] = [...day.querySelectorAll('h4 span')].map((part) =>
					part.getBoundingClientRect(),
				)
				if (!number || !month) throw new Error('Missing tile')
				expect(number.bottom).toBeLessThanOrEqual(month.top + 1)
				expect(requireValue(day.lastElementChild).getBoundingClientRect().left).toBeGreaterThan(
					number.right,
				)
			}
			expect(days[6]?.textContent).toContain('No events')
			figure.scrollIntoView({ block: 'start', behavior: 'instant' })
			const held = [
				...figure.querySelectorAll('.card-body, nav, nav *, [role="region"], figcaption'),
			]
			const rest = readOffsetBoxes(held, figure)
			const top = scrollY
			// The browser draws the ring of a scripted focus while the keys were the last input.
			requireValue(links[0]).focus({ preventScroll: true })
			await pressKeys('{Tab}')
			expect(document.activeElement).toBe(links[1])
			for (const [index, link] of links.entries()) {
				const day = requireValue(days[index])
				const tile = requireValue(day.querySelector('h4'))
				link.focus({ preventScroll: true })
				expect(readRing(link)).toBeDefined()
				await pressKeys('{Enter}')
				await waitForPaint()
				expect(document.activeElement).toBe(tile)
				const box = region.getBoundingClientRect()
				// The last days end the list, so the region stops at its end with their events in view.
				expect(day.getBoundingClientRect().top).toBeGreaterThanOrEqual(box.top - 1)
				expect(
					Math.abs(day.getBoundingClientRect().top - box.top) <= 2 ||
						region.scrollTop + region.clientHeight >= region.scrollHeight - 1,
				).toBe(true)
				expect(day.getBoundingClientRect().top + 60).toBeLessThan(box.bottom)
				expect(scrollY).toBe(top)
			}
			expect(location.hash).toBe('#agenda')
			expect(readOffsetBoxes(held, figure)).toStrictEqual(rest)
		}, 60_000)

		it('keeps the tile of a day in view while its events scroll, under the header of the page', async () => {
			await enterShowcaseRegion('Agenda')
			const region = requireValue(
				resolveSpecimen('Week strip and agenda').querySelector<HTMLElement>('[role="region"]'),
			)
			expect([region.tabIndex, region.ariaLabel]).toStrictEqual([0, 'Agenda of the week'])
			// The region holds the layer of its tiles to itself, so none covers the page header.
			expect(readStyle(region, 'z-index')).toBe('0')
			region.scrollIntoView({ block: 'center', behavior: 'instant' })
			for (const day of [...requireValue(region.querySelector('ol')).children].slice(0, 5)) {
				const tile = requireValue(day.querySelector('h4'))
				region.scrollTop = 0
				region.scrollTop = day.getBoundingClientRect().top - region.getBoundingClientRect().top + 40
				await waitForPaint()
				expect(tile.getBoundingClientRect().top).toBeCloseTo(
					region.getBoundingClientRect().top + region.clientTop,
					0,
				)
			}
			requireValue(
				region.previousElementSibling?.querySelector<HTMLElement>('li:last-child a'),
			).focus()
			await pressKeys('{Tab}')
			expect(document.activeElement).toBe(region)
			expect(readRing(region)).toBeDefined()
			region.scrollTop = 0
			await pressKeys('{ArrowDown}')
			await waitForCondition(
				'the arrow key scrolls the agenda',
				() => region.scrollTop > 0,
				COMPONENT_WAIT,
			)
		})

		it('shows the column a person picks on a phone from the keys, a mouse, and a touch, says its bookings one time, and holds the table and the focus', async () => {
			await enterShowcaseRegion('Schedule')
			for (const [title, first, columns] of GRIDS) {
				const figure = resolveSpecimen(title)
				const table = requireValue(figure.querySelector('table'))
				const heads = [...table.querySelectorAll('thead th')].slice(1)
				const radios = [...figure.querySelectorAll('input')]
				const line = requireValue(figure.querySelector<HTMLElement>('[role="status"]'))
				const held = [
					...figure.querySelectorAll(
						'.card-body, fieldset, label, table, tbody tr, button, figcaption',
					),
				]
				const rest = readOffsetBoxes(held, figure)
				const spoken: string[] = []
				const observer = new MutationObserver(() => spoken.push(line.textContent))
				observer.observe(line, { childList: true, characterData: true, subtree: true })
				expect(figure.querySelector('legend')?.textContent.trim()).toBe(
					title === 'Week of bookings' ? 'Day' : 'Dock',
				)
				expect(radios.findIndex((radio) => radio.checked)).toBe(first)
				try {
					requireValue(radios[first]).focus()
					for (const step of columns.keys()) {
						await pressKeys('{ArrowRight}')
						const index = (first + step + 1) % columns.length
						const radio = requireValue(radios[index])
						expect([radio.checked, document.activeElement]).toStrictEqual([true, radio])
						expect(readRing(radio, requireValue(radio.nextElementSibling))).toBeDefined()
						expect(heads.filter((head) => head.checkVisibility())).toStrictEqual([heads[index]])
						const [, name, bookings] = requireValue(columns[index])
						expect(
							[...table.querySelectorAll('td > div')]
								.filter((booking) => booking.checkVisibility())
								.map((booking) => booking.textContent.replace(/\s+/gu, ' ').trim()),
						).toStrictEqual([...bookings])
						expect(line.textContent).toBe(`${name} has ${bookings.length} bookings.`)
						expect(readOffsetBoxes(held, figure)).toStrictEqual(rest)
					}
					const last = requireValue(radios.at(-1)?.nextElementSibling)
					await userEvent.click(last)
					expect(radios.at(-1)?.checked).toBe(true)
					expect(heads.at(-1)?.checkVisibility()).toBe(true)
					await sendTouch('touchStart', requireValue(radios[first]?.nextElementSibling), {
						x: 12,
						y: 12,
					})
					await sendTouch('touchEnd')
					await waitForCondition(
						'the touch picks the first column again',
						() => radios[first]?.checked === true,
					)
					await waitForPaint()
					expect(spoken.length).toBe(columns.length + 2)
					expect(new Set(spoken).size).toBe(columns.length)
					expect(readOffsetBoxes(held, figure)).toStrictEqual(rest)
				} finally {
					observer.disconnect()
				}
				// A table that shows every column offers no choice of one.
				await page.viewport(768, 844)
				await waitForPaint()
				expect(requireValue(radios[0]?.closest('fieldset')).checkVisibility()).toBe(false)
				await page.viewport(390, 844)
				await waitForPaint()
			}
		}, 60_000)

		it('draws the present time across the row of its half hour, clear of every word, moves it to the half hour the clock reads, and holds every box and the focus', async () => {
			await enterShowcaseRegion('Schedule')
			const host = requireValue(
				resolveSpecimen('Week of bookings').closest<HTMLElement>('[data-planning]'),
			)
			for (const [title] of GRIDS) {
				const figure = resolveSpecimen(title)
				const table = requireValue(figure.querySelector('table'))
				const mark = requireValue(figure.querySelector('tbody th .badge'))
				const line = requireValue(mark.nextElementSibling)
				const button = requireValue(figure.querySelector('button'))
				const status = requireValue(figure.querySelector('[role="status"]'))
				const held = [...figure.querySelectorAll('.card-body, table, tbody tr, td, button')].filter(
					(element) => element.checkVisibility(),
				)
				expect(button.textContent.trim()).toBe('Now')
				for (const [time, clock] of [
					['12:00', undefined],
					['14:00', '14:17'],
					['14:30', '14:30'],
					['12:00', '12:29'],
				] as const) {
					const planning = new Planning(host, () => clock ?? '12:00')
					try {
						const rest = readOffsetBoxes(held, figure)
						button.focus()
						await pressKeys('{Enter}')
						await waitForPaint()
						expect(document.activeElement).toBe(button)
						expect(status.textContent).toBe(`The line stands at ${time}.`)
						const row = requireValue(mark.closest('tr'))
						expect(
							requireValue(row.querySelector('th')).textContent.replace(/\s+/gu, ' ').trim(),
						).toBe(`${time} Now`)
						for (const width of [390, 1280]) {
							await page.viewport(width, 844)
							await waitForPaint()
							const box = line.getBoundingClientRect()
							const frame = table.getBoundingClientRect()
							expect(
								[
									box.left - frame.left,
									box.right - frame.right,
									box.top - row.getBoundingClientRect().top,
								].filter((space) => Math.abs(space) > 2),
							).toStrictEqual([])
							const head = requireValue(row.querySelector('th')).getBoundingClientRect()
							expect(mark.getBoundingClientRect().right).toBeLessThanOrEqual(head.right)
						}
						await page.viewport(390, 844)
						await waitForPaint()
						expect(readOffsetBoxes(held, figure)).toStrictEqual(rest)
					} finally {
						planning.destroy()
					}
				}
				// The line stands at 12:00 again, where every booking it crosses keeps its words clear of it.
				for (const width of [390, 768, 1280]) {
					await page.viewport(width, 844)
					await waitForPaint()
					const { top, bottom } = line.getBoundingClientRect()
					const crossed = [...table.querySelectorAll('td > div')].filter((booking) => {
						const box = booking.getBoundingClientRect()
						return box.width > 0 && box.top < top && box.bottom > bottom
					})
					expect(crossed.length).toBeGreaterThan(0)
					expect(
						crossed
							.flatMap((booking) => readLineBoxes(booking))
							.filter((box) => box.top < bottom && box.bottom > top),
					).toStrictEqual([])
				}
				await page.viewport(390, 844)
				await waitForPaint()
			}
		}, 120_000)

		it('takes the free shifts of a week from the keys, a mouse, and a touch, names each by its day and its shift, and holds every box', async () => {
			await enterShowcaseRegion('Schedule')
			const figure = resolveSpecimen('Weekly availability')
			const table = requireValue(figure.querySelector('table'))
			const boxes = [...table.querySelectorAll('input')]
			const shifts = ['Early', 'Day', 'Late']
			const days = [...table.querySelectorAll('tbody th')].map((day) => day.textContent)
			expect(days).toStrictEqual([
				'Monday',
				'Tuesday',
				'Wednesday',
				'Thursday',
				'Friday',
				'Saturday',
				'Sunday',
			])
			expect(
				[...table.querySelectorAll('thead th')].map((head) =>
					head.textContent.replace(/\s+/gu, ' ').trim(),
				),
			).toStrictEqual(['Weekday', 'Early 06:00', 'Day 14:00', 'Late 22:00'])
			expect(boxes.map((box) => box.ariaLabel)).toStrictEqual(
				days.flatMap((day) => shifts.map((shift) => `${day}, ${shift}`)),
			)
			expect((await readAccessibilityNode(requireValue(boxes[0]))).name).toBe('Monday, Early')
			const held = [...figure.querySelectorAll('.card-body, table, tr, th, td, label')]
			const rest = readOffsetBoxes(held, figure)
			const [first, second, third] = boxes
			if (!first || !second || !third) throw new Error('Missing shift')
			const before = boxes.map((box) => box.checked)
			first.focus()
			expect(readRing(first)).toBeDefined()
			await pressKeys(' ')
			await userEvent.click(requireValue(second.closest('label')), { position: { x: 4, y: 4 } })
			await sendTouch('touchStart', requireValue(third.closest('label')), { x: 6, y: 6 })
			await sendTouch('touchEnd')
			await waitForCondition('the touch changes the third shift', () => third.checked !== before[2])
			expect(boxes.map((box) => box.checked)).toStrictEqual(
				before.map((checked, index) => (index < 3 ? !checked : checked)),
			)
			expect(readOffsetBoxes(held, figure)).toStrictEqual(rest)
			for (const box of [first, second, third]) box.click()
		})

		it('scrolls the months sideways inside their region while the tasks stay in view, and shows the hint at each width that scrolls', async () => {
			await enterShowcaseRegion('Gantt chart')
			const figure = resolveSpecimen('Plan across twelve months')
			const region = requireValue(figure.querySelector<HTMLElement>('.table-responsive'))
			const hint = requireValue(region.previousElementSibling)
			const head = requireValue(region.querySelector('tbody th'))
			const last = requireValue(region.querySelector('thead th:last-child'))
			expect([region.tabIndex, region.role, region.ariaLabel]).toStrictEqual([
				0,
				'region',
				'Plan for 2027',
			])
			expect(hint.textContent).toContain('Scroll sideways')
			for (const [width, hinted] of [
				[390, true],
				[430, true],
				[575, true],
				[576, false],
				[768, false],
				[1280, false],
			] as const) {
				await page.viewport(width, 844)
				await waitForPaint()
				expect(document.documentElement.scrollWidth).toBe(document.documentElement.clientWidth)
				expect(hint.checkVisibility()).toBe(hinted)
				expect(hinted || region.scrollWidth <= region.clientWidth).toBe(true)
			}
			await page.viewport(390, 844)
			await waitForPaint()
			expect(hint.checkVisibility()).toBe(true)
			const { left } = head.getBoundingClientRect()
			region.focus()
			await pressKeys('{ArrowRight}')
			expect(readRing(region)).toBeDefined()
			await waitForCondition(
				'the arrow key scrolls the months',
				() => region.scrollLeft > 0,
				COMPONENT_WAIT,
			)
			region.scrollLeft = region.scrollWidth
			await waitForPaint()
			const box = head.getBoundingClientRect()
			expect(Math.abs(box.left - left)).toBeLessThanOrEqual(1)
			// The stuck column covers the months that pass under it, and leaves room for the last ones.
			expect(document.elementFromPoint(box.right - 4, box.top + 8)?.closest('th')).toBe(head)
			expect(last.getBoundingClientRect().left).toBeGreaterThan(box.right)
			expect(last.getBoundingClientRect().right).toBeLessThanOrEqual(
				region.getBoundingClientRect().right + 1,
			)
			region.scrollLeft = 0
			region.blur()
		}, 60_000)
	})
})

describe('Planning', () => {
	it.each([
		['agenda', agenda, 'nav, ol, ul, h4, time'],
		['schedule', schedule, 'table.table-schedule, time'],
		['gantt', gantt, 'table.table-sticky-start, td[colspan], time'],
	] as const)(
		'carries no style attribute and only registry classes in %s',
		(_id, markup, selectors) => {
			const host = document.createElement('div')
			host.innerHTML = markup
			const registry = new Set<string>(collectNames(CLASS_NAMES))
			expect(
				selectors.split(', ').filter((selector) => host.querySelector(selector) === null),
			).toStrictEqual([])
			expect(host.querySelectorAll('[style]')).toHaveLength(0)
			expect(
				[...readClasses(host)].filter((name) => !registry.has(name) && !/^bi(?:-|$)/u.test(name)),
			).toStrictEqual([])
		},
	)

	it('keeps every bar, booking, and line apart from the canvas under forced colors', async () => {
		await page.viewport(1280, 844)
		await buildShowcase()
		await parkPointer()
		await stageMedia({ forced: true })
		try {
			for (const [section, title, selector] of [
				['Gantt chart', 'Plan across twelve months', 'td > div'],
				['Schedule', 'Week of bookings', 'td > div'],
			] as const) {
				await enterShowcaseRegion(section)
				const figure = resolveSpecimen(title)
				const marks = [...figure.querySelectorAll(selector)]
				expect(marks.length).toBeGreaterThan(3)
				for (const mark of marks.slice(0, 5)) {
					mark.scrollIntoView({ block: 'center', behavior: 'instant' })
					await waitForPaint()
					const cell = requireValue(mark.parentElement)
					const { width, height } = cell.getBoundingClientRect()
					const ground = await readShotPixel(cell, 2 / width, 2 / height)
					// A block that starts on a fraction of a pixel draws its edge in the first or the second one.
					const edges = [
						await readShotPixel(mark, 0.5, 0.5 / mark.getBoundingClientRect().height),
						await readShotPixel(mark, 0.5, 1.5 / mark.getBoundingClientRect().height),
					]
					expect(
						Math.max(...edges.map((edge) => measureContrast(edge, ground))),
					).toBeGreaterThanOrEqual(3)
				}
			}
			const line = requireValue(resolveSpecimen('Week of bookings').querySelector('tbody th hr'))
			expect(line.checkVisibility()).toBe(true)
			expect(readStyle(line, 'border-top-width')).toBe('2px')
		} finally {
			await releaseMedia()
			await resetShowcase(VIEWPORT)
		}
	}, 60_000)

	it('takes the line away and says why outside the hours of the table, and brings it back inside them', () => {
		const fixture = render(schedule)
		const host = requireValue(fixture.querySelector<HTMLElement>('[data-planning]'))
		const mark = requireValue(host.querySelector('tbody th .badge'))
		const button = requireValue(host.querySelector('button'))
		const status = requireValue(host.querySelector('[role="status"]'))
		const times = ['07:59', '08:00', '15:59', '16:00', '21:40']
		const readings = times.map((time) => {
			const planning = new Planning(host, () => time)
			button.click()
			planning.destroy()
			return [
				mark.closest('.d-none') === null
					? mark.closest('tr')?.querySelector('time')?.dateTime
					: undefined,
				status.textContent,
			]
		})
		fixture.remove()
		expect(readings).toStrictEqual([
			[undefined, '07:59 is outside 08:00 to 16:00, so no line shows.'],
			['08:00', 'The line stands at 08:00.'],
			['15:30', 'The line stands at 15:30.'],
			[undefined, '16:00 is outside 08:00 to 16:00, so no line shows.'],
			[undefined, '21:40 is outside 08:00 to 16:00, so no line shows.'],
		])
	})

	it('starts nothing until a control asks, reads the clock of the device by default, and answers no control after destroy', () => {
		const fixture = render(`${agenda}${schedule}`)
		const hosts = [...fixture.querySelectorAll<HTMLElement>('[data-planning]')]
		const before = hosts.map((host) => host.innerHTML)
		const plans = hosts.map((host) => new Planning(host))
		try {
			expect(plans.map((plan) => plan.element)).toStrictEqual(hosts)
			expect(hosts.map((host) => host.innerHTML)).toStrictEqual(before)
			expect(plans.map((plan) => plan.destroyed)).toStrictEqual([false, false])
			const button = requireValue(fixture.querySelector('button'))
			const status = requireValue(fixture.querySelector('[role="status"]'))
			button.click()
			expect(status.textContent).toMatch(
				/^(?:The line stands at \d\d:[03]0\.|\d\d:\d\d is outside 08:00 to 16:00, so no line shows\.)$/u,
			)
			for (const plan of plans) {
				plan.destroy()
				plan.destroy()
			}
			expect(plans.map((plan) => plan.destroyed)).toStrictEqual([true, true])
			const after = hosts.map((host) => host.innerHTML)
			const link = requireValue(fixture.querySelector('a'))
			link.addEventListener('click', (event) => event.preventDefault())
			link.click()
			button.click()
			for (const radio of fixture.querySelectorAll<HTMLElement>('[type="radio"]')) radio.click()
			expect(hosts.map((host) => host.innerHTML)).toStrictEqual(after)
			expect(document.activeElement?.localName).not.toBe('h4')
		} finally {
			fixture.remove()
		}
	})
})

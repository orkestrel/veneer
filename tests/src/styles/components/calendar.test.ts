import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import themes from '../../../../dist/src/onehalf/index.css?raw'
import partial from '../../../../src/styles/components/_calendar.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import {
	adoptSheet,
	matchesColor,
	pressKeys,
	readColorContrast,
	readContrast,
	readRing,
	readStyle,
	readToken,
	releaseMedia,
	render,
	stageMedia,
} from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { CONTRAST_LOOKS } from '../../../setupBrowser.js'
import { readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()
const { base: GRID, day: DAY } = CLASS_NAMES.veneer.components.calendar
// One week with each state of a day: outside, plain, today, both ends of a range about a middle, and refused.
const WEEK = [
	`class="${DAY.base} ${DAY.outside} ${DAY.marked}"`,
	`class="${DAY.base}"`,
	`class="${DAY.base}" aria-current="date"`,
	`class="${DAY.base} active ${DAY.marked}"`,
	`class="${DAY.base} ${DAY.between} ${DAY.marked}"`,
	`class="${DAY.base} active"`,
	`class="${DAY.base}" aria-disabled="true"`,
]
const TABLE = `<table class="${GRID}"><caption>March 2027</caption><thead><tr>${WEEK.map((_, index) => `<th>D${index}</th>`).join('')}</tr></thead><tbody><tr>${WEEK.map((state, index) => `<td><button type="button" ${state}>${index + 1}</button></td>`).join('')}</tr></tbody></table>`

describe('calendar components', () => {
	afterEach(() => teardown.destroy())

	it('names the grid and its day and writes the calendar component partial in one components block, beside a planted bootstrap control', () => {
		expect([GRID, ...Object.values(DAY)]).toStrictEqual([
			'calendar',
			'calendar-day',
			'calendar-day-between',
			'calendar-day-marked',
			'calendar-day-outside',
		])
		const control = partial.replace('@layer components', '@layer bootstrap')
		expect(control).not.toBe(partial)
		const readings = [partial, control].map((text) => {
			const adopted = adoptSheet(text)
			try {
				return {
					blocks: readAtPlacement(adopted.sheet).filter(({ keyword }) => keyword === '@layer'),
					layers: [...new Set(readPlacement(adopted.sheet).map(({ layer }) => layer))],
					classes: [
						...new Set(
							readPlacement(adopted.sheet).flatMap(({ selector }) => selector.match(/\.[a-z-]+/gu)),
						),
					].sort(),
				}
			} finally {
				adopted.release()
			}
		})
		expect(readings).toEqual(
			['components', 'bootstrap'].map((name) => ({
				blocks: [{ keyword: '@layer', name, layer: undefined }],
				layers: [name],
				classes: [
					'.active',
					'.calendar',
					'.calendar-day',
					'.calendar-day-between',
					'.calendar-day-marked',
					'.calendar-day-outside',
				],
			})),
		)
	})

	it('stands seven days of 40 px in seven columns of 44 px, each a target of its whole cell, with the caption over them', () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(`<div style="inline-size: 308px">${TABLE}</div>`)
		teardown.add(() => fixture.remove())
		const table = requireValue(fixture.querySelector('table'))
		const days = [...table.querySelectorAll('button')]
		const cells = [...table.querySelectorAll('td')].map((cell) => cell.getBoundingClientRect())
		expect(cells.map(({ width, height }) => [width, height])).toStrictEqual(
			WEEK.map(() => [44, 44]),
		)
		expect(days.map((day) => [day.offsetWidth, day.offsetHeight])).toStrictEqual(
			WEEK.map(() => [40, 40]),
		)
		// A press one pixel inside each corner of a cell reaches the day.
		expect(
			cells.map(({ left, top, right, bottom }) =>
				[
					[left + 1, top + 1],
					[right - 1, bottom - 1],
				].map(([x = 0, y = 0]) => document.elementFromPoint(x, y)),
			),
		).toStrictEqual(days.map((day) => [day, day]))
		expect(requireValue(table.caption).getBoundingClientRect().bottom).toBeLessThanOrEqual(
			requireValue(table.tHead).getBoundingClientRect().top,
		)
	})

	it.each(CONTRAST_LOOKS)(
		'fills the ends of a range as the pack fills an active item, tints the days between, and keeps every number over 4.5:1 and every mark over 3:1, in $name',
		(look) => {
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const pack = look.pack ? ' data-vn-theme="onehalf"' : ''
			const fixture = render(
				`<div data-bs-theme="${look.mode}"${pack} class="bg-body text-body p-3">${TABLE}<div class="list-group"><span class="list-group-item active">Active</span></div></div>`,
			)
			teardown.add(() => fixture.remove())
			const [outside, plain, today, start, between, end, refused] = [
				...fixture.querySelectorAll('button'),
			].map((day) => requireValue(day))
			const item = requireValue(fixture.querySelector('.list-group-item'))
			for (const day of [start, end])
				for (const name of ['background-color', 'color'])
					expect(matchesColor(readStyle(requireValue(day), name), readStyle(item, name))).toBe(true)
			const middle = requireValue(between)
			expect(
				matchesColor(
					readStyle(middle, 'background-color'),
					readToken(middle, '--bs-primary-bg-subtle'),
				),
			).toBe(true)
			expect(
				matchesColor(readStyle(middle, 'border-top-color'), readToken(middle, '--bs-primary')),
			).toBe(true)
			expect(
				[outside, plain, today, start, between, end, refused]
					.map((day) => readContrast(requireValue(day)))
					.filter((ratio) => ratio < 4.5),
			).toStrictEqual([])
			// A day outside the month and a refused day differ from a plain one, the refused day by a line too.
			const ink = readStyle(requireValue(plain), 'color')
			expect(matchesColor(readStyle(requireValue(outside), 'color'), ink)).toBe(false)
			expect(readStyle(requireValue(refused), 'text-decoration-line')).toBe('line-through')
			expect(readStyle(requireValue(outside), 'text-decoration-line')).toBe('none')
			// Today stands in a border and a heavier number, which no other plain day has.
			const present = requireValue(today)
			expect(Number(readStyle(present, 'font-weight'))).toBeGreaterThan(
				Number(readStyle(requireValue(plain), 'font-weight')),
			)
			expect(
				readColorContrast(present, readStyle(present, 'border-top-color')),
			).toBeGreaterThanOrEqual(3)
			for (const marked of [outside, start, between]) {
				const day = requireValue(marked)
				expect(readStyle(day, 'content', '::after')).toBe('""')
				expect(
					readColorContrast(day, readStyle(day, 'background-color', '::after')),
				).toBeGreaterThanOrEqual(3)
			}
			expect(readStyle(requireValue(plain), 'content', '::after')).toBe('none')
		},
	)

	it.each(CONTRAST_LOOKS)('rings the focused day over its neighbors, in $name', async (look) => {
		for (const text of [bootstrap, styles, themes]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const pack = look.pack ? ' data-vn-theme="onehalf"' : ''
		const fixture = render(
			`<div data-bs-theme="${look.mode}"${pack} class="bg-body text-body p-3"><a href="#top">Before</a>${TABLE}</div>`,
		)
		teardown.add(() => fixture.remove())
		requireValue(fixture.querySelector('a')).focus()
		await pressKeys('{Tab}{Tab}')
		const day = requireValue(fixture.querySelectorAll('button')[1])
		expect(document.activeElement).toBe(day)
		expect(readRing(day)).toBeDefined()
		expect(Number(readStyle(day, 'z-index'))).toBeGreaterThan(0)
	})

	it('keeps every state of a day apart under forced colors', async () => {
		teardown.add(() => releaseMedia())
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			`<div data-bs-theme="light" class="bg-body p-3">${TABLE}<i style="color: Highlight"></i><i style="color: HighlightText"></i><i style="color: CanvasText"></i><i style="color: GrayText"></i></div>`,
		)
		teardown.add(() => fixture.remove())
		await stageMedia({ forced: true })
		const [highlight, inverse, ink, gray] = [...fixture.querySelectorAll('i')].map((sample) =>
			readStyle(sample, 'color'),
		)
		const days = [...fixture.querySelectorAll('button')]
		const [outside, plain, today, start, between, end, refused] = days.map((day) => ({
			ink: readStyle(day, 'color'),
			fill: readStyle(day, 'background-color'),
			edge: `${readStyle(day, 'border-top-width')} ${readStyle(day, 'border-top-color')}`,
			line: readStyle(day, 'text-decoration-line'),
		}))
		expect([start?.fill, start?.ink]).toStrictEqual([highlight, inverse])
		expect(end).toStrictEqual(start)
		expect(between?.edge).toBe(`2px ${highlight}`)
		expect(between?.fill).not.toBe(highlight)
		expect(today?.edge).toBe(`1px ${ink}`)
		expect(plain?.edge.startsWith('0px')).toBe(true)
		expect([outside?.ink, refused?.ink]).toStrictEqual([gray, gray])
		expect([outside?.line, refused?.line]).toStrictEqual(['none', 'line-through'])
		expect(
			[days[0], days[3], days[4]].map((day) =>
				readStyle(requireValue(day), 'background-color', '::after'),
			),
		).toStrictEqual([ink, inverse, ink])
	})

	it.each(['light', 'dark'])(
		'sets the focus ring of a chosen calendar day off its Highlight fill under forced colors, in %s',
		async (mode) => {
			teardown.add(() => releaseMedia())
			for (const text of [bootstrap, styles]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const fixture = render(
				`<div data-bs-theme="${mode}" class="bg-body p-3">${TABLE}<i style="color: Highlight"></i></div>`,
			)
			teardown.add(() => fixture.remove())
			const days = [...fixture.querySelectorAll('button')]
			const plain = requireValue(days[1])
			const chosen = requireValue(days[3])
			await stageMedia({ forced: true })
			const highlight = readStyle(requireValue(fixture.querySelector('i')), 'color')
			chosen.focus({ focusVisible: true })
			expect(chosen.matches(':focus-visible')).toBe(true)
			expect(readStyle(chosen, 'outline-style')).toBe('solid')
			expect(readStyle(chosen, 'outline-width')).toBe('2px')
			expect(readStyle(chosen, 'outline-color')).toBe(highlight)
			expect(readStyle(chosen, 'outline-offset')).toBe('2px')
			expect(Number(readStyle(chosen, 'z-index'))).toBeGreaterThan(0)
			plain.focus({ focusVisible: true })
			expect(readStyle(plain, 'outline-offset')).toBe('-2px')
			await stageMedia({ forced: false })
			chosen.focus({ focusVisible: true })
			expect(readStyle(chosen, 'outline-offset')).toBe('-2px')
		},
	)
})

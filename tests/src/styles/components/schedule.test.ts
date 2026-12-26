import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import themes from '../../../../dist/src/styles/themes/index.css?raw'
import partial from '../../../../src/styles/components/_schedule.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import { adoptSheet, readPixels, readStyle, render } from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { CONTRAST_LOOKS } from '../../../setupBrowser.js'
import { readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()
const SCHEDULE = CLASS_NAMES.veneer.components.table.schedule
const MARK = '<span class="position-absolute top-0 start-0 w-100 border-top border-2"></span>'
// Two days of four half hours: a booking of two, then a booking of three beside free cells.
const ROWS = [
	`<tr><th scope="row">08:00</th><td rowspan="2"><div class="h-100">Load</div></td><td></td></tr>`,
	`<tr><th scope="row">08:30</th><td rowspan="3"><div class="h-100">Audit</div></td></tr>`,
	`<tr><th scope="row">09:00 ${MARK}</th><td></td></tr>`,
	`<tr><th scope="row">09:30</th><td></td></tr>`,
].join('')
const HEAD =
	'<thead><tr><th scope="col">Time</th><th scope="col">Mon</th><th scope="col">A day with a long name that asks for room</th></tr></thead>'

describe('schedule component', () => {
	afterEach(() => teardown.destroy())

	it('names the schedule and writes its component partial in one components block, beside a planted bootstrap control', () => {
		expect(SCHEDULE).toBe('table-schedule')
		const control = partial.replace('@layer components', '@layer bootstrap')
		expect(control).not.toBe(partial)
		const readings = [partial, control].map((text) => {
			const adopted = adoptSheet(text)
			try {
				return {
					blocks: readAtPlacement(adopted.sheet),
					layers: [...new Set(readPlacement(adopted.sheet).map(({ layer }) => layer))],
					classes: [
						...new Set(
							readPlacement(adopted.sheet).flatMap(({ selector }) => selector.match(/\.[a-z-]+/gu)),
						),
					],
				}
			} finally {
				adopted.release()
			}
		})
		expect(readings).toEqual(
			['components', 'bootstrap'].map((name) => ({
				blocks: [{ keyword: '@layer', name, layer: undefined }],
				layers: [name],
				classes: ['.table-schedule'],
			})),
		)
	})

	it.each(CONTRAST_LOOKS)(
		'draws equal columns after the hours, stands each cell as tall as the half hours of its rowspan, and spans a mark over its row, in $name',
		(look) => {
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const pack = look.pack ? ' data-vn-theme="one-half"' : ''
			const fixture = render(
				`<div data-bs-theme="${look.mode}"${pack}>${[SCHEDULE, ''].map((name) => `<table class="table table-sm table-bordered small ${name}">${HEAD}<tbody>${ROWS}</tbody></table>`).join('')}</div>`,
			)
			teardown.add(() => fixture.remove())
			const [table, plain] = [...fixture.querySelectorAll('table')]
			if (!table || !plain) throw new Error('Missing table')
			const half = readPixels(document.documentElement, 'font-size') * 1.875
			const [hours, ...days] = [...table.querySelectorAll('thead th')].map(
				(cell) => cell.getBoundingClientRect().width,
			)
			expect(hours).toBeCloseTo(readPixels(document.documentElement, 'font-size') * 6, 0)
			expect(Math.abs(requireValue(days[0]) - requireValue(days[1]))).toBeLessThanOrEqual(1)
			// Control: a table without the class sizes its columns by their words.
			const loose = [...plain.querySelectorAll('thead th')].map(
				(cell) => cell.getBoundingClientRect().width,
			)
			expect(requireValue(loose[2]) - requireValue(loose[1])).toBeGreaterThan(20)
			for (const cell of table.querySelectorAll<HTMLTableCellElement>('tbody > tr > *'))
				expect(Math.abs(cell.getBoundingClientRect().height - cell.rowSpan * half)).toBeLessThan(3)
			for (const booking of table.querySelectorAll('td > div')) {
				const cell = requireValue(booking.parentElement)
				const gap = cell.getBoundingClientRect().height - booking.getBoundingClientRect().height
				expect(gap).toBeLessThan(10)
			}
			const mark = requireValue(table.querySelector('.position-absolute')).getBoundingClientRect()
			const row = requireValue(table.querySelector('tr:has(.position-absolute)'))
			const box = row.getBoundingClientRect()
			expect(
				[
					Math.abs(mark.left - box.left),
					Math.abs(mark.right - box.right),
					Math.abs(mark.top - box.top),
				].filter((space) => space > 1),
			).toStrictEqual([])
			expect(readStyle(table, 'table-layout')).toBe('fixed')
		},
	)

	it('reads the rowspan of a cell for its height, so an hour whose every cell spans two rows keeps both half hours, beside a planted sheet that reads none', () => {
		const rule = /block-size: calc\(attr\(rowspan[^;]+;/u
		expect(partial).toMatch(rule)
		const heights = [partial, partial.replace(rule, '')].map((text) => {
			const sheets = [bootstrap, text].map((sheet) => adoptSheet(sheet))
			const fixture = render(
				`<table class="table table-sm ${SCHEDULE}"><tbody><tr><th scope="row" rowspan="2">08:00</th><td rowspan="2"></td></tr><tr></tr></tbody></table>`,
			)
			try {
				return requireValue(fixture.querySelector('tbody')).getBoundingClientRect().height
			} finally {
				fixture.remove()
				for (const sheet of sheets) sheet.release()
			}
		})
		const half = readPixels(document.documentElement, 'font-size') * 1.875
		expect(heights.map((height) => Math.round(height / half))).toStrictEqual([2, 1])
	})

	it('grows a booking whose words need more room than its half hours, and cuts none of them', () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const words = 'Unload the trailer from Rotterdam and count its pallets '.repeat(6)
		const fixture = render(
			`<div data-bs-theme="light"><table class="table table-sm ${SCHEDULE}">${HEAD}<tbody>${ROWS.replace('Load', words)}</tbody></table></div>`,
		)
		teardown.add(() => fixture.remove())
		fixture.style.width = '20rem'
		const booking = requireValue(fixture.querySelector('td > div'))
		const cell = requireValue(booking.closest('td'))
		expect(cell.getBoundingClientRect().height).toBeGreaterThan(
			readPixels(document.documentElement, 'font-size') * 1.875 * cell.rowSpan * 2,
		)
		expect(booking.scrollHeight).toBeLessThanOrEqual(booking.clientHeight + 1)
		expect(booking.getBoundingClientRect().bottom).toBeLessThanOrEqual(
			cell.getBoundingClientRect().bottom,
		)
	})
})

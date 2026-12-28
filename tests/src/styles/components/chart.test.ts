import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import themes from '../../../../dist/src/onehalf/index.css?raw'
import partial from '../../../../src/styles/components/_chart.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import {
	adoptSheet,
	matchesColor,
	paintImage,
	readColorContrast,
	readStyle,
	readToken,
	releaseMedia,
	render,
	stageMedia,
} from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { CONTRAST_LOOKS } from '../../../setupBrowser.js'
import { readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()
const PLOT =
	'<svg class="chart" width="200" height="100" viewBox="0 0 200 100"><line x1="0" y1="90" x2="200" y2="90" /><text x="0" y="40">600</text><g class="text-primary"><polygon points="0,90 0,60 200,60 200,90" /><polyline points="0,60 200,60" /><circle cx="150" cy="60" r="6" /></g><g class="text-warning-emphasis"><polyline points="0,20 200,20" stroke-dasharray="6 4" /><rect x="144" y="14" width="12" height="12" /></g></svg>'
const BARS =
	'<div class="w-100"><span class="chart-bar text-primary" data-vn-share="50"></span><span class="chart-bar text-primary" data-vn-share="12.5"></span><span class="chart-bar text-primary" data-vn-share="100"></span><span class="chart-bar text-primary"></span></div>'

describe('chart components', () => {
	afterEach(() => teardown.destroy())

	it('names the chart and its bar and writes the chart partial in one components block, beside a planted bootstrap control', () => {
		expect(CLASS_NAMES.veneer.components.chart).toStrictEqual({
			base: 'chart',
			bar: {
				base: 'chart-bar',
				sm: 'chart-bar-sm',
			},
		})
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
				classes: ['.chart', '.chart-bar', '.chart-bar-sm'],
			})),
		)
	})

	it.each(CONTRAST_LOOKS)(
		'paints a grid line in the border color, a text in the secondary color, and each part of a series in the color of its group at 3:1 or more, in $name',
		async (look) => {
			for (const text of [bootstrap, styles, themes]) teardown.add(adoptSheet(text).release)
			const pack = look.pack ? ' data-vn-theme="onehalf"' : ''
			const fixture = render(
				`<div data-bs-theme="${look.mode}"${pack} class="bg-body text-body p-3">${PLOT}</div>`,
			)
			teardown.add(() => fixture.remove())
			const chart = requireValue(fixture.querySelector('svg'))
			const stage = requireValue(chart.parentElement)
			const text = requireValue(chart.querySelector('text'))
			expect(readStyle(chart, 'display')).toBe('block')
			expect(
				matchesColor(
					readStyle(requireValue(chart.querySelector('line')), 'stroke'),
					readToken(chart, '--bs-border-color'),
				),
			).toBe(true)
			expect(matchesColor(readStyle(text, 'fill'), readToken(chart, '--bs-secondary-color'))).toBe(
				true,
			)
			expect(readColorContrast(stage, readStyle(text, 'fill'))).toBeGreaterThanOrEqual(4.5)
			const groups = [...chart.querySelectorAll('g')]
			const inks = groups.map((group) => readStyle(group, 'color'))
			expect(new Set(inks).size).toBe(2)
			for (const [index, group] of groups.entries()) {
				const ink = requireValue(inks[index])
				const line = requireValue(group.querySelector('polyline'))
				expect(readColorContrast(stage, ink)).toBeGreaterThanOrEqual(3)
				expect([readStyle(line, 'fill'), readStyle(line, 'stroke-width')]).toStrictEqual([
					'none',
					'2px',
				])
				expect(readStyle(line, 'stroke')).toBe(ink)
				for (const mark of group.querySelectorAll('circle, rect, polygon'))
					expect(readStyle(mark, 'fill')).toBe(ink)
			}
			expect(readStyle(requireValue(chart.querySelector('polygon')), 'fill-opacity')).toBe('0.25')
			// The dash leaves a hole in the second line alone.
			const shot = requireValue(
				await paintImage(await page.screenshot({ element: chart, save: false })),
			)
			const holes = [60, 20].map((row) => {
				const { data } = shot.getImageData(0, Math.floor(row * (shot.canvas.height / 100)), 100, 1)
				return new Set(
					Array.from({ length: 80 }, (_, at) => [...data.slice(at * 4, at * 4 + 3)].join()),
				).size
			})
			expect(holes[0]).toBe(1)
			expect(holes[1]).toBeGreaterThan(1)
		},
		60_000,
	)

	it.each(CONTRAST_LOOKS)(
		'gives a bar the share of its row that data-vn-share names in percent, and no length without one, in $name',
		(look) => {
			for (const text of [bootstrap, styles, themes]) teardown.add(adoptSheet(text).release)
			const pack = look.pack ? ' data-vn-theme="onehalf"' : ''
			const fixture = render(
				`<div data-bs-theme="${look.mode}"${pack} class="bg-body text-body p-3">${BARS}</div>`,
			)
			teardown.add(() => fixture.remove())
			const bars = [...fixture.querySelectorAll('.chart-bar')]
			const row = requireValue(bars[0]?.parentElement)
			const { width } = row.getBoundingClientRect()
			const shares = [50, 12.5, 100, 0]
			for (const [index, bar] of bars.entries()) {
				const box = bar.getBoundingClientRect()
				expect(box.width).toBeCloseTo((width * requireValue(shares[index])) / 100, 0)
				expect(box.height).toBeCloseTo(16, 0)
				expect(readStyle(bar, 'background-color')).toBe(readStyle(bar, 'color'))
				expect(readColorContrast(row, readStyle(bar, 'color'))).toBeGreaterThanOrEqual(3)
				bar.classList.add('chart-bar-sm')
				expect(bar.getBoundingClientRect().height).toBeCloseTo(6, 0)
			}
		},
	)

	it('prints a bar with its fill, and in black on a printed sheet, beside a tint that the sheet drops', async () => {
		teardown.add(() => releaseMedia())
		for (const text of [bootstrap, styles]) teardown.add(adoptSheet(text).release)
		const fixture = render(
			`<div>${BARS}</div><section class="paper">${BARS}<p class="bg-warning-subtle">Fragile</p></section>`,
		)
		teardown.add(() => fixture.remove())
		await stageMedia({ print: true })
		const [open, sheet] = [...fixture.querySelectorAll('.chart-bar:first-child')]
		for (const bar of [requireValue(open), requireValue(sheet)]) {
			expect(readStyle(bar, 'print-color-adjust')).toBe('exact')
			expect(readStyle(bar, 'background-color')).toBe(readStyle(bar, 'color'))
		}
		expect(readStyle(requireValue(sheet), 'background-color')).toBe('rgb(0, 0, 0)')
		expect(readStyle(requireValue(fixture.querySelector('.paper p')), 'background-color')).toBe(
			'rgba(0, 0, 0, 0)',
		)
	})

	it('keeps the grid, the texts, the lines, the area, the marks, and the bars on the canvas under forced colors', async () => {
		teardown.add(() => releaseMedia())
		for (const text of [bootstrap, styles]) teardown.add(adoptSheet(text).release)
		const fixture = render(`<div data-bs-theme="light" class="bg-body p-3">${PLOT}${BARS}</div>`)
		teardown.add(() => fixture.remove())
		await stageMedia({ forced: true })
		const canvas = render(
			'<span style="color: CanvasText">Ink</span><span style="color: GrayText">Grid</span>',
		)
		teardown.add(() => canvas.remove())
		const [ink, gray] = [...canvas.querySelectorAll('span')].map((word) => readStyle(word, 'color'))
		const chart = requireValue(fixture.querySelector('svg'))
		expect(readStyle(requireValue(chart.querySelector('line')), 'stroke')).toBe(gray)
		for (const mark of chart.querySelectorAll('text, polygon, circle, rect'))
			expect(readStyle(mark, 'fill')).toBe(ink)
		for (const line of chart.querySelectorAll('polyline'))
			expect(readStyle(line, 'stroke')).toBe(ink)
		const bar = requireValue(fixture.querySelector('.chart-bar'))
		const shot = requireValue(
			await paintImage(await page.screenshot({ element: bar, save: false })),
		)
		const { data } = shot.getImageData(4, 4, 1, 1)
		expect(`rgb(${[...data.slice(0, 3)].join(', ')})`).toBe(ink)
	}, 60_000)
})

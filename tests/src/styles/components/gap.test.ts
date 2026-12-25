import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import themes from '../../../../dist/src/styles/themes/index.css?raw'
import partial from '../../../../src/styles/components/_gap.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import {
	adoptSheet,
	matchesColor,
	paintImage,
	parseCSSColor,
	readStyle,
	readToken,
	render,
} from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { CONTRAST_LOOKS } from '../../../setupBrowser.js'
import { readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()
const CELLS = '<div>LF-2041</div><div>LF-2042</div><div>LF-2043</div><div>LF-2044</div>'

describe('gap components', () => {
	afterEach(() => teardown.destroy())

	it('names the class and writes the gap component partial in one components block, beside a planted bootstrap control', () => {
		expect(CLASS_NAMES.veneer.components.gap.rule).toBe('gap-rule')
		const control = partial.replace('@layer components', '@layer bootstrap')
		expect(control).not.toBe(partial)
		const readings = [partial, control].map((text) => {
			const adopted = adoptSheet(text)
			try {
				return {
					blocks: readAtPlacement(adopted.sheet),
					layers: [...new Set(readPlacement(adopted.sheet).map(({ layer }) => layer))],
				}
			} finally {
				adopted.release()
			}
		})
		expect(readings).toEqual(
			['components', 'bootstrap'].map((name) => ({
				blocks: [{ keyword: '@layer', name, layer: undefined }],
				layers: [name],
			})),
		)
	})

	it.each(CONTRAST_LOOKS)(
		'draws the border of the pack down the middle of the gaps of a grid, a wrapped flex row, and a Bootstrap row and moves no item, beside each one without the class, in $name',
		async (look) => {
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const pack = look.pack ? ' data-vn-theme="one-half"' : ''
			const hosts = [
				['d-grid gap-4', 'grid-template-columns: 1fr 1fr'],
				['d-flex flex-wrap gap-4', '--part: calc(50% - 0.75rem)'],
				['row row-cols-2 g-4', ''],
			]
			const fixture = render(
				`<div data-bs-theme="${look.mode}"${pack} class="bg-body text-body p-5" style="inline-size: 500px">${hosts
					.flatMap(([name, style]) =>
						['', 'gap-rule'].map(
							(rule) =>
								`<div class="mb-5" style="display: flow-root"><div class="${name} ${rule}" style="${style}">${CELLS}</div></div>`,
						),
					)
					.join('')}</div>`,
			)
			teardown.add(() => fixture.remove())
			for (const cell of fixture.querySelectorAll<HTMLElement>('.d-flex > div'))
				cell.style.flex = '0 0 var(--part)'
			const surface = requireValue(fixture.firstElementChild)
			const rows = [...fixture.querySelectorAll('.mb-5 > div')]
			const boxes = rows.map((row) =>
				[row, ...row.children].map((part) => {
					const box = part.getBoundingClientRect()
					const origin = requireValue(row.parentElement).getBoundingClientRect()
					// A Bootstrap row counts its vertical gutter over its first line in its own box.
					return [box.bottom - origin.top, box.left - origin.left, box.width]
				}),
			)
			const line = requireValue(parseCSSColor(readToken(surface, '--bs-border-color'), surface))
			const body = requireValue(parseCSSColor(readToken(surface, '--bs-body-bg')))
			for (const index of [0, 2, 4]) {
				expect(boxes[index + 1]).toStrictEqual(boxes[index])
				const reading = []
				for (const row of [rows[index], rows[index + 1]]) {
					const frame = requireValue(row?.parentElement)
					const shot = requireValue(
						await paintImage(await page.screenshot({ element: frame, save: false })),
					)
					const { width, height } = shot.canvas
					// The first quarter of the shot crosses the line between the rows of the first column, and
					// the first quarter of its height crosses the line between the columns of the first row.
					const strips = [
						shot.getImageData(Math.round(width * 0.4), 0, 1, height),
						shot.getImageData(0, Math.round(height * 0.12), width, 1),
					]
					reading.push(
						strips.map(({ data }) =>
							Array.from({ length: data.length / 4 }, (_, at) =>
								[0, 1, 2].every(
									(channel) =>
										Math.abs(requireValue(data[at * 4 + channel]) - requireValue(line[channel])) <=
										3,
								),
							).flatMap((hit, at, all) => (hit ? [at / all.length] : [])),
						),
					)
				}
				const [plain, ruled] = reading
				expect(matchesColor(line, body)).toBe(false)
				expect(plain).toStrictEqual([[], []])
				for (const places of requireValue(ruled)) {
					expect(places.length).toBeGreaterThan(0)
					for (const place of places) expect(Math.abs(place - 0.5)).toBeLessThan(0.03)
				}
			}
			const ruled = requireValue(rows[1])
			expect(
				['column-rule-width', 'row-rule-width'].map((name) => readStyle(ruled, name)),
			).toStrictEqual(['1px', '1px'])
		},
	)
})

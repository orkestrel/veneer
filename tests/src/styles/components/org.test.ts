import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import themes from '../../../../dist/src/styles/themes/index.css?raw'
import partial from '../../../../src/styles/components/_org.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import {
	adoptSheet,
	matchesColor,
	readPixels,
	readStyle,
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
const TEAM =
	'<ul class="org-chart tree-lines list-unstyled mb-0" aria-label="Team"><li><div>Director</div><ul><li><div>Dispatch</div><ul><li><div>Lanes</div></li><li><div>Drivers</div></li></ul></li><li><div>Billing</div><ul><li><div>Invoices</div></li><li><div>Claims</div></li></ul></li></ul></li></ul>'

describe('organization chart components', () => {
	afterEach(() => teardown.destroy())

	it('names org-chart and writes the org partial in one components block, beside a planted bootstrap control', () => {
		expect(CLASS_NAMES.veneer.components.org).toStrictEqual({ chart: 'org-chart' })
		const control = partial.replace('@layer components', '@layer bootstrap')
		expect(control).not.toBe(partial)
		const readings = [partial, control].map((text) => {
			const adopted = adoptSheet(text)
			try {
				const rules = readPlacement(adopted.sheet)
				return {
					blocks: readAtPlacement(adopted.sheet).filter(({ keyword }) => keyword === '@layer'),
					layers: [...new Set(rules.map(({ layer }) => layer))],
					foreign: rules
						.map(({ selector }) => selector)
						.filter((selector) => !selector.startsWith('.org-chart')),
				}
			} finally {
				adopted.release()
			}
		})
		expect(readings).toEqual(
			['components', 'bootstrap'].map((name) => ({
				blocks: [{ keyword: '@layer', name, layer: undefined }],
				layers: [name],
				foreign: [],
			})),
		)
	})

	it.each([
		...CONTRAST_LOOKS.map((look) => ({ ...look, forced: false })),
		{ name: 'forced colors', mode: 'light', pack: false, forced: true },
	])(
		'joins each box to the box over it at 1280 px and indents the same boxes along the tree lines at 390 px, in $name',
		async ({ mode, pack, forced }) => {
			const original = { width: innerWidth, height: innerHeight }
			teardown.add(() => page.viewport(original.width, original.height))
			teardown.add(() => releaseMedia())
			await stageMedia({ forced })
			for (const text of [bootstrap, styles, themes]) teardown.add(adoptSheet(text).release)
			const fixture = render(
				`<div data-bs-theme="${mode}"${pack ? ' data-vn-theme="one-half"' : ''} class="bg-body text-body p-3">${TEAM}<hr class="border opacity-100"></div>`,
			)
			teardown.add(() => fixture.remove())
			const people = [...fixture.querySelectorAll('li')]
			const boxes = people.map((person) => requireValue(person.querySelector('div')))
			const ink = readStyle(requireValue(fixture.querySelector('hr')), 'border-top-color')
			for (const box of boxes) {
				expect(readPixels(box, 'border-top-width')).toBe(1)
				expect(matchesColor(readStyle(box, 'border-top-color'), ink)).toBe(true)
			}

			await page.viewport(1280, 844)
			const wide = boxes.map((box) => box.getBoundingClientRect())
			const tops = wide.map(({ top }) => Math.round(top))
			// The director, then two managers, then four people, each level on one line.
			expect(new Set([tops[1], tops[4]]).size).toBe(1)
			expect(new Set([tops[2], tops[3], tops[5], tops[6]]).size).toBe(1)
			expect(requireValue(tops[1])).toBeGreaterThan(requireValue(wide[0]).bottom)
			expect(requireValue(tops[2])).toBeGreaterThan(requireValue(wide[1]).bottom)
			for (const [index, person] of people.entries()) {
				const list = person.querySelector(':scope > ul')
				const box = requireValue(wide[index])
				const middle = box.left + box.width / 2
				const frame = person.getBoundingClientRect()
				// The drop ends on the middle of the box, and the stem leaves the middle of the box over it.
				for (const drop of index === 0 ? [] : [person]) {
					expect(frame.left + readPixels(drop, 'left', '::after')).toBeCloseTo(middle, 0)
					expect(frame.top + readPixels(drop, 'height', '::after')).toBeCloseTo(box.top, 0)
					expect(matchesColor(readStyle(drop, 'border-left-color', '::after'), ink)).toBe(true)
					expect(matchesColor(readStyle(drop, 'border-top-color', '::before'), ink)).toBe(true)
				}
				for (const stem of list === null ? [] : [list]) {
					const host = stem.getBoundingClientRect()
					expect(host.top).toBeCloseTo(box.bottom, 0)
					expect(host.left + readPixels(stem, 'left', '::before')).toBeCloseTo(middle, 0)
					// The bar over the reports starts at the first one's middle and ends at the last one's.
					const reports = [...stem.children]
					const [first, last] = [requireValue(reports[0]), requireValue(reports.at(-1))]
					const spans = [first, last].map((report) => {
						const edge = report.getBoundingClientRect()
						return [
							edge.left + readPixels(report, 'left', '::before'),
							edge.right - readPixels(report, 'right', '::before'),
							edge.top - (host.top + readPixels(stem, 'height', '::before')),
						]
					})
					expect(spans[0]?.[1]).toBeCloseTo(requireValue(spans[1]?.[0]), 0)
					for (const [at, report] of [first, last].entries()) {
						const under = requireValue(report.querySelector('div')).getBoundingClientRect()
						expect(spans[at]?.[at]).toBeCloseTo(under.left + under.width / 2, 0)
						expect(spans[at]?.[2]).toBeCloseTo(0, 0)
					}
				}
			}

			await page.viewport(390, 844)
			const narrow = boxes.map((box) => box.getBoundingClientRect())
			expect(narrow.map(({ left }) => left - requireValue(narrow[0]).left)).toStrictEqual([
				0, 20, 40, 40, 20, 40, 40,
			])
			for (const [index, box] of narrow.entries()) {
				const gap = box.top - (narrow[index - 1]?.bottom ?? box.top - 8)
				expect(gap).toBeCloseTo(8, 0)
				expect(box.right).toBeLessThanOrEqual(390)
				// The branch meets the middle of the box's first line.
				for (const person of index === 0 ? [] : [requireValue(people[index])])
					expect(
						person.getBoundingClientRect().top + readPixels(person, 'top', '::after'),
					).toBeCloseTo(box.top + box.height / 2, 0)
			}
			const [, dispatch, , drivers] = people
			expect(readPixels(requireValue(dispatch), 'height', '::before')).toBeCloseTo(
				requireValue(dispatch).getBoundingClientRect().height,
				0,
			)
			expect(readPixels(requireValue(drivers), 'height', '::before')).toBeCloseTo(
				readPixels(requireValue(drivers), 'top', '::after'),
				0,
			)
		},
	)
})

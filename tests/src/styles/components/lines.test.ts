import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import themes from '../../../../dist/src/onehalf/index.css?raw'
import partial from '../../../../src/styles/components/_lines.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import {
	adoptSheet,
	paintImage,
	readColorContrast,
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
// Three levels: the second branch of the first level is its last, and the last file ends its own.
const ROWS = [
	['Dispatch', 1, 1, 2, 'aria-expanded="true"'],
	['Lanes', 2, 1, 2, 'aria-expanded="true"'],
	['northeast.csv', 3, 1, 2, ''],
	['midwest.csv', 3, 2, 2, ''],
	['drivers.csv', 2, 2, 2, ''],
	['Invoices', 1, 2, 2, 'aria-expanded="false"'],
]
	.map(
		([name, level, position, size, state]) =>
			`<div class="list-group-item" role="treeitem" aria-level="${level}" aria-posinset="${position}" aria-setsize="${size}" ${state}><span>${name}</span></div>`,
	)
	.join('')

describe('tree line components', () => {
	afterEach(() => teardown.destroy())

	it('names tree-lines and writes the lines partial in one components block, beside a planted bootstrap control', () => {
		expect(CLASS_NAMES.veneer.components.tree).toStrictEqual({ lines: 'tree-lines' })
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
						.filter((selector) => !selector.startsWith('.tree-lines')),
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
		...CONTRAST_LOOKS.flatMap((look) => [
			{ ...look, direction: 'ltr', forced: false },
			{ ...look, direction: 'rtl', forced: false },
		]),
		{ name: 'forced colors', mode: 'light', pack: false, direction: 'ltr', forced: true },
	])(
		'paints one line down each open level and a branch to each row at two depths, in the border color, in $name $direction',
		async ({ mode, pack, direction, forced }) => {
			teardown.add(() => releaseMedia())
			await stageMedia({ forced })
			const original = { width: innerWidth, height: innerHeight }
			teardown.add(() => page.viewport(original.width, original.height))
			// The runner scales a wide page to its window, which blends a thin line into its neighbors.
			await page.viewport(390, 844)
			for (const text of [bootstrap, styles, themes]) teardown.add(adoptSheet(text).release)
			const fixture = render(
				`<div data-bs-theme="${mode}"${pack ? ' data-vn-theme="onehalf"' : ''} dir="${direction}" class="bg-body text-body"><div class="list-group tree-lines" role="tree" aria-label="Files" data-vn-tree>${ROWS}</div></div>`,
			)
			teardown.add(() => fixture.remove())
			// Forced colors paint a name and a chevron in the ink of a line, so both leave the picture.
			teardown.add(
				adoptSheet('[role="treeitem"]::before { visibility: hidden !important }').release,
			)
			for (const name of fixture.querySelectorAll('span')) name.classList.add('invisible')
			const host = requireValue(fixture.querySelector('[role="tree"]'))
			const shot = requireValue(
				await paintImage(await page.screenshot({ element: host, save: false })),
			)
			const frame = host.getBoundingClientRect()
			const scale = shot.canvas.width / frame.width
			const rows = [...host.children]
			// The chevron's box is seven border widths wide and the line runs down its middle one.
			const start = readPixels(requireValue(rows[0]), 'padding-inline-start') - 19 + 3 + 1
			const paint = [0, 20, 10, 30].map((offset) => {
				const x = start + offset
				const column = Math.floor((direction === 'ltr' ? x : frame.width - x - 1) * scale)
				return rows.map((row) => {
					const box = row.getBoundingClientRect()
					const line = Math.floor(8 + 12)
					return [box.top - frame.top + 4, box.top - frame.top + line, box.bottom - frame.top - 5]
						.map((y, at) =>
							// The branch is one pixel high, so its reading takes the pixels around the first line's middle.
							(at === 1 ? [-1, 0, 1] : [0]).some((step) => {
								const pixel = shot.getImageData(column, Math.floor((y + step) * scale), 1, 1).data
								const edge = shot.getImageData(
									Math.floor(shot.canvas.width / 2),
									Math.floor((box.bottom - frame.top - 0.5) * scale),
									1,
									1,
								).data
								return pixel.slice(0, 3).join() === edge.slice(0, 3).join()
							}),
						)
						.map((held) => (held ? '#' : '.'))
						.join('')
				})
			})
			// Each row reads near its top, at the middle of its first line, and near its bottom.
			expect(paint).toStrictEqual([
				// The line of the first level ends at the branch of its last row.
				['...', '###', '###', '###', '##.', '...'],
				['...', '...', '###', '##.', '...', '...'],
				// Between the lines the branch alone paints.
				['...', '.#.', '...', '...', '.#.', '...'],
				['...', '...', '.#.', '.#.', '...', '...'],
			])
		},
	)

	it('joins the levels of a nested list, keeps the lines under forced colors, and adds nothing to a name', async () => {
		for (const text of [bootstrap, styles]) teardown.add(adoptSheet(text).release)
		teardown.add(() => releaseMedia())
		const fixture = render(
			`<ul class="tree-lines list-unstyled" aria-label="Files"><li>Dispatch<ul><li>Lanes<ul><li>northeast.csv</li></ul></li><li>drivers.csv</li></ul></li></ul>`,
		)
		teardown.add(() => fixture.remove())
		const items = [...fixture.querySelectorAll('li')]
		for (const forced of [false, true]) {
			await stageMedia({ forced })
			expect(
				items.map((item) => [
					Number(readStyle(item, 'content', '::before') === '""'),
					item.getBoundingClientRect().left - requireValue(items[0]).getBoundingClientRect().left,
				]),
			).toStrictEqual([
				[0, 0],
				[1, 0],
				[1, 20],
				[1, 0],
			])
			const [, lanes, deep, last] = items
			for (const item of [lanes, deep, last])
				expect(readStyle(requireValue(item), 'border-top-color', '::after')).toBe(
					readStyle(requireValue(item), 'border-left-color', '::before'),
				)
			// The line passes the first item and ends at the branch of the last one.
			expect(readPixels(requireValue(lanes), 'height', '::before')).toBeCloseTo(
				requireValue(lanes).getBoundingClientRect().height,
				0,
			)
			expect(readPixels(requireValue(last), 'height', '::before')).toBeCloseTo(12, 0)
		}
	})

	it.each(CONTRAST_LOOKS)(
		'draws the changed mark under a file name at 3:1, and nothing under its neighbor, in $name',
		({ mode, pack }) => {
			for (const text of [bootstrap, styles, themes]) teardown.add(adoptSheet(text).release)
			const fixture = render(
				`<div data-bs-theme="${mode}"${pack ? ' data-vn-theme="onehalf"' : ''} class="bg-body text-body"><div class="list-group tree-lines" role="tree" aria-label="Files" data-vn-tree>${ROWS}</div><i class="text-warning-emphasis"></i></div>`,
			)
			teardown.add(() => fixture.remove())
			const [first, second] = [...fixture.querySelectorAll('[aria-level="3"] > span')]
			first?.setAttribute('data-vn-changed', '')
			expect([
				readStyle(requireValue(first), 'border-bottom-style'),
				readStyle(requireValue(first), 'border-bottom-width'),
				readStyle(requireValue(first), 'border-bottom-color'),
				readStyle(requireValue(second), 'border-bottom-style'),
			]).toStrictEqual([
				'dashed',
				'1px',
				readStyle(requireValue(fixture.querySelector('i')), 'color'),
				'none',
			])
			const mark = requireValue(first)
			expect(
				readColorContrast(mark, readStyle(mark, 'border-bottom-color')),
			).toBeGreaterThanOrEqual(3)
		},
	)

	it.each(CONTRAST_LOOKS)(
		'draws tree lines down a pill tree using the nav-link padding fallback and keeps each pseudo-element inside its row, in $name',
		({ mode, pack }) => {
			for (const text of [bootstrap, styles, themes]) teardown.add(adoptSheet(text).release)
			const pills = [
				['Dispatch', 1, 1, 2, 'aria-expanded="true"'],
				['Lanes', 2, 1, 2, 'aria-expanded="true"'],
				['northeast.csv', 3, 1, 2, ''],
				['midwest.csv', 3, 2, 2, ''],
			]
				.map(
					([name, level, position, size, state]) =>
						`<a class="nav-link" href="#${name}" role="treeitem" aria-level="${level}" aria-posinset="${position}" aria-setsize="${size}" ${state}>${name}</a>`,
				)
				.join('')
			const plain =
				'<div role="treeitem" aria-level="1" aria-expanded="true">Root</div><div role="treeitem" aria-level="2" aria-posinset="1" aria-setsize="1">Leaf</div>'
			const fixture = render(
				`<div data-bs-theme="${mode}"${pack ? ' data-vn-theme="onehalf"' : ''} class="bg-body text-body"><div class="nav nav-pills flex-column tree-lines" role="tree" aria-label="Pills" data-vn-tree data-kind="pills">${pills}</div><div class="tree-lines" role="tree" aria-label="Plain" data-vn-tree data-kind="plain">${plain}</div></div>`,
			)
			teardown.add(() => fixture.remove())
			const pillRow = requireValue(fixture.querySelector('[data-kind="pills"] [aria-level="2"]'))
			const plainRow = requireValue(fixture.querySelector('[data-kind="plain"] [aria-level="2"]'))
			expect(readStyle(pillRow, 'position')).toBe('relative')
			expect(readStyle(pillRow, 'content', '::after')).toBe('""')
			expect(readPixels(pillRow, 'height', '::after')).toBeCloseTo(
				pillRow.getBoundingClientRect().height,
				0,
			)
			// Nav link padding-x (16 px) plus three border widths (3 px) places the first level line at 19 px.
			expect(readPixels(pillRow, 'left', '::after')).toBeCloseTo(19, 0)
			expect(readStyle(pillRow, 'background-position', '::after')).not.toBe('0% 0%')
			// Outside both list groups and nav pills, the 0px fallback keeps the line at 3 px.
			expect(readStyle(plainRow, 'position')).toBe('relative')
			expect(readPixels(plainRow, 'left', '::after')).toBeCloseTo(3, 0)
			expect(readPixels(plainRow, 'height', '::after')).toBeCloseTo(
				plainRow.getBoundingClientRect().height,
				0,
			)
		},
	)
})

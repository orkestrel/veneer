import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import partial from '../../../../src/styles/components/_bento.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import { adoptSheet, readStyle, render } from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { flattenRules, readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()
const TILES =
	'<div class="bento gap-3"><div class="bento-wide bento-tall">A</div><div class="bento-tall">B</div><div>C</div><div>D</div><div class="bento-wide">E</div><div class="bento-wide">F</div></div>'

describe('bento components', () => {
	afterEach(() => teardown.destroy())

	it('names the grid and its two tile classes and writes the bento component partial in one components block, beside a planted bootstrap control', () => {
		expect(CLASS_NAMES.veneer.components.bento).toStrictEqual({
			base: 'bento',
			tall: 'bento-tall',
			wide: 'bento-wide',
		})
		const control = partial.replace('@layer components', '@layer bootstrap')
		expect(control).not.toBe(partial)
		const readings = [partial, control].map((text) => {
			const adopted = adoptSheet(text)
			try {
				return {
					blocks: readAtPlacement(adopted.sheet),
					layers: [...new Set(readPlacement(adopted.sheet).map(({ layer }) => layer))],
					rules: flattenRules(adopted.sheet).map(({ selector, context }) => [selector, context]),
				}
			} finally {
				adopted.release()
			}
		})
		expect(readings).toEqual(
			['components', 'bootstrap'].map((name) => ({
				blocks: [{ keyword: '@layer', name, layer: undefined }],
				layers: [name],
				rules: [
					['.bento', ''],
					['.bento', '@container vn-pane (min-width: 576px)'],
					['.bento-wide', '@container vn-pane (min-width: 576px)'],
					['.bento-tall', '@container vn-pane (min-width: 576px)'],
					['.bento', '@container vn-pane (min-width: 768px)'],
				],
			})),
		)
	})

	it.each([
		{ width: 575, columns: 1, sizes: ['1x1', '1x1', '1x1', '1x1', '1x1', '1x1'] },
		{ width: 576, columns: 2, sizes: ['2x2', '1x2', '1x1', '1x1', '2x1', '2x1'] },
		{ width: 767, columns: 2, sizes: ['2x2', '1x2', '1x1', '1x1', '2x1', '2x1'] },
		{ width: 768, columns: 4, sizes: ['2x2', '1x2', '1x1', '1x1', '2x1', '2x1'] },
	])(
		'stands six tiles of four sizes in $columns columns in a pane $width px wide, in the order of the markup and with no empty cell',
		({ width, columns, sizes }) => {
			for (const text of [bootstrap, styles]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const fixture = render(`<div class="pane" style="inline-size: ${width}px">${TILES}</div>`)
			teardown.add(() => fixture.remove())
			const grid = requireValue(fixture.querySelector('.bento'))
			const area = grid.getBoundingClientRect()
			const gap = 16
			const column = (area.width - gap * (columns - 1)) / columns
			const boxes = [...grid.children].map((tile) => tile.getBoundingClientRect())
			const row = Math.min(...boxes.map((box) => box.height))
			expect(
				boxes.map((box) =>
					[
						Math.round((box.width + gap) / (column + gap)),
						Math.round((box.height + gap) / (row + gap)),
					].join('x'),
				),
			).toStrictEqual(sizes)
			const cells = sizes.reduce((sum, size) => sum + Number(size[0]) * Number(size[2]), 0)
			const rows = Math.round((area.height + gap) / (row + gap))
			expect(cells).toBe(columns * rows)
			for (const [index, box] of boxes.slice(1).entries()) {
				const last = requireValue(boxes[index])
				expect(box.top > last.top || (box.top === last.top && box.left > last.left)).toBe(true)
			}
		},
	)

	it('takes the nearest pane, keeps one column outside any pane, and never widens a tile to a long word', () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			`<div class="pane" style="inline-size: 1200px"><div class="pane" style="inline-size: 400px">${TILES}</div>${TILES}</div><div style="inline-size: 1200px">${TILES}</div>`,
		)
		teardown.add(() => fixture.remove())
		const grids = [...fixture.querySelectorAll('.bento')]
		for (const grid of grids) requireValue(grid.children[2]).textContent = 'NF'.repeat(400)
		expect(
			grids.map((grid) => readStyle(grid, 'grid-template-columns').split(' ').length),
		).toStrictEqual([1, 4, 1])
		expect(
			grids.map((grid) => new Set(readStyle(grid, 'grid-template-columns').split(' ')).size),
		).toStrictEqual([1, 1, 1])
	})
})

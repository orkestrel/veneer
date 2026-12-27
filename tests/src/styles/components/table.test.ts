import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import themes from '../../../../dist/src/styles/themes/index.css?raw'
import onehalf from '../../../../dist/src/onehalf/index.css?raw'
import partial from '../../../../src/styles/components/_table.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import { adoptSheet, parseCSSColor, readStyle, render } from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()
const LOOKS = [
	{ name: 'the default pack in light', pack: 'default', mode: 'light' },
	{ name: 'the default pack in dark', pack: 'default', mode: 'dark' },
	{ name: 'One Half in light', pack: 'onehalf', mode: 'light' },
	{ name: 'One Half in dark', pack: 'onehalf', mode: 'dark' },
] as const
// One plain, one active, and one contextual row, then enough rows to scroll the region both ways.
const ROWS = ['', 'table-active', 'table-success', '', '', '', '', '']
	.map(
		(name, index) =>
			`<tr class="${name}"><th scope="row">LF-${index}</th>${'<td>Rotterdam</td>'.repeat(8)}</tr>`,
	)
	.join('')

describe('table components', () => {
	afterEach(() => teardown.destroy())

	it('names the two sticky parts and writes the table component partial in one components block, beside a planted bootstrap control', () => {
		expect(CLASS_NAMES.veneer.components.table.sticky).toStrictEqual({
			base: 'table-sticky',
			start: 'table-sticky-start',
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
							readPlacement(adopted.sheet).map(
								({ selector }) => /^\.table-sticky(?:-start)?/u.exec(selector)?.[0],
							),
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
				classes: ['.table-sticky', '.table-sticky-start'],
			})),
		)
	})

	it.each(LOOKS)(
		'keeps the header row and the first column at the edges of the region that scrolls, on the opaque surface of their own rows, beside a table without the classes, in $name',
		({ pack, mode }) => {
			for (const text of [bootstrap, styles, themes, onehalf]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const fixture = render(
				['table-sticky table-sticky-start', 'table-sticky', 'table-sticky-start', '']
					.map(
						(names) =>
							`<div data-vn-theme="${pack}" data-bs-theme="${mode}"><div class="table-responsive" style="width: 320px; height: 180px"><table class="table text-nowrap mb-0 ${names}"><thead><tr><th scope="col">Load</th>${'<th scope="col">Port of call</th>'.repeat(8)}</tr></thead><tbody>${ROWS}</tbody></table></div></div>`,
					)
					.join(''),
			)
			teardown.add(() => fixture.remove())
			const readings = [...fixture.querySelectorAll('.table-responsive')].map((region) => {
				const head = requireValue(region.querySelector('thead th'))
				const first = requireValue(region.querySelector('tbody th'))
				const size = requireValue(region.querySelector('table')).offsetHeight
				region.scrollTo({ left: 90, top: 60, behavior: 'instant' })
				expect([region.scrollLeft, region.scrollTop]).toStrictEqual([90, 60])
				const edge = region.getBoundingClientRect()
				return {
					top: Math.round(head.getBoundingClientRect().top - edge.top),
					left: Math.round(first.getBoundingClientRect().left - edge.left),
					corner: Math.round(head.getBoundingClientRect().left - edge.left),
					size,
				}
			})
			const height = requireValue(readings[3]).size
			// The classes move the parts alone, so every table keeps the height of the plain one.
			expect(readings).toStrictEqual([
				{ top: 0, left: 0, corner: 0, size: height },
				{ top: 0, left: -90, corner: -90, size: height },
				{ top: -60, left: 0, corner: 0, size: height },
				{ top: -60, left: -90, corner: -90, size: height },
			])
			const table = requireValue(fixture.querySelector('table'))
			for (const row of table.rows) {
				const [cell, next] = row.cells
				if (!cell || !next) throw new Error('Missing cell')
				for (const property of ['background-color', 'box-shadow'])
					expect(readStyle(cell, property)).toBe(readStyle(next, property))
				expect(parseCSSColor(readStyle(cell, 'background-color'))?.[3]).toBe(1)
			}
			// The part that stands over the passing cells draws the line that parts it from them.
			const head = requireValue(table.tHead)
			const rule = readStyle(head, 'box-shadow')
			expect(rule).toContain(
				readStyle(requireValue(table.rows[1]?.cells[1]), 'border-bottom-color'),
			)
			table.tBodies[0]?.classList.add('table-group-divider')
			expect(readStyle(head, 'box-shadow')).toContain(readStyle(head, 'color'))
			expect(readStyle(head, 'box-shadow')).not.toBe(rule)
			const line = getComputedStyle(requireValue(table.tBodies[0]?.rows[0]?.cells[0]), '::after')
			expect([line.position, line.borderLeftWidth]).toStrictEqual(['absolute', '1px'])
		},
	)
})

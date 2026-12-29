import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import themes from '../../../../dist/src/styles/themes/index.css?raw'
import onehalf from '../../../../dist/src/onehalf/index.css?raw'
import partial from '../../../../src/styles/components/_table.scss?inline'
import tableMatrix from '../../../fixtures/matrices/table.md?raw'
import type { MatrixCase } from '@orkestrel/test'
import {
	buildMatrixSubjects,
	createTeardown,
	filterMatrixRows,
	parseMatrix,
	replaceMatrixOutcome,
	requireValue,
	scanMatrixCases,
} from '@orkestrel/test'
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
							readPlacement(adopted.sheet).flatMap(
								({ selector }) => /^\.table-sticky(?:-start)?/u.exec(selector)?.[0] ?? [],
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

	it('folds a table as table.md rules for each group that holds the empty part, shown and hidden', () => {
		const matrix = filterMatrixRows(
			parseMatrix('table', tableMatrix),
			(row) => row.section === 'Empty fold',
		)
		const adopted = adoptSheet(partial)
		teardown.add(() => adopted.release())
		const cases = buildMatrixSubjects({
			holder: ['tbody', 'tfoot', 'absent'],
			visible: [true, false],
		}).map((subject): MatrixCase => {
			const hidden = subject.visible === true ? '' : ' hidden'
			const empty =
				subject.holder === 'absent'
					? ''
					: `<${subject.holder} data-vn-empty${hidden}><tr><td>No loads</td></tr></${subject.holder}>`
			const fixture = render(
				`<div style="height: 240px"><table><caption>Loads</caption><thead><tr><th>Load</th></tr></thead><tbody><tr><td>NL-4108</td></tr></tbody>${empty}</table></div>`,
			)
			teardown.add(() => fixture.remove())
			const table = requireValue(fixture.querySelector('table'))
			const caption = requireValue(table.caption)
			const drops = [table.tHead, table.tBodies[0]].map(
				(group) => readStyle(requireValue(group), 'display') === 'none',
			)
			const filled = table.offsetHeight - caption.offsetHeight >= 240
			return {
				subject,
				observed: {
					fold: [...drops, filled].every(Boolean)
						? 'folded'
						: [...drops, filled].some(Boolean)
							? 'partly'
							: 'open',
					caption: caption.offsetHeight > 0 ? 'shown' : 'hidden',
				},
			}
		})
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
		expect(
			scanMatrixCases(replaceMatrixOutcome(matrix, 'table-37', 'fold', 'folded'), cases),
		).toHaveLength(2)
	})

	it('folds thead and data tbody when an empty tbody or tfoot is visible, fills its container height, keeps caption and colgroup while dropping hidden-group cell widths, and restores normal layout when hidden', () => {
		for (const text of [bootstrap, styles, partial, themes, onehalf]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			'<div style="width: 400px; height: 240px" data-box="tbody">' +
				'<table class="table mb-0"><caption>Shipments</caption><colgroup><col style="width: 260px"><col style="width: 140px"></colgroup>' +
				'<thead><tr><th>Load</th><th>Port</th></tr></thead>' +
				'<tbody data-rows><tr><td>LF-1</td><td>Rotterdam</td></tr></tbody>' +
				'<tbody data-vn-empty><tr><td>No rows</td><td>Empty</td></tr></tbody>' +
				'</table></div>' +
				'<div style="width: 400px; height: 240px" data-box="tfoot">' +
				'<table class="table mb-0"><caption>Arrivals</caption>' +
				'<thead><tr><th style="width: 260px">Load</th><th style="width: 140px">Port</th></tr></thead>' +
				'<tbody data-rows><tr><td>LF-1</td><td>Rotterdam</td></tr></tbody>' +
				'<tfoot data-vn-empty><tr><td>No rows</td><td>Empty</td></tr></tfoot>' +
				'</table></div>' +
				'<div style="width: 400px; height: 240px" data-box="plain">' +
				'<table class="table mb-0"><caption>Plain</caption><thead><tr><th>Load</th></tr></thead><tbody><tr><td>LF-1</td></tr></tbody></table>' +
				'</div>',
		)
		teardown.add(() => fixture.remove())
		const tbodyBox = requireValue(fixture.querySelector('[data-box="tbody"]'))
		const tbodyTable = requireValue(tbodyBox.querySelector('table'))
		const tbodyHead = requireValue(tbodyTable.querySelector('thead'))
		const tbodyRows = requireValue(tbodyTable.querySelector('[data-rows]'))
		const tbodyEmpty = requireValue(tbodyTable.querySelector<HTMLElement>('[data-vn-empty]'))
		const tbodyCaption = requireValue(tbodyTable.querySelector('caption'))
		const tbodyColgroup = requireValue(tbodyTable.querySelector('colgroup'))
		const tbodyFirstCell = requireValue(tbodyEmpty.querySelector('td'))
		// Visible empty tbody folds thead and data tbody, fills 240px grid box beside its caption, and keeps colgroup widths.
		expect(Math.round(tbodyEmpty.getBoundingClientRect().height)).toBe(240)
		expect(
			Math.round(
				tbodyTable.getBoundingClientRect().height - tbodyCaption.getBoundingClientRect().height,
			),
		).toBe(240)
		expect(readStyle(tbodyHead, 'display')).toBe('none')
		expect(readStyle(tbodyRows, 'display')).toBe('none')
		expect(readStyle(tbodyEmpty, 'display')).toBe('table-row-group')
		expect(readStyle(tbodyCaption, 'display')).toBe('table-caption')
		expect(tbodyCaption.getBoundingClientRect().height).toBeGreaterThan(0)
		expect(readStyle(tbodyColgroup, 'display')).toBe('table-column-group')
		expect(Math.round(tbodyFirstCell.getBoundingClientRect().width)).toBe(260)
		// Hiding the empty tbody restores normal layout.
		tbodyEmpty.hidden = true
		expect(readStyle(tbodyHead, 'display')).toBe('table-header-group')
		expect(readStyle(tbodyRows, 'display')).toBe('table-row-group')
		expect(tbodyTable.getBoundingClientRect().height).toBeLessThan(240)

		const tfootBox = requireValue(fixture.querySelector('[data-box="tfoot"]'))
		const tfootTable = requireValue(tfootBox.querySelector('table'))
		const tfootHead = requireValue(tfootTable.querySelector('thead'))
		const tfootRows = requireValue(tfootTable.querySelector('[data-rows]'))
		const tfootEmpty = requireValue(tfootTable.querySelector<HTMLElement>('[data-vn-empty]'))
		const tfootCaption = requireValue(tfootTable.querySelector('caption'))
		const tfootFirstCell = requireValue(tfootEmpty.querySelector('td'))
		// Visible empty tfoot folds thead and data tbody, keeps caption, and drops thead-only column widths.
		expect(Math.round(tfootEmpty.getBoundingClientRect().height)).toBe(240)
		expect(
			Math.round(
				tfootTable.getBoundingClientRect().height - tfootCaption.getBoundingClientRect().height,
			),
		).toBe(240)
		expect(readStyle(tfootHead, 'display')).toBe('none')
		expect(readStyle(tfootRows, 'display')).toBe('none')
		expect(readStyle(tfootEmpty, 'display')).toBe('table-footer-group')
		expect(readStyle(tfootCaption, 'display')).toBe('table-caption')
		expect(tfootCaption.getBoundingClientRect().height).toBeGreaterThan(0)
		expect(Math.round(tfootFirstCell.getBoundingClientRect().width)).toBeLessThan(260)
		tfootEmpty.hidden = true
		expect(readStyle(tfootHead, 'display')).toBe('table-header-group')
		expect(readStyle(tfootRows, 'display')).toBe('table-row-group')
		expect(tfootTable.getBoundingClientRect().height).toBeLessThan(240)

		// A plain table without data-vn-empty stays in normal layout.
		const plainTable = requireValue(fixture.querySelector('[data-box="plain"] table'))
		expect(readStyle(requireValue(plainTable.querySelector('thead')), 'display')).toBe(
			'table-header-group',
		)
		expect(plainTable.getBoundingClientRect().height).toBeLessThan(240)
	})
})

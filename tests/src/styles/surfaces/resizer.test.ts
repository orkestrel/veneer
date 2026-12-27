import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import partial from '../../../../src/styles/surfaces/_resizer.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import { adoptSheet, readStyle } from '@orkestrel/test/browser'
import { afterEach, describe, expect, it } from 'vitest'
import { CONTRAST_LOOKS, renderResizerLook } from '../../../setupBrowser.js'
import { readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()
describe('resizer surfaces', () => {
	afterEach(() => teardown.destroy())

	it('places separator geometry in surfaces and scopes every selector to the resizable table', () => {
		const adopted = adoptSheet(partial)
		teardown.add(() => adopted.release())
		expect(readAtPlacement(adopted.sheet)).toEqual([
			{ keyword: '@layer', name: 'surfaces', layer: undefined },
		])
		const placement = readPlacement(adopted.sheet)
		expect(placement.length).toBeGreaterThan(0)
		expect(
			placement.every(
				({ layer, selector }) => layer === 'surfaces' && selector.startsWith('[data-vn-resizer]'),
			),
		).toBe(true)
	})

	it('centers a splitter-wide hit area on the column edge across the header row in either direction', () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const { fixture, table, cell, separator } = renderResizerLook(requireValue(CONTRAST_LOOKS[0]))
		teardown.add(() => fixture.remove())
		expect(readStyle(cell, 'position')).toBe('relative')
		expect(readStyle(requireValue(table.tHead?.rows[0]?.cells[1]), 'position')).toBe('static')
		for (const direction of ['ltr', 'rtl']) {
			table.dir = direction
			const box = separator.getBoundingClientRect()
			const edge = cell.getBoundingClientRect()
			expect(box.width, `${direction}`).toBe(24)
			// The hit area spans the cell's padding box, which stops inside the row's collapsed rule.
			expect(Math.abs(box.height - edge.height), `${direction}`).toBeLessThanOrEqual(1)
			expect(Math.abs(box.top - edge.top), `${direction}`).toBeLessThanOrEqual(1)
			expect(box.left + box.width / 2, `${direction}`).toBeCloseTo(
				direction === 'ltr' ? edge.right : edge.left,
				1,
			)
			expect(readStyle(separator, 'touch-action'), `${direction}`).toBe('none')
		}
		// A sticky utility on the header cell keeps its own positioning and still anchors the separator.
		cell.classList.add('position-sticky')
		expect(readStyle(cell, 'position')).toBe('sticky')
	})

	it('holds the column cursor and suppresses text selection across the table while resizing', () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const { fixture, table } = renderResizerLook(requireValue(CONTRAST_LOOKS[0]))
		teardown.add(() => fixture.remove())
		const body = requireValue(table.tBodies[0]?.rows[0]?.cells[0])
		expect(readStyle(body, 'user-select')).not.toBe('none')
		table.setAttribute('data-vn-captured', '')
		expect(readStyle(table, 'cursor')).toBe('col-resize')
		expect(readStyle(body, 'cursor')).toBe('col-resize')
		expect(readStyle(body, 'user-select')).toBe('none')
	})
})

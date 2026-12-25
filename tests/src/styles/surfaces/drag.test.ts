import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import partial from '../../../../src/styles/surfaces/_drag.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import { adoptSheet, build, readStyle, render } from '@orkestrel/test/browser'
import { TOKEN_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import {
	buildDragCells,
	readAtPlacement,
	readPlacement,
	visitDragCells,
} from '../../../setupStyles.js'

const teardown = createTeardown()
describe('sortable surfaces', () => {
	afterEach(() => teardown.destroy())

	it('writes the drag surface partial in one surfaces block, beside a planted bootstrap control', () => {
		const control = partial.replace('@layer surfaces', '@layer bootstrap')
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
		expect(readings).toEqual([
			{ blocks: [{ keyword: '@layer', name: 'surfaces', layer: undefined }], layers: ['surfaces'] },
			{
				blocks: [{ keyword: '@layer', name: 'bootstrap', layer: undefined }],
				layers: ['bootstrap'],
			},
		])
	})

	it('sets the grab cursor, touch action, and selection on every handle of every list-group variant', async () => {
		const sheets = [bootstrap, styles].map((text) => adoptSheet(text))
		for (const adopted of sheets) teardown.add(() => adopted.release())
		const cells = buildDragCells(requireValue(sheets[0]).sheet)
		const readings: unknown[] = []
		await visitDragCells(cells, (host, cell) => {
			const [item, disabled, last] = Array.from(host.children)
			const handles = [item, last?.querySelector('[draggable="true"]')].map((entry) =>
				requireValue(entry),
			)
			const refused = requireValue(disabled?.querySelector('[draggable="true"]'))
			readings.push([
				cell.name,
				handles.map((handle) =>
					['cursor', 'touch-action', 'user-select'].map((property) => readStyle(handle, property)),
				),
				readStyle(refused, 'cursor'),
			])
		})
		expect(readings).toEqual(
			cells.map(({ name }) => [
				name,
				[
					['grab', 'none', 'none'],
					['grab', 'none', 'none'],
				],
				'default',
			]),
		)
	})

	it('sets the touch action and selection of a handle on every element inside it, so an inline handle that wraps a glyph takes a finger', () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const glyph = '<svg width="16" height="16"><path d="M0 0h16v16H0z"/></svg>'
		const fixture = render(
			`<ul class="list-group" data-vn-drag><li class="list-group-item"><span draggable="true">${glyph}</span><i>Pack parcels</i></li><li class="list-group-item" draggable="true"><b>Review orders</b></li></ul>`,
		)
		teardown.add(() => fixture.remove())
		const readings = ['li span svg', 'li span path', 'li b', 'li i'].map((selector) => {
			const node = requireValue(fixture.querySelector(selector))
			return ['touch-action', 'user-select'].map((property) => readStyle(node, property))
		})
		expect(readStyle(requireValue(fixture.querySelector('li span')), 'display')).toBe('inline')
		expect(readings).toEqual([
			['none', 'none'],
			['none', 'none'],
			['none', 'none'],
			['auto', 'auto'],
		])
	})

	it('leaves a draggable control outside every sortable host to Bootstrap, and loses to it from reset', () => {
		const sheets = [bootstrap, styles].map((text) => adoptSheet(text))
		for (const adopted of sheets) teardown.add(() => adopted.release())
		const fixture = render(
			'<ul class="list-group" data-vn-drag><li class="list-group-item"><button type="button" draggable="true">Move Review orders</button></li></ul><button type="button" draggable="true">Move Prepare labels</button>',
		)
		teardown.add(() => fixture.remove())
		const inside = requireValue(fixture.querySelector('li button'))
		const outside = requireValue(fixture.lastElementChild)
		expect([readStyle(inside, 'cursor'), readStyle(outside, 'cursor')]).toEqual(['grab', 'pointer'])
		const late = requireValue(sheets[1])
		late.release()
		const early = adoptSheet(partial.replace('@layer surfaces', '@layer reset'))
		teardown.add(() => early.release())
		expect(readStyle(inside, 'cursor')).toBe('pointer')
	})

	it('keeps one item content height on an empty grouped host and none on an empty ungrouped host', () => {
		const fixture = render(
			'<ul class="list-group" data-vn-drag="parcels" aria-label="Packing queue"><li class="list-group-item">Desk lamp</li></ul><ul class="list-group" data-vn-drag="parcels" aria-label="Loading dock"></ul><ul class="list-group" data-vn-drag aria-label="Held parcels"></ul>',
		)
		teardown.add(() => fixture.remove())
		const [full, grouped, single] = Array.from(fixture.children)
		if (!full || !grouped || !single) throw new Error('Missing hosts')
		expect([grouped, single].map((host) => host.getBoundingClientRect().height)).toEqual([0, 0])
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const item = requireValue(full.firstElementChild)
		const content =
			2 * Number.parseFloat(readStyle(item, 'padding-top')) +
			Number.parseFloat(readStyle(item, 'line-height'))
		expect(content).toBeGreaterThan(0)
		expect([grouped, single].map((host) => host.getBoundingClientRect().height)).toEqual([
			content,
			0,
		])
		expect(readStyle(grouped, 'min-block-size')).toBe(`${content}px`)
		grouped.append(item)
		expect(readStyle(grouped, 'min-block-size')).not.toBe(`${content}px`)
	})

	it('sizes an empty grouped host from --vn-drag-empty, 144 px at 9rem, and releases the size once the host holds an item', () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			`<ul class="list-group" data-vn-drag="parcels" style="${TOKEN_NAMES.veneer.drag.empty}: 9rem" aria-label="Loading dock"></ul><ul class="list-group" data-vn-drag="parcels" aria-label="Packing queue"></ul>`,
		)
		teardown.add(() => fixture.remove())
		const [sized, plain] = Array.from(fixture.children)
		if (!sized || !plain) throw new Error('Missing hosts')
		expect(Number.parseFloat(readStyle(document.documentElement, 'font-size'))).toBe(16)
		expect([sized, plain].map((host) => host.getBoundingClientRect().height)).toEqual([
			144,
			Number.parseFloat(readStyle(plain, 'min-block-size')),
		])
		expect(Number.parseFloat(readStyle(plain, 'min-block-size'))).toBeLessThan(144)
		sized.append(build('li', { classes: 'list-group-item', text: 'Desk lamp' }))
		expect(sized.getBoundingClientRect().height).toBeLessThan(144)
	})
})

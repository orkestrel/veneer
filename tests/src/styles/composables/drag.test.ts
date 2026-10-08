import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import partial from '../../../../src/styles/composables/_drag.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import {
	matchesColor,
	parseCSSColor,
	parseColor,
	readRootToken,
	readStyle,
	readToken,
	releaseMedia,
	render,
	stageMedia,
} from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import {
	DRAG_EDGES,
	adoptSheet,
	buildDragCells,
	readAtPlacement,
	readDragItem,
	readPlacement,
	visitDragCells,
} from '../../../setupStyles.js'

const teardown = createTeardown()
afterEach(() => teardown.destroy())

const ACTIVE = CLASS_NAMES.bootstrap.composables.active
const NUMBERED = CLASS_NAMES.bootstrap.components.list.group.numbered

describe('sortable composables', () => {
	it('writes the drag composable partial in one composables block, beside a planted bootstrap control', () => {
		const control = partial.replace('@layer composables', '@layer bootstrap')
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
			{
				blocks: [{ keyword: '@layer', name: 'composables', layer: undefined }],
				layers: ['composables'],
			},
			{
				blocks: [{ keyword: '@layer', name: 'bootstrap', layer: undefined }],
				layers: ['bootstrap'],
			},
		])
	})

	it('draws the line on the named edge of every list-group variant without moving the item', async () => {
		const sheets = [bootstrap, styles].map((text) => adoptSheet(text))
		for (const adopted of sheets) teardown.add(() => adopted.release())
		const cells = buildDragCells(requireValue(sheets[0]).sheet)
		const size = `${2 * Number.parseFloat(readRootToken('--bs-border-width'))}px`
		const readings: Array<{
			readonly label: string
			readonly row: boolean
			readonly widths: readonly string[]
			readonly color: boolean
			readonly events: string
			readonly kept: boolean
			readonly marker: string
			readonly radii: readonly string[]
			readonly stack: readonly number[]
		}> = []
		await visitDragCells(cells, (host, cell) => {
			const item = requireValue(host.lastElementChild)
			const color = readToken(
				item,
				item.classList.contains(ACTIVE)
					? '--bs-list-group-active-color'
					: '--bs-list-group-active-bg',
			)
			const rest = readDragItem(item)
			for (const edge of DRAG_EDGES) {
				item.setAttribute('data-vn-insert', edge)
				readings.push({
					label: `${cell.name} ${edge}`,
					row: readStyle(host, 'flex-direction') === 'row',
					widths: DRAG_EDGES.map((side) => readStyle(item, `border-${side}-width`, '::after')),
					color: matchesColor(readStyle(item, `border-${edge}-color`, '::after'), color),
					events: readStyle(item, 'pointer-events', '::after'),
					kept: JSON.stringify(readDragItem(item)) === JSON.stringify(rest),
					marker: rest.marker,
					radii: rest.radii,
					stack: [
						Number(readStyle(item, 'z-index', '::after')),
						Number(readStyle(item, 'z-index')),
					],
				})
				item.removeAttribute('data-vn-insert')
			}
		})
		expect(
			readings.map(({ label, row, widths, color, events, kept }) => ({
				label,
				row,
				widths,
				color,
				events,
				kept,
			})),
		).toEqual(
			cells.flatMap((cell) =>
				DRAG_EDGES.map((edge) => ({
					label: `${cell.name} ${edge}`,
					row: cell.row,
					widths: DRAG_EDGES.map((side) => (side === edge ? size : '0px')),
					color: true,
					events: 'none',
					kept: true,
				})),
			),
		)
		expect(
			new Set(
				readings
					.filter(({ label }) => label.startsWith(`${NUMBERED} `))
					.map(({ marker }) => marker === 'none'),
			),
		).toEqual(new Set([false]))
		const plain = requireValue(readings.find(({ label }) => label === 'plain light bottom'))
		expect(plain.radii.slice(2).map((radius) => radius === '0px')).toEqual([false, false])
		const raised = requireValue(readings.find(({ label }) => label === `${ACTIVE} light top`))
		expect(requireValue(raised.stack[0])).toBeGreaterThan(requireValue(raised.stack[1]))
	})

	it('moves the item when a control draws the line with the item border', async () => {
		const control = styles.replace(
			/\[data-vn-insert=['"]?top['"]?\]::after/u,
			'[data-vn-insert=top]',
		)
		expect(control).not.toBe(styles)
		const sheets = [bootstrap, control].map((text) => adoptSheet(text))
		for (const adopted of sheets) teardown.add(() => adopted.release())
		const cells = buildDragCells(requireValue(sheets[0]).sheet)
		const readings: boolean[] = []
		await visitDragCells(
			cells.filter(({ name }) => name === 'plain light'),
			(host) => {
				const item = requireValue(host.lastElementChild)
				const rest = readDragItem(item)
				item.setAttribute('data-vn-insert', 'top')
				readings.push(JSON.stringify(readDragItem(item)) === JSON.stringify(rest))
			},
		)
		expect(readings).toEqual([false])
	})

	it('changes the numbered marker when a control draws the line on ::before', async () => {
		const control = styles.replaceAll('::after', '::before')
		expect(control).not.toBe(styles)
		const sheets = [bootstrap, control].map((text) => adoptSheet(text))
		for (const adopted of sheets) teardown.add(() => adopted.release())
		const cells = buildDragCells(requireValue(sheets[0]).sheet)
		const readings: boolean[] = []
		await visitDragCells(
			cells.filter(({ name }) => name === `${NUMBERED} light`),
			(host) => {
				const item = requireValue(host.lastElementChild)
				const marker = readDragItem(item).marker
				item.setAttribute('data-vn-insert', 'top')
				readings.push(readDragItem(item).marker === marker)
			},
		)
		expect(readings).toEqual([false])
	})

	it('dims the dragged item through the transition mixin, stops it under reduced motion, and yields to an author opacity utility', async () => {
		teardown.add(() => releaseMedia())
		const sheets = [bootstrap, styles].map((text) => adoptSheet(text))
		for (const adopted of sheets) teardown.add(() => adopted.release())
		const cell = requireValue(buildDragCells(requireValue(sheets[0]).sheet)[0])
		const fixture = render(cell.markup)
		teardown.add(() => fixture.remove())
		const host = requireValue(fixture.querySelector('ul'))
		const source = requireValue(host.firstElementChild)
		await stageMedia({ motion: true })
		source.setAttribute('data-vn-dragging', '')
		expect(
			['transition-property', 'transition-duration'].map((property) => readStyle(source, property)),
		).toEqual(['opacity', '0.15s'])
		source.removeAttribute('data-vn-dragging')
		await stageMedia({ motion: false })
		source.setAttribute('data-vn-dragging', '')
		expect(readStyle(source, 'transition-duration')).toBe('0s')
		expect(readStyle(source, 'opacity')).toBe(readToken(host, '--vn-drag-opacity'))
		source.classList.add(CLASS_NAMES.bootstrap.utilities.opacity['25'])
		expect(readStyle(source, 'opacity')).toBe('0.25')
	})

	it('keeps the line in the system highlight under forced colors, where a box-shadow line vanishes', async () => {
		teardown.add(() => releaseMedia())
		const control = styles.replaceAll(
			/border-(top|right|bottom|left)-width:\s*var\(--vn-drag-size\)/gu,
			'box-shadow: 0 0 0 var(--vn-drag-size) currentcolor',
		)
		expect(control).not.toBe(styles)
		const bootstrapSheet = adoptSheet(bootstrap)
		teardown.add(() => bootstrapSheet.release())
		const size = `${2 * Number.parseFloat(readRootToken('--bs-border-width'))}px`
		const cells = buildDragCells(bootstrapSheet.sheet).filter(({ name }) =>
			['plain light', `${ACTIVE} light`].includes(name),
		)
		const readings: string[][] = []
		const shadowed = adoptSheet(control)
		teardown.add(() => shadowed.release())
		for (const forced of [false, true]) {
			await stageMedia({ forced })
			await visitDragCells(cells, (host) => {
				const item = requireValue(host.lastElementChild)
				item.setAttribute('data-vn-insert', 'top')
				readings.push([
					readStyle(item, 'border-top-width', '::after'),
					readStyle(item, 'box-shadow', '::after') === 'none' ? 'none' : 'shadow',
				])
			})
		}
		expect(readings).toEqual([
			['0px', 'shadow'],
			['0px', 'shadow'],
			['0px', 'none'],
			['0px', 'none'],
		])
		shadowed.release()
		const painted = adoptSheet(styles)
		teardown.add(() => painted.release())
		// A probe element forces any color but a system one, so computed strings parse without a probe.
		const highlight = requireValue(parseCSSColor('Highlight'))
		const lines: unknown[] = []
		await visitDragCells(cells, (host, cell) => {
			const item = requireValue(host.lastElementChild)
			for (const edge of DRAG_EDGES) {
				item.setAttribute('data-vn-insert', edge)
				lines.push([
					`${cell.name} ${edge}`,
					readStyle(item, `border-${edge}-width`, '::after'),
					matchesColor(
						requireValue(parseColor(readStyle(item, `border-${edge}-color`, '::after'))),
						highlight,
					),
				])
			}
		})
		expect(cells).toHaveLength(2)
		expect(lines).toEqual(
			cells.flatMap(({ name }) => DRAG_EDGES.map((edge) => [`${name} ${edge}`, size, true])),
		)
	})

	it('tints the over host and outlines an empty one, in the system highlight under forced colors', async () => {
		teardown.add(() => releaseMedia())
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			'<ul class="list-group" data-vn-drag aria-label="Dispatch priorities"><li class="list-group-item">Review orders</li></ul><ul class="list-group" data-vn-drag aria-label="Held parcels"></ul>',
		)
		teardown.add(() => fixture.remove())
		const full = requireValue(fixture.firstElementChild)
		const empty = requireValue(fixture.lastElementChild)
		const size = `${2 * Number.parseFloat(readRootToken('--bs-border-width'))}px`
		const rest = readStyle(full, 'background-color')
		for (const host of [full, empty]) host.setAttribute('data-vn-over', '')
		const tint = parseCSSColor(
			`color-mix(in oklab, ${readToken(full, '--bs-list-group-active-bg')} 15%, transparent)`,
		)
		expect(matchesColor(readStyle(full, 'background-color'), requireValue(tint))).toBe(true)
		expect(readStyle(full, 'background-color')).not.toBe(rest)
		// Chromium 153 keeps the specified outline width under outline-style none, so only the style is read.
		expect([full, empty].map((host) => readStyle(host, 'outline-style'))).toEqual([
			'none',
			'dashed',
		])
		expect(readStyle(empty, 'outline-width')).toBe(size)
		await stageMedia({ forced: true })
		expect(
			matchesColor(
				requireValue(parseColor(readStyle(empty, 'outline-color'))),
				requireValue(parseCSSColor('Highlight')),
			),
		).toBe(true)
	})
})

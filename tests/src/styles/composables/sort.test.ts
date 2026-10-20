import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import partial from '../../../../src/styles/composables/_sort.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import {
	adoptSheet,
	readContrast,
	readRootToken,
	readStyle,
	releaseMedia,
	render,
	stageMedia,
} from '@orkestrel/test/browser'
import { page } from 'vitest/browser'
import { afterEach, describe, expect, it } from 'vitest'
import {
	SORT_VALUES,
	buildSortTable,
	readAtPlacement,
	readPlacement,
	readSortMark,
} from '../../../setupStyles.js'

const teardown = createTeardown()
afterEach(() => teardown.destroy())

describe('sort composables', () => {
	it('writes the sort composable partial in one composables block, beside a planted bootstrap control', () => {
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

	it('points the mark up for ascending and down for descending in the button text color, and draws a quiet both-ways cue for other states', () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const stroke = `${2 * Number.parseFloat(readRootToken('--bs-border-width'))}px`
		const readings: unknown[] = []
		const contrasts: number[] = []
		for (const theme of ['light', 'dark']) {
			const fixture = render(buildSortTable(theme))
			try {
				const header = requireValue(fixture.querySelector('th'))
				const button = requireValue(header.querySelector('button'))
				for (const value of [undefined, ...SORT_VALUES]) {
					if (value === undefined) header.removeAttribute('aria-sort')
					else header.setAttribute('aria-sort', value)
					const { content, ...mark } = readSortMark(button)
					readings.push([
						`${theme} ${value ?? 'absent'}`,
						{ generated: content !== 'none', ...mark },
					])
				}
				contrasts.push(readContrast(button))
			} finally {
				fixture.remove()
			}
		}
		const resting = {
			generated: true,
			widths: [stroke, '0px', stroke, '0px'],
			current: false,
			vertex: undefined,
		}
		const drawn = { generated: true, widths: ['0px', stroke, stroke, '0px'], current: true }
		expect(readings).toEqual(
			['light', 'dark'].flatMap((theme) => [
				[`${theme} absent`, resting],
				[`${theme} ascending`, { ...drawn, vertex: 'up' }],
				[`${theme} descending`, { ...drawn, vertex: 'down' }],
				[`${theme} none`, resting],
				[`${theme} other`, resting],
			]),
		)
		// WCAG 2.2 success criterion 1.4.11 sets 3:1 for a graphical object against its background.
		for (const contrast of contrasts) expect(contrast).toBeGreaterThanOrEqual(3)
	})

	it('keeps the column name as the button accessible name in every sort state, beside a planted glyph control', () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(buildSortTable('light'))
		teardown.add(() => fixture.remove())
		const header = requireValue(fixture.querySelectorAll('th')[2])
		const button = requireValue(header.querySelector('button'))
		const named: boolean[] = []
		for (const value of [undefined, ...SORT_VALUES]) {
			if (value === undefined) header.removeAttribute('aria-sort')
			else header.setAttribute('aria-sort', value)
			named.push(
				page.getByRole('button', { name: 'Parcels', exact: true }).elements().includes(button),
			)
		}
		expect(named).toEqual([true, true, true, true, true])
		const glyph = adoptSheet("[data-vn-table] th[aria-sort] > button::after { content: '\\25B2' }")
		teardown.add(() => glyph.release())
		header.setAttribute('aria-sort', 'ascending')
		expect(readStyle(button, 'content', '::after')).toBe('"▲"')
		expect(
			page.getByRole('button', { name: 'Parcels', exact: true }).elements().includes(button),
		).toBe(false)
	})

	it('keeps the mark in the button text color under forced colors, where a box-shadow mark vanishes', async () => {
		teardown.add(() => releaseMedia())
		for (const text of [
			bootstrap,
			styles,
			"[data-vn-table] th[aria-sort] > button::before { content: ''; box-shadow: 0 0 0 2px currentcolor }",
		]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const stroke = `${2 * Number.parseFloat(readRootToken('--bs-border-width'))}px`
		const fixture = render(buildSortTable('light'))
		teardown.add(() => fixture.remove())
		const header = requireValue(fixture.querySelector('th'))
		const button = requireValue(header.querySelector('button'))
		const readings: unknown[] = []
		for (const forced of [false, true]) {
			await stageMedia({ forced })
			for (const value of ['ascending', 'descending']) {
				header.setAttribute('aria-sort', value)
				const { content, ...mark } = readSortMark(button)
				readings.push([
					forced,
					{ generated: content !== 'none', ...mark },
					readStyle(button, 'box-shadow', '::before') === 'none' ? 'none' : 'shadow',
				])
			}
		}
		const drawn = { generated: true, widths: ['0px', stroke, stroke, '0px'], current: true }
		expect(readings).toEqual(
			[false, true].flatMap((forced) => [
				[forced, { ...drawn, vertex: 'up' }, forced ? 'none' : 'shadow'],
				[forced, { ...drawn, vertex: 'down' }, forced ? 'none' : 'shadow'],
			]),
		)
	})

	it('keeps a sorted name and its mark on one line in a column sized to its content, beside a planted wrapping control', () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(`<div style="inline-size: 0">${buildSortTable('light')}</div>`)
		teardown.add(() => fixture.remove())
		const header = requireValue(fixture.querySelectorAll('th')[2])
		const button = requireValue(header.querySelector('button'))
		const rest = button.getBoundingClientRect()
		const boxes: Array<readonly [boolean, boolean]> = []
		for (const value of ['ascending', 'descending']) {
			header.setAttribute('aria-sort', value)
			const { width, height } = button.getBoundingClientRect()
			boxes.push([width === rest.width, height === rest.height])
		}
		expect(boxes).toEqual([
			[true, true],
			[true, true],
		])
		const wrapping = adoptSheet('[data-vn-table] th > button { white-space: normal }')
		teardown.add(() => wrapping.release())
		expect(button.getBoundingClientRect().height).toBeGreaterThan(rest.height)
	})
})

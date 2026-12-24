import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import themes from '../../../../dist/src/styles/themes/index.css?raw'
import partial from '../../../../src/styles/composables/_resizer.scss?inline'
import { createTeardown } from '@orkestrel/test'
import {
	adoptSheet,
	matchesColor,
	parseCSSColor,
	parseColor,
	pressKeys,
	readColorContrast,
	readStyle,
	readToken,
	releaseMedia,
	releasePointer,
	stageMedia,
} from '@orkestrel/test/browser'
import { afterEach, describe, expect, it } from 'vitest'
import { userEvent } from 'vitest/browser'
import { CONTRAST_LOOKS, matchesRingShadow, renderResizerLook } from '../../../setupBrowser.js'
import { readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()
describe('resizer composables', () => {
	afterEach(() => teardown.destroy())

	it('places separator chrome in composables and scopes every selector to the resizable table', () => {
		const adopted = adoptSheet(partial)
		teardown.add(() => adopted.release())
		expect(readAtPlacement(adopted.sheet)).toContainEqual({
			keyword: '@layer',
			name: 'composables',
			layer: undefined,
		})
		const placement = readPlacement(adopted.sheet)
		expect(placement.length).toBeGreaterThan(0)
		expect(
			placement.every(
				({ layer, selector }) =>
					layer === 'composables' &&
					selector.split(',').every((part) => part.trim().startsWith('[data-vn-resizer]')),
			),
		).toBe(true)
	})

	it('draws a quiet divider on the column edge at rest and a thick primary emphasis divider on hover and while resizing, in four looks', async () => {
		for (const text of [bootstrap, styles, themes]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		for (const look of CONTRAST_LOOKS) {
			const { fixture, cell, separator } = renderResizerLook(look)
			teardown.add(() => fixture.remove())
			const label = look.name
			expect(readStyle(separator, 'cursor'), `${label}`).toBe('col-resize')
			// The divider sits on the cell's trailing edge and covers the middle of the header row.
			const box = separator.getBoundingClientRect()
			expect(readStyle(separator, 'left', '::after'), `${label}`).toBe(`${String(box.width / 2)}px`)
			expect(
				Number.parseFloat(readStyle(separator, 'height', '::after')) / box.height,
				`${label}`,
			).toBeCloseTo(0.4, 1)
			expect(box.left + box.width / 2, `${label}`).toBeCloseTo(
				cell.getBoundingClientRect().right,
				0,
			)
			const rest = readStyle(separator, 'border-left-color', '::after')
			expect(readStyle(separator, 'border-left-width', '::after'), `${label}`).toBe('1px')
			expect(matchesColor(rest, readToken(separator, '--bs-secondary-color')), `${label}`).toBe(
				true,
			)
			expect(readColorContrast(separator, rest), `${label}`).toBeGreaterThanOrEqual(3)
			try {
				await userEvent.hover(separator)
				const hovered = readStyle(separator, 'border-left-color', '::after')
				expect(readStyle(separator, 'border-left-width', '::after'), `${label}`).toBe('3px')
				expect(
					matchesColor(hovered, readToken(separator, '--bs-primary-text-emphasis')),
					`${label}`,
				).toBe(true)
				expect(readColorContrast(separator, hovered), `${label}`).toBeGreaterThanOrEqual(3)
			} finally {
				await releasePointer()
			}
			expect(readStyle(separator, 'border-left-width', '::after'), `${label}`).toBe('1px')
			separator.setAttribute('data-vn-resizing', '')
			expect(readStyle(separator, 'border-left-width', '::after'), `${label}`).toBe('3px')
			expect(
				matchesColor(
					readStyle(separator, 'border-left-color', '::after'),
					readToken(separator, '--bs-primary-text-emphasis'),
				),
				`${label}`,
			).toBe(true)
			// The thick divider stays centered on the edge: its extra width spreads to both sides.
			expect(readStyle(separator, 'margin-left', '::after'), `${label}`).toBe('-1px')
			separator.removeAttribute('data-vn-resizing')
		}
	})

	it('draws one ring around the divider alone when the separator takes keyboard focus, in four looks', async () => {
		for (const text of [bootstrap, styles, themes]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		for (const look of CONTRAST_LOOKS) {
			const { fixture, separator, start } = renderResizerLook(look)
			teardown.add(() => fixture.remove())
			const label = look.name
			start.focus()
			await pressKeys('{Tab}')
			expect(document.activeElement, `${label}`).toBe(separator)
			expect(separator.matches(':focus-visible'), `${label}`).toBe(true)
			expect(
				['outline-style', 'box-shadow'].map((property) => readStyle(separator, property)),
				`${label}`,
			).toEqual(['none', 'none'])
			// Bootstrap's ring, a shadow of the ring width in the ring color, haloes the divider as a pill.
			expect(readStyle(separator, 'outline-style', '::after'), `${label}`).toBe('none')
			const ring = readToken(separator, '--bs-focus-ring-color')
			expect(
				matchesRingShadow(readStyle(separator, 'box-shadow', '::after'), separator),
				`${label}`,
			).toBe(true)
			expect(readStyle(separator, 'border-top-left-radius', '::after'), `${label}`).toBe('800px')
			// Bootstrap's own look draws its translucent ring, which reads under 3:1, and One Half draws its opaque ring at 3:1.
			expect(readColorContrast(separator, ring) >= 3, `${label}`).toBe(look.pack)
		}
	})

	it('draws truthful disabled chrome and keeps the divider in a system color under forced colors', async () => {
		teardown.add(() => releaseMedia())
		for (const text of [bootstrap, styles, themes]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const look = CONTRAST_LOOKS[0]
		if (look === undefined) throw new Error('Missing look')
		const { fixture, table, separator, start } = renderResizerLook(look)
		teardown.add(() => fixture.remove())
		for (const owner of [table, separator]) {
			owner.setAttribute('aria-disabled', 'true')
			expect(readStyle(separator, 'cursor')).toBe('not-allowed')
			try {
				await userEvent.hover(separator)
				expect(readStyle(separator, 'border-left-width', '::after')).toBe('1px')
				expect(
					matchesColor(
						readStyle(separator, 'border-left-color', '::after'),
						readToken(separator, '--bs-tertiary-color'),
					),
				).toBe(true)
			} finally {
				await releasePointer()
			}
			owner.removeAttribute('aria-disabled')
		}
		await stageMedia({ forced: true })
		expect(parseColor(readStyle(separator, 'border-left-color', '::after'))).toEqual(
			parseCSSColor('CanvasText'),
		)
		separator.setAttribute('data-vn-resizing', '')
		expect(parseColor(readStyle(separator, 'border-left-color', '::after'))).toEqual(
			parseCSSColor('Highlight'),
		)
		separator.removeAttribute('data-vn-resizing')
		start.focus()
		await pressKeys('{Tab}')
		expect(document.activeElement).toBe(separator)
		// Forced colors drop the shadow, so the ring returns as a Highlight outline on the divider.
		expect(readStyle(separator, 'box-shadow', '::after')).toBe('none')
		expect(readStyle(separator, 'outline-style', '::after')).toBe('solid')
		expect(parseColor(readStyle(separator, 'outline-color', '::after'))).toEqual(
			parseCSSColor('Highlight'),
		)
		separator.setAttribute('aria-disabled', 'true')
		expect(parseColor(readStyle(separator, 'border-left-color', '::after'))).toEqual(
			parseCSSColor('GrayText'),
		)
	})
})

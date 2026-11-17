import partial from '../../../../src/styles/elements/_details.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import { adoptSheet, readStyle, releaseMedia, render, stageMedia } from '@orkestrel/test/browser'
import { afterEach, describe, expect, it } from 'vitest'
import { readAtPlacement, readPlacement, scanSheetRules } from '../../../setupStyles.js'

const teardown = createTeardown()
afterEach(() => teardown.destroy())

const MARKUP = '<details><summary>Departure</summary><p>North pier</p></details>'

describe('element-local details', () => {
	it('writes only zero-specificity declarations in the elements layer', () => {
		const adopted = adoptSheet(partial)
		teardown.add(() => adopted.release())
		expect(readAtPlacement(adopted.sheet)).toEqual([
			{ keyword: '@layer', name: 'elements', layer: undefined },
		])
		const placements = readPlacement(adopted.sheet)
		expect(placements.length).toBeGreaterThan(0)
		expect(placements.every(({ layer, important }) => layer === 'elements' && !important)).toBe(
			true,
		)
		const selectors = scanSheetRules(adopted.sheet).flatMap(({ rule }) =>
			rule instanceof CSSStyleRule ? [rule.selectorText] : [],
		)
		expect(selectors.length).toBeGreaterThan(0)
		for (const selector of selectors) expect(selector).toMatch(/^:where\(/u)
	})

	it('yields to an unlayered rule of equal specificity that the sheet precedes', () => {
		const override = adoptSheet(':where(summary) { cursor: text }')
		teardown.add(() => override.release())
		const adopted = adoptSheet(partial)
		teardown.add(() => adopted.release())
		const fixture = render(MARKUP)
		teardown.add(() => fixture.remove())
		const summary = requireValue(fixture.querySelector('summary'))
		expect(readStyle(summary, 'cursor')).toBe('text')
		// Control: without the override the partial's own declaration reads.
		override.release()
		expect(readStyle(summary, 'cursor')).toBe('pointer')
	})

	it('moves the content and the chevron over their transitions and holds both still under reduced motion', async () => {
		teardown.add(() => releaseMedia())
		const adopted = adoptSheet(partial)
		teardown.add(() => adopted.release())
		const fixture = render(MARKUP)
		teardown.add(() => fixture.remove())
		const details = requireValue(fixture.querySelector('details'))
		const summary = requireValue(details.querySelector('summary'))
		const readings: unknown[] = []
		for (const motion of [true, false]) {
			await stageMedia({ motion })
			readings.push([
				motion,
				getComputedStyle(details, '::details-content').transitionDuration,
				getComputedStyle(details, '::details-content').transitionProperty,
				readStyle(summary, 'transition-duration', '::before'),
				readStyle(summary, 'transition-property', '::before'),
			])
		}
		expect(readings).toEqual([
			[true, '0.35s, 0.35s', 'block-size, content-visibility', '0.2s', 'transform'],
			[false, '0s', 'none', '0s', 'none'],
		])
	})
})

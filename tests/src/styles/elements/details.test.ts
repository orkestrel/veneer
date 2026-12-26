import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import partial from '../../../../src/styles/elements/_details.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import {
	adoptSheet,
	matchesColor,
	pressKeys,
	readStyle,
	readToken,
	releaseMedia,
	render,
	stageMedia,
} from '@orkestrel/test/browser'
import { afterEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { readAtPlacement, readPlacement, scanSheetRules } from '../../../setupStyles.js'

const teardown = createTeardown()
const MARKUP = '<details><summary>Departure</summary><p>North pier</p></details>'

describe('element-local details', () => {
	afterEach(() => teardown.destroy())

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

	it.each([
		[1280, 'light'],
		[1280, 'dark'],
		[390, 'light'],
		[390, 'dark'],
	] as const)(
		'keeps the chevron wholly inside the inner edge of the focus ring of a focused summary at %s in %s',
		async (width, theme) => {
			await page.viewport(width, 800)
			teardown.add(() => page.viewport(1280, 720))
			for (const text of [bootstrap, styles]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const fixture = render(
				`<div data-bs-theme="${theme}" class="bg-body text-body p-3"><button type="button">Before</button><details><summary class="fw-semibold">Delivery instructions</summary><p class="mt-2 mb-0">Check the seal.</p></details></div>`,
			)
			teardown.add(() => fixture.remove())
			const summary = requireValue(fixture.querySelector('summary'))
			requireValue(fixture.querySelector('button')).focus()
			await pressKeys('{Tab}')
			expect(document.activeElement, 'Tab reaches the summary').toBe(summary)
			expect(summary.matches(':focus-visible'), 'the keyboard focus draws the ring').toBe(true)
			expect(readStyle(summary, 'outline-style'), 'the ring is the pack ring').toBe('solid')
			expect(
				matchesColor(
					readStyle(summary, 'outline-color'),
					readToken(summary, '--bs-focus-ring-color'),
				),
				'the ring is the pack ring color',
			).toBe(true)
			// The ring's inner edge is the summary's border box pushed out by the outline offset.
			const box = summary.getBoundingClientRect()
			const offset = Number.parseFloat(readStyle(summary, 'outline-offset'))
			const ring = {
				left: box.left - offset,
				right: box.right + offset,
				top: box.top - offset,
				bottom: box.bottom + offset,
			}
			// The chevron's box ends where the label's text begins, less its end margin: a second
			// mechanism that reads the layout rather than the pseudo-element's own declarations.
			const text = document.createRange()
			text.selectNodeContents(requireValue(summary.firstChild))
			const line = text.getBoundingClientRect()
			const side = Number.parseFloat(readStyle(summary, 'width', '::before'))
			const gap = Number.parseFloat(readStyle(summary, 'margin-inline-end', '::before'))
			const right = line.left - gap
			const left = right - side
			expect(side, 'the chevron draws a box').toBeGreaterThan(0)
			// Its turn moves its corners outward, so the extents come from the resolved transform. The
			// strokes meet at the bottom right, so the top left corner holds no ink.
			const turn = new DOMMatrix(readStyle(summary, 'transform', '::before'))
			const centerX = (left + right) / 2
			const centerY = (line.top + line.bottom) / 2
			const corners = [
				[-side / 2, side / 2],
				[side / 2, side / 2],
				[side / 2, -side / 2],
			].map(([x = 0, y = 0]) => ({
				x: centerX + turn.a * x + turn.c * y + turn.e,
				y: centerY + turn.b * x + turn.d * y + turn.f,
			}))
			const horizontal = corners.map((corner) => corner.x)
			const vertical = corners.map((corner) => corner.y)
			expect(
				Math.min(...horizontal),
				'the chevron clears the ring on the left',
			).toBeGreaterThanOrEqual(ring.left)
			expect(
				Math.max(...horizontal),
				'the chevron clears the ring on the right',
			).toBeLessThanOrEqual(ring.right)
			expect(Math.min(...vertical), 'the chevron clears the ring above').toBeGreaterThanOrEqual(
				ring.top,
			)
			expect(Math.max(...vertical), 'the chevron clears the ring below').toBeLessThanOrEqual(
				ring.bottom,
			)
			// The ring leaves the document where it was, so the clearance adds no layout.
			expect(readStyle(summary, 'outline-width')).not.toBe('0px')
		},
	)
})

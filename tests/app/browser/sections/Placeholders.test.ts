import { requireValue, waitForCondition, waitForDelay } from '@orkestrel/test'
import { clickAccessible, readContrast } from '@orkestrel/test/browser'
import { Placeholders } from '@app/browser'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { PACK_STORAGE } from '../../../../app/browser/constants.js'
import markup from '../../../../app/browser/sections/placeholders.html?raw'
import {
	COMPONENT_WAIT,
	applyPack,
	applyTheme,
	buildShowcase,
	enterShowcaseRegion,
	resetShowcase,
	resolveSpecimen,
	waitForPaint,
} from '../../../setupBrowser.js'

const VIEWPORT = Object.freeze({ width: innerWidth, height: innerHeight })
// Names the elements whose boxes hold through every state of the block.
const HELD =
	'.card, .card-body, .card-footer, .level, button, input[type="checkbox"], li, figcaption'

describe('Placeholders', () => {
	describe('loading block at 390 px', () => {
		const boxes = new Set<string>()
		const observers = new Set<MutationObserver>()

		// Records every held box of the figure at rest and at each change of the figure, so a case reads
		// the states that pass between its own steps.
		beforeEach(async () => {
			await page.viewport(1280, 844)
			await buildShowcase()
			await enterShowcaseRegion('Placeholders')
			await applyPack(false)
			await applyTheme('light')
			await page.viewport(390, 844)
			await waitForPaint()
			boxes.clear()
			const figure = resolveSpecimen('Loading block and failed block')
			const held = [...figure.querySelectorAll(HELD)]
			const observer = new MutationObserver(() => {
				const origin = figure.getBoundingClientRect()
				boxes.add(
					held
						.map((node) => node.getBoundingClientRect())
						.map((box) =>
							[box.top - origin.top, box.left - origin.left, box.width, box.height]
								.map((length) => length.toFixed(1))
								.join(' '),
						)
						.join('\n'),
				)
			})
			observer.observe(figure, { attributes: true, childList: true, subtree: true })
			observers.add(observer)
			figure.setAttribute('data-observed', '')
			await waitForPaint()
		})

		afterEach(async () => {
			for (const observer of observers) observer.disconnect()
			observers.clear()
			localStorage.removeItem(PACK_STORAGE)
			await resetShowcase(VIEWPORT)
		})

		it('keeps the block box while it loads, fills, and fails, and hands the focus of Retry to the button that stays', async () => {
			const figure = resolveSpecimen('Loading block and failed block')
			const block = requireValue(figure.querySelector<HTMLElement>('[role="region"]'))
			const load = requireValue(figure.querySelector<HTMLElement>('[data-placeholders-load]'))
			const height = block.getBoundingClientRect().height
			expect(block.innerText).toContain('Northline Freight')

			await clickAccessible('switch', 'Take the server offline')
			await clickAccessible('button', 'Reload')
			expect(block.getAttribute('aria-busy')).toBe('true')
			expect(block.innerText.trim()).toBe('Loading the carrier rates.')
			await waitForCondition(
				'the block fails',
				() => block.getAttribute('aria-busy') === 'false',
				COMPONENT_WAIT,
			)
			const alert = requireValue(block.querySelector('[role="alert"]'))
			expect(block.innerText).toContain('The rate server is offline.')
			expect(block.innerText).not.toContain('Northline Freight')
			await waitForPaint()
			expect(readContrast(alert)).toBeGreaterThan(4.5)

			await clickAccessible('switch', 'Take the server offline')
			await clickAccessible('button', 'Retry')
			expect(block.getAttribute('aria-busy')).toBe('true')
			expect(document.activeElement).toBe(load)
			await waitForCondition(
				'the block fills',
				() => block.getAttribute('aria-busy') === 'false',
				COMPONENT_WAIT,
			)
			expect(block.innerText).toContain('Northline Freight')
			expect(document.activeElement).toBe(load)
			expect(block.getBoundingClientRect().height).toBe(height)
			expect([...boxes]).toHaveLength(1)
			// Control: a block without its reservation shrinks to the filled pane, and the record reads it.
			requireValue(block.querySelector('.level')).classList.remove('level')
			await waitForPaint()
			expect([...boxes]).toHaveLength(2)
		})
	})

	it('starts nothing until a press and drops the load in progress on destroy', async () => {
		const host = document.createElement('div')
		host.innerHTML = markup
		document.body.append(host)
		const before = host.innerHTML
		const placeholders = new Placeholders(host)
		try {
			expect(placeholders.element).toBe(host)
			expect(host.innerHTML).toBe(before)
			const load = requireValue(host.querySelector<HTMLElement>('[data-placeholders-load]'))
			load.click()
			expect(load.getAttribute('aria-disabled')).toBe('true')
			placeholders.destroy()
			placeholders.destroy()
			expect(placeholders.destroyed).toBe(true)
			const held = host.innerHTML
			// The answer is due 600 ms after the press, so its absence reads past that time.
			await waitForDelay(700)
			expect(host.innerHTML).toBe(held)
		} finally {
			placeholders.destroy()
			host.remove()
		}
	})
})

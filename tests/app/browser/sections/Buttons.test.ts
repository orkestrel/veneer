import { requireValue } from '@orkestrel/test'
import { clickAccessible, render } from '@orkestrel/test/browser'
import { Buttons } from '@app/browser'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { PACK_STORAGE } from '../../../../app/browser/constants.js'
import markup from '../../../../app/browser/sections/buttons.html?raw'
import {
	applyPack,
	applyTheme,
	buildShowcase,
	enterShowcaseRegion,
	resetShowcase,
	resolveSpecimen,
	waitForPaint,
} from '../../../setupBrowser.js'

const VIEWPORT = Object.freeze({ width: innerWidth, height: innerHeight })
// Names the elements whose boxes hold through every press.
const HELD = '.card, .card-body, .card-footer, button, [role="status"], figcaption'

describe('Buttons', () => {
	describe('phone actions at 390 px', () => {
		const boxes = new Set<string>()
		const words: string[] = []
		const observers = new Set<MutationObserver>()

		// Records every held box of the figure and every sentence its live line speaks, at rest and at
		// each change of the figure, so a case reads the states that pass between its own steps.
		beforeEach(async () => {
			await page.viewport(1280, 844)
			await buildShowcase()
			await enterShowcaseRegion('Buttons')
			await applyPack(false)
			await applyTheme('light')
			await page.viewport(390, 844)
			await waitForPaint()
			boxes.clear()
			words.length = 0
			const figure = resolveSpecimen('Phone actions')
			const held = [...figure.querySelectorAll(HELD)]
			const line = figure.querySelector('[role="status"]')
			const observer = new MutationObserver((records) => {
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
				if (records.some((record) => record.target === line && record.type === 'childList'))
					words.push(line?.textContent ?? '')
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

		it('stacks the phone actions at 40 px or more under sm, in one row from sm, and at the stock height from md', async () => {
			const figure = resolveSpecimen('Phone actions')
			const group = requireValue(figure.querySelector('[role="group"]'))
			const actions = [...group.querySelectorAll('button')]
			expect(actions[0]?.classList.contains('btn-primary')).toBe(true)
			expect(actions.map((action) => action.getBoundingClientRect().width)).toStrictEqual(
				actions.map(() => group.getBoundingClientRect().width),
			)
			for (const action of actions)
				expect(action.getBoundingClientRect().height).toBeGreaterThanOrEqual(40)
			const tops = actions.map((action) => action.getBoundingClientRect().top)
			expect(tops).toStrictEqual([...new Set(tops)].sort((first, second) => first - second))
			await clickAccessible('button', 'Hold')
			expect(words).toStrictEqual(['Held at the dock.'])
			expect([...boxes]).toHaveLength(1)

			await page.viewport(576, 844)
			await waitForPaint()
			expect(new Set(actions.map((action) => action.getBoundingClientRect().top)).size).toBe(1)
			await page.viewport(768, 844)
			await waitForPaint()
			const stock = render('<button type="button" class="btn btn-body">Hold</button>')
			try {
				for (const action of actions)
					expect(action.getBoundingClientRect().height).toBe(
						stock.firstElementChild?.getBoundingClientRect().height,
					)
			} finally {
				stock.remove()
			}
		})
	})

	it('starts nothing until a press and answers no control after destroy', () => {
		const host = document.createElement('div')
		host.innerHTML = markup
		document.body.append(host)
		const before = host.innerHTML
		const actions = new Buttons(host)
		try {
			expect(actions.element).toBe(host)
			expect(host.innerHTML).toBe(before)
			const buttons = [...host.querySelectorAll<HTMLElement>('[data-buttons-say]')]
			const line = requireValue(host.querySelector('[role="status"]'))
			const tint = requireValue(line.parentElement).classList
			expect(tint.contains('bg-success-subtle')).toBe(false)
			requireValue(buttons[0]).click()
			expect(line.textContent).toBe('Pickup booked.')
			expect(tint.contains('bg-success-subtle')).toBe(true)
			actions.destroy()
			actions.destroy()
			expect(actions.destroyed).toBe(true)
			for (const button of buttons) button.click()
			expect(line.textContent).toBe('Pickup booked.')
		} finally {
			actions.destroy()
			host.remove()
		}
	})
})

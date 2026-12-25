import { requireValue } from '@orkestrel/test'
import { clickAccessible, pressKeys, readStyle } from '@orkestrel/test/browser'
import { Badge } from '@app/browser'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { PACK_STORAGE } from '../../../../app/browser/constants.js'
import markup from '../../../../app/browser/sections/badge.html?raw'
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
// Names the elements whose boxes hold while the count changes.
const HELD = '.card, .card-body, button, figcaption'

describe('Badge', () => {
	describe('count beside a button at 390 px', () => {
		const boxes = new Set<string>()
		const observers = new Set<MutationObserver>()

		// Records every held box of the figure at rest and at each change of the figure, so a case reads
		// the states that pass between its own steps.
		beforeEach(async () => {
			await page.viewport(1280, 844)
			await buildShowcase()
			await enterShowcaseRegion('Badge')
			await applyPack(false)
			await applyTheme('light')
			await page.viewport(390, 844)
			await waitForPaint()
			boxes.clear()
			const figure = resolveSpecimen('Count beside a button')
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

		it('counts from no badge through 9, 10, and 99+ and moves neither the button nor what stands beside it', async () => {
			const figure = resolveSpecimen('Count beside a button')
			const read = requireValue(figure.querySelector<HTMLElement>('[data-badge-read]'))
			const badge = requireValue(read.querySelector<HTMLElement>('.badge'))
			expect(readStyle(badge, 'visibility')).toBe('hidden')
			expect(page.getByRole('button', { name: 'Mark read', exact: true }).elements()).toEqual([
				read,
			])
			const next = requireValue(figure.querySelector<HTMLElement>('[data-badge-add="1"]'))
			const tens = requireValue(figure.querySelector<HTMLElement>('[data-badge-add="10"]'))
			const presses = [
				...Array.from({ length: 10 }, () => next),
				...Array.from({ length: 9 }, () => tens),
			]
			const counts: string[] = []
			for (const press of presses) {
				press.focus()
				await pressKeys('{Enter}')
				counts.push(requireValue(badge.firstElementChild?.textContent))
				expect(badge.getBoundingClientRect().right).toBeLessThanOrEqual(
					next.getBoundingClientRect().left,
				)
			}
			expect(counts.slice(0, 10)).toStrictEqual(['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'])
			expect(counts.slice(-2)).toStrictEqual(['90', '99+'])
			expect(
				page.getByRole('button', { name: 'Mark read 99+ unread notices', exact: true }).elements(),
			).toEqual([read])
			await clickAccessible('button', 'Mark read 99+ unread notices')
			expect(readStyle(badge, 'visibility')).toBe('hidden')
			expect([...boxes]).toHaveLength(1)
		})
	})

	it('starts nothing until a press and answers no control after destroy', () => {
		const host = document.createElement('div')
		host.innerHTML = markup
		document.body.append(host)
		const before = host.innerHTML
		const counts = new Badge(host)
		try {
			expect(counts.element).toBe(host)
			expect(host.innerHTML).toBe(before)
			const buttons = [...host.querySelectorAll<HTMLElement>('#badge-button-count button')]
			const count = requireValue(host.querySelector<HTMLElement>('[data-badge-count]'))
			requireValue(buttons[1]).click()
			expect(count.textContent).toBe('1 unread notice')
			counts.destroy()
			counts.destroy()
			expect(counts.destroyed).toBe(true)
			const held = host.innerHTML
			for (const button of buttons) button.click()
			expect(host.innerHTML).toBe(held)
		} finally {
			counts.destroy()
			host.remove()
		}
	})
})

import { requireValue } from '@orkestrel/test'
import { pressKeys, readContrast } from '@orkestrel/test/browser'
import { ListGroup } from '@app/browser'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { PACK_STORAGE } from '../../../../app/browser/constants.js'
import markup from '../../../../app/browser/sections/list-group.html?raw'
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
// Names the elements whose boxes hold while the open row moves. The open row's edge changes by
// contract, so its content stands for it.
const HELD =
	'.card, .card-body, .list-group, .list-group-item > span, li, [role="status"], figcaption'

describe('ListGroup', () => {
	describe('row list at 390 px', () => {
		const boxes = new Set<string>()
		const words: string[] = []
		const observers = new Set<MutationObserver>()

		// Records every held box of the figure and every sentence its live line speaks, at rest and at
		// each change of the figure, so a case reads the states that pass between its own steps.
		beforeEach(async () => {
			await page.viewport(1280, 844)
			await buildShowcase()
			await enterShowcaseRegion('List group')
			await applyPack(false)
			await applyTheme('light')
			await page.viewport(390, 844)
			await waitForPaint()
			boxes.clear()
			words.length = 0
			const figure = resolveSpecimen('Row list')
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

		it('moves the active class and aria-current to the pressed row and holds every row in place', async () => {
			const rows = [...resolveSpecimen('Row list').querySelectorAll('button')]
			expect(rows.map((row) => row.getAttribute('aria-current'))).toStrictEqual([
				'true',
				null,
				null,
			])
			for (const [index, detail] of [
				[2, 'HB-2063 reaches Bergen on 2027-01-19.'],
				[1, 'HB-2057 reaches Lisbon on 2027-01-16.'],
			] as const) {
				requireValue(rows[index]).focus()
				await pressKeys('{Enter}')
				expect(rows.map((row) => row.classList.contains('active'))).toStrictEqual(
					rows.map((_, position) => position === index),
				)
				expect(rows.map((row) => row.getAttribute('aria-current') === 'true')).toStrictEqual(
					rows.map((_, position) => position === index),
				)
				expect(document.activeElement).toBe(rows[index])
				await waitForPaint()
				expect(readContrast(requireValue(rows[index]?.querySelector('.small')))).toBeGreaterThan(
					4.5,
				)
				expect(words.at(-1)).toBe(detail)
			}
			expect([...boxes]).toHaveLength(1)
		})
	})

	it('starts nothing until a press and answers no row after destroy', () => {
		const host = document.createElement('div')
		host.innerHTML = markup
		document.body.append(host)
		const before = host.innerHTML
		const lists = new ListGroup(host)
		try {
			expect(lists.element).toBe(host)
			expect(host.innerHTML).toBe(before)
			const rows = [...host.querySelectorAll<HTMLElement>('#list-group-row-list button')]
			requireValue(rows[1]).click()
			expect(rows.map((row) => row.classList.contains('active'))).toStrictEqual([
				false,
				true,
				false,
			])
			lists.destroy()
			lists.destroy()
			expect(lists.destroyed).toBe(true)
			const held = host.innerHTML
			for (const row of rows) row.click()
			expect(host.innerHTML).toBe(held)
		} finally {
			lists.destroy()
			host.remove()
		}
	})
})

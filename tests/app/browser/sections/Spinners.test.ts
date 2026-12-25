import { requireValue, waitForCondition } from '@orkestrel/test'
import { clickAccessible, readContrast } from '@orkestrel/test/browser'
import { Spinners } from '@app/browser'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { PACK_STORAGE } from '../../../../app/browser/constants.js'
import markup from '../../../../app/browser/sections/spinners.html?raw'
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
// Names the elements whose boxes hold through every state of the work.
const HELD =
	'.card, .card-body, .card-footer, .level, button, input[type="checkbox"], li, time, [data-tone]:not(.badge), [role="status"], figcaption'

describe('Spinners', () => {
	describe('working line at 390 px', () => {
		const boxes = new Set<string>()
		const words: string[] = []
		const observers = new Set<MutationObserver>()

		// Records every held box of the figure and every sentence its live line speaks, at rest and at
		// each change of the figure, so a case reads the phases that pass between its own steps.
		beforeEach(async () => {
			await page.viewport(1280, 844)
			await buildShowcase()
			await enterShowcaseRegion('Spinners')
			await applyPack(false)
			await applyTheme('light')
			await page.viewport(390, 844)
			await waitForPaint()
			boxes.clear()
			words.length = 0
			const figure = resolveSpecimen('Working line')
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

		it('speaks one word for each phase and one sentence for each ending, and moves nothing through a done, a stopped, and a failed check', async () => {
			const figure = resolveSpecimen('Working line')
			const run = requireValue(figure.querySelector<HTMLElement>('[data-spinners-run]'))
			const badges = [...figure.querySelectorAll<HTMLElement>('[data-spinners-phase] .badge')]
			const count = requireValue(figure.querySelector('[data-spinners-count]'))
			const time = requireValue(figure.querySelector('time'))
			expect(count.closest('[role="status"]')).toBeNull()
			expect(time.closest('[role="status"]')).toBeNull()

			await clickAccessible('button', 'Run')
			expect(run.innerText).toBe('Stop')
			expect(figure.querySelectorAll('.spinner-border-sm')).toHaveLength(1)
			expect(badges.map((badge) => badge.textContent)).toStrictEqual([
				'Working',
				'Waiting',
				'Waiting',
				'Waiting',
			])
			await waitForCondition('the check ends', () => run.innerText === 'Run', {
				budget: 5000,
			})
			expect(words.splice(0)).toStrictEqual([
				'Reading',
				'Matching',
				'Comparing',
				'Totaling',
				'Done. 12 checks passed.',
			])
			expect(count.textContent).toBe('12 of 12')
			expect(time.textContent).toBe('0:02')
			expect(badges.map((badge) => badge.textContent)).toStrictEqual([
				'Done',
				'Done',
				'Done',
				'Done',
			])
			expect(figure.querySelectorAll('.spinner-border')).toHaveLength(0)
			expect(figure.querySelectorAll('.status-dot-success')).toHaveLength(5)
			expect(document.activeElement).toBe(run)

			await clickAccessible('button', 'Run')
			await waitForCondition(
				'the second step starts',
				() => words.at(-1) === 'Matching',
				COMPONENT_WAIT,
			)
			await clickAccessible('button', 'Stop')
			expect(words.splice(0)).toStrictEqual([
				'Reading',
				'Matching',
				expect.stringMatching(/^Stopped\. [7-9] checks not run\.$/u),
			])
			expect(badges.map((badge) => badge.textContent)).toStrictEqual([
				'Done',
				'Stopped',
				'Skipped',
				'Skipped',
			])

			await clickAccessible('switch', 'Include an invoice with no rate')
			await clickAccessible('button', 'Run')
			await waitForCondition('the check fails', () => run.innerText === 'Run', {
				budget: 5000,
			})
			expect(words.splice(0)).toStrictEqual([
				'Reading',
				'Matching',
				'Comparing',
				'Failed. INV-3084 has no rate.',
			])
			expect(badges.map((badge) => badge.textContent)).toStrictEqual([
				'Done',
				'Done',
				'Failed',
				'Skipped',
			])
			await waitForPaint()
			for (const badge of badges) expect(readContrast(badge)).toBeGreaterThan(4.5)
			expect([...boxes]).toHaveLength(1)
		})
	})

	it('starts nothing until a press and stops the work in progress on destroy', async () => {
		const host = document.createElement('div')
		host.innerHTML = markup
		document.body.append(host)
		const before = host.innerHTML
		const spinners = new Spinners(host)
		try {
			expect(spinners.element).toBe(host)
			expect(host.innerHTML).toBe(before)
			const run = requireValue(host.querySelector<HTMLElement>('[data-spinners-run]'))
			const count = requireValue(host.querySelector<HTMLElement>('[data-spinners-count]'))
			run.click()
			await waitForCondition('the check counts', () => count.dataset.spinnersCount === '1')
			spinners.destroy()
			spinners.destroy()
			expect(spinners.destroyed).toBe(true)
			const held = count.dataset.spinnersCount
			run.click()
			await waitForPaint()
			expect(count.dataset.spinnersCount).toBe(held)
		} finally {
			spinners.destroy()
			host.remove()
		}
	})
})

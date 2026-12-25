import { requireValue, waitForCondition, waitForDelay } from '@orkestrel/test'
import { clickAccessible, readStyle, typeInput } from '@orkestrel/test/browser'
import { ButtonStates } from '@app/browser'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { PACK_STORAGE } from '../../../../app/browser/constants.js'
import markup from '../../../../app/browser/sections/button-states.html?raw'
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
// Names the elements whose boxes hold through every state of the save.
const HELD =
	'.card, .card-body, .card-footer, .form-control, .level, button, [data-tone], [role="status"], figcaption'

describe('ButtonStates', () => {
	describe('button to receipt at 390 px', () => {
		const boxes = new Set<string>()
		const words: string[] = []
		const observers = new Set<MutationObserver>()

		// Records every held box of the figure and every sentence its live line speaks, at rest and at
		// each change of the figure, so a case reads the states that pass between its own steps.
		beforeEach(async () => {
			await page.viewport(1280, 844)
			await buildShowcase()
			await enterShowcaseRegion('Button states')
			await applyPack(false)
			await applyTheme('light')
			await page.viewport(390, 844)
			await waitForPaint()
			boxes.clear()
			words.length = 0
			const figure = resolveSpecimen('Button to receipt')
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

		it('holds the save button through Saving, writes a receipt with Undo, and gives the reason of a refused rate in the same line', async () => {
			const figure = resolveSpecimen('Button to receipt')
			const input = requireValue(figure.querySelector('input'))
			const save = requireValue(figure.querySelector<HTMLElement>('[type="submit"]'))
			const undo = requireValue(figure.querySelector<HTMLElement>('[data-button-states-undo]'))
			expect(readStyle(undo, 'visibility')).toBe('hidden')
			typeInput(input, '151.5')
			const press = page.elementLocator(figure).getByRole('button', { name: 'Save', exact: true })
			await press.click()
			expect(save.innerText.trim()).toBe('Saving')
			expect(save.getAttribute('aria-disabled')).toBe('true')
			await waitForCondition(
				'the rate is saved',
				() => save.innerText.trim() === 'Save',
				COMPONENT_WAIT,
			)
			expect(words.at(-1)).toMatch(/^Saved 151\.50 at \d\d:\d\d\.$/u)
			expect(input.value).toBe('151.50')

			await clickAccessible('button', 'Undo')
			expect(input.value).toBe('148.00')
			expect(words.at(-1)).toBe('Undone. The rate is 148.00.')
			expect(document.activeElement).toBe(save)
			expect(readStyle(undo, 'visibility')).toBe('hidden')

			for (const [value, text] of [
				['212', 'Not saved. The limit is 200.00.'],
				['', 'Not saved. Enter a rate.'],
			] as const) {
				typeInput(input, value)
				await press.click()
				await waitForCondition('the rate is refused', () => words.at(-1) === text, COMPONENT_WAIT)
				expect(save.getAttribute('aria-disabled')).toBe('false')
				expect(input.getAttribute('aria-invalid')).toBe('true')
				expect(readStyle(undo, 'visibility')).toBe('hidden')
			}
			expect([...boxes]).toHaveLength(1)
		})

		it('saves a decimal rate with at most two decimal places and refuses every other text with a reason, in a line that holds its box', async () => {
			const figure = resolveSpecimen('Button to receipt')
			const input = requireValue(figure.querySelector('input'))
			const save = requireValue(figure.querySelector<HTMLElement>('[type="submit"]'))
			const press = page.elementLocator(figure).getByRole('button', { name: 'Save', exact: true })
			const outcomes: Array<readonly [string, string | undefined, string]> = []
			const typed = ['0x10', '0.001', '199.999', '1e2', 'forty', '0.00', '199.99', '150', '.5']
			for (const text of typed) {
				typeInput(input, text)
				await press.click()
				await waitForCondition(
					`the save of ${text} settles`,
					() => save.getAttribute('aria-disabled') === 'false',
					COMPONENT_WAIT,
				)
				outcomes.push([text, words.at(-1)?.replace(/ at .+$/u, ''), input.value])
			}
			expect(outcomes).toStrictEqual([
				['0x10', 'Not saved. Enter it as 148.50.', '0x10'],
				['0.001', 'Not saved. Enter it as 148.50.', '0.001'],
				['199.999', 'Not saved. Enter it as 148.50.', '199.999'],
				['1e2', 'Not saved. Enter it as 148.50.', '1e2'],
				['forty', 'Not saved. Enter it as 148.50.', 'forty'],
				['0.00', 'Not saved. Enter a rate.', '0.00'],
				['199.99', 'Saved 199.99', '199.99'],
				['150', 'Saved 150.00', '150.00'],
				['.5', 'Saved 0.50', '0.50'],
			])
			expect([...boxes]).toHaveLength(1)
		}, 30_000)
	})

	it('starts nothing until a press and drops the save in progress on destroy', async () => {
		const host = document.createElement('div')
		host.innerHTML = markup
		document.body.append(host)
		const before = host.innerHTML
		const states = new ButtonStates(host)
		try {
			expect(states.element).toBe(host)
			expect(host.innerHTML).toBe(before)
			const save = requireValue(host.querySelector<HTMLElement>('[type="submit"]'))
			save.click()
			expect(save.getAttribute('aria-disabled')).toBe('true')
			states.destroy()
			states.destroy()
			expect(states.destroyed).toBe(true)
			const held = host.innerHTML
			// The answer is due 600 ms after the press, so its absence reads past that time.
			await waitForDelay(700)
			expect(host.innerHTML).toBe(held)
		} finally {
			states.destroy()
			host.remove()
		}
	})
})

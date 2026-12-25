import { requireValue, waitForCondition, waitForDelay } from '@orkestrel/test'
import { clickAccessible, readContrast, typeInput } from '@orkestrel/test/browser'
import { FormState } from '@app/browser'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { PACK_STORAGE } from '../../../../app/browser/constants.js'
import markup from '../../../../app/browser/sections/form-state.html?raw'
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
	'.card, .card-body, .card-footer, .form-control, button, [data-tone], [role="status"], figcaption'

describe('FormState', () => {
	describe('save state in words at 390 px', () => {
		const boxes = new Set<string>()
		const words: string[] = []
		const observers = new Set<MutationObserver>()

		// Records every held box of the figure and every sentence its live line speaks, at rest and at
		// each change of the figure, so a case reads the states that pass between its own steps.
		beforeEach(async () => {
			await page.viewport(1280, 844)
			await buildShowcase()
			await enterShowcaseRegion('Form state')
			await applyPack(false)
			await applyTheme('light')
			await page.viewport(390, 844)
			await waitForPaint()
			boxes.clear()
			words.length = 0
			const figure = resolveSpecimen('Save state in words')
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

		it('names every save state in words, glyph, and tint beside the heading and moves nothing', async () => {
			const figure = resolveSpecimen('Save state in words')
			const line = requireValue(figure.querySelector<HTMLElement>('[data-tone]'))
			const input = requireValue(figure.querySelector('input'))
			expect(line.innerText.trim()).toBe('Saved at 09:40')
			await clickAccessible('button', 'Depot')
			expect(input.value).toBe('Depot 2, Lisbon')
			const save = page.elementLocator(figure).getByRole('button', { name: 'Save', exact: true })
			await save.click()
			await waitForCondition('the address is saved', () => words.length === 3, COMPONENT_WAIT)
			typeInput(input, '')
			await save.click()
			await waitForCondition('the address is refused', () => words.length === 6, COMPONENT_WAIT)
			expect(words).toStrictEqual([
				'Unsaved changes',
				'Saving',
				expect.stringMatching(/^Saved at \d\d:\d\d$/u),
				'Unsaved changes',
				'Saving',
				'Not saved. Enter an address.',
			])
			await waitForPaint()
			expect(line.classList.contains('bg-danger-subtle')).toBe(true)
			expect(line.firstElementChild?.classList.contains('status-dot-danger')).toBe(true)
			expect(readContrast(line)).toBeGreaterThan(4.5)
			expect([...boxes]).toHaveLength(1)
		})
	})

	it('starts nothing until a press and drops the save in progress on destroy', async () => {
		const host = document.createElement('div')
		host.innerHTML = markup
		document.body.append(host)
		const before = host.innerHTML
		const forms = new FormState(host)
		try {
			expect(forms.element).toBe(host)
			expect(host.innerHTML).toBe(before)
			const line = requireValue(host.querySelector('[data-form-state-address] [role="status"]'))
			requireValue(
				host.querySelector<HTMLElement>('[data-form-state-address] [type="submit"]'),
			).click()
			expect(line.textContent).toBe('Saving')
			forms.destroy()
			forms.destroy()
			expect(forms.destroyed).toBe(true)
			const held = host.innerHTML
			// The answer is due 600 ms after the press, so its absence reads past that time.
			await waitForDelay(700)
			expect(host.innerHTML).toBe(held)
		} finally {
			forms.destroy()
			host.remove()
		}
	})
})

import { requireValue } from '@orkestrel/test'
import {
	clickAccessible,
	matchesColor,
	pressKeys,
	readStyle,
	readToken,
} from '@orkestrel/test/browser'
import { InputGroup } from '@app/browser'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { PACK_STORAGE } from '../../../../app/browser/constants.js'
import markup from '../../../../app/browser/sections/input-group.html?raw'
import {
	applyPack,
	applyTheme,
	buildShowcase,
	enterShowcaseRegion,
	matchesRingShadow,
	resetShowcase,
	resolveSpecimen,
	waitForPaint,
} from '../../../setupBrowser.js'

const VIEWPORT = Object.freeze({ width: innerWidth, height: innerHeight })
// Names the elements whose boxes hold through every state of the field. The chip and the input beside
// it change by contract, so the box that holds them stands for them.
const HELD =
	'.card, .card-body, .card-footer, .form-control, button:not(.chip-remove), [role="status"], figcaption'

describe('InputGroup', () => {
	describe('compound field at 390 px', () => {
		const boxes = new Set<string>()
		const words: string[] = []
		const observers = new Set<MutationObserver>()

		// Records every held box of the figure and every sentence its live line speaks, at rest and at
		// each change of the figure, so a case reads the states that pass between its own steps.
		beforeEach(async () => {
			await page.viewport(1280, 844)
			await buildShowcase()
			await enterShowcaseRegion('Input group')
			await applyPack(false)
			await applyTheme('light')
			await page.viewport(390, 844)
			await waitForPaint()
			boxes.clear()
			words.length = 0
			const figure = resolveSpecimen('Compound field')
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

		it('rings the compound field only while its input holds focus, and removes and replaces the open parcel with no change of its box', async () => {
			const figure = resolveSpecimen('Compound field')
			const box = requireValue(figure.querySelector<HTMLElement>('.tags'))
			const input = requireValue(box.querySelector('input'))
			await waitForPaint()
			const border = readStyle(box, 'border-top-color')
			expect(readStyle(box, 'box-shadow')).toBe('none')

			input.focus()
			await waitForPaint()
			expect(matchesRingShadow(readStyle(box, 'box-shadow'), box)).toBe(true)
			expect(
				matchesColor(readStyle(box, 'border-top-color'), readToken(box, '--vn-form-focus-border')),
			).toBe(true)
			expect(readStyle(input, 'box-shadow')).toBe('none')
			expect(readStyle(input, 'outline-style')).toBe('none')

			await pressKeys('{Backspace}')
			expect(box.querySelector('.chip')).toBeNull()
			await clickAccessible('button', 'Add')
			expect(words.at(-1)).toBe('Open a parcel first.')

			await clickAccessible('button', 'HB-2057')
			expect(box.querySelectorAll('.chip')).toHaveLength(1)
			await clickAccessible('button', 'HB-2063')
			expect([...box.querySelectorAll('.chip')].map((chip) => chip.textContent)).toStrictEqual([
				'HB-2063',
			])
			expect(document.activeElement).toBe(input)

			// The remove button leaves the Tab order to Backspace, so a pointer presses it by its name.
			await page.getByRole('button', { name: 'Remove HB-2063', exact: true }).click()
			expect(box.querySelector('.chip')).toBeNull()
			expect(document.activeElement).toBe(input)
			await waitForPaint()
			expect(matchesRingShadow(readStyle(box, 'box-shadow'), box)).toBe(true)

			await clickAccessible('button', 'HB-2041')
			await pressKeys('Seal checked')
			await pressKeys('{Backspace}')
			expect(input.value).toBe('Seal checke')
			expect(box.querySelectorAll('.chip')).toHaveLength(1)
			await clickAccessible('button', 'Add')
			expect(words.at(-1)).toBe('Added to HB-2041.')
			expect(input.value).toBe('')

			requireValue(figure.querySelector<HTMLElement>('[type="submit"]')).focus()
			await waitForPaint()
			expect(readStyle(box, 'box-shadow')).toBe('none')
			expect(matchesColor(readStyle(box, 'border-top-color'), border)).toBe(true)
			expect([...boxes]).toHaveLength(1)
		})
	})

	it('starts nothing until a press and answers no control after destroy', () => {
		const host = document.createElement('div')
		host.innerHTML = markup
		document.body.append(host)
		const before = host.innerHTML
		const notes = new InputGroup(host)
		try {
			expect(notes.element).toBe(host)
			expect(host.innerHTML).toBe(before)
			const picks = [...host.querySelectorAll<HTMLElement>('[data-input-group-pick]')]
			const chip = requireValue(host.querySelector('[data-input-group-chip]'))
			requireValue(picks[1]).click()
			expect(chip.textContent).toBe('HB-2057')
			notes.destroy()
			notes.destroy()
			expect(notes.destroyed).toBe(true)
			const held = host.innerHTML
			for (const pick of picks) pick.click()
			requireValue(chip.querySelector('button')).click()
			expect(host.innerHTML).toBe(held)
		} finally {
			notes.destroy()
			host.remove()
		}
	})
})

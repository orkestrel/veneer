import { requireValue, waitForCondition } from '@orkestrel/test'
import {
	clickAccessibleWithin,
	pressKeys,
	readClasses,
	readColorContrast,
	readPerception,
	readStyle,
} from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { PACK_STORAGE } from '../../../app/browser/constants.js'
import { collectNames } from '../../../app/browser/helpers.js'
import { ICONS } from '../../../app/browser/templates.js'
import {
	readPaintedContrast,
	applyPack,
	applyTheme,
	buildShowcase,
	readBoardRegions,
	readLineBoxes,
	resetShowcase,
	waitForPaint,
} from '../../setupBrowser.js'

const VIEWPORT = Object.freeze({ width: innerWidth, height: innerHeight })
const LOOKS = [
	['default', 'light', false],
	['default', 'dark', false],
	['One Half', 'light', true],
	['One Half', 'dark', true],
] as const
const WAITS = 'Publish the release waits for 2 cards.'
// The registry's classes, and the tokens each icon's own markup carries.
const ADMITTED: ReadonlySet<string> = new Set([
	...collectNames(CLASS_NAMES),
	...Object.values(ICONS).flatMap((markup) => {
		const template = document.createElement('template')
		template.innerHTML = markup
		return [...readClasses(template.content)]
	}),
])

// These cases leave the board as they found it, so one mount serves them all.
describe('Board looks', () => {
	beforeAll(async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
	}, 60_000)

	afterAll(() => {
		localStorage.removeItem(PACK_STORAGE)
		return resetShowcase(VIEWPORT)
	})

	it.each(LOOKS)(
		'draws the lock and the reason of a card that needs others inside it and over their contrast bars, in the %s pack and %s mode',
		async (_pack, mode, packed) => {
			await page.viewport(1280, 900)
			await applyPack(packed)
			await applyTheme(mode)
			const root = document.documentElement
			const card = requireValue(document.querySelector<HTMLElement>('[data-vn-key="publish"]'))
			const lock = requireValue(card.querySelector<HTMLElement>('[data-card-lock]'))
			const needs = requireValue(card.querySelector<HTMLElement>('[data-card-needs]'))
			expect([lock, needs].map((part) => part.checkVisibility())).toStrictEqual([true, true])
			for (const width of [390, 1280]) {
				await page.viewport(width, 844)
				await waitForPaint()
				expect(root.scrollWidth).toBe(root.clientWidth)
				const edge = card.getBoundingClientRect()
				expect(
					[lock, needs]
						.flatMap(readLineBoxes)
						.filter((box) => box.left < edge.left || box.right > edge.right),
				).toStrictEqual([])
			}
			await page.viewport(390, 844)
			expect(readPaintedContrast(lock)).toBeGreaterThanOrEqual(4.5)
			expect(readPaintedContrast(needs)).toBeGreaterThanOrEqual(4.5)
			expect(
				readColorContrast(lock, readStyle(requireValue(lock.querySelector('svg')), 'color')),
			).toBeGreaterThanOrEqual(3)
		},
	)

	it.each(LOOKS)(
		'reads the headings of a card menu at 4.5:1 or more in the %s pack and %s mode',
		async (_pack, mode, packed) => {
			await applyPack(packed)
			await applyTheme(mode)
			const card = requireValue(document.querySelector<HTMLElement>('[data-vn-key="publish"]'))
			const headings = Array.from(card.querySelectorAll('.dropdown-menu h3'))
			expect(headings.map((heading) => heading.textContent)).toStrictEqual(['Order', 'Stage'])
			expect(headings.filter((heading) => readPaintedContrast(heading) < 4.5)).toStrictEqual([])
		},
	)
})

describe('Board', () => {
	afterEach(() => {
		localStorage.removeItem(PACK_STORAGE)
		return resetShowcase(VIEWPORT)
	})

	it('holds a card that needs others out of Complete by key and by command at 390 px, says why, frees it when the last one ships, and scrolls sideways in no look after it', async () => {
		await page.viewport(390, 844)
		await buildShowcase()
		await waitForPaint()
		const root = document.documentElement
		const card = requireValue(document.querySelector<HTMLElement>('[data-vn-key="publish"]'))
		const lock = requireValue(card.querySelector<HTMLElement>('[data-card-lock]'))
		expect([lock.checkVisibility(), lock.innerText]).toStrictEqual([
			true,
			'Needs Review navigation labels and Test preference recovery.',
		])
		const grip = page.getByRole('button', { name: 'Drag Publish the release', exact: true })
		const element = grip.element()
		if (!(element instanceof HTMLElement)) throw new Error('The grip is no HTML element')
		element.focus()
		await pressKeys('{Alt>}{ArrowRight}{/Alt}')
		expect(card.parentElement?.id).toBe('board-progress')
		await pressKeys('{Alt>}{ArrowRight}{/Alt}')
		expect(card.parentElement?.id).toBe('board-progress')
		expect(readPerception('Board status')).toBe(WAITS)
		expect(document.activeElement).toBe(element)
		await clickAccessibleWithin('Plan a release', 'button', 'Move Test preference recovery')
		await clickAccessibleWithin('Plan a release', 'button', 'Next stage Test preference recovery')
		expect(lock.innerText).toBe('Needs Review navigation labels.')
		await clickAccessibleWithin('Plan a release', 'button', 'Move Publish the release')
		await clickAccessibleWithin('Plan a release', 'button', 'Next stage Publish the release')
		expect(card.parentElement?.id).toBe('board-progress')
		expect(readPerception('Board status')).toBe('Publish the release waits for 1 card.')
		for (const stage of ['board-progress', 'board-complete']) {
			await clickAccessibleWithin('Plan a release', 'button', 'Move Review navigation labels')
			await clickAccessibleWithin('Plan a release', 'button', 'Next stage Review navigation labels')
			expect(document.getElementById(stage)?.querySelector('[data-vn-key="navigation"]')).not.toBe(
				null,
			)
		}
		expect(readPerception('Board status')).toBe('Publish the release can move to Complete.')
		expect(lock.checkVisibility()).toBe(false)
		element.focus()
		await pressKeys('{Alt>}{ArrowRight}{/Alt}')
		expect(card.parentElement?.id).toBe('board-complete')
		expect(document.activeElement).toBe(element)
		const board = requireValue(document.querySelector<HTMLElement>('#board'))
		expect([...readClasses(board)].filter((token) => !ADMITTED.has(token))).toStrictEqual([])
		// The dropdown engine places the menu on its toggle; the card itself writes no style.
		expect(
			card.querySelectorAll('[style]:not([data-bs-toggle="dropdown"], .dropdown-menu)'),
		).toHaveLength(0)
		for (const [pack, mode, packed] of LOOKS) {
			await page.viewport(1280, 900)
			await applyPack(packed)
			await applyTheme(mode)
			await page.viewport(390, 844)
			await waitForPaint()
			expect(root.scrollWidth, `${pack} ${mode}`).toBe(root.clientWidth)
		}
	}, 60_000)

	it('refuses a drag of a locked card onto Complete with the reason, and takes it beside the cards it needs', async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
		const complete = page.getByRole('list', { name: 'Complete', exact: true })
		const grip = page.getByRole('button', { name: 'Drag Publish the release', exact: true })
		await userEvent.dragAndDrop(grip, complete)
		const card = requireValue(document.querySelector('[data-vn-key="publish"]'))
		expect(card.parentElement?.id).toBe('board-planned')
		expect(readPerception('Board status')).toBe(WAITS)
		await clickAccessibleWithin('Plan a release', 'button', 'Move Test preference recovery')
		await clickAccessibleWithin('Plan a release', 'button', 'Next stage Test preference recovery')
		for (const name of ['Select Review navigation labels', 'Select Publish the release'])
			await page.getByRole('checkbox', { name, exact: true }).click()
		await userEvent.dragAndDrop(grip, complete)
		expect(card.parentElement?.id).toBe('board-complete')
		expect(readPerception('Board status')).toBe('2 cards moved to Complete, positions 2–3.')
	})

	it('names the cards a card needs in its editor, offers none that would wait in a circle, and locks the card on Save', async () => {
		await page.viewport(390, 844)
		await buildShowcase()
		await page.getByRole('button', { name: 'Edit Review navigation labels', exact: true }).click()
		const dialog = page.getByRole('dialog', { name: 'Edit card', exact: true })
		const choices = dialog.getByRole('group', { name: 'Needs', exact: true }).getByRole('checkbox')
		await expect.element(choices.first()).toBeVisible()
		const boxes = choices.elements()
		expect(
			boxes.map((box) => (box instanceof HTMLInputElement ? box.labels?.[0]?.innerText : '')),
		).toStrictEqual(['Walk the keyboard flow', 'Test preference recovery'])
		expect(
			boxes.filter((box) => requireValue(box.closest('label')).getBoundingClientRect().height < 44),
		).toStrictEqual([])
		await dialog.getByRole('checkbox', { name: 'Walk the keyboard flow', exact: true }).click()
		await dialog.getByRole('button', { name: 'Cancel', exact: true }).click()
		expect(readPerception('Card editor status')).toBe('Press Cancel again to drop your changes.')
		await dialog.getByRole('button', { name: 'Save', exact: true }).click()
		await waitForCondition(
			'the editor closes',
			() => document.querySelector('#board-editor.show') === null,
		)
		const card = requireValue(document.querySelector('[data-vn-key="navigation"]'))
		expect(card.querySelector<HTMLElement>('[data-card-lock]')?.innerText).toBe(
			'Needs Walk the keyboard flow.',
		)
	})

	it('names each column region by its title and its card count, with the noun in the singular for one', async () => {
		await buildShowcase()
		const board = page.getByRole('region', { name: 'Plan a release', exact: true }).element()
		expect(readBoardRegions(board)).toStrictEqual([
			'region "Planned 3 cards"',
			'region "In progress 1 card"',
			'region "Complete 0 cards"',
		])
		await clickAccessibleWithin('Plan a release', 'button', 'Move Test preference recovery')
		await clickAccessibleWithin('Plan a release', 'button', 'Next stage Test preference recovery')
		expect(readBoardRegions(board)).toStrictEqual([
			'region "Planned 3 cards"',
			'region "In progress 0 cards"',
			'region "Complete 1 card"',
		])
		// The visible badge keeps its figure alone, and no generic element carries a name of its own.
		expect(
			[...board.querySelectorAll('[data-board-count]')].map((count) => count.textContent),
		).toStrictEqual(['3', '0', '1'])
		expect(board.querySelectorAll('.badge[aria-label]')).toHaveLength(0)
	})

	it('keeps the columns in place through a selection, a refusal, and Clear at 390 px, and returns the focus to the card', async () => {
		await page.viewport(390, 844)
		await buildShowcase()
		await waitForPaint()
		const columns = requireValue(document.querySelector('[data-board-columns]'))
		const clear = requireValue(document.querySelector<HTMLElement>('[data-board-clear]'))
		const top = columns.getBoundingClientRect().top + scrollY
		expect(clear.checkVisibility({ visibilityProperty: true })).toBe(false)
		const box = page.getByRole('checkbox', { name: 'Select Publish the release', exact: true })
		await box.click()
		expect(clear.checkVisibility({ visibilityProperty: true })).toBe(true)
		expect(columns.getBoundingClientRect().top + scrollY).toBe(top)
		requireValue(document.querySelector<HTMLElement>('[data-vn-key="publish"] [draggable]')).focus()
		await pressKeys('{Alt>}{ArrowRight}{/Alt}')
		await pressKeys('{Alt>}{ArrowRight}{/Alt}')
		expect(readPerception('Board status')).toBe(WAITS)
		expect(columns.getBoundingClientRect().top + scrollY).toBe(top)
		await page.getByRole('button', { name: 'Clear', exact: true }).click()
		expect(clear.checkVisibility({ visibilityProperty: true })).toBe(false)
		expect(document.activeElement).toBe(box.element())
		expect(columns.getBoundingClientRect().top + scrollY).toBe(top)
	})

	it('keeps Save in place while Cancel is armed, and closes the editor on its second press', async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
		await page.getByRole('button', { name: 'Add', exact: true }).click()
		const dialog = page.getByRole('dialog', { name: 'Add card', exact: true })
		const cancel = dialog.getByRole('button', { name: 'Cancel', exact: true })
		const save = dialog.getByRole('button', { name: 'Save', exact: true })
		await dialog
			.getByRole('textbox', { name: 'Card title (required)', exact: true })
			.fill('Check the berth')
		await waitForPaint()
		const rest = save.element().getBoundingClientRect().toJSON()
		await cancel.click()
		expect([...cancel.element().classList]).toStrictEqual(['btn', 'btn-danger'])
		expect(readPerception('Card editor status')).toBe('Press Cancel again to drop your changes.')
		expect(save.element().getBoundingClientRect().toJSON()).toStrictEqual(rest)
		await cancel.click()
		await waitForCondition(
			'the editor closes',
			() => document.querySelector('#board-editor.show') === null,
		)
		const resting = requireValue(document.querySelector('[data-board-cancel]'))
		expect([...resting.classList]).toStrictEqual(['btn', 'btn-body'])
		expect(document.querySelector('#board')?.textContent).not.toContain('Check the berth')
	})

	it('commits selected cards through a real pointer drag and retains their native checks', async () => {
		// The whole lane stands in view, so the page does not scroll under the pressed pointer.
		await page.viewport(1280, 1100)
		await buildShowcase()
		await page
			.getByRole('checkbox', { name: 'Select Review navigation labels', exact: true })
			.click()
		await page.getByRole('checkbox', { name: 'Select Walk the keyboard flow', exact: true }).click()
		await userEvent.dragAndDrop(
			page.getByRole('button', { name: 'Drag Walk the keyboard flow', exact: true }),
			page.getByRole('list', { name: 'Complete', exact: true }),
		)
		expect(
			[...requireValue(document.getElementById('board-planned')).children].map((card) =>
				card.getAttribute('data-vn-key'),
			),
		).toStrictEqual(['publish'])
		expect(
			[...requireValue(document.getElementById('board-complete')).children].map((card) =>
				card.getAttribute('data-vn-key'),
			),
		).toStrictEqual(['navigation', 'keyboard'])
		expect(document.querySelectorAll('[data-board-select]:checked').length).toBe(2)
		expect(document.querySelector('[data-board-selection]')?.textContent).toBe(
			'2 cards selected in Complete.',
		)
		expect(readPerception('Board status')).toBe('2 cards moved to Complete, positions 1–2.')
	})
})

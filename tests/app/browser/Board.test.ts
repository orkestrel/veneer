import { requireValue } from '@orkestrel/test'
import { clickAccessibleWithin, readPerception } from '@orkestrel/test/browser'
import { afterEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { buildShowcase, readBoardRegions, resetShowcase } from '../../setupBrowser.js'

const VIEWPORT = Object.freeze({ width: innerWidth, height: innerHeight })

describe('Board', () => {
	afterEach(() => resetShowcase(VIEWPORT))

	it('names each column region by its title and its card count, with the noun in the singular for one', async () => {
		await buildShowcase()
		const board = page.getByRole('region', { name: 'Plan a release', exact: true }).element()
		expect(readBoardRegions(board)).toStrictEqual([
			'region "Planned 2 cards"',
			'region "In progress 1 card"',
			'region "Complete 0 cards"',
		])
		await clickAccessibleWithin('Plan a release', 'button', 'Move Test preference recovery')
		await clickAccessibleWithin('Plan a release', 'button', 'Next stage Test preference recovery')
		expect(readBoardRegions(board)).toStrictEqual([
			'region "Planned 2 cards"',
			'region "In progress 0 cards"',
			'region "Complete 1 card"',
		])
		// The visible badge keeps its figure alone, and no generic element carries a name of its own.
		expect(
			[...board.querySelectorAll('[data-board-count]')].map((count) => count.textContent),
		).toStrictEqual(['2', '0', '1'])
		expect(board.querySelectorAll('.badge[aria-label]')).toHaveLength(0)
	})

	it('commits selected cards through a real pointer drag and retains their native checks', async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
		await page
			.getByRole('checkbox', { name: 'Select Review navigation labels', exact: true })
			.click()
		await page.getByRole('checkbox', { name: 'Select Walk the keyboard flow', exact: true }).click()
		await userEvent.dragAndDrop(
			page.getByRole('button', { name: 'Drag Walk the keyboard flow', exact: true }),
			page.getByRole('list', { name: 'Complete', exact: true }),
		)
		expect([...requireValue(document.getElementById('board-planned')).children]).toStrictEqual([])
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

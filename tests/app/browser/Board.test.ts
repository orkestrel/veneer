import { DRAG_EVENTS, createDrag } from '@src/browser'
import { requireValue, waitForCondition } from '@orkestrel/test'
import {
	clickAccessibleWithin,
	clickAccessible,
	pressKeys,
	readPerception,
	typeAccessible,
} from '@orkestrel/test/browser'
import { afterEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { buildShowcase, destroyShowcase } from '../../setupBrowser.js'

afterEach(destroyShowcase)

describe('Board', () => {
	it('commits a real pointer drag into an empty column', async () => {
		const original = { width: innerWidth, height: innerHeight }
		try {
			await page.viewport(1280, 900)
			await buildShowcase()
			const card = page
				.getByRole('listitem', { name: 'Review navigation labels', exact: true })
				.element()
			await userEvent.dragAndDrop(
				page.getByRole('button', { name: 'Move Review navigation labels', exact: true }),
				page.getByRole('list', { name: 'Complete', exact: true }),
			)
			expect(card.parentElement?.getAttribute('aria-label')).toBe('Complete')
			expect(readPerception('Board status')).toContain('moved to Complete')
		} finally {
			await page.viewport(original.width, original.height)
		}
	})

	it('moves keyed cards through commands and keyboard into an empty column while retaining focus', async () => {
		await buildShowcase()
		const card = page
			.getByRole('listitem', { name: 'Review navigation labels', exact: true })
			.element()
		expect(
			[...document.querySelectorAll('[data-board-count]')].map((count) => count.textContent),
		).toStrictEqual(['2', '1', '0'])
		await clickAccessibleWithin('Plan a release', 'button', 'Next stage Review navigation labels')
		expect(card.parentElement?.getAttribute('aria-label')).toBe('In progress')
		expect(
			[...document.querySelectorAll('[data-board-count]')].map((count) => count.textContent),
		).toStrictEqual(['1', '2', '0'])
		await clickAccessibleWithin('Plan a release', 'button', 'Next stage Review navigation labels')
		expect(card.parentElement?.getAttribute('aria-label')).toBe('Complete')
		expect(
			[...document.querySelectorAll('[data-board-count]')].map((count) => count.textContent),
		).toStrictEqual(['1', '1', '1'])
		expect(document.activeElement).toBe(card.querySelector('[draggable]'))
		expect(readPerception('Board status')).toContain('Review navigation labels moved to Complete.')
		await pressKeys('{Alt>}{ArrowLeft}{/Alt}')
		expect(card.parentElement?.getAttribute('aria-label')).toBe('In progress')
		expect(document.activeElement).toBe(card.querySelector('[draggable]'))
		expect(card.getAttribute('data-vn-key')).toBe('navigation')
	})

	it('preserves keyed order and withholds success when movement is refused', async () => {
		await buildShowcase()
		const board = page.getByRole('region', { name: 'Plan a release', exact: true }).element()
		const lifetime = new AbortController()
		board.addEventListener(DRAG_EVENTS.move, (event) => event.preventDefault(), {
			signal: lifetime.signal,
		})
		try {
			await clickAccessibleWithin('Plan a release', 'button', 'Next stage Review navigation labels')
			expect(
				page
					.getByRole('listitem', { name: 'Review navigation labels', exact: true })
					.element()
					.parentElement?.getAttribute('aria-label'),
			).toBe('Planned')
			expect(readPerception('Board status')).toBe('Board ready.')
		} finally {
			lifetime.abort()
		}
		await clickAccessibleWithin('Plan a release', 'button', 'Next stage Review navigation labels')
		expect(readPerception('Board status')).toContain('moved to In progress')
	})

	it('adds and edits a card through the dialog, rejects blank titles, and releases its controllers', async () => {
		await buildShowcase()
		await clickAccessibleWithin('Plan a release', 'button', 'Add card')
		await waitForCondition(
			'card editor opens',
			() => document.activeElement?.id === 'board-card-title',
		)
		await clickAccessible('button', 'Save card')
		expect(document.activeElement?.getAttribute('aria-invalid')).toBe('true')
		await typeAccessible('Card title', 'Check recovery copy')
		await clickAccessible('button', 'Save card')
		await waitForCondition(
			'card editor closes',
			() => page.getByRole('dialog').elements().length === 0,
		)
		expect(readPerception('Board status')).toBe('Check recovery copy added.')
		const card = page.getByRole('listitem', { name: 'Check recovery copy', exact: true }).element()
		await clickAccessibleWithin('Plan a release', 'button', 'Edit Check recovery copy')
		await waitForCondition(
			'card editor refocuses title',
			() => document.activeElement?.id === 'board-card-title',
		)
		await page
			.getByRole('textbox', { name: 'Card title', exact: true })
			.fill('Check recovery notes')
		await clickAccessible('button', 'Save card')
		await waitForCondition(
			'edited card returns focus',
			() => document.activeElement?.getAttribute('aria-label') === 'Edit Check recovery notes',
		)
		expect(
			page.getByRole('listitem', { name: 'Check recovery notes', exact: true }).element(),
		).toBe(card)
		const controller = createDrag(requireValue(document.getElementById('board-planned')))
		destroyShowcase()
		expect(controller.destroyed).toBe(true)
	})
})

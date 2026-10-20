import { VENEER_DRAG_EVENTS, createVeneerDrag } from '@src/browser'
import { createRecorder, requireValue, waitForCondition } from '@orkestrel/test'
import {
	clickAccessibleWithin,
	clickAccessible,
	describeTree,
	pressKeys,
	readPerception,
	typeAccessible,
} from '@orkestrel/test/browser'
import { afterEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { buildShowcase, destroyShowcase, DOCUMENT_WIDTHS } from '../../setupBrowser.js'

afterEach(destroyShowcase)

describe('Board', () => {
	it('describes the movement shortcut with nested keycaps', async () => {
		await buildShowcase()
		const help = requireValue(document.getElementById('board-help'))
		const combination = requireValue(help.querySelector('kbd'))
		expect(combination.classList.contains('keycap')).toBe(true)
		expect(
			Array.from(combination.querySelectorAll('kbd.keycap'), (key) => key.textContent),
		).toEqual(['Alt', 'an arrow key'])
	})

	it('distinguishes a selected card by its border and surface', async () => {
		await buildShowcase()
		const selected = page
			.getByRole('listitem', { name: 'Review navigation labels', exact: true })
			.element()
		const resting = page
			.getByRole('listitem', { name: 'Walk the keyboard flow', exact: true })
			.element()
		await page
			.getByRole('checkbox', { name: 'Select Review navigation labels', exact: true })
			.click()
		expect(getComputedStyle(selected).borderTopColor).not.toBe(
			getComputedStyle(resting).borderTopColor,
		)
		expect(getComputedStyle(selected).backgroundColor).not.toBe(
			getComputedStyle(resting).backgroundColor,
		)
		await clickAccessibleWithin('Plan a release', 'button', 'Clear')
		expect(getComputedStyle(selected).borderTopColor).toBe(getComputedStyle(resting).borderTopColor)
		expect(getComputedStyle(selected).backgroundColor).toBe(
			getComputedStyle(resting).backgroundColor,
		)
	})

	it('offers worded moves in one dropdown and preserves keyboard movement', async () => {
		await buildShowcase()
		const card = page
			.getByRole('listitem', { name: 'Review navigation labels', exact: true })
			.element()
		const toggle = requireValue(card.querySelector<HTMLButtonElement>('.dropdown-toggle'))
		expect(toggle.textContent).toBe('Move')
		expect(card.querySelector('[role="group"]')).toBeNull()
		await clickAccessibleWithin('Plan a release', 'button', 'Move Review navigation labels')
		const commands = [...card.querySelectorAll<HTMLButtonElement>('.dropdown-item')]
		expect(commands.map((button) => button.textContent)).toEqual([
			'First',
			'Up',
			'Down',
			'Last',
			'Previous stage',
			'Next stage',
		])
		expect(commands.map((button) => button.disabled)).toEqual([
			true,
			true,
			false,
			false,
			true,
			false,
		])
		await pressKeys('{ArrowDown}{Enter}')
		expect(
			[...requireValue(document.getElementById('board-planned')).children].map((node) =>
				node.getAttribute('data-vn-key'),
			),
		).toEqual(['keyboard', 'navigation'])
		expect(document.activeElement).toBe(card.querySelector('[draggable]'))
		await clickAccessibleWithin('Plan a release', 'button', 'Move Review navigation labels')
		await pressKeys('{ArrowDown}{Enter}')
		expect(card.parentElement?.firstElementChild).toBe(card)
		await clickAccessibleWithin('Plan a release', 'button', 'Move Review navigation labels')
		await pressKeys('{ArrowDown}{ArrowDown}{Enter}')
		expect(card.parentElement?.lastElementChild).toBe(card)
		await clickAccessibleWithin('Plan a release', 'button', 'Move Review navigation labels')
		await pressKeys('{ArrowDown}{ArrowDown}{Enter}')
		expect(card.parentElement?.firstElementChild).toBe(card)
		await clickAccessibleWithin('Plan a release', 'button', 'Move Review navigation labels')
		await pressKeys('{ArrowDown}{ArrowDown}{ArrowDown}{Enter}')
		expect(card.parentElement?.id).toBe('board-progress')
		await clickAccessibleWithin('Plan a release', 'button', 'Move Review navigation labels')
		await pressKeys('{ArrowDown}{ArrowDown}{ArrowDown}{Enter}')
		expect(card.parentElement?.id).toBe('board-planned')
		expect(card.querySelector('[data-card-tag]')?.textContent).toBe('Content')
		expect(card.textContent).toContain('navigation')
		expect(document.getElementById('board-planned-title')?.querySelector('svg.bi')).not.toBeNull()
		await pressKeys('{Alt>}{ArrowUp}{/Alt}')
		expect(card.parentElement?.firstElementChild).toBe(card)
		await pressKeys('{Alt>}{ArrowRight}{/Alt}')
		expect(card.parentElement?.id).toBe('board-progress')
		await pressKeys('{Alt>}{ArrowLeft}{/Alt}')
		expect(card.parentElement?.id).toBe('board-planned')
		await pressKeys('{Alt>}{ArrowDown}{/Alt}')
		expect(card.parentElement?.lastElementChild).toBe(card)
	})

	it('keeps Clear and Add card together at 390 with a selection sentence', async () => {
		const original = { width: innerWidth, height: innerHeight }
		try {
			await page.viewport(390, 844)
			await buildShowcase()
			await page
				.getByRole('checkbox', { name: 'Select Review navigation labels', exact: true })
				.click()
			const clear = page.getByRole('button', { name: 'Clear', exact: true }).element()
			const add = page.getByRole('button', { name: 'Add card', exact: true }).element()
			expect(clear.getBoundingClientRect().top).toBe(add.getBoundingClientRect().top)
			expect(clear.parentElement?.classList.contains('ms-auto')).toBe(true)
		} finally {
			await page.viewport(original.width, original.height)
		}
	})

	it('keeps example secondary actions outlined and one filled primary per task', async () => {
		await buildShowcase()
		for (const id of ['board', 'settings', 'records']) {
			const host = requireValue(document.getElementById(id))
			expect(host.querySelectorAll('.btn-secondary, .btn-danger, .btn-warning')).toHaveLength(0)
			expect(host.querySelectorAll('.btn-primary:not(.modal .btn-primary)')).toHaveLength(1)
		}
	})

	it('selects native checkboxes without dragging, replaces column scope, and clears the last selection', async () => {
		await buildShowcase()
		const board = page.getByRole('region', { name: 'Plan a release', exact: true }).element()
		const clear = page.getByRole('button', { name: 'Clear', exact: true }).element()
		const add = page.getByRole('button', { name: 'Add card', exact: true }).element()
		expect(clear.parentElement).toBe(add.parentElement)
		expect(clear.nextElementSibling).toBe(add)
		const starts = createRecorder<readonly [Event]>()
		const lifetime = new AbortController()
		board.addEventListener(VENEER_DRAG_EVENTS.start, starts.handler, { signal: lifetime.signal })
		try {
			await page
				.getByRole('checkbox', { name: 'Select Review navigation labels', exact: true })
				.click()
			const navigation = page
				.getByRole('checkbox', { name: 'Select Review navigation labels', exact: true })
				.element()
			expect(navigation).toBeInstanceOf(HTMLInputElement)
			expect(document.activeElement).toBe(navigation)
			expect(navigation.getAttribute('aria-selected')).toBeNull()
			expect(board.querySelector('[data-board-selection]')?.textContent).toBe(
				'1 card selected in Planned.',
			)
			await page
				.getByRole('checkbox', { name: 'Select Walk the keyboard flow', exact: true })
				.click()
			expect(board.querySelector('[data-board-selection]')?.textContent).toBe(
				'2 cards selected in Planned.',
			)
			await page
				.getByRole('checkbox', { name: 'Select Test preference recovery', exact: true })
				.click()
			expect(board.querySelectorAll('[data-board-select]:checked').length).toBe(1)
			expect(board.querySelector('[data-board-selection]')?.textContent).toBe(
				'1 card selected in In progress.',
			)
			await page
				.getByRole('checkbox', { name: 'Select Test preference recovery', exact: true })
				.click()
			expect(board.querySelector('[data-board-selection]')?.textContent).toBe('No cards selected.')
			expect(page.getByRole('button', { name: 'Clear', exact: true }).element()).toHaveProperty(
				'disabled',
				true,
			)
			await page
				.getByRole('checkbox', { name: 'Select Review navigation labels', exact: true })
				.click()
			await clickAccessibleWithin('Plan a release', 'button', 'Clear')
			expect(board.querySelectorAll('[data-board-select]:checked').length).toBe(0)
			expect(board.querySelector('[data-board-selection]')?.textContent).toBe('No cards selected.')
			expect(starts.count).toBe(0)
			expect(readPerception('Board status')).toBe('Board ready.')
			expect(
				[...requireValue(document.getElementById('board-planned')).children].map((card) =>
					card.getAttribute('data-vn-key'),
				),
			).toStrictEqual(['navigation', 'keyboard'])
		} finally {
			lifetime.abort()
		}
	})

	it('moves a noncontiguous selected block with edge commands, retains identity and anchor focus across stages', async () => {
		await buildShowcase()
		await clickAccessibleWithin('Plan a release', 'button', 'Add card')
		await waitForCondition(
			'group fixture editor opens',
			() => document.activeElement?.id === 'board-card-title',
		)
		await typeAccessible('Card title (required)', 'Check release handoff')
		await clickAccessible('button', 'Save')
		await waitForCondition(
			'group fixture editor closes',
			() => page.getByRole('dialog').elements().length === 0,
		)
		const board = page.getByRole('region', { name: 'Plan a release', exact: true }).element()
		const navigation = page
			.getByRole('listitem', { name: 'Review navigation labels', exact: true })
			.element()
		const handoff = page
			.getByRole('listitem', { name: 'Check release handoff', exact: true })
			.element()
		await page.getByRole('checkbox', { name: 'Select Check release handoff', exact: true }).click()
		await page
			.getByRole('checkbox', { name: 'Select Review navigation labels', exact: true })
			.click()
		expect(
			page
				.getByRole('button', { name: 'Up Check release handoff', exact: true, includeHidden: true })
				.element(),
		).toHaveProperty('disabled', true)
		expect(
			page
				.getByRole('button', {
					name: 'Down Review navigation labels',
					exact: true,
					includeHidden: true,
				})
				.element(),
		).toHaveProperty('disabled', true)
		expect(
			page
				.getByRole('button', {
					name: 'First Check release handoff',
					exact: true,
					includeHidden: true,
				})
				.element(),
		).toHaveProperty('disabled', false)
		expect(
			page
				.getByRole('button', {
					name: 'Last Review navigation labels',
					exact: true,
					includeHidden: true,
				})
				.element(),
		).toHaveProperty('disabled', false)
		const starts = createRecorder<readonly [Event]>()
		const moves = createRecorder<readonly [Event]>()
		const ends = createRecorder<readonly [Event]>()
		const lifetime = new AbortController()
		board.addEventListener(VENEER_DRAG_EVENTS.start, starts.handler, { signal: lifetime.signal })
		board.addEventListener(VENEER_DRAG_EVENTS.move, moves.handler, { signal: lifetime.signal })
		board.addEventListener(VENEER_DRAG_EVENTS.end, ends.handler, { signal: lifetime.signal })
		try {
			await clickAccessibleWithin('Plan a release', 'button', 'Move Check release handoff')
			await clickAccessibleWithin('Plan a release', 'button', 'First Check release handoff')
			expect(
				[...requireValue(document.getElementById('board-planned')).children].map((card) =>
					card.getAttribute('data-vn-key'),
				),
			).toStrictEqual(['navigation', 'card-1', 'keyboard'])
			expect(readPerception('Board status')).toBe('2 cards moved to Planned, positions 1–2.')
			expect(starts.count).toBe(1)
			expect(moves.count).toBe(1)
			expect(ends.count).toBe(1)
			expect(starts.calls[0]?.[0]).toMatchObject({
				detail: { anchor: handoff, members: [navigation, handoff] },
			})
			expect(moves.calls[0]?.[0]).toMatchObject({
				detail: {
					anchor: handoff,
					members: [navigation, handoff],
					from: [0, 2],
					to: 0,
					by: 'command',
				},
			})
			expect(ends.calls[0]?.[0]).toMatchObject({
				detail: { anchor: handoff, members: [navigation, handoff], outcome: 'moved' },
			})
			expect(document.activeElement).toBe(handoff.querySelector('[draggable]'))
			expect(
				page
					.getByRole('button', {
						name: 'First Review navigation labels',
						exact: true,
						includeHidden: true,
					})
					.element(),
			).toHaveProperty('disabled', true)
			await clickAccessibleWithin('Plan a release', 'button', 'Move Review navigation labels')
			await clickAccessibleWithin('Plan a release', 'button', 'Last Review navigation labels')
			expect(
				[...requireValue(document.getElementById('board-planned')).children].map((card) =>
					card.getAttribute('data-vn-key'),
				),
			).toStrictEqual(['keyboard', 'navigation', 'card-1'])
			expect(
				page
					.getByRole('button', {
						name: 'Last Check release handoff',
						exact: true,
						includeHidden: true,
					})
					.element(),
			).toHaveProperty('disabled', true)
			await clickAccessibleWithin('Plan a release', 'button', 'Move Check release handoff')
			await clickAccessibleWithin('Plan a release', 'button', 'Up Check release handoff')
			expect(
				[...requireValue(document.getElementById('board-planned')).children].map((card) =>
					card.getAttribute('data-vn-key'),
				),
			).toStrictEqual(['navigation', 'card-1', 'keyboard'])
			await clickAccessibleWithin('Plan a release', 'button', 'Move Review navigation labels')
			await clickAccessibleWithin('Plan a release', 'button', 'Down Review navigation labels')
			expect(
				[...requireValue(document.getElementById('board-planned')).children].map((card) =>
					card.getAttribute('data-vn-key'),
				),
			).toStrictEqual(['keyboard', 'navigation', 'card-1'])
			await clickAccessibleWithin('Plan a release', 'button', 'Drag Check release handoff')
			await pressKeys('{Alt>}{ArrowRight}{/Alt}')
			expect(
				[...requireValue(document.getElementById('board-progress')).children].map((card) =>
					card.getAttribute('data-vn-key'),
				),
			).toStrictEqual(['preferences', 'navigation', 'card-1'])
			expect(document.activeElement).toBe(handoff.querySelector('[draggable]'))
			expect(board.querySelector('[data-board-selection]')?.textContent).toBe(
				'2 cards selected in In progress.',
			)
			expect(board.querySelectorAll('[data-board-select]:checked').length).toBe(2)
			expect(
				page.getByRole('listitem', { name: 'Review navigation labels', exact: true }).element(),
			).toBe(navigation)
			expect(
				page.getByRole('listitem', { name: 'Check release handoff', exact: true }).element(),
			).toBe(handoff)
			await clickAccessibleWithin('Plan a release', 'button', 'Move Check release handoff')
			await clickAccessibleWithin('Plan a release', 'button', 'Next stage Check release handoff')
			expect(
				[...requireValue(document.getElementById('board-complete')).children].map((card) =>
					card.getAttribute('data-vn-key'),
				),
			).toStrictEqual(['navigation', 'card-1'])
			expect(readPerception('Board status')).toBe('2 cards moved to Complete, positions 1–2.')
			expect(document.activeElement).toBe(handoff.querySelector('[draggable]'))
			expect(board.querySelector('[data-board-selection]')?.textContent).toBe(
				'2 cards selected in Complete.',
			)
			expect(
				page
					.getByRole('button', {
						name: 'First Check release handoff',
						exact: true,
						includeHidden: true,
					})
					.element(),
			).toHaveProperty('disabled', true)
			expect(
				page
					.getByRole('button', {
						name: 'Last Review navigation labels',
						exact: true,
						includeHidden: true,
					})
					.element(),
			).toHaveProperty('disabled', true)
		} finally {
			lifetime.abort()
		}
	})

	it('moves an unselected anchor alone while keeping another stage selected', async () => {
		await buildShowcase()
		await page
			.getByRole('checkbox', { name: 'Select Test preference recovery', exact: true })
			.click()
		await clickAccessibleWithin('Plan a release', 'button', 'Move Review navigation labels')
		await clickAccessibleWithin('Plan a release', 'button', 'Next stage Review navigation labels')
		expect(
			[...requireValue(document.getElementById('board-progress')).children].map((card) =>
				card.getAttribute('data-vn-key'),
			),
		).toStrictEqual(['navigation', 'preferences'])
		expect(
			page
				.getByRole('checkbox', { name: 'Select Test preference recovery', exact: true })
				.element(),
		).toHaveProperty('checked', true)
		expect(
			page
				.getByRole('checkbox', { name: 'Select Review navigation labels', exact: true })
				.element(),
		).toHaveProperty('checked', false)
		expect(document.querySelector('[data-board-selection]')?.textContent).toBe(
			'1 card selected in In progress.',
		)
		expect(readPerception('Board status')).toBe('Review navigation labels moved to In progress.')
		expect(document.activeElement?.getAttribute('aria-label')).toBe('Drag Review navigation labels')
		await clickAccessibleWithin('Plan a release', 'button', 'Move Review navigation labels')
		await clickAccessibleWithin('Plan a release', 'button', 'Next stage Review navigation labels')
		expect(
			[...requireValue(document.getElementById('board-progress')).children].map((card) =>
				card.getAttribute('data-vn-key'),
			),
		).toStrictEqual(['preferences'])
		expect(
			[...requireValue(document.getElementById('board-complete')).children].map((card) =>
				card.getAttribute('data-vn-key'),
			),
		).toStrictEqual(['navigation'])
		expect(document.querySelector('[data-board-selection]')?.textContent).toBe(
			'1 card selected in In progress.',
		)
	})

	it('commits selected cards through a real pointer drag and retains their native checks', async () => {
		const original = { width: innerWidth, height: innerHeight }
		try {
			await page.viewport(1280, 900)
			await buildShowcase()
			await page
				.getByRole('checkbox', { name: 'Select Review navigation labels', exact: true })
				.click()
			await page
				.getByRole('checkbox', { name: 'Select Walk the keyboard flow', exact: true })
				.click()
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
		} finally {
			await page.viewport(original.width, original.height)
		}
	})

	it('announces interruption with recovery when a live move listener changes source order', async () => {
		await buildShowcase()
		const board = page.getByRole('region', { name: 'Plan a release', exact: true }).element()
		const planned = requireValue(document.getElementById('board-planned'))
		const navigation = requireValue(planned.firstElementChild)
		const lifetime = new AbortController()
		board.addEventListener(VENEER_DRAG_EVENTS.move, () => planned.append(navigation), {
			signal: lifetime.signal,
		})
		try {
			await clickAccessibleWithin('Plan a release', 'button', 'Move Review navigation labels')
			await clickAccessibleWithin('Plan a release', 'button', 'Next stage Review navigation labels')
			expect(readPerception('Board status')).toBe(
				'Move interrupted. Check the card positions and try again.',
			)
			expect(navigation.parentElement).toBe(planned)
			expect(
				[...requireValue(document.getElementById('board-progress')).children].map((card) =>
					card.getAttribute('data-vn-key'),
				),
			).toStrictEqual(['preferences'])
		} finally {
			lifetime.abort()
			planned.prepend(navigation)
		}
		await clickAccessibleWithin('Plan a release', 'button', 'Move Review navigation labels')
		await clickAccessibleWithin('Plan a release', 'button', 'Next stage Review navigation labels')
		expect(readPerception('Board status')).toBe('Review navigation labels moved to In progress.')
	})

	it('commits a real pointer drag into an empty column', async () => {
		const original = { width: innerWidth, height: innerHeight }
		try {
			await page.viewport(1280, 900)
			await buildShowcase()
			const card = page
				.getByRole('listitem', { name: 'Review navigation labels', exact: true })
				.element()
			const complete = page.getByRole('list', { name: 'Complete', exact: true }).element()
			const planned = page.getByRole('list', { name: 'Planned', exact: true }).element()
			const hint = requireValue(complete.previousElementSibling)
			expect(hint.tagName).toBe('P')
			expect(hint.hasAttribute('data-board-empty')).toBe(true)
			expect(hint.textContent).toBe('Drop a card here or use its Move menu.')
			expect(hint).toHaveProperty('hidden', false)
			expect(planned.previousElementSibling).toHaveProperty('hidden', true)
			expect(complete.classList.contains('py-5')).toBe(true)
			expect(planned.classList.contains('py-5')).toBe(false)
			for (const width of DOCUMENT_WIDTHS) {
				await page.viewport(width, 900)
				expect(complete.getBoundingClientRect().height).toBeGreaterThanOrEqual(96)
			}
			await page.viewport(1280, 900)
			expect(
				requireValue(complete.parentElement?.parentElement).getBoundingClientRect().height,
			).toBe(requireValue(planned.parentElement?.parentElement).getBoundingClientRect().height)
			await userEvent.dragAndDrop(
				page.getByRole('button', { name: 'Drag Review navigation labels', exact: true }),
				page.getByRole('list', { name: 'Complete', exact: true }),
			)
			expect(hint).toHaveProperty('hidden', true)
			expect(complete.classList.contains('py-5')).toBe(false)
			expect(card.parentElement?.getAttribute('aria-label')).toBe('Complete')
			expect(readPerception('Board status')).toContain('moved to Complete')
		} finally {
			await page.viewport(original.width, original.height)
		}
	})

	it('names each column region by its title and its card count, with the noun in the singular for one', async () => {
		await buildShowcase()
		const board = page.getByRole('region', { name: 'Plan a release', exact: true }).element()
		const columns = (): readonly string[] =>
			describeTree(board)
				.split('\n')
				.map((line) => line.trim())
				.filter((line) => line.startsWith('region '))
				.slice(1)
		expect(columns()).toStrictEqual([
			'region "Planned 2 cards"',
			'region "In progress 1 card"',
			'region "Complete 0 cards"',
		])
		await clickAccessibleWithin('Plan a release', 'button', 'Move Test preference recovery')
		await clickAccessibleWithin('Plan a release', 'button', 'Next stage Test preference recovery')
		expect(columns()).toStrictEqual([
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

	it('moves keyed cards through commands and keyboard into an empty column while retaining focus', async () => {
		await buildShowcase()
		const card = page
			.getByRole('listitem', { name: 'Review navigation labels', exact: true })
			.element()
		const command = page
			.getByRole('button', {
				name: 'Next stage Review navigation labels',
				exact: true,
				includeHidden: true,
			})
			.element()
		expect(command.classList.contains('dropdown-item')).toBe(true)
		expect(command.textContent).toBe('Next stage')
		expect(getComputedStyle(command).textDecorationLine).toBe('none')
		expect(
			page
				.getByRole('button', { name: 'Edit Review navigation labels', exact: true })
				.element()
				.classList.contains('text-decoration-none'),
		).toBe(false)
		expect(
			[...document.querySelectorAll('[data-board-count]')].map((count) => count.textContent),
		).toStrictEqual(['2', '1', '0'])
		await clickAccessibleWithin('Plan a release', 'button', 'Move Review navigation labels')
		await clickAccessibleWithin('Plan a release', 'button', 'Next stage Review navigation labels')
		expect(card.parentElement?.getAttribute('aria-label')).toBe('In progress')
		expect(
			[...document.querySelectorAll('[data-board-count]')].map((count) => count.textContent),
		).toStrictEqual(['1', '2', '0'])
		await clickAccessibleWithin('Plan a release', 'button', 'Move Review navigation labels')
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
		board.addEventListener(VENEER_DRAG_EVENTS.move, (event) => event.preventDefault(), {
			signal: lifetime.signal,
		})
		try {
			await clickAccessibleWithin('Plan a release', 'button', 'Move Review navigation labels')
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
		await clickAccessibleWithin('Plan a release', 'button', 'Move Review navigation labels')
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
		await clickAccessible('button', 'Save')
		expect(document.activeElement?.getAttribute('aria-invalid')).toBe('true')
		await typeAccessible('Card title (required)', 'Check recovery copy')
		await clickAccessible('button', 'Save')
		await waitForCondition(
			'card editor closes',
			() => page.getByRole('dialog').elements().length === 0,
		)
		expect(readPerception('Board status')).toBe('Check recovery copy added.')
		const card = page.getByRole('listitem', { name: 'Check recovery copy', exact: true }).element()
		await page.getByRole('checkbox', { name: 'Select Check recovery copy', exact: true }).click()
		await clickAccessibleWithin('Plan a release', 'button', 'Edit Check recovery copy')
		await waitForCondition(
			'card editor refocuses title',
			() => document.activeElement?.id === 'board-card-title',
		)
		await page
			.getByRole('textbox', { name: 'Card title (required)', exact: true })
			.fill('Check recovery notes')
		await clickAccessible('button', 'Save')
		await waitForCondition(
			'edited card returns focus',
			() => document.activeElement?.getAttribute('aria-label') === 'Edit Check recovery notes',
		)
		expect(
			page.getByRole('listitem', { name: 'Check recovery notes', exact: true }).element(),
		).toBe(card)
		expect(
			page.getByRole('checkbox', { name: 'Select Check recovery notes', exact: true }).element(),
		).toHaveProperty('checked', true)
		const controller = createVeneerDrag(requireValue(document.getElementById('board-planned')))
		const selection = requireValue(document.querySelector('[data-board-selection]'))
		const clear = requireValue(document.querySelector<HTMLButtonElement>('[data-board-clear]'))
		destroyShowcase()
		expect(controller.destroyed).toBe(true)
		const checkbox = requireValue(card.querySelector<HTMLInputElement>('[data-board-select]'))
		checkbox.click()
		clear.click()
		expect(selection.textContent).toBe('1 card selected in Planned.')
		expect(document.querySelector('[data-board-selection]')).toBeNull()
	})

	it('arms Cancel on changed card fields and discards them on the second press', async () => {
		await buildShowcase()
		await clickAccessibleWithin('Plan a release', 'button', 'Edit Review navigation labels')
		await waitForCondition(
			'card editor opens',
			() => document.activeElement?.id === 'board-card-title',
		)
		const dialog = page.getByRole('dialog', { name: 'Edit card', exact: true })
		await typeAccessible('Notes', ' Check the footer links.')
		const cancel = dialog.getByRole('button', { name: 'Cancel', exact: true }).element()
		const save = dialog.getByRole('button', { name: 'Save', exact: true }).element()
		const resting = [cancel.getBoundingClientRect(), save.getBoundingClientRect()]
		await dialog.getByRole('button', { name: 'Cancel', exact: true }).click()
		expect(page.getByRole('dialog').elements()).toHaveLength(1)
		expect(cancel.hasAttribute('data-vn-armed')).toBe(true)
		expect(document.activeElement).toBe(cancel)
		expect(readPerception('Card editor status')).toBe(
			'Discard your changes? Choose Confirm to discard them.',
		)
		// The warning takes the note's cell, so neither footer button moves under the pointer; the
		// armed label may only widen Cancel away from Save.
		expect(
			[cancel.getBoundingClientRect(), save.getBoundingClientRect()].map((box) => [
				box.top,
				box.right,
			]),
		).toStrictEqual(resting.map((box) => [box.top, box.right]))
		await dialog.getByRole('button', { name: 'Confirm', exact: true }).click()
		await waitForCondition(
			'the second press discards and closes the editor',
			() => page.getByRole('dialog').elements().length === 0,
		)
		expect(
			page.getByRole('listitem', { name: 'Review navigation labels', exact: true }).element()
				.textContent,
		).not.toContain('Check the footer links.')
	})

	it('closes the card editor on the first press of Cancel while its fields are unchanged', async () => {
		await buildShowcase()
		await clickAccessibleWithin('Plan a release', 'button', 'Add card')
		await waitForCondition(
			'card editor opens',
			() => document.activeElement?.id === 'board-card-title',
		)
		const cancel = page.getByRole('button', { name: 'Cancel', exact: true }).element()
		await clickAccessible('button', 'Cancel')
		expect(cancel.hasAttribute('data-vn-armed')).toBe(false)
		await waitForCondition(
			'an unchanged editor closes at once',
			() => page.getByRole('dialog').elements().length === 0,
		)
	})

	it('turns Close, Escape, and the backdrop into an arming press of Cancel while card fields are changed', async () => {
		await buildShowcase()
		await clickAccessibleWithin('Plan a release', 'button', 'Add card')
		await waitForCondition(
			'card editor opens',
			() => document.activeElement?.id === 'board-card-title',
		)
		const dialog = page.getByRole('dialog', { name: 'Add card', exact: true })
		await typeAccessible('Card title (required)', 'Draft card')
		const cancel = dialog.getByRole('button', { name: 'Cancel', exact: true }).element()
		const title = page.getByRole('textbox', { name: 'Card title (required)', exact: true })
		await dialog.getByRole('button', { name: 'Close card editor', exact: true }).click()
		expect(page.getByRole('dialog').elements()).toHaveLength(1)
		expect(cancel.hasAttribute('data-vn-armed')).toBe(true)
		expect(document.activeElement).toBe(cancel)
		await title.click()
		expect(cancel.hasAttribute('data-vn-armed')).toBe(false)
		await userEvent.keyboard('{Escape}')
		expect(page.getByRole('dialog').elements()).toHaveLength(1)
		expect(cancel.hasAttribute('data-vn-armed')).toBe(true)
		await title.click()
		await page
			.elementLocator(requireValue(document.getElementById('board-editor')))
			.click({ position: { x: 8, y: 8 } })
		expect(page.getByRole('dialog').elements()).toHaveLength(1)
		expect(cancel.hasAttribute('data-vn-armed')).toBe(true)
		expect(title.element()).toHaveProperty('value', 'Draft card')
		await dialog.getByRole('button', { name: 'Confirm', exact: true }).click()
		await waitForCondition(
			'the armed Cancel discards and closes',
			() => page.getByRole('dialog').elements().length === 0,
		)
		expect(page.getByRole('listitem', { name: 'Draft card', exact: true }).elements()).toHaveLength(
			0,
		)
	})
})

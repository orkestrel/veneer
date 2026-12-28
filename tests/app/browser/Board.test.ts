import { requireValue, waitForCondition } from '@orkestrel/test'
import {
	clickAccessibleWithin,
	matchesColor,
	pressKeys,
	readClasses,
	readColorContrast,
	readName,
	readPerception,
	readRole,
	readStyle,
	readToken,
} from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { VeneerRegistry, createBootstrapModalPlugin } from '@src/browser'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { BOARD_COLUMNS, PACK_STORAGE } from '../../../app/browser/constants.js'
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
			const card = requireValue(document.querySelector<HTMLElement>('[data-vn-key="RB-3"]'))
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
			const card = requireValue(document.querySelector<HTMLElement>('[data-vn-key="RB-3"]'))
			const headings = Array.from(card.querySelectorAll('.dropdown-menu h3'))
			expect(headings.map((heading) => heading.textContent)).toStrictEqual(['Order', 'Stage'])
			expect(headings.filter((heading) => readPaintedContrast(heading) < 4.5)).toStrictEqual([])
		},
	)

	it.each(LOOKS)(
		'reads the due dates, owner stacks, and column badges over their contrast bars in the %s pack and %s mode',
		async (_pack, mode, packed) => {
			await page.viewport(390, 844)
			await applyPack(packed)
			await applyTheme(mode)
			await waitForPaint()
			const board = requireValue(document.querySelector<HTMLElement>('#board'))
			const due = Array.from(board.querySelectorAll<HTMLElement>('[data-card-due]')).filter(
				(element) => element.checkVisibility(),
			)
			const avatars = Array.from(board.querySelectorAll<HTMLElement>('[data-card-owners] .avatar'))
			const badges = Array.from(board.querySelectorAll<HTMLElement>('[data-board-badge]'))
			expect(due.length).toBeGreaterThan(0)
			expect(avatars.length).toBeGreaterThan(0)
			expect(badges).toHaveLength(3)
			expect(
				[...due, ...avatars, ...badges].filter((element) => readPaintedContrast(element) < 4.5),
			).toStrictEqual([])
			expect(
				due.filter(
					(element) =>
						readColorContrast(
							element,
							readStyle(requireValue(element.querySelector('svg')), 'color'),
						) < 3,
				),
			).toStrictEqual([])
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
		const card = requireValue(document.querySelector<HTMLElement>('[data-vn-key="RB-3"]'))
		const lock = requireValue(card.querySelector<HTMLElement>('[data-card-lock]'))
		expect([lock.checkVisibility(), lock.innerText]).toStrictEqual([
			true,
			'Needs Review navigation labels and Test preference recovery.',
		])
		const grip = requireValue(card.querySelector<HTMLElement>('[draggable="true"]'))
		grip.focus()
		await pressKeys('{Alt>}{ArrowRight}{/Alt}')
		expect(card.parentElement?.id).toBe('board-progress')
		await pressKeys('{Alt>}{ArrowRight}{/Alt}')
		expect(card.parentElement?.id).toBe('board-progress')
		expect(readPerception('Board status')).toBe(WAITS)
		expect(document.activeElement).toBe(grip)
		await clickAccessibleWithin('Plan a release', 'button', 'Move Test preference recovery')
		await clickAccessibleWithin('Plan a release', 'button', 'Next stage Test preference recovery')
		expect(lock.innerText).toBe('Needs Review navigation labels.')
		await clickAccessibleWithin('Plan a release', 'button', 'Move Publish the release')
		expect(
			requireValue(card.querySelector<HTMLButtonElement>('button[command="--forward"]')).disabled,
		).toBe(true)
		await pressKeys('{Escape}')
		grip.focus()
		await pressKeys('{Alt>}{ArrowRight}{/Alt}')
		expect(card.parentElement?.id).toBe('board-progress')
		expect(readPerception('Board status')).toBe('Publish the release waits for 1 card.')
		for (const stage of ['board-progress', 'board-complete']) {
			await clickAccessibleWithin('Plan a release', 'button', 'Move Review navigation labels')
			await clickAccessibleWithin('Plan a release', 'button', 'Next stage Review navigation labels')
			expect(document.getElementById(stage)?.querySelector('[data-vn-key="RB-1"]')).not.toBe(null)
		}
		expect(readPerception('Board status')).toBe('Publish the release can move to Complete.')
		expect(lock.checkVisibility()).toBe(false)
		grip.focus()
		await pressKeys('{Alt>}{ArrowRight}{/Alt}')
		expect(card.parentElement?.id).toBe('board-complete')
		expect(document.activeElement).toBe(grip)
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
		const card = requireValue(document.querySelector('[data-vn-key="RB-3"]'))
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
		).toStrictEqual([
			'Walk the keyboard flow',
			'Test preference recovery',
			'Check contrast in dark mode',
		])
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
		const card = requireValue(document.querySelector('[data-vn-key="RB-1"]'))
		expect(card.querySelector<HTMLElement>('[data-card-lock]')?.innerText).toBe(
			'Needs Walk the keyboard flow.',
		)
	})

	it('names each column region by its title and its card count, with the noun in the singular for one', async () => {
		await buildShowcase()
		const board = page.getByRole('region', { name: 'Plan a release', exact: true }).element()
		expect(readBoardRegions(board)).toStrictEqual([
			'region "Planned 3 cards"',
			'region "In progress 2 of 3 cards"',
			'region "Complete 0 cards"',
		])
		await clickAccessibleWithin('Plan a release', 'button', 'Move Test preference recovery')
		await clickAccessibleWithin('Plan a release', 'button', 'Next stage Test preference recovery')
		expect(readBoardRegions(board)).toStrictEqual([
			'region "Planned 3 cards"',
			'region "In progress 1 of 3 cards"',
			'region "Complete 1 card"',
		])
		// The visible badge keeps its figure alone, and no generic element carries a name of its own.
		expect(
			[...board.querySelectorAll('[data-board-count]')].map((count) => count.textContent),
		).toStrictEqual(['3', '1 of 3', '1'])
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
		const card = requireValue(document.querySelector<HTMLElement>('[data-vn-key="RB-3"]'))
		expect(card.classList.contains('tile')).toBe(true)
		const box = page.getByRole('checkbox', { name: 'Select Publish the release', exact: true })
		await box.click()
		await waitForPaint()
		expect(card.classList.contains('border-primary')).toBe(false)
		expect(card.classList.contains('bg-primary-subtle')).toBe(false)
		expect(
			matchesColor(readStyle(card, 'background-color'), readToken(card, '--bs-primary-bg-subtle')),
		).toBe(true)
		expect(matchesColor(readStyle(card, 'border-top-color'), readToken(card, '--bs-primary'))).toBe(
			true,
		)
		expect(readStyle(card, 'content', '::before')).toBe('none')
		expect(
			readPaintedContrast(requireValue(card.querySelector('[data-card-title]'))),
		).toBeGreaterThanOrEqual(4.5)
		expect(clear.checkVisibility({ visibilityProperty: true })).toBe(true)
		expect(columns.getBoundingClientRect().top + scrollY).toBe(top)
		requireValue(document.querySelector<HTMLElement>('[data-vn-key="RB-3"] [draggable]')).focus()
		await pressKeys('{Alt>}{ArrowRight}{/Alt}')
		await pressKeys('{Alt>}{ArrowRight}{/Alt}')
		expect(readPerception('Board status')).toBe(WAITS)
		expect(columns.getBoundingClientRect().top + scrollY).toBe(top)
		await page.getByRole('button', { name: 'Clear', exact: true }).click()
		await waitForPaint()
		expect(
			matchesColor(readStyle(card, 'background-color'), readToken(card, '--bs-primary-bg-subtle')),
		).toBe(false)
		expect(clear.checkVisibility({ visibilityProperty: true })).toBe(false)
		expect(document.activeElement).toBe(box.element())
		expect(columns.getBoundingClientRect().top + scrollY).toBe(top)
	})

	it('keeps Save in place while Cancel is armed, and closes the editor on its second press', async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
		await page.getByRole('button', { name: 'Edit Review navigation labels', exact: true }).click()
		const dialog = page.getByRole('dialog', { name: 'Edit card', exact: true })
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
		).toStrictEqual(['RB-3'])
		expect(
			[...requireValue(document.getElementById('board-complete')).children].map((card) =>
				card.getAttribute('data-vn-key'),
			),
		).toStrictEqual(['RB-1', 'RB-2'])
		expect(document.querySelectorAll('[data-board-select]:checked').length).toBe(2)
		expect(document.querySelector('[data-board-selection]')?.textContent).toBe(
			'2 cards selected in Complete.',
		)
		expect(readPerception('Board status')).toBe('2 cards moved to Complete, positions 1–2.')
	})

	it('updates the In progress limit badge through 2 of 3, 3 of 3, and 4 of 3, warns over the limit, and refuses no move', async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
		const badge = requireValue(document.querySelector<HTMLElement>('[data-board-badge="progress"]'))
		const count = requireValue(document.querySelector<HTMLElement>('[data-board-count="progress"]'))
		expect([count.textContent, badge.classList.contains('text-bg-secondary')]).toStrictEqual([
			'2 of 3',
			true,
		])
		await clickAccessibleWithin('Plan a release', 'button', 'Move Review navigation labels')
		await clickAccessibleWithin('Plan a release', 'button', 'Next stage Review navigation labels')
		expect([count.textContent, badge.classList.contains('text-bg-warning')]).toStrictEqual([
			'3 of 3',
			true,
		])
		await clickAccessibleWithin('Plan a release', 'button', 'Move Walk the keyboard flow')
		await clickAccessibleWithin('Plan a release', 'button', 'Next stage Walk the keyboard flow')
		expect([count.textContent, badge.classList.contains('text-bg-danger')]).toStrictEqual([
			'4 of 3',
			true,
		])
		expect(document.querySelector('[data-vn-key="RB-2"]')?.parentElement?.id).toBe('board-progress')
		expect(readPerception('Board status')).toBe(
			'Walk the keyboard flow moved to In progress. In progress is over its limit of 3.',
		)
		expect(readPaintedContrast(badge)).toBeGreaterThanOrEqual(4.5)
		await page.viewport(390, 844)
		await waitForPaint()
		expect(document.documentElement.scrollWidth).toBe(document.documentElement.clientWidth)
	})

	it('adds a card on Enter in a lane quick add, keeps focus in the field, announces it, and refuses an empty submit at 390 px and 1280 px', async () => {
		await page.viewport(390, 844)
		await buildShowcase()
		await waitForPaint()
		const board = requireValue(document.querySelector<HTMLElement>('#board'))
		// Quick-add buttons are icon alone, each named for its lane so no shown controls collide.
		const buttons = ['Planned', 'In progress', 'Complete'].map((lane) =>
			page.getByRole('button', { name: `Add to ${lane}`, exact: true }).element(),
		)
		expect(buttons.map((button) => button.textContent.trim())).toStrictEqual(['', '', ''])
		expect(buttons.every((button) => button.querySelector('svg.bi-plus-lg') !== null)).toBe(true)
		const planned = page.getByRole('textbox', { name: 'Add to Planned', exact: true })
		await page.getByRole('button', { name: 'Add to Planned', exact: true }).click()
		expect(planned.element().classList.contains('is-invalid')).toBe(true)
		expect(planned.element().getAttribute('aria-invalid')).toBe('true')
		const quickError = requireValue(board.querySelector<HTMLElement>('#board-quick-planned-error'))
		expect(quickError.checkVisibility()).toBe(true)
		expect(quickError.textContent).toBe('Enter a card title.')
		expect(document.activeElement).toBe(planned.element())
		await planned.fill('Verify port schedule')
		await pressKeys('{Enter}')
		expect(document.activeElement).toBe(planned.element())
		expect(planned.element().classList.contains('is-invalid')).toBe(false)
		expect(readPerception('Board status')).toBe('Added RB-6 to Planned.')
		expect(document.querySelector('[data-board-total]')?.textContent).toBe('6 cards')
		expect(
			document.getElementById('board-planned')?.lastElementChild?.getAttribute('data-vn-key'),
		).toBe('RB-6')
		expect(document.documentElement.scrollWidth).toBe(document.documentElement.clientWidth)
		await page.viewport(1280, 900)
		await waitForPaint()
		const progress = page.getByRole('textbox', { name: 'Add to In progress', exact: true })
		await progress.fill('Check dock signage')
		await pressKeys('{Enter}')
		expect(document.querySelector('[data-board-count="progress"]')?.textContent).toBe('3 of 3')
		expect(readPerception('Board status')).toBe('Added RB-7 to In progress.')
		await progress.fill('Confirm berth manifest')
		await pressKeys('{Enter}')
		expect(document.querySelector('[data-board-count="progress"]')?.textContent).toBe('4 of 3')
		expect(readPerception('Board status')).toBe(
			'Added RB-8 to In progress. In progress is over its limit of 3.',
		)
		expect(document.activeElement).toBe(progress.element())
	})

	it('filters by label with hidden cards and empty lane copy, holds pointer drags still while filtered, and restores dragging after clearing', async () => {
		await page.viewport(1280, 1100)
		await buildShowcase()
		await waitForPaint()
		const board = requireValue(document.querySelector<HTMLElement>('#board'))
		// Top-row Add left the toolbar, and the Label filter sits in the toolbar above the lanes.
		expect(board.querySelector('[data-board-add]')).toBe(null)
		const filter = page.getByRole('combobox', { name: 'Label', exact: true })
		expect(filter.element().getBoundingClientRect().top).toBeLessThan(
			requireValue(board.querySelector<HTMLElement>('[data-board-columns]')).getBoundingClientRect()
				.top,
		)
		await filter.selectOptions('Accessibility')
		expect(document.querySelector('[data-board-total]')?.textContent).toBe('2 of 5 cards shown')
		expect(
			['RB-1', 'RB-2', 'RB-3', 'RB-4', 'RB-5'].map(
				(id) => requireValue(board.querySelector<HTMLElement>(`[data-vn-key="${id}"]`)).hidden,
			),
		).toStrictEqual([true, false, true, true, false])
		expect(
			requireValue(board.querySelector<HTMLElement>('#board-complete')).getAttribute(
				'data-vn-hint',
			),
		).toBe('No cards with this label.')
		expect(
			getComputedStyle(
				requireValue(board.querySelector<HTMLElement>('#board-complete')),
				'::before',
			).content,
		).toBe('"No cards with this label."')
		await userEvent.dragAndDrop(
			page.getByRole('button', { name: 'Drag Walk the keyboard flow', exact: true }),
			page.getByRole('list', { name: 'In progress', exact: true }),
		)
		expect(readPerception('Board status')).toBe('Clear the label filter to move cards.')
		expect(board.querySelector('[data-board-state]')?.getAttribute('data-vn-tone')).toBe('warning')
		expect(board.querySelector('[data-vn-key="RB-2"]')?.parentElement?.id).toBe('board-planned')
		await filter.selectOptions('Content')
		expect(document.querySelector('[data-board-total]')?.textContent).toBe('1 of 5 cards shown')
		expect(
			requireValue(board.querySelector<HTMLElement>('#board-progress')).getAttribute(
				'data-vn-hint',
			),
		).toBe('No cards with this label.')
		await filter.selectOptions('')
		await waitForPaint()
		expect(document.querySelector('[data-board-total]')?.textContent).toBe('5 cards')
		expect(
			[...requireValue(document.getElementById('board-planned')).children].map((card) =>
				card.getAttribute('data-vn-key'),
			),
		).toStrictEqual(['RB-1', 'RB-2', 'RB-3'])
		expect(
			[...requireValue(document.getElementById('board-progress')).children].map((card) =>
				card.getAttribute('data-vn-key'),
			),
		).toStrictEqual(['RB-4', 'RB-5'])
		requireValue(board.querySelector('[data-board-columns]')).scrollIntoView({
			block: 'center',
			behavior: 'instant',
		})
		await waitForPaint()
		await userEvent.dragAndDrop(
			page.getByRole('button', { name: 'Drag Walk the keyboard flow', exact: true }),
			page.getByRole('list', { name: 'Complete', exact: true }),
		)
		expect([
			board.querySelector('[data-vn-key="RB-2"]')?.parentElement?.id,
			readPerception('Board status'),
		]).toStrictEqual(['board-complete', 'Walk the keyboard flow moved to Complete.'])
		// On a phone the Label filter takes the full row with no sideways scroll.
		await page.viewport(390, 844)
		await waitForPaint()
		const toolbar = requireValue(board.querySelector<HTMLElement>('.row'))
		expect(filter.element().getBoundingClientRect().width).toBeGreaterThan(
			toolbar.getBoundingClientRect().width - 36,
		)
		expect(document.documentElement.scrollWidth).toBe(document.documentElement.clientWidth)
	})

	it('saves edited label, due date, owners, and needs from the card editor and updates the card foot', async () => {
		await page.viewport(390, 844)
		await buildShowcase()
		await page.getByRole('button', { name: 'Edit Review navigation labels', exact: true }).click()
		const dialog = page.getByRole('dialog', { name: 'Edit card', exact: true })
		await expect.element(dialog).toBeVisible()
		await dialog
			.getByRole('group', { name: 'Label', exact: true })
			.getByRole('radio', { name: 'Quality', exact: true })
			.click()
		await dialog.getByLabelText('Due', { exact: true }).fill('2025-01-15')
		const owners = dialog.getByRole('group', { name: 'Owners', exact: true }).getByRole('checkbox')
		expect(owners.elements()).toHaveLength(3)
		expect(
			owners
				.elements()
				.filter((box) => requireValue(box.closest('label')).getBoundingClientRect().height < 44),
		).toStrictEqual([])
		await dialog.getByRole('checkbox', { name: 'Dana Ortiz', exact: true }).click()
		await dialog.getByRole('button', { name: 'Cancel', exact: true }).click()
		expect(readPerception('Card editor status')).toBe('Press Cancel again to drop your changes.')
		await dialog.getByRole('button', { name: 'Save', exact: true }).click()
		await waitForCondition(
			'the editor closes',
			() => document.querySelector('#board-editor.show') === null,
		)
		const card = requireValue(document.querySelector<HTMLElement>('[data-vn-key="RB-1"]'))
		expect(card.querySelector('[data-card-tag]')?.textContent).toBe('Quality')
		const due = requireValue(card.querySelector<HTMLElement>('[data-card-due]'))
		expect(due.textContent).toBe('Overdue, 15 Jan')
		expect(due.classList.contains('text-danger-emphasis')).toBe(true)
		expect(due.querySelector('svg.bi-exclamation-octagon')).not.toBe(null)
		expect(due.querySelector('time')?.getAttribute('datetime')).toBe('2025-01-15')
		const stack = requireValue(card.querySelector<HTMLElement>('[data-card-owners]'))
		expect(stack.getAttribute('aria-label')).toBe('Owners: Kai Ito, Mira Haddad, Dana Ortiz')
		expect(
			Array.from(stack.querySelectorAll('.avatar'), (avatar) => avatar.textContent),
		).toStrictEqual(['K', 'M', 'D'])
	})

	it('keeps the card foot on one line at 390 px with a due date or overdue mark and three owners, and gives every shown control a unique role and name', async () => {
		await page.viewport(390, 844)
		await buildShowcase()
		// Give the overdue card with the longest id all three owners to test the tightest foot.
		await page.getByRole('button', { name: 'Edit Test preference recovery', exact: true }).click()
		const dialog = page.getByRole('dialog', { name: 'Edit card', exact: true })
		await expect.element(dialog).toBeVisible()
		await dialog.getByRole('checkbox', { name: 'Kai Ito', exact: true }).click()
		await dialog.getByRole('checkbox', { name: 'Dana Ortiz', exact: true }).click()
		await dialog.getByRole('button', { name: 'Save', exact: true }).click()
		await waitForCondition(
			'the editor closes',
			() => document.querySelector('#board-editor.show') === null,
		)
		await waitForPaint()
		const board = requireValue(document.querySelector<HTMLElement>('#board'))
		expect(document.documentElement.scrollWidth).toBe(document.documentElement.clientWidth)
		for (const id of ['RB-3', 'RB-4']) {
			const card = requireValue(board.querySelector<HTMLElement>(`[data-vn-key="${id}"]`))
			const cardRect = card.getBoundingClientRect()
			const foot = requireValue(card.querySelector<HTMLElement>('[data-card-foot]'))
			const key = requireValue(foot.querySelector<HTMLElement>('[data-card-id]'))
			const due = requireValue(foot.querySelector<HTMLElement>('[data-card-due]'))
			const owners = requireValue(foot.querySelector<HTMLElement>('[data-card-owners]'))
			const keyBox = key.getBoundingClientRect()
			const dueBox = due.getBoundingClientRect()
			const ownersBox = owners.getBoundingClientRect()
			expect(
				new Set(readLineBoxes(key).map((box) => Math.round(box.top))).size,
				`${id} id lines`,
			).toBe(1)
			expect(
				new Set(readLineBoxes(due).map((box) => Math.round(box.top))).size,
				`${id} due lines`,
			).toBe(1)
			expect(keyBox.right, `${id} id before due`).toBeLessThanOrEqual(dueBox.left + 0.5)
			expect(dueBox.right, `${id} due before owners`).toBeLessThanOrEqual(ownersBox.left + 0.5)
			expect(
				[keyBox, dueBox, ownersBox].filter(
					(box) =>
						box.left < cardRect.left ||
						box.right > cardRect.right ||
						box.top >= ownersBox.bottom ||
						box.bottom <= ownersBox.top,
				),
				`${id} foot boxes inside one row`,
			).toStrictEqual([])
			expect(owners.querySelectorAll('.avatar')).toHaveLength(3)
			expect(due.querySelector('time')?.getAttribute('datetime')).toMatch(/^\d{4}-\d{2}-\d{2}$/u)
		}
		// Every shown control in the board carries a distinct role and accessible name.
		const controls = Array.from(
			board.querySelectorAll<HTMLElement>('button, input, select, textarea, a[href]'),
		).filter((control) => control.checkVisibility({ visibilityProperty: true }))
		const pairs = controls.map((control) => `${readRole(control)}:${readName(control)}`)
		expect(pairs.filter((pair, index) => pairs.indexOf(pair) !== index)).toStrictEqual([])
	})

	it('disables Next stage on an In progress card with an open need and enables it after the last need ships', async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
		const board = requireValue(document.querySelector<HTMLElement>('#board'))
		await clickAccessibleWithin('Plan a release', 'button', 'Move Publish the release')
		await clickAccessibleWithin('Plan a release', 'button', 'Next stage Publish the release')
		await clickAccessibleWithin('Plan a release', 'button', 'Move Publish the release')
		const forward = requireValue(
			board.querySelector<HTMLButtonElement>(
				'button[command="--forward"][aria-label="Next stage Publish the release"]',
			),
		)
		expect(forward.disabled).toBe(true)
		await pressKeys('{Escape}')
		await clickAccessibleWithin('Plan a release', 'button', 'Move Test preference recovery')
		await clickAccessibleWithin('Plan a release', 'button', 'Next stage Test preference recovery')
		await clickAccessibleWithin('Plan a release', 'button', 'Move Review navigation labels')
		await clickAccessibleWithin('Plan a release', 'button', 'Next stage Review navigation labels')
		await clickAccessibleWithin('Plan a release', 'button', 'Move Review navigation labels')
		await clickAccessibleWithin('Plan a release', 'button', 'Next stage Review navigation labels')
		await clickAccessibleWithin('Plan a release', 'button', 'Move Publish the release')
		const enabled = requireValue(
			board.querySelector<HTMLButtonElement>(
				'button[command="--forward"][aria-label="Next stage Publish the release"]',
			),
		)
		expect(enabled.disabled).toBe(false)
	})

	it('clears the title refusal on the first valid keystroke in the card editor', async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
		await page.getByRole('button', { name: 'Edit Review navigation labels', exact: true }).click()
		const dialog = page.getByRole('dialog', { name: 'Edit card', exact: true })
		const title = dialog.getByRole('textbox', { name: 'Card title (required)', exact: true })
		await expect.element(title).toBeVisible()
		await title.fill('')
		await dialog.getByRole('button', { name: 'Save', exact: true }).click()
		expect(title.element().classList.contains('is-invalid')).toBe(true)
		expect(title.element().getAttribute('aria-invalid')).toBe('true')
		expect(dialog.element().textContent).toContain('Enter a card title.')
		await title.fill('R')
		expect(title.element().classList.contains('is-invalid')).toBe(false)
		expect(title.element().getAttribute('aria-invalid')).not.toBe('true')
	})

	it('assigns RB-1 through RB-5 to the sample cards, resolves every sample need, and numbers added cards from RB-6', async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
		const sampleCards = BOARD_COLUMNS.flatMap((column) => column.cards)
		const sampleIds = sampleCards.map((card) => card.id)
		expect(sampleIds).toStrictEqual(['RB-1', 'RB-2', 'RB-3', 'RB-4', 'RB-5'])
		expect(
			sampleCards.flatMap((card) => card.needs ?? []).filter((need) => !sampleIds.includes(need)),
		).toStrictEqual([])
		expect(sampleCards.find((card) => card.id === 'RB-3')?.needs).toStrictEqual(['RB-1', 'RB-4'])
		const planned = page.getByRole('textbox', { name: 'Add to Planned', exact: true })
		await planned.fill('Verify port schedule')
		await pressKeys('{Enter}')
		expect(
			document.getElementById('board-planned')?.lastElementChild?.getAttribute('data-vn-key'),
		).toBe('RB-6')
		expect(readPerception('Board status')).toBe('Added RB-6 to Planned.')
	})

	it('states the move before the limit warning when a move puts a lane over its limit', async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
		await clickAccessibleWithin('Plan a release', 'button', 'Move Review navigation labels')
		await clickAccessibleWithin('Plan a release', 'button', 'Next stage Review navigation labels')
		await clickAccessibleWithin('Plan a release', 'button', 'Move Walk the keyboard flow')
		await clickAccessibleWithin('Plan a release', 'button', 'Next stage Walk the keyboard flow')
		expect(readPerception('Board status')).toBe(
			'Walk the keyboard flow moved to In progress. In progress is over its limit of 3.',
		)
	})

	it('shows the hint of a lane with no card and of a lane whose cards the filter hides, and none on a lane that shows a card', async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
		const board = requireValue(document.querySelector<HTMLElement>('#board'))
		expect(board.querySelectorAll('[data-board-empty]')).toHaveLength(0)
		const complete = requireValue(board.querySelector<HTMLElement>('#board-complete'))
		const progress = requireValue(board.querySelector<HTMLElement>('#board-progress'))
		expect(complete.getAttribute('data-vn-hint')).toBe('Drop a card here, or use its menu.')
		expect(getComputedStyle(complete, '::before').content).toBe(
			'"Drop a card here, or use its menu."',
		)
		const filter = page.getByRole('combobox', { name: 'Label', exact: true })
		await filter.selectOptions('Content')
		expect(complete.getAttribute('data-vn-hint')).toBe('No cards with this label.')
		expect(getComputedStyle(complete, '::before').content).toBe('"No cards with this label."')
		expect(progress.getAttribute('data-vn-hint')).toBe('No cards with this label.')
		expect(getComputedStyle(progress, '::before').content).toBe('"No cards with this label."')
		expect(
			getComputedStyle(requireValue(board.querySelector<HTMLElement>('#board-planned')), '::before')
				.content,
		).toBe('none')
	})

	it('focuses the autofocus title field on open and returns focus after closing the editor or a card move menu', async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
		const board = requireValue(document.querySelector<HTMLElement>('#board'))
		const titleInput = requireValue(board.querySelector<HTMLInputElement>('#board-card-title'))
		expect(titleInput.hasAttribute('autofocus')).toBe(true)
		const editButton = page
			.getByRole('button', { name: 'Edit Review navigation labels', exact: true })
			.element()
		await page.getByRole('button', { name: 'Edit Review navigation labels', exact: true }).click()
		await waitForCondition(
			'the title field holds focus',
			() => document.activeElement === titleInput,
		)
		await page.getByRole('button', { name: 'Cancel', exact: true }).click()
		await waitForCondition(
			'focus returns to the edit button',
			() => document.activeElement === editButton,
		)
		const filter = page.getByRole('combobox', { name: 'Label', exact: true })
		const filterElement = requireValue(
			board.querySelector<HTMLSelectElement>('[data-board-filter]'),
		)
		await filter.selectOptions('Content')
		await page.getByRole('button', { name: 'Edit Review navigation labels', exact: true }).click()
		const dialog = page.getByRole('dialog', { name: 'Edit card', exact: true })
		await dialog
			.getByRole('group', { name: 'Label', exact: true })
			.getByRole('radio', { name: 'Quality', exact: true })
			.click()
		await dialog.getByRole('button', { name: 'Save', exact: true }).click()
		await waitForCondition(
			'focus falls back to the label filter when the saved card hides',
			() => document.activeElement === filterElement,
		)
		await filter.selectOptions('')
		await clickAccessibleWithin('Plan a release', 'button', 'Move Review navigation labels')
		await clickAccessibleWithin('Plan a release', 'button', 'Next stage Review navigation labels')
		expect(document.activeElement).not.toBe(document.body)
		expect(document.getElementById('board-progress')?.contains(document.activeElement)).toBe(true)
	})

	it('arms Cancel on Close of a dirty card and restores the editor line on reopen', async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
		await page.getByRole('button', { name: 'Edit Review navigation labels', exact: true }).click()
		const dialog = page.getByRole('dialog', { name: 'Edit card', exact: true })
		const element = requireValue(document.querySelector<HTMLElement>('#board-editor'))
		const modal = requireValue(
			new VeneerRegistry(document).component(createBootstrapModalPlugin(), element),
		)
		const cancel = requireValue(element.querySelector<HTMLButtonElement>('[data-board-cancel]'))
		const warning = requireValue(element.querySelector<HTMLElement>('[data-board-warning]'))
		await waitForCondition('the editor opens', () => modal.phase === 'shown')
		await dialog
			.getByRole('group', { name: 'Label', exact: true })
			.getByRole('radio', { name: 'Quality', exact: true })
			.click()
		await dialog.getByRole('button', { name: 'Close editor', exact: true }).click()
		expect(modal.phase).toBe('shown')
		expect([...cancel.classList]).toStrictEqual(['btn', 'btn-danger'])
		expect(warning.getAttribute('data-vn-tone')).toBe('warning')
		expect(readPerception('Card editor status')).toBe('Press Cancel again to drop your changes.')
		await userEvent.click(cancel)
		await waitForCondition('the editor closes', () => modal.phase === 'hidden')
		await page.getByRole('button', { name: 'Edit Review navigation labels', exact: true }).click()
		await waitForCondition('the editor reopens', () => modal.phase === 'shown')
		expect([...cancel.classList]).toStrictEqual(['btn', 'btn-body'])
		expect(warning.getAttribute('data-vn-tone')).toBe('secondary')
		expect(readPerception('Card editor status')).toBe('Changes last for this page session.')
	})
})

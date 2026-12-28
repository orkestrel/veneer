import { requireValue } from '@orkestrel/test'
import {
	parkPointer,
	pressKeys,
	readAccessibilityNode,
	readClasses,
	readRing,
	readStyle,
	render,
} from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { ICONS, Rove, collectNames } from '@app/browser'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { PACK_STORAGE } from '../../../../app/browser/constants.js'
import group from '../../../../app/browser/sections/button-group.html?raw'
import menus from '../../../../app/browser/sections/dropdowns.html?raw'
import tabs from '../../../../app/browser/sections/navs-tabs.html?raw'
import {
	applyPack,
	applyTheme,
	buildShowcase,
	enterShowcaseRegion,
	readOverflow,
	readRove,
	resetShowcase,
	resolveSpecimen,
	scanCardSpecimen,
	waitForPaint,
} from '../../../setupBrowser.js'

const VIEWPORT = Object.freeze({ width: innerWidth, height: innerHeight })
const LOOKS = [
	['default', 'light', false],
	['default', 'dark', false],
	['One Half', 'light', true],
	['One Half', 'dark', true],
] as const
const FOLDS = ['Tabs behind More', 'Counted pills behind More'] as const
const WIDTHS = ['100%', '75%', '50%'] as const

describe('Rove', () => {
	describe.each(LOOKS)('specimens in the %s pack and %s mode', (_pack, mode, packed) => {
		// One mount serves every case of a look: each case closes its menus and returns the whole width.
		beforeAll(async () => {
			await page.viewport(1280, 844)
			await buildShowcase()
			await applyPack(packed)
			await applyTheme(mode)
			await waitForPaint()
		}, 120_000)

		afterAll(async () => {
			await parkPointer()
			localStorage.removeItem(PACK_STORAGE)
			await resetShowcase(VIEWPORT)
		})

		it('keeps the menu bar in one row and each of its menus inside the page at 390 px and 1280 px, with targets of 44 px on the phone, its text over 4.5:1, and a ring on the focused item', async () => {
			await enterShowcaseRegion('Dropdowns')
			const figure = resolveSpecimen('Menu bar')
			const bar = requireValue(figure.querySelector<HTMLElement>('[role="menubar"]'))
			const items = [...bar.querySelectorAll<HTMLElement>('[data-bs-toggle="dropdown"]')]
			expect(items).toHaveLength(3)
			for (const width of [390, 1280]) {
				await page.viewport(width, 844)
				await waitForPaint()
				expect(scanCardSpecimen(figure)).toStrictEqual([])
				expect(new Set(items.map((item) => item.getBoundingClientRect().top)).size).toBe(1)
				bar.scrollIntoView({ behavior: 'instant', block: 'center' })
				items[0]?.focus()
				await pressKeys('{Enter}')
				for (const item of items) {
					await waitForPaint()
					expect(readRove(bar).open).toStrictEqual([item.textContent.trim()])
					expect(readRing(item)).toBeDefined()
					const { left, right } = requireValue(item.nextElementSibling).getBoundingClientRect()
					expect([left >= 0, right <= width]).toStrictEqual([true, true])
					// The menu lies over the page, so its own edges count and the frame of the card does not.
					expect(
						scanCardSpecimen(figure).filter((finding) => !finding.startsWith('outside')),
					).toStrictEqual([])
					await pressKeys('{ArrowRight}')
				}
				await pressKeys('{Escape}')
			}
		}, 60_000)

		it.each(FOLDS)(
			'keeps the row of %s in one line inside its frame at each width, at 390 px and 1280 px, with its menu readable and its controls still',
			async (title) => {
				await enterShowcaseRegion('Navs and tabs')
				const figure = resolveSpecimen(title)
				const row = requireValue(figure.querySelector<HTMLElement>('[data-vn-overflow]'))
				const buttons = [...figure.querySelectorAll<HTMLElement>('[data-rove-width]')]
				expect(buttons.map(({ innerText }) => innerText.trim())).toStrictEqual([...WIDTHS])
				for (const width of [390, 1280]) {
					await page.viewport(width, 844)
					await waitForPaint()
					const places = new Set<string>()
					const counts: number[] = []
					for (const button of buttons) {
						button.focus()
						await pressKeys('{Enter}')
						await waitForPaint()
						expect(document.activeElement).toBe(button)
						places.add(
							[...buttons, figure]
								.map((part) => part.getBoundingClientRect())
								.map(({ top, height }) => `${top + scrollY} ${height}`)
								.join(),
						)
						expect(scanCardSpecimen(figure)).toStrictEqual([])
						expect(
							figure
								.querySelector('[data-vn-tone="secondary"] .status-dot')
								?.checkVisibility({ visibilityProperty: true }),
						).toBe(true)
						const shown = [...row.children].filter((item) => item.checkVisibility())
						expect(
							new Set(shown.map((item) => Math.round(item.getBoundingClientRect().top))).size,
						).toBe(1)
						const { menu } = readOverflow(row)
						counts.push(menu.length)
						expect(figure.querySelector('[role="status"]')?.textContent).toMatch(
							new RegExp(menu.length === 0 ? '^Every ' : `^${menu.length} `, 'u'),
						)
					}
					// No narrower row holds more items than a wider one.
					expect(counts).toStrictEqual(counts.toSorted((left, right) => left - right))
					expect(counts.at(-1)).toBeGreaterThan(counts[0] ?? 0)
					expect(places.size).toBe(1)
					requireValue(
						row.querySelector<HTMLElement>('[data-vn-overflow-more] > [data-bs-toggle]'),
					).focus()
					await pressKeys('{Enter}')
					await waitForPaint()
					expect(
						scanCardSpecimen(figure).filter((finding) => !finding.startsWith('outside')),
					).toStrictEqual([])
					const { left, right } = requireValue(
						row.querySelector('.dropdown-menu'),
					).getBoundingClientRect()
					expect([left >= 0, right <= width]).toStrictEqual([true, true])
					await pressKeys('{Escape}')
					await userEvent.click(requireValue(buttons[0]))
				}
				await waitForPaint()
				expect(readOverflow(row)).toMatchObject({ menu: [], more: 'gone' })
			},
			120_000,
		)
	})

	describe('behavior', () => {
		beforeAll(async () => {
			await page.viewport(1280, 844)
			await buildShowcase()
		}, 120_000)

		beforeEach(async () => {
			await page.viewport(390, 844)
			await waitForPaint()
		})

		afterAll(async () => {
			await parkPointer()
			await resetShowcase(VIEWPORT)
		})

		it('opens the menus of a bar side by side by the keys and a mouse, runs an item by its key, and says the result', async () => {
			await enterShowcaseRegion('Dropdowns')
			const figure = resolveSpecimen('Menu bar')
			const bar = requireValue(figure.querySelector<HTMLElement>('[role="menubar"]'))
			const line = requireValue(figure.querySelector<HTMLElement>('[role="status"]'))
			const [load, view, help] = [
				...bar.querySelectorAll<HTMLElement>('[data-bs-toggle="dropdown"]'),
			]
			bar.scrollIntoView({ behavior: 'instant', block: 'center' })
			requireValue(load).focus()
			for (const [keys, focus, stop, open] of [
				['{ArrowRight}', 'View', 'View', []],
				['{ArrowLeft}{ArrowLeft}', 'Help', 'Help', []],
				['{ArrowRight}{Enter}', 'Load', 'Load', ['Load']],
				['{ArrowRight}', 'View', 'View', ['View']],
				['{ArrowDown}', 'MapM', 'View', ['View']],
				['{ArrowRight}', 'Help', 'Help', ['Help']],
				['{Escape}', 'Help', 'Help', []],
			] as const) {
				await pressKeys(keys)
				expect([keys, readRove(bar)]).toStrictEqual([keys, { focus, stops: [stop], open }])
			}
			await userEvent.click(requireValue(load))
			await userEvent.hover(requireValue(view))
			expect(readRove(bar)).toStrictEqual({ focus: 'View', stops: ['View'], open: ['View'] })
			await pressKeys('{ArrowDown}{Enter}')
			expect([line.textContent, readRove(bar)]).toStrictEqual([
				'The view is the map.',
				{ focus: 'View', stops: ['View'], open: [] },
			])
			// The key of an item runs it from anywhere in the bar.
			await pressKeys('p')
			expect(line.textContent).toBe('Load NL-4108 went to the printer.')
			expect((await readAccessibilityNode(requireValue(help))).role).toBe('menuitem')
			expect((await readAccessibilityNode(bar)).name).toMatch(/^Load NL-4108$/iu)
		}, 60_000)

		it('folds the tabs of a narrow row, selects a folded tab by the arrow keys inside the open menu, and brings each tab back', async () => {
			await enterShowcaseRegion('Navs and tabs')
			const figure = resolveSpecimen('Tabs behind More')
			const row = requireValue(figure.querySelector<HTMLElement>('[data-vn-overflow]'))
			const line = requireValue(figure.querySelector<HTMLElement>('[role="status"]'))
			const scope = page.elementLocator(figure)
			await userEvent.click(scope.getByRole('button', { name: '75%' }))
			await waitForPaint()
			const { row: shown, menu } = readOverflow(row)
			expect([...shown, ...menu]).toStrictEqual(['Parcels', 'Lanes', 'Drivers', 'Claims'])
			expect(line.textContent).toBe(`${menu.length} tabs are behind More.`)
			await userEvent.click(scope.getByRole('tab', { name: requireValue(shown.at(-1)) }))
			await pressKeys('{ArrowRight}')
			await waitForPaint()
			expect([readRove(row).focus, readOverflow(row).open, readOverflow(row).more]).toStrictEqual([
				menu[0],
				true,
				'current',
			])
			const tab = requireValue(document.activeElement)
			const pane = requireValue(figure.querySelector('.tab-pane.active'))
			expect(pane.id).toBe(tab.getAttribute('aria-controls'))
			await pressKeys('{Escape}')
			await userEvent.click(scope.getByRole('button', { name: '100%' }))
			await page.viewport(1280, 844)
			await waitForPaint()
			expect(readOverflow(row)).toStrictEqual({
				row: ['Parcels', 'Lanes', 'Drivers', 'Claims'],
				menu: [],
				more: 'gone',
				open: false,
			})
			expect([line.textContent, tab.classList.contains('active')]).toStrictEqual([
				'Every tab is in the row.',
				true,
			])
		}, 60_000)

		it('keeps the count of a folded pill in the menu, shows its records after a press, and marks More as the current one', async () => {
			await enterShowcaseRegion('Navs and tabs')
			const figure = resolveSpecimen('Counted pills behind More')
			const row = requireValue(figure.querySelector<HTMLElement>('[data-vn-overflow]'))
			const scope = page.elementLocator(figure)
			await userEvent.click(scope.getByRole('button', { name: '50%' }))
			await waitForPaint()
			expect(readOverflow(row).menu.at(-1)).toBe('Claims 1')
			await userEvent.click(scope.getByRole('button', { name: 'More' }))
			await userEvent.click(scope.getByRole('link', { name: 'Claims 1' }))
			await waitForPaint()
			expect(readOverflow(row)).toMatchObject({ more: 'current', open: false })
			expect(readRove(row).focus).toBe('More')
			expect(
				[...row.querySelectorAll('[aria-current="page"]')].map((link) => link.textContent.trim()),
			).toStrictEqual([expect.stringMatching(/^Claims/u)])
			expect(row.querySelectorAll('[data-rove-link].active')).toHaveLength(0)
			expect(figure.querySelector<HTMLElement>('.level > .active')?.innerText).toBe(
				'One claim is open for a broken seal.',
			)
			await userEvent.click(scope.getByRole('button', { name: '100%' }))
			await page.viewport(1280, 844)
			await waitForPaint()
			const current = requireValue(
				row.querySelector<HTMLElement>('[data-rove-link][aria-current="page"]'),
			)
			const idle = requireValue(
				row.querySelector<HTMLElement>('[data-rove-link]:not([aria-current])'),
			)
			expect(readStyle(current, 'background-color')).not.toBe(readStyle(idle, 'background-color'))
		}, 60_000)
	})

	describe('markup', () => {
		it.each([
			['button-group', group],
			['dropdowns', menus],
			['navs-tabs', tabs],
		])('draws the %s section with no custom style and only registry classes', (_name, markup) => {
			const root = render(markup)
			try {
				const admitted = new Set([
					...collectNames(CLASS_NAMES),
					'bi',
					...Object.keys(ICONS).map((name) => `bi-${name}`),
				])
				expect(root.querySelectorAll('[style]')).toHaveLength(0)
				expect([...readClasses(root)].filter((name) => !admitted.has(name))).toStrictEqual([])
			} finally {
				root.remove()
			}
		})

		it('starts nothing until a press and answers no control after destroy', () => {
			const root = render(tabs)
			const host = requireValue(root.querySelector<HTMLElement>('[data-rove]'))
			const before = root.innerHTML
			const rove = new Rove(host)
			try {
				expect([rove.element, rove.destroyed]).toStrictEqual([host, false])
				expect(root.innerHTML).toBe(before)
				const [whole, , half] = host.querySelectorAll<HTMLElement>('[data-rove-width]')
				half?.click()
				expect(host.querySelector('[data-rove-frame]')?.className).toContain('w-50')
				whole?.click()
				expect(root.innerHTML).toBe(before)
				rove.destroy()
				expect(rove.destroyed).toBe(true)
				half?.click()
				expect(root.innerHTML).toBe(before)
			} finally {
				rove.destroy()
				root.remove()
			}
		})
	})
})

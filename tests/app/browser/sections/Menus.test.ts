import { requireValue, waitForCondition } from '@orkestrel/test'
import {
	parkPointer,
	pressKeys,
	readClasses,
	readRing,
	readStyle,
	render,
} from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { ICONS, Menus, collectNames } from '@app/browser'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { PACK_STORAGE } from '../../../../app/browser/constants.js'
import markup from '../../../../app/browser/sections/dropdowns.html?raw'
import {
	readPaintedContrast,
	COMPONENT_WAIT,
	applyPack,
	applyTheme,
	buildShowcase,
	enterShowcaseRegion,
	readLineBoxes,
	resetShowcase,
	resolveSpecimen,
	waitForPaint,
} from '../../../setupBrowser.js'

const VIEWPORT = Object.freeze({ width: innerWidth, height: innerHeight })
const LOOKS = [
	['default', 'light', false],
	['default', 'dark', false],
	['One Half', 'light', true],
	['One Half', 'dark', true],
] as const
const SPECIMENS = [
	'Menu at the pointer',
	'Items with glyphs and keys',
	'Items with a tick',
	'Menu with a person',
	'Second lines and a locked item',
	'Submenus',
	'Menu bar',
] as const

describe('Menus', () => {
	describe.each(LOOKS)('specimens in the %s pack and %s mode at 390 px', (_pack, mode, packed) => {
		// One mount serves every case of a look: each case drives its own figure and closes its menus.
		beforeAll(async () => {
			await page.viewport(1280, 844)
			await buildShowcase()
			await enterShowcaseRegion('Dropdowns')
			await applyPack(packed)
			await applyTheme(mode)
			await page.viewport(390, 844)
			await waitForPaint()
		}, 60_000)

		afterAll(async () => {
			await parkPointer()
			localStorage.removeItem(PACK_STORAGE)
			await resetShowcase(VIEWPORT)
		})

		it.each(SPECIMENS)(
			'keeps the %s specimen inside its frame with a gap between its blocks at 390 px and 1280 px, its button ringed on focus, and its text over 4.5:1',
			async (title) => {
				const root = document.documentElement
				const figure = resolveSpecimen(title)
				const frame = requireValue(figure.firstElementChild)
				const toggle = requireValue(
					figure.querySelector<HTMLElement>('.btn[data-bs-toggle="dropdown"]'),
				)
				for (const width of [1280, 390]) {
					await page.viewport(width, 844)
					await waitForPaint()
					expect(root.scrollWidth).toBe(root.clientWidth)
					const edge = frame.getBoundingClientRect().right
					expect(readLineBoxes(frame).filter((box) => box.right > edge)).toStrictEqual([])
					const [block, line] = [...frame.children].map((element) =>
						element.getBoundingClientRect(),
					)
					expect(requireValue(line).top - requireValue(block).bottom).toBeGreaterThanOrEqual(4)
				}
				toggle.focus()
				await pressKeys('{Shift}')
				expect(readRing(toggle)).toBeDefined()
				expect(
					[...figure.querySelectorAll('p, .btn, [role="status"], figcaption *')].filter(
						(element) => element.checkVisibility() && readPaintedContrast(element) < 4.5,
					),
				).toStrictEqual([])
			},
			60_000,
		)

		it('opens three levels by the keys, each under its item and one step in, says the carrier, and returns the focus', async () => {
			const figure = resolveSpecimen('Submenus')
			const line = requireValue(figure.querySelector<HTMLElement>('[role="status"]'))
			const toggle = requireValue(figure.querySelector<HTMLElement>('.btn[aria-haspopup="menu"]'))
			const height = figure.getBoundingClientRect().height
			toggle.scrollIntoView({ behavior: 'instant', block: 'center' })
			toggle.focus()
			await pressKeys('{ArrowDown}{ArrowDown}{ArrowRight}{ArrowDown}{Enter}')
			await waitForPaint()
			expect(document.activeElement?.textContent.trim()).toBe('Skagen Cargo')
			const levels = [
				...figure.querySelectorAll<HTMLElement>(
					'[data-bs-toggle="dropdown"][aria-expanded="true"]',
				),
			]
			expect(levels.map((level) => level.textContent.trim())).toStrictEqual([
				'Assign',
				'Road carriers',
				'Nordic partners',
			])
			expect(levels.map((level) => level.getAttribute('aria-haspopup'))).toStrictEqual([
				'menu',
				'menu',
				'menu',
			])
			const menus = levels.map((level) => requireValue(level.nextElementSibling))
			for (const [index, level] of levels.slice(1).entries()) {
				const [item, inner, outer] = [level, menus[index + 1], menus[index]].map((element) =>
					requireValue(element).getBoundingClientRect(),
				)
				expect(requireValue(inner).top).toBeCloseTo(requireValue(item).bottom, 0)
				expect(requireValue(inner).left - requireValue(item).left).toBeCloseTo(16, 0)
				expect(requireValue(inner).right).toBeLessThanOrEqual(requireValue(outer).right)
				expect(requireValue(inner).bottom).toBeLessThanOrEqual(requireValue(outer).bottom)
			}
			expect(requireValue(menus[0]).getBoundingClientRect().right).toBeLessThanOrEqual(390)
			expect(
				[...requireValue(menus[0]).querySelectorAll('.dropdown-header, .dropdown-item')].filter(
					(element) => element.checkVisibility() && readPaintedContrast(element) < 4.5,
				),
			).toStrictEqual([])
			expect(document.documentElement.scrollWidth).toBe(document.documentElement.clientWidth)
			await pressKeys('{Escape}')
			expect(document.activeElement).toBe(levels[2])
			await pressKeys('{ArrowRight}{Enter}')
			expect(line.textContent).toBe('Parcel HB-2071 goes to Skagen Cargo.')
			expect(document.activeElement).toBe(toggle)
			expect(figure.querySelector('.show')).toBeNull()
			expect(figure.getBoundingClientRect().height).toBe(height)
		}, 60_000)

		it('runs a glyph item by its press and by its key, from the toggle and from the open menu, and keeps the focus', async () => {
			const figure = resolveSpecimen('Items with glyphs and keys')
			const line = requireValue(figure.querySelector<HTMLElement>('[role="status"]'))
			const toggle = requireValue(figure.querySelector<HTMLElement>('[data-bs-toggle="dropdown"]'))
			const items = [...figure.querySelectorAll<HTMLElement>('.dropdown-item')]
			toggle.scrollIntoView({ behavior: 'instant', block: 'center' })
			toggle.focus()
			await pressKeys('{ArrowDown}')
			await waitForPaint()
			const keys = items.map((item) => {
				const cap = requireValue(item.querySelector<HTMLElement>('.keycap'))
				const [glyph] = item.children
				expect(cap.getAttribute('aria-hidden')).toBe('true')
				expect(item.getBoundingClientRect().right - cap.getBoundingClientRect().right).toBeCloseTo(
					Number.parseFloat(readStyle(item, 'padding-right')),
					0,
				)
				expect(requireValue(glyph).getBoundingClientRect().left).toBeLessThan(
					cap.getBoundingClientRect().left,
				)
				expect(item.getAttribute('aria-keyshortcuts')).toBe(cap.innerText)
				return cap.innerText
			})
			expect(keys).toStrictEqual(['E', 'P', 'C', 'D'])
			const glyphs = items.map((item) =>
				requireValue(item.firstElementChild).getBoundingClientRect().left.toFixed(0),
			)
			expect(new Set(glyphs).size).toBe(1)
			await pressKeys('{Enter}')
			expect(line.textContent).toBe('Invoice NF-4471 is open for editing.')
			expect(document.activeElement).toBe(toggle)
			await pressKeys('p')
			expect(line.textContent).toBe('Invoice NF-4471 went to the printer.')
			await pressKeys('{ArrowDown}d')
			expect(line.textContent).toBe('Invoice NF-4471 is downloaded.')
			expect(document.activeElement).toBe(toggle)
			expect(figure.querySelector('.show')).toBeNull()
			await pressKeys('{Control>}e{/Control}x')
			expect(line.textContent).toBe('Invoice NF-4471 is downloaded.')
		}, 60_000)

		it('ticks and unticks an item in the open menu, keeps every label in place, and says which columns show', async () => {
			const figure = resolveSpecimen('Items with a tick')
			const line = requireValue(figure.querySelector<HTMLElement>('[role="status"]'))
			const toggle = requireValue(figure.querySelector<HTMLElement>('[data-bs-toggle="dropdown"]'))
			const items = [...figure.querySelectorAll<HTMLElement>('[role="menuitemcheckbox"]')]
			toggle.scrollIntoView({ behavior: 'instant', block: 'center' })
			toggle.focus()
			await pressKeys('{ArrowDown}{ArrowDown}{ArrowDown}')
			await waitForPaint()
			const third = requireValue(items[2])
			const label = requireValue(third.lastElementChild)
			expect(items.every((item) => item.querySelector('svg') === null)).toBe(true)
			expect(
				new Set(
					items.map((item) =>
						requireValue(item.lastElementChild).getBoundingClientRect().left.toFixed(0),
					),
				).size,
			).toBe(1)
			const place = [
				label.getBoundingClientRect().left,
				label.getBoundingClientRect().top - third.getBoundingClientRect().top,
			]
			expect(document.activeElement).toBe(third)
			expect([
				third.getAttribute('aria-checked'),
				getComputedStyle(third, '::before').visibility,
			]).toStrictEqual(['false', 'hidden'])
			await pressKeys('{Enter}')
			expect(line.textContent).toBe('Weight shows. The table has 3 columns.')
			expect([
				third.getAttribute('aria-checked'),
				getComputedStyle(third, '::before').visibility,
			]).toStrictEqual(['true', 'visible'])
			expect(getComputedStyle(third, '::before').maskImage).not.toBe('none')
			expect(document.activeElement).toBe(third)
			expect(toggle.getAttribute('aria-expanded')).toBe('true')
			expect([
				label.getBoundingClientRect().left,
				label.getBoundingClientRect().top - third.getBoundingClientRect().top,
			]).toStrictEqual(place)
			await pressKeys('{ }')
			expect(line.textContent).toBe('Weight is hidden. The table has 2 columns.')
			await pressKeys('{Escape}')
			expect(document.activeElement).toBe(toggle)
		}, 60_000)

		it('names the person over the items with an avatar, a name, and a role, and says the item a person picks', async () => {
			const figure = resolveSpecimen('Menu with a person')
			const line = requireValue(figure.querySelector<HTMLElement>('[role="status"]'))
			const toggle = requireValue(figure.querySelector<HTMLElement>('[data-bs-toggle="dropdown"]'))
			const menu = requireValue(figure.querySelector<HTMLElement>('.dropdown-menu'))
			toggle.scrollIntoView({ behavior: 'instant', block: 'center' })
			toggle.focus()
			await pressKeys('{ArrowDown}')
			await waitForPaint()
			expect(document.activeElement?.textContent.trim()).toBe('Profile')
			const avatar = requireValue(menu.querySelector('.avatar')).getBoundingClientRect()
			const name = requireValue(menu.querySelector('.fw-semibold.d-block')).getBoundingClientRect()
			const item = requireValue(document.activeElement).getBoundingClientRect()
			expect(avatar.width).toBe(avatar.height)
			expect(name.left).toBeGreaterThan(avatar.right)
			expect(Math.max(avatar.bottom, name.bottom)).toBeLessThan(item.top)
			expect(
				[...menu.querySelectorAll('.d-block, .dropdown-item')].filter(
					(element) => readPaintedContrast(element) < 4.5,
				),
			).toStrictEqual([])
			expect(menu.getBoundingClientRect().right).toBeLessThanOrEqual(390)
			await pressKeys('{ArrowUp}{ArrowDown}{Enter}')
			expect(line.textContent).toBe('The settings of Ida Holm are open.')
			expect(document.activeElement).toBe(toggle)
		}, 60_000)

		it('opens the parcel menu at the pointer, at the parcel for the Menu key, and under its button on a press', async () => {
			const figure = resolveSpecimen('Menu at the pointer')
			const line = requireValue(figure.querySelector<HTMLElement>('[role="status"]'))
			const toggle = requireValue(figure.querySelector<HTMLElement>('[data-vn-detached]'))
			const parcel = requireValue(figure.querySelector<HTMLElement>('[tabindex="0"]'))
			const menu = requireValue(figure.querySelector<HTMLElement>('.dropdown-menu'))
			parcel.scrollIntoView({ behavior: 'instant', block: 'center' })
			await userEvent.click(parcel, { button: 'right', position: { x: 40, y: 20 } })
			await waitForPaint()
			const box = parcel.getBoundingClientRect()
			expect(menu.getBoundingClientRect().left - box.left).toBeCloseTo(41, 0)
			expect(menu.getBoundingClientRect().top - box.top).toBeCloseTo(23, 0)
			await pressKeys('{ArrowDown}{Enter}')
			expect(line.textContent).toBe('Parcel HB-2071 is open.')
			await waitForCondition(
				'the focus returns to the parcel',
				() => document.activeElement === parcel,
				COMPONENT_WAIT,
			)
			await pressKeys('{ContextMenu}')
			await waitForPaint()
			expect(menu.getBoundingClientRect().left).toBeCloseTo(box.left, 0)
			expect(menu.getBoundingClientRect().top - box.bottom).toBeCloseTo(2, 0)
			expect(document.activeElement?.textContent.trim()).toBe('Open')
			await pressKeys('{Escape}')
			expect(document.activeElement).toBe(parcel)
			await userEvent.click(toggle)
			await waitForPaint()
			expect(menu.getBoundingClientRect().top - toggle.getBoundingClientRect().bottom).toBeCloseTo(
				2,
				0,
			)
			expect(menu.getBoundingClientRect().right).toBeLessThanOrEqual(390)
			await pressKeys('{Escape}')
			expect(document.activeElement).toBe(toggle)
		}, 60_000)

		it('keeps a locked item in the order of the arrow keys, refuses its press, and reads its reason with it', async () => {
			const figure = resolveSpecimen('Second lines and a locked item')
			const line = requireValue(figure.querySelector<HTMLElement>('[role="status"]'))
			const toggle = requireValue(figure.querySelector<HTMLElement>('[data-bs-toggle="dropdown"]'))
			const items = [...figure.querySelectorAll<HTMLElement>('.dropdown-item')]
			const locked = requireValue(figure.querySelector<HTMLElement>('[aria-disabled="true"]'))
			const before = line.textContent
			toggle.scrollIntoView({ behavior: 'instant', block: 'center' })
			toggle.focus()
			await pressKeys('{ArrowDown}{ArrowDown}{ArrowDown}')
			await waitForPaint()
			expect(document.activeElement).toBe(locked)
			for (const item of items) {
				const [name, reason] = ['aria-labelledby', 'aria-describedby'].map((attribute) =>
					requireValue(document.getElementById(item.getAttribute(attribute) ?? '')),
				)
				expect(requireValue(reason).className).toContain('small text-body-secondary')
				expect(requireValue(reason).getBoundingClientRect().top).toBeGreaterThanOrEqual(
					requireValue(name).getBoundingClientRect().bottom - 1,
				)
				expect(
					[name, reason].filter((element) => readPaintedContrast(requireValue(element)) < 4.5),
				).toStrictEqual([])
			}
			expect(locked.querySelectorAll('svg[aria-hidden="true"]')).toHaveLength(1)
			expect(
				new Set(
					items.map((item) =>
						readStyle(
							requireValue(document.getElementById(item.getAttribute('aria-labelledby') ?? '')),
							'color',
						),
					),
				).size,
			).toBe(2)
			await pressKeys('{Enter}{ }')
			await userEvent.click(locked, { force: true })
			expect(toggle.getAttribute('aria-expanded')).toBe('true')
			expect(document.activeElement).toBe(locked)
			expect(line.textContent).toBe(before)
			await pressKeys('{ArrowUp}{Enter}')
			expect(line.textContent).toBe('Parcel HB-2071 is split over 2 trucks.')
			expect(document.activeElement).toBe(toggle)
		}, 60_000)
	})

	it('opens the submenus at the side at 1,280 px on the rest of a mouse, and closes them all on a press', async () => {
		await page.viewport(1280, 844)
		await buildShowcase()
		await enterShowcaseRegion('Dropdowns')
		try {
			const figure = resolveSpecimen('Submenus')
			const line = requireValue(figure.querySelector<HTMLElement>('[role="status"]'))
			const toggle = requireValue(figure.querySelector<HTMLElement>('.btn[aria-haspopup="menu"]'))
			toggle.scrollIntoView({ behavior: 'instant', block: 'center' })
			await userEvent.click(toggle)
			for (const name of ['Road carriers', 'Nordic partners']) {
				const item = requireValue(
					[...figure.querySelectorAll<HTMLElement>('.dropdown-item')].find(
						(candidate) => candidate.textContent.trim() === name,
					),
				)
				await userEvent.hover(item)
				await waitForCondition(
					`the rest opens ${name}`,
					() => item.getAttribute('aria-expanded') === 'true',
					COMPONENT_WAIT,
				)
				await waitForPaint()
				const inner = requireValue(item.nextElementSibling).getBoundingClientRect()
				expect(inner.left).toBeGreaterThan(item.getBoundingClientRect().right)
				expect(inner.right).toBeLessThanOrEqual(1280)
				expect(Math.abs(inner.top - item.getBoundingClientRect().top)).toBeLessThan(12)
			}
			await userEvent.click(
				requireValue(
					[...figure.querySelectorAll<HTMLElement>('.dropdown-item')].find(
						(candidate) => candidate.textContent.trim() === 'Fjord Freight',
					),
				),
			)
			expect(line.textContent).toBe('Parcel HB-2071 goes to Fjord Freight.')
			expect(figure.querySelector('.show')).toBeNull()
			expect(document.activeElement).toBe(toggle)
		} finally {
			await parkPointer()
			await resetShowcase(VIEWPORT)
		}
	}, 60_000)

	describe('markup', () => {
		beforeEach(() => {
			document.body.replaceChildren()
		})

		it('carries no style attribute and only registry or glyph classes, in the order the standard gives', () => {
			const root = render(markup)
			try {
				const admitted = new Set([
					...collectNames(CLASS_NAMES),
					'bi',
					...Object.keys(ICONS).map((name) => `bi-${name}`),
				])
				expect(root.querySelectorAll('[style]')).toHaveLength(0)
				expect([...readClasses(root)].filter((name) => !admitted.has(name))).toStrictEqual([])
				const titles = [...root.querySelectorAll('figcaption .fw-semibold')].map((title) =>
					title.textContent.trim(),
				)
				expect(titles.slice(-1 - SPECIMENS.length)).toStrictEqual([...SPECIMENS, 'Attributes'])
			} finally {
				root.remove()
			}
		})

		it('starts nothing until a press and answers no control after destroy', () => {
			const root = render(markup)
			const host = requireValue(root.querySelector<HTMLElement>('[data-menus]'))
			const before = root.innerHTML
			const menus = new Menus(host)
			try {
				expect(menus.element).toBe(host)
				expect(root.innerHTML).toBe(before)
				const item = requireValue(root.querySelector<HTMLElement>('[data-menus-say]'))
				const line = requireValue(item.closest('figure')?.querySelector('[role="status"]'))
				const rest = line.textContent
				item.click()
				expect(line.textContent).toBe(item.dataset.menusSay)
				line.textContent = rest
				menus.destroy()
				expect(menus.destroyed).toBe(true)
				item.click()
				expect(line.textContent).toBe(rest)
			} finally {
				menus.destroy()
				root.remove()
			}
		})
	})
})

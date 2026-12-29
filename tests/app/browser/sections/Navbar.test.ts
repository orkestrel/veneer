import type { MatrixCase } from '@orkestrel/test'
import {
	appendMatrixConflict,
	buildMatrixSubjects,
	dropMatrixRow,
	parseMatrix,
	renderMatrixFindings,
	replaceMatrixObserved,
	requireValue,
	scanMatrix,
	scanMatrixCases,
	scanMatrixIdle,
	scanMatrixSilent,
	scanMatrixUnlisted,
	waitForCondition,
} from '@orkestrel/test'
import {
	parkPointer,
	pressKeys,
	readAccessibilityNode,
	readClasses,
	readName,
	readPixels,
	readStyle,
	releaseMedia,
	stageMedia,
	typeInput,
} from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { Navbar, collectNames } from '@app/browser'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { PACK_STORAGE } from '../../../../app/browser/constants.js'
import navbar from '../../../../app/browser/sections/navbar.html?raw'
import headers from '../../../../app/browser/sections/page-headers.html?raw'
import sidebars from '../../../../app/browser/sections/sidebars.html?raw'
import sidebarsMatrix from '../../../fixtures/matrices/sidebars.md?raw'
import {
	readPaintedContrast,
	COMPONENT_WAIT,
	SIDEBAR_EVENTS,
	SIDEBAR_FIGURES,
	SIDEBAR_PATHS,
	SIDEBAR_WIDTHS,
	applyPack,
	applyTheme,
	buildShowcase,
	driveSidebar,
	enterShowcaseRegion,
	isolateElement,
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

// Names the elements of each figure whose boxes hold through every state. A menu under a toggler
// and a folding group open in the page by contract, so their hosts stand for them.
const HELD = new Map([
	['navbar-full', '.navbar, .navbar-brand, .navbar-toggler, search, search *, [role="status"]'],
	['navbar-drawer', '.navbar, .navbar-brand, .navbar-toggler, [role="status"], figcaption'],
	['navbar-overlay', '.navbar, .navbar-brand, .navbar-toggler, [role="status"], figcaption'],
	['navbar-mega', '.navbar-brand, .navbar-toggler, .navbar-collapse > ul > li:first-child'],
	[
		'navbar-bottom',
		'.list-group, .navbar, .nav, .nav-link, .nav-link *, [role="status"], figcaption',
	],
	['navbar-floating', '.list-group, .dropup, .dropup > .btn, [role="status"], figcaption'],
	['page-headers-centered', '.card, .navbar, .navbar-brand, .nav-link, [role="status"]'],
	['page-headers-decks', '.navbar-brand, .navbar-toggler'],
	['page-headers-search', '.card, .navbar, search, search *, .btn, [role="status"]'],
	['page-headers-controls', '.card, .navbar, .navbar .btn, .nav-link, [role="status"]'],
	['page-headers-footer', '.card, footer, footer *, [role="status"], figcaption'],
	['sidebars-sections', '.card, .card .btn[data-bs-toggle="offcanvas"], [data-navbar-title]'],
	['sidebars-settings', '.card, ul, [data-navbar-title], .tab-content, figcaption'],
	['sidebars-rail', '.card, [data-navbar-rail] svg, figcaption'],
])

const SIDEBARS = parseMatrix('sidebars', sidebarsMatrix)
const SIDEBAR_AXES = Object.freeze({
	example: Object.keys(SIDEBAR_FIGURES),
	width: Object.keys(SIDEBAR_WIDTHS),
	from: Object.keys(SIDEBAR_PATHS),
	event: SIDEBAR_EVENTS,
})

describe('Navbar', () => {
	describe.each(LOOKS)(
		'navbars and page frames in the %s pack and %s mode at 390 px',
		(_pack, mode, packed) => {
			const boxes = new Map<string, Set<string>>()
			const words = new Map<string, string[]>()
			const early = new Set<string>()
			const observers = new Set<MutationObserver>()

			// Records every held box of a figure and every sentence its live line speaks, at rest and at
			// each change of the figure, so a case reads the states that pass between its own steps.
			beforeEach(async () => {
				await page.viewport(1280, 844)
				await buildShowcase()
				for (const title of ['Navbar', 'Page headers', 'Sidebars']) await enterShowcaseRegion(title)
				await applyPack(packed)
				await applyTheme(mode)
				boxes.clear()
				words.clear()
				early.clear()
				for (const [id, selector] of HELD) {
					const figure = document.getElementById(id)
					const line = figure?.querySelector('[role="status"]')
					const shapes = new Set<string>()
					const spoken: string[] = []
					boxes.set(id, shapes)
					words.set(id, spoken)
					const observer = new MutationObserver((records) => {
						if (records.some((record) => record.target === line && record.type === 'childList')) {
							spoken.push(line?.textContent ?? '')
							// An open drawer hides the page from a screen reader, so a line behind it goes unheard.
							if (figure?.querySelector('.offcanvas.show')) early.add(id)
						}
						if (innerWidth !== 390) return
						const origin = requireValue(figure).getBoundingClientRect()
						shapes.add(
							[...requireValue(figure).querySelectorAll(selector)]
								.map((node) => node.getBoundingClientRect())
								.map((box) =>
									[box.top - origin.top, box.left - origin.left, box.width, box.height]
										.map((length) => length.toFixed(1))
										.join(' '),
								)
								.join('\n'),
						)
					})
					for (const target of figure === null ? [] : [figure])
						observer.observe(target, { attributes: true, childList: true, subtree: true })
					observers.add(observer)
				}
			})

			afterEach(async () => {
				for (const observer of observers) observer.disconnect()
				observers.clear()
				localStorage.removeItem(PACK_STORAGE)
				await resetShowcase(VIEWPORT)
			})

			it('finds the search form as one search landmark, counts the parcels that match, and keeps the focus in the field', async () => {
				await enterShowcaseRegion('Navbar')
				await page.viewport(390, 844)
				await waitForPaint()
				const figure = resolveSpecimen('Navbar with links and search')
				const scope = page.elementLocator(figure)
				const spoken = requireValue(words.get('navbar-full'))
				await scope.getByRole('button', { name: 'Toggle navigation' }).click()
				await waitForCondition(
					'the menu opens',
					() => figure.querySelector('.navbar-collapse.show') !== null,
					COMPONENT_WAIT,
				)
				await waitForPaint()
				requireValue(boxes.get('navbar-full')).clear()
				const landmarks = [...figure.querySelectorAll('search')]
				expect(landmarks).toHaveLength(1)
				expect(figure.querySelectorAll('[role="search"]')).toHaveLength(0)
				const node = await readAccessibilityNode(requireValue(landmarks[0]))
				expect([node.role, node.name]).toStrictEqual(['search', 'Parcels'])
				const input = requireValue(figure.querySelector('input'))
				for (const [query, sentence] of [
					['HB-20', '3 parcels match HB-20.'],
					['hb-2041', '1 parcel matches hb-2041.'],
					['HB-9', 'No parcel matches HB-9.'],
					['', 'Enter a tracking number.'],
				] as const) {
					typeInput(input, query)
					input.focus()
					await pressKeys('{Enter}')
					expect(spoken.at(-1)).toBe(sentence)
					expect(document.activeElement).toBe(input)
				}
				await waitForPaint()
				expect(requireValue(boxes.get('navbar-full')).size).toBe(1)
				expect(document.documentElement.scrollWidth).toBe(390)
			})

			it('moves the links into a drawer at the end edge, speaks the chosen page after the drawer closes, and hands the focus back to the toggler', async () => {
				await enterShowcaseRegion('Navbar')
				await page.viewport(390, 844)
				await waitForPaint()
				const figure = resolveSpecimen('Links in a drawer')
				const scope = page.elementLocator(figure)
				const toggler = requireValue(figure.querySelector<HTMLElement>('.navbar-toggler'))
				const panel = requireValue(figure.querySelector<HTMLElement>('.offcanvas'))
				const spoken = requireValue(words.get('navbar-drawer'))
				expect(readStyle(panel, 'visibility')).toBe('hidden')

				await scope.getByRole('button', { name: 'Open menu' }).click()
				await waitForCondition(
					'the drawer opens',
					() => panel.classList.contains('show'),
					COMPONENT_WAIT,
				)
				await waitForPaint()
				const box = panel.getBoundingClientRect()
				expect([box.right, box.top, box.height]).toStrictEqual([390, 0, 844])
				expect(panel.contains(document.activeElement)).toBe(true)
				expect(document.documentElement.scrollWidth).toBe(390)
				for (const link of panel.querySelectorAll('.nav-link'))
					expect(readPaintedContrast(link)).toBeGreaterThan(4.5)
				await page.elementLocator(panel).getByRole('link', { name: 'Lanes' }).click()
				await waitForCondition('the page changes', () => spoken.length > 0, COMPONENT_WAIT)
				await waitForPaint()
				expect(spoken).toStrictEqual(['Page: Lanes'])
				expect(early.has('navbar-drawer')).toBe(false)
				expect(panel.classList.contains('show')).toBe(false)
				expect(document.activeElement).toBe(toggler)
				expect(
					[...panel.querySelectorAll('[aria-current="page"]')].map((link) => link.textContent),
				).toStrictEqual(['Lanes'])

				await pressKeys('{Enter}')
				await waitForCondition(
					'the drawer opens again',
					() => panel.classList.contains('show'),
					COMPONENT_WAIT,
				)
				await pressKeys('{Escape}')
				await waitForCondition(
					'the drawer closes on Escape',
					() => readStyle(panel, 'visibility') === 'hidden',
					COMPONENT_WAIT,
				)
				await waitForPaint()
				expect(document.activeElement).toBe(toggler)
				expect(spoken).toHaveLength(1)
				expect(requireValue(boxes.get('navbar-drawer')).size).toBe(1)

				await page.viewport(1280, 844)
				await waitForPaint()
				expect(readStyle(panel, 'position')).toBe('static')
				expect(readStyle(toggler, 'display')).toBe('none')
			})

			it('covers the whole screen with large links, closes on a choice and on Escape, and hands the focus back to the toggler', async () => {
				await enterShowcaseRegion('Navbar')
				await page.viewport(390, 844)
				await waitForPaint()
				const figure = resolveSpecimen('Menu over the whole screen')
				const toggler = requireValue(figure.querySelector<HTMLElement>('.navbar-toggler'))
				const panel = requireValue(figure.querySelector<HTMLElement>('.offcanvas'))
				const spoken = requireValue(words.get('navbar-overlay'))
				await page.elementLocator(toggler).click()
				await waitForCondition(
					'the menu opens',
					() => panel.classList.contains('show'),
					COMPONENT_WAIT,
				)
				await waitForPaint()
				const box = panel.getBoundingClientRect()
				expect([box.left, box.top, box.width, box.height]).toStrictEqual([0, 0, 390, 844])
				const links = [...panel.querySelectorAll<HTMLElement>('.nav-link')]
				expect(links).toHaveLength(4)
				for (const link of links) {
					expect(readPixels(link, 'font-size')).toBeGreaterThan(25)
					expect(readPaintedContrast(link)).toBeGreaterThan(4.5)
					expect(link.getBoundingClientRect().bottom).toBeLessThan(844)
				}
				expect(panel.contains(document.activeElement)).toBe(true)
				await page.elementLocator(panel).getByRole('link', { name: 'Rates' }).click()
				await waitForCondition('the page changes', () => spoken.length > 0, COMPONENT_WAIT)
				await waitForPaint()
				expect(spoken).toStrictEqual(['Page: Rates'])
				expect(document.activeElement).toBe(toggler)
				await pressKeys('{Enter}')
				await waitForCondition(
					'the menu opens again',
					() => panel.classList.contains('show'),
					COMPONENT_WAIT,
				)
				await pressKeys('{Escape}')
				await waitForCondition(
					'the menu closes on Escape',
					() => readStyle(panel, 'visibility') === 'hidden',
					COMPONENT_WAIT,
				)
				await waitForPaint()
				expect(document.activeElement).toBe(toggler)
				expect(requireValue(boxes.get('navbar-overlay')).size).toBe(1)
			})

			it('opens headed columns of described links, stacked at 390 px and across the bar at 1280 px, and hands the focus back to the item', async () => {
				await enterShowcaseRegion('Navbar')
				await page.viewport(390, 844)
				await waitForPaint()
				const figure = resolveSpecimen('Item that opens headed columns')
				const scope = page.elementLocator(figure)
				const menu = requireValue(figure.querySelector<HTMLElement>('.dropdown-menu'))
				const item = requireValue(figure.querySelector<HTMLElement>('.dropdown-toggle'))
				const spoken = requireValue(words.get('navbar-mega'))
				await scope.getByRole('button', { name: 'Toggle navigation' }).click()
				await waitForCondition(
					'the bar opens',
					() => figure.querySelector('.navbar-collapse.show') !== null,
					COMPONENT_WAIT,
				)
				await waitForPaint()
				requireValue(boxes.get('navbar-mega')).clear()
				await page.elementLocator(item).click()
				await waitForPaint()
				expect(item.getAttribute('aria-expanded')).toBe('true')
				const lists = [...menu.querySelectorAll('ul')]
				expect(lists.map((list) => readName(list))).toStrictEqual(['Ship', 'Track', 'Pay'])
				expect(
					new Set(lists.map((list) => Math.round(list.getBoundingClientRect().left))).size,
				).toBe(1)
				expect(
					new Set(lists.map((list) => Math.round(list.getBoundingClientRect().top))).size,
				).toBe(3)
				for (const link of menu.querySelectorAll('a')) {
					expect(link.children).toHaveLength(2)
					for (const part of link.children) expect(readPaintedContrast(part)).toBeGreaterThan(4.5)
				}
				expect(document.documentElement.scrollWidth).toBe(390)
				await scope.getByRole('link', { name: 'Customs', exact: false }).click()
				await waitForPaint()
				expect(menu.classList.contains('show')).toBe(false)
				expect(document.activeElement).toBe(item)
				expect(spoken).toStrictEqual(['Page: Customs'])
				expect(requireValue(boxes.get('navbar-mega')).size).toBe(1)

				await page.viewport(1280, 844)
				await waitForPaint()
				item.focus()
				await pressKeys('{Enter}')
				await waitForPaint()
				const bar = requireValue(figure.querySelector('.navbar')).getBoundingClientRect()
				const open = menu.getBoundingClientRect()
				expect([open.left, open.width]).toStrictEqual([bar.left, bar.width])
				expect(open.top).toBeGreaterThanOrEqual(bar.bottom)
				expect(
					new Set(lists.map((list) => Math.round(list.getBoundingClientRect().top))).size,
				).toBe(1)
				await pressKeys('{Escape}')
				expect(item.getAttribute('aria-expanded')).toBe('false')
				expect(document.activeElement).toBe(item)
			})

			it('stands four equal tabs at the foot of their own frame and moves the current tab with no change of any box', async () => {
				await enterShowcaseRegion('Navbar')
				await page.viewport(390, 844)
				await waitForPaint()
				const figure = resolveSpecimen('Tabs at the foot')
				const bar = requireValue(figure.querySelector<HTMLElement>('.navbar'))
				const frame = requireValue(bar.parentElement).getBoundingClientRect()
				const tabs = [...bar.querySelectorAll<HTMLElement>('.nav-link')]
				const spoken = requireValue(words.get('navbar-bottom'))
				expect(readStyle(bar, 'position')).toBe('sticky')
				expect(Math.abs(bar.getBoundingClientRect().bottom - frame.bottom)).toBeLessThan(2)
				expect(tabs).toHaveLength(4)
				for (const tab of tabs) {
					const box = tab.getBoundingClientRect()
					expect(box.width).toBeCloseTo(requireValue(tabs[0]).getBoundingClientRect().width, 0)
					expect(box.height).toBeGreaterThanOrEqual(44)
					expect(tab.scrollWidth).toBeLessThanOrEqual(tab.clientWidth)
				}
				for (const [index, name] of [
					[1, 'Lanes'],
					[2, 'Invoices'],
					[3, 'Account'],
					[0, 'Parcels'],
				] as const) {
					const tab = requireValue(tabs[index])
					tab.focus()
					await pressKeys('{Enter}')
					await waitForPaint()
					expect(spoken.at(-1)).toBe(`Page: ${name}`)
					expect(tabs.filter((other) => other.classList.contains('active'))).toStrictEqual([])
					expect(tabs.filter((other) => other.ariaCurrent === 'page')).toStrictEqual([tab])
					expect(document.activeElement).toBe(tab)
					for (const other of tabs) expect(readPaintedContrast(other)).toBeGreaterThan(4.5)
				}
				expect(requireValue(boxes.get('navbar-bottom')).size).toBe(1)
			})

			it('opens a set of actions over a round button in the corner of its frame, covers no row, and hands the focus back to the button', async () => {
				await enterShowcaseRegion('Navbar')
				await page.viewport(390, 844)
				await waitForPaint()
				const figure = resolveSpecimen('Round button with actions')
				const button = requireValue(figure.querySelector<HTMLElement>('.btn-primary'))
				const frame = requireValue(button.closest('.position-relative')).getBoundingClientRect()
				const menu = requireValue(figure.querySelector<HTMLElement>('.dropdown-menu'))
				const line = requireValue(figure.querySelector<HTMLElement>('[role="status"]'))
				const spoken = requireValue(words.get('navbar-floating'))
				button.scrollIntoView({ behavior: 'instant', block: 'center' })
				const box = button.getBoundingClientRect()
				expect(box.width).toBeCloseTo(box.height, 1)
				expect(box.width).toBeGreaterThanOrEqual(44)
				expect(readStyle(button, 'border-top-left-radius')).toBe('50%')
				const corner = requireValue(button.closest('.position-relative')).getBoundingClientRect()
				expect(corner.right - box.right).toBeCloseTo(corner.bottom - box.bottom, 1)
				expect(corner.width).toBe(frame.width)
				expect(
					requireValue(figure.querySelector('.list-group')).getBoundingClientRect().bottom,
				).toBeLessThanOrEqual(box.top)
				expect(line.getBoundingClientRect().right).toBeLessThanOrEqual(box.left)

				for (const [name, sentence] of [
					['Carrier', 'Carrier search started.'],
					['Papers', 'Papers requested from the driver.'],
					['Parcel', 'Parcel HB-2071 started.'],
				] as const) {
					button.focus()
					await pressKeys('{Enter}')
					await waitForPaint()
					expect(button.getAttribute('aria-expanded')).toBe('true')
					expect(menu.getBoundingClientRect().bottom).toBeLessThanOrEqual(box.top)
					expect(menu.getBoundingClientRect().left).toBeGreaterThanOrEqual(0)
					await page.elementLocator(menu).getByRole('button', { name }).click()
					await waitForPaint()
					expect(menu.classList.contains('show')).toBe(false)
					expect(document.activeElement).toBe(button)
					expect(spoken.at(-1)).toBe(sentence)
				}
				expect(line.getBoundingClientRect().right).toBeLessThanOrEqual(box.left)
				expect(requireValue(boxes.get('navbar-floating')).size).toBe(1)
			})

			it('centers the name, folds the lower of two decks, stands the search on its own row, and counts on an icon control, each with its page spoken', async () => {
				await enterShowcaseRegion('Page headers')
				await page.viewport(390, 844)
				await waitForPaint()
				const centered = resolveSpecimen('Centered name')
				const name = requireValue(centered.querySelector('.navbar-brand'))
				const card = requireValue(centered.querySelector('.card'))
				const middles = [name, card]
					.map((node) => node.getBoundingClientRect())
					.map((box) => box.left + box.width / 2)
				expect(Math.abs(requireValue(middles[0]) - requireValue(middles[1]))).toBeLessThan(1)
				await page.elementLocator(centered).getByRole('link', { name: 'Rates' }).click()
				expect(words.get('page-headers-centered')).toStrictEqual(['Page: Rates'])
				expect(centered.querySelectorAll('[aria-current="page"]')).toHaveLength(1)
				expect(document.activeElement?.textContent).toBe('Rates')

				const decks = resolveSpecimen('Two decks and two actions')
				const menu = requireValue(decks.querySelector('.navbar-collapse'))
				expect(menu.checkVisibility()).toBe(false)
				await page.elementLocator(decks).getByRole('button', { name: 'Open menu' }).click()
				await waitForCondition(
					'the lower deck opens',
					() => menu.classList.contains('show'),
					COMPONENT_WAIT,
				)
				await waitForPaint()
				const actions = [...menu.querySelectorAll<HTMLElement>('.btn')]
				expect(actions.map((action) => action.innerText.trim())).toStrictEqual(['Quote', 'Sign in'])
				expect(new Set(actions.map((action) => action.offsetWidth)).size).toBe(1)
				expect(menu.querySelectorAll('.btn-primary')).toHaveLength(1)
				await page.elementLocator(menu).getByRole('button', { name: 'Quote' }).click()
				expect(words.get('page-headers-decks')).toStrictEqual(['Page: Quote'])
				expect(document.activeElement).toBe(actions[0])

				const wide = resolveSpecimen('Wide search')
				const landmark = requireValue(wide.querySelector('search'))
				const node = await readAccessibilityNode(landmark)
				expect([node.role, node.name]).toStrictEqual(['search', 'Parcels'])
				expect(landmark.getBoundingClientRect().top).toBeGreaterThanOrEqual(
					requireValue(wide.querySelector('.navbar-brand')).getBoundingClientRect().bottom,
				)
				expect(landmark.getBoundingClientRect().width).toBeGreaterThan(300)
				const input = requireValue(wide.querySelector('input'))
				typeInput(input, 'HB-206')
				input.focus()
				await pressKeys('{Enter}')
				expect(words.get('page-headers-search')).toStrictEqual(['1 parcel matches HB-206.'])
				expect(document.activeElement).toBe(input)

				const controls = resolveSpecimen('Icon controls')
				const notices = requireValue(
					page.elementLocator(controls).getByRole('button', { name: 'Notices' }).element(),
				)
				expect(
					document.getElementById(requireValue(notices.getAttribute('aria-describedby')))
						?.textContent,
				).toBe('3 unread')
				expect(
					new Set(
						[...controls.querySelectorAll('.navbar .btn')].map(
							(button) => button.getBoundingClientRect().top,
						),
					).size,
				).toBe(1)
				await page.elementLocator(notices).click()
				await page.elementLocator(controls).getByRole('link', { name: 'Carriers' }).click()
				expect(words.get('page-headers-controls')).toStrictEqual([
					'Page: Notices',
					'Page: Carriers',
				])
				await waitForPaint()
				for (const link of controls.querySelectorAll('.nav-link'))
					expect(readPaintedContrast(link)).toBeGreaterThan(4.5)
				for (const id of ['page-headers-centered', 'page-headers-search', 'page-headers-controls'])
					expect([id, requireValue(boxes.get(id)).size]).toStrictEqual([id, 1])
				expect(document.documentElement.scrollWidth).toBe(390)

				await page.viewport(1280, 844)
				await waitForPaint()
				const row = [...centered.querySelectorAll('.nav-link, .navbar-brand')].map((part) =>
					part.getBoundingClientRect(),
				)
				const brand = name.getBoundingClientRect()
				expect(row.filter((box) => box.right <= brand.left)).toHaveLength(2)
				expect(row.filter((box) => box.left >= brand.right)).toHaveLength(2)
				const wider = card.getBoundingClientRect()
				expect(Math.abs(brand.left + brand.width / 2 - wider.left - wider.width / 2)).toBeLessThan(
					1,
				)
			})

			it('closes a page with a name, three headed columns of links, and a legal line, and speaks the chosen page with no change of any box', async () => {
				await enterShowcaseRegion('Page headers')
				await page.viewport(390, 844)
				await waitForPaint()
				const figure = resolveSpecimen('Page footer')
				const footer = requireValue(figure.querySelector('footer'))
				const columns = [...footer.querySelectorAll('nav')]
				expect(columns.map((column) => readName(column))).toStrictEqual([
					'Services',
					'Company',
					'Help',
				])
				expect(new Set(columns.map((column) => column.getBoundingClientRect().top)).size).toBe(1)
				expect(footer.textContent).toContain('© 2026 Harborline Freight')
				for (const link of footer.querySelectorAll<HTMLElement>('a')) {
					const name = readName(link)
					link.focus()
					await pressKeys('{Enter}')
					expect(words.get('page-headers-footer')?.at(-1)).toBe(`Page: ${name}`)
					expect(document.activeElement).toBe(link)
					expect(link.getBoundingClientRect().height).toBeGreaterThanOrEqual(24)
					expect(link.scrollWidth).toBeLessThanOrEqual(link.clientWidth)
					expect(readPaintedContrast(link)).toBeGreaterThan(4.5)
				}
				expect(footer.querySelectorAll('a')).toHaveLength(11)
				expect(footer.querySelectorAll('[aria-current]')).toHaveLength(0)
				await waitForPaint()
				expect(requireValue(boxes.get('page-headers-footer')).size).toBe(1)
			})

			it('holds a depot switcher, counts, folding groups, and an account menu in one panel, a drawer at 390 px and a sidebar at 1280 px', async () => {
				await enterShowcaseRegion('Sidebars')
				await page.viewport(390, 844)
				await waitForPaint()
				const figure = resolveSpecimen('Application sidebar')
				const panel = requireValue(figure.querySelector<HTMLElement>('.offcanvas-lg'))
				const opener = requireValue(
					figure.querySelector<HTMLElement>('[data-bs-toggle="offcanvas"]'),
				)
				const spoken = requireValue(words.get('sidebars-sections'))
				await page.elementLocator(opener).click()
				await waitForCondition(
					'the sidebar opens',
					() => panel.classList.contains('show'),
					COMPONENT_WAIT,
				)
				await waitForPaint()
				const scope = page.elementLocator(panel)
				expect(panel.getBoundingClientRect().left).toBe(0)
				expect(panel.contains(document.activeElement)).toBe(true)
				expect([...panel.querySelectorAll('.badge')].map((badge) => badge.textContent)).toEqual([
					'12 open',
					'4 due',
				])

				const toggle = requireValue(panel.querySelector<HTMLElement>('.dropdown-toggle'))
				const menu = requireValue(panel.querySelector<HTMLElement>('.dropdown-menu'))
				const width = toggle.offsetWidth
				await page.elementLocator(toggle).click()
				await waitForPaint()
				expect(menu.offsetWidth).toBe(width)
				await scope.getByRole('button', { name: 'Rotterdam' }).click()
				await waitForPaint()
				expect(toggle.innerText.trim()).toBe('Rotterdam')
				expect(toggle.offsetWidth).toBe(width)
				expect(document.activeElement).toBe(toggle)
				expect(
					[...panel.querySelectorAll('.dropdown-item[aria-current="true"]')].map(
						(item) => item.textContent,
					),
				).toStrictEqual(['Rotterdam'])
				expect(panel.querySelectorAll('.dropdown-item.active')).toHaveLength(0)

				const lanes = requireValue(
					scope.getByRole('button', { name: 'Lanes', exact: true }).element(),
				)
				const group = requireValue(
					document.getElementById(requireValue(lanes.getAttribute('aria-controls'))),
				)
				const marks = [...lanes.querySelectorAll('.tab-pane')]
				const top = lanes.getBoundingClientRect().top
				const turns: Array<readonly [boolean, string | null, readonly string[]]> = []
				group.addEventListener(
					'show.bs.collapse',
					() =>
						queueMicrotask(() =>
							turns.push([
								group.classList.contains('show'),
								lanes.getAttribute('aria-expanded'),
								marks.map((mark) => readStyle(mark, 'visibility')),
							]),
						),
					{ once: true },
				)
				expect(marks.map((mark) => readStyle(mark, 'visibility'))).toStrictEqual([
					'visible',
					'hidden',
				])
				expect(group.checkVisibility()).toBe(false)
				await page.elementLocator(lanes).click()
				await waitForCondition(
					'the group opens',
					() => group.classList.contains('show'),
					COMPONENT_WAIT,
				)
				expect(turns).toStrictEqual([[false, 'true', ['hidden', 'visible']]])
				expect(lanes.getAttribute('aria-expanded')).toBe('true')
				expect(marks.map((mark) => readStyle(mark, 'visibility'))).toStrictEqual([
					'hidden',
					'visible',
				])
				expect(lanes.getBoundingClientRect().top).toBe(top)
				expect(document.activeElement).toBe(lanes)
				const account = requireValue(scope.getByRole('button', { name: 'Mara Ellison' }).element())
				const choices = requireValue(account.parentElement?.querySelector('.dropdown-menu'))
				await page.elementLocator(account).click()
				await waitForPaint()
				const raised = choices.getBoundingClientRect()
				expect(raised.width).toBe(account.getBoundingClientRect().width)
				expect(raised.bottom).toBeLessThanOrEqual(account.getBoundingClientRect().top)
				expect(raised.top).toBeGreaterThan(panel.getBoundingClientRect().top)
				await page.elementLocator(account).click()
				await waitForPaint()
				expect(choices.checkVisibility()).toBe(false)
				expect(spoken).toStrictEqual([])

				await scope.getByRole('link', { name: 'Baltic' }).click()
				await waitForCondition(
					'the page changes',
					() => spoken.at(-1) === 'Page: Baltic',
					COMPONENT_WAIT,
				)
				await waitForPaint()
				expect(spoken).toStrictEqual(['Page: Baltic'])
				expect(figure.querySelector('[data-navbar-title]')?.textContent).toBe('Baltic')
				expect(document.activeElement).toBe(opener)
				expect(requireValue(boxes.get('sidebars-sections')).size).toBe(1)
				expect(document.documentElement.scrollWidth).toBe(390)

				await page.viewport(1280, 844)
				await waitForPaint()
				expect(readStyle(panel, 'position')).toBe('static')
				expect(readStyle(opener, 'display')).toBe('none')
				expect(panel.getBoundingClientRect().right).toBeLessThanOrEqual(
					requireValue(figure.querySelector('[data-navbar-title]')).getBoundingClientRect().left,
				)
				for (const link of panel.querySelectorAll('.nav-link'))
					expect(readPaintedContrast(link)).toBeGreaterThan(4.5)
				await page.elementLocator(toggle).click()
				await waitForPaint()
				expect(menu.offsetWidth).toBe(toggle.offsetWidth)
				const rotterdam = requireValue(
					panel.querySelector<HTMLElement>('.dropdown-item[aria-current="true"]'),
				)
				const gdansk = requireValue(
					[...panel.querySelectorAll<HTMLElement>('.dropdown-item')].find(
						(item) => item.textContent?.trim() === 'Gdańsk',
					),
				)
				const activeFill = readStyle(rotterdam, 'background-color')
				expect(activeFill).not.toBe(readStyle(gdansk, 'background-color'))
				expect(readPaintedContrast(rotterdam)).toBeGreaterThan(4.5)
				await userEvent.hover(rotterdam)
				await waitForPaint()
				expect(readStyle(rotterdam, 'background-color')).toBe(activeFill)
				await parkPointer()
				// The panel is a dialog only while it is a drawer, so the figure is the scope beside the page.
				const beside = page.elementLocator(figure)
				await beside.getByRole('button', { name: 'Gdańsk' }).click()
				expect(spoken.at(-1)).toBe('Depot: Gdańsk')
				expect(document.activeElement).toBe(toggle)
				await beside.getByRole('button', { name: 'Mara Ellison' }).click()
				await beside.getByRole('link', { name: 'Settings' }).click()
				expect(spoken.at(-1)).toBe('Page: Settings')
				expect(panel.querySelectorAll('[aria-current="page"]')).toHaveLength(1)
			})

			it('scrolls the settings sections sideways inside their own row at 390 px, stacks them at 1280 px, and shows the part that each link names', async () => {
				await enterShowcaseRegion('Sidebars')
				await page.viewport(390, 844)
				await waitForPaint()
				const figure = resolveSpecimen('Settings sections')
				const list = requireValue(figure.querySelector('ul'))
				const links = [...list.querySelectorAll('a')]
				const names = ['Profile', 'Carriers', 'Documents', 'Members', 'Docks']
				expect(links.map((link) => readName(link))).toStrictEqual(names)
				expect(list.scrollWidth).toBeGreaterThan(list.clientWidth)
				expect(new Set(links.map((link) => link.getBoundingClientRect().top)).size).toBe(1)
				expect(document.documentElement.scrollWidth).toBe(390)
				requireValue(links[0]).focus()
				for (const name of names) {
					await pressKeys('{Enter}')
					const pane = requireValue(
						figure.querySelector(requireValue(document.activeElement?.getAttribute('href'))),
					)
					expect(words.get('sidebars-settings')?.at(-1)).toBe(`Page: ${name}`)
					expect(figure.querySelector('[data-navbar-title]')?.textContent).toBe(name)
					expect([...figure.querySelectorAll('.tab-pane.active')]).toStrictEqual([pane])
					expect(pane.checkVisibility({ visibilityProperty: true })).toBe(true)
					expect(
						[...list.querySelectorAll('[aria-current="page"]')].map((link) => readName(link)),
					).toStrictEqual([name])
					expect(list.querySelector('.active')).toBeNull()
					expect(list.querySelector('[aria-current="page"]')).toBe(document.activeElement)
					await waitForPaint()
					const box = requireValue(document.activeElement).getBoundingClientRect()
					expect(box.left).toBeGreaterThanOrEqual(list.getBoundingClientRect().left)
					expect(box.right).toBeLessThanOrEqual(list.getBoundingClientRect().right)
					await pressKeys('{Tab}')
				}
				expect(requireValue(boxes.get('sidebars-settings')).size).toBe(1)

				await page.viewport(1280, 844)
				await waitForPaint()
				expect(list.scrollWidth).toBe(list.clientWidth)
				expect(new Set(links.map((link) => link.getBoundingClientRect().left)).size).toBe(1)
				expect(list.getBoundingClientRect().right).toBeLessThanOrEqual(
					requireValue(figure.querySelector('[data-navbar-title]')).getBoundingClientRect().left,
				)
				for (const link of links) expect(readPaintedContrast(link)).toBeGreaterThan(4.5)
			})

			it('folds the sidebar to a rail that holds every glyph in place and names each one in a tooltip under focus', async () => {
				await enterShowcaseRegion('Sidebars')
				await page.viewport(390, 844)
				await waitForPaint()
				const figure = resolveSpecimen('Rail of icons')
				const rail = requireValue(figure.querySelector<HTMLElement>('[data-navbar-rail]'))
				const toggle = requireValue(rail.querySelector<HTMLElement>('button'))
				const links = [...rail.querySelectorAll<HTMLElement>('a')]
				const names = ['Overview', 'Parcels', 'Carriers', 'Invoices']
				// A link that crosses the foot of the view turns its tooltip to the top, so the rail stands clear of it.
				rail.scrollIntoView({ behavior: 'instant', block: 'center' })
				await waitForPaint()
				const glyphs = [toggle, ...links].map((host) => requireValue(host.querySelector('svg')))
				const wide = rail.offsetWidth
				expect(new Set(glyphs.map((glyph) => glyph.getBoundingClientRect().left)).size).toBe(1)
				expect(toggle.getAttribute('aria-expanded')).toBe('true')
				toggle.focus()
				await pressKeys('{Tab}')
				await waitForPaint()
				expect(document.querySelectorAll('body > .tooltip')).toHaveLength(0)

				toggle.focus()
				await pressKeys('{Enter}')
				await waitForPaint()
				expect(toggle.getAttribute('aria-expanded')).toBe('false')
				expect(document.activeElement).toBe(toggle)
				const narrow = rail.offsetWidth
				expect(narrow).toBeLessThan(wide / 1.5)
				expect(new Set(glyphs.map((glyph) => glyph.getBoundingClientRect().left)).size).toBe(1)
				expect([toggle, ...links].map((link) => readName(link))).toStrictEqual(['Unfold', ...names])
				for (const name of names) {
					await pressKeys('{Tab}')
					await waitForCondition(
						`the tooltip names ${name}`,
						() => document.querySelector('body > .tooltip.show')?.textContent === name,
						COMPONENT_WAIT,
					)
					await waitForPaint()
					const tip = requireValue(document.querySelector('body > .tooltip.show'))
					expect(tip.getBoundingClientRect().left).toBeGreaterThanOrEqual(
						requireValue(document.activeElement).getBoundingClientRect().right - 1,
					)
					await waitForCondition(
						'one tooltip stands',
						() => document.querySelectorAll('body > .tooltip').length === 1,
						COMPONENT_WAIT,
					)
				}
				await pressKeys('{Enter}')
				expect(words.get('sidebars-rail')).toStrictEqual(['Page: Invoices'])
				expect(document.activeElement).toBe(links[3])

				toggle.focus()
				await pressKeys('{Enter}')
				await waitForPaint()
				expect(rail.offsetWidth).toBe(wide)
				expect(toggle.innerText.trim()).toBe('Fold')
				expect(document.querySelectorAll('body > .tooltip')).toHaveLength(0)
				await pressKeys('{Tab}')
				await waitForPaint()
				expect(document.querySelectorAll('body > .tooltip')).toHaveLength(0)
				expect(links.some((link) => link.hasAttribute('aria-describedby'))).toBe(false)
				expect(requireValue(boxes.get('sidebars-rail')).size).toBe(1)
				expect(document.documentElement.scrollWidth).toBe(390)
				for (const link of [toggle, ...links])
					expect(readPaintedContrast(link)).toBeGreaterThan(4.5)
			})
		},
	)

	it.each([
		// The brand of the first navbar names its box glyph with an icon token, which `ICONS` holds.
		['navbar', navbar, ['bi-box-seam'], 11],
		['page-headers', headers, [], 5],
		['sidebars', sidebars, [], 3],
	] as const)(
		'carries no style attribute and only registry classes in the %s section',
		(_id, markup, admitted, count) => {
			const template = document.createElement('template')
			template.innerHTML = markup
			const codes = [...template.content.querySelectorAll('figcaption code')]
			expect(codes).not.toHaveLength(0)
			expect(codes.filter((code) => code.className !== 'text-body-secondary')).toStrictEqual([])
			expect(template.content.querySelectorAll('[style]')).toHaveLength(0)
			expect(template.content.querySelectorAll('figure')).toHaveLength(count)
			const registry = new Set(collectNames(CLASS_NAMES))
			expect([...readClasses(template.content)].filter((name) => !registry.has(name))).toEqual(
				admitted,
			)
		},
	)

	it('changes nothing on load and stops answering its controls on destroy, with the tooltips of a folded rail released', () => {
		const host = document.createElement('div')
		host.innerHTML = sidebars
		document.body.append(host)
		const before = host.innerHTML
		const bars = new Navbar(host)
		try {
			expect(bars.element).toBe(host)
			expect(host.innerHTML).toBe(before)
			const rail = requireValue(host.querySelector<HTMLElement>('[data-navbar-rail]'))
			const toggle = requireValue(rail.querySelector('button'))
			const link = requireValue(rail.querySelector('a'))
			toggle.click()
			expect(toggle.getAttribute('aria-expanded')).toBe('false')
			bars.destroy()
			bars.destroy()
			expect(bars.destroyed).toBe(true)
			link.dispatchEvent(new FocusEvent('focusin', { bubbles: true }))
			toggle.click()
			expect(toggle.getAttribute('aria-expanded')).toBe('false')
			expect(document.querySelectorAll('.tooltip')).toHaveLength(0)
		} finally {
			bars.destroy()
			host.remove()
		}
	})

	it('keeps a long person name in one truncated column inside the application sidebar', async () => {
		await page.viewport(1280, 844)
		await buildShowcase()
		try {
			await enterShowcaseRegion('Sidebars')
			const figure = resolveSpecimen('Application sidebar')
			const panel = requireValue(figure.querySelector<HTMLElement>('.offcanvas-lg'))
			const account = requireValue(
				page.elementLocator(figure).getByRole('button', { name: 'Mara Ellison' }).element(),
			)
			const name = requireValue(account.querySelector<HTMLElement>('.text-truncate'))
			const footer = requireValue(account.closest<HTMLElement>('.nav.flex-column'))
			name.textContent = 'Alexandrina Konstantinos-Bartholomew-Hammersmith'
			await waitForPaint()
			expect([
				readStyle(footer, 'flex-wrap'),
				footer.scrollWidth <= footer.clientWidth,
				account.getBoundingClientRect().right <= panel.getBoundingClientRect().right + 1,
				name.scrollWidth > name.clientWidth,
			]).toStrictEqual(['nowrap', true, true, true])
		} finally {
			await resetShowcase(VIEWPORT)
		}
	})

	it('rules on every example, width, state, and event of sidebars.md with no conflict, no gap, and no idle row, beside one planted fault for each scanner', () => {
		const subjects = buildMatrixSubjects(SIDEBAR_AXES)
		expect(scanMatrix(SIDEBARS)).toStrictEqual([])
		for (const [column, values] of Object.entries(SIDEBAR_AXES))
			expect(scanMatrixUnlisted(SIDEBARS, column, values)).toStrictEqual([])
		expect(scanMatrixSilent(SIDEBARS, subjects, 'to')).toStrictEqual([])
		expect(scanMatrixIdle(SIDEBARS, subjects)).toStrictEqual([])

		expect(
			scanMatrix(appendMatrixConflict(SIDEBARS, 'sidebars-1', 'to', 'rest')).length,
		).toBeGreaterThan(0)
		expect(scanMatrixUnlisted(SIDEBARS, 'event', ['menu', 'planted'])).toHaveLength(1)
		expect(scanMatrixSilent(dropMatrixRow(SIDEBARS, 'sidebars-1'), subjects, 'to')).toHaveLength(1)
		expect(
			scanMatrixIdle(
				SIDEBARS,
				subjects.filter((subject) => subject.event !== 'widen'),
			).length,
		).toBeGreaterThan(0)
	})

	it(
		'shows in each example what sidebars.md rules for every event, in every state and at both widths',
		{ timeout: 240_000 },
		async () => {
			const cases: MatrixCase[] = []
			await stageMedia({ motion: false })
			try {
				await page.viewport(SIDEBAR_WIDTHS.wide, 900)
				await buildShowcase()
				await enterShowcaseRegion('Sidebars')
				isolateElement(requireValue(document.getElementById('sidebars')))
				for (const example of ['application', 'settings', 'rail'] as const)
					for (const width of ['phone', 'wide'] as const)
						for (const from of ['rest', 'open', 'account', 'depot', 'folded'] as const)
							cases.push(...(await driveSidebar({ example, width, from })))
			} finally {
				await releaseMedia()
				await resetShowcase(VIEWPORT)
			}
			expect(cases).toHaveLength(buildMatrixSubjects(SIDEBAR_AXES).length)
			expect(renderMatrixFindings(scanMatrixCases(SIDEBARS, cases))).toBe('')
			expect(
				scanMatrixCases(SIDEBARS, [replaceMatrixObserved(requireValue(cases[0]), 'to', 'planted')]),
			).toHaveLength(1)
		},
	)
})

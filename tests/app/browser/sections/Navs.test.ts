import { requireValue, waitForCondition, waitForDelay } from '@orkestrel/test'
import {
	pressKeys,
	readAccessibilityNode,
	readClasses,
	readPixels,
	readStyle,
	releaseMedia,
	render,
	stageMedia,
} from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { Navs, collectNames } from '@app/browser'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { PACK_STORAGE } from '../../../../app/browser/constants.js'
import crumbs from '../../../../app/browser/sections/breadcrumb.html?raw'
import tabs from '../../../../app/browser/sections/navs-tabs.html?raw'
import pages from '../../../../app/browser/sections/pagination.html?raw'
import {
	COMPONENT_WAIT,
	applyPack,
	applyTheme,
	buildShowcase,
	collectTextSubjects,
	enterShowcaseRegion,
	readPaintedContrast,
	resetShowcase,
	resolveSpecimen,
	waitForPaint,
} from '../../../setupBrowser.js'

const VIEWPORT = Object.freeze({ width: innerWidth, height: innerHeight })
// Names the elements whose boxes hold through every state of a specimen.
const HELD =
	'.card, .card-body, .card-body > :not(template), .btn, .pagination, [data-navs-step], .level, [role="region"], [role="status"], figcaption'
const LOOKS = [
	['default', 'light', false],
	['default', 'dark', false],
	['One Half', 'light', true],
	['One Half', 'dark', true],
] as const
// The specimens this lane adds, by section and caption title.
const SPECIMENS = [
	['Navs and tabs', 'Tabs with counts'],
	['Navs and tabs', 'Tabs down the side'],
	['Navs and tabs', 'Tabs in a scrolling row'],
	['Navs and tabs', 'Tabs in two levels'],
	['Navs and tabs', 'Tabs that stack like an accordion'],
	['Navs and tabs', 'Tab kept in the address'],
	['Navs and tabs', 'Mark that slides'],
	['Navs and tabs', 'Tabs that close'],
	['Navs and tabs', 'Counted pills in one menu'],
	['Navs and tabs', 'Counted pills in a scrolling row'],
	['Pagination', 'Pages left out'],
	['Pagination', 'Page counter under a table'],
	['Pagination', 'Rows on demand'],
	['Breadcrumb', 'Chevron and a glyph per level'],
	['Breadcrumb', 'Path in a pill'],
	['Breadcrumb', 'Folded middle levels'],
	['Breadcrumb', 'Path over a page heading'],
] as const
// The specimens whose tabs the engine alone runs.
const TABBED = [
	'Tabs with counts',
	'Tabs down the side',
	'Tabs in a scrolling row',
	'Tabs in two levels',
	'Tabs that stack like an accordion',
	'Tab kept in the address',
	'Mark that slides',
	'Counted pills in a scrolling row',
] as const

describe('Navs', () => {
	describe.each(LOOKS)('specimens in the %s pack and %s mode at 390 px', (_pack, mode, packed) => {
		const boxes = new Map<string, Set<string>>()
		const words = new Map<string, string[]>()
		const observers = new Set<MutationObserver>()

		// One mount serves every case of a look: each case drives its own figure and reads its own log.
		beforeAll(async () => {
			await page.viewport(1280, 844)
			await buildShowcase()
			await applyPack(packed)
			await applyTheme(mode)
			await page.viewport(390, 844)
			for (const [region, title] of SPECIMENS) {
				await enterShowcaseRegion(region)
				await waitForPaint()
				const figure = resolveSpecimen(title)
				const held = [...figure.querySelectorAll(HELD)]
				const line = figure.querySelector('[role="status"]')
				const shapes = new Set<string>()
				const spoken: string[] = []
				boxes.set(title, shapes)
				words.set(title, spoken)
				const observer = new MutationObserver((records) => {
					const origin = figure.getBoundingClientRect()
					// A figure in a section that is not shown lays out no box.
					if (origin.width > 0 && innerWidth === 390)
						shapes.add(
							held
								.filter((node) => node.isConnected)
								.map((node) => node.getBoundingClientRect())
								.map((box) =>
									[box.top - origin.top, box.left - origin.left, box.width, box.height]
										.map((length) => length.toFixed(1))
										.join(' '),
								)
								.join('\n'),
						)
					if (records.some((record) => record.target === line && record.type === 'childList'))
						spoken.push(line?.textContent ?? '')
				})
				observer.observe(figure, { attributes: true, childList: true, subtree: true })
				observers.add(observer)
				figure.setAttribute('data-observed', '')
				await waitForPaint()
			}
		}, 120_000)

		beforeEach(async () => {
			await page.viewport(390, 844)
			await waitForPaint()
		})

		afterAll(async () => {
			for (const observer of observers) observer.disconnect()
			observers.clear()
			localStorage.removeItem(PACK_STORAGE)
			const address = new URL(location.href)
			address.searchParams.delete('tab')
			history.replaceState(history.state, '', address)
			await resetShowcase(VIEWPORT)
		})

		it.each(SPECIMENS)(
			'keeps the %s specimen %s inside its frame with a gap between its blocks at 390 px and 1280 px, one primary action at most, and its text over 4.5:1',
			async (region, title) => {
				await enterShowcaseRegion(region)
				const root = document.documentElement
				const figure = resolveSpecimen(title)
				const frame = requireValue(figure.firstElementChild)
				for (const width of [390, 1280]) {
					await page.viewport(width, 844)
					await waitForPaint()
					expect(root.scrollWidth).toBe(root.clientWidth)
					const edge = frame.getBoundingClientRect().right
					// A row that scrolls sideways clips its own text.
					expect(
						[...frame.querySelectorAll('.card-body *')]
							.filter((node) => node.closest('.overflow-auto, .visually-hidden') === null)
							.filter((node) => node.getBoundingClientRect().right > edge + 0.5)
							.map((node) => node.outerHTML),
					).toStrictEqual([])
					const blocks = [...figure.querySelectorAll('.card-body')].flatMap((body) =>
						[...body.children]
							.map((block) => block.getBoundingClientRect())
							.filter((box) => box.height > 0)
							.map((box, index, all) => (all[index + 1]?.top ?? Infinity) - box.bottom),
					)
					expect(blocks.length).toBeGreaterThan(0)
					// A bordered pane stands on its tabs, so those two share an edge.
					expect(blocks.filter((space) => space < 4 && space !== 0)).toStrictEqual([])
				}
				expect(figure.querySelectorAll('.btn-primary').length).toBeLessThan(2)
				// The shared text sweep leaves the body of a specimen card out, so the case reads every
				// painted element there that holds a text of its own. WCAG 1.4.3 exempts a disabled control.
				const painted = [...figure.querySelectorAll('.card-body *')].filter(
					(element) =>
						element.checkVisibility() &&
						element.closest('.visually-hidden, :disabled') === null &&
						[...element.childNodes].some((node) => node instanceof Text && node.data.trim() !== ''),
				)
				expect(painted.length).toBeGreaterThan(0)
				expect(
					[...collectTextSubjects(figure), ...painted]
						.filter((element) => readPaintedContrast(element) < 4.5)
						.map((element) => element.outerHTML),
				).toStrictEqual([])
				// A faint ink planted in the body fails this reading.
				const ink = requireValue(painted[0])
				ink.classList.add('opacity-25')
				expect(painted.filter((element) => readPaintedContrast(element) < 4.5)).toContain(ink)
				ink.classList.remove('opacity-25')
			},
			60_000,
		)

		it.each(TABBED)(
			'opens each pane of %s from its tab, keeps the focus on the tab in view, and moves no box',
			async (title) => {
				await enterShowcaseRegion('Navs and tabs')
				const figure = resolveSpecimen(title)
				const list = [...figure.querySelectorAll('[role="tab"]')].filter((tab) =>
					tab.checkVisibility({ visibilityProperty: true }),
				)
				const first = requireValue(list[0])
				if (!(first instanceof HTMLElement)) throw new Error('Missing tab')
				const count = first.closest('.nav')?.querySelectorAll('[role="tab"]').length ?? 0
				first.focus()
				const tops = new Set<number>()
				for (let step = 0; step <= count; step += 1) {
					const tab = requireValue(document.activeElement)
					expect(tab.getAttribute('aria-selected')).toBe('true')
					const pane = requireValue(
						document.getElementById(requireValue(tab.getAttribute('aria-controls'))),
					)
					expect(pane.checkVisibility({ visibilityProperty: true })).toBe(true)
					const siblings = [...requireValue(pane.parentElement).children].filter(
						(node) => node.getAttribute('role') === 'tabpanel',
					)
					expect(
						siblings.filter((node) => node.checkVisibility({ visibilityProperty: true })),
					).toStrictEqual([pane])
					const frame = requireValue(tab.closest('.nav')).getBoundingClientRect()
					const box = tab.getBoundingClientRect()
					expect([box.left >= frame.left - 0.5, box.right <= frame.right + 0.5]).toStrictEqual([
						true,
						true,
					])
					tops.add(requireValue(figure.querySelector('.card-body')).getBoundingClientRect().height)
					await pressKeys('{ArrowRight}')
					await waitForPaint()
				}
				// The arrow keys wrap, so the last step stands on the second tab.
				expect(document.activeElement).not.toBe(first)
				expect(tops.size).toBe(1)
				expect(requireValue(boxes.get(title)).size).toBe(1)
			},
			60_000,
		)

		it('stands the pills beside their pane from md and over it on a phone, and scrolls each long row inside itself', async () => {
			await enterShowcaseRegion('Navs and tabs')
			for (const title of ['Tabs down the side', 'Counted pills in a scrolling row']) {
				const figure = resolveSpecimen(title)
				const list = requireValue(figure.querySelector('.nav'))
				const panes = requireValue(figure.querySelector('.tab-content'))
				expect(list.getBoundingClientRect().bottom).toBeLessThanOrEqual(
					panes.getBoundingClientRect().top,
				)
				await page.viewport(1280, 844)
				await waitForPaint()
				expect(list.getBoundingClientRect().right).toBeLessThanOrEqual(
					panes.getBoundingClientRect().left,
				)
				await page.viewport(390, 844)
				await waitForPaint()
			}
			for (const title of ['Tabs in a scrolling row', 'Counted pills in a scrolling row']) {
				const list = requireValue(resolveSpecimen(title).querySelector('.nav'))
				expect(list.scrollWidth).toBeGreaterThan(list.clientWidth)
				expect(list.scrollHeight).toBe(list.clientHeight)
				expect(new Set([...list.children].map((tab) => tab.getBoundingClientRect().top)).size).toBe(
					1,
				)
			}
		}, 60_000)

		it('opens a stacked tab right under its own row on a phone and under the whole row from md, and names its three tabs in one tab list', async () => {
			await enterShowcaseRegion('Navs and tabs')
			const figure = resolveSpecimen('Tabs that stack like an accordion')
			const list = [...figure.querySelectorAll<HTMLElement>('[role="tab"]')]
			const owner = requireValue(figure.querySelector('[role="tablist"]'))
			expect(owner.getAttribute('aria-owns')?.split(' ')).toStrictEqual(list.map((tab) => tab.id))
			expect(await readAccessibilityNode(owner)).toMatchObject({
				role: 'tablist',
				name: 'Tabs that stack like an accordion',
			})
			for (const tab of list) {
				await userEvent.click(tab)
				const pane = requireValue(
					document.getElementById(requireValue(tab.getAttribute('aria-controls'))),
				).getBoundingClientRect()
				const box = tab.getBoundingClientRect()
				const next = list[list.indexOf(tab) + 1]?.getBoundingClientRect()
				expect(pane.top).toBeGreaterThanOrEqual(box.bottom)
				expect(pane.bottom).toBeLessThanOrEqual(next?.top ?? Infinity)
				expect(box.width).toBeCloseTo(pane.width, 0)
			}
			await page.viewport(1280, 844)
			await waitForPaint()
			expect(new Set(list.map((tab) => tab.getBoundingClientRect().top)).size).toBe(1)
			const pane = requireValue(figure.querySelector('.tab-pane.active')).getBoundingClientRect()
			expect(pane.top).toBeGreaterThanOrEqual(requireValue(list[0]).getBoundingClientRect().bottom)
		}, 60_000)

		it('writes the chosen tab to the tab parameter and keeps the page and the fragment of the address', async () => {
			await enterShowcaseRegion('Navs and tabs')
			const figure = resolveSpecimen('Tab kept in the address')
			const before = new URL(location.href)
			const depth = history.length
			await userEvent.click(page.elementLocator(figure).getByRole('tab', { name: /^Claims/u }))
			const after = new URL(location.href)
			expect(after.searchParams.get('tab')).toBe('claims')
			expect([after.pathname, after.hash, history.length]).toStrictEqual([
				before.pathname,
				before.hash,
				depth,
			])
			expect(document.activeElement?.textContent?.replaceAll(/\s+/gu, ' ').trim()).toBe('Claims 3')
		}, 60_000)

		it('stands the mark on the chosen tab, and keeps the focus on that tab', async () => {
			await stageMedia({ motion: false })
			try {
				await enterShowcaseRegion('Navs and tabs')
				const figure = resolveSpecimen('Mark that slides')
				const nav = requireValue(figure.querySelector('.nav'))
				for (const tab of figure.querySelectorAll<HTMLElement>('.nav-link')) {
					await userEvent.click(tab)
					await waitForPaint()
					expect([...nav.querySelectorAll('.active')]).toStrictEqual([tab])
					expect(document.activeElement).toBe(tab)
					const [origin, box] = [nav.getBoundingClientRect(), tab.getBoundingClientRect()]
					expect(readPixels(nav, 'left', '::after')).toBeCloseTo(box.left - origin.left, 1)
					expect(readPixels(nav, 'top', '::after')).toBeCloseTo(box.top - origin.top, 1)
					expect(readPixels(nav, 'width', '::after')).toBeCloseTo(box.width, 1)
					expect(readPixels(nav, 'height', '::after')).toBeCloseTo(box.height, 1)
					expect(readPixels(nav, 'border-bottom-width', '::after')).toBe(2)
				}
				expect(requireValue(boxes.get('Mark that slides')).size).toBe(1)
			} finally {
				await releaseMedia()
			}
		}, 60_000)

		it('shows each tab that closes whole with its close button inside the row and clear of the Add button at 390 px', async () => {
			await enterShowcaseRegion('Navs and tabs')
			const figure = resolveSpecimen('Tabs that close')
			const list = requireValue(figure.querySelector('[role="tablist"]'))
			const frame = list.getBoundingClientRect()
			const add = requireValue(figure.querySelector('[data-navs-add]')).getBoundingClientRect()
			const shown = [...list.querySelectorAll('button')].map((button) =>
				button.getBoundingClientRect(),
			)
			expect(shown).toHaveLength(6)
			expect(shown.filter((box) => box.left < frame.left || box.right > frame.right)).toStrictEqual(
				[],
			)
			expect(
				shown.filter(
					(box) =>
						box.right > add.left &&
						box.left < add.right &&
						box.bottom > add.top &&
						box.top < add.bottom,
				),
			).toStrictEqual([])
		}, 60_000)

		it('closes a tab by its button and by Delete with the focus on its neighbor, brings it back, adds one with its pane, and keeps the last', async () => {
			await enterShowcaseRegion('Navs and tabs')
			const figure = resolveSpecimen('Tabs that close')
			const scope = page.elementLocator(figure)
			const list = requireValue(figure.querySelector('[role="tablist"]'))
			await userEvent.click(scope.getByRole('button', { name: 'Close Q-2041' }))
			expect(document.activeElement?.textContent?.trim()).toBe('Q-2042')
			expect(document.activeElement?.getAttribute('aria-selected')).toBe('true')
			expect(document.getElementById('navs-tabs-close-2041')).toBeNull()
			expect(document.getElementById('navs-tabs-close-2042')?.checkVisibility()).toBe(true)
			await userEvent.click(scope.getByRole('button', { name: 'Undo' }))
			expect(document.activeElement?.textContent?.trim()).toBe('Q-2041')
			expect([...list.children].map((item) => item.textContent?.trim())).toStrictEqual([
				'Q-2041',
				'Q-2042',
				'Q-2043',
			])
			await userEvent.click(scope.getByRole('button', { name: 'Add a quote' }))
			expect(document.activeElement?.textContent?.trim()).toBe('Add a quote')
			const added = requireValue(document.getElementById('navs-tabs-close-2044-tab'))
			expect(added.getAttribute('aria-selected')).toBe('true')
			expect(added.getBoundingClientRect().right).toBeLessThanOrEqual(
				list.getBoundingClientRect().right,
			)
			expect(document.getElementById('navs-tabs-close-2044')?.innerText).toBe(
				'This quote has no lane yet.',
			)
			// Four tabs pass the row's width, so each close button is scrolled into the row, clear of Add.
			const add = scope.getByRole('button', { name: 'Add a quote' }).element()
			expect(list.scrollWidth).toBeGreaterThan(list.clientWidth)
			for (const button of list.querySelectorAll('.btn-close')) {
				button.scrollIntoView({ block: 'nearest', inline: 'nearest' })
				const [box, frame] = [button.getBoundingClientRect(), list.getBoundingClientRect()]
				expect([box.left >= frame.left - 0.5, box.right <= frame.right + 0.5]).toStrictEqual([
					true,
					true,
				])
				expect(box.bottom).toBeLessThanOrEqual(add.getBoundingClientRect().top)
			}
			added.focus()
			await pressKeys('{Delete}{Delete}{Delete}')
			expect(document.activeElement?.textContent?.trim()).toBe('Q-2041')
			expect(figure.querySelectorAll('[role="tab"], [role="tabpanel"]')).toHaveLength(2)
			await pressKeys('{Delete}')
			expect(document.activeElement?.textContent?.trim()).toBe('Q-2041')
			expect(scope.getByRole('button', { name: 'Close Q-2041' }).element()).toHaveProperty(
				'disabled',
				true,
			)
			await waitForPaint()
			expect(words.get('Tabs that close')).toStrictEqual([
				'Q-2041 is closed.',
				'Q-2041 is open.',
				'Q-2044 is open.',
				'Q-2044 is closed.',
				'Q-2043 is closed.',
				'Q-2042 is closed.',
				'The last quote stays open.',
			])
			expect(requireValue(boxes.get('Tabs that close')).size).toBe(1)
		}, 60_000)

		it('folds the counted pills into one menu whose button names the current pill, returns the focus to it, and shows the same choice in the row from md', async () => {
			await enterShowcaseRegion('Navs and tabs')
			const figure = resolveSpecimen('Counted pills in one menu')
			const toggle = requireValue(figure.querySelector<HTMLElement>('.dropdown-toggle'))
			const row = requireValue(figure.querySelector('nav'))
			expect(row.checkVisibility()).toBe(false)
			toggle.focus()
			await pressKeys('{Enter}')
			await waitForCondition(
				'the menu opens',
				() => toggle.getAttribute('aria-expanded') === 'true',
				COMPONENT_WAIT,
			)
			await pressKeys('{ArrowDown}')
			await userEvent.click(
				page.elementLocator(figure).getByRole('button', { name: /^Invoices 4$/u }),
			)
			await waitForCondition(
				'the menu closes',
				() => toggle.getAttribute('aria-expanded') === 'false',
				COMPONENT_WAIT,
			)
			expect(document.activeElement).toBe(toggle)
			expect(toggle.innerText.replaceAll(/\s+/gu, ' ').trim()).toBe('Invoices 4')
			expect(figure.querySelector<HTMLElement>('.level > .active')?.innerText).toBe(
				'Four invoices bill the load, and one is unpaid.',
			)
			expect(words.get('Counted pills in one menu')).toStrictEqual(['4 invoices shown.'])
			await page.viewport(1280, 844)
			await waitForPaint()
			expect(toggle.checkVisibility()).toBe(false)
			expect(
				[...row.querySelectorAll('[aria-current="page"]')].map((link) =>
					link.textContent?.replaceAll(/\s+/gu, ' ').trim(),
				),
			).toStrictEqual(['Invoices 4'])
			await userEvent.click(page.elementLocator(row).getByRole('link', { name: 'Drivers 2' }))
			expect(document.activeElement).toBe(row.querySelector('.active'))
			expect(toggle.textContent?.replaceAll(/\s+/gu, ' ').trim()).toBe('Drivers 2')
		}, 60_000)

		it('leaves pages out behind a spoken ellipsis in nine equal slots, jumps by the select, and keeps the focus on the page or the arrow', async () => {
			await enterShowcaseRegion('Pagination')
			const figure = resolveSpecimen('Pages left out')
			const scope = page.elementLocator(figure)
			// The spoken text of each slot between the arrows, in order.
			const slots = '.page-item [aria-label^="Page "], .page-item .visually-hidden'
			expect(
				[...figure.querySelectorAll(slots)].map((slot) => slot.textContent.trim()),
			).toStrictEqual([
				'1',
				'Pages 2 to 4 are left out',
				'5',
				'6',
				'7',
				'Pages 8 to 11 are left out',
				'12',
			])
			await userEvent.click(scope.getByRole('button', { name: 'Page 7', exact: true }))
			expect(document.activeElement?.textContent).toBe('7')
			expect(document.activeElement?.closest('[aria-current="page"]')).not.toBeNull()
			await userEvent.selectOptions(scope.getByRole('combobox', { name: 'Page' }), '11')
			expect(
				[...figure.querySelectorAll(slots)].map((slot) => slot.textContent.trim()),
			).toStrictEqual(['1', 'Pages 2 to 7 are left out', '8', '9', '10', '11', '12'])
			const next = requireValue(figure.querySelector<HTMLElement>('[aria-label="Next"]'))
			next.focus()
			await pressKeys('{Enter}{Enter}')
			expect(document.activeElement).toBe(next)
			expect(next.getAttribute('aria-disabled')).toBe('true')
			await waitForPaint()
			expect(words.get('Pages left out')).toStrictEqual([
				'Page 7 of 12.',
				'Page 11 of 12.',
				'Page 12 of 12.',
			])
			const widths = [...figure.querySelectorAll('.page-item')].map(
				(item) => item.getBoundingClientRect().width,
			)
			expect(widths).toHaveLength(9)
			expect(Math.max(...widths) - Math.min(...widths)).toBeLessThan(1.1)
			await userEvent.click(scope.getByRole('button', { name: 'Page 1', exact: true }))
			expect(
				[...figure.querySelectorAll(slots)].map((slot) => slot.textContent.trim()),
			).toStrictEqual(['1', '2', '3', '4', '5', 'Pages 6 to 11 are left out', '12'])
			await waitForPaint()
			expect(requireValue(boxes.get('Pages left out')).size).toBe(1)
		}, 60_000)

		it('turns the pages of a table between Previous and Next, counts them in the line between, and keeps the spent button focused', async () => {
			await enterShowcaseRegion('Pagination')
			const figure = resolveSpecimen('Page counter under a table')
			const [previous, next] = [...figure.querySelectorAll('button')]
			if (!previous || !next) throw new Error('Missing step button')
			expect(previous.getAttribute('aria-disabled')).toBe('true')
			next.focus()
			await pressKeys('{Enter}{Enter}{Enter}')
			expect(document.activeElement).toBe(next)
			expect(next.getAttribute('aria-disabled')).toBe('true')
			expect(
				[...figure.querySelectorAll('tbody')].map((sheet) => sheet.checkVisibility()),
			).toStrictEqual([false, false, true])
			await waitForPaint()
			expect(words.get('Page counter under a table')).toStrictEqual(['Page 2 of 3', 'Page 3 of 3'])
			previous.focus()
			await pressKeys('{Enter}{Enter}')
			expect(document.activeElement).toBe(previous)
			expect(requireValue(boxes.get('Page counter under a table')).size).toBe(1)
		}, 60_000)

		it('loads the next rows on a press, brings the first of them into view, counts them, and stops at the last row with the focus on the button', async () => {
			await enterShowcaseRegion('Pagination')
			const figure = resolveSpecimen('Rows on demand')
			const button = requireValue(figure.querySelector<HTMLElement>('[data-navs-more]'))
			const region = requireValue(figure.querySelector('[role="region"]'))
			const body = requireValue(figure.querySelector('tbody'))
			for (const count of [8, 12]) {
				const first = body.children.length
				button.focus()
				await pressKeys('{Enter}{Enter}')
				expect(button.getAttribute('aria-busy')).toBe('true')
				await waitForCondition(
					'the rows load',
					() => button.getAttribute('aria-busy') === 'false',
					COMPONENT_WAIT,
				)
				expect(body.children).toHaveLength(count)
				const row = requireValue(body.children[first]).getBoundingClientRect()
				expect(row.top).toBeGreaterThanOrEqual(region.getBoundingClientRect().top - 1)
				expect(row.bottom).toBeLessThanOrEqual(region.getBoundingClientRect().bottom + 1)
				expect(document.activeElement).toBe(button)
			}
			expect(button.getAttribute('aria-disabled')).toBe('true')
			await waitForPaint()
			expect(words.get('Rows on demand')).toStrictEqual([
				'8 of 12 invoices shown.',
				'All 12 invoices shown.',
			])
			expect([...requireValue(boxes.get('Rows on demand'))]).toHaveLength(1)
		}, 60_000)

		it('draws a silent chevron between levels, rounds the pill, and opens the folded levels in reading order from the keyboard', async () => {
			await enterShowcaseRegion('Breadcrumb')
			const chevron = resolveSpecimen('Chevron and a glyph per level')
			const items = [...chevron.querySelectorAll('.breadcrumb-item')]
			expect(items.map((item) => item.querySelectorAll('svg').length)).toStrictEqual(
				items.map(() => 1),
			)
			expect(items.slice(1).map((item) => readStyle(item, 'content', '::before'))).toStrictEqual(
				items.slice(1).map(() => '"›" / ""'),
			)
			const pill = requireValue(resolveSpecimen('Path in a pill').querySelector('.breadcrumb'))
			expect(pill.getBoundingClientRect().height).toBeLessThan(48)
			expect(readPixels(pill, 'border-top-left-radius')).toBeGreaterThanOrEqual(
				pill.getBoundingClientRect().height / 2,
			)
			const figure = resolveSpecimen('Folded middle levels')
			const toggle = requireValue(figure.querySelector('button'))
			expect([toggle.title, toggle.ariaLabel]).toStrictEqual(['Hidden levels', 'Hidden levels'])
			toggle.focus()
			await pressKeys('{Enter}')
			await waitForCondition(
				'the levels open',
				() => toggle.getAttribute('aria-expanded') === 'true',
				COMPONENT_WAIT,
			)
			const levels = [...figure.querySelectorAll('.dropdown-item')]
			expect(levels.map((level) => level.textContent?.trim())).toStrictEqual([
				'Poland',
				'Gdańsk',
				'Yard 3',
			])
			await pressKeys('{ArrowDown}')
			expect(document.activeElement).toBe(levels[0])
			await pressKeys('{Escape}')
			await waitForCondition(
				'the levels close',
				() => toggle.getAttribute('aria-expanded') === 'false',
				COMPONENT_WAIT,
			)
			expect(document.activeElement).toBe(toggle)
			expect(requireValue(boxes.get('Folded middle levels')).size).toBe(1)
		}, 60_000)

		it('runs the one action of a page heading under its path, keeps the focus on it, and says the result', async () => {
			await enterShowcaseRegion('Breadcrumb')
			const figure = resolveSpecimen('Path over a page heading')
			const heading = requireValue(figure.querySelector('h1, h2, h3, h4, h5, h6'))
			expect(
				requireValue(figure.querySelector('.breadcrumb')).getBoundingClientRect().bottom,
			).toBeLessThanOrEqual(heading.getBoundingClientRect().top)
			const action = requireValue(figure.querySelector<HTMLElement>('.btn-primary'))
			expect(figure.querySelectorAll('.card-body .btn')).toHaveLength(1)
			await userEvent.click(action)
			expect(document.activeElement).toBe(action)
			await waitForPaint()
			expect(words.get('Path over a page heading')).toStrictEqual([
				'Pickup booked for load NL-4108.',
			])
			expect(requireValue(boxes.get('Path over a page heading')).size).toBe(1)
		}, 60_000)
	})

	describe('alone', () => {
		afterEach(() => {
			const address = new URL(location.href)
			address.searchParams.delete('tab')
			history.replaceState(history.state, '', address)
		})

		it.each([
			['navs-tabs', tabs, 10],
			['pagination', pages, 3],
			['breadcrumb', crumbs, 4],
		] as const)(
			'carries no style attribute and only registry classes in the specimens this script serves in %s',
			(_id, text, count) => {
				const host = document.createElement('div')
				host.innerHTML = text
				const titles: readonly string[] = SPECIMENS.map(([, title]) => title)
				const figures = [...host.querySelectorAll('figure')].filter((figure) =>
					titles.includes(
						figure.querySelector('figcaption .fw-semibold')?.textContent?.trim() ?? '',
					),
				)
				expect(figures).toHaveLength(count)
				const registry = new Set<string>(collectNames(CLASS_NAMES))
				expect(host.querySelectorAll('[style]')).toHaveLength(0)
				for (const figure of figures) {
					// A `bi-NAME` class names a Bootstrap Icons glyph and carries no rule.
					for (const glyph of figure.querySelectorAll('svg.bi'))
						glyph.classList.remove(...[...glyph.classList].filter((name) => name.startsWith('bi-')))
					expect([...readClasses(figure)].filter((name) => !registry.has(name))).toStrictEqual([])
				}
			},
		)

		it.each([
			['loads', 'loads'],
			['claims', 'claims'],
			['unknown', 'loads'],
		] as const)('opens the pane that a tab parameter of %s names, or the first', (name, shown) => {
			const address = new URL(location.href)
			address.searchParams.set('tab', name)
			history.replaceState(history.state, '', address)
			const fixture = render(tabs)
			const navs = new Navs(requireValue(fixture.querySelector<HTMLElement>('[data-navs]')))
			try {
				expect(
					[...fixture.querySelectorAll<HTMLElement>('[data-navs-address] .active')].map(
						(tab) => tab.dataset.navsTab,
					),
				).toStrictEqual([shown])
				expect(fixture.querySelector(`#navs-tabs-address-${shown}.active`)).not.toBeNull()
			} finally {
				navs.destroy()
				fixture.remove()
			}
		})

		it.each([
			['navs-tabs', tabs, '[data-navs-add]'],
			['pagination', pages, '[data-navs-more]'],
			['breadcrumb', crumbs, '[data-navs-say]'],
		] as const)(
			'starts nothing in %s until a press and answers no control after destroy',
			(_id, text, selector) => {
				const fixture = render(text)
				const host = requireValue(fixture.querySelector<HTMLElement>('[data-navs]'))
				const before = host.innerHTML
				const navs = new Navs(host)
				try {
					expect(navs.element).toBe(host)
					expect(host.innerHTML).toBe(before)
					const control = requireValue(host.querySelector<HTMLElement>(selector))
					control.click()
					expect(host.innerHTML).not.toBe(before)
					navs.destroy()
					expect(navs.destroyed).toBe(true)
					const after = host.innerHTML
					control.click()
					expect(host.innerHTML).toBe(after)
				} finally {
					navs.destroy()
					fixture.remove()
				}
			},
		)

		it('drops a running load when it is destroyed', async () => {
			const fixture = render(pages)
			const host = requireValue(fixture.querySelector<HTMLElement>('[data-navs]'))
			const navs = new Navs(host)
			try {
				const count = host.querySelectorAll('[data-navs-feed] tbody tr').length
				requireValue(host.querySelector<HTMLElement>('[data-navs-more]')).click()
				navs.destroy()
				await waitForDelay(700)
				expect(host.querySelectorAll('[data-navs-feed] tbody tr')).toHaveLength(count)
			} finally {
				navs.destroy()
				fixture.remove()
			}
		})
	})
})

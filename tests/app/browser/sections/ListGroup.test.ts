import { requireValue, waitForCondition, waitForDelay } from '@orkestrel/test'
import {
	matchesColor,
	pressKeys,
	readClasses,
	readStyle,
	readToken,
	render,
} from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { ListGroup, collectNames } from '@app/browser'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { PACK_STORAGE } from '../../../../app/browser/constants.js'
import markup from '../../../../app/browser/sections/list-group.html?raw'
import {
	readPaintedContrast,
	COMPONENT_WAIT,
	applyPack,
	applyTheme,
	buildShowcase,
	enterShowcaseRegion,
	readOffsetBoxes,
	resetShowcase,
	resolveSpecimen,
	waitForPaint,
} from '../../../setupBrowser.js'

const VIEWPORT = Object.freeze({ width: innerWidth, height: innerHeight })
// Names the elements whose boxes hold while the open row moves. The open row's edge changes by
// contract, so its content stands for it.
const HELD =
	'.card, .card-body, .list-group, .list-group-item > span, li, [role="status"], figcaption'
const LOOKS = [
	['default', 'light', false],
	['default', 'dark', false],
	['One Half', 'light', true],
	['One Half', 'dark', true],
] as const
const ADDED = ['Long list', 'List cut to a preview', 'Reasons with their conditions'] as const

describe('ListGroup', () => {
	describe('row list at 390 px', () => {
		const boxes = new Set<string>()
		const words: string[] = []
		const observers = new Set<MutationObserver>()

		// Records every held box of the figure and every sentence its live line speaks, at rest and at
		// each change of the figure, so a case reads the states that pass between its own steps.
		beforeEach(async () => {
			await page.viewport(1280, 844)
			await buildShowcase()
			await enterShowcaseRegion('List group')
			await applyPack(false)
			await applyTheme('light')
			await page.viewport(390, 844)
			await waitForPaint()
			boxes.clear()
			words.length = 0
			const figure = resolveSpecimen('Row list')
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

		it('paints the pressed row from aria-current alone and holds every row in place', async () => {
			const rows = [
				...resolveSpecimen('Row list').querySelectorAll<HTMLElement>('button:not(figcaption *)'),
			]
			expect(rows.map((row) => row.getAttribute('aria-current'))).toStrictEqual([
				'true',
				null,
				null,
			])
			for (const [index, detail] of [
				[2, 'HB-2063 reaches Bergen on 2027-01-19.'],
				[1, 'HB-2057 reaches Lisbon on 2027-01-16.'],
			] as const) {
				requireValue(rows[index]).focus()
				await pressKeys('{Enter}')
				expect(rows.every((row) => !row.classList.contains('active'))).toBe(true)
				expect(rows.map((row) => row.getAttribute('aria-current') === 'true')).toStrictEqual(
					rows.map((_, position) => position === index),
				)
				expect(document.activeElement).toBe(rows[index])
				await waitForPaint()
				expect(
					rows.map((row) =>
						matchesColor(
							readStyle(row, 'background-color'),
							readToken(row, '--bs-list-group-active-bg'),
						),
					),
				).toStrictEqual(rows.map((_, position) => position === index))
				expect(
					readPaintedContrast(requireValue(rows[index]?.querySelector('.small'))),
				).toBeGreaterThan(4.5)
				expect(words.at(-1)).toBe(detail)
			}
			expect([...boxes]).toHaveLength(1)
		})
	})

	describe.each(LOOKS)('long lists in the %s pack and %s mode at 390 px', (_pack, mode, packed) => {
		beforeAll(async () => {
			await page.viewport(1280, 844)
			await buildShowcase()
			await enterShowcaseRegion('List group')
			await applyPack(packed)
			await applyTheme(mode)
		}, 120_000)

		beforeEach(async () => {
			await page.viewport(390, 844)
			await waitForPaint()
		})

		afterAll(async () => {
			localStorage.removeItem(PACK_STORAGE)
			await resetShowcase(VIEWPORT)
		})

		it.each(ADDED)(
			'keeps the %s specimen inside its frame with a gap between its blocks at 390 px and 1280 px, one primary action at most, and its text over 4.5:1',
			async (title) => {
				const root = document.documentElement
				const figure = resolveSpecimen(title)
				const edge = requireValue(figure.firstElementChild)
				for (const width of [390, 1280]) {
					await page.viewport(width, 844)
					await waitForPaint()
					expect(root.scrollWidth).toBe(root.clientWidth)
					expect(
						[...edge.querySelectorAll('*')]
							.filter((node) => node.closest('.visually-hidden') === null)
							.filter(
								(node) =>
									node.getBoundingClientRect().right > edge.getBoundingClientRect().right + 0.5,
							)
							.map((node) => node.outerHTML),
					).toStrictEqual([])
					const blocks = [...requireValue(figure.querySelector('.card-body')).children]
						.map((block) => block.getBoundingClientRect())
						.filter((box) => box.height > 0)
						.map((box, index, all) => (all[index + 1]?.top ?? Infinity) - box.bottom)
					expect(blocks.filter((space) => space < 4)).toStrictEqual([])
				}
				expect(figure.querySelectorAll('.btn-primary').length).toBeLessThan(2)
				const texts = [...figure.querySelectorAll('*')].filter(
					(element) =>
						element.checkVisibility({ visibilityProperty: true }) &&
						element.closest('.visually-hidden') === null &&
						[...element.childNodes].some((node) => node instanceof Text && node.data.trim() !== ''),
				)
				expect(texts.some((element) => element.closest('.card-body') !== null)).toBe(true)
				expect(
					texts
						.filter((element) => readPaintedContrast(element) < 4.5)
						.map(({ outerHTML }) => outerHTML),
				).toStrictEqual([])
			},
			60_000,
		)

		it('adds 300 rows to the long list on one press, counts the rows the browser draws as the list scrolls, and moves no box', async () => {
			const figure = resolveSpecimen('Long list')
			const region = requireValue(figure.querySelector<HTMLElement>('[role="region"]'))
			const button = requireValue(figure.querySelector('button'))
			const count = requireValue(figure.querySelector('[data-list-group-drawn]'))
			const held = [requireValue(count.parentElement), region, button].concat(
				requireValue(figure.querySelector<HTMLElement>('[data-vn-tone]')),
			)
			figure.scrollIntoView({ block: 'center' })
			await waitForPaint()
			expect([region.tabIndex, region.getAttribute('aria-label')]).toStrictEqual([0, 'Parcels'])
			expect([region.querySelectorAll('li').length, count.textContent.trim()]).toStrictEqual([
				8,
				'8 rows',
			])
			const before = readOffsetBoxes(held, figure)
			button.focus()
			await pressKeys('{Enter}')
			const rows = [...region.querySelectorAll('li')]
			expect(rows).toHaveLength(308)
			expect(rows.every((row) => row.classList.contains('content-visibility-auto'))).toBe(true)
			expect(document.activeElement).toBe(button)
			expect(button.getAttribute('aria-disabled')).toBe('true')
			expect(figure.querySelector('[role="status"]')?.textContent).toBe(
				'The list holds 308 parcels.',
			)
			const cells = rows.map((row) => requireValue(row.firstElementChild))
			await waitForCondition('the count names the drawn rows', () => {
				const drawn = cells.filter((cell) => cell.checkVisibility({ contentVisibilityAuto: true }))
				return (
					drawn.length > 0 &&
					drawn.length < 150 &&
					count.textContent === `${drawn.length} of 308 rows drawn`
				)
			})
			const last = requireValue(cells.at(-1))
			expect(last.checkVisibility({ contentVisibilityAuto: true })).toBe(false)
			expect(region.textContent).toContain('HB-3308')
			region.scrollTop = region.scrollHeight
			await waitForCondition(
				'the browser draws the last row and leaves the first undrawn',
				() =>
					last.checkVisibility({ contentVisibilityAuto: true }) &&
					!requireValue(cells[0]).checkVisibility({ contentVisibilityAuto: true }) &&
					Number.parseInt(count.textContent, 10) ===
						cells.filter((cell) => cell.checkVisibility({ contentVisibilityAuto: true })).length,
			)
			const heights = rows.map((row) => row.getBoundingClientRect().height)
			expect(Math.max(...heights) - Math.min(...heights)).toBeLessThan(1.5)
			await pressKeys('{Enter}')
			expect(region.querySelectorAll('li')).toHaveLength(308)
			await waitForPaint()
			expect(readOffsetBoxes(held, figure)).toStrictEqual(before)
		}, 60_000)

		it('loads the rest of the preview on one press, moves the focus to the first added row, and holds the rows above it', async () => {
			const figure = resolveSpecimen('List cut to a preview')
			const list = requireValue(figure.querySelector('ul'))
			const button = requireValue(figure.querySelector('button'))
			const line = requireValue(figure.querySelector('[data-vn-tone]'))
			figure.scrollIntoView({ block: 'center' })
			await waitForPaint()
			const held = [...list.children].slice(0, 3)
			const before = readOffsetBoxes(held, figure)
			const sizes = [button, line].map((node) => node.getBoundingClientRect())
			const status = requireValue(figure.querySelector('[role="status"]'))
			expect([list.children.length, status.textContent.trim()]).toStrictEqual([
				4,
				'8 more invoices',
			])
			button.focus()
			await pressKeys('{Enter}')
			await pressKeys('{Enter}')
			expect(button.getAttribute('aria-busy')).toBe('true')
			expect(document.activeElement).toBe(button)
			expect(button.getBoundingClientRect().width).toBe(sizes[0]?.width)
			await waitForCondition(
				'the rest of the list loads',
				() => list.children.length === 12,
				COMPONENT_WAIT,
			)
			expect(document.activeElement).toBe(list.children[4])
			expect(status.textContent).toBe('All 12 invoices shown.')
			expect(button.checkVisibility({ visibilityProperty: true })).toBe(false)
			await waitForPaint()
			expect(readOffsetBoxes(held, figure)).toStrictEqual(before)
			expect([button, line].map((node) => node.getBoundingClientRect().height)).toStrictEqual(
				sizes.map(({ height }) => height),
			)
		}, 60_000)

		it('leads each reason with a glyph over 3:1 and the word of its effect, and nests its conditions under its text', () => {
			const figure = resolveSpecimen('Reasons with their conditions')
			const [reasons, rules] = [...figure.querySelectorAll('.list-group')]
			if (!reasons || !rules) throw new Error('Missing list')
			expect(
				[...reasons.children].map((row) => row.querySelector('.visually-hidden')?.textContent),
			).toStrictEqual(['Blocks: ', 'Raises: ', 'Lowers: '])
			for (const row of [...reasons.children, ...rules.children]) {
				const glyph = requireValue(row.querySelector('svg'))
				expect(readPaintedContrast(glyph)).toBeGreaterThan(3)
				const nested = requireValue(row.querySelector('ul'))
				expect(nested.children.length).toBeGreaterThan(0)
				const text = requireValue(nested.parentElement?.firstElementChild)
				expect(nested.getBoundingClientRect().left).toBe(text.getBoundingClientRect().left)
				expect(nested.getBoundingClientRect().top).toBeGreaterThanOrEqual(
					text.getBoundingClientRect().bottom,
				)
				expect(glyph.getBoundingClientRect().right).toBeLessThan(text.getBoundingClientRect().left)
			}
			expect([...rules.children].map((row) => row.querySelector('p')?.textContent)).toStrictEqual([
				'Blocks',
				'Raises',
				'Lowers',
			])
			// Each rule under an effect holds its own conditions.
			const conditions = [...rules.querySelectorAll(':scope > li > div > ul > li')].map(
				(rule) => rule.querySelectorAll('ul > li').length,
			)
			expect(conditions.length).toBeGreaterThan(3)
			expect(Math.min(...conditions)).toBeGreaterThan(0)
		})
	})

	it('carries no style attribute and only registry classes', () => {
		const host = document.createElement('div')
		host.innerHTML = markup
		const registry = new Set<string>(collectNames(CLASS_NAMES))
		expect(host.querySelectorAll('[style]')).toHaveLength(0)
		for (const title of ADDED) {
			const name = [...host.querySelectorAll('figcaption .fw-semibold')].find(
				(text) => text.textContent.trim() === title,
			)
			const figure = requireValue(name?.closest('figure'))
			// A `bi-NAME` class names a Bootstrap Icons glyph and carries no rule.
			for (const glyph of figure.querySelectorAll('svg.bi'))
				glyph.classList.remove(...[...glyph.classList].filter((item) => item.startsWith('bi-')))
			expect([...readClasses(figure)].filter((item) => !registry.has(item))).toStrictEqual([])
		}
	})

	it('drops a running load when it is destroyed', async () => {
		const fixture = render(markup)
		const host = requireValue(fixture.querySelector<HTMLElement>('[data-list-group]'))
		const lists = new ListGroup(host)
		try {
			const [long, preview] = ['[data-list-group-long]', '[data-list-group-more]'].map((name) =>
				requireValue(host.querySelector<HTMLElement>(name)),
			)
			if (!long || !preview) throw new Error('Missing specimen')
			requireValue(preview.querySelector('button')).click()
			lists.destroy()
			requireValue(long.querySelector('button')).click()
			await waitForDelay(700)
			expect([long, preview].map((item) => item.querySelectorAll('li').length)).toStrictEqual([
				8, 4,
			])
		} finally {
			lists.destroy()
			fixture.remove()
		}
	})

	it('starts nothing until a press and answers no row after destroy', () => {
		const host = document.createElement('div')
		host.innerHTML = markup
		document.body.append(host)
		const before = host.innerHTML
		const lists = new ListGroup(host)
		try {
			expect(lists.element).toBe(host)
			expect(host.innerHTML).toBe(before)
			const rows = [...host.querySelectorAll<HTMLElement>('#list-group-row-list button')]
			requireValue(rows[1]).click()
			expect(rows.map((row) => row.getAttribute('aria-current'))).toStrictEqual([
				null,
				'true',
				null,
			])
			expect(rows.every((row) => !row.classList.contains('active'))).toBe(true)
			lists.destroy()
			lists.destroy()
			expect(lists.destroyed).toBe(true)
			const held = host.innerHTML
			for (const row of rows) row.click()
			expect(host.innerHTML).toBe(held)
		} finally {
			lists.destroy()
			host.remove()
		}
	})
})

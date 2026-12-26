import { requireValue, waitForCondition, waitForDelay } from '@orkestrel/test'
import { clickAccessible, readClasses, render } from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { Placeholders, collectNames } from '@app/browser'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { PACK_STORAGE } from '../../../../app/browser/constants.js'
import markup from '../../../../app/browser/sections/placeholders.html?raw'
import {
	readPaintedContrast,
	COMPONENT_WAIT,
	applyPack,
	applyTheme,
	buildShowcase,
	collectTextSubjects,
	enterShowcaseRegion,
	readLineBoxes,
	readOffsetBoxes,
	resetShowcase,
	resolveSpecimen,
	waitForPaint,
} from '../../../setupBrowser.js'

const VIEWPORT = Object.freeze({ width: innerWidth, height: innerHeight })
// Names the elements whose boxes hold through every state of the block.
const HELD =
	'.card, .card-body, .card-footer, .level, button, input[type="checkbox"], li, figcaption'

describe('Placeholders', () => {
	describe('loading block at 390 px', () => {
		const boxes = new Set<string>()
		const observers = new Set<MutationObserver>()

		// Records every held box of the figure at rest and at each change of the figure, so a case reads
		// the states that pass between its own steps.
		beforeEach(async () => {
			await page.viewport(1280, 844)
			await buildShowcase()
			await enterShowcaseRegion('Placeholders')
			await applyPack(false)
			await applyTheme('light')
			await page.viewport(390, 844)
			await waitForPaint()
			boxes.clear()
			const figure = resolveSpecimen('Loading block and failed block')
			const held = [...figure.querySelectorAll(HELD)]
			const observer = new MutationObserver(() => {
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

		it('keeps the block box while it loads, fills, and fails, and hands the focus of Retry to the button that stays', async () => {
			const figure = resolveSpecimen('Loading block and failed block')
			const block = requireValue(figure.querySelector<HTMLElement>('[role="region"]'))
			const load = requireValue(figure.querySelector<HTMLElement>('[data-placeholders-load]'))
			const height = block.getBoundingClientRect().height
			expect(block.innerText).toContain('Northline Freight')

			await clickAccessible('switch', 'Take the server offline')
			await clickAccessible('button', 'Reload')
			expect(block.getAttribute('aria-busy')).toBe('true')
			expect(block.innerText.trim()).toBe('Loading the carrier rates.')
			await waitForCondition(
				'the block fails',
				() => block.getAttribute('aria-busy') === 'false',
				COMPONENT_WAIT,
			)
			const alert = requireValue(block.querySelector('[role="alert"]'))
			expect(block.innerText).toContain('The rate server is offline.')
			expect(block.innerText).not.toContain('Northline Freight')
			await waitForPaint()
			expect(readPaintedContrast(alert)).toBeGreaterThan(4.5)

			await clickAccessible('switch', 'Take the server offline')
			await clickAccessible('button', 'Retry')
			expect(block.getAttribute('aria-busy')).toBe('true')
			expect(document.activeElement).toBe(load)
			await waitForCondition(
				'the block fills',
				() => block.getAttribute('aria-busy') === 'false',
				COMPONENT_WAIT,
			)
			expect(block.innerText).toContain('Northline Freight')
			expect(document.activeElement).toBe(load)
			expect(block.getBoundingClientRect().height).toBe(height)
			expect([...boxes]).toHaveLength(1)
			// Control: a block without its reservation shrinks to the filled pane, and the record reads it.
			requireValue(block.querySelector('.level')).classList.remove('level')
			await waitForPaint()
			expect([...boxes]).toHaveLength(2)
		})
	})

	describe.each([
		['default', 'light', false],
		['default', 'dark', false],
		['One Half', 'light', true],
		['One Half', 'dark', true],
	] as const)(
		'four loading layouts and their Reload button in the %s pack and %s mode at 390 px',
		(_pack, mode, packed) => {
			beforeAll(async () => {
				await page.viewport(1280, 844)
				await buildShowcase()
				await enterShowcaseRegion('Placeholders')
				await applyPack(packed)
				await applyTheme(mode)
				await page.viewport(390, 844)
				await waitForPaint()
			}, 120_000)

			afterAll(async () => {
				localStorage.removeItem(PACK_STORAGE)
				await resetShowcase(VIEWPORT)
			})

			it('swaps a list, a paragraph, a table, and a product for placeholders of their form and back, says both, and holds every box and the focus', async () => {
				const figure = resolveSpecimen('Loading layouts')
				const reload = requireValue(figure.querySelector<HTMLElement>('[data-placeholders-reload]'))
				const line = requireValue(figure.querySelector<HTMLElement>('[role="status"]'))
				const layouts = [...figure.querySelectorAll<HTMLElement>('[data-placeholders-layout]')]
				const held = [
					figure,
					...figure.querySelectorAll('.card, .card-body, .level, .btn, [role="status"]'),
				]
				const rest = readOffsetBoxes(held, figure)
				const names = ['Drivers on shift', 'Handover note', 'Loads today', 'Packing supplies']
				const content = ['Ines Duarte', 'Gate 4', 'LF-4102', 'Pallet wrap']
				expect(layouts.map((layout) => layout.getAttribute('aria-label'))).toStrictEqual(names)
				expect(
					layouts.map((layout, index) => layout.innerText.includes(content[index] ?? '')),
				).toStrictEqual([true, true, true, true])
				expect(line.textContent).toBe('Loaded')

				await clickAccessible('button', 'Reload the layouts')
				await waitForPaint()
				expect(line.textContent).toBe('Loading')
				expect(figure.querySelectorAll('.spinner-border-sm')).toHaveLength(1)
				expect(reload.getAttribute('aria-disabled')).toBe('true')
				expect(layouts.map((layout) => layout.getAttribute('aria-busy'))).toStrictEqual(
					names.map(() => 'true'),
				)
				// Each layout shows its placeholders alone, and says one Loading text for them.
				expect(layouts.map((layout) => layout.innerText.trim())).toStrictEqual([
					'Loading the drivers.',
					'Loading the note.',
					'Loading the loads.',
					'Loading the product.',
				])
				for (const layout of layouts) {
					const pane = requireValue(layout.querySelector('.tab-pane.active'))
					const glow = requireValue(pane.querySelector('.placeholder-glow[aria-hidden="true"]'))
					expect(pane.querySelectorAll('.visually-hidden')).toHaveLength(1)
					const bars = [...glow.querySelectorAll('.placeholder')].map((bar) =>
						bar.getBoundingClientRect(),
					)
					const frame = layout.getBoundingClientRect()
					expect(bars.length).toBeGreaterThan(2)
					expect(
						bars.every(
							(bar) =>
								bar.width > 0 &&
								bar.height > 0 &&
								bar.left >= frame.left - 0.5 &&
								bar.right <= frame.right + 0.5 &&
								bar.bottom <= frame.bottom + 0.5,
						),
					).toBe(true)
				}
				expect(readOffsetBoxes(held, figure)).toStrictEqual(rest)
				// A press while the layouts load starts no second load.
				reload.click()
				await waitForCondition(
					'the layouts fill',
					() => line.textContent === 'Loaded',
					COMPONENT_WAIT,
				)
				await waitForPaint()
				expect(layouts.map((layout) => layout.getAttribute('aria-busy'))).toStrictEqual(
					names.map(() => 'false'),
				)
				expect(
					layouts.map((layout, index) => layout.innerText.includes(content[index] ?? '')),
				).toStrictEqual([true, true, true, true])
				expect(reload.getAttribute('aria-disabled')).toBe('false')
				expect(document.activeElement).toBe(reload)
				expect(readOffsetBoxes(held, figure)).toStrictEqual(rest)
			}, 60_000)

			it('keeps the layouts inside their frame at 390 px and 1280 px and their text over 4.5:1', async () => {
				const root = document.documentElement
				const figure = resolveSpecimen('Loading layouts')
				const frame = requireValue(figure.firstElementChild)
				for (const [width, columns] of [
					[390, 1],
					[1280, 2],
				] as const) {
					await page.viewport(width, 844)
					await waitForPaint()
					expect(root.scrollWidth).toBe(root.clientWidth)
					const edge = frame.getBoundingClientRect().right
					expect(readLineBoxes(frame).filter((box) => box.right > edge)).toStrictEqual([])
					expect(
						new Set(
							[...figure.querySelectorAll('[data-placeholders-layout]')].map(
								(layout) => layout.getBoundingClientRect().left,
							),
						).size,
					).toBe(columns)
				}
				expect(
					collectTextSubjects(figure)
						.filter((element) => readPaintedContrast(element) < 4.5)
						.map((element) => element.outerHTML),
				).toStrictEqual([])
			}, 60_000)
		},
	)

	it('carries no style attribute and only registry classes in the section', () => {
		const host = document.createElement('div')
		host.innerHTML = markup
		const registry = new Set<string>(collectNames(CLASS_NAMES))
		expect(host.querySelectorAll('[data-placeholders-layout]')).toHaveLength(4)
		expect(host.querySelectorAll('[style]')).toHaveLength(0)
		expect([...readClasses(host)].filter((name) => !registry.has(name))).toStrictEqual([])
	})

	it('drops the layouts in progress on destroy and answers no press after it', async () => {
		const fixture = render(markup)
		const host = requireValue(fixture.querySelector<HTMLElement>('[data-placeholders]'))
		const placeholders = new Placeholders(host)
		try {
			const reload = requireValue(host.querySelector<HTMLElement>('[data-placeholders-reload]'))
			const line = requireValue(reload.closest('figure')?.querySelector('[role="status"]'))
			reload.click()
			expect(line.textContent).toBe('Loading')
			placeholders.destroy()
			const held = host.innerHTML
			reload.click()
			// The answer is due 600 ms after the press, so its absence reads past that time.
			await waitForDelay(700)
			expect(host.innerHTML).toBe(held)
		} finally {
			placeholders.destroy()
			fixture.remove()
		}
	})

	it('starts nothing until a press and drops the load in progress on destroy', async () => {
		const host = document.createElement('div')
		host.innerHTML = markup
		document.body.append(host)
		const before = host.innerHTML
		const placeholders = new Placeholders(host)
		try {
			expect(placeholders.element).toBe(host)
			expect(host.innerHTML).toBe(before)
			const load = requireValue(host.querySelector<HTMLElement>('[data-placeholders-load]'))
			load.click()
			expect(load.getAttribute('aria-disabled')).toBe('true')
			placeholders.destroy()
			placeholders.destroy()
			expect(placeholders.destroyed).toBe(true)
			const held = host.innerHTML
			// The answer is due 600 ms after the press, so its absence reads past that time.
			await waitForDelay(700)
			expect(host.innerHTML).toBe(held)
		} finally {
			placeholders.destroy()
			host.remove()
		}
	})
})

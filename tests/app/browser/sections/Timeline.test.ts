import { requireValue, waitForCondition } from '@orkestrel/test'
import { pressKeys, readClasses, readPixels, readStyle, render } from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { Timeline, collectNames } from '@app/browser'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { PACK_STORAGE } from '../../../../app/browser/constants.js'
import questions from '../../../../app/browser/sections/accordion.html?raw'
import sequences from '../../../../app/browser/sections/steps-timeline.html?raw'
import {
	readPaintedContrast,
	COMPONENT_WAIT,
	applyPack,
	applyTheme,
	buildShowcase,
	enterShowcaseRegion,
	readLineBoxes,
	readOffsetBoxes,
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
const SEQUENCES = 'Steps and timeline'
const QUESTIONS = 'Accordion'
// The specimens this file proves, by section and caption title.
const SPECIMENS = [
	[SEQUENCES, 'Steps with captions'],
	[SEQUENCES, 'Steps as cards'],
	[SEQUENCES, 'Steps with glyphs'],
	[SEQUENCES, 'Small step tracker'],
	[SEQUENCES, 'Entries on both sides'],
	[SEQUENCES, 'Sideways timeline'],
	[SEQUENCES, 'Entries with avatars'],
	[SEQUENCES, 'Entries with a status'],
	[SEQUENCES, 'Days that stay in view'],
	[SEQUENCES, 'Entries with pictures'],
	[SEQUENCES, 'Change history'],
	[QUESTIONS, 'Plus and minus markers'],
	[QUESTIONS, 'Numbered questions'],
	[QUESTIONS, 'Headers with a second line'],
	[QUESTIONS, 'Questions in two columns'],
] as const

describe('Timeline', () => {
	describe.each(LOOKS)('specimens in the %s pack and %s mode at 390 px', (_pack, mode, packed) => {
		beforeAll(async () => {
			await page.viewport(1280, 844)
			await buildShowcase()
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
					// A region that scrolls clips its own text.
					expect(
						[...frame.querySelectorAll('*')]
							.filter((node) => node.closest('.overflow-auto, .visually-hidden') === null)
							.flatMap((node) => [...readLineBoxes(node)])
							.filter((box) => box.width > 1 && box.right > edge + 0.5),
					).toStrictEqual([])
					const blocks = [...figure.querySelectorAll('.card-body')].flatMap((body) =>
						[...body.children]
							.map((block) => block.getBoundingClientRect())
							.filter((box) => box.height > 0)
							.map((box, index, all) => (all[index + 1]?.top ?? Infinity) - box.bottom),
					)
					expect(blocks.length).toBeGreaterThan(0)
					expect(blocks.filter((space) => space < 4)).toStrictEqual([])
				}
				expect(figure.querySelectorAll('.btn-primary').length).toBeLessThan(2)
				const texts = [...figure.querySelectorAll('*')].filter(
					(element) =>
						element.checkVisibility({ visibilityProperty: true }) &&
						element.closest('.visually-hidden, .tab-pane:not(.active)') === null &&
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

		it('marks one current step in each step form, and turns the captioned row into a column below md', async () => {
			await enterShowcaseRegion(SEQUENCES)
			for (const [title, name] of [
				['Steps with captions', 'Loading'],
				['Steps as cards', 'Loading'],
				['Steps with glyphs', 'In transit'],
			] as const) {
				const current = resolveSpecimen(title).querySelectorAll('[aria-current="step"]')
				expect(current).toHaveLength(1)
				expect(current[0]?.textContent).toContain(name)
			}
			const rows = [...resolveSpecimen('Small step tracker').querySelectorAll('li')]
			expect(rows.length).toBeGreaterThan(2)
			for (const row of rows) {
				expect(row.querySelectorAll('[aria-current="step"]')).toHaveLength(1)
				const bar = requireValue(row.querySelector('[role="progressbar"]'))
				const share = Number(bar.getAttribute('aria-valuenow')) / 4
				expect(row.textContent).toContain(`Step ${share * 4} of 4`)
				expect(bar.getAttribute('aria-valuetext')).toBe(`Step ${share * 4} of 4`)
				expect(
					requireValue(bar.firstElementChild).getBoundingClientRect().width /
						bar.getBoundingClientRect().width,
				).toBeCloseTo(share, 1)
			}
			const steps = [...resolveSpecimen('Steps with captions').querySelectorAll('li')]
			for (const [width, lines, columns] of [
				[390, steps.length, 1],
				[767, steps.length, 1],
				[768, 1, steps.length],
			] as const) {
				await page.viewport(width, 844)
				await waitForPaint()
				const boxes = steps.map((step) => step.getBoundingClientRect())
				expect([
					new Set(boxes.map(({ top }) => Math.round(top))).size,
					new Set(boxes.map(({ left }) => Math.round(left))).size,
				]).toStrictEqual([lines, columns])
				// The caption stands under its title, clear of the check at the end of a finished step.
				for (const step of steps) {
					const [name, caption] = [...requireValue(step.querySelector('.col')).children].map(
						(part) => part.getBoundingClientRect(),
					)
					if (!name || !caption) throw new Error('Missing caption')
					expect(caption.top).toBeGreaterThanOrEqual(name.bottom)
				}
				expect(readPixels(requireValue(steps[0]), 'width', '::after')).toBeGreaterThanOrEqual(16)
			}
		}, 60_000)

		it('stands the entries on one side at 390 px and on both sides at 1280 px, and scrolls the sideways timeline from the keyboard', async () => {
			await enterShowcaseRegion(SEQUENCES)
			const entries = [...resolveSpecimen('Entries on both sides').querySelectorAll('li')]
			expect(
				new Set(
					entries.map(
						(entry) => requireValue(entry.firstElementChild).getBoundingClientRect().left,
					),
				).size,
			).toBe(1)
			await page.viewport(1280, 844)
			await waitForPaint()
			const sides = entries.map((entry) => {
				const box = entry.getBoundingClientRect()
				const text = requireValue(entry.firstElementChild).getBoundingClientRect()
				return text.right < box.left + box.width / 2
			})
			expect(sides).toStrictEqual(entries.map((_, index) => index % 2 === 0))
			const figure = resolveSpecimen('Sideways timeline')
			const region = requireValue(figure.querySelector<HTMLElement>('[role="region"]'))
			expect(region.previousElementSibling?.textContent.trim()).toBe('Scroll sideways')
			for (const width of [1280, 390]) {
				await page.viewport(width, 844)
				await waitForPaint()
				region.scrollLeft = 0
				expect(region.scrollWidth).toBeGreaterThan(region.clientWidth)
				expect(
					new Set(
						[...region.querySelectorAll('li')].map((entry) => entry.getBoundingClientRect().top),
					).size,
				).toBe(1)
				region.focus()
				expect(document.activeElement).toBe(region)
				await pressKeys('{ArrowRight}')
				await waitForCondition(
					'the arrow key scrolls the axis',
					() => region.scrollLeft > 0,
					COMPONENT_WAIT,
				)
			}
		}, 60_000)

		it('keeps the date of the day in view while its entries scroll, under the header of the page', async () => {
			await enterShowcaseRegion(SEQUENCES)
			const region = requireValue(
				resolveSpecimen('Days that stay in view').querySelector<HTMLElement>('[role="region"]'),
			)
			expect(region.tabIndex).toBe(0)
			region.scrollIntoView({ block: 'center', behavior: 'instant' })
			// The region holds the layer of its headings to itself, so none covers the page header.
			expect(readStyle(region, 'z-index')).toBe('0')
			const days = [...region.querySelectorAll<HTMLElement>('.sticky-top')]
			expect(days.length).toBeGreaterThan(1)
			for (const day of days) {
				const group = requireValue(day.parentElement)
				region.scrollTop = 0
				region.scrollTop =
					group.getBoundingClientRect().top - region.getBoundingClientRect().top + 24
				await waitForPaint()
				const top = region.getBoundingClientRect().top + region.clientTop
				expect(day.getBoundingClientRect().top).toBeCloseTo(top, 0)
				const box = day.getBoundingClientRect()
				expect(document.elementFromPoint(box.right - 4, box.top + box.height / 2)).toBe(day)
			}
		})

		it('folds the changes behind their count, returns a value on Undo and sets it again on Redo, says so, and keeps the focus on the button', async () => {
			await enterShowcaseRegion(SEQUENCES)
			const figure = resolveSpecimen('Change history')
			const [fold] = [...figure.querySelectorAll('button')]
			if (!fold) throw new Error('Missing button')
			const panel = requireValue(figure.querySelector('.collapse'))
			const rows = [...panel.querySelectorAll('li')]
			const status = requireValue(figure.querySelector('[role="status"]'))
			expect(requireValue(fold.querySelector('.badge')).textContent).toBe(String(rows.length))
			expect([panel.checkVisibility(), fold.getAttribute('aria-expanded')]).toStrictEqual([
				false,
				'false',
			])
			figure.scrollIntoView({ block: 'start' })
			fold.focus()
			await pressKeys('{Enter}')
			await waitForCondition(
				'the history unfolds',
				() => panel.classList.contains('show'),
				COMPONENT_WAIT,
			)
			await waitForPaint()
			expect(fold.getAttribute('aria-expanded')).toBe('true')
			expect(document.activeElement).toBe(fold)
			const held = [...figure.querySelectorAll('dl, dd, li, button, [data-vn-tone]')]
			const before = readOffsetBoxes(held, figure)
			for (const row of rows) {
				const button = requireValue(row.querySelector('button'))
				const value = requireValue(
					figure.querySelector(`[data-timeline-value="${row.dataset.timelineChange}"]`),
				)
				const [old, set] = ['del', 'ins'].map((name) => row.querySelector(name)?.textContent)
				if (!old || !set) throw new Error('Missing value')
				const name = requireValue(row.querySelector('[data-timeline-name]')).textContent
				expect(value.textContent).toBe(set)
				button.focus()
				for (const [text, line, label] of [
					[old, `${name} is ${old} again.`, 'Redo'],
					[set, `${name} is ${set}.`, 'Undo'],
				] as const) {
					await pressKeys('{Enter}')
					await waitForPaint()
					expect(value.textContent).toBe(text)
					expect(status.textContent).toBe(line)
					expect(button.querySelector('.tab-pane.active')?.textContent).toMatch(
						new RegExp(`^${label} the .+ change$`, 'u'),
					)
					expect(document.activeElement).toBe(button)
					expect(readOffsetBoxes(held, figure)).toStrictEqual(before)
				}
			}
		}, 60_000)

		it.each(SPECIMENS.filter(([region]) => region === QUESTIONS))(
			'opens and closes each panel of the %s specimen %s from the keyboard, keeps the focus on the header, and holds the box of every header above it',
			async (region, title) => {
				await enterShowcaseRegion(region)
				const figure = resolveSpecimen(title)
				figure.scrollIntoView({ block: 'start' })
				const headers = [...figure.querySelectorAll<HTMLButtonElement>('.accordion-button')]
				expect(headers.length).toBeGreaterThan(2)
				for (const header of headers) {
					const panel = requireValue(
						document.getElementById(requireValue(header.getAttribute('aria-controls'))),
					)
					const size = header.getBoundingClientRect().height
					const steps = header.getAttribute('aria-expanded') === 'true' ? [false, true] : [true]
					for (const shown of steps) {
						header.focus()
						await pressKeys('{Enter}')
						await waitForCondition(
							'the panel settles',
							() =>
								panel.classList.contains('collapse') && panel.classList.contains('show') === shown,
							COMPONENT_WAIT,
						)
						expect(header.getAttribute('aria-expanded')).toBe(String(shown))
						expect(panel.checkVisibility()).toBe(shown)
						expect(document.activeElement).toBe(header)
						expect(header.getBoundingClientRect().height).toBe(size)
					}
				}
			},
			60_000,
		)

		it('shows a plus on each closed header and a minus on the open one', async () => {
			await enterShowcaseRegion(QUESTIONS)
			const headers = [
				...resolveSpecimen('Plus and minus markers').querySelectorAll('.accordion-button'),
			]
			const states = headers.map((header) => header.getAttribute('aria-expanded') === 'true')
			expect(new Set(states).size).toBe(2)
			expect(
				headers.map((header) =>
					decodeURIComponent(readStyle(header, 'background-image', '::after')).includes('M8 2v12'),
				),
			).toStrictEqual(states.map((open) => !open))
			expect(headers.map((header) => readStyle(header, 'transform', '::after'))).toStrictEqual(
				headers.map(() => 'none'),
			)
		})

		it('numbers each question through a counter in a gutter of its own, with the number in its spoken name', async () => {
			await enterShowcaseRegion(QUESTIONS)
			const items = [...resolveSpecimen('Numbered questions').querySelectorAll('ol > li')]
			expect(items.length).toBeGreaterThan(2)
			expect(
				new Set(
					items.map((item) => requireValue(item.firstElementChild).getBoundingClientRect().left),
				).size,
			).toBe(1)
			for (const [index, item] of items.entries()) {
				expect(readStyle(item, 'content', '::before')).toContain('counter')
				const header = requireValue(item.querySelector('.accordion-button'))
				expect(header.textContent.trim()).toMatch(new RegExp(`^Question ${index + 1}: `, 'u'))
				expect(header.getBoundingClientRect().left).toBeGreaterThan(
					item.getBoundingClientRect().left + readPixels(item, 'width', '::before'),
				)
			}
		})

		it('stands the questions in one column at 767 px and in two from 768 px', async () => {
			await enterShowcaseRegion(QUESTIONS)
			const groups = [...resolveSpecimen('Questions in two columns').querySelectorAll('.accordion')]
			expect(groups).toHaveLength(2)
			for (const [width, columns] of [
				[767, 1],
				[768, 2],
			] as const) {
				await page.viewport(width, 844)
				await waitForPaint()
				expect(new Set(groups.map((group) => group.getBoundingClientRect().left)).size).toBe(
					columns,
				)
			}
		})
	})

	it.each([
		['steps-timeline', sequences, SEQUENCES],
		['accordion', questions, QUESTIONS],
	] as const)(
		'carries no style attribute and only registry classes in the added specimens of %s',
		(_id, text, region) => {
			const host = document.createElement('div')
			host.innerHTML = text
			const titles = SPECIMENS.filter(([name]) => name === region).map(([, title]) => title)
			const registry = new Set<string>(collectNames(CLASS_NAMES))
			expect(host.querySelectorAll('[style]')).toHaveLength(0)
			for (const title of titles) {
				const name = [...host.querySelectorAll('figcaption .fw-semibold')].find(
					(node) => node.textContent.trim() === title,
				)
				const figure = requireValue(name?.closest('figure'))
				// A `bi-NAME` class names a Bootstrap Icons glyph and carries no rule.
				for (const glyph of figure.querySelectorAll('svg.bi'))
					glyph.classList.remove(...[...glyph.classList].filter((item) => item.startsWith('bi-')))
				expect([...readClasses(figure)].filter((item) => !registry.has(item))).toStrictEqual([])
			}
		},
	)

	it('starts nothing until a press and answers no control after destroy', () => {
		const fixture = render(sequences)
		const host = requireValue(fixture.querySelector<HTMLElement>('[data-timeline]'))
		const before = host.innerHTML
		const timeline = new Timeline(host)
		try {
			expect(timeline.element).toBe(host)
			expect(host.innerHTML).toBe(before)
			const undo = requireValue(
				host.querySelector<HTMLButtonElement>('[data-timeline-change] button'),
			)
			undo.click()
			expect(host.innerHTML).not.toBe(before)
			timeline.destroy()
			timeline.destroy()
			expect(timeline.destroyed).toBe(true)
			const after = host.innerHTML
			undo.click()
			expect(host.innerHTML).toBe(after)
		} finally {
			timeline.destroy()
			fixture.remove()
		}
	})
})

import { requireValue } from '@orkestrel/test'
import {
	clickAccessible,
	matchesColor,
	pressKeys,
	readClasses,
	readStyle,
	readToken,
	render,
	waitForFrame,
} from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { Progress, collectNames } from '@app/browser'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { PACK_STORAGE } from '../../../../app/browser/constants.js'
import markup from '../../../../app/browser/sections/progress.html?raw'
import {
	readPaintedContrast,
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
const LOOKS = [
	['default', 'light', false],
	['default', 'dark', false],
	['One Half', 'light', true],
	['One Half', 'dark', true],
] as const
const SPECIMENS = [
	'Heading and state',
	'Label that moves',
	'Stack with a legend',
	'Bar in blocks',
	'Goal mark',
	'Bar in a sentence',
	'Rings at three sizes',
	'Ring colors',
	'Ring moved by a range',
	'Half-circle gauge',
	'Rings in a table',
	'Reading line',
]
// The specimens a control drives, whose fixed boxes hold through every state.
const DRIVEN = ['Heading and state', 'Label that moves', 'Ring moved by a range']
const HELD = '.card-body, .card-body > *, .btn, .progress, svg, input, [role="status"], figcaption'

describe('Progress', () => {
	describe.each(LOOKS)('specimens in the %s pack and %s mode at 390 px', (_pack, mode, packed) => {
		const boxes = new Map<string, Set<string>>()
		const words: string[] = []
		const observers = new Set<MutationObserver>()

		// One mount serves every case of a look: each case drives its own figure and reads its own log.
		beforeAll(async () => {
			await page.viewport(1280, 844)
			await buildShowcase()
			await enterShowcaseRegion('Progress')
			await applyPack(packed)
			await applyTheme(mode)
			await page.viewport(390, 844)
			await waitForPaint()
			for (const title of DRIVEN) {
				const figure = resolveSpecimen(title)
				const line = figure.querySelector('[role="status"]')
				const held = [...figure.querySelectorAll(HELD)]
				const shapes = new Set<string>()
				boxes.set(title, shapes)
				const observer = new MutationObserver((records) => {
					if (innerWidth === 390) shapes.add(readOffsetBoxes(held, figure).join('\n'))
					if (records.some((record) => record.target === line && record.type === 'childList'))
						words.push(line?.textContent ?? '')
				})
				observer.observe(figure, { attributes: true, childList: true, subtree: true })
				observers.add(observer)
				figure.setAttribute('data-observed', '')
			}
			await waitForPaint()
		}, 120_000)

		beforeEach(async () => {
			await page.viewport(390, 844)
			await waitForPaint()
		})

		afterAll(async () => {
			for (const observer of observers) observer.disconnect()
			observers.clear()
			localStorage.removeItem(PACK_STORAGE)
			await resetShowcase(VIEWPORT)
		})

		it.each(SPECIMENS)(
			'keeps the specimen %s inside its frame with a gap between its blocks at 390 px and 1280 px, and its text over 4.5:1',
			async (title) => {
				const root = document.documentElement
				const figure = resolveSpecimen(title)
				const frame = requireValue(figure.firstElementChild)
				for (const width of [390, 1280]) {
					await page.viewport(width, 844)
					await waitForPaint()
					expect(root.scrollWidth).toBe(root.clientWidth)
					const edge = frame.getBoundingClientRect().right
					expect(readLineBoxes(frame).filter((box) => box.right > edge)).toStrictEqual([])
					const blocks = [...frame.children].map((block) => block.getBoundingClientRect())
					expect(blocks.length).toBeGreaterThan(0)
					expect(
						blocks.filter((box, index) => {
							const next = blocks[index + 1]
							return next !== undefined && next.top - box.bottom < 4
						}),
					).toStrictEqual([])
				}
				expect(
					collectTextSubjects(figure)
						.filter((element) => readPaintedContrast(element) < 4.5)
						.map((element) => element.outerHTML),
				).toStrictEqual([])
			},
			60_000,
		)

		it('loads by quarters, says each state as a word and a number, stops at the full bar, and resets, while the focus and every box hold', async () => {
			const figure = resolveSpecimen('Heading and state')
			const track = requireValue(figure.querySelector('.progress'))
			const bar = requireValue(track.querySelector('.progress-bar'))
			const [load, reset] = [...figure.querySelectorAll('button')]
			if (!load || !reset) throw new Error('Missing progress button')
			expect(track.getAttribute('aria-labelledby')).toBe(
				requireValue(figure.querySelector('.card-body > p')).id,
			)
			const readings = []
			for (const name of ['Load', 'Load', 'Reset']) {
				await clickAccessible('button', name)
				expect(document.activeElement).toBe(name === 'Load' ? load : reset)
				await Promise.all(bar.getAnimations().map(({ finished }) => finished))
				readings.push([
					track.getAttribute('aria-valuenow'),
					Math.round(
						(bar.getBoundingClientRect().width / track.getBoundingClientRect().width) * 100,
					),
					load.getAttribute('aria-disabled'),
				])
			}
			expect(readings).toStrictEqual([
				['75', 75, 'false'],
				['100', 100, 'true'],
				['0', 0, 'false'],
			])
			expect([...bar.classList].filter((name) => /^col-\d+$/u.test(name))).toStrictEqual([])
			expect(words.splice(0)).toStrictEqual(['Loading, 75%', 'Loaded, 100%', 'Not started, 0%'])
			expect([...requireValue(boxes.get('Heading and state'))]).toHaveLength(1)
		})

		it('ends the label where the bar ends, keeps it inside the card at the first stop, and names the value in words', async () => {
			const figure = resolveSpecimen('Label that moves')
			const range = requireValue(figure.querySelector('input'))
			const track = requireValue(figure.querySelector('.progress'))
			const bar = requireValue(track.querySelector('.progress-bar'))
			const label = requireValue(figure.querySelector('.badge'))
			range.focus()
			const readings = []
			for (const key of ['{ArrowRight}', '{End}', '{Home}']) {
				await pressKeys(key)
				await Promise.all(bar.getAnimations().map(({ finished }) => finished))
				const [edge, end] = [label, bar].map((part) => part.getBoundingClientRect().right)
				readings.push([
					label.textContent,
					track.getAttribute('aria-valuenow'),
					track.getAttribute('aria-valuetext'),
					range.getAttribute('aria-valuetext'),
					Math.abs(requireValue(edge) - requireValue(end)) < 1,
				])
				expect(document.activeElement).toBe(range)
			}
			expect(readings).toStrictEqual([
				['7 of 12', '7', '7 of 12 stops', '7 of 12 stops', true],
				['12 of 12', '12', '12 of 12 stops', '12 of 12 stops', true],
				// The first share is narrower than its label, so the label starts where the bar starts.
				['1 of 12', '1', '1 of 12 stops', '1 of 12 stops', false],
			])
			expect(label.getBoundingClientRect().left).toBeCloseTo(track.getBoundingClientRect().left, 0)
			// The label box takes the width of the bar, so the boxes of the frame hold and it alone moves.
			expect(requireValue(label.parentElement).getBoundingClientRect().width).toBeCloseTo(
				bar.getBoundingClientRect().width,
				1,
			)
			expect([...bar.classList].filter((name) => /^col-\d+$/u.test(name))).toStrictEqual([])
		})

		it('fills the ring from empty to full as the range moves, and holds its box and the focus', async () => {
			const figure = resolveSpecimen('Ring moved by a range')
			const range = requireValue(figure.querySelector('input'))
			const ring = requireValue(figure.querySelector('[role="progressbar"]'))
			const bar = requireValue(ring.querySelector('.progress-ring-bar'))
			const readings = []
			range.focus()
			for (const key of ['{Home}', '{ArrowRight}', '{End}']) {
				await pressKeys(key)
				readings.push([
					bar.getAttribute('stroke-dasharray'),
					ring.getAttribute('aria-valuenow'),
					ring.getAttribute('aria-valuetext'),
					range.getAttribute('aria-valuetext'),
					ring.textContent.trim(),
				])
				expect(document.activeElement).toBe(range)
			}
			expect(readings).toStrictEqual([
				['0 100', '0', '0 of 24 pallets', '0 of 24 pallets', '0 of 24'],
				[`${100 / 24} 100`, '1', '1 of 24 pallets', '1 of 24 pallets', '1 of 24'],
				['100 100', '24', '24 of 24 pallets', '24 of 24 pallets', '24 of 24'],
			])
			expect([...requireValue(boxes.get('Ring moved by a range'))]).toHaveLength(1)
		})

		it('draws three ring sizes, one ring in each role color, a gauge half as high as it is wide, and a small ring beside each percent, all in agreement with their values', () => {
			const [sizes, colors, gauge, table] = [
				'Rings at three sizes',
				'Ring colors',
				'Half-circle gauge',
				'Rings in a table',
			].map((title) => [...resolveSpecimen(title).querySelectorAll('.card-body svg')])
			if (!sizes || !colors || !gauge || !table) throw new Error('Missing ring')
			const widths = sizes.map((ring) => ring.getBoundingClientRect().width)
			expect(widths.map((width) => width / requireValue(widths[2]))).toStrictEqual([
				expect.closeTo(0.5, 2),
				expect.closeTo(0.75, 2),
				1,
			])
			expect(colors.map((ring) => ring.classList.item(1))).toStrictEqual(
				['primary', 'secondary', 'success', 'info', 'warning', 'danger', 'light', 'dark'].map(
					(role) => `text-${role}`,
				),
			)
			for (const ring of [...sizes, ...colors, ...gauge, ...table]) {
				const bar = requireValue(ring.querySelector('.progress-ring-bar'))
				const box = ring.getBoundingClientRect()
				const host = requireValue(ring.closest('[role="progressbar"]'))
				expect(matchesColor(readStyle(bar, 'stroke'), readStyle(ring, 'color'))).toBe(true)
				expect(box.width / box.height).toBeCloseTo(gauge.includes(ring) ? 2 : 1, 1)
				expect(host.getAttribute('aria-label')).not.toBe('')
				expect(Number.parseFloat(requireValue(bar.getAttribute('stroke-dasharray')))).toBe(
					(Number(host.getAttribute('aria-valuenow')) /
						Number(host.getAttribute('aria-valuemax'))) *
						100,
				)
			}
			for (const ring of table) {
				const host = requireValue(ring.closest('[role="progressbar"]'))
				const text = requireValue(host.nextElementSibling)
				expect(text.textContent).toBe(`${host.getAttribute('aria-valuenow')}%`)
				expect(text.getBoundingClientRect().left).toBeGreaterThan(
					host.getBoundingClientRect().right,
				)
			}
		})

		it('matches each legend mark to its part, fills three of five equal blocks, crosses the bar at the goal, and stands a bar in its line of text', () => {
			const legend = resolveSpecimen('Stack with a legend')
			const parts = [...legend.querySelectorAll('.progress')]
			expect(
				[...legend.querySelectorAll('li')].map((row) => [
					row.children[1]?.textContent,
					row.children[2]?.textContent,
					readStyle(requireValue(row.firstElementChild), 'background-color'),
				]),
			).toStrictEqual(
				parts.map((part) => [
					part.getAttribute('aria-label'),
					part.getAttribute('aria-valuenow'),
					readStyle(requireValue(part.firstElementChild), 'background-color'),
				]),
			)
			const blocks = [...resolveSpecimen('Bar in blocks').querySelectorAll('.progress')]
			expect(
				blocks.map((block) => {
					const fill = block.firstElementChild?.getBoundingClientRect().width ?? 0
					return fill / block.getBoundingClientRect().width
				}),
			).toStrictEqual([1, 1, 1, 0, 0])
			expect(
				new Set(blocks.map((block) => block.getBoundingClientRect().width.toFixed(1))).size,
			).toBe(1)
			const goal = resolveSpecimen('Goal mark')
			const [track, rule, text] = ['.progress', '.vr', '#progress-goal-text'].map((selector) =>
				requireValue(goal.querySelector(selector)).getBoundingClientRect(),
			)
			if (!track || !rule || !text) throw new Error('Missing goal part')
			expect(Math.abs(rule.right - track.left - track.width * 0.75)).toBeLessThan(1)
			expect(Math.abs(text.right - rule.right)).toBeLessThan(1)
			expect(rule.top).toBeLessThan(track.top)
			expect(rule.bottom).toBeGreaterThan(track.bottom)
			const sentence = requireValue(
				resolveSpecimen('Bar in a sentence').querySelector('.card-body p'),
			)
			const bar = requireValue(sentence.querySelector('.progress'))
			const box = bar.getBoundingClientRect()
			const lines = readLineBoxes(sentence)
			expect(lines.some((line) => line.top <= box.top && line.bottom >= box.bottom)).toBe(true)
			expect(box.height).toBeGreaterThan(0)
		})

		it('bounds the reading box by svh-25 at 390 px and 1200 px and grows its reading line from empty at start to full at end', async () => {
			const figure = resolveSpecimen('Reading line')
			const box = requireValue(figure.querySelector<HTMLElement>('[role="region"]'))
			const line = requireValue(box.querySelector('.progress.progress-scroll.sticky-below'))
			const bar = requireValue(line.querySelector('.progress-bar'))
			expect(box.tabIndex).toBe(0)
			expect(box.classList.contains('svh-25')).toBe(true)
			expect(box.getAttribute('aria-labelledby')).not.toBeNull()
			expect(line.getAttribute('aria-hidden')).toBe('true')
			expect(figure.querySelectorAll('[style]')).toHaveLength(0)
			for (const width of [390, 1200]) {
				await page.viewport(width, 844)
				await waitForPaint()
				expect(box.getBoundingClientRect().height).toBeCloseTo(844 * 0.25, 0)
				expect(box.scrollHeight).toBeGreaterThan(box.clientHeight)
				expect(readToken(requireValue(line.parentElement), '--vn-sticky-size')).toBe('0px')
				expect(readStyle(line, 'top')).toBe('0px')
				box.scrollTop = 0
				await waitForFrame()
				await waitForFrame()
				expect(
					(bar.getBoundingClientRect().width / line.getBoundingClientRect().width) * 100,
				).toBeLessThanOrEqual(1)
				box.scrollTop = box.scrollHeight - box.clientHeight
				await waitForFrame()
				await waitForFrame()
				expect(
					Math.abs(
						(bar.getBoundingClientRect().width / line.getBoundingClientRect().width) * 100 - 100,
					),
				).toBeLessThanOrEqual(1)
				box.scrollTop = 0
			}
		}, 60_000)
	})

	it('carries no style attribute and only registry classes in the section', () => {
		const host = document.createElement('div')
		host.innerHTML = markup
		const registry = new Set<string>(collectNames(CLASS_NAMES))
		expect(host.querySelectorAll('.progress-ring')).toHaveLength(16)
		expect(host.querySelectorAll('[style]')).toHaveLength(0)
		expect([...readClasses(host)].filter((name) => !registry.has(name))).toStrictEqual([])
	})

	it('starts nothing until a press or a move and answers no control after destroy', () => {
		const fixture = render(markup)
		const host = requireValue(fixture.querySelector<HTMLElement>('[data-progress]'))
		const before = host.innerHTML
		const progress = new Progress(host)
		try {
			expect(progress.element).toBe(host)
			expect(host.innerHTML).toBe(before)
			requireValue(host.querySelector<HTMLElement>('[data-progress-add]')).click()
			expect(host.querySelector('[role="status"]')?.textContent).toBe('Loading, 75%')
			expect(progress.destroyed).toBe(false)
			progress.destroy()
			progress.destroy()
			expect(progress.destroyed).toBe(true)
			const after = host.innerHTML
			for (const button of host.querySelectorAll('button')) button.click()
			for (const range of host.querySelectorAll('input')) {
				range.value = '2'
				range.dispatchEvent(new Event('input', { bubbles: true }))
			}
			expect(host.innerHTML).toBe(after)
		} finally {
			progress.destroy()
			fixture.remove()
		}
	})
})

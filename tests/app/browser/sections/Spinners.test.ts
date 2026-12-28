import { requireValue, waitForCondition, waitForDelay } from '@orkestrel/test'
import {
	clickAccessible,
	readClasses,
	readStyle,
	releaseMedia,
	render,
	stageMedia,
} from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { Spinners, collectNames } from '@app/browser'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { PACK_STORAGE } from '../../../../app/browser/constants.js'
import markup from '../../../../app/browser/sections/spinners.html?raw'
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
// Names the elements whose boxes hold through every state of the work.
const HELD =
	'.card, .card-body, .card-footer, .level, button, input[type="checkbox"], li, time, [data-vn-tone]:not(.badge), [role="status"], figcaption'

describe('Spinners', () => {
	describe('working line at 390 px', () => {
		const boxes = new Set<string>()
		const words: string[] = []
		const observers = new Set<MutationObserver>()

		// Records every held box of the figure and every sentence its live line speaks, at rest and at
		// each change of the figure, so a case reads the phases that pass between its own steps.
		beforeEach(async () => {
			await page.viewport(1280, 844)
			await buildShowcase()
			await enterShowcaseRegion('Spinners')
			await applyPack(false)
			await applyTheme('light')
			await page.viewport(390, 844)
			await waitForPaint()
			boxes.clear()
			words.length = 0
			const figure = resolveSpecimen('Working line')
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

		it('speaks one word for each phase and one sentence for each ending, and moves nothing through a done, a stopped, and a failed check', async () => {
			const figure = resolveSpecimen('Working line')
			const run = requireValue(figure.querySelector<HTMLElement>('[data-spinners-run]'))
			const badges = [...figure.querySelectorAll<HTMLElement>('[data-spinners-phase] .badge')]
			const count = requireValue(figure.querySelector('[data-spinners-count]'))
			const time = requireValue(figure.querySelector('time'))
			expect(count.closest('[role="status"]')).toBeNull()
			expect(time.closest('[role="status"]')).toBeNull()

			await clickAccessible('button', 'Run')
			expect(run.innerText).toBe('Stop')
			expect(figure.querySelectorAll('.spinner-border-sm')).toHaveLength(1)
			expect(badges.map((badge) => badge.textContent)).toStrictEqual([
				'Working',
				'Waiting',
				'Waiting',
				'Waiting',
			])
			await waitForCondition('the check ends', () => run.innerText === 'Run', {
				budget: 5000,
			})
			expect(words.splice(0)).toStrictEqual([
				'Reading',
				'Matching',
				'Comparing',
				'Totaling',
				'Done. 12 checks passed.',
			])
			expect(count.textContent).toBe('12 of 12')
			expect(time.textContent).toBe('0:02')
			expect(badges.map((badge) => badge.textContent)).toStrictEqual([
				'Done',
				'Done',
				'Done',
				'Done',
			])
			expect(figure.querySelectorAll('.spinner-border')).toHaveLength(0)
			expect(figure.querySelectorAll('.status-dot-success')).toHaveLength(4)
			expect(
				figure.querySelector('[data-vn-tone="success"]:not(.badge) .status-dot'),
			).not.toBeNull()
			expect(document.activeElement).toBe(run)

			await clickAccessible('button', 'Run')
			await waitForCondition(
				'the second step starts',
				() => words.at(-1) === 'Matching',
				COMPONENT_WAIT,
			)
			await clickAccessible('button', 'Stop')
			expect(words.splice(0)).toStrictEqual([
				'Reading',
				'Matching',
				expect.stringMatching(/^Stopped\. [7-9] checks not run\.$/u),
			])
			expect(badges.map((badge) => badge.textContent)).toStrictEqual([
				'Done',
				'Stopped',
				'Skipped',
				'Skipped',
			])

			await clickAccessible('switch', 'Include an invoice with no rate')
			await clickAccessible('button', 'Run')
			await waitForCondition('the check fails', () => run.innerText === 'Run', {
				budget: 5000,
			})
			expect(words.splice(0)).toStrictEqual([
				'Reading',
				'Matching',
				'Comparing',
				'Failed. INV-3084 has no rate.',
			])
			expect(badges.map((badge) => badge.textContent)).toStrictEqual([
				'Done',
				'Done',
				'Failed',
				'Skipped',
			])
			await waitForPaint()
			for (const badge of badges) expect(readPaintedContrast(badge)).toBeGreaterThan(4.5)
			expect([...boxes]).toHaveLength(1)
		})
	})

	describe.each([
		['default', 'light', false],
		['default', 'dark', false],
		['One Half', 'light', true],
		['One Half', 'dark', true],
	] as const)(
		'page loader over a frame of its own in the %s pack and %s mode at 390 px',
		(_pack, mode, packed) => {
			beforeAll(async () => {
				await page.viewport(1280, 844)
				await buildShowcase()
				await enterShowcaseRegion('Spinners')
				await applyPack(packed)
				await applyTheme(mode)
				await page.viewport(390, 844)
				await waitForPaint()
			}, 120_000)

			afterEach(() => releaseMedia())

			afterAll(async () => {
				localStorage.removeItem(PACK_STORAGE)
				await resetShowcase(VIEWPORT)
			})

			it.each([
				['with its fade', true, 1],
				['without motion under reduced motion', false, 0],
			] as const)(
				'covers its own frame and nothing else, bars the page under it, says both states, and leaves %s',
				async (_ending, motion, fades) => {
					await stageMedia({ motion })
					const figure = resolveSpecimen('Page loader')
					const frame = requireValue(figure.querySelector<HTMLElement>('[data-spinners-page]'))
					const [content, layer] = [...frame.children]
					if (!(content instanceof HTMLElement) || !(layer instanceof HTMLElement))
						throw new Error('Missing page part')
					const reload = requireValue(figure.querySelector<HTMLElement>('[data-spinners-reload]'))
					const line = requireValue(figure.querySelector('[role="status"]'))
					const check = requireValue(content.querySelector('input'))
					const held = [frame, content, ...figure.querySelectorAll('.card, .card-footer, .btn, li')]
					const rest = readOffsetBoxes(held, figure)
					expect(readStyle(layer, 'display')).toBe('none')
					expect([frame.getAttribute('aria-busy'), content.inert]).toStrictEqual(['false', false])

					await clickAccessible('button', 'Reload')
					await waitForPaint()
					expect(line.textContent).toBe('Loading')
					expect([frame.getAttribute('aria-busy'), content.inert]).toStrictEqual(['true', true])
					expect(reload.getAttribute('aria-disabled')).toBe('true')
					expect(document.activeElement).toBe(reload)
					expect(readOffsetBoxes([layer], frame)).toStrictEqual(readOffsetBoxes([frame], frame))
					expect(layer.innerText.trim()).toBe('Loading')
					expect(readPaintedContrast(requireValue(layer.lastElementChild))).toBeGreaterThan(4.5)
					// The layer paints over the page, so the point of its first check box reads the layer.
					const box = check.getBoundingClientRect()
					const covered = document.elementsFromPoint(
						box.left + box.width / 2,
						box.top + box.height / 2,
					)
					expect(covered.includes(layer)).toBe(true)
					expect(readStyle(layer, 'opacity')).toBe('1')
					expect(readStyle(layer, 'position')).toBe('absolute')
					// A second press while the page loads starts no second load.
					reload.click()

					const leaving = new Set<Animation>()
					const observer = new MutationObserver(() => {
						if (layer.classList.contains('show')) return
						for (const animation of layer.getAnimations()) leaving.add(animation)
					})
					observer.observe(layer, { attributes: true })
					await waitForCondition(
						'the page returns',
						() => readStyle(layer, 'display') === 'none',
						COMPONENT_WAIT,
					)
					observer.disconnect()
					expect(leaving.size).toBe(fades)
					expect(line.textContent).toBe('Loaded')
					expect([frame.getAttribute('aria-busy'), content.inert]).toStrictEqual(['false', false])
					expect(reload.getAttribute('aria-disabled')).toBe('false')
					expect(document.activeElement).toBe(reload)
					expect(readOffsetBoxes(held, figure)).toStrictEqual(rest)
				},
				60_000,
			)

			it('keeps the page loader inside its frame at 390 px and 1280 px and its text over 4.5:1', async () => {
				const root = document.documentElement
				const figure = resolveSpecimen('Page loader')
				const frame = requireValue(figure.firstElementChild)
				for (const width of [1280, 390]) {
					await page.viewport(width, 844)
					await waitForPaint()
					expect(root.scrollWidth).toBe(root.clientWidth)
					const edge = frame.getBoundingClientRect().right
					expect(readLineBoxes(frame).filter((box) => box.right > edge)).toStrictEqual([])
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
		expect(host.querySelectorAll('[data-spinners-page]')).toHaveLength(1)
		expect(host.querySelectorAll('[style]')).toHaveLength(0)
		expect([...readClasses(host)].filter((name) => !registry.has(name))).toStrictEqual([])
	})

	it('drops the page load in progress on destroy and answers no press after it', async () => {
		const fixture = render(markup)
		const host = requireValue(fixture.querySelector<HTMLElement>('[data-spinners]'))
		const spinners = new Spinners(host)
		try {
			const reload = requireValue(host.querySelector<HTMLElement>('[data-spinners-reload]'))
			reload.click()
			expect(host.querySelector('[data-spinners-page]')?.getAttribute('aria-busy')).toBe('true')
			spinners.destroy()
			const held = host.innerHTML
			reload.click()
			// The answer is due 600 ms after the press, so its absence reads past that time.
			await waitForDelay(700)
			expect(host.innerHTML).toBe(held)
		} finally {
			spinners.destroy()
			fixture.remove()
		}
	})

	it('starts nothing until a press and stops the work in progress on destroy', async () => {
		const host = document.createElement('div')
		host.innerHTML = markup
		document.body.append(host)
		const before = host.innerHTML
		const spinners = new Spinners(host)
		try {
			expect(spinners.element).toBe(host)
			expect(host.innerHTML).toBe(before)
			const run = requireValue(host.querySelector<HTMLElement>('[data-spinners-run]'))
			const count = requireValue(host.querySelector<HTMLElement>('[data-spinners-count]'))
			run.click()
			await waitForCondition('the check counts', () => count.dataset.spinnersCount === '1')
			spinners.destroy()
			spinners.destroy()
			expect(spinners.destroyed).toBe(true)
			const held = count.dataset.spinnersCount
			run.click()
			await waitForPaint()
			expect(count.dataset.spinnersCount).toBe(held)
		} finally {
			spinners.destroy()
			host.remove()
		}
	})
})

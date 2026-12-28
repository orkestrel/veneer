import { requireValue, waitForCondition } from '@orkestrel/test'
import {
	parseCSSColor,
	matchesColor,
	pressKeys,
	readClasses,
	readRing,
	readStyle,
	readToken,
	render,
} from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { Alerts, collectNames } from '@app/browser'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { PACK_STORAGE } from '../../../../app/browser/constants.js'
import markup from '../../../../app/browser/sections/alerts.html?raw'
import {
	COMPONENT_WAIT,
	applyPack,
	applyTheme,
	buildShowcase,
	enterShowcaseRegion,
	readPaintedContrast,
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
	'Alert with actions',
	'Setup checklist',
	'Alert with folding detail',
	'Callouts',
	'Callout colors',
	'Callout card',
	'Banners at a page edge',
] as const
// Names the elements whose boxes hold while a specimen changes: every part but the folding detail
// and the text of a page that a closed banner leaves.
const HELD =
	'.card, .card-header, .alert:not(:has(.collapse), [data-alerts-banner]), .callout:not(:has(.collapse)), .btn:not([data-alerts-banner] *), input, .progress, [data-alerts-count], [data-alerts-page], [role="status"]'

describe('Alerts', () => {
	describe.each(LOOKS)('specimens in the %s pack and %s mode at 390 px', (_pack, mode, packed) => {
		const boxes = new Map<string, Set<string>>()
		const words = new Map<string, string[]>()
		const observers = new Set<MutationObserver>()

		// One mount serves every case of a look: each case drives its own figure and reads its own log.
		beforeAll(async () => {
			await page.viewport(1280, 844)
			await buildShowcase()
			await enterShowcaseRegion('Alerts')
			await applyPack(packed)
			await applyTheme(mode)
			await page.viewport(390, 844)
			await waitForPaint()
			for (const title of ['Alert with actions', 'Setup checklist', 'Banners at a page edge']) {
				const figure = resolveSpecimen(title)
				const held = [...figure.querySelectorAll(HELD)]
				const line = figure.querySelector('[role="status"]')
				const shapes = new Set<string>()
				const spoken: string[] = []
				boxes.set(title, shapes)
				words.set(title, spoken)
				const observer = new MutationObserver((records) => {
					const origin = figure.getBoundingClientRect()
					if (innerWidth === 390)
						shapes.add(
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
			await resetShowcase(VIEWPORT)
		})

		it.each(SPECIMENS)(
			'keeps the %s specimen inside its frame with a gap between its blocks at 390 px and 1280 px, one primary action at most, and its text over 4.5:1',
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
					// Blocks of one row stand side by side, so the gap between them runs along the row.
					const blocks = [...figure.querySelectorAll('.card-body')].flatMap((body) =>
						[...body.children]
							.filter((block) => block.checkVisibility())
							.map((block) => (block.matches('.col') ? block.firstElementChild : block))
							.map((block) => requireValue(block).getBoundingClientRect())
							.map((box, index, all) => {
								const next = all[index + 1]
								return next ? Math.max(next.top - box.bottom, next.left - box.right) : Infinity
							}),
					)
					expect(blocks.length).toBeGreaterThan(0)
					expect(blocks.filter((space) => space < 4)).toStrictEqual([])
				}
				expect(figure.querySelectorAll('.btn-primary').length).toBeLessThan(2)
				// The shared text sweep leaves the body of a specimen card out, so the case reads every
				// painted element that holds a text of its own.
				const texts = [...figure.querySelectorAll('*')].filter(
					(element) =>
						element.checkVisibility() &&
						element.closest('.visually-hidden') === null &&
						[...element.childNodes].some((node) => node instanceof Text && node.data.trim() !== ''),
				)
				expect(texts.some((element) => element.closest('.card-body') !== null)).toBe(true)
				expect(
					texts
						.filter((element) => readPaintedContrast(element) < 4.5)
						.map((element) => element.outerHTML),
				).toStrictEqual([])
			},
			60_000,
		)

		it('books or postpones from the buttons of an alert, says each answer one time, and holds every box and the focus', async () => {
			const figure = resolveSpecimen('Alert with actions')
			const [book, later] = [...figure.querySelectorAll('button')]
			if (!book || !later) throw new Error('Missing alert button')
			expect([book, later].map((button) => button.className)).toStrictEqual([
				'btn btn-primary',
				'btn btn-body',
			])
			for (const button of [book, later]) {
				button.focus()
				await pressKeys('{Enter}{Enter}')
				await waitForPaint()
				expect(document.activeElement).toBe(button)
				expect(readRing(button)).toBeDefined()
			}
			expect(words.get('Alert with actions')).toStrictEqual([
				'Pickup booked for 15:00.',
				'The alert returns at 14:00.',
			])
			expect([...requireValue(boxes.get('Alert with actions'))]).toHaveLength(1)
		}, 60_000)

		it('moves the bar and the count of the checklist with each checked step, says what is left, and ends at the last step', async () => {
			const figure = resolveSpecimen('Setup checklist')
			const inputs = [...figure.querySelectorAll('input')]
			const bar = requireValue(figure.querySelector('[role="progressbar"]'))
			const fill = requireValue(bar.firstElementChild)
			const count = requireValue(figure.querySelector<HTMLElement>('[data-alerts-count]'))
			expect(inputs.map((input) => input.checked)).toStrictEqual([true, false, false, false])
			expect(fill.getAttribute('data-vn-share')).toBe('25')
			// Each row toggles one step and names how many steps are done after it.
			for (const [index, done] of [
				[0, 0],
				[0, 1],
				[1, 2],
				[2, 3],
				[3, 4],
				[0, 3],
			] as const) {
				const input = requireValue(inputs[index])
				input.focus()
				await pressKeys('{ }')
				expect(document.activeElement).toBe(input)
				await waitForCondition(
					`the bar fills ${done} quarters`,
					() =>
						Math.abs(
							fill.getBoundingClientRect().width / bar.getBoundingClientRect().width - done / 4,
						) < 0.01,
					COMPONENT_WAIT,
				)
				expect([
					count.innerText,
					bar.getAttribute('aria-valuenow'),
					bar.getAttribute('aria-valuetext'),
					fill.getAttribute('data-vn-share'),
				]).toStrictEqual([
					`${done} of 4`,
					String(done),
					`${done} of 4 steps done`,
					String(done * 25),
				])
			}
			expect(words.get('Setup checklist')).toStrictEqual([
				'Add a carrier: open. 4 steps left.',
				'Add a carrier: done. 3 steps left.',
				'Price a lane: done. 2 steps left.',
				'Invite a driver: done. 1 step left.',
				'The account is ready.',
				'Add a carrier: open. 1 step left.',
			])
			expect([...requireValue(boxes.get('Setup checklist'))]).toHaveLength(1)
		}, 60_000)

		it.each(['Alert with folding detail', 'Callouts', 'Callout card'])(
			'opens and closes the detail of %s under its button, which holds its place and the focus',
			async (title) => {
				const figure = resolveSpecimen(title)
				const button = requireValue(
					figure.querySelector<HTMLElement>('[data-bs-toggle="collapse"]'),
				)
				const panel = requireValue(
					document.getElementById(requireValue(button.getAttribute('aria-controls'))),
				)
				const surface = requireValue(button.closest('.alert, .callout, .card'))
				const rest = [surface, button].map((element) => {
					const box = element.getBoundingClientRect()
					return [box.top - figure.getBoundingClientRect().top, box.left, box.width]
				})
				const height = surface.getBoundingClientRect().height
				expect([button.getAttribute('aria-expanded'), panel.checkVisibility()]).toStrictEqual([
					'false',
					false,
				])
				button.focus()
				for (const open of [true, false]) {
					await pressKeys('{Enter}')
					await waitForCondition(
						`the detail is ${open ? 'open' : 'closed'}`,
						() =>
							!panel.classList.contains('collapsing') && panel.classList.contains('show') === open,
						COMPONENT_WAIT,
					)
					await waitForPaint()
					expect(button.getAttribute('aria-expanded')).toBe(String(open))
					expect(panel.checkVisibility()).toBe(open)
					expect(document.activeElement).toBe(button)
					expect(readRing(button)).toBeDefined()
					expect(
						[surface, button].map((element) => {
							const box = element.getBoundingClientRect()
							return [box.top - figure.getBoundingClientRect().top, box.left, box.width]
						}),
					).toStrictEqual(rest)
					// A closed panel has no box, so only an open one stands under the button and shows text.
					expect(panel.getBoundingClientRect().top >= button.getBoundingClientRect().bottom).toBe(
						open,
					)
					expect(
						[...panel.querySelectorAll('*')].filter(
							(element) => readPaintedContrast(element) < 4.5,
						),
					).toStrictEqual([])
					expect(document.documentElement.scrollWidth).toBe(document.documentElement.clientWidth)
				}
				expect(surface.getBoundingClientRect().height).toBe(height)
			},
			60_000,
		)

		it('marks a note, a tip, and a warning with a glyph and a word beside an edge in the color of the role, and draws the eight roles', () => {
			const callouts = [...resolveSpecimen('Callouts').querySelectorAll<HTMLElement>('.callout')]
			expect(
				callouts.map((callout) => [
					callout.getAttribute('role'),
					document.getElementById(callout.getAttribute('aria-labelledby') ?? '')?.innerText.trim(),
					[...callout.querySelectorAll('.bi, .status-dot')].map((glyph) => glyph.classList[1]),
				]),
			).toStrictEqual([
				['note', 'Note', ['status-dot-info']],
				['note', 'Tip', ['bi-lightbulb']],
				['note', 'Warning', ['status-dot-warning']],
			])
			const colors = [
				...resolveSpecimen('Callout colors').querySelectorAll<HTMLElement>('.callout'),
			]
			const { base, ...roles } = CLASS_NAMES.veneer.components.callout
			expect(colors.map((callout) => callout.className)).toStrictEqual(
				Object.values(roles).map((name) => `${base} ${name} h-100`),
			)
			for (const callout of [...callouts, ...colors]) {
				const role = requireValue(
					[...callout.classList].find((name) => name.startsWith('callout-')),
				).replace('callout-', '')
				const neutral = role === 'light' || role === 'dark'
				expect(readStyle(callout, 'border-left-width')).toBe('4px')
				expect(
					matchesColor(
						requireValue(parseCSSColor(readStyle(callout, 'border-left-color'))),
						readToken(callout, `--bs-${role}${neutral ? '-text-emphasis' : ''}`),
					),
				).toBe(true)
			}
		})

		it('closes each banner inside its page frame, hands the focus to that page, says each answer, and returns every banner on Reset', async () => {
			const figure = resolveSpecimen('Banners at a page edge')
			const frames = [...figure.querySelectorAll<HTMLElement>('[data-alerts-page]')]
			const reset = requireValue(figure.querySelector<HTMLElement>('[data-alerts-reset]'))
			expect(frames).toHaveLength(3)
			// A key press puts the page in keyboard modality, so each later focus shows its ring.
			reset.focus()
			await pressKeys('{Tab}')
			for (const [index, frame] of frames.entries()) {
				const banner = requireValue(frame.querySelector('[data-alerts-banner]'))
				const text = requireValue(frame.querySelector(':scope > :not([data-alerts-banner])'))
				// Each banner stays in its frame, so nothing of a specimen stands on the showcase screen.
				expect(readStyle(banner, 'position')).not.toBe('fixed')
				const [box, edge] = [banner, frame].map((element) => element.getBoundingClientRect())
				if (!box || !edge) throw new Error('Missing banner box')
				// The announcement and the maintenance banner stand at the head of the page, the cookie notice at its foot.
				expect(Math.abs(index < 2 ? box.top - edge.top : box.bottom - edge.bottom)).toBeLessThan(2)
				const top = text.getBoundingClientRect().top - edge.top
				const button = requireValue(frame.querySelector<HTMLElement>('[data-alerts-close]'))
				button.focus()
				await waitForPaint()
				expect(readRing(button)).toBeDefined()
				await pressKeys('{Enter}')
				await waitForPaint()
				expect(document.activeElement).toBe(frame)
				expect(banner.checkVisibility({ visibilityProperty: true })).toBe(false)
				// The page text moves up into the place of a head banner and holds over a foot one.
				const rise = top - (text.getBoundingClientRect().top - frame.getBoundingClientRect().top)
				expect(rise > 1).toBe(index < 2)
			}
			reset.focus()
			await pressKeys('{Enter}')
			await waitForPaint()
			expect(document.activeElement).toBe(reset)
			expect(
				[...figure.querySelectorAll('[data-alerts-banner]')].map((banner) =>
					banner.checkVisibility({ visibilityProperty: true }),
				),
			).toStrictEqual([true, true, true])
			const decline = requireValue(
				figure.querySelector<HTMLElement>('[data-alerts-close="Cookies declined."]'),
			)
			decline.focus()
			await pressKeys('{Enter}')
			await waitForPaint()
			expect(words.get('Banners at a page edge')).toStrictEqual([
				'Announcement closed.',
				'Maintenance notice closed.',
				'Cookies accepted.',
				'The banners are back.',
				'Cookies declined.',
			])
			expect([...requireValue(boxes.get('Banners at a page edge'))]).toHaveLength(1)
		}, 60_000)
	})

	it('carries no style attribute and only registry and glyph classes in every added specimen', () => {
		const host = document.createElement('div')
		host.innerHTML = markup
		const figures = [...host.querySelectorAll('figure')].filter((figure) =>
			SPECIMENS.some(
				(title) => title === figure.querySelector('figcaption .fw-semibold')?.textContent.trim(),
			),
		)
		expect(figures).toHaveLength(SPECIMENS.length)
		const registry = new Set<string>(collectNames(CLASS_NAMES))
		for (const figure of figures) {
			expect(figure.querySelectorAll('[style]')).toHaveLength(0)
			// A `bi-NAME` class names a Bootstrap Icons glyph and carries no rule.
			for (const glyph of figure.querySelectorAll('svg.bi'))
				glyph.classList.remove(...[...glyph.classList].filter((name) => name.startsWith('bi-')))
			expect([...readClasses(figure)].filter((name) => !registry.has(name))).toStrictEqual([])
		}
	})

	it('starts nothing until a press and answers no control after destroy', () => {
		const fixture = render(markup)
		const host = requireValue(fixture.querySelector<HTMLElement>('[data-alerts]'))
		const before = host.innerHTML
		const alerts = new Alerts(host)
		try {
			expect(alerts.element).toBe(host)
			expect(host.innerHTML).toBe(before)
			const control = requireValue(host.querySelector<HTMLElement>('[data-alerts-say]'))
			control.click()
			expect(control.closest('figure')?.querySelector('[role="status"]')?.textContent).toBe(
				'Pickup booked for 15:00.',
			)
			alerts.destroy()
			alerts.destroy()
			expect(alerts.destroyed).toBe(true)
			const after = host.innerHTML
			for (const target of host.querySelectorAll<HTMLElement>('button, input')) target.click()
			expect(host.innerHTML).toBe(after)
		} finally {
			alerts.destroy()
			fixture.remove()
		}
	})
})

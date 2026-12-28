import { createRecorder, requireValue } from '@orkestrel/test'
import {
	CANVAS_COLOR,
	measureContrast,
	pressKeys,
	readAccessibilityNode,
	readBackdrop,
	readClasses,
	readRing,
	readStyle,
	parseCSSColor,
	render,
	sendProtocol,
} from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { Print, collectNames } from '@app/browser'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { PACK_STORAGE } from '../../../../app/browser/constants.js'
import markup from '../../../../app/browser/sections/print.html?raw'
import {
	applyPack,
	applyTheme,
	buildShowcase,
	enterShowcaseRegion,
	readPaintedContrast,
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
const SHEETS = ['Run sheet with page breaks', 'Printed form'] as const
const TITLES = [...SHEETS, 'Print classes', 'Page rules'] as const
const HELD = '.card-body, .card-body *, figcaption'

describe('Print specimens', () => {
	// One mount serves every look and the behavior: a look changes the paint alone.
	beforeAll(async () => {
		await page.viewport(1280, 844)
		await buildShowcase()
		await enterShowcaseRegion('Print')
	}, 120_000)

	afterAll(async () => {
		localStorage.removeItem(PACK_STORAGE)
		await resetShowcase(VIEWPORT)
	})

	describe.each(LOOKS)('in the %s pack and %s mode at 390 px', (_pack, mode, packed) => {
		beforeAll(async () => {
			await page.viewport(1280, 844)
			await applyPack(packed)
			await applyTheme(mode)
		}, 60_000)

		beforeEach(async () => {
			await page.viewport(390, 844)
			await waitForPaint()
		})

		it.each(TITLES)(
			'keeps the specimen %s inside its frame with a gap between its blocks at 390 px and 1280 px, and its text over 4.5:1',
			async (title) => {
				const root = document.documentElement
				const figure = resolveSpecimen(title)
				const body = requireValue(figure.querySelector('.card-body'))
				for (const width of [390, 1280]) {
					await page.viewport(width, 844)
					await waitForPaint()
					expect(root.scrollWidth).toBe(root.clientWidth)
					const edge = body.getBoundingClientRect().right
					expect(readLineBoxes(body).filter((box) => box.right > edge)).toStrictEqual([])
					const blocks = [body, ...body.querySelectorAll('.d-flex, [data-print-sheet]')].map(
						(block) =>
							[...block.children]
								.filter((child) => child.checkVisibility() && !child.matches('dl'))
								.map((child) => child.getBoundingClientRect()),
					)
					expect(
						blocks
							.flatMap((boxes) =>
								boxes.slice(1).map((box, index) => {
									const last = requireValue(boxes[index])
									return Math.max(box.top - last.bottom, box.left - last.right)
								}),
							)
							.filter((space) => space < 4),
					).toStrictEqual([])
				}
				const texts = [...figure.querySelectorAll('*')].filter(
					(element) =>
						element.checkVisibility() &&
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

		it('draws the form at the proportions of A4 at 1280 px, grows it with its text at 390 px, and draws each box, blank, and signature line at 3:1 or more', async () => {
			const figure = resolveSpecimen('Printed form')
			const sheet = requireValue(figure.querySelector('[data-print-sheet]'))
			const narrow = sheet.getBoundingClientRect()
			expect(narrow.height / narrow.width).toBeGreaterThanOrEqual(297 / 210 - 0.01)
			await page.viewport(1280, 844)
			await waitForPaint()
			const wide = sheet.getBoundingClientRect()
			expect(wide.height / wide.width).toBeCloseTo(297 / 210, 2)
			const lines = [...sheet.querySelectorAll('hr')]
			expect(lines).toHaveLength(4)
			for (const line of lines) {
				expect([readStyle(line, 'border-top-width'), readStyle(line, 'opacity')]).toStrictEqual([
					'1px',
					'1',
				])
				expect(
					measureContrast(
						requireValue(parseCSSColor(readStyle(line, 'border-top-color'))),
						readBackdrop(line, CANVAS_COLOR),
					),
				).toBeGreaterThanOrEqual(3)
			}
			const marks = [...sheet.querySelectorAll('svg')]
			expect(marks).toHaveLength(5)
			for (const mark of marks) expect(readPaintedContrast(mark)).toBeGreaterThanOrEqual(3)
		})
	})

	describe('behavior', () => {
		beforeAll(async () => {
			await page.viewport(1280, 844)
			await applyPack(false)
			await applyTheme('light')
			await page.viewport(390, 844)
			await waitForPaint()
		}, 60_000)

		it('says of every box whether it is checked, and of every blank that it is one, beside the mark that shows it', () => {
			const sheet = requireValue(
				resolveSpecimen('Printed form').querySelector('[data-print-sheet]'),
			)
			expect(
				Array.from(sheet.querySelectorAll('dd [data-print-mark]'), (mark) => [
					mark.querySelector('use')?.getAttribute('href'),
					mark.textContent.replaceAll(/\s+/gu, ' ').trim(),
				]),
			).toStrictEqual([
				['#print-glyph-check-square', 'Dry van, checked'],
				['#print-glyph-square', 'Refrigerated, not checked'],
				['#print-glyph-check-square', 'Flatbed, checked'],
				['#print-glyph-square', 'Yes, not checked'],
				['#print-glyph-check-square', 'No, checked'],
			])
			expect(
				Array.from(
					sheet.querySelectorAll('dd > hr'),
					(blank) => blank.previousElementSibling?.textContent,
				),
			).toStrictEqual(['Blank', 'Blank'])
		})

		it.each(SHEETS)(
			'prints the sheet of %s alone from its button, by pointer and by key, says each step one time, clears the mark after the print, and holds every box and the focus',
			async (title) => {
				const figure = resolveSpecimen(title)
				const sheet = requireValue(figure.querySelector<HTMLElement>('[data-print-sheet]'))
				const button = requireValue(figure.querySelector<HTMLElement>('[data-print-button]'))
				const line = requireValue(figure.querySelector('[role="status"]'))
				expect(line.textContent).toBe('Ready to print.')
				expect(button.getBoundingClientRect().height).toBeGreaterThanOrEqual(44)
				const node = await readAccessibilityNode(button)
				expect([node.role, node.name]).toStrictEqual(['button', 'Print'])
				const held = [...figure.querySelectorAll(HELD)]
				const rest = readOffsetBoxes(held, figure)
				const spoken: string[] = []
				const observer = new MutationObserver(() => spoken.push(line.textContent))
				observer.observe(line, { childList: true })
				const printed = createRecorder<readonly []>()
				const pages = createRecorder<readonly [readonly unknown[]]>()
				const lifetime = new AbortController()
				const media = matchMedia('print')
				media.addEventListener(
					'change',
					() =>
						pages.handler([
							media.matches,
							sheet.checkVisibility(),
							[...document.body.querySelectorAll('*')].filter(
								(element) =>
									element.checkVisibility() && !element.contains(sheet) && !sheet.contains(element),
							).length,
						]),
					{ signal: lifetime.signal },
				)
				const { print } = window
				// A suite before this one can leave the page on the screen medium, and a print then changes no query.
				await sendProtocol('Emulation.setEmulatedMedia', { media: '' })
				window.print = printed.handler
				try {
					await userEvent.click(button)
					expect(printed.count).toBe(1)
					expect([...document.querySelectorAll('.paper-alone')]).toStrictEqual([sheet])
					expect(document.activeElement).toBe(button)
					expect(readOffsetBoxes(held, figure)).toStrictEqual(rest)
					await sendProtocol('Page.printToPDF')
					expect(document.querySelectorAll('.paper-alone')).toHaveLength(0)
					await pressKeys('{Enter}')
					expect(printed.count).toBe(2)
					expect(readRing(button)).toBeDefined()
					await sendProtocol('Page.printToPDF')
					expect(document.querySelectorAll('.paper-alone')).toHaveLength(0)
					expect(
						pages.calls.map(([reading]) => reading).filter(([on]) => on === true),
					).toStrictEqual([
						[true, true, 0],
						[true, true, 0],
					])
					expect(spoken).toStrictEqual([
						'The sheet is in the print window.',
						'The print window is closed.',
						'The sheet is in the print window.',
						'The print window is closed.',
					])
					expect(document.activeElement).toBe(button)
					expect(readOffsetBoxes(held, figure)).toStrictEqual(rest)
				} finally {
					window.print = print
					lifetime.abort()
					observer.disconnect()
				}
			},
			60_000,
		)
	})
})

describe('Print', () => {
	it('carries no style attribute and only registry classes, and explains each class it adds', () => {
		const host = document.createElement('div')
		host.innerHTML = markup
		const registry = new Set<string>(collectNames(CLASS_NAMES))
		const added = [CLASS_NAMES.veneer.components.paper, CLASS_NAMES.veneer.utilities.break]
		expect(host.querySelectorAll('.paper')).toHaveLength(2)
		expect(host.querySelectorAll('[style]')).toHaveLength(0)
		expect([...readClasses(host)].filter((name) => !registry.has(name))).toStrictEqual([])
		expect(Array.from(host.querySelectorAll('dt'), (term) => term.textContent.trim())).toEqual(
			expect.arrayContaining([...collectNames(added)]),
		)
	})

	it('prints nothing until a press, and clears its mark and answers no press after destroy', async () => {
		const fixture = render(markup)
		const hosts = [...fixture.querySelectorAll<HTMLElement>('[data-print]')]
		const before = hosts.map((host) => host.innerHTML)
		const printed = createRecorder<readonly []>()
		const { print } = window
		window.print = printed.handler
		const sheets = hosts.map((host) => new Print(host))
		try {
			expect(sheets.map(({ element }) => element)).toStrictEqual(hosts)
			expect(hosts.map((host) => host.innerHTML)).toStrictEqual(before)
			expect(printed.count).toBe(0)
			// A page that prints on its own leaves both sheets and both lines as they are.
			await sendProtocol('Page.printToPDF')
			expect(hosts.map((host) => host.innerHTML)).toStrictEqual(before)
			const [button] = fixture.querySelectorAll<HTMLElement>('[data-print-button]')
			requireValue(button).click()
			expect(printed.count).toBe(1)
			expect(fixture.querySelectorAll('.paper-alone')).toHaveLength(1)
			for (const sheet of sheets) {
				sheet.destroy()
				sheet.destroy()
			}
			expect(sheets.map(({ destroyed }) => destroyed)).toStrictEqual([true, true])
			expect(fixture.querySelectorAll('.paper-alone')).toHaveLength(0)
			requireValue(button).click()
			expect(printed.count).toBe(1)
		} finally {
			for (const sheet of sheets) sheet.destroy()
			window.print = print
			fixture.remove()
		}
	})
})

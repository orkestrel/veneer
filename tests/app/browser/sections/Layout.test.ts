import { requireValue, waitForCondition } from '@orkestrel/test'
import {
	matchesColor,
	pressKeys,
	readAccessibilityNode,
	readClasses,
	readRing,
	readStyle,
	readToken,
	render,
} from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { Layout, collectNames } from '@app/browser'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { PACK_STORAGE } from '../../../../app/browser/constants.js'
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
	['Stacks', 'Balanced filter chips'],
	['Vertical rule', 'Rules in the gaps'],
	['Sticky offset', 'Heading raised while stuck'],
	['Position helpers', 'Insets of a phone screen'],
	['Log tail', 'Log that scrolls both ways'],
	['Colored links', 'Underlines and an outside link'],
	['Colored links', 'Opened documents'],
	['Icon link', 'Link that saves a file'],
	['Text truncation', 'Long value with a button'],
	['Containers', 'Columns by pane width'],
] as const
const FRAGMENTS = import.meta.glob<string>(
	'../../../../app/browser/sections/{colored-links,containers,icon-link,log-tail,position-helpers,stacks,sticky-offset,text-truncation,vertical-rule}.html',
	{ query: '?raw', import: 'default', eager: true },
)

describe('Layout', () => {
	describe.each(LOOKS)('specimens in the %s pack and %s mode at 390 px', (_pack, mode, packed) => {
		// One mount serves every case of a look: each case drives its own figure.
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
			'keeps on the page %s the specimen %s inside its frame at 390 px and 1280 px and its text over 4.5:1',
			async (section, title) => {
				await enterShowcaseRegion(section)
				const root = document.documentElement
				const figure = resolveSpecimen(title)
				const frame = requireValue(figure.firstElementChild)
				for (const width of [390, 1280]) {
					await page.viewport(width, 844)
					await waitForPaint()
					expect(root.scrollWidth).toBe(root.clientWidth)
					const edge = frame.getBoundingClientRect().right
					// A region that scrolls sideways holds its own content past the edge.
					const parts = [...frame.children].filter((part) => !part.matches('.overflow-auto'))
					expect(
						parts.flatMap(readLineBoxes).filter((box) => box.right > edge + 0.5),
					).toStrictEqual([])
				}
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

		it('gives the balanced filters the line count of the plain row with no filter alone on the last line, where the plain row ends on one', async () => {
			await enterShowcaseRegion('Stacks')
			const rows = [...resolveSpecimen('Balanced filter chips').querySelectorAll('ul')]
			const [plain, balanced] = rows.map((row) =>
				[...Map.groupBy(row.children, (chip) => chip.getBoundingClientRect().top).values()].map(
					(line) => ({
						count: line.length,
						length: Math.max(...line.map((chip) => chip.getBoundingClientRect().right)),
					}),
				),
			)
			if (!plain || !balanced) throw new Error('Missing row')
			expect(balanced.length).toBe(plain.length)
			expect(plain.at(-1)?.count).toBe(1)
			expect(requireValue(balanced.at(-1)).count).toBeGreaterThan(1)
			const [loose, even] = [plain, balanced].map((lines) => {
				const lengths = lines.map((line) => line.length)
				return Math.max(...lengths) - Math.min(...lengths)
			})
			expect(requireValue(even)).toBeLessThan(requireValue(loose) / 2)
		}, 60_000)

		it('draws the gaps of the row and of the grid in the border color and width of the pack and adds no element, beside the element of a vertical rule', async () => {
			await enterShowcaseRegion('Vertical rule')
			const figure = resolveSpecimen('Rules in the gaps')
			const hosts = [...figure.querySelectorAll('.gap-rule')]
			expect(hosts).toHaveLength(2)
			expect(figure.querySelectorAll('.vr')).toHaveLength(1)
			for (const host of hosts) {
				expect(host.querySelector('.vr, hr')).toBeNull()
				for (const axis of ['column', 'row']) {
					expect(readStyle(host, `${axis}-rule-width`)).toBe(readToken(host, '--bs-border-width'))
					expect(readStyle(host, `${axis}-rule-style`)).toBe('solid')
					expect(
						matchesColor(
							readStyle(host, `${axis}-rule-color`),
							readToken(host, '--bs-border-color'),
						),
					).toBe(true)
				}
			}
		}, 60_000)

		it('raises each of three headings in turn while a reader scrolls the region by keyboard, and holds the focus and every box', async () => {
			await enterShowcaseRegion('Sticky offset')
			const figure = resolveSpecimen('Heading raised while stuck')
			const region = requireValue(figure.querySelector<HTMLElement>('[role="region"]'))
			const headings = [...region.querySelectorAll('h3')]
			expect(headings).toHaveLength(3)
			const heights = headings.map((heading) => heading.getBoundingClientRect().height)
			const box = region.getBoundingClientRect().height
			region.focus()
			for (const [step, heading] of headings.entries()) {
				region.scrollTop =
					requireValue(heading.parentElement).offsetTop -
					requireValue(headings[0]?.parentElement).offsetTop +
					8
				await waitForCondition(
					`heading ${step} is raised`,
					() => readStyle(heading, 'content', '::before') === '""',
					COMPONENT_WAIT,
				)
				expect(
					heading.getBoundingClientRect().top - region.getBoundingClientRect().top,
				).toBeCloseTo(region.clientTop, 0)
				expect(
					matchesColor(
						readStyle(heading, 'background-color', '::before'),
						readToken(region, '--bs-tertiary-bg'),
					),
				).toBe(true)
				expect(readStyle(heading, 'border-bottom-width', '::before')).toBe('1px')
			}
			await pressKeys('{Home}')
			await waitForCondition(
				'the first heading rests',
				() =>
					region.scrollTop === 0 &&
					readStyle(requireValue(headings[0]), 'content', '::before') === 'none',
				COMPONENT_WAIT,
			)
			expect(document.activeElement).toBe(region)
			expect(readRing(region)).toBeDefined()
			expect(headings.map((heading) => heading.getBoundingClientRect().height)).toStrictEqual(
				heights,
			)
			expect(region.getBoundingClientRect().height).toBe(box)
		}, 60_000)

		it('names each part and each property of the phone insets one time in the reference list', async () => {
			await enterShowcaseRegion('Position helpers')
			const names = [...resolveSpecimen('Insets of a phone screen').querySelectorAll('dt')]
			expect(names.map((name) => name.textContent.trim())).toStrictEqual([
				'fixed-top',
				'fixed-bottom',
				'sticky-bottom',
				'offcanvas',
				'toast-container position-fixed',
				'--vn-inset-top',
				'--vn-inset-right',
				'--vn-inset-bottom',
				'--vn-inset-left',
				'--vn-inset-keyboard',
			])
			for (const name of names)
				expect(name.nextElementSibling?.textContent.trim()).toMatch(/^[A-Z][^.]+\./u)
		}, 60_000)

		it('scrolls the gate log both ways from the keyboard inside one frame that keeps its box, a thin scrollbar, and its place', async () => {
			await enterShowcaseRegion('Log tail')
			const figure = resolveSpecimen('Log that scrolls both ways')
			const region = requireValue(figure.querySelector<HTMLElement>('[role="region"]'))
			expect(region.previousElementSibling?.textContent.trim()).toBe('Scroll sideways')
			expect([
				readStyle(region, 'scrollbar-width'),
				readStyle(region, 'scrollbar-gutter'),
			]).toStrictEqual(['thin', 'stable'])
			const box = figure.getBoundingClientRect()
			region.focus()
			await pressKeys('{ArrowDown}{ArrowRight}')
			await waitForCondition(
				'the log moves on both axes',
				() => region.scrollTop > 0 && region.scrollLeft > 0,
				COMPONENT_WAIT,
			)
			expect(document.activeElement).toBe(region)
			expect(readRing(region)).toBeDefined()
			expect([
				figure.getBoundingClientRect().width,
				figure.getBoundingClientRect().height,
			]).toStrictEqual([box.width, box.height])
		}, 60_000)

		it('draws a thick, a dotted, and a warning underline, and names the outside link with the words that it opens a new tab', async () => {
			await enterShowcaseRegion('Colored links')
			const links = [
				...resolveSpecimen('Underlines and an outside link').querySelectorAll('.card-body a'),
			]
			const [thick, dotted, warning, outside] = links
			if (!thick || !dotted || !warning || !outside) throw new Error('Missing link')
			expect(
				[thick, dotted, warning, outside].map((link) => [
					readStyle(link, 'text-decoration-style'),
					readStyle(link, 'text-decoration-thickness'),
				]),
			).toStrictEqual([
				['solid', '3px'],
				['dotted', '2px'],
				['solid', '3px'],
				['solid', 'auto'],
			])
			expect(
				matchesColor(
					readStyle(warning, 'text-decoration-color'),
					`rgb(${readToken(warning, '--bs-warning-rgb')})`,
				),
			).toBe(true)
			expect((await readAccessibilityNode(outside)).name?.replaceAll('\u00a0', ' ')).toBe(
				'Customs portal (opens in a new tab)',
			)
			outside.closest('a')?.focus()
			expect(readRing(outside)).toBeDefined()
		}, 60_000)

		it('opens a document from its link on the same page, keeps the focus near it and every box, and hides from a script which one a person opened', async () => {
			await enterShowcaseRegion('Colored links')
			const figure = resolveSpecimen('Opened documents')
			const list = requireValue(figure.querySelector('.link-visited'))
			const links = [...list.querySelectorAll('a')]
			expect(links).toHaveLength(5)
			const heights = links.map((link) => link.getBoundingClientRect().height)
			const link = requireValue(links[2])
			link.focus()
			await pressKeys('{Enter}')
			await waitForCondition(
				'the address names the document',
				() => location.hash === '#colored-links-invoice',
				COMPONENT_WAIT,
			)
			await waitForPaint()
			expect(link.isConnected && link.checkVisibility()).toBe(true)
			expect(requireValue(link.closest('li')).contains(document.activeElement)).toBe(true)
			expect(links.map((entry) => entry.getBoundingClientRect().height)).toStrictEqual(heights)
			// The browser answers a script with the color of an unopened link for every link.
			expect(new Set(links.map((entry) => readStyle(entry, 'color'))).size).toBe(1)
			expect(link.matches(':visited')).toBe(false)
		}, 60_000)

		it('saves the rows of the table under the name and at the size the link states, one file for each press, and keeps the focus on the link', async () => {
			await enterShowcaseRegion('Icon link')
			const figure = resolveSpecimen('Link that saves a file')
			const link = requireValue(figure.querySelector<HTMLAnchorElement>('[data-layout-save]'))
			const files: string[] = []
			const lifetime = new AbortController()
			// The figure hears the click after the link does, so the address stands by then.
			figure.addEventListener(
				'click',
				(event) => {
					files.push(link.href)
					event.preventDefault()
				},
				{ signal: lifetime.signal },
			)
			link.focus()
			await pressKeys('{Enter}')
			const file = await (await fetch(requireValue(files[0]))).blob()
			expect(file.type).toBe('text/csv')
			expect(await file.text()).toBe(
				'Number,Destination,Pallets\r\nLF-2041,Rotterdam,14\r\nLF-2042,Hamburg,20\r\nLF-2043,Gdańsk,6\r\n',
			)
			expect(link.textContent.trim()).toBe(`${link.download}, ${file.size} bytes`)
			await pressKeys('{Enter}')
			lifetime.abort()
			expect(files).toHaveLength(2)
			expect(files[1]).not.toBe(files[0])
			await expect(fetch(requireValue(files[0]))).rejects.toThrow('Failed to fetch')
			expect(document.activeElement).toBe(link)
			expect(readRing(link)).toBeDefined()
		}, 60_000)

		it('opens and caps the long value from its button, which keeps the focus and stays in view, and shows no button on a value that fits', async () => {
			await enterShowcaseRegion('Text truncation')
			const figure = resolveSpecimen('Long value with a button')
			const [button, spare] = [...figure.querySelectorAll('button')]
			if (!button || !spare) throw new Error('Missing button')
			const text = requireValue(
				document.getElementById(requireValue(button.getAttribute('aria-controls'))),
			)
			await waitForCondition(
				'the cut value shows its button',
				() => button.checkVisibility(),
				COMPONENT_WAIT,
			)
			expect(spare.checkVisibility()).toBe(false)
			const line = Number.parseFloat(readStyle(text, 'line-height'))
			expect(text.getBoundingClientRect().height).toBeCloseTo(3 * line, 0)
			expect((await readAccessibilityNode(button)).name).toBe('More of the instructions')
			const width = button.getBoundingClientRect().width
			button.focus()
			for (const open of [true, false, true, false]) {
				await pressKeys('{Enter}')
				await waitForPaint()
				expect(button.getAttribute('aria-expanded')).toBe(String(open))
				expect(text.scrollHeight <= text.clientHeight + 1).toBe(open)
				expect(button.querySelectorAll(open ? '.bi-chevron-up' : '.bi-chevron-down')).toHaveLength(
					1,
				)
				expect(button.querySelectorAll('svg')).toHaveLength(1)
				const box = button.getBoundingClientRect()
				// The browser scrolls by whole pixels, so an edge of the button can pass the window by less.
				expect(box.top).toBeGreaterThan(-1)
				expect(box.bottom).toBeLessThan(innerHeight + 1)
				expect(box.width).toBe(width)
				expect(document.activeElement).toBe(button)
				expect(readRing(button)).toBeDefined()
			}
			expect(text.getBoundingClientRect().height).toBeCloseTo(3 * line, 0)
		}, 60_000)

		it('counts the columns of the same cards by the width of each pane, one in both at 390 px, and one beside two at 1280 px', async () => {
			await enterShowcaseRegion('Containers')
			const readings = []
			for (const width of [390, 1280]) {
				await page.viewport(width, 844)
				await waitForPaint()
				readings.push(
					[...resolveSpecimen('Columns by pane width').querySelectorAll('.pane > .row')].map(
						(row) => {
							const top = requireValue(row.firstElementChild).getBoundingClientRect().top
							return [...row.children].filter((cell) => cell.getBoundingClientRect().top === top)
								.length
						},
					),
				)
			}
			expect(readings).toStrictEqual([
				[1, 1],
				[1, 2],
			])
		}, 60_000)
	})

	it('hides a button while its text fits, holds it under the focus until the focus leaves, and stops on destroy', async () => {
		const words = 'Two pallets carry medical supplies. '.repeat(20)
		const fixture = render(
			`<div style="inline-size: 300px"><p id="layout-text" class="max-lh-3 overflow-hidden" style="max-block-size: 60px">${words}</p><button class="d-none" aria-expanded="false" aria-controls="layout-text" data-layout-more>More<svg></svg></button><button data-layout-more aria-controls="layout-none">None</button><a data-layout-save href="#kept">Save</a></div>`,
		)
		const sheet = new CSSStyleSheet()
		sheet.replaceSync('.d-none { display: none } .overflow-hidden { overflow: hidden }')
		document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet]
		const host = requireValue(fixture.querySelector<HTMLElement>('div'))
		const text = requireValue(host.querySelector('p'))
		const button = requireValue(host.querySelector('button'))
		const layout = new Layout(host)
		try {
			expect([layout.element, layout.destroyed]).toStrictEqual([host, false])
			await waitForCondition('the button shows', () => button.checkVisibility(), COMPONENT_WAIT)
			button.focus()
			host.style.inlineSize = '9000px'
			await waitForPaint()
			await waitForPaint()
			expect(text.scrollHeight).toBeLessThanOrEqual(text.clientHeight)
			expect(document.activeElement).toBe(button)
			expect(button.checkVisibility()).toBe(true)
			button.blur()
			expect(button.checkVisibility()).toBe(false)
			layout.destroy()
			layout.destroy()
			expect(layout.destroyed).toBe(true)
			host.style.inlineSize = '300px'
			await waitForPaint()
			await waitForPaint()
			button.click()
			expect([button.checkVisibility(), button.getAttribute('aria-expanded')]).toStrictEqual([
				false,
				'false',
			])
		} finally {
			layout.destroy()
			fixture.remove()
			document.adoptedStyleSheets = document.adoptedStyleSheets.filter((entry) => entry !== sheet)
		}
	})

	it('quotes a cell that holds a comma, a quote, or a line break', async () => {
		const fixture = render(
			'<figure><table><tbody><tr><td>Rotterdam, NL</td><td>The "cold" bay</td></tr></tbody></table><a data-layout-save href="#save" download="rows.csv">Save</a></figure>',
		)
		const layout = new Layout(fixture)
		try {
			const link = requireValue(fixture.querySelector('a'))
			fixture.addEventListener('click', (event) => event.preventDefault())
			link.click()
			expect(await (await fetch(link.href)).text()).toBe('"Rotterdam, NL","The ""cold"" bay"\r\n')
			layout.destroy()
			await expect(fetch(link.href)).rejects.toThrow('Failed to fetch')
		} finally {
			layout.destroy()
			fixture.remove()
		}
	})

	it('holds no style attribute and no class outside the registry in the nine sections, beside a planted one of each', () => {
		const names = new Set(collectNames(CLASS_NAMES))
		expect(Object.keys(FRAGMENTS)).toHaveLength(9)
		const readings = [
			...Object.values(FRAGMENTS),
			'<p class="mb-0 layout-planted" style="color: red"></p>',
		].map((markup) => {
			const template = document.createElement('template')
			template.innerHTML = markup
			return {
				styles: template.content.querySelectorAll('[style]').length,
				strays: [...readClasses(template.content)].filter(
					(name) => !names.has(name) && !/^bi(?:-|$)/u.test(name),
				),
			}
		})
		expect(readings.pop()).toStrictEqual({ styles: 1, strays: ['layout-planted'] })
		expect(readings).toStrictEqual(readings.map(() => ({ styles: 0, strays: [] })))
	})
})

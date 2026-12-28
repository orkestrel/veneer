import { requireValue } from '@orkestrel/test'
import {
	parkPointer,
	pressKeys,
	readAccessibilityNode,
	readClasses,
	readRing,
	readStyle,
	render,
} from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { Blocks, collectNames } from '@app/browser'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { PACK_STORAGE } from '../../../../app/browser/constants.js'
import bentoGrid from '../../../../app/browser/sections/bento-grid.html?raw'
import heroes from '../../../../app/browser/sections/heroes.html?raw'
import pageSections from '../../../../app/browser/sections/page-sections.html?raw'
import testimonials from '../../../../app/browser/sections/testimonials.html?raw'
import {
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
	['Heroes', 'Centered hero'],
	['Heroes', 'Hero with sign-up'],
	['Heroes', 'Hero beside a picture'],
	['Heroes', 'Hero beside a phone'],
	['Heroes', 'Hero beside a browser window'],
	['Page sections', 'Picture rows'],
	['Page sections', 'Numbered steps'],
	['Page sections', 'Large figures'],
	['Page sections', 'Figures with glyphs'],
	['Page sections', 'Figures with sources'],
	['Page sections', 'Customer names'],
	['Page sections', 'Linked features'],
	['Page sections', 'Closing call to action'],
	['Bento grid', 'Week in tiles'],
	['Bento grid', 'Tiles beside text'],
	['Testimonials', 'Large quote'],
	['Testimonials', 'Quote cards'],
	['Testimonials', 'Quote wall'],
] as const

describe('Blocks specimens', () => {
	// One mount serves every look and the behavior: a look changes the paint alone, and each case
	// enters its section and drives its own figure.
	beforeAll(async () => {
		await page.viewport(1280, 844)
		await buildShowcase()
	}, 120_000)

	beforeEach(async () => {
		await page.viewport(390, 844)
		await waitForPaint()
	})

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

		it.each(SPECIMENS)(
			'keeps, in the section %s, the specimen %s inside its frame at 390 px and 1280 px, with at most one primary action and its text over 4.5:1',
			async (section, title) => {
				await enterShowcaseRegion(section)
				const root = document.documentElement
				const figure = resolveSpecimen(title)
				const frame = requireValue(figure.querySelector('.card-body > .bg-body.border'))
				for (const width of [390, 1280]) {
					await page.viewport(width, 844)
					await waitForPaint()
					expect(root.scrollWidth).toBe(root.clientWidth)
					const edge = frame.getBoundingClientRect()
					expect(
						readLineBoxes(frame).filter((box) => box.right > edge.right || box.left < edge.left),
					).toStrictEqual([])
					expect(
						[...frame.querySelectorAll('.card, img, input, .btn')]
							.map((part) => part.getBoundingClientRect())
							.filter((box) => box.right > edge.right || box.bottom > edge.bottom),
					).toStrictEqual([])
				}
				expect(figure.querySelectorAll('.btn-primary').length).toBeLessThan(2)
				const texts = [...figure.querySelectorAll('*')].filter(
					(element) =>
						element.checkVisibility() &&
						[...element.childNodes].some((node) => node instanceof Text && node.data.trim() !== ''),
				)
				expect(texts.some((element) => frame.contains(element))).toBe(true)
				expect(
					texts
						.filter((element) => readPaintedContrast(element) < 4.5)
						.map((element) => element.outerHTML),
				).toStrictEqual([])
			},
			60_000,
		)

		it('opens each hero with one display heading and one primary action, and puts its picture or its phone under the words at 390 px and beside them at 1280 px', async () => {
			await enterShowcaseRegion('Heroes')
			const figures = [
				'Centered hero',
				'Hero with sign-up',
				'Hero beside a picture',
				'Hero beside a phone',
			].map((title) => resolveSpecimen(title))
			for (const figure of figures) {
				const headings = [...figure.querySelectorAll('h2')]
				expect(headings).toHaveLength(1)
				const heading = requireValue(headings[0])
				expect(Number.parseFloat(readStyle(heading, 'font-size'))).toBeGreaterThan(24)
				expect(figure.querySelectorAll('.btn-primary')).toHaveLength(1)
				expect(
					[...figure.querySelectorAll(':is(.btn, input):not(figcaption *)')]
						.map((control) => control.getBoundingClientRect().height)
						.filter((height) => height < 44),
				).toStrictEqual([])
			}
			const pairs = figures.slice(2).map((figure) => {
				const words = requireValue(figure.querySelector('h2')?.parentElement)
				return [words, requireValue(words.nextElementSibling)] as const
			})
			for (const [words, media] of pairs)
				expect(
					media.getBoundingClientRect().top - words.getBoundingClientRect().bottom,
				).toBeGreaterThanOrEqual(0)
			await page.viewport(1280, 844)
			await waitForPaint()
			for (const [words, media] of pairs) {
				const [text, side] = [words.getBoundingClientRect(), media.getBoundingClientRect()]
				expect(side.left).toBeGreaterThanOrEqual(text.right)
				expect((side.top + side.bottom) / 2).toBeCloseTo((text.top + text.bottom) / 2, 0)
			}
		})

		it('frames a browser window with an address, two figure cards, and three route bars beside the hero, with no control inside it, at 320 px, 390 px, and 1280 px', async () => {
			await enterShowcaseRegion('Heroes')
			const figure = resolveSpecimen('Hero beside a browser window')
			const words = requireValue(figure.querySelector('h2')?.parentElement)
			const media = requireValue(words.nextElementSibling)
			const windowCard = requireValue(figure.querySelector<HTMLElement>('[data-heroes-window]'))
			const address = requireValue(windowCard.querySelector<HTMLElement>('.text-truncate'))
			expect(windowCard.querySelectorAll('button, a, input, select, textarea')).toHaveLength(0)
			expect(readStyle(windowCard, 'transform')).toBe('none')
			expect(windowCard.querySelectorAll('.card-header svg')).toHaveLength(3)
			expect(address.textContent).toBe('harborline.example/dispatch')
			expect(windowCard.querySelectorAll('.card-body .card')).toHaveLength(2)
			expect(
				[...windowCard.querySelectorAll<HTMLElement>('.chart-bar')].map(
					(bar) => bar.dataset.vnShare,
				),
			).toStrictEqual(['96', '91', '84'])
			for (const width of [320, 390]) {
				await page.viewport(width, 844)
				await waitForPaint()
				expect(document.documentElement.scrollWidth).toBe(document.documentElement.clientWidth)
				expect(
					media.getBoundingClientRect().top - words.getBoundingClientRect().bottom,
				).toBeGreaterThanOrEqual(0)
			}
			await page.viewport(1280, 844)
			await waitForPaint()
			const [text, side] = [words.getBoundingClientRect(), media.getBoundingClientRect()]
			expect(side.left).toBeGreaterThanOrEqual(text.right)
			expect((side.top + side.bottom) / 2).toBeCloseTo((text.top + text.bottom) / 2, 0)
		})

		it('stands each picture over its text at 390 px and swaps the sides of every other row at 1280 px, with the picture first in the markup of both', async () => {
			await enterShowcaseRegion('Page sections')
			const rows = [...resolveSpecimen('Picture rows').querySelectorAll('img')].map((picture) => {
				const media = requireValue(picture.parentElement)
				return [media, requireValue(media.nextElementSibling)] as const
			})
			expect(rows).toHaveLength(2)
			for (const [media, text] of rows)
				expect(text.getBoundingClientRect().top).toBeGreaterThanOrEqual(
					media.getBoundingClientRect().bottom,
				)
			await page.viewport(1280, 844)
			await waitForPaint()
			expect(
				rows.map(
					([media, text]) => media.getBoundingClientRect().left < text.getBoundingClientRect().left,
				),
			).toStrictEqual([true, false])
			for (const [media, text] of rows)
				expect(media.getBoundingClientRect().width).toBeCloseTo(
					text.getBoundingClientRect().width,
					0,
				)
		})

		it('numbers the steps of one ordered list, one under another at 390 px and side by side at 1280 px', async () => {
			await enterShowcaseRegion('Page sections')
			const list = requireValue(resolveSpecimen('Numbered steps').querySelector('ol'))
			const node = await readAccessibilityNode(list)
			expect(node.role).toBe('list')
			const items = [...list.children]
			expect(
				items.map((item) => item.querySelector('[aria-hidden]')?.textContent.trim()),
			).toStrictEqual(['1', '2', '3'])
			for (const [width, columns, rows] of [
				[390, 1, 3],
				[1280, 3, 1],
			] as const) {
				await page.viewport(width, 844)
				await waitForPaint()
				const boxes = items.map((item) => item.getBoundingClientRect())
				expect([
					new Set(boxes.map((box) => Math.round(box.left))).size,
					new Set(boxes.map((box) => Math.round(box.top))).size,
				]).toStrictEqual([columns, rows])
			}
		})

		it.each([
			['Large figures', 4, false, false],
			['Figures with glyphs', 2, true, false],
			['Figures with sources', 2, false, true],
		] as const)(
			'reads the strip %s as four terms with one large figure and its unit each, two in a row at 390 px and %i at 1280 px',
			async (title, columns, glyph, source) => {
				await enterShowcaseRegion('Page sections')
				const list = requireValue(resolveSpecimen(title).querySelector('dl'))
				const groups = [...list.children]
				expect(groups).toHaveLength(4)
				for (const group of groups) {
					expect(group.querySelectorAll('dt')).toHaveLength(1)
					const [value, line] = group.querySelectorAll('dd')
					const figure = requireValue(value?.querySelector('.font-monospace'))
					expect(Number.parseFloat(readStyle(figure, 'font-size'))).toBeGreaterThan(24)
					expect(value?.textContent.trim()).toMatch(/^[\d.,]+\s+\S+/)
					expect(group.querySelector('dt svg[aria-hidden="true"]') !== null).toBe(glyph)
					expect(/^\s*Source:[^\d]+\d{4}-\d{2}-\d{2}\s*$/.test(line?.textContent ?? '')).toBe(
						source,
					)
				}
				for (const [width, count] of [
					[390, 2],
					[1280, columns],
				] as const) {
					await page.viewport(width, 844)
					await waitForPaint()
					expect(
						new Set(groups.map((group) => Math.round(group.getBoundingClientRect().left))).size,
					).toBe(count)
				}
			},
		)

		it.each([
			['Week in tiles', 4],
			['Tiles beside text', 2],
		] as const)(
			'stacks the tiles of the specimen %s in one column at 390 px and spans them over %i columns at 1280 px, in the order of the markup and with no empty cell',
			async (title, columns) => {
				await enterShowcaseRegion('Bento grid')
				const figure = resolveSpecimen(title)
				const grid = requireValue(figure.querySelector('.bento'))
				const tiles = [...grid.children]
				for (const tile of tiles) {
					expect(tile.matches('.card')).toBe(true)
					expect(tile.querySelectorAll('h3, h4')).toHaveLength(1)
				}
				for (const [width, count] of [
					[390, 1],
					[1280, columns],
				] as const) {
					await page.viewport(width, 844)
					await waitForPaint()
					expect(readStyle(grid, 'grid-template-columns').split(' ')).toHaveLength(count)
					const boxes = tiles.map((tile) => tile.getBoundingClientRect())
					expect(
						boxes.slice(1).filter((box, index) => {
							const last = requireValue(boxes[index])
							return box.top < last.bottom && (box.top < last.top || box.left < last.right)
						}),
					).toStrictEqual([])
					const area = grid.getBoundingClientRect()
					const covered = boxes.reduce((sum, box) => sum + (box.width + 16) * (box.height + 16), 0)
					expect(covered / ((area.width + 16) * (area.height + 16))).toBeCloseTo(1, 2)
				}
			},
		)

		it('names each quote by its words, its customer, and its score, in one column at 390 px and in three at 1280 px, with no quote of the wall split', async () => {
			await enterShowcaseRegion('Testimonials')
			const strips = ['Quote cards', 'Quote wall'].map((title) => [
				...resolveSpecimen(title).querySelectorAll('figure'),
			])
			expect(strips.map((quotes) => quotes.length)).toStrictEqual([3, 6])
			const large = [...resolveSpecimen('Large quote').querySelectorAll('figure')]
			expect(large).toHaveLength(1)
			for (const quote of [...strips.flat(), ...large]) {
				expect(quote.querySelectorAll('blockquote > p')).toHaveLength(1)
				const [name, role] = quote.querySelectorAll('figcaption .d-block')
				expect(name?.textContent.trim()).toMatch(/^\S+ \S+$/)
				expect(role?.textContent.trim()).toMatch(/^.+, .+$/)
			}
			for (const quote of requireValue(strips[0])) {
				const score = requireValue(quote.querySelector('meter'))
				const node = await readAccessibilityNode(score)
				expect(node.name).toBe('Score')
				expect(score.getAttribute('aria-valuetext')).toBe(`${score.value} of 5 stars`)
			}
			for (const [width, columns] of [
				[390, 1],
				[1280, 3],
			] as const) {
				await page.viewport(width, 844)
				await waitForPaint()
				expect(
					strips.map(
						(quotes) =>
							new Set(quotes.map((quote) => Math.round(quote.getBoundingClientRect().left))).size,
					),
				).toStrictEqual([columns, columns])
			}
			expect(
				requireValue(strips[1]).filter((quote) => quote.getClientRects().length !== 1),
			).toStrictEqual([])
		})
	})

	// A look changes no box and no answer, so the states of a control run in one look.
	describe('behavior', () => {
		beforeAll(async () => {
			await page.viewport(1280, 844)
			await applyPack(false)
			await applyTheme('light')
		}, 60_000)

		it.each([
			['Heroes', 'Centered hero', 'Book', 'Page: Bookings'],
			['Heroes', 'Hero beside a picture', 'Prices', 'Page: Prices'],
			['Heroes', 'Hero beside a phone', 'Track', 'Page: Tracking'],
			['Heroes', 'Hero beside a browser window', 'Open', 'Page: Dispatch'],
			['Page sections', 'Linked features', 'Tracking', 'Page: Tracking'],
			['Page sections', 'Closing call to action', 'Book', 'Page: Bookings'],
			['Testimonials', 'Large quote', 'Story', 'Page: Quayside Foods'],
		] as const)(
			'says, in the section %s, the page that a link of the specimen %s opens, and keeps the focus, the address, and the height',
			async (section, title, name, words) => {
				await enterShowcaseRegion(section)
				const figure = resolveSpecimen(title)
				const link = requireValue(
					[...figure.querySelectorAll('a')].find(
						(candidate) => candidate.textContent.trim() === name,
					),
				)
				const line = requireValue(figure.querySelector('[role="status"]'))
				const { height } = figure.getBoundingClientRect()
				const address = location.href
				expect(line.textContent.trim()).toBe('Page: Home')
				link.focus()
				await pressKeys('{Enter}')
				expect(line.textContent).toBe(words)
				expect(document.activeElement).toBe(link)
				expect(location.href).toBe(address)
				expect(figure.getBoundingClientRect().height).toBe(height)
			},
		)

		it('takes a press anywhere on a feature through its one link, and rings the link that has the focus', async () => {
			await enterShowcaseRegion('Page sections')
			const figure = resolveSpecimen('Linked features')
			const line = requireValue(figure.querySelector('[role="status"]'))
			const links = [...figure.querySelectorAll<HTMLElement>('.stretched-link')]
			expect(links).toHaveLength(3)
			for (const link of links) {
				const tile = requireValue(link.closest<HTMLElement>('.card'))
				tile.scrollIntoView({ behavior: 'instant', block: 'center' })
				const box = tile.getBoundingClientRect()
				expect(
					[
						[box.left + 3, box.top + 3],
						[box.right - 3, box.bottom - 3],
					].map(([x, y]) => document.elementFromPoint(requireValue(x), requireValue(y))),
				).toStrictEqual([link, link])
				await userEvent.click(tile, { position: { x: box.width - 4, y: box.height - 4 } })
				expect(line.textContent).toBe(`Page: ${link.textContent.trim()}`)
				link.focus()
				await pressKeys('{Shift>}{/Shift}')
				expect(readRing(link)).toBeDefined()
			}
			await parkPointer()
		})

		it('checks the address of the sign-up hero on submit, keeps the focus in the field, and says the answer in one line that holds its height', async () => {
			await enterShowcaseRegion('Heroes')
			const figure = resolveSpecimen('Hero with sign-up')
			const field = requireValue(figure.querySelector('input'))
			const feedback = requireValue(figure.querySelector<HTMLElement>('[data-vn-feedback="email"]'))
			const message = requireValue(feedback.querySelector<HTMLElement>('[data-form-feedback]'))
			const line = requireValue(figure.querySelector('[role="status"]'))
			const surface = requireValue(line.closest<HTMLElement>('[data-vn-tone]'))
			const height = figure.getBoundingClientRect().height
			const node = await readAccessibilityNode(field)
			expect([node.role, node.name]).toStrictEqual(['textbox', 'Work email'])
			expect([line.textContent.trim(), surface.dataset.vnTone]).toStrictEqual([
				'No address sent',
				'secondary',
			])
			field.focus()
			for (const [text, invalid, status, tone] of [
				['', true, 'No address sent', 'secondary'],
				['ines@', true, 'No address sent', 'secondary'],
				['ines@example.com', false, 'Rates go to ines@example.com', 'success'],
			] as const) {
				field.select()
				await pressKeys(`{Backspace}${text}`)
				await pressKeys('{Enter}')
				expect([
					line.textContent,
					surface.dataset.vnTone,
					message.hidden,
					message.textContent,
					field.getAttribute('aria-describedby')?.split(' ').includes(message.id) ?? false,
					field.classList.contains('is-invalid'),
					field.getAttribute('aria-invalid'),
				]).toStrictEqual([
					status,
					tone,
					!invalid,
					invalid ? 'Enter a work email.' : '',
					invalid,
					invalid,
					invalid ? 'true' : null,
				])
				expect(document.activeElement).toBe(field)
				expect(readRing(field)).toBeDefined()
				expect(figure.getBoundingClientRect().height).toBe(height)
			}
			field.setCustomValidity('Refused')
			await pressKeys('{Enter}')
			expect([field.classList.contains('is-invalid'), message.textContent]).toStrictEqual([
				true,
				'Refused',
			])
			field.setCustomValidity('')
			await pressKeys('n')
			expect([
				field.classList.contains('is-invalid'),
				field.hasAttribute('aria-invalid'),
			]).toStrictEqual([false, false])
		})
	})

	describe.each(LOOKS)('states in the %s pack and %s mode', (_pack, mode, packed) => {
		beforeAll(async () => {
			await page.viewport(1280, 844)
			await applyPack(packed)
			await applyTheme(mode)
		}, 60_000)

		it('reads the answer of the sign-up hero over 4.5:1, refused and taken', async () => {
			await enterShowcaseRegion('Heroes')
			const figure = resolveSpecimen('Hero with sign-up')
			const field = requireValue(figure.querySelector('input'))
			const feedback = requireValue(figure.querySelector<HTMLElement>('[data-vn-feedback="email"]'))
			const line = requireValue(figure.querySelector('[role="status"]'))
			const surface = requireValue(line.closest<HTMLElement>('[data-vn-tone]'))
			await userEvent.fill(field, 'ines@')
			await pressKeys('{Enter}')
			await waitForPaint()
			expect(feedback.querySelector<HTMLElement>('[data-form-feedback]')?.hidden).toBe(false)
			expect(readPaintedContrast(feedback)).toBeGreaterThanOrEqual(4.5)
			await userEvent.fill(field, 'ines@example.com')
			await pressKeys('{Enter}')
			await waitForPaint()
			expect(surface.dataset.vnTone).toBe('success')
			expect(readPaintedContrast(line)).toBeGreaterThanOrEqual(4.5)
		})
	})
})

describe('Blocks', () => {
	it.each([
		['heroes', heroes],
		['page-sections', pageSections],
		['bento-grid', bentoGrid],
		['testimonials', testimonials],
	])('carries no style attribute and only registry classes in the section %s', (_id, markup) => {
		const host = render(markup)
		try {
			const names = new Set(collectNames(CLASS_NAMES))
			expect(host.querySelectorAll('figure').length).toBeGreaterThan(0)
			expect(host.querySelectorAll('[style]')).toHaveLength(0)
			expect([...readClasses(host)].filter((name) => !names.has(name))).toStrictEqual([])
		} finally {
			host.remove()
		}
	})

	it('writes nothing on load, and leaves a link to the browser after destroy', () => {
		const host = render(heroes)
		const root = requireValue(host.querySelector<HTMLElement>('[data-blocks]'))
		const rest = [...root.querySelectorAll('[role="status"]')].map((line) => line.textContent)
		const blocks = new Blocks(root)
		try {
			expect([
				blocks.element,
				blocks.destroyed,
				root.querySelectorAll('form[aria-busy="false"]').length,
				[...root.querySelectorAll('[role="status"]')].map((line) => line.textContent),
			]).toStrictEqual([root, false, 1, rest])
			const link = requireValue(root.querySelector<HTMLElement>('[data-blocks-page]'))
			const line = requireValue(link.closest('figure')?.querySelector('[role="status"]'))
			const answered: boolean[] = []
			// The press of a released link opens its address, so the host refuses that after it reads it.
			host.addEventListener('click', (event) => {
				answered.push(event.defaultPrevented)
				event.preventDefault()
			})
			link.click()
			expect(line.textContent).toBe('Page: Bookings')
			line.textContent = 'Page: Home'
			blocks.destroy()
			expect([blocks.destroyed, root.querySelectorAll('form[aria-busy]').length]).toStrictEqual([
				true,
				0,
			])
			link.click()
			expect(line.textContent).toBe('Page: Home')
			expect(answered).toStrictEqual([true, false])
		} finally {
			blocks.destroy()
			host.remove()
		}
	})
})

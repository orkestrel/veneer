import { requireValue, waitForCondition, waitForDelay } from '@orkestrel/test'
import {
	parkPointer,
	pressKeys,
	readClasses,
	readRing,
	readStyle,
	render,
	sendProtocol,
} from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { UNDECLARED_CLASS_NAMES } from '@src/browser'
import { Media, collectNames } from '@app/browser'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { PACK_STORAGE } from '../../../../app/browser/constants.js'
import carousel from '../../../../app/browser/sections/carousel.html?raw'
import images from '../../../../app/browser/sections/images.html?raw'
import ratio from '../../../../app/browser/sections/ratio.html?raw'
import {
	readPaintedContrast,
	COMPONENT_WAIT,
	applyPack,
	applyTheme,
	buildShowcase,
	enterShowcaseRegion,
	readBoxWidth,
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
	['Images', 'Crop points'],
	['Images', 'Sharp enlargement'],
	['Images', 'Picture that follows the screen'],
	['Carousel', 'Slide counter'],
	['Carousel', 'Slides picked by thumbnail'],
	['Carousel', 'Timed segments'],
	['Carousel', 'Row that stops at each card'],
	['Ratio', 'Embedded page'],
	['Ratio', 'Embedded document'],
] as const
// Names the elements whose boxes hold while a specimen changes: every part but the slides, the cards
// of the row, and the fill of a segment.
const HELD = '.btn, .nav-link, .carousel, .progress, [data-media-strip], [role="status"]'

describe('Media', () => {
	describe.each(LOOKS)('specimens in the %s pack and %s mode at 390 px', (_pack, mode, packed) => {
		const boxes = new Map<string, Set<string>>()
		const words = new Map<string, string[]>()
		const observers = new Set<MutationObserver>()

		// One mount serves every case of a look: each case drives its own figure and reads its own log.
		beforeAll(async () => {
			await page.viewport(1280, 844)
			await buildShowcase()
			await enterShowcaseRegion('Carousel')
			await applyPack(packed)
			await applyTheme(mode)
			await page.viewport(390, 844)
			await waitForPaint()
			for (const [, title] of SPECIMENS.filter(([region]) => region === 'Carousel')) {
				const figure = resolveSpecimen(title)
				const held = [...figure.querySelectorAll(HELD)]
				const line = figure.querySelector('[role="status"]')
				const shapes = new Set<string>()
				const spoken: string[] = []
				boxes.set(title, shapes)
				words.set(title, spoken)
				const observer = new MutationObserver((records) => {
					const origin = figure.getBoundingClientRect()
					if (innerWidth === 390 && figure.checkVisibility())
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
			await parkPointer()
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
			'keeps the %s specimen %s inside its frame with a gap between its blocks at 390 px and 1280 px, and its text over 4.5:1',
			async (region, title) => {
				const root = document.documentElement
				await enterShowcaseRegion(region)
				const figure = resolveSpecimen(title)
				const frame = requireValue(figure.firstElementChild)
				for (const width of [390, 1280]) {
					await page.viewport(width, 844)
					await waitForPaint()
					expect(root.scrollWidth).toBe(root.clientWidth)
					const edge = frame.getBoundingClientRect().right
					expect(
						[...frame.querySelectorAll('*')]
							.filter(
								(element) =>
									element.checkVisibility() &&
									element.closest('.carousel-inner, [data-media-strip], .modal') === null,
							)
							.filter((element) => element.getBoundingClientRect().right > edge),
					).toStrictEqual([])
					expect(
						readLineBoxes(requireValue(figure.querySelector('figcaption'))).filter(
							(box) => box.right > edge,
						),
					).toStrictEqual([])
					const blocks = [...frame.children]
						.filter((block) => block.checkVisibility())
						.map((block) => block.getBoundingClientRect())
						.map((box, index, all) => {
							const next = all[index + 1]
							return next ? Math.max(next.top - box.bottom, next.left - box.right) : Infinity
						})
					expect(blocks.filter((space) => space < 4)).toStrictEqual([])
				}
				expect(figure.querySelectorAll('.btn-primary')).toHaveLength(0)
				const texts = [...figure.querySelectorAll('*')].filter(
					(element) =>
						element.checkVisibility() &&
						element.namespaceURI === 'http://www.w3.org/1999/xhtml' &&
						element.closest('object, .visually-hidden') === null &&
						[...element.childNodes].some((node) => node instanceof Text && node.data.trim() !== ''),
				)
				expect(texts.length).toBeGreaterThan(1)
				expect(
					texts
						.filter((element) => readPaintedContrast(element) < 4.5)
						.map((element) => element.outerHTML),
				).toStrictEqual([])
			},
			60_000,
		)

		it('keeps each named edge of one picture in its frame, and shows the whole picture in a dialog that hands the focus back', async () => {
			await enterShowcaseRegion('Images')
			const figure = resolveSpecimen('Crop points')
			const frames = [...figure.querySelectorAll<HTMLElement>('.ratio')]
			const pictures = frames.map((frame) => requireValue(frame.querySelector('img')))
			expect(new Set(pictures.map((picture) => picture.src)).size).toBe(1)
			expect(
				pictures.map((picture) => [
					picture.closest('.col')?.querySelector('p')?.innerText,
					readStyle(picture, 'object-fit'),
					readStyle(picture, 'object-position'),
				]),
			).toStrictEqual([
				['Top', 'cover', '50% 0%'],
				['Center', 'cover', '50% 50%'],
				['Bottom', 'cover', '50% 100%'],
				['Start', 'cover', '0% 50%'],
				['Center', 'cover', '50% 50%'],
				['End', 'cover', '100% 50%'],
			])
			for (const [index, frame] of frames.entries()) {
				const box = frame.getBoundingClientRect()
				expect(box.width / box.height).toBeCloseTo(index < 3 ? 21 / 9 : 1, 1)
				expect(requireValue(pictures[index]).getBoundingClientRect().width).toBeCloseTo(
					box.width,
					0,
				)
			}

			const button = requireValue(figure.querySelector<HTMLElement>('[data-bs-toggle="modal"]'))
			const dialog = requireValue(document.querySelector<HTMLElement>('#images-crop-dialog'))
			expect([button.innerText.trim(), dialog.checkVisibility()]).toStrictEqual(['Enlarge', false])
			button.focus()
			await pressKeys('{Enter}')
			await waitForCondition(
				'the dialog holds the focus',
				() => dialog.classList.contains('show') && dialog.contains(document.activeElement),
				COMPONENT_WAIT,
			)
			await waitForPaint()
			const whole = requireValue(dialog.querySelector('img'))
			const region = requireValue(dialog.querySelector<HTMLElement>('[role="region"]'))
			const box = whole.getBoundingClientRect()
			expect([box.width, box.height]).toStrictEqual([whole.naturalWidth, whole.naturalHeight])
			expect([box.width, box.height]).toStrictEqual([960, 640])
			expect(region.scrollWidth).toBeGreaterThan(region.clientWidth)
			expect(dialog.scrollWidth).toBe(dialog.clientWidth)
			region.focus()
			expect(document.activeElement).toBe(region)
			await pressKeys('{Escape}')
			await waitForCondition(
				'the dialog closes',
				() => !dialog.checkVisibility() && document.activeElement === button,
				COMPONENT_WAIT,
			)
		}, 60_000)

		it('draws the code at four times its size with hard squares beside the smooth one', async () => {
			await enterShowcaseRegion('Images')
			const codes = [...resolveSpecimen('Sharp enlargement').querySelectorAll('img')]
			expect(
				codes.map((code) => [
					code.getBoundingClientRect().width / code.naturalWidth,
					code.getBoundingClientRect().height / code.naturalHeight,
					readStyle(code, 'image-rendering'),
				]),
			).toStrictEqual([
				[4, 4, 'pixelated'],
				[4, 4, 'auto'],
			])
			expect(new Set(codes.map((code) => code.src)).size).toBe(1)
		})

		it('names the file the browser chose for the width of the window and the color mode of the system', async () => {
			await enterShowcaseRegion('Images')
			const figure = resolveSpecimen('Picture that follows the screen')
			const picture = requireValue(figure.querySelector('img'))
			const line = requireValue(figure.querySelector<HTMLElement>('[data-media-file]'))
			expect([picture.loading, picture.decoding]).toStrictEqual(['lazy', 'async'])
			try {
				for (const [scheme, width, name, shape] of [
					['light', 390, 'hills-narrow-day', 4 / 3],
					['dark', 390, 'hills-narrow-night', 4 / 3],
					['dark', 1280, 'hills-wide-night', 3],
					['light', 1280, 'hills-wide-day', 3],
				] as const) {
					await sendProtocol('Emulation.setEmulatedMedia', {
						features: [{ name: 'prefers-color-scheme', value: scheme }],
					})
					await page.viewport(width, 844)
					picture.scrollIntoView()
					// The file of a 1x and of a 2x screen share the name up to its density.
					await waitForCondition(
						`the line names ${name}`,
						() => line.innerText.startsWith(name),
						COMPONENT_WAIT,
					)
					expect(picture.currentSrc).toContain(`;name=${line.innerText},`)
					const box = picture.getBoundingClientRect()
					expect(box.width / box.height).toBeCloseTo(shape, 1)
				}
			} finally {
				await sendProtocol('Emulation.setEmulatedMedia', { features: [] })
			}
		}, 60_000)

		it('counts the slide that rests, says each count one time, and holds the buttons and the focus', async () => {
			await enterShowcaseRegion('Carousel')
			const figure = resolveSpecimen('Slide counter')
			const line = requireValue(figure.querySelector<HTMLElement>('[role="status"]'))
			const [previous, next] = [...figure.querySelectorAll<HTMLElement>('button')]
			if (!previous || !next) throw new Error('Missing counter button')
			expect(line.innerText).toBe('1 of 5')
			for (const [button, count] of [
				[next, '2 of 5'],
				[next, '3 of 5'],
				[previous, '2 of 5'],
				[previous, '1 of 5'],
				[previous, '5 of 5'],
				[next, '1 of 5'],
			] as const) {
				button.focus({ preventScroll: true })
				await pressKeys('{Enter}')
				await waitForCondition(
					`the line reads ${count}`,
					() => line.innerText === count,
					COMPONENT_WAIT,
				)
				expect(document.activeElement).toBe(button)
				expect(readRing(button)).toBeDefined()
			}
			expect(words.get('Slide counter')).toStrictEqual([
				'2 of 5',
				'3 of 5',
				'2 of 5',
				'1 of 5',
				'5 of 5',
				'1 of 5',
			])
			expect([...requireValue(boxes.get('Slide counter'))]).toHaveLength(1)
		}, 60_000)

		it('shows the slide of the pressed thumbnail and marks that thumbnail alone', async () => {
			await enterShowcaseRegion('Carousel')
			const figure = resolveSpecimen('Slides picked by thumbnail')
			const thumbs = [...figure.querySelectorAll<HTMLElement>('[data-bs-slide-to]')]
			const slides = [...figure.querySelectorAll('.carousel-item')]
			expect(thumbs).toHaveLength(3)
			expect(figure.querySelector('.carousel-inner')?.getAttribute('aria-live')).toBe('polite')
			for (const index of [2, 1, 0]) {
				const thumb = requireValue(thumbs[index])
				thumb.focus({ preventScroll: true })
				await pressKeys('{Enter}')
				await waitForCondition(
					`slide ${index} rests`,
					() => slides.every((slide, position) => slide.checkVisibility() === (position === index)),
					COMPONENT_WAIT,
				)
				await waitForPaint()
				expect(thumbs.map((button) => button.getAttribute('aria-current'))).toStrictEqual(
					thumbs.map((button) => (button === thumb ? 'true' : null)),
				)
				const paints = thumbs.map((button) => readStyle(button, 'background-color'))
				expect(paints.filter((paint) => paint === paints[index])).toHaveLength(1)
				expect(document.activeElement).toBe(thumb)
				expect(readRing(thumb)).toBeDefined()
			}
			expect([...requireValue(boxes.get('Slides picked by thumbnail'))]).toHaveLength(1)
		}, 60_000)

		it('fills the current segment until the next slide after Play, and stops both on Pause, under a pointer, and for reduced motion', async () => {
			await enterShowcaseRegion('Carousel')
			const figure = resolveSpecimen('Timed segments')
			const host = requireValue(figure.querySelector<HTMLElement>('.carousel'))
			const play = requireValue(figure.querySelector<HTMLElement>('[data-media-play]'))
			const segments = [...figure.querySelectorAll<HTMLElement>('[data-bs-slide-to]')]
			const bars = segments.map((segment) => requireValue(segment.querySelector('.progress-bar')))
			const [first, second] = bars
			if (!first || !second) throw new Error('Missing segment bar')
			const full = readBoxWidth(requireValue(first.parentElement))
			expect(full).toBeGreaterThan(40)
			play.scrollIntoView({ block: 'center', behavior: 'instant' })
			expect(bars.map((bar) => readBoxWidth(bar))).toStrictEqual([full, 0, 0, 0])
			expect(bars.flatMap((bar) => bar.getAnimations())).toStrictEqual([])

			play.focus({ preventScroll: true })
			await pressKeys('{Enter}')
			const started = performance.now()
			expect(play.querySelector<HTMLElement>('.tab-pane.active')?.innerText.trim()).toBe('Pause')
			await waitForCondition(
				'the first segment is part full',
				() => readBoxWidth(first) > full * 0.2 && readBoxWidth(first) < full * 0.6,
				COMPONENT_WAIT,
			)
			expect(segments[0]?.getAttribute('aria-current')).toBe('true')
			await waitForCondition(
				'the next slide starts',
				() => segments[1]?.getAttribute('aria-current') === 'true',
				{ budget: 8_000 },
			)
			// The segment and the slide share one interval of 4,000 ms, so the change comes at a full segment.
			expect(performance.now() - started).toBeGreaterThan(3_800)
			expect(performance.now() - started).toBeLessThan(5_000)
			expect(readBoxWidth(first)).toBe(full)
			await waitForCondition(
				'the second segment grows',
				() => readBoxWidth(second) > full * 0.1,
				COMPONENT_WAIT,
			)

			await pressKeys('{Enter}')
			expect(play.querySelector<HTMLElement>('.tab-pane.active')?.innerText.trim()).toBe('Play')
			const paused = readBoxWidth(second)
			expect(paused).toBeLessThan(full)
			await waitForDelay(300)
			expect(readBoxWidth(second)).toBe(paused)
			expect(document.activeElement).toBe(play)

			await pressKeys('{Enter}')
			await userEvent.hover(host)
			const hovered = readBoxWidth(second)
			await waitForDelay(300)
			expect(readBoxWidth(second)).toBe(hovered)
			await parkPointer()
			await waitForCondition(
				'the second segment grows again',
				() => readBoxWidth(second) > hovered,
				COMPONENT_WAIT,
			)

			try {
				await sendProtocol('Emulation.setEmulatedMedia', {
					features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
				})
				await waitForCondition(
					'the second segment stands full',
					() => readBoxWidth(second) === full,
					COMPONENT_WAIT,
				)
				expect(bars.flatMap((bar) => bar.getAnimations())).toStrictEqual([])
				expect(bars.map((bar) => readBoxWidth(bar))).toStrictEqual([full, full, 0, 0])
			} finally {
				await sendProtocol('Emulation.setEmulatedMedia', { features: [] })
			}
			play.focus({ preventScroll: true })
			await pressKeys('{Enter}')
			expect(play.querySelector<HTMLElement>('.tab-pane.active')?.innerText.trim()).toBe('Play')

			const segment = requireValue(segments[0])
			segment.focus({ preventScroll: true })
			await pressKeys('{Enter}')
			await waitForCondition(
				'the first slide rests',
				() => requireValue(host.querySelector('.carousel-item')).matches('.active'),
				COMPONENT_WAIT,
			)
			expect(segments.map((button) => button.getAttribute('aria-current'))).toStrictEqual([
				'true',
				null,
				null,
				null,
			])
			expect(bars.map((bar) => readBoxWidth(bar))).toStrictEqual([full, 0, 0, 0])
			expect(document.activeElement).toBe(segment)
			expect([...requireValue(boxes.get('Timed segments'))]).toHaveLength(1)
		}, 60_000)

		it('moves the row one card for each press, reports the card it stops at, and marks the button that has no card left', async () => {
			await enterShowcaseRegion('Carousel')
			const figure = resolveSpecimen('Row that stops at each card')
			const strip = requireValue(figure.querySelector<HTMLElement>('[data-media-strip]'))
			const line = requireValue(figure.querySelector<HTMLElement>('[role="status"]'))
			const [previous, next] = [...figure.querySelectorAll<HTMLElement>('[data-media-move]')]
			if (!previous || !next) throw new Error('Missing row button')
			const cards = [...strip.children]
			const names = [
				'Rotterdam to Dresden',
				'Antwerp to Lyon',
				'Gdansk to Prague',
				'Hamburg to Vienna',
				'Porto to Madrid',
			]
			expect(line.innerText).toBe('Card 1 of 5: Rotterdam to Dresden')
			try {
				for (const [button, stop] of [
					[next, 1],
					[next, 2],
					[next, 3],
					[next, 4],
					[previous, 3],
					[previous, 2],
					[previous, 1],
					[previous, 0],
				] as const) {
					button.focus({ preventScroll: true })
					await pressKeys('{Enter}')
					const text = `Card ${stop + 1} of 5: ${names[stop] ?? ''}`
					await waitForCondition(
						`the row rests at card ${stop + 1}`,
						() =>
							line.innerText === text &&
							previous.getAttribute('aria-disabled') === String(stop === 0) &&
							next.getAttribute('aria-disabled') === String(stop === 4),
						COMPONENT_WAIT,
					)
					const view = strip.getBoundingClientRect()
					const box = requireValue(cards[stop]).getBoundingClientRect()
					// The last card has none after it, so it rests at the end edge.
					expect(Math.abs(stop === 4 ? box.right - view.right : box.left - view.left)).toBeLessThan(
						1,
					)
					const shown = cards.filter((card) => {
						const edge = card.getBoundingClientRect()
						return edge.right > view.left + 8 && edge.left < view.right - 8
					})
					expect(shown).toHaveLength(2)
					expect(document.activeElement).toBe(button)
					expect(readRing(button)).toBeDefined()
				}
				// A press on the spent button moves nothing.
				await pressKeys('{Enter}')
				await waitForDelay(200)
				expect([strip.scrollLeft, document.activeElement]).toStrictEqual([0, previous])
				expect(words.get('Row that stops at each card')).toStrictEqual(
					[1, 2, 3, 4, 3, 2, 1, 0].map((stop) => `Card ${stop + 1} of 5: ${names[stop] ?? ''}`),
				)
				// Two fast presses move two cards, because the second counts from the first one's aim.
				next.focus({ preventScroll: true })
				await pressKeys('{Enter}{Enter}')
				await waitForCondition(
					'the row rests at card 3',
					() => line.innerText === 'Card 3 of 5: Gdansk to Prague',
					COMPONENT_WAIT,
				)
				expect([...requireValue(boxes.get('Row that stops at each card'))]).toHaveLength(1)
			} finally {
				strip.scrollTo({ left: 0, behavior: 'instant' })
			}
		}, 60_000)

		it('loads the embedded page and the embedded document inside their frames', async () => {
			await enterShowcaseRegion('Ratio')
			const inner = requireValue(resolveSpecimen('Embedded page').querySelector('iframe'))
			const file = requireValue(resolveSpecimen('Embedded document').querySelector('object'))
			expect([inner.loading, inner.title]).toStrictEqual([
				'lazy',
				'Lane map from Rotterdam to Dresden',
			])
			inner.scrollIntoView()
			await waitForCondition(
				'the page loads',
				() => inner.contentDocument?.querySelector('text')?.textContent === 'Rotterdam',
				COMPONENT_WAIT,
			)
			const root = requireValue(inner.contentDocument).documentElement
			expect(root.scrollHeight).toBeLessThanOrEqual(root.clientHeight)
			expect(root.scrollWidth).toBeLessThanOrEqual(root.clientWidth)
			for (const element of [inner, file]) {
				const box = element.getBoundingClientRect()
				const frame = requireValue(element.closest('.ratio')).getBoundingClientRect()
				expect([box.width, box.height]).toStrictEqual([frame.width, frame.height])
				expect(box.width / box.height).toBeCloseTo(4 / 3, 1)
			}
			// The words inside the element take a box only where the browser cannot draw the document.
			const text = 'Waybill NF-2041: 18 pallets from Rotterdam to Dresden, pickup on 2026-12-28.'
			const fallback = requireValue(file.querySelector('p'))
			expect([fallback.textContent.trim(), fallback.getClientRects().length]).toStrictEqual([
				text,
				0,
			])
			const { type, data } = file
			try {
				file.type = 'application/x-unknown'
				file.data = 'data:application/x-unknown,1'
				await waitForCondition(
					'the words stand in for the document',
					() => file.innerText.trim() === text && fallback.getClientRects().length === 1,
					COMPONENT_WAIT,
				)
			} finally {
				file.type = type
				file.data = data
			}
		}, 60_000)
	})

	it.each([
		['Images', images],
		['Carousel', carousel],
		['Ratio', ratio],
	])(
		'carries no style attribute and only registry and glyph classes in every added specimen of %s',
		(region, markup) => {
			const titles = SPECIMENS.filter(([home]) => home === region).map(([, title]) => title)
			const host = document.createElement('div')
			host.innerHTML = markup
			const figures = [...host.querySelectorAll('figure')].filter((figure) =>
				titles.some(
					(title) => title === figure.querySelector('figcaption .fw-semibold')?.textContent.trim(),
				),
			)
			expect(figures).toHaveLength(titles.length)
			// Bootstrap's `slide` switches the carousel transition on and names no rule of a sheet.
			const registry = new Set<string>([...collectNames(CLASS_NAMES), UNDECLARED_CLASS_NAMES.slide])
			for (const figure of figures) {
				expect(figure.querySelectorAll('[style]')).toHaveLength(0)
				// A `bi-NAME` class names a Bootstrap Icons glyph and carries no rule.
				for (const glyph of figure.querySelectorAll('svg.bi'))
					glyph.classList.remove(...[...glyph.classList].filter((name) => name.startsWith('bi-')))
				expect([...readClasses(figure)].filter((name) => !registry.has(name))).toStrictEqual([])
			}
		},
	)

	it('starts nothing until a press and answers no control after destroy', async () => {
		const fixture = render(carousel)
		const host = requireValue(fixture.querySelector<HTMLElement>('[data-media]'))
		const before = host.innerHTML
		const media = new Media(host)
		try {
			await waitForPaint()
			expect(media.element).toBe(host)
			expect(host.innerHTML).toBe(before)
			const play = requireValue(host.querySelector<HTMLElement>('[data-media-play]'))
			play.click()
			expect(play.querySelector('.tab-pane.active')?.textContent.trim()).toBe('Pause')
			media.destroy()
			media.destroy()
			expect(media.destroyed).toBe(true)
			expect(host.getAnimations({ subtree: true })).toStrictEqual([])
			const after = host.innerHTML
			for (const target of host.querySelectorAll<HTMLElement>(
				'[data-media-play], [data-media-move]',
			))
				target.click()
			expect(host.innerHTML).toBe(after)
		} finally {
			media.destroy()
			fixture.remove()
		}
	})
})

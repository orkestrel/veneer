import { requireValue, waitForCondition } from '@orkestrel/test'
import {
	matchesColor,
	parkPointer,
	pressKeys,
	readClasses,
	readRing,
	readStyle,
	readToken,
	releaseMedia,
	render,
	sendTouch,
	stageMedia,
	waitForStability,
} from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { UNDECLARED_CLASS_NAMES } from '@src/browser'
import { Pictures, collectNames } from '@app/browser'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { PACK_STORAGE } from '../../../../app/browser/constants.js'
import gallery from '../../../../app/browser/sections/gallery.html?raw'
import compare from '../../../../app/browser/sections/image-compare.html?raw'
import maps from '../../../../app/browser/sections/map-pins.html?raw'
import {
	COMPONENT_WAIT,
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
const SPECIMENS = [
	['Gallery', 'Pictures that open large'],
	['Gallery', 'Pictures in columns'],
	['Image compare', 'Before and after'],
	['Map pins', 'Route with numbered stops'],
	['Map pins', 'Depots with a state'],
] as const
const NAMES = ['Gate', 'Yard', 'Dock', 'Crane', 'Rail', 'Ferry', 'Depot', 'Bridge'] as const
const STOPS = ['Rotterdam', 'Duisburg', 'Kassel', 'Dresden'] as const

describe('Pictures', () => {
	describe.each(LOOKS)('specimens in the %s pack and %s mode at 390 px', (_pack, mode, packed) => {
		// One mount serves every case of a look: each case enters its section and drives its own figure.
		beforeAll(async () => {
			await page.viewport(1280, 844)
			await buildShowcase()
			await applyPack(packed)
			await applyTheme(mode)
			await page.viewport(390, 844)
			await waitForPaint()
		}, 120_000)

		beforeEach(async () => {
			await parkPointer()
			await page.viewport(390, 844)
			await waitForPaint()
		})

		afterAll(async () => {
			localStorage.removeItem(PACK_STORAGE)
			await resetShowcase(VIEWPORT)
		})

		it.each(SPECIMENS)(
			'keeps, in the section %s, the specimen %s inside its frame at 390 px and 1280 px, and its text over 4.5:1',
			async (section, title) => {
				await enterShowcaseRegion(section)
				const root = document.documentElement
				const figure = resolveSpecimen(title)
				const body = requireValue(figure.querySelector('.card-body'))
				for (const width of [390, 1280]) {
					await page.viewport(width, 844)
					await waitForPaint()
					expect(root.scrollWidth).toBe(root.clientWidth)
					const edge = body.getBoundingClientRect().right
					expect(readLineBoxes(body).filter((box) => box.right > edge)).toStrictEqual([])
					expect(
						[...body.querySelectorAll('.btn, .list-group-item, img, dl')]
							.filter((element) => element.checkVisibility())
							.filter((element) => element.getBoundingClientRect().right > edge),
					).toStrictEqual([])
				}
				expect(figure.querySelectorAll('.btn-primary')).toHaveLength(0)
				const texts = [...figure.querySelectorAll('*')].filter(
					(element) =>
						element.checkVisibility() &&
						element.namespaceURI === 'http://www.w3.org/1999/xhtml' &&
						element.closest('.visually-hidden') === null &&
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

		it('opens the pressed picture large, counts the slide that rests, answers the arrow keys and the thumbnails, and hands the focus back', async () => {
			await enterShowcaseRegion('Gallery')
			const figure = resolveSpecimen('Pictures that open large')
			const buttons = [...figure.querySelectorAll<HTMLElement>('[data-bs-toggle="modal"]')]
			const dialog = requireValue(figure.querySelector<HTMLElement>('.modal'))
			const slides = [...dialog.querySelectorAll('.carousel-item')]
			const thumbs = [...dialog.querySelectorAll<HTMLElement>('[data-bs-slide-to]')]
			const line = requireValue(dialog.querySelector<HTMLElement>('[role="status"]'))
			expect(buttons.map((button) => button.innerText.trim())).toStrictEqual([...NAMES])
			// Two in a row on a phone, each a frame of 4 to 3 that its picture fills.
			const frames = buttons.map((button) =>
				requireValue(button.querySelector('.ratio')).getBoundingClientRect(),
			)
			expect(new Set(frames.map((box) => box.left)).size).toBe(2)
			for (const [index, box] of frames.entries()) {
				expect(box.width / box.height).toBeCloseTo(4 / 3, 1)
				const picture = requireValue(buttons[index]?.querySelector('img'))
				expect(picture.getBoundingClientRect().width).toBeCloseTo(box.width, 0)
				expect(readStyle(picture, 'object-fit')).toBe('cover')
			}
			for (const index of [3, 7]) {
				const button = requireValue(buttons[index])
				button.focus()
				await pressKeys('{Enter}')
				await waitForCondition(
					'the dialog holds the focus',
					() => dialog.classList.contains('show') && dialog.contains(document.activeElement),
					COMPONENT_WAIT,
				)
				// The pressed picture stands as the dialog opens, with no slide on its way.
				expect(slides.map((slide) => slide.checkVisibility())).toStrictEqual(
					NAMES.map((_name, position) => position === index),
				)
				expect(line.innerText).toMatch(new RegExp(`^${index + 1} of 8: `, 'u'))
				await waitForPaint()
				const shape = requireValue(slides[index]?.querySelector('img')).getBoundingClientRect()
				expect(shape.width / shape.height).toBeCloseTo(3 / 2, 1)
				expect(dialog.scrollWidth).toBe(dialog.clientWidth)
				const steps = [
					['{ArrowRight}', (index + 1) % 8],
					['{ArrowLeft}', index],
					['{ArrowLeft}', index - 1],
				] as const
				const held = [line, ...dialog.querySelectorAll('button')]
				const rest = readOffsetBoxes(held, dialog)
				for (const [key, stop] of steps) {
					await pressKeys(key)
					await waitForCondition(
						`the line counts picture ${stop + 1}`,
						() => line.innerText.startsWith(`${stop + 1} of 8: `),
						COMPONENT_WAIT,
					)
					expect(line.innerText).toBe(
						`${stop + 1} of 8: ${requireValue(slides[stop]?.querySelector('img')).alt}`,
					)
					expect(readOffsetBoxes(held, dialog)).toStrictEqual(rest)
				}
				const thumb = requireValue(thumbs[1])
				thumb.focus()
				await pressKeys('{Enter}')
				await waitForCondition(
					'the picked picture rests',
					() => line.innerText.startsWith('2 of 8: '),
					COMPONENT_WAIT,
				)
				expect(thumbs.map((mark) => mark.getAttribute('aria-current'))).toStrictEqual(
					NAMES.map((name) => (name === 'Yard' ? 'true' : null)),
				)
				expect([document.activeElement, slides[1]?.checkVisibility()]).toStrictEqual([thumb, true])
				expect(readRing(thumb)).toBeDefined()
				await pressKeys('{Escape}')
				await waitForCondition(
					'the dialog closes',
					() => !dialog.checkVisibility() && document.activeElement === button,
					COMPONENT_WAIT,
				)
				expect(readRing(button)).toBeDefined()
			}
		}, 60_000)

		it('gives every control of the large view a target of 44 px or more, and steps with Previous and Next', async () => {
			await enterShowcaseRegion('Gallery')
			const figure = resolveSpecimen('Pictures that open large')
			const dialog = requireValue(figure.querySelector<HTMLElement>('.modal'))
			const line = requireValue(dialog.querySelector<HTMLElement>('[role="status"]'))
			await userEvent.click(requireValue(figure.querySelector('[data-bs-toggle="modal"]')))
			await waitForCondition(
				'the dialog opens on the first picture',
				() => dialog.contains(document.activeElement) && line.innerText.startsWith('1 of 8: '),
				COMPONENT_WAIT,
			)
			await waitForPaint()
			const controls = [...dialog.querySelectorAll<HTMLElement>('button')]
			expect(controls).toHaveLength(11)
			expect(
				controls
					.map((control) => control.getBoundingClientRect())
					.filter((box) => box.width < 44 || box.height < 44),
			).toStrictEqual([])
			for (const [name, count] of [
				['Previous picture', 8],
				['Next picture', 1],
			] as const) {
				const button = requireValue(controls.find((control) => control.title === name))
				await userEvent.click(button)
				await waitForCondition(
					`the line counts picture ${count}`,
					() => line.innerText.startsWith(`${count} of 8: `),
					COMPONENT_WAIT,
				)
				expect(document.activeElement).toBe(button)
			}
			await userEvent.click(requireValue(dialog.querySelector('[data-bs-dismiss]')))
			await waitForCondition('the dialog closes', () => !dialog.checkVisibility(), COMPONENT_WAIT)
		}, 60_000)

		it('lays pictures of different heights down two columns on a phone and three on a wide page, in the order of their numbers', async () => {
			await enterShowcaseRegion('Gallery')
			const figure = resolveSpecimen('Pictures in columns')
			const items = [...figure.querySelectorAll('li')]
			expect(items.map((item) => item.innerText.trim())).toStrictEqual(
				['Quay', 'Silo', 'Barge', 'Tower', 'Tunnel', 'Beacon'].map(
					(name, index) => `${index + 1}. ${name}`,
				),
			)
			for (const [width, columns] of [
				[390, 2],
				[1280, 3],
			] as const) {
				await page.viewport(width, 844)
				await waitForPaint()
				const boxes = items.map((item) => item.getBoundingClientRect())
				expect(new Set(boxes.map((box) => Math.round(box.left))).size).toBe(columns)
				expect(new Set(boxes.map((box) => Math.round(box.height))).size).toBeGreaterThan(2)
				for (const [index, box] of boxes.slice(1).entries()) {
					const last = requireValue(boxes[index])
					// Each picture stands under the one before it, or at the top of the next column.
					expect(
						Math.abs(box.left - last.left) < 1 ? box.top >= last.bottom : box.left >= last.right,
					).toBe(true)
				}
			}
			for (const picture of figure.querySelectorAll('img')) {
				const box = picture.getBoundingClientRect()
				expect(box.width / box.height).toBeCloseTo(picture.naturalWidth / picture.naturalHeight, 1)
			}
		}, 60_000)

		it('moves the divider with the arrow keys, Home, End, a press, a drag, and a finger, and says each share as a percent of both versions', async () => {
			await enterShowcaseRegion('Image compare')
			const figure = resolveSpecimen('Before and after')
			const frame = requireValue(figure.querySelector<HTMLElement>('.image-compare'))
			const pane = requireValue(frame.querySelector<HTMLElement>('.image-compare-pane'))
			const grip = requireValue(frame.querySelector('.image-compare-grip'))
			const range = requireValue(frame.querySelector('input'))
			const [before, after] = [
				...figure.querySelectorAll<HTMLElement>('[data-pictures-share]'),
			].map((share) => requireValue(share.parentElement))
			const box = frame.getBoundingClientRect()
			const [first, second] = [...frame.querySelectorAll('img')].map((picture) =>
				picture.getBoundingClientRect(),
			)
			expect(box.width / box.height).toBeCloseTo(16 / 9, 1)
			expect([second?.left, second?.height]).toStrictEqual([box.left, box.height])
			expect(first?.width).toBeCloseTo(box.width, 0)
			const rest = readOffsetBoxes([frame, range], figure)
			range.focus()
			for (const [key, share] of [
				['{Home}', 0],
				['{ArrowRight}', 1],
				['{ArrowUp}', 2],
				['{ArrowLeft}', 1],
				['{End}', 100],
				['{ArrowLeft}', 99],
			] as const) {
				await pressKeys(key)
				expect([
					range.value,
					range.getAttribute('aria-valuetext'),
					before?.innerText,
					after?.innerText,
				]).toStrictEqual([
					String(share),
					`Before ${share}%, after ${100 - share}%`,
					`Before ${share}%`,
					`After ${100 - share}%`,
				])
				expect(pane.getBoundingClientRect().width).toBeCloseTo((box.width * share) / 100, 0)
				expect(document.activeElement).toBe(range)
				expect(readRing(range, grip)).toBeDefined()
				expect(readOffsetBoxes([frame, range], figure)).toStrictEqual(rest)
			}
			await userEvent.click(frame, { position: { x: box.width * 0.25, y: 12 } })
			expect(Math.abs(range.valueAsNumber - 25)).toBeLessThanOrEqual(1)
			expect(before?.innerText).toBe(`Before ${range.value}%`)
			const y = Math.round(box.height / 2)
			await sendTouch('touchStart', frame, { x: Math.round(box.width * 0.25), y })
			await sendTouch('touchMove', frame, { x: Math.round(box.width * 0.5), y })
			await sendTouch('touchMove', frame, { x: Math.round(box.width * 0.75), y })
			await sendTouch('touchEnd')
			await waitForCondition(
				'the finger moves the divider',
				() => Math.abs(range.valueAsNumber - 75) <= 2,
				COMPONENT_WAIT,
			)
			const held = range.valueAsNumber
			expect([range.getAttribute('aria-valuetext'), after?.innerText]).toStrictEqual([
				`Before ${held}%, after ${100 - held}%`,
				`After ${100 - held}%`,
			])
			expect(pane.getBoundingClientRect().width).toBeCloseTo((box.width * held) / 100, 0)
		}, 60_000)
		it('marks a pin and its row together under the pointer and the focus, and shows the trip of the chosen stop', async () => {
			await enterShowcaseRegion('Map pins')
			const figure = resolveSpecimen('Route with numbered stops')
			const pins = [...figure.querySelectorAll<HTMLElement>('[data-pictures-pin]')]
			const rows = [...figure.querySelectorAll<HTMLElement>('[data-pictures-place]')]
			const line = requireValue(figure.querySelector<HTMLElement>('[role="status"]'))
			const cards = [...figure.querySelectorAll<HTMLElement>('.level > *')]
			const rings = pins.map((pin) => requireValue(pin.closest('svg')?.querySelector('circle')))
			const names = [...figure.querySelectorAll('[data-pictures-name]')]
			const seen = { visibilityProperty: true }
			expect(pins.map((pin) => pin.title)).toStrictEqual(
				STOPS.map((stop, index) => `${index + 1} ${stop}`),
			)
			// The stock list lets the chosen row overlap the border of the row before it by 1 px, so the
			// words of the rows are what holds.
			const held = [...pins, ...names, line]
			const rest = readOffsetBoxes(held, figure)
			for (const controls of [pins, rows]) {
				await userEvent.hover(requireValue(controls[2]))
				expect(rings.map((ring) => ring.checkVisibility(seen))).toStrictEqual([
					true,
					false,
					true,
					false,
				])
				expect(
					names.filter((name) => readStyle(name, 'text-decoration-line') === 'underline'),
				).toStrictEqual([names[2]])
				await parkPointer()
				expect(rings.filter((ring) => ring.checkVisibility(seen))).toStrictEqual([rings[0]])
				expect(
					names.filter((name) => readStyle(name, 'text-decoration-line') === 'underline'),
				).toStrictEqual([])
			}
			// Each step names the stop it presses and the one chosen before it.
			for (const [controls, index, chosen] of [
				[pins, 1, 0],
				[rows, 3, 1],
				[rows, 2, 3],
				[pins, 0, 2],
			] as const) {
				const control = requireValue(controls[index])
				// A focus shows after a key alone, so the key comes first and the control takes the focus anew.
				control.focus({ preventScroll: true })
				await pressKeys('{Shift}')
				control.blur()
				control.focus({ preventScroll: true })
				expect(rings.map((ring) => ring.checkVisibility(seen))).toStrictEqual(
					STOPS.map((_stop, position) => position === index || position === chosen),
				)
				expect(
					names.filter((name) => readStyle(name, 'text-decoration-line') === 'underline'),
				).toStrictEqual([names[index]])
				await pressKeys('{Enter}')
				await waitForPaint()
				expect(document.activeElement).toBe(control)
				expect(readRing(control)).toBeDefined()
				for (const marks of [pins, rows])
					expect(marks.map((mark) => mark.getAttribute('aria-current'))).toStrictEqual(
						STOPS.map((_stop, position) => (position === index ? 'true' : null)),
					)
				expect(line.innerText).toBe(`Stop ${index + 1} of 4: ${STOPS[index] ?? ''}`)
				const shown = cards.filter((card) => card.checkVisibility({ visibilityProperty: true }))
				expect(shown).toStrictEqual([cards[index]])
				expect(shown[0]?.innerText).toMatch(/\d+ km[\s\S]*\d+ h \d{2} min/u)
				expect(readOffsetBoxes(held, figure)).toStrictEqual(rest)
				control.blur()
				expect(rings.filter((ring) => ring.checkVisibility(seen))).toStrictEqual([rings[index]])
				expect(
					names.filter((name) => readStyle(name, 'text-decoration-line') === 'underline'),
				).toStrictEqual([])
			}
		}, 60_000)

		it.each(['Route with numbered stops', 'Depots with a state'])(
			'gives each pin of %s a target of 44 px that covers no other pin, on the route it belongs to',
			async (title) => {
				await enterShowcaseRegion('Map pins')
				const figure = resolveSpecimen(title)
				const map = requireValue(figure.querySelector('.ratio > svg'))
				const pins = [...figure.querySelectorAll<HTMLElement>('[data-pictures-pin]')]
				for (const width of [390, 1280]) {
					await page.viewport(width, 844)
					await waitForPaint()
					map.scrollIntoView({ block: 'center', behavior: 'instant' })
					const frame = map.getBoundingClientRect()
					expect(frame.width / frame.height).toBeCloseTo(4 / 3, 1)
					const boxes = pins.map((pin) => pin.getBoundingClientRect())
					for (const [index, box] of boxes.entries()) {
						expect([Math.round(box.width), Math.round(box.height)]).toStrictEqual([44, 44])
						expect(box.left).toBeGreaterThanOrEqual(frame.left)
						expect(box.right).toBeLessThanOrEqual(frame.right)
						expect(box.top).toBeGreaterThanOrEqual(frame.top)
						expect(box.bottom).toBeLessThanOrEqual(frame.bottom)
						const spot = { x: box.left + box.width / 2, y: box.top + box.height / 2 }
						const hit = document.elementFromPoint(spot.x, spot.y)
						expect(hit?.closest('[data-pictures-pin]')).toBe(pins[index])
						for (const other of boxes.slice(index + 1))
							expect(
								Math.hypot(
									spot.x - other.left - other.width / 2,
									spot.y - other.top - other.height / 2,
								),
							).toBeGreaterThanOrEqual(44)
					}
				}
			},
			60_000,
		)

		it('tells an open depot from a closed one by its pin and by a word in its row, fills the chosen pin, and shows its address', async () => {
			await enterShowcaseRegion('Map pins')
			const figure = resolveSpecimen('Depots with a state')
			const pins = [...figure.querySelectorAll<HTMLElement>('[data-pictures-pin]')]
			const rows = [...figure.querySelectorAll<HTMLElement>('[data-pictures-place]')]
			const line = requireValue(figure.querySelector<HTMLElement>('[role="status"]'))
			const marks = pins.map((pin) => requireValue(pin.firstElementChild))
			// The caption tells the two pins apart, so nothing under the map repeats it.
			expect(requireValue(figure.querySelector<HTMLElement>('.card-body')).innerText).not.toMatch(
				/\b(?:pin|round|square)\b/iu,
			)
			expect(line.innerText).toBe('Antwerp, open')
			expect(pins.map((pin) => pin.title)).toStrictEqual([
				'Antwerp, open',
				'Bremen, open',
				'Leipzig, closed',
				'Munich, open',
			])
			expect(
				marks.map((mark) => readStyle(mark, 'border-top-left-radius') === '50%'),
			).toStrictEqual([true, true, false, true])
			// An open pin holds nothing, and a closed one holds its sign alone.
			expect(marks.map((mark) => [...mark.children].map(({ tagName }) => tagName))).toStrictEqual([
				[],
				[],
				['svg'],
				[],
			])
			for (const [index, row] of rows.entries())
				expect(row.innerText).toContain(index === 2 ? 'Closed' : 'Open')
			for (const [controls, index] of [
				[rows, 2],
				[pins, 1],
				[pins, 0],
			] as const) {
				await userEvent.click(requireValue(controls[index]))
				const name = ['Antwerp', 'Bremen', 'Leipzig'][index] ?? ''
				expect(line.innerText).toBe(`${name}, ${index === 2 ? 'closed' : 'open'}`)
				expect(rows[index]?.getAttribute('aria-current')).toBe('true')
				const card = requireValue(figure.querySelector<HTMLElement>('.level > .active'))
				expect(card.innerText).toContain(name)
				await parkPointer()
				// The chosen pin takes the fill of the chosen row, and every other pin stands hollow.
				const row = requireValue(rows[index])
				const fill = readStyle(row, 'background-color')
				expect(matchesColor(fill, readToken(row, '--bs-primary'))).toBe(true)
				expect(
					marks.map((mark) => matchesColor(readStyle(mark, 'background-color'), fill)),
				).toStrictEqual(marks.map((_mark, position) => position === index))
				for (const mark of marks.filter((_mark, position) => position !== index))
					expect(
						matchesColor(readStyle(mark, 'background-color'), readToken(mark, '--bs-body-bg')),
					).toBe(true)
				for (const sign of marks[index]?.querySelectorAll('svg') ?? [])
					expect(readPaintedContrast(sign)).toBeGreaterThanOrEqual(3)
			}
		}, 60_000)
	})

	it('scrolls the page under a vertical swipe on the frame at 390 px and leaves the divider where it stood, and a tap and a sideways drag still move it', async () => {
		await page.viewport(390, 844)
		try {
			await buildShowcase()
			await enterShowcaseRegion('Image compare')
			await waitForPaint()
			const figure = resolveSpecimen('Before and after')
			const frame = requireValue(figure.querySelector<HTMLElement>('.image-compare'))
			const pane = requireValue(frame.querySelector<HTMLElement>('.image-compare-pane'))
			const range = requireValue(frame.querySelector('input'))
			const { width, height } = frame.getBoundingClientRect()
			const y = Math.round(height / 2)
			const up = [20, 60, 100, 140] as const
			// Each gesture names where it starts, its moves along and up the frame in shares and in px,
			// whether it scrolls the page, and the share it leaves. The second starts on the thumb, off its
			// center, and the fourth proves that the divider returns to the last share and not to the first.
			for (const [name, start, moves, scrolls, share] of [
				['a swipe away from the divider', 0.8, up.map((rise) => [0.8, rise] as const), true, 50],
				['a swipe on the divider', 0.53, up.map((rise) => [0.53, rise] as const), true, 50],
				['a tap', 0.25, [], false, 25],
				['a swipe after the tap', 0.8, up.map((rise) => [0.8, rise] as const), true, 25],
				['a sideways drag', 0.25, [[0.5, 0] as const, [0.75, 0] as const], false, 75],
			] as const) {
				// A swipe leaves the page moving after the finger lifts, so the page rests before the next one.
				await waitForStability('the page rests', () => String(scrollY), COMPONENT_WAIT)
				frame.scrollIntoView({ block: 'center', behavior: 'instant' })
				await waitForPaint()
				const top = scrollY
				const last = range.value
				await sendTouch('touchStart', frame, { x: Math.round(width * start), y })
				for (const [along, rise] of moves)
					await sendTouch('touchMove', frame, { x: Math.round(width * along), y: y - rise })
				await sendTouch('touchEnd')
				await waitForCondition(
					`${name} settles`,
					() => scrollY - top > 60 === scrolls,
					COMPONENT_WAIT,
				)
				await waitForPaint()
				expect([name, range.value === last]).toStrictEqual([name, scrolls])
				expect(Math.abs(range.valueAsNumber - share)).toBeLessThanOrEqual(2)
				const rest = 100 - range.valueAsNumber
				expect([
					pane.dataset.vnShare,
					range.getAttribute('aria-valuetext'),
					...[...figure.querySelectorAll('[data-pictures-share]')].map((part) => part.textContent),
				]).toStrictEqual([
					range.value,
					`Before ${range.value}%, after ${rest}%`,
					`${range.value}%`,
					`${rest}%`,
				])
			}
		} finally {
			await resetShowcase(VIEWPORT)
		}
	}, 60_000)

	it('keeps every pin, ring, and route line apart from the map under forced colors', async () => {
		const fixture = render(maps)
		try {
			await stageMedia({ forced: true })
			const canvas = document.createElement('span')
			canvas.setAttribute('class', 'bg-body text-body')
			fixture.append(canvas)
			const ground = readStyle(canvas, 'background-color')
			const paths = [...fixture.querySelectorAll('[data-pictures-map] path[stroke]')]
			expect(paths.length).toBeGreaterThan(1)
			for (const path of paths) expect(readStyle(path, 'stroke')).not.toBe(ground)
			for (const mark of fixture.querySelectorAll('[data-pictures-pin] > *'))
				expect(readStyle(mark, 'border-top-color')).not.toBe(readStyle(mark, 'background-color'))
		} finally {
			await releaseMedia()
			fixture.remove()
		}
	})

	it.each([
		['Gallery', gallery, 2],
		['Image compare', compare, 1],
		['Map pins', maps, 2],
	] as const)(
		'carries no style attribute and only registry classes in every specimen of %s',
		(_section, markup, count) => {
			const host = document.createElement('div')
			host.innerHTML = markup
			expect(host.querySelectorAll('figure')).toHaveLength(count)
			expect(host.querySelectorAll('[style]')).toHaveLength(0)
			// Bootstrap's `slide` switches the carousel transition on and names no rule of a sheet.
			const registry = new Set<string>([...collectNames(CLASS_NAMES), UNDECLARED_CLASS_NAMES.slide])
			// A `bi-NAME` class names a Bootstrap Icons glyph and carries no rule.
			for (const glyph of host.querySelectorAll('svg.bi'))
				glyph.classList.remove(...[...glyph.classList].filter((name) => name.startsWith('bi-')))
			expect([...readClasses(host)].filter((name) => !registry.has(name))).toStrictEqual([])
		},
	)

	it('changes nothing on load and answers no control after destroy', () => {
		const fixture = render(`<div>${compare}${maps}</div>`)
		const before = fixture.innerHTML
		const pictures = new Pictures(fixture)
		try {
			expect(pictures.element).toBe(fixture)
			expect(fixture.innerHTML).toBe(before)
			const pins = [...fixture.querySelectorAll<HTMLElement>('[data-pictures-pin]')]
			const range = requireValue(fixture.querySelector('input'))
			requireValue(pins[1]).click()
			range.value = '20'
			range.dispatchEvent(new InputEvent('input'))
			expect(pins[1]?.getAttribute('aria-current')).toBe('true')
			expect(range.getAttribute('aria-valuetext')).toBe('Before 20%, after 80%')
			range.dispatchEvent(new PointerEvent('pointerdown'))
			range.value = '80'
			range.dispatchEvent(new InputEvent('input'))
			range.dispatchEvent(new PointerEvent('pointercancel'))
			expect([range.value, range.getAttribute('aria-valuetext')]).toStrictEqual([
				'20',
				'Before 20%, after 80%',
			])
			pictures.destroy()
			pictures.destroy()
			expect(pictures.destroyed).toBe(true)
			const after = fixture.innerHTML
			for (const pin of pins) pin.click()
			range.value = '60'
			range.dispatchEvent(new InputEvent('input'))
			range.dispatchEvent(new PointerEvent('pointercancel'))
			expect(range.value).toBe('60')
			expect(fixture.innerHTML).toBe(after)
		} finally {
			pictures.destroy()
			fixture.remove()
		}
	})
})

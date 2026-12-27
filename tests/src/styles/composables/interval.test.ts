import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import themes from '../../../../dist/src/styles/themes/index.css?raw'
import partial from '../../../../src/styles/composables/_interval.scss?inline'
import { createTeardown } from '@orkestrel/test'
import {
	adoptSheet,
	matchesColor,
	parseCSSColor,
	parseColor,
	readStyle,
	readToken,
	releaseMedia,
	releasePointer,
	releaseTouch,
	stageMedia,
} from '@orkestrel/test/browser'
import { afterEach, describe, expect, it } from 'vitest'
import {
	CONTRAST_LOOKS,
	computeIntervalX,
	pressIntervalMouse,
	pressIntervalTouch,
	renderIntervalFixture,
} from '../../../setupBrowser.js'
import { readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()
const PRESS_DEVICES = Object.freeze([
	{ device: 'mouse', press: pressIntervalMouse },
	{ device: 'touch', press: pressIntervalTouch },
] as const)
const DIRECTIONS = Object.freeze(['ltr', 'rtl'] as const)
const FILL_PAIRS = Object.freeze([
	[0, 100],
	[20, 80],
	[0, 0],
	[100, 100],
	[35, 65],
] as const)

describe('interval composables', () => {
	afterEach(async () => {
		await teardown.destroy()
		await releasePointer()
		await releaseMedia()
		await releaseTouch()
	})

	it('places interval rules in composables keyed on data-vn-interval without classes or transitions', () => {
		const adopted = adoptSheet(partial)
		teardown.add(() => adopted.release())
		expect(readAtPlacement(adopted.sheet)).toContainEqual({
			keyword: '@layer',
			name: 'composables',
			layer: undefined,
		})
		const rules = readPlacement(adopted.sheet)
		expect(rules.length).toBeGreaterThan(0)
		expect(
			rules.every(
				({ layer, selector, property }) =>
					layer === 'composables' &&
					selector.startsWith('[data-vn-interval]') &&
					!selector.includes('.') &&
					!property.startsWith('transition'),
			),
		).toBe(true)
	})

	// Proves Unknown 1 and matrix row interval-10: a press on the track start side moves low alone in LTR and RTL.
	it.each(PRESS_DEVICES.flatMap((entry) => DIRECTIONS.map((dir) => ({ ...entry, dir }))))(
		'reaches low when pressing the start side of the track by $device in $dir',
		async ({ press, dir }) => {
			for (const text of [bootstrap, styles]) teardown.add(adoptSheet(text).release)
			const { root, host, low, high } = renderIntervalFixture({
				min: 0,
				max: 100,
				low: 20,
				high: 80,
				start: 20,
				end: 80,
				dir,
			})
			teardown.add(() => root.remove())
			const box = host.getBoundingClientRect()
			const y = box.height / 2
			await press(host, { x: computeIntervalX(box.width, 35, dir), y })
			expect(Number(low.value)).toBeGreaterThanOrEqual(33)
			expect(Number(low.value)).toBeLessThanOrEqual(37)
			expect(Number(high.value)).toBe(80)
		},
	)

	// Proves Unknown 1 and matrix row interval-11: a press on the track end side moves high alone in LTR and RTL.
	it.each(PRESS_DEVICES.flatMap((entry) => DIRECTIONS.map((dir) => ({ ...entry, dir }))))(
		'reaches high when pressing the end side of the track by $device in $dir',
		async ({ press, dir }) => {
			for (const text of [bootstrap, styles]) teardown.add(adoptSheet(text).release)
			const { root, host, low, high } = renderIntervalFixture({
				min: 0,
				max: 100,
				low: 20,
				high: 80,
				start: 20,
				end: 80,
				dir,
			})
			teardown.add(() => root.remove())
			const box = host.getBoundingClientRect()
			const y = box.height / 2
			await press(host, { x: computeIntervalX(box.width, 65, dir), y })
			expect(Number(high.value)).toBeGreaterThanOrEqual(63)
			expect(Number(high.value)).toBeLessThanOrEqual(67)
			expect(Number(low.value)).toBe(20)
		},
	)

	// Proves Unknown 1 and matrix row interval-12: two thumbs at one value split into start half (low) and end half (high).
	it.each(PRESS_DEVICES.flatMap((entry) => DIRECTIONS.map((dir) => ({ ...entry, dir }))))(
		'reaches low on the start half and high on the end half of two thumbs at one value by $device in $dir',
		async ({ press, dir }) => {
			for (const text of [bootstrap, styles]) teardown.add(adoptSheet(text).release)
			const { root, host, low, high } = renderIntervalFixture({
				min: 0,
				max: 100,
				low: 50,
				high: 50,
				start: 50,
				end: 50,
				dir,
			})
			teardown.add(() => root.remove())
			const box = host.getBoundingClientRect()
			const y = box.height / 2
			const mid = computeIntervalX(box.width, 50, dir)
			const towardStart = dir === 'rtl' ? 4 : -4
			const towardEnd = -towardStart
			// Hit-test directly verifies which input owns each half of the overlapping 16px thumb.
			expect(document.elementFromPoint(box.left + mid + towardStart, box.top + y)).toBe(low)
			expect(document.elementFromPoint(box.left + mid + towardEnd, box.top + y)).toBe(high)
			// Pressing on the start side of 50% (at 40%) moves low alone.
			await press(host, { x: computeIntervalX(box.width, 40, dir), y })
			expect(Number(low.value)).toBeLessThan(50)
			expect(Number(high.value)).toBe(50)
			// Reset to 50/50 and press on the end side (at 60%): moves high alone.
			low.value = '50'
			high.value = '50'
			await press(host, { x: computeIntervalX(box.width, 60, dir), y })
			expect(Number(high.value)).toBeGreaterThan(50)
			expect(Number(low.value)).toBe(50)
		},
	)

	// Proves Unknown 1 and matrix row interval-13: pressing a disabled input's side moves neither input (clipped peer does not catch it).
	it.each(PRESS_DEVICES.flatMap((entry) => DIRECTIONS.map((dir) => ({ ...entry, dir }))))(
		'reaches nothing when pressing a disabled input side by $device in $dir',
		async ({ press, dir }) => {
			for (const text of [bootstrap, styles]) teardown.add(adoptSheet(text).release)
			for (const disabled of ['low', 'high'] as const) {
				const { root, host, low, high } = renderIntervalFixture({
					min: 0,
					max: 100,
					low: 20,
					high: 80,
					start: 20,
					end: 80,
					dir,
					disabled,
				})
				teardown.add(() => root.remove())
				const box = host.getBoundingClientRect()
				const y = box.height / 2
				const percent = disabled === 'low' ? 35 : 65
				await press(host, { x: computeIntervalX(box.width, percent, dir), y })
				expect(Number(low.value)).toBe(20)
				expect(Number(high.value)).toBe(80)
			}
		},
	)

	it('places the fill between both thumb centers across five value pairs in LTR and RTL', () => {
		for (const text of [bootstrap, styles]) teardown.add(adoptSheet(text).release)
		for (const dir of DIRECTIONS) {
			const { root, host } = renderIntervalFixture({ dir, width: 400 })
			teardown.add(() => root.remove())
			const width = host.getBoundingClientRect().width
			for (const [start, end] of FILL_PAIRS) {
				host.dataset.vnStart = String(start)
				host.dataset.vnEnd = String(end)
				const left = Number.parseFloat(readStyle(host, 'left', '::after'))
				const right = Number.parseFloat(readStyle(host, 'right', '::after'))
				const startInset = 8 + ((width - 16) * start) / 100
				const endInset = 8 + ((width - 16) * (100 - end)) / 100
				expect(left, `${dir} ${String(start)}..${String(end)}`).toBeCloseTo(
					dir === 'rtl' ? endInset : startInset,
					1,
				)
				expect(right, `${dir} ${String(start)}..${String(end)}`).toBeCloseTo(
					dir === 'rtl' ? startInset : endInset,
					1,
				)
			}
		}
	})

	it('gives the host and both range inputs 2.75rem block size under a coarse pointer', async () => {
		for (const text of [bootstrap, styles]) teardown.add(adoptSheet(text).release)
		const { root, host, low, high } = renderIntervalFixture()
		teardown.add(() => root.remove())
		await stageMedia({ pointer: 'coarse' })
		for (const element of [host, low, high]) expect(readStyle(element, 'height')).toBe('44px')
	})

	it('paints the fill in secondary color when either input is disabled and keeps system colors under forced colors', async () => {
		for (const text of [bootstrap, styles, themes]) teardown.add(adoptSheet(text).release)
		for (const look of CONTRAST_LOOKS) {
			const { root, host, low } = renderIntervalFixture({
				start: 20,
				end: 80,
				mode: look.mode,
				pack: look.pack,
			})
			teardown.add(() => root.remove())
			expect([
				look.name,
				matchesColor(
					readStyle(host, 'border-top-color', '::after'),
					readToken(host, '--bs-primary'),
				),
			]).toStrictEqual([look.name, true])
			low.disabled = true
			expect([
				look.name,
				matchesColor(
					readStyle(host, 'border-top-color', '::after'),
					readToken(host, '--bs-secondary-color'),
				),
			]).toStrictEqual([look.name, true])
			low.disabled = false
		}
		const { root, host, low } = renderIntervalFixture({ start: 20, end: 80 })
		teardown.add(() => root.remove())
		await stageMedia({ forced: true })
		expect(parseColor(readStyle(host, 'border-top-color', '::before'))).toEqual(
			parseCSSColor('CanvasText'),
		)
		expect(parseColor(readStyle(host, 'border-top-color', '::after'))).toEqual(
			parseCSSColor('Highlight'),
		)
		low.focus()
		expect(readStyle(low, 'outline-style')).toBe('solid')
		expect(parseColor(readStyle(low, 'outline-color'))).toEqual(parseCSSColor('Highlight'))
		expect(readStyle(low, 'clip-path')).toContain('inset(')
		low.disabled = true
		expect(parseColor(readStyle(host, 'border-top-color', '::after'))).toEqual(
			parseCSSColor('GrayText'),
		)
	})
})

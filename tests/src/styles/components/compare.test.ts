import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import themes from '../../../../dist/src/styles/themes/index.css?raw'
import partial from '../../../../src/styles/components/_compare.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import {
	adoptSheet,
	matchesColor,
	measureContrast,
	paintImage,
	parseCSSColor,
	pressKeys,
	readRing,
	readStyle,
	readToken,
	releaseMedia,
	render,
	stageMedia,
} from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { CONTRAST_LOOKS } from '../../../setupBrowser.js'
import { readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()
const NAMES = CLASS_NAMES.veneer.components.image.compare
// Two flat pictures of one size, whose colors tell which version stands at a point.
const [FIRST, SECOND] = ['0000ff', '00ff00'].map(
	(color) =>
		`data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='200' viewBox='0 0 400 200'%3E%3Crect width='400' height='200' fill='%23${color}'/%3E%3C/svg%3E`,
)
const COMPARE = `<div class="${NAMES.base} w-100"><img class="d-block w-100" src="${SECOND}" alt="After"><div class="${NAMES.pane}" data-vn-share="25"><img class="w-100 h-100 object-fit-cover object-position-start" src="${FIRST}" alt="Before"><span class="${NAMES.grip}"></span></div><input class="${NAMES.range}" type="range" min="0" max="100" value="25" aria-label="Share"></div>`

describe('image comparison components', () => {
	afterEach(() => teardown.destroy())

	it('names the frame and its parts and writes the comparison partial in one components block, beside a planted bootstrap control', () => {
		expect(NAMES).toStrictEqual({
			base: 'image-compare',
			grip: 'image-compare-grip',
			pane: 'image-compare-pane',
			range: 'image-compare-range',
		})
		const control = partial.replace('@layer components', '@layer bootstrap')
		expect(control).not.toBe(partial)
		const readings = [partial, control].map((text) => {
			const adopted = adoptSheet(text)
			try {
				return {
					blocks: readAtPlacement(adopted.sheet).filter(({ keyword }) => keyword === '@layer'),
					layers: [...new Set(readPlacement(adopted.sheet).map(({ layer }) => layer))],
					classes: [
						...new Set(
							readPlacement(adopted.sheet).flatMap(({ selector }) => selector.match(/\.[a-z-]+/gu)),
						),
					].toSorted(),
				}
			} finally {
				adopted.release()
			}
		})
		expect(readings).toEqual(
			['components', 'bootstrap'].map((name) => ({
				blocks: [{ keyword: '@layer', name, layer: undefined }],
				layers: [name],
				classes: [
					'.image-compare',
					'.image-compare-grip',
					'.image-compare-pane',
					'.image-compare-range',
				],
			})),
		)
	})

	it.each(CONTRAST_LOOKS)(
		'draws the first picture at the size of the frame up to the share, a divider at 3:1 or more on its edge, and a ring on the grip in focus, in $name',
		async (look) => {
			for (const text of [bootstrap, styles, themes]) teardown.add(adoptSheet(text).release)
			const pack = look.pack ? ' data-vn-theme="one-half"' : ''
			const fixture = render(
				`<div data-bs-theme="${look.mode}"${pack} class="bg-body text-body p-5">${COMPARE}</div>`,
			)
			teardown.add(() => fixture.remove())
			const frame = requireValue(fixture.querySelector<HTMLElement>(`.${NAMES.base}`))
			const pane = requireValue(frame.querySelector<HTMLElement>(`.${NAMES.pane}`))
			const grip = requireValue(frame.querySelector(`.${NAMES.grip}`))
			const range = requireValue(frame.querySelector('input'))
			await Promise.all([...frame.querySelectorAll('img')].map((picture) => picture.decode()))
			const box = frame.getBoundingClientRect()
			for (const share of [25, 0, 100, 60]) {
				pane.dataset.vnShare = String(share)
				const edge = pane.getBoundingClientRect()
				expect([edge.left, edge.height]).toStrictEqual([box.left, box.height])
				expect(edge.width).toBeCloseTo((box.width * share) / 100, 0)
				const mark = grip.getBoundingClientRect()
				expect(mark.left + mark.width / 2).toBeCloseTo(edge.right, 0)
				expect(mark.top + mark.height / 2).toBeCloseTo(box.top + box.height / 2, 0)
			}
			pane.removeAttribute('data-vn-share')
			expect(pane.getBoundingClientRect().width).toBeCloseTo(box.width / 2, 0)
			pane.dataset.vnShare = '60'
			const shot = requireValue(
				await paintImage(await page.screenshot({ element: frame, save: false })),
			)
			const scale = shot.canvas.width / box.width
			const [before, light, dark, after] = [-20, -2.5, 0, 20].map((offset) => {
				const { data } = shot.getImageData(
					Math.floor((box.width * 0.6 + offset) * scale),
					Math.floor(12 * scale),
					1,
					1,
				)
				return `rgb(${[...data.slice(0, 3)].join(', ')})`
			})
			expect([before, after]).toStrictEqual(['rgb(0, 0, 255)', 'rgb(0, 255, 0)'])
			expect(matchesColor(requireValue(light), readToken(frame, '--bs-body-bg'))).toBe(true)
			expect(matchesColor(requireValue(dark), readToken(frame, '--bs-body-color'))).toBe(true)
			expect(
				measureContrast(
					requireValue(parseCSSColor(requireValue(light))),
					requireValue(parseCSSColor(requireValue(dark))),
				),
			).toBeGreaterThanOrEqual(3)
			expect(readRing(range, grip)).toBeUndefined()
			range.focus()
			await pressKeys('{Shift}')
			expect(readRing(range, grip)).toBeDefined()
			expect(readStyle(range, 'outline-style')).toBe('none')
		},
		60_000,
	)

	it('stands the range over the whole frame with its thumb on the edge of the pane, so a press sets the share it points at', async () => {
		for (const text of [bootstrap, styles]) teardown.add(adoptSheet(text).release)
		const fixture = render(`<div class="p-5">${COMPARE}</div>`)
		teardown.add(() => fixture.remove())
		const frame = requireValue(fixture.querySelector<HTMLElement>(`.${NAMES.base}`))
		const range = requireValue(frame.querySelector('input'))
		await Promise.all([...frame.querySelectorAll('img')].map((picture) => picture.decode()))
		const box = frame.getBoundingClientRect()
		expect(range.getBoundingClientRect().height).toBe(box.height)
		for (const share of [2, 40, 75, 98])
			for (const y of [6, box.height - 6]) {
				range.value = '50'
				await userEvent.click(frame, { position: { x: (box.width * share) / 100, y } })
				expect(Math.abs(Number(range.value) - share)).toBeLessThanOrEqual(1)
			}
	}, 60_000)

	it('keeps the divider and the grip apart from both pictures under forced colors', async () => {
		teardown.add(() => releaseMedia())
		for (const text of [bootstrap, styles]) teardown.add(adoptSheet(text).release)
		const fixture = render(`<div data-bs-theme="light" class="bg-body p-5">${COMPARE}</div>`)
		teardown.add(() => fixture.remove())
		await stageMedia({ forced: true })
		const canvas = render('<span style="color: CanvasText; background: Canvas">Ink</span>')
		teardown.add(() => canvas.remove())
		const word = requireValue(canvas.querySelector('span'))
		const [ink, ground] = ['color', 'background-color'].map((name) => readStyle(word, name))
		const pane = requireValue(fixture.querySelector(`.${NAMES.pane}`))
		const grip = requireValue(fixture.querySelector(`.${NAMES.grip}`))
		expect([
			readStyle(pane, 'background-color', '::after'),
			readStyle(pane, 'border-left-color', '::after'),
			readStyle(grip, 'background-color'),
			readStyle(grip, 'border-top-color'),
		]).toStrictEqual([ink, ground, ground, ink])
	}, 60_000)
})

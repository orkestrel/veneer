import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import partial from '../../../../src/styles/components/_range.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import {
	adoptSheet,
	matchesColor,
	pressKeys,
	readShotPixel,
	readToken,
	render,
} from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()
const UPRIGHT = 'range-vertical'
// One of each control at a quarter of its span, in a frame 200 px tall.
const CONTROLS =
	'<div class="d-flex gap-3" style="height: 200px"><input type="range" class="form-range %class%" min="0" max="100" value="25" aria-label="Load"><progress class="%class%" max="100" value="25" aria-label="Route"></progress><meter class="%class%" min="0" max="100" value="25" aria-label="Weight"></meter></div>'

describe('range components', () => {
	afterEach(() => teardown.destroy())

	it('names the upright modifier and writes the range component partial in one components block, beside a planted bootstrap control', () => {
		expect(CLASS_NAMES.veneer.components.range).toEqual({ vertical: UPRIGHT })
		const control = partial.replace('@layer components', '@layer bootstrap')
		expect(control).not.toBe(partial)
		const readings = [partial, control].map((text) => {
			const adopted = adoptSheet(text)
			try {
				return {
					blocks: readAtPlacement(adopted.sheet),
					layers: [...new Set(readPlacement(adopted.sheet).map(({ layer }) => layer))],
				}
			} finally {
				adopted.release()
			}
		})
		expect(readings).toEqual(
			['components', 'bootstrap'].map((name) => ({
				blocks: [{ keyword: '@layer', name, layer: undefined }],
				layers: [name],
			})),
		)
	})

	it('stands a slider, a progress bar, and a meter upright at 8rem, and at the height of their frame with h-100, where the unclassed controls lie level', () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const [upright, filled, stock] = [UPRIGHT, `${UPRIGHT} h-100`, ''].map((classes) => {
			const fixture = render(CONTROLS.replaceAll('%class%', classes))
			teardown.add(() => fixture.remove())
			return [...fixture.querySelectorAll('input, progress, meter')].map((element) => {
				const box = element.getBoundingClientRect()
				return [box.width, box.height]
			})
		})
		expect(upright).toEqual([
			[24, 128],
			[16, 128],
			[16, 128],
		])
		expect(filled).toEqual([
			[24, 200],
			[16, 200],
			[16, 200],
		])
		expect(stock?.map(([width, height]) => Number(width) > Number(height))).toEqual([
			true,
			true,
			true,
		])
	})

	it('fills each upright control from its foot, centers the thumb over its track, and raises the value by the up arrow and by a press near the top', async () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(CONTROLS.replaceAll('%class%', `${UPRIGHT} h-100`))
		teardown.add(() => fixture.remove())
		const slider = requireValue(fixture.querySelector('input'))
		const primary = readToken(slider, '--bs-primary')
		const track = readToken(slider, '--bs-secondary-bg')
		// The thumb of 16 px stands a quarter up its travel of 184 px, 146 px under the top edge.
		const thumb = 146 / 200
		for (const [x, y, color] of [
			[6 / 24, thumb, primary],
			[18 / 24, thumb, primary],
			[12 / 24, 0.25, track],
			[12 / 24, 0.95, track],
		] as const)
			expect(matchesColor(await readShotPixel(slider, x, y), color)).toBe(true)
		for (const y of [0.25, thumb])
			for (const x of [1 / 24, 23 / 24])
				expect(matchesColor(await readShotPixel(slider, x, y), primary)).toBe(false)
		for (const name of ['progress', 'meter']) {
			const bar = requireValue(fixture.querySelector(name))
			const [foot, middle] = [
				await readShotPixel(bar, 0.5, 0.9),
				await readShotPixel(bar, 0.5, 0.5),
			]
			expect([name, matchesColor(middle, track), matchesColor(foot, track)]).toEqual([
				name,
				true,
				false,
			])
		}
		slider.focus()
		await pressKeys('{ArrowUp}')
		expect(slider.valueAsNumber).toBe(26)
		await pressKeys('{ArrowDown}{ArrowDown}')
		expect(slider.valueAsNumber).toBe(24)
		await page.elementLocator(slider).click({ position: { x: 12, y: 20 } })
		expect(slider.valueAsNumber).toBeGreaterThan(85)
	})
})

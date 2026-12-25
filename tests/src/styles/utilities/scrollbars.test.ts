import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import partial from '../../../../src/styles/utilities/_scrollbars.scss?inline'
import { createTeardown, requireValue, waitForDelay } from '@orkestrel/test'
import { adoptSheet, readStyle, releaseTouch, render, sendTouch } from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { flattenRules, readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()

describe('scrollbar utilities', () => {
	afterEach(() => teardown.destroy())

	it('names the two classes and writes the scrollbars utility partial in one utilities block, beside a planted bootstrap control', () => {
		expect(CLASS_NAMES.veneer.utilities.scrollbar).toStrictEqual({
			width: { thin: 'scrollbar-width-thin' },
			gutter: { stable: 'scrollbar-gutter-stable' },
		})
		const control = partial.replace('@layer utilities', '@layer bootstrap')
		expect(control).not.toBe(partial)
		const readings = [partial, control].map((text) => {
			const adopted = adoptSheet(text)
			try {
				return {
					blocks: readAtPlacement(adopted.sheet),
					layers: [...new Set(readPlacement(adopted.sheet).map(({ layer }) => layer))],
					rules: flattenRules(adopted.sheet).map(({ selector, declarations }) => [
						selector,
						declarations.map(({ property, value }) => `${property}: ${value}`),
					]),
				}
			} finally {
				adopted.release()
			}
		})
		expect(readings).toEqual(
			['utilities', 'bootstrap'].map((name) => ({
				blocks: [{ keyword: '@layer', name, layer: undefined }],
				layers: [name],
				rules: [
					['.scrollbar-width-thin', ['scrollbar-width: thin']],
					['.scrollbar-gutter-stable', ['scrollbar-gutter: stable']],
				],
			})),
		)
	})

	it('narrows the scrollbar of a region with scrollbar-width-thin, and holds the width of a content that grows past its region with scrollbar-gutter-stable, beside a plain region', () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			['', 'scrollbar-width-thin', 'scrollbar-gutter-stable']
				.map(
					(name) =>
						`<div class="overflow-auto ${name}" style="inline-size: 200px; block-size: 100px"><div>Log</div></div>`,
				)
				.join(''),
		)
		teardown.add(() => fixture.remove())
		const regions = [...fixture.children].map((region) => requireValue(region))
		const readings = ['20px', '400px'].map((height) =>
			regions.map((region) => {
				const content = requireValue(region.firstElementChild)
				if (!(content instanceof HTMLElement)) throw new Error('Missing content')
				content.style.blockSize = height
				return 200 - region.clientWidth
			}),
		)
		const [short, tall] = readings
		if (!short || !tall) throw new Error('Missing reading')
		const bar = requireValue(tall[0])
		expect(regions.map((region) => readStyle(region, 'scrollbar-width'))).toStrictEqual([
			'auto',
			'thin',
			'auto',
		])
		expect(regions.map((region) => readStyle(region, 'scrollbar-gutter'))).toStrictEqual([
			'auto',
			'auto',
			'stable',
		])
		const gutter = requireValue(tall[2])
		// A plain region gives up the place of its scrollbar only when its content grows past it.
		expect(short).toStrictEqual([0, 0, gutter])
		expect(gutter).toBeGreaterThan(0)
		// A run with PLAYWRIGHT_SCROLLBARS=classic draws the scrollbars; any other run hides them, so
		// both bars measure zero and each comparison reads false.
		const drawn = bar > 0
		expect(gutter === bar).toBe(drawn)
		expect(requireValue(tall[1]) > 0).toBe(drawn)
		expect(requireValue(tall[1]) < bar).toBe(drawn)
	})

	it('holds a steep swipe over a region that scrolls both ways to one axis with no class, where a region that frees the axes drifts', async () => {
		const adopted = adoptSheet(bootstrap)
		teardown.add(() => adopted.release())
		teardown.add(() => releaseTouch())
		const readings = []
		for (const lock of ['auto', 'none']) {
			const fixture = render(
				`<div class="overflow-auto" style="inline-size: 300px; block-size: 300px"><div style="inline-size: 2000px; block-size: 2000px"></div></div>`,
			)
			teardown.add(() => fixture.remove())
			const region = requireValue(fixture.querySelector<HTMLElement>('.overflow-auto'))
			region.style.setProperty('scroll-axis-lock', lock)
			await sendTouch('touchStart', region, { x: 200, y: 250 })
			for (const step of [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1])
				await sendTouch('touchMove', region, { x: 200 - 40 * step, y: 250 - 120 * step })
			await sendTouch('touchEnd')
			// The browser reports no end of a swipe that moved nothing on one axis.
			await waitForDelay(200)
			readings.push([region.scrollLeft > 0, region.scrollTop > 0])
			fixture.remove()
		}
		expect(readings).toStrictEqual([
			[false, true],
			[true, true],
		])
	})
})

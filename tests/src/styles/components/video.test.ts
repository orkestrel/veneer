import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import themes from '../../../../dist/src/styles/themes/index.css?raw'
import partial from '../../../../src/styles/components/_video.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import {
	adoptSheet,
	parseColor,
	readContrast,
	readStyle,
	releaseMedia,
	render,
	stageMedia,
} from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { CONTRAST_LOOKS, readLineBoxes } from '../../../setupBrowser.js'
import { readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()
const CAPTION = CLASS_NAMES.veneer.components.video.caption
const FRAME = `<div class="ratio ratio-16x9"><video></video><div class="${CAPTION}"><p>The truck reverses to Dock 4,\nand the driver opens the doors.</p></div></div>`

describe('video components', () => {
	afterEach(() => teardown.destroy())

	it('names the caption and writes the video component partial in one components block, beside a planted bootstrap control', () => {
		expect(CAPTION).toBe('video-caption')
		const control = partial.replace('@layer components', '@layer bootstrap')
		expect(control).not.toBe(partial)
		const readings = [partial, control].map((text) => {
			const adopted = adoptSheet(text)
			try {
				const placements = readPlacement(adopted.sheet)
				return {
					blocks: readAtPlacement(adopted.sheet),
					layers: [...new Set(placements.map(({ layer }) => layer))],
					classes: [
						...new Set(placements.flatMap(({ selector }) => selector.match(/\.[a-z-]+/gu))),
					],
				}
			} finally {
				adopted.release()
			}
		})
		expect(readings).toEqual(
			['components', 'bootstrap'].map((name) => ({
				blocks: [{ keyword: '@layer', name, layer: undefined }],
				layers: [name],
				classes: ['.video-caption'],
			})),
		)
	})

	it.each(CONTRAST_LOOKS)(
		'sizes the text by the frame, keeps it at the foot on a solid backing over 4.5:1, and lets a press through to the video, in $name',
		async (look) => {
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const { innerWidth, innerHeight } = window
			teardown.add(() => page.viewport(innerWidth, innerHeight))
			const pack = look.pack ? ' data-vn-theme="one-half"' : ''
			const fixture = render(`<div data-bs-theme="${look.mode}"${pack}>${FRAME}</div>`)
			teardown.add(() => fixture.remove())
			const frame = requireValue(fixture.querySelector<HTMLElement>('.ratio'))
			const text = requireValue(frame.querySelector('p'))
			const sizes = []
			for (const width of [320, 390, 1280]) {
				await page.viewport(width, 900)
				const outer = frame.getBoundingClientRect()
				const inner = text.getBoundingClientRect()
				expect(inner.left).toBeGreaterThan(outer.left)
				expect(inner.right).toBeLessThan(outer.right)
				expect(outer.bottom - inner.bottom).toBeGreaterThanOrEqual(8)
				expect(inner.top).toBeGreaterThan(outer.top + outer.height / 2)
				// The author's line break stands, and the backing reaches past the words.
				expect(readLineBoxes(text)).toHaveLength(2)
				expect(readLineBoxes(text).every(({ left }) => left > inner.left)).toBe(true)
				expect(readContrast(text)).toBeGreaterThanOrEqual(4.5)
				expect(
					document.elementFromPoint((inner.left + inner.right) / 2, inner.top + 4)?.tagName,
				).toBe('VIDEO')
				sizes.push(Number.parseFloat(readStyle(text, 'font-size')))
			}
			const [narrow = 0, phone = 0, wide = 0] = sizes
			expect(narrow).toBe(14)
			expect(phone).toBeGreaterThan(narrow)
			expect(wide).toBe(32)
		},
	)

	it('leaves the safe area of a phone free, and keeps the backing apart from the text under forced colors', async () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		// This Chromium has no inset to stage, so the padding is read from the partial.
		const padding = /padding:([^;]+);/u.exec(partial)?.[1]
		for (const side of ['right', 'bottom', 'left'])
			expect(padding).toContain(`env(safe-area-inset-${side})`)
		const fixture = render(FRAME)
		teardown.add(() => fixture.remove())
		const text = requireValue(fixture.querySelector('p'))
		await stageMedia({ forced: true })
		teardown.add(() => releaseMedia())
		expect(parseColor(readStyle(text, 'color'))).not.toStrictEqual(
			parseColor(readStyle(text, 'background-color')),
		)
	})
})

import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import themes from '../../../../dist/src/styles/themes/index.css?raw'
import partial from '../../../../src/styles/components/_swatch.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import {
	adoptSheet,
	measureContrast,
	paintImage,
	parseCSSColor,
	pressKeys,
	readPixels,
	readStyle,
	releaseMedia,
	render,
	stageMedia,
} from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { CONTRAST_LOOKS } from '../../../setupBrowser.js'
import { THEME_KEYS, readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()
const NAME = CLASS_NAMES.veneer.components.form.swatch
const FILLS = THEME_KEYS.flatMap((key) => [
	`text-bg-${key}`,
	`bg-${key}-subtle text-${key}-emphasis`,
])

describe('swatch components', () => {
	afterEach(() => teardown.destroy())

	it('names the swatch and writes the swatch component partial in one components block, beside a planted bootstrap control', () => {
		expect(NAME).toBe('form-swatch')
		const control = partial.replace('@layer components', '@layer bootstrap')
		expect(control).not.toBe(partial)
		const readings = [partial, control].map((text) => {
			const adopted = adoptSheet(text)
			try {
				return {
					blocks: readAtPlacement(adopted.sheet),
					layers: [...new Set(readPlacement(adopted.sheet).map(({ layer }) => layer))],
					classes: [
						...new Set(
							readPlacement(adopted.sheet).flatMap(({ selector }) => selector.match(/\.[a-z-]+/gu)),
						),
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
				classes: ['.form-swatch'],
			})),
		)
	})

	it.each(CONTRAST_LOOKS)(
		'draws a radio as a tile in its fill, shows its check at 3:1 or more over each of 16 fills, and none while unchecked, in $name',
		async (look) => {
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const pack = look.pack ? ' data-vn-theme="one-half"' : ''
			const fixture = render(
				`<div data-bs-theme="${look.mode}"${pack} class="bg-body text-body p-3 d-flex flex-wrap gap-2">${FILLS.map((fill) => `<input type="radio" class="${NAME} ${fill}" aria-label="${fill}" checked>`).join('')}</div>`,
			)
			teardown.add(() => fixture.remove())
			const tiles = [...fixture.querySelectorAll('input')]
			expect(tiles).toHaveLength(16)
			for (const tile of tiles) {
				const box = tile.getBoundingClientRect()
				expect([box.width, box.height]).toStrictEqual([40, 40])
				const readings = []
				for (const checked of [true, false]) {
					tile.checked = checked
					const shot = requireValue(
						await paintImage(await page.screenshot({ element: tile, save: false })),
					)
					const { data } = shot.getImageData(6, 6, 28, 28)
					const fill = requireValue(parseCSSColor(readStyle(tile, 'background-color')))
					readings.push(
						Math.max(
							...Array.from({ length: 28 * 28 }, (_, at) => at * 4).map((at) =>
								measureContrast(
									requireValue(parseCSSColor(`rgb(${data[at]}, ${data[at + 1]}, ${data[at + 2]})`)),
									fill,
								),
							),
						),
					)
				}
				const [checked, unchecked] = readings
				if (checked === undefined || unchecked === undefined) throw new Error('Missing reading')
				expect({
					tile: tile.className,
					checked: checked >= 3,
					unchecked: unchecked < 1.05,
				}).toEqual({
					tile: tile.className,
					checked: true,
					unchecked: true,
				})
			}
		},
		60_000,
	)

	it('moves the choice and its ring with the arrow keys and dims a disabled tile', async () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			`<div data-bs-theme="light">${FILLS.slice(0, 3)
				.map(
					(fill) => `<input type="radio" name="tile" class="${NAME} ${fill}" aria-label="${fill}">`,
				)
				.join('')}</div>`,
		)
		teardown.add(() => fixture.remove())
		const tiles = [...fixture.querySelectorAll('input')]
		requireValue(tiles[0]).focus()
		await pressKeys(' {ArrowRight}')
		expect(tiles.map((tile) => tile.checked)).toStrictEqual([false, true, false])
		expect(tiles.map((tile) => readStyle(tile, 'box-shadow') !== 'none')).toStrictEqual([
			false,
			true,
			false,
		])
		requireValue(tiles[2]).disabled = true
		expect(tiles.map((tile) => readPixels(tile, 'opacity'))).toStrictEqual([1, 1, 0.5])
	})

	it('keeps its color and its check under forced colors, because the color is its content, and takes a system edge', async () => {
		teardown.add(() => releaseMedia())
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			`<div data-bs-theme="light"><input type="radio" class="${NAME} text-bg-primary" aria-label="Blue" checked><span style="color: CanvasText">Ink</span></div>`,
		)
		teardown.add(() => fixture.remove())
		const tile = requireValue(fixture.querySelector('input'))
		const rest = ['background-color', 'color'].map((name) => readStyle(tile, name))
		await stageMedia({ forced: true })
		expect(['background-color', 'color'].map((name) => readStyle(tile, name))).toStrictEqual(rest)
		expect(readStyle(tile, 'border-top-color')).toBe(
			readStyle(requireValue(fixture.querySelector('span')), 'color'),
		)
	})
})

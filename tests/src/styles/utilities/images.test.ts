import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import partial from '../../../../src/styles/utilities/_images.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import { adoptSheet, paintImage, readStyle, render } from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { flattenRules, readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()
// Four bands of one color each: red, green, blue, and white, side by side or one under another.
const BANDS = ['ff0000', '00ff00', '0000ff', 'ffffff']
const [WIDE, TALL] = [true, false].map(
	(wide) =>
		`data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='${wide ? 400 : 100}' height='${wide ? 100 : 400}'%3E${BANDS.map(
			(fill, index) =>
				`%3Crect ${wide ? 'x' : 'y'}='${index * 100}' width='100' height='100' fill='%23${fill}'/%3E`,
		).join('')}%3C/svg%3E`,
)
// A raster of two pixels, one black and one white.
const RASTER =
	'data:image/bmp;base64,Qk1GAAAAAAAAADYAAAAoAAAAAgAAAAEAAAABABgAAAAAABAAAAATCwAAEwsAAAAAAAAAAAAAAAAA////AAAAAAAAAAAAAA=='

describe('image utilities', () => {
	afterEach(() => teardown.destroy())

	it('names each class and writes the image utility partial in one utilities block, beside a planted bootstrap control', () => {
		expect(CLASS_NAMES.veneer.utilities.object.position).toStrictEqual({
			top: 'object-position-top',
			end: 'object-position-end',
			bottom: 'object-position-bottom',
			start: 'object-position-start',
		})
		expect(CLASS_NAMES.veneer.utilities.image.rendering).toStrictEqual({
			pixelated: 'image-rendering-pixelated',
		})
		const control = partial.replace('@layer utilities', '@layer bootstrap')
		expect(control).not.toBe(partial)
		const readings = [partial, control].map((text) => {
			const adopted = adoptSheet(text)
			try {
				return {
					blocks: readAtPlacement(adopted.sheet),
					layers: [...new Set(readPlacement(adopted.sheet).map(({ layer }) => layer))],
					declarations: flattenRules(adopted.sheet).map(({ selector, declarations }) => [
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
				declarations: [
					['.object-position-top', ['object-position: center top']],
					['.object-position-end', ['object-position: right center']],
					['.object-position-bottom', ['object-position: center bottom']],
					['.object-position-start', ['object-position: left center']],
					['.image-rendering-pixelated', ['image-rendering: pixelated']],
				],
			})),
		)
	})

	it.each([
		['object-position-start', WIDE, 'ff0000'],
		['object-position-end', WIDE, 'ffffff'],
		['object-position-top', TALL, 'ff0000'],
		['object-position-bottom', TALL, 'ffffff'],
	])(
		'keeps the edge that %s names in a square frame, where a picture without the class keeps its center',
		async (name, source, color) => {
			for (const text of [bootstrap, styles]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const fixture = render(
				`<div class="w-25">${[name, ''].map((point) => `<div class="ratio ratio-1x1"><img class="object-fit-cover ${point}" src="${source}" alt=""></div>`).join('')}</div>`,
			)
			teardown.add(() => fixture.remove())
			const pictures = [...fixture.querySelectorAll('img')]
			await Promise.all(pictures.map((picture) => picture.decode()))
			const colors = await Promise.all(
				pictures.map(async (picture) => {
					const shot = requireValue(
						await paintImage(await page.screenshot({ element: picture, save: false })),
					)
					const { width, height } = shot.canvas
					const [red, green, blue] = shot.getImageData(width / 2 + 8, height / 2 + 8, 1, 1).data
					return [red, green, blue]
						.map((channel) => requireValue(channel).toString(16).padStart(2, '0'))
						.join('')
				}),
			)
			expect(colors).toStrictEqual([color, '0000ff'])
		},
	)

	it('enlarges a raster in hard squares with image-rendering-pixelated, where a picture without the class blends them', async () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			['image-rendering-pixelated', '']
				.map(
					(name) => `<img class="d-block ${name}" src="${RASTER}" width="80" height="40" alt="">`,
				)
				.join(''),
		)
		teardown.add(() => fixture.remove())
		const pictures = [...fixture.querySelectorAll('img')]
		await Promise.all(pictures.map((picture) => picture.decode()))
		const inks = []
		for (const picture of pictures) {
			const shot = requireValue(
				await paintImage(await page.screenshot({ element: picture, save: false })),
			)
			const { width, height } = shot.canvas
			// The outer pixels can blend with the page, so the reading keeps the inside of the picture.
			const strip = shot.getImageData(2, Math.round(height / 2), width - 4, 1)
			inks.push(new Set(new Uint32Array(strip.data.buffer)).size)
		}
		expect(pictures.map((picture) => readStyle(picture, 'image-rendering'))).toStrictEqual([
			'pixelated',
			'auto',
		])
		expect(inks[0]).toBe(2)
		expect(inks[1]).toBeGreaterThan(8)
	})
})

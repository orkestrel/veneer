import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import themes from '../../../../dist/src/styles/themes/index.css?raw'
import partial from '../../../../src/styles/components/_button.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import { adoptSheet, readPixels, readStyle, render } from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()
const SIZES = ['btn-xs', 'btn-sm', '', 'btn-lg', 'btn-xl']
const LOOKS = [
	{ name: 'the default pack in light', pack: 'default', mode: 'light' },
	{ name: 'the default pack in dark', pack: 'default', mode: 'dark' },
	{ name: 'One Half in light', pack: 'one-half', mode: 'light' },
	{ name: 'One Half in dark', pack: 'one-half', mode: 'dark' },
] as const

describe('button components', () => {
	afterEach(() => teardown.destroy())

	it('names the two outer sizes and writes the button component partial in one components block, beside a planted bootstrap control', () => {
		expect(CLASS_NAMES.veneer.components.btn.xs).toBe('btn-xs')
		expect(CLASS_NAMES.veneer.components.btn.xl).toBe('btn-xl')
		const control = partial.replace('@layer components', '@layer bootstrap')
		expect(control).not.toBe(partial)
		const readings = [partial, control].map((text) => {
			const adopted = adoptSheet(text)
			try {
				return {
					blocks: readAtPlacement(adopted.sheet),
					layers: [...new Set(readPlacement(adopted.sheet).map(({ layer }) => layer))],
					selectors: [...new Set(readPlacement(adopted.sheet).map(({ selector }) => selector))],
				}
			} finally {
				adopted.release()
			}
		})
		expect(readings).toEqual(
			['components', 'bootstrap'].map((name) => ({
				blocks: [{ keyword: '@layer', name, layer: undefined }],
				layers: [name],
				selectors: ['.btn-xs', '.btn-xl'],
			})),
		)
	})

	it.each(LOOKS)(
		'continues the padding, text, and height steps of btn-sm and btn-lg at both ends and never takes a smaller corner than its neighbor, in $name',
		({ pack, mode }) => {
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const fixture = render(
				`<div data-vn-theme="${pack}" data-bs-theme="${mode}">${SIZES.map((size) => `<button type="button" class="btn btn-body ${size}">Book</button>`).join('')}</div>`,
			)
			teardown.add(() => fixture.remove())
			const buttons = [...fixture.querySelectorAll('button')]
			expect(
				buttons.map((button) =>
					['padding-top', 'padding-left', 'font-size'].map((property) =>
						readPixels(button, property),
					),
				),
			).toEqual([
				[2, 4, 12],
				[4, 8, 14],
				[6, 12, 16],
				[8, 16, 20],
				[10, 20, 24],
			])
			expect(buttons.map((button) => button.getBoundingClientRect().height)).toEqual([
				24, 31, 38, 48, 58,
			])
			const corners = buttons.map((button) => readPixels(button, 'border-top-left-radius'))
			expect(corners).toEqual(corners.toSorted((first, second) => first - second))
			expect(corners[0]).toBe(corners[1])
			expect(requireValue(corners[4])).toBeGreaterThan(requireValue(corners[3]))
			// The size classes set geometry alone, so every size wears one paint.
			expect(new Set(buttons.map((button) => readStyle(button, 'background-color'))).size).toBe(1)
		},
	)
})

import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import themes from '../../../../dist/src/styles/themes/index.css?raw'
import onehalf from '../../../../dist/src/onehalf/index.css?raw'
import partial from '../../../../src/styles/components/_button.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import { adoptSheet, readPixels, readStyle, render } from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()
const SIZES = ['btn-xs', 'btn-sm', '', 'btn-lg', 'btn-xl']
const LOOKS = [
	{ name: 'the default pack in light', pack: 'default', mode: 'light' },
	{ name: 'the default pack in dark', pack: 'default', mode: 'dark' },
	{ name: 'One Half in light', pack: 'onehalf', mode: 'light' },
	{ name: 'One Half in dark', pack: 'onehalf', mode: 'dark' },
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
				selectors: ['.btn-xs', '.btn-xl', '.btn-icon', '.btn-icon > span:not([class])'],
			})),
		)
	})

	it('hides the word of a btn-icon button in the components layer, and keeps it in the name of the button', () => {
		expect(CLASS_NAMES.veneer.components.btn.icon).toBe('btn-icon')
		for (const text of [bootstrap, styles, themes]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const icon = '<svg width="16" height="16" aria-hidden="true"></svg>'
		const fixture = render(
			`<div class="d-flex align-items-start gap-2"><button type="button" class="btn btn-body btn-icon d-inline-flex align-items-center gap-2">${icon}<span>Print the label</span></button><button type="button" class="btn btn-body btn-icon d-inline-flex align-items-center gap-2">${icon}</button><button type="button" class="btn btn-body d-inline-flex align-items-center gap-2">${icon}<span>Send</span></button><button type="button" class="btn btn-body btn-icon d-inline-flex align-items-center gap-2" aria-label="Alerts">${icon}<span class="badge">4</span></button></div>`,
		)
		teardown.add(() => fixture.remove())
		const [hidden, bare, shown, badge] = [...fixture.querySelectorAll('button')].map((button) => ({
			button,
			word: button.querySelector('span'),
		}))
		const word = requireValue(hidden?.word)
		const button = requireValue(hidden?.button)
		expect(
			['position', 'width', 'height', 'clip-path', 'overflow'].map((property) =>
				readStyle(word, property),
			),
		).toEqual(['absolute', '1px', '1px', 'inset(50%)', 'hidden'])
		expect(page.getByRole('button', { name: 'Print the label', exact: true }).element()).toBe(
			button,
		)
		expect(readPixels(button, 'padding-left')).toBe(8)
		expect(button.getBoundingClientRect().height).toBe(
			requireValue(shown?.button).getBoundingClientRect().height,
		)
		expect(button.getBoundingClientRect().height).toBe(button.getBoundingClientRect().width)
		expect(readStyle(requireValue(badge?.word), 'position')).toBe('relative')
		// The button is as wide as one that holds no word at all.
		expect(button.getBoundingClientRect().width).toBe(
			requireValue(bare?.button).getBoundingClientRect().width,
		)
		expect(readStyle(requireValue(shown?.word), 'position')).toBe('static')
	})

	it.each(LOOKS)(
		'continues the padding, text, and height steps of btn-sm and btn-lg at both ends and never takes a smaller corner than its neighbor, in $name',
		({ pack, mode }) => {
			for (const text of [bootstrap, styles, themes, onehalf]) {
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

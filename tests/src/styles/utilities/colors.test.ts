import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import themes from '../../../../dist/src/styles/themes/index.css?raw'
import onehalf from '../../../../dist/src/onehalf/index.css?raw'
import partial from '../../../../src/styles/utilities/_colors.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import { adoptSheet, matchesColor, readContrast, readStyle, render } from '@orkestrel/test/browser'
import { afterEach, describe, expect, it } from 'vitest'
import { readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()
// Bootstrap's own compile of a `purple` theme color gives the default pack's values; the One Half
// values are its palette's purple, moved by the pack's bars.
const LOOKS = [
	{
		name: 'the default pack in light',
		pack: 'default',
		mode: 'light',
		emphasis: '#2c1a4d',
		subtle: '#e2d9f3',
		border: '#c5b3e6',
		page: '#f8f9fa',
	},
	{
		name: 'the default pack in dark',
		pack: 'default',
		mode: 'dark',
		emphasis: '#a98eda',
		subtle: '#160d27',
		border: '#432874',
		page: '#1c1f23',
	},
	{
		name: 'One Half in light',
		pack: 'onehalf',
		mode: 'light',
		emphasis: '#9e249c',
		subtle: '#e9d0e9',
		border: '#d8a5d8',
		page: '#f0f0f0',
	},
	{
		name: 'One Half in dark',
		pack: 'onehalf',
		mode: 'dark',
		emphasis: '#d49ae6',
		subtle: '#483b56',
		border: '#79538a',
		page: '#22252c',
	},
] as const
const PROPERTIES = ['color', 'background-color', 'border-top-color']
// The icon tile that composes the three purple classes, and the page behind a card.
const TILE =
	'<span class="rounded-3 border bg-purple-subtle border-purple-subtle text-purple-emphasis d-inline-flex p-2 lh-1 fs-5">4</span>'
const PAGE = '<div class="bg-page">Berth</div>'

describe('color utilities', () => {
	afterEach(() => teardown.destroy())

	it('writes the color utility partial in one utilities block, important throughout, beside a planted bootstrap control', () => {
		const control = partial.replace('@layer utilities', '@layer bootstrap')
		expect(control).not.toBe(partial)
		const readings = [partial, control].map((text) => {
			const adopted = adoptSheet(text)
			try {
				const placed = readPlacement(adopted.sheet)
				return {
					blocks: readAtPlacement(adopted.sheet),
					layers: [...new Set(placed.map(({ layer }) => layer))],
					selectors: [...new Set(placed.map(({ selector }) => selector))],
					plain: placed.filter(({ important }) => !important),
				}
			} finally {
				adopted.release()
			}
		})
		expect(readings).toEqual(
			['utilities', 'bootstrap'].map((name) => ({
				blocks: [{ keyword: '@layer', name, layer: undefined }],
				layers: [name],
				selectors: [
					'.bg-page',
					'.bg-purple-subtle',
					'.border-purple-subtle',
					'.text-purple-emphasis',
				],
				plain: [],
			})),
		)
	})

	it.each(LOOKS)(
		"paints bg-page in the pack's page color, and an icon tile of bg-purple-subtle, border-purple-subtle, and text-purple-emphasis in its purple at 4.5:1, in $name",
		(look) => {
			for (const text of [bootstrap, styles, themes, onehalf]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const fixture = render(
				`<div data-vn-theme="${look.pack}" data-bs-theme="${look.mode}">${TILE}${PAGE}</div>`,
			)
			teardown.add(() => fixture.remove())
			const tile = requireValue(fixture.querySelector('span'))
			const page = requireValue(fixture.querySelector('.bg-page'))
			expect(
				[look.emphasis, look.subtle, look.border].map((color, index) =>
					matchesColor(readStyle(tile, requireValue(PROPERTIES[index])), color),
				),
			).toEqual([true, true, true])
			expect(matchesColor(readStyle(page, 'background-color'), look.page)).toBe(true)
			expect(readContrast(tile)).toBeGreaterThanOrEqual(4.5)
		},
	)

	it.each(['light', 'dark'] as const)(
		'paints every color class with the styles sheet alone as the default pack paints it, in %s',
		(mode) => {
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const fixture = render(
				`<div data-bs-theme="${mode}">${TILE}${PAGE}</div><div data-vn-theme="default" data-bs-theme="${mode}">${TILE}${PAGE}</div>`,
			)
			teardown.add(() => fixture.remove())
			const [bare, packed] = Array.from(fixture.children, (scope) =>
				Array.from(scope.children, (element) =>
					PROPERTIES.map((property) => readStyle(element, property)),
				),
			)
			expect(bare).toHaveLength(2)
			expect(bare).toEqual(packed)
		},
	)
})

import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import themes from '../../../../dist/src/styles/themes/index.css?raw'
import partial from '../../../../src/styles/components/_callout.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import {
	adoptSheet,
	matchesColor,
	measureContrast,
	parseCSSColor,
	readContrast,
	readPixels,
	readStyle,
	readToken,
	render,
} from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { CONTRAST_LOOKS } from '../../../setupBrowser.js'
import { THEME_KEYS, readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()
const NAMES = CLASS_NAMES.veneer.components.callout

describe('callout components', () => {
	afterEach(() => teardown.destroy())

	it('names the callout and its eight roles and writes the callout component partial in one components block, beside a planted bootstrap control', () => {
		expect(NAMES).toStrictEqual({
			base: 'callout',
			...Object.fromEntries(THEME_KEYS.map((key) => [key, `callout-${key}`])),
		})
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
				selectors: ['.callout', ...THEME_KEYS.map((key) => `.callout-${key}`)],
			})),
		)
	})

	it.each(CONTRAST_LOOKS)(
		'draws one start edge in the fill of each role, and in the emphasis ink at 3:1 or more for light and dark, on the tertiary surface, and reads the label and the text at 4.5:1 or more, in $name',
		(look) => {
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const pack = look.pack ? ' data-vn-theme="one-half"' : ''
			const fixture = render(
				`<div data-bs-theme="${look.mode}"${pack} class="bg-body text-body"><div class="${NAMES.base}">Plain</div>${THEME_KEYS.map((key) => `<div class="${NAMES.base} callout-${key}"><p class="text-${key}-emphasis">Note</p><p>Print the waybill.</p></div>`).join('')}</div>`,
			)
			teardown.add(() => fixture.remove())
			const plain = requireValue(fixture.querySelector(`.${NAMES.base}`))
			// Control: a callout that names no role draws its edge in the neutral border color.
			expect(
				matchesColor(
					readStyle(plain, 'border-inline-start-color'),
					readToken(plain, '--bs-border-color'),
				),
			).toBe(true)
			for (const key of THEME_KEYS) {
				const callout = requireValue(fixture.querySelector(`.callout-${key}`))
				const surface = readStyle(callout, 'background-color')
				const edge = readStyle(callout, 'border-inline-start-color')
				expect(matchesColor(surface, readToken(callout, '--bs-tertiary-bg'))).toBe(true)
				const neutral = key === 'light' || key === 'dark'
				expect(
					matchesColor(edge, readToken(callout, `--bs-${key}${neutral ? '-text-emphasis' : ''}`)),
				).toBe(true)
				expect(
					['left', 'top', 'right', 'bottom'].map((side) =>
						readPixels(callout, `border-${side}-width`),
					),
				).toEqual([4, 0, 0, 0])
				expect(
					measureContrast(requireValue(parseCSSColor(edge)), requireValue(parseCSSColor(surface))),
				).toBeGreaterThanOrEqual(neutral ? 3 : 1.5)
				for (const text of callout.children) expect(readContrast(text)).toBeGreaterThanOrEqual(4.5)
			}
		},
	)
})

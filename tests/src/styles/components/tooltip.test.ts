import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import themes from '../../../../dist/src/styles/themes/index.css?raw'
import partial from '../../../../src/styles/components/_tooltip.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import { adoptSheet, readContrast, readStyle, readToken, render } from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { CONTRAST_LOOKS } from '../../../setupBrowser.js'
import { THEME_KEYS, readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()
// A tooltip as the engine renders it over its trigger, with the class under test in the slot.
const PANEL =
	'<div class="tooltip bs-tooltip-auto show %class%" data-popper-placement="top" role="tooltip"><div class="tooltip-arrow"></div><div class="tooltip-inner">Held at customs</div></div>'
const PARTS = Object.freeze(['.tooltip', '.tooltip-arrow', '.tooltip-inner'])

describe('tooltip components', () => {
	afterEach(() => teardown.destroy())

	it('writes the tooltip component partial in one components block, beside a planted bootstrap control', () => {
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
		const selectors = THEME_KEYS.map((key) => `.tooltip-${key}`)
		expect(readings).toEqual([
			{
				blocks: [{ keyword: '@layer', name: 'components', layer: undefined }],
				layers: ['components'],
				selectors,
			},
			{
				blocks: [{ keyword: '@layer', name: 'bootstrap', layer: undefined }],
				layers: ['bootstrap'],
				selectors,
			},
		])
	})

	it.each(CONTRAST_LOOKS)(
		'reads the text of every role at 4.5:1 or more on an opaque fill that the arrow shares, in $name',
		(look) => {
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const pack = look.pack ? ' data-vn-theme="one-half"' : ''
			const fixture = render(
				`<div data-bs-theme="${look.mode}"${pack} class="bg-body text-body">${THEME_KEYS.map((key) => PANEL.replace('%class%', `tooltip-${key}`)).join('')}</div>`,
			)
			teardown.add(() => fixture.remove())
			for (const key of THEME_KEYS) {
				const panel = requireValue(fixture.querySelector(`.tooltip-${key}`))
				const inner = requireValue(panel.querySelector('.tooltip-inner'))
				const arrow = requireValue(panel.querySelector('.tooltip-arrow'))
				expect(
					{
						arrow: readStyle(arrow, 'border-top-color', '::before'),
						opacity: readStyle(panel, 'opacity'),
						token: readToken(panel, '--bs-tooltip-bg'),
					},
					`${look.name} ${key}`,
				).toEqual({
					arrow: readStyle(inner, 'background-color'),
					opacity: '1',
					token: readToken(panel, `--bs-${key}-bg-subtle`),
				})
				expect(readContrast(inner), `${look.name} ${key}`).toBeGreaterThanOrEqual(4.5)
			}
		},
	)

	it.each(['light', 'dark'])(
		"leaves the stock tooltip every value of Bootstrap's in %s but the named color scheme, beside a role class that changes some (P3)",
		(mode) => {
			const readings = [[bootstrap], [bootstrap, styles]].map((texts) => {
				const sheets = texts.map((text) => adoptSheet(text))
				const fixture = render(
					`<div data-bs-theme="${mode}">${PANEL.replace('%class%', '')}${PANEL.replace('%class%', CLASS_NAMES.veneer.components.tooltip.danger)}</div>`,
				)
				try {
					return Array.from(fixture.querySelectorAll('.tooltip'), (panel) =>
						PARTS.flatMap((selector) => {
							const part = panel.matches(selector)
								? panel
								: requireValue(panel.querySelector(selector))
							return ['', '::before'].flatMap((pseudo) => {
								const style = getComputedStyle(part, pseudo || undefined)
								return Array.from(
									style,
									(property) =>
										`${selector}${pseudo} ${property}: ${style.getPropertyValue(property)}`,
								).filter((entry) => !entry.includes(' --') && !entry.includes(' color-scheme: '))
							})
						}),
					)
				} finally {
					fixture.remove()
					for (const adopted of sheets) adopted.release()
				}
			})
			const [alone, added] = readings
			expect(requireValue(alone?.[0]).length).toBeGreaterThan(1000)
			expect(added?.[0]).toEqual(alone?.[0])
			expect(added?.[1]).not.toEqual(alone?.[1])
		},
	)
})

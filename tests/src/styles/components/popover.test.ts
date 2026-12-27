import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import themes from '../../../../dist/src/styles/themes/index.css?raw'
import partial from '../../../../src/styles/components/_popover.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import { adoptSheet, readContrast, readStyle, readToken, render } from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { CONTRAST_LOOKS } from '../../../setupBrowser.js'
import { THEME_KEYS, readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()
const NAMES = CLASS_NAMES.veneer.components.popover
// A popover as the engine renders it under its trigger, with the class under test in the slot.
const PANEL =
	'<div class="popover bs-popover-auto show %class%" data-popper-placement="bottom" role="tooltip"><div class="popover-arrow"></div><h3 class="popover-header">Held at customs</h3><div class="popover-body">Upload an invoice.</div></div>'
const PARTS = Object.freeze(['.popover', '.popover-arrow', '.popover-header', '.popover-body'])

describe('popover components', () => {
	afterEach(() => teardown.destroy())

	it('writes the popover component partial in one components block, beside a planted bootstrap control', () => {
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
		const selectors = [
			...THEME_KEYS.map((key) => `.popover-${key}`),
			`.${NAMES.sm}`,
			`.${NAMES.lg}`,
			`.${NAMES.scrollable}`,
			`.${NAMES.scrollable} > .${NAMES.body}`,
		]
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
		'reads the header and the body of every role at 4.5:1 or more on one fill that the arrow shares, in $name',
		(look) => {
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const pack = look.pack ? ' data-vn-theme="one-half"' : ''
			const fixture = render(
				`<div data-bs-theme="${look.mode}"${pack} class="bg-body text-body">${THEME_KEYS.map((key) => PANEL.replace('%class%', `popover-${key}`)).join('')}</div>`,
			)
			teardown.add(() => fixture.remove())
			for (const key of THEME_KEYS) {
				const panel = requireValue(fixture.querySelector(`.popover-${key}`))
				const [arrow, header, body] = PARTS.slice(1).map((selector) =>
					requireValue(panel.querySelector(selector)),
				)
				const fill = readStyle(panel, 'background-color')
				expect(
					{
						header: readStyle(requireValue(header), 'background-color'),
						inner: readStyle(requireValue(arrow), 'border-bottom-color', '::after'),
						outer: readStyle(requireValue(arrow), 'border-bottom-color', '::before'),
						token: readToken(panel, '--bs-popover-bg'),
					},
					`${look.name} ${key}`,
				).toEqual({
					header: fill,
					inner: fill,
					outer: readStyle(panel, 'border-top-color'),
					token: readToken(panel, `--bs-${key}-bg-subtle`),
				})
				for (const text of [header, body])
					expect(readContrast(requireValue(text)), `${look.name} ${key}`).toBeGreaterThanOrEqual(
						4.5,
					)
			}
		},
	)

	it('draws a small and a large width beside the default, and ends the large one inside a phone', async () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const original = { width: innerWidth, height: innerHeight }
		teardown.add(() => page.viewport(original.width, original.height))
		const fixture = render(
			['', NAMES.sm, NAMES.lg].map((name) => PANEL.replace('%class%', name)).join(''),
		)
		teardown.add(() => fixture.remove())
		const widths: string[][] = []
		for (const width of [1000, 320]) {
			await page.viewport(width, 800)
			widths.push(
				Array.from(fixture.querySelectorAll('.popover'), (panel) => readStyle(panel, 'max-width')),
			)
		}
		expect(widths).toEqual([
			['276px', '192px', '400px'],
			['276px', '192px', '304px'],
		])
	})

	it('scrolls the body of a scrollable popover inside its room and keeps the header and the actions in view, where the stock panel overflows', () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const markup = PANEL.replace(
			'Upload an invoice.',
			'<p>Upload an invoice.</p>'.repeat(30),
		).replace(/<\/div>$/u, '<p data-actions>Send</p></div>')
		const readings = [NAMES.scrollable, ''].map((name) => {
			const room = render(
				`<div class="position-relative" style="block-size: 240px; inline-size: 400px">${markup.replace('%class%', `position-absolute ${name}`)}</div>`,
			)
			teardown.add(() => room.remove())
			const panel = requireValue(room.querySelector('.popover'))
			const body = requireValue(room.querySelector('.popover-body'))
			const actions = requireValue(room.querySelector('[data-actions]'))
			const box = panel.getBoundingClientRect()
			return {
				height: Math.round(box.height),
				scrolls: body.scrollHeight > body.clientHeight,
				overscroll: readStyle(body, 'overscroll-behavior-y'),
				header:
					requireValue(room.querySelector('.popover-header')).getBoundingClientRect().height > 0,
				actions: actions.getBoundingClientRect().bottom <= box.bottom,
			}
		})
		expect(readings[0]).toEqual({
			height: 224,
			scrolls: true,
			overscroll: 'contain',
			header: true,
			actions: true,
		})
		expect(requireValue(readings[1]).height).toBeGreaterThan(240)
		expect(requireValue(readings[1]).scrolls).toBe(false)
	})

	it.each(['light', 'dark'])(
		"leaves the stock popover every value of Bootstrap's in %s but the named color scheme, beside a role class that changes some (P3)",
		(mode) => {
			const readings = [[bootstrap], [bootstrap, styles]].map((texts) => {
				const sheets = texts.map((text) => adoptSheet(text))
				const fixture = render(
					`<div data-bs-theme="${mode}">${PANEL.replace('%class%', '')}${PANEL.replace('%class%', NAMES.danger)}</div>`,
				)
				try {
					return Array.from(fixture.querySelectorAll('.popover'), (panel) =>
						PARTS.flatMap((selector) => {
							const part = panel.matches(selector)
								? panel
								: requireValue(panel.querySelector(selector))
							return ['', '::before', '::after'].flatMap((pseudo) => {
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

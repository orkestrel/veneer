import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import partial from '../../../../src/styles/utilities/_borders.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import { adoptSheet, readStyle, render } from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()
const BREAKPOINTS = [
	['sm', 576],
	['md', 768],
	['lg', 992],
	['xl', 1200],
	['xxl', 1400],
] as const
// Each side class names its logical side; Bootstrap's `border-end` and `border-start` draw the
// physical right and left.
const SIDES = [
	['top', 'top'],
	['end', 'right'],
	['bottom', 'bottom'],
	['start', 'left'],
] as const
const NONE = ['0px', 'none']

describe('border utilities', () => {
	afterEach(() => teardown.destroy())

	it('writes the border utility partial in one utilities block, beside a planted bootstrap control', () => {
		const control = partial.replace('@layer utilities', '@layer bootstrap')
		expect(control).not.toBe(partial)
		const readings = [partial, control].map((text) => {
			const adopted = adoptSheet(text)
			try {
				return {
					blocks: readAtPlacement(adopted.sheet),
					layers: [...new Set(readPlacement(adopted.sheet).map(({ layer }) => layer))],
					selectors: [...new Set(readPlacement(adopted.sheet).map(({ selector }) => selector))],
					important: readPlacement(adopted.sheet).every(({ important }) => important),
				}
			} finally {
				adopted.release()
			}
		})
		// The sides come before the dashed style, so `border-dashed` wins over a side class on its side.
		const selectors = [
			...BREAKPOINTS.flatMap(([breakpoint]) =>
				SIDES.map(([side]) => `.border-${breakpoint}-${side}`),
			),
			'.border-dashed',
		]
		expect(readings).toEqual([
			{
				blocks: [{ keyword: '@layer', name: 'utilities', layer: undefined }],
				layers: ['utilities'],
				selectors,
				important: true,
			},
			{
				blocks: [{ keyword: '@layer', name: 'bootstrap', layer: undefined }],
				layers: ['bootstrap'],
				selectors,
				important: true,
			},
		])
	})

	it('draws one side border from its breakpoint up and none below it, as Bootstrap draws the side, and lets the rail pair, border-0 with the responsive side, and border-dashed read as written', async () => {
		const original = { width: innerWidth, height: innerHeight }
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		expect(Object.keys(CLASS_NAMES.veneer.utilities.border)).toEqual([
			'dashed',
			'purple',
			...BREAKPOINTS.map(([breakpoint]) => breakpoint),
		])
		try {
			for (const [breakpoint, width] of BREAKPOINTS) {
				const names = CLASS_NAMES.veneer.utilities.border[breakpoint]
				expect(Object.keys(names)).toEqual(SIDES.map(([side]) => side))
				for (const [viewport, drawn] of [
					[width - 1, false],
					[width, true],
				] as const) {
					await page.viewport(viewport, 800)
					const fixture = render(
						SIDES.map(
							([side]) =>
								`<div class="${names[side]}" data-side="${side}"></div><div class="border-${side}" data-stock="${side}"></div>`,
						).join('') +
							`<div class="border-0 ${names.end}" data-rail></div>` +
							`<div class="border-0 border-bottom ${names.end}" data-both></div>` +
							`<div class="${names.end} border-dashed" data-dashed></div>` +
							'<div class="border-dashed" data-dashed-alone></div>' +
							'<div data-bare></div>',
					)
					try {
						// Each subject reads its four physical sides: the width, style, and color of the side it
						// is checked for, and the width and style of the others, whose color follows the browser.
						const subjects = [
							...SIDES.map(([side, physical]) => ({
								key: `class ${side}`,
								selector: `[data-side="${side}"]`,
								checked: drawn ? physical : '',
							})),
							...SIDES.map(([side, physical]) => ({
								key: `stock ${side}`,
								selector: `[data-stock="${side}"]`,
								checked: physical,
							})),
							{ key: 'rail', selector: '[data-rail]', checked: drawn ? 'right' : '' },
							{ key: 'both', selector: '[data-both]', checked: 'bottom' },
							{ key: 'dashed', selector: '[data-dashed]', checked: '' },
							{ key: 'dashed alone', selector: '[data-dashed-alone]', checked: '' },
							{ key: 'bare', selector: '[data-bare]', checked: '' },
						]
						const found = Object.fromEntries(
							subjects.map(({ key, selector, checked }) => {
								const element = requireValue(fixture.querySelector(selector))
								return [
									key,
									Object.fromEntries(
										SIDES.map(([, physical]) => [
											physical,
											['width', 'style', 'color']
												.map((part) => readStyle(element, `border-${physical}-${part}`))
												.slice(0, physical === checked ? 3 : 2),
										]),
									),
								]
							}),
						)
						const stockEnd = requireValue(found['stock end']?.['right'])
						const observed = {
							sides: SIDES.map(([side]) => found[`class ${side}`]),
							rail: found['rail']?.['right'],
							both: found['both'],
							dashed: found['dashed']?.['right'],
							bare: found['bare']?.['right'],
						}
						// Each side class draws what Bootstrap's own side class draws, from its breakpoint, and no
						// other side. The rail pair draws over `border-0` from the breakpoint and draws nothing
						// below it. An unprefixed side beside the responsive one stays on both sides of the
						// breakpoint. The dashed style wins over the side, which keeps Bootstrap's width; below the
						// breakpoint the element reads as the dashed class alone. A bare box draws no border.
						const expected = {
							sides: SIDES.map(([side, physical]) =>
								Object.fromEntries(
									SIDES.map(([, other]) => [
										other,
										drawn && other === physical
											? requireValue(found[`stock ${side}`]?.[physical])
											: NONE,
									]),
								),
							),
							rail: drawn ? stockEnd : NONE,
							both: {
								top: NONE,
								right: drawn ? stockEnd.slice(0, 2) : NONE,
								bottom: requireValue(found['stock bottom']?.['bottom']),
								left: NONE,
							},
							dashed: drawn ? [stockEnd[0], 'dashed'] : found['dashed alone']?.['right'],
							bare: NONE,
						}
						expect(observed, `${breakpoint} at ${viewport}`).toEqual(expected)
					} finally {
						fixture.remove()
					}
				}
			}
		} finally {
			await page.viewport(original.width, original.height)
		}
	})

	it('draws a responsive side in the default border color and width whatever border-KEY or border-N it carries, where the unprefixed side takes both', async () => {
		const original = { width: innerWidth, height: innerHeight }
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		try {
			await page.viewport(1280, 800)
			const fixture = render(
				['border-lg-end', 'border-end']
					.flatMap((name) => [name, `${name} border-primary`, `${name} border-2`])
					.map((name) => `<div class="${name}" data-subject="${name}"></div>`)
					.join(''),
			)
			teardown.add(() => fixture.remove())
			const readings = Object.fromEntries(
				Array.from(fixture.querySelectorAll('[data-subject]'), (element) => [
					element.getAttribute('data-subject'),
					[readStyle(element, 'border-right-width'), readStyle(element, 'border-right-color')],
				]),
			)
			const fallback = requireValue(readings['border-lg-end'])
			const primary = requireValue(readings['border-end border-primary'])
			// The responsive side keeps the default width and color under a color or width class, and the
			// unprefixed side takes them.
			expect([
				readings['border-lg-end border-primary'],
				readings['border-lg-end border-2'],
				readings['border-end'],
			]).toEqual([fallback, fallback, fallback])
			expect(primary[0]).toBe(fallback[0])
			expect(primary[1]).not.toBe(fallback[1])
			expect(readings['border-end border-2']).toEqual(['2px', fallback[1]])
		} finally {
			await page.viewport(original.width, original.height)
		}
	})
})

import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import themes from '../../../../dist/src/styles/themes/index.css?raw'
import partial from '../../../../src/styles/components/_rule.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import {
	adoptSheet,
	matchesColor,
	paintImage,
	readColorContrast,
	readStyle,
	releaseMedia,
	render,
	stageMedia,
} from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { CONTRAST_LOOKS } from '../../../setupBrowser.js'
import { readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()
const RULE = CLASS_NAMES.veneer.components.form.rule
const RULES = ['', ' is-valid']
	.map(
		(state) =>
			`<li class="${RULE}${state}">12 characters or more, a space included <span class="visually-hidden">State</span></li>`,
	)
	.join('')

describe('rule components', () => {
	afterEach(() => teardown.destroy())

	it('names the rule and writes the rule component partial in one components block, beside a planted bootstrap control', () => {
		expect(RULE).toBe('form-rule')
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
				classes: ['.form-rule', '.is-valid'],
			})),
		)
	})

	it.each(CONTRAST_LOOKS)(
		'tells a met rule from an unmet one by its glyph, its color, and its tint, reads both, and keeps the box, in $name',
		(look) => {
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const pack = look.pack ? ' data-vn-theme="one-half"' : ''
			const fixture = render(
				`<ul data-bs-theme="${look.mode}"${pack} class="bg-body list-unstyled small" style="inline-size: 180px">${RULES}</ul>`,
			)
			teardown.add(() => fixture.remove())
			const rules = [...fixture.querySelectorAll('li')]
			for (const property of ['color', 'background-color'])
				expect(new Set(rules.map((rule) => readStyle(rule, property))).size).toBe(2)
			expect(new Set(rules.map((rule) => readStyle(rule, 'mask-image', '::before'))).size).toBe(2)
			for (const rule of rules) {
				const ink = readStyle(rule, 'color')
				expect(matchesColor(readStyle(rule, 'background-color', '::before'), ink)).toBe(true)
				expect(readColorContrast(rule, ink)).toBeGreaterThanOrEqual(4.5)
				const range = document.createRange()
				range.selectNodeContents(requireValue(rule.firstChild))
				const lines = [...range.getClientRects()]
				expect(lines.length).toBeGreaterThan(1)
				// The text of a second line starts under the first, past the glyph.
				expect(new Set(lines.map(({ left }) => Math.round(left))).size).toBe(1)
				expect(requireValue(lines[0]).left - rule.getBoundingClientRect().left).toBeGreaterThan(
					Number.parseFloat(readStyle(rule, 'width', '::before')),
				)
			}
			expect(
				new Set(
					rules.map((rule) => {
						const { width, height } = rule.getBoundingClientRect()
						return `${width} ${height}`
					}),
				).size,
			).toBe(1)
		},
	)

	it('keeps the glyph of a met rule apart from the one of an unmet rule under forced colors', async () => {
		teardown.add(() => releaseMedia())
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(`<ul data-bs-theme="light" class="list-unstyled fs-1">${RULES}</ul>`)
		teardown.add(() => fixture.remove())
		await stageMedia({ forced: true })
		const canvas = render('<span style="color: CanvasText">Ink</span>')
		teardown.add(() => canvas.remove())
		const ink = readStyle(requireValue(canvas.querySelector('span')), 'color')
		const inked = []
		for (const rule of fixture.querySelectorAll('li')) {
			const shot = requireValue(
				await paintImage(await page.screenshot({ element: rule, save: false })),
			)
			const ratio = shot.canvas.width / rule.getBoundingClientRect().width
			const { data } = shot.getImageData(
				0,
				0,
				Math.floor(
					(Number.parseFloat(readStyle(rule, 'inset-inline-start', '::before')) +
						Number.parseFloat(readStyle(rule, 'width', '::before'))) *
						ratio,
				),
				shot.canvas.height,
			)
			inked.push(
				Array.from({ length: data.length / 4 }, (_, at) => at * 4).filter(
					(at) => `rgb(${data[at]}, ${data[at + 1]}, ${data[at + 2]})` === ink,
				).length,
			)
		}
		const [unmet, met] = inked
		expect(requireValue(unmet)).toBeGreaterThan(0)
		// The filled disc paints far more of the glyph box than the outline does.
		expect(requireValue(met)).toBeGreaterThan(requireValue(unmet) * 2)
	}, 60_000)
})

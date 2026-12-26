import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import partial from '../../../../src/styles/components/_paper.scss?inline'
import { createTeardown } from '@orkestrel/test'
import { adoptSheet, render } from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { flattenRules, readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()

describe('paper components', () => {
	afterEach(() => teardown.destroy())

	it('names the sheet and its two forms and writes the paper component partial in one components block, beside a planted bootstrap control', () => {
		expect(CLASS_NAMES.veneer.components.paper).toStrictEqual({
			base: 'paper',
			alone: 'paper-alone',
			links: 'paper-links',
		})
		const control = partial.replace('@layer components', '@layer bootstrap')
		expect(control).not.toBe(partial)
		const readings = [partial, control].map((text) => {
			const adopted = adoptSheet(text)
			try {
				return {
					blocks: readAtPlacement(adopted.sheet),
					layers: [...new Set(readPlacement(adopted.sheet).map(({ layer }) => layer))],
					rules: flattenRules(adopted.sheet).map(({ selector, declarations }) => ({
						selector,
						declarations,
					})),
				}
			} finally {
				adopted.release()
			}
		})
		expect(readings).toEqual(
			['components', 'bootstrap'].map((name) => ({
				blocks: [{ keyword: '@layer', name, layer: undefined }],
				layers: [name],
				rules: [
					{
						selector: '.paper',
						declarations: [{ property: 'aspect-ratio', value: '210 / 297', important: false }],
					},
				],
			})),
		)
	})

	it('stands at the proportions of A4 at every width while its text fits, and grows with a text that does not', () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const readings = [320, 640, 1000].map((width) => {
			const fixture = render(
				`<div style="width: ${width}px"><div class="paper border p-4"><p class="mb-0">Run 118</p></div><div class="paper border p-4"><div style="height: 2000px"></div></div><div class="border p-4"><p class="mb-0">Run 118</p></div></div>`,
			)
			try {
				return Array.from(fixture.querySelectorAll('.border'), (sheet) => {
					const box = sheet.getBoundingClientRect()
					return [box.width, Math.round((box.height / box.width) * 210), box.height > 2000]
				})
			} finally {
				fixture.remove()
			}
		})
		for (const [index, width] of [320, 640, 1000].entries()) {
			const [sheet, grown, plain] = readings[index] ?? []
			expect(sheet).toStrictEqual([width, 297, false])
			expect(grown).toStrictEqual([width, expect.any(Number), true])
			// The control: a block without the class takes the height of its text.
			expect(plain?.[1]).toBeLessThan(60)
		}
	})
})

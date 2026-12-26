import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import partial from '../../../../src/styles/utilities/_reading.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import { adoptSheet, pressKeys, render } from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { flattenRules, readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()
const FLOW = 'reading-flow-visual'
// `order` puts the third button first and the first one last.
const BUTTONS =
	'<button type="button" class="btn btn-body order-3">Undo</button><button type="button" class="btn btn-body order-2">Print</button><button type="button" class="btn btn-body order-1">Save</button>'

describe('reading order utilities', () => {
	afterEach(() => teardown.destroy())

	it('names the class and writes the reading order partial in one utilities block, beside a planted bootstrap control', () => {
		expect(CLASS_NAMES.veneer.utilities.reading.flow.visual).toBe(FLOW)
		const control = partial.replace('@layer utilities', '@layer bootstrap')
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
			['utilities', 'bootstrap'].map((name) => ({
				blocks: [{ keyword: '@layer', name, layer: undefined }],
				layers: [name],
				rules: [
					{
						selector: `.${FLOW}`,
						declarations: [{ property: 'reading-flow', value: 'flex-visual', important: false }],
					},
					{
						selector: `.${FLOW}:where([class~="d-grid"], [class~="d-inline-grid"])`,
						declarations: [{ property: 'reading-flow', value: 'grid-rows', important: false }],
					},
				],
			})),
		)
	})

	it.each([
		['d-flex', 'text order', 'Undo, Print, Save, End'],
		[`d-flex ${FLOW}`, 'shown order', 'Save, Print, Undo, End'],
		['d-grid', 'text order', 'Undo, Print, Save, End'],
		[`d-grid ${FLOW}`, 'shown order', 'Save, Print, Undo, End'],
	])(
		'moves Tab through a row of %s buttons that order rearranged in %s',
		async (name, _order, walk) => {
			for (const text of [bootstrap, styles]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const fixture = render(
				`<button type="button">Start</button><div class="${name} gap-2">${BUTTONS}</div><button type="button">End</button>`,
			)
			teardown.add(() => fixture.remove())
			const row = requireValue(fixture.querySelector('div'))
			const shown = [...row.children].sort((left, right) => {
				const [first, second] = [left, right].map((button) => button.getBoundingClientRect())
				return (
					requireValue(first).top - requireValue(second).top ||
					requireValue(first).left - requireValue(second).left
				)
			})
			// The class moves no button: each row shows the order the `order-N` classes set.
			expect(shown.map((button) => button.textContent)).toStrictEqual(['Save', 'Print', 'Undo'])
			requireValue(fixture.querySelector('button')).focus()
			const seen = []
			for (let index = 0; index < 4; index += 1) {
				await pressKeys('{Tab}')
				seen.push(document.activeElement?.textContent)
			}
			expect(seen.join(', ')).toBe(walk)
		},
	)
})

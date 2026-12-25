import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import partial from '../../../../src/styles/utilities/_flex.scss?inline'
import { createTeardown } from '@orkestrel/test'
import { adoptSheet, readStyle, render } from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { flattenRules, readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()
const CHIPS = [
	'All',
	'In transit',
	'Delayed',
	'At customs',
	'Delivered',
	'Returned',
	'Held',
	'Express',
]
	.map((label) => `<button type="button" class="btn btn-sm btn-secondary">${label}</button>`)
	.join('')

describe('flex utilities', () => {
	afterEach(() => teardown.destroy())

	it('names the class and writes the flex utility partial in one utilities block, beside a planted bootstrap control', () => {
		expect(CLASS_NAMES.veneer.utilities.flex.wrap.balance).toBe('flex-wrap-balance')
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
						selector: '.flex-wrap-balance',
						declarations: [{ property: 'flex-wrap', value: 'balance', important: true }],
					},
				],
			})),
		)
	})

	it('wraps a row onto lines of like length with flex-wrap-balance, alone and beside flex-wrap, where flex-wrap alone leaves its last line short, and keeps a row that fits on one line', () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			['flex-wrap', 'flex-wrap flex-wrap-balance', 'flex-wrap-balance']
				.map(
					(name) =>
						`<div style="inline-size: 300px"><div class="d-flex gap-2 ${name}">${CHIPS}</div></div>`,
				)
				.join('') +
				`<div style="inline-size: 1200px"><div class="d-flex gap-2 flex-wrap-balance">${CHIPS}</div></div>`,
		)
		teardown.add(() => fixture.remove())
		const [plain, both, alone, wide] = [...fixture.querySelectorAll('.d-flex')].map((row) => {
			const edges = Map.groupBy(row.children, (chip) => chip.getBoundingClientRect().top)
			return [...edges.values()].map((line) =>
				Math.max(...line.map((chip) => chip.getBoundingClientRect().right)),
			)
		})
		if (!plain || !both || !alone || !wide) throw new Error('Missing row')
		// The browser keeps the count of lines that the plain row needs.
		expect([both.length, alone.length, wide.length]).toStrictEqual([plain.length, plain.length, 1])
		const spreads = [plain, both, alone].map((lines) => Math.max(...lines) - Math.min(...lines))
		expect(spreads[0]).toBeGreaterThan(150)
		expect(spreads[1]).toBeLessThan(60)
		expect(spreads[2]).toBe(spreads[1])
		expect(
			[...fixture.querySelectorAll('.d-flex')].map((row) => readStyle(row, 'flex-wrap')),
		).toStrictEqual(['wrap', 'balance', 'balance', 'balance'])
	})
})

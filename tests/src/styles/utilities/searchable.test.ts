import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import partial from '../../../../src/styles/utilities/_searchable.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import { adoptSheet, readStyle, render } from '@orkestrel/test/browser'
import { afterEach, describe, expect, it } from 'vitest'
import { flattenRules, readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()

describe('searchable utilities', () => {
	afterEach(() => teardown.destroy())

	it('writes the searchable utility partial in one utilities block, beside a planted bootstrap control', () => {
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
						selector: '[hidden="until-found" i]',
						declarations: [{ property: 'display', value: 'block', important: true }],
					},
				],
			})),
		)
	})

	it('keeps a closed panel that carries hidden="until-found" in the layout at no height, where Bootstrap alone removes it, and leaves every other hidden element out', () => {
		const readings = [[bootstrap], [bootstrap, styles]].map((texts) => {
			const sheets = texts.map((text) => adoptSheet(text))
			const fixture = render(
				'<div class="collapse" hidden="until-found">Gate 4</div><div class="collapse" hidden="UNTIL-FOUND">Gate 4</div><div class="collapse">Gate 4</div><div class="d-flex" hidden>Gate 4</div>',
			)
			try {
				return [...fixture.children].map((panel) => [
					readStyle(panel, 'display'),
					readStyle(panel, 'content-visibility'),
					requireValue(panel).getBoundingClientRect().height,
				])
			} finally {
				fixture.remove()
				for (const adopted of sheets) adopted.release()
			}
		})
		expect(readings.map((panels) => panels.slice(0, 2).map(([display]) => display))).toEqual([
			['none', 'none'],
			['block', 'block'],
		])
		const [first, second, plain, hidden] = requireValue(readings[1])
		expect([first, second]).toEqual([
			['block', 'hidden', 0],
			['block', 'hidden', 0],
		])
		expect([plain?.[0], hidden?.[0]]).toEqual(['none', 'none'])
	})
})

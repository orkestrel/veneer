import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import partial from '../../../../src/styles/utilities/_display.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import { adoptSheet, readStyle, render } from '@orkestrel/test/browser'
import { afterEach, describe, expect, it } from 'vitest'
import { flattenRules, readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()
// Every Bootstrap display utility declares its value `!important` outside every layer, after
// reboot's own `[hidden]` rule at equal specificity. Each class here applies at every width.
const DISPLAYS = [
	'd-block',
	'd-flex',
	'd-grid',
	'd-inline',
	'd-inline-block',
	'd-inline-flex',
	'd-table',
]

describe('display utilities', () => {
	afterEach(() => teardown.destroy())

	it('writes the display utility partial in one utilities block, beside a planted bootstrap control', () => {
		const control = partial.replace('@layer utilities', '@layer bootstrap')
		expect(control).not.toBe(partial)
		const readings = [partial, control].map((text) => {
			const adopted = adoptSheet(text)
			try {
				return {
					blocks: readAtPlacement(adopted.sheet),
					layers: [...new Set(readPlacement(adopted.sheet).map(({ layer }) => layer))],
					declarations: flattenRules(adopted.sheet).map(({ selector, declarations }) => ({
						selector,
						declarations,
					})),
				}
			} finally {
				adopted.release()
			}
		})
		const declarations = [
			{
				selector: '[hidden]',
				declarations: [{ property: 'display', value: 'none', important: true }],
			},
			{
				selector: '.level > fieldset[data-vn-wizard-step][hidden]',
				declarations: [{ property: 'display', value: 'block', important: true }],
			},
		]
		expect(readings).toEqual([
			{
				blocks: [{ keyword: '@layer', name: 'utilities', layer: undefined }],
				layers: ['utilities'],
				declarations,
			},
			{
				blocks: [{ keyword: '@layer', name: 'bootstrap', layer: undefined }],
				layers: ['bootstrap'],
				declarations,
			},
		])
	})

	it('hides an element that carries the hidden attribute and a display utility, where Bootstrap alone shows it, and shows it again once the attribute goes', () => {
		const markup = DISPLAYS.map(
			(name) => `<div class="${name}" hidden data-display="${name}"></div>`,
		).join('')
		const readings = [[bootstrap], [bootstrap, styles]].map((texts) => {
			const sheets = texts.map((text) => adoptSheet(text))
			const fixture = render(
				`${markup}<div class="d-flex" data-display="shown"></div><div hidden data-display="plain"></div>`,
			)
			try {
				const hidden = Array.from(fixture.children, (element) => [
					element.getAttribute('data-display'),
					readStyle(element, 'display'),
				])
				const released = DISPLAYS.map((name) => {
					const element = requireValue(fixture.querySelector(`[data-display="${name}"]`))
					element.removeAttribute('hidden')
					return [name, readStyle(element, 'display')]
				})
				return { hidden, released }
			} finally {
				fixture.remove()
				for (const adopted of sheets) adopted.release()
			}
		})
		const alone = requireValue(readings[0])
		const added = requireValue(readings[1])
		// The defect control: Bootstrap alone leaves every display utility in force over the attribute,
		// and a plain hidden element and an unhidden flex row read as they must.
		expect(alone.hidden.map(([, display]) => display)).toEqual([
			'block',
			'flex',
			'grid',
			'inline',
			'inline-block',
			'inline-flex',
			'table',
			'flex',
			'none',
		])
		expect(added.hidden).toEqual([
			...DISPLAYS.map((name) => [name, 'none']),
			['shown', 'flex'],
			['plain', 'none'],
		])
		// Without the attribute both arrangements read the utility alone.
		expect(added.released).toEqual(alone.released)
	})
})

import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import partial from '../../../../src/styles/utilities/_display.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import { adoptSheet, readStyle, releaseMedia, render, stageMedia } from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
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
			{
				selector: '.d-touch-none',
				declarations: [{ property: 'display', value: 'none', important: true }],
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

	it('hides an element with d-touch-none under a coarse pointer even over Bootstrap display utilities and shows it under a fine pointer at 390 px and 1280 px, beside an unclassed control', async () => {
		const original = { width: innerWidth, height: innerHeight }
		teardown.add(() => page.viewport(original.width, original.height))
		teardown.add(() => releaseMedia())
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const touchNone = CLASS_NAMES.veneer.utilities.d.touch.none
		const fixture = render(
			`<span class="${touchNone}" data-part="bare">Shift+Enter</span>` +
				`<div class="d-flex ${touchNone}" data-part="flex">Shift+Enter</div>` +
				'<div class="d-flex" data-part="control">Shift+Enter</div>',
		)
		teardown.add(() => fixture.remove())
		const bare = requireValue(fixture.querySelector('[data-part="bare"]'))
		const flex = requireValue(fixture.querySelector('[data-part="flex"]'))
		const control = requireValue(fixture.querySelector('[data-part="control"]'))
		for (const width of [390, 1280]) {
			await page.viewport(width, 800)
			await stageMedia({ pointer: 'fine' })
			expect(
				[readStyle(bare, 'display'), readStyle(flex, 'display'), readStyle(control, 'display')],
				`fine at ${width}`,
			).toEqual(['inline', 'flex', 'flex'])
			await stageMedia({ pointer: 'coarse' })
			expect(
				[readStyle(bare, 'display'), readStyle(flex, 'display'), readStyle(control, 'display')],
				`coarse at ${width}`,
			).toEqual(['none', 'none', 'flex'])
		}
	})
})

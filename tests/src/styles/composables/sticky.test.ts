import composable from '../../../../src/styles/composables/_sticky.scss?inline'
import modifiers from '../../../../src/styles/modifiers/_sticky.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import { adoptSheet, readStyle, render } from '@orkestrel/test/browser'
import { TOKEN_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { flattenRules, readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()
// A fixed part over the page, a target far below it, and a sticky part beside a long column whose
// first link sits where the stuck part pins it.
const FIXTURE =
	'<div data-part style="position: fixed; top: 0; left: 0; right: 0; height: 43px"></div>' +
	'<div style="display: flex; align-items: flex-start">' +
	'<aside class="sticky-below"><a href="#sticky-fixture" data-stuck>Stuck link</a></aside>' +
	'<div style="height: 3000px"><div style="height: 1200px"></div><p id="sticky-fixture">Target</p></div>' +
	'</div>'

describe('sticky composables', () => {
	afterEach(() => teardown.destroy())

	it('places only the root sticky size and the scroll padding it sets in composables, beside a planted bootstrap control', () => {
		const control = composable.replace('@layer composables', '@layer bootstrap')
		expect(control).not.toBe(composable)
		const readings = [composable, control].map((text) => {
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
				selector: ':root',
				declarations: [
					{ property: TOKEN_NAMES.veneer.sticky.size, value: '0px', important: false },
					{
						property: 'scroll-padding-top',
						value: `var(${TOKEN_NAMES.veneer.sticky.size})`,
						important: false,
					},
				],
			},
		]
		expect(readings).toEqual([
			{
				blocks: [{ keyword: '@layer', name: 'composables', layer: undefined }],
				layers: ['composables'],
				declarations,
			},
			{
				blocks: [{ keyword: '@layer', name: 'bootstrap', layer: undefined }],
				layers: ['bootstrap'],
				declarations,
			},
		])
	})

	it('pads the root by the sticky size alone, so a target lands flush under the fixed part and a focus inside a stuck part moves no page, beside the zero default and the bare root', () => {
		const root = document.documentElement
		const prior = root.getAttribute('style')
		teardown.add(() => {
			if (prior === null) root.removeAttribute('style')
			else root.setAttribute('style', prior)
			scrollTo({ top: 0, behavior: 'instant' })
		})
		const readings = (
			[
				['sized', [composable, modifiers], '43px'],
				['default', [composable, modifiers], undefined],
				['bare', [modifiers], '43px'],
			] as const
		).map(([label, texts, size]) => {
			const sheets = texts.map((text) => adoptSheet(text))
			if (size === undefined) root.style.removeProperty(TOKEN_NAMES.veneer.sticky.size)
			else root.style.setProperty(TOKEN_NAMES.veneer.sticky.size, size)
			const fixture = render(FIXTURE)
			try {
				const target = requireValue(fixture.querySelector<HTMLElement>('#sticky-fixture'))
				const link = requireValue(fixture.querySelector<HTMLElement>('[data-stuck]'))
				scrollTo({ top: 0, behavior: 'instant' })
				target.scrollIntoView({ block: 'start', behavior: 'instant' })
				const landing = target.getBoundingClientRect().top
				scrollTo({ top: 900, behavior: 'instant' })
				const before = scrollY
				const stuck = link.getBoundingClientRect().top
				link.focus()
				return {
					label,
					padding: readStyle(root, 'scroll-padding-top'),
					landing: Math.round(landing),
					stuck: Math.round(stuck),
					moved: scrollY - before,
				}
			} finally {
				fixture.remove()
				for (const adopted of sheets) adopted.release()
			}
		})
		expect(readings).toEqual([
			{ label: 'sized', padding: '43px', landing: 43, stuck: 43, moved: 0 },
			{ label: 'default', padding: '0px', landing: 0, stuck: 0, moved: 0 },
			{ label: 'bare', padding: 'auto', landing: 0, stuck: 43, moved: 0 },
		])
	})
})

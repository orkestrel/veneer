import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import partial from '../../../../src/styles/components/_titled.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import { adoptSheet, readStyle, render } from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { flattenRules, readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()
const TITLED = CLASS_NAMES.veneer.components.offcanvas.titled
// A responsive panel with a titled header and a body of navigation links, as a sidebar reader draws it.
const PANEL =
	'<div class="%classes% offcanvas-start" tabindex="-1" aria-labelledby="%id%-title" data-panel="%id%"><div class="offcanvas-header"><h2 class="offcanvas-title h5" id="%id%-title">Sections</h2><button type="button" class="btn-close" data-bs-dismiss="offcanvas" aria-label="Close"></button></div><div class="offcanvas-body"><ul class="nav nav-pills flex-column"><li class="nav-item"><a class="nav-link" href="#summary">Summary</a></li><li class="nav-item"><a class="nav-link" href="#regions">Regions</a></li></ul></div></div>'
// The properties a header, its title, its dismiss button, and the body resolve, read on both panels.
const PROPERTIES = Object.freeze([
	'display',
	'padding-top',
	'padding-right',
	'padding-bottom',
	'padding-left',
	'position',
	'visibility',
])

describe('titled offcanvas components', () => {
	afterEach(() => teardown.destroy())

	it('writes the titled partial in one components block with its header rules at every responsive breakpoint, beside a planted bootstrap control', () => {
		const control = partial.replace('@layer components', '@layer bootstrap')
		expect(control).not.toBe(partial)
		const readings = [partial, control].map((text) => {
			const adopted = adoptSheet(text)
			try {
				return {
					blocks: readAtPlacement(adopted.sheet),
					layers: [...new Set(readPlacement(adopted.sheet).map(({ layer }) => layer))],
					rules: flattenRules(adopted.sheet).map(
						({ selector, context }) => `${context} ${selector}`,
					),
				}
			} finally {
				adopted.release()
			}
		})
		const rules = (
			[
				['sm', 576],
				['md', 768],
				['lg', 992],
				['xl', 1200],
				['xxl', 1400],
			] as const
		).flatMap(([breakpoint, width]) => [
			`@media (min-width: ${width}px) .offcanvas-${breakpoint}.${TITLED} .offcanvas-header`,
			`@media (min-width: ${width}px) .offcanvas-${breakpoint}.${TITLED} .offcanvas-header .btn-close`,
		])
		expect(readings).toEqual([
			{
				blocks: [{ keyword: '@layer', name: 'components', layer: undefined }],
				layers: ['components'],
				rules,
			},
			{
				blocks: [{ keyword: '@layer', name: 'bootstrap', layer: undefined }],
				layers: ['bootstrap'],
				rules,
			},
		])
	})

	it.each([
		['md', 800],
		['lg', 1280],
	] as const)(
		'shows the header from %s with its title flush with the body links and the dismiss hidden, where a stock panel hides its header, at %i',
		async (breakpoint, width) => {
			const original = { width: innerWidth, height: innerHeight }
			teardown.add(() => page.viewport(original.width, original.height))
			for (const text of [bootstrap, styles]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			await page.viewport(width, 800)
			expect(innerWidth).toBe(width)
			const fixture = render(
				[`offcanvas-${breakpoint} ${TITLED}`, `offcanvas-${breakpoint}`]
					.map((classes, index) =>
						PANEL.replaceAll('%classes%', classes).replaceAll('%id%', `panel-${index}`),
					)
					.join(''),
			)
			teardown.add(() => fixture.remove())
			const [titled, stock] = Array.from(fixture.querySelectorAll<HTMLElement>('[data-panel]'))
			const header = requireValue(titled?.querySelector<HTMLElement>('.offcanvas-header'))
			const title = requireValue(titled?.querySelector<HTMLElement>('.offcanvas-title'))
			const link = requireValue(titled?.querySelector<HTMLElement>('.nav-link'))
			const close = requireValue(titled?.querySelector<HTMLElement>('.btn-close'))
			expect({
				header: readStyle(header, 'display'),
				height: header.getBoundingClientRect().height > 0,
				offset: title.getBoundingClientRect().left - link.getBoundingClientRect().left,
				top: readStyle(header, 'padding-top'),
				close: readStyle(close, 'display'),
				stock: readStyle(requireValue(stock?.querySelector('.offcanvas-header')), 'display'),
			}).toEqual({
				header: 'flex',
				height: true,
				offset: 0,
				top: '0px',
				close: 'none',
				stock: 'none',
			})
		},
	)

	it.each([
		['md', 390],
		['lg', 390],
		['lg', 800],
	] as const)(
		'leaves a titled %s panel identical to a stock one below its breakpoint, at rest and open as a drawer, at %i',
		async (breakpoint, width) => {
			const original = { width: innerWidth, height: innerHeight }
			teardown.add(() => page.viewport(original.width, original.height))
			for (const text of [bootstrap, styles]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			await page.viewport(width, 800)
			expect(innerWidth).toBe(width)
			const readings = ['', ' show'].map((state) => {
				const fixture = render(
					[`offcanvas-${breakpoint} ${TITLED}${state}`, `offcanvas-${breakpoint}${state}`]
						.map((classes, index) =>
							PANEL.replaceAll('%classes%', classes).replaceAll('%id%', `panel-${index}`),
						)
						.join(''),
				)
				try {
					return Array.from(fixture.querySelectorAll<HTMLElement>('[data-panel]')).map((panel) => {
						const box = panel.getBoundingClientRect()
						return [panel, ...panel.querySelectorAll<HTMLElement>('*')].map((element) => {
							const rect = element.getBoundingClientRect()
							return [
								...PROPERTIES.map((property) => readStyle(element, property)),
								rect.left - box.left,
								rect.top - box.top,
								rect.width,
								rect.height,
							].join(' ')
						})
					})
				} finally {
					fixture.remove()
				}
			})
			for (const [titled, stock] of readings) {
				expect(titled).toEqual(stock)
				expect(titled?.[1]).toContain('flex')
			}
		},
	)
})

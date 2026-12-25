import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import themes from '../../../../dist/src/styles/themes/index.css?raw'
import partial from '../../../../src/styles/components/_breadcrumb.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import {
	adoptSheet,
	measureContrast,
	parseCSSColor,
	readAccessibilityNode,
	readStyle,
	render,
} from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { readAtPlacement, readPlacement, scanSheetRules } from '../../../setupStyles.js'

const teardown = createTeardown()
const LOOKS = [
	{ name: 'the default pack in light', pack: 'default', mode: 'light' },
	{ name: 'the default pack in dark', pack: 'default', mode: 'dark' },
	{ name: 'One Half in light', pack: 'one-half', mode: 'light' },
	{ name: 'One Half in dark', pack: 'one-half', mode: 'dark' },
] as const

describe('breadcrumb components', () => {
	afterEach(() => teardown.destroy())

	it('names the chevron divider and writes the breadcrumb component partial in one components block, beside a planted bootstrap control', () => {
		expect(CLASS_NAMES.veneer.components.breadcrumb.chevron).toBe('breadcrumb-chevron')
		const control = partial.replace('@layer components', '@layer bootstrap')
		expect(control).not.toBe(partial)
		const readings = [partial, control].map((text) => {
			const adopted = adoptSheet(text)
			try {
				return {
					blocks: readAtPlacement(adopted.sheet),
					layers: [...new Set(readPlacement(adopted.sheet).map(({ layer }) => layer))],
					selectors: [...new Set(readPlacement(adopted.sheet).map(({ selector }) => selector))],
				}
			} finally {
				adopted.release()
			}
		})
		expect(readings).toEqual(
			['components', 'bootstrap'].map((name) => ({
				blocks: [{ keyword: '@layer', name, layer: undefined }],
				layers: [name],
				selectors: [
					'.breadcrumb-item + .breadcrumb-item::before',
					'.breadcrumb-chevron > .breadcrumb-item + .breadcrumb-item::before',
				],
			})),
		)
	})

	it.each(LOOKS)(
		'draws the slash, the chevron, and an authored divider in the divider color at 4.5:1 or more, and speaks none of them, beside the slash that Bootstrap alone speaks, in $name',
		async ({ pack, mode }) => {
			const stock = adoptSheet(bootstrap)
			teardown.add(() => stock.release())
			// A link takes its name from its content, so its name holds each divider that the browser speaks.
			const fixture = render(
				`<div class="bg-body" data-vn-theme="${pack}" data-bs-theme="${mode}">${[
					'',
					' breadcrumb-chevron',
					' breadcrumb-chevron" style="--bs-breadcrumb-divider: \'>\'',
				]
					.map(
						(names) =>
							`<nav class="breadcrumb${names}"><a class="breadcrumb-item" href="#lanes">Lanes</a><a class="breadcrumb-item" href="#gdansk">Gdańsk</a></nav>`,
					)
					.join('')}</div>`,
			)
			teardown.add(() => fixture.remove())
			const items = [...fixture.querySelectorAll('.breadcrumb-item + .breadcrumb-item')]
			expect((await readAccessibilityNode(requireValue(items[0]))).name).toMatch(/^\/ ?Gdańsk$/u)
			for (const text of [styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			expect(items.map((item) => readStyle(item, 'content', '::before'))).toStrictEqual([
				'"/" / ""',
				'"›" / ""',
				'">" / ""',
			])
			const surface = requireValue(
				parseCSSColor(readStyle(requireValue(fixture.firstElementChild), 'background-color')),
			)
			for (const item of items) {
				expect((await readAccessibilityNode(item)).name).toBe('Gdańsk')
				expect(
					measureContrast(
						requireValue(parseCSSColor(readStyle(item, 'color', '::before'))),
						surface,
					),
				).toBeGreaterThan(4.5)
			}
		},
	)

	it('gives every mark of the styles sheet an empty text or the text it shows, and speaks the hint of an empty list', async () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const adopted = adoptSheet(styles)
		const marks = scanSheetRules(adopted.sheet).flatMap(({ rule }) =>
			rule instanceof CSSStyleRule && rule.style.getPropertyValue('content') !== ''
				? [{ selector: rule.selectorText, value: rule.style.getPropertyValue('content') }]
				: [],
		)
		adopted.release()
		expect(marks.length).toBeGreaterThan(0)
		// A mark that a border or a mask draws holds an empty string, which speaks nothing.
		expect(
			marks
				.filter(({ value }) => !['""', 'none'].includes(value))
				.map(({ selector, value }) => `${selector} | ${value}`),
		).toStrictEqual([
			'.breadcrumb-item + .breadcrumb-item::before | var(--bs-breadcrumb-divider, "/")/""',
			'.breadcrumb-chevron > .breadcrumb-item + .breadcrumb-item::before | var(--bs-breadcrumb-divider, "\\203A")/""',
			'[data-vn-drag][data-vn-hint]:not(:has(> *))::before | attr(data-vn-hint)',
			'.list-multilevel > li::marker, .list-multilevel ol > li::marker | counters(list-item, ".") " "',
			'.link-external[target="_blank"]::after, .link-external [target="_blank"]::after | "\\00a0\\2197\\fe0e"/var(--vn-link-external-text)',
		])
		const fixture = render(
			'<button type="button" data-vn-drag data-vn-hint="Drop a parcel here"></button>',
		)
		teardown.add(() => fixture.remove())
		expect((await readAccessibilityNode(requireValue(fixture.firstElementChild))).name).toBe(
			'Drop a parcel here',
		)
	})
})

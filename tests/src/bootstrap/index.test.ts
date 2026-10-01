import sheet from '/dist/src/bootstrap/index.css?raw'
import layered from '../../fixtures/bootstrap/alone-layered.scss?inline'
import official from 'bootstrap/dist/css/bootstrap.css?raw'
import { requireValue } from '@orkestrel/test'
import { TOKEN_NAMES } from '@src/core'
import { describe, expect, it } from 'vitest'
import {
	BOOTSTRAP_LAYER_CONTROL,
	LAYER_ORDER,
	LAYER_STATEMENT,
	collectLeaves,
	collectRootNames,
	scanBootstrapSources,
} from '../../setup.js'
import {
	adoptSheet,
	flattenRules,
	readLayerNames,
	readPlacement,
	scanSheetRules,
} from '../../setupStyles.js'

describe('bootstrap entry', () => {
	it('opens with the shared order and confines layer blocks to Bootstrap', () => {
		const adopted = adoptSheet(sheet)
		try {
			expect(
				scanSheetRules(adopted.sheet).filter(({ rule }) => rule instanceof CSSLayerStatementRule),
			).toHaveLength(1)
			expect(requireValue(adopted.sheet.cssRules[0]).cssText).toBe(LAYER_STATEMENT)
			expect(readLayerNames(adopted.sheet).slice(0, LAYER_ORDER.length)).toEqual(LAYER_ORDER)
			expect(
				scanSheetRules(adopted.sheet)
					.filter(({ rule }) => rule instanceof CSSLayerBlockRule)
					.every(({ rule }) => rule instanceof CSSLayerBlockRule && rule.name === 'bootstrap'),
			).toBe(true)
		} finally {
			adopted.release()
		}
		expect(/veneer/iu.test(sheet)).toBe(false)
		expect(/tailwind/iu.test(sheet)).toBe(false)
	})

	it('enforces placement on the built sheet and real mixins and refuses layered importance', () => {
		const results = [sheet, layered, '@layer bootstrap { .x { display: none !important } }'].map(
			(text) => {
				const adopted = adoptSheet(text)
				try {
					return readPlacement(adopted.sheet)
				} finally {
					adopted.release()
				}
			},
		)
		expect(requireValue(results[1])).toEqual([
			{
				selector: '.before',
				property: 'display',
				important: false,
				layered: true,
				layer: 'bootstrap',
			},
			{
				selector: '.responsive',
				property: 'display',
				important: true,
				layered: false,
				layer: undefined,
			},
			{
				selector: '.responsive',
				property: 'visibility',
				important: true,
				layered: false,
				layer: undefined,
			},
			{
				selector: '.mixed',
				property: 'color',
				important: false,
				layered: true,
				layer: 'bootstrap',
			},
			{
				selector: '.mixed',
				property: 'opacity',
				important: true,
				layered: false,
				layer: undefined,
			},
			{
				selector: '.hazards',
				property: 'position',
				important: true,
				layered: false,
				layer: undefined,
			},
			...[
				'font-family',
				'aspect-ratio',
				'color',
				'--empty',
				'content',
				'background-image',
				'margin-left',
			].map((property) => ({
				selector: '.hazards',
				property,
				important: true,
				layered: false,
				layer: undefined,
			})),
			{
				selector: '.after',
				property: 'width',
				important: false,
				layered: true,
				layer: 'bootstrap',
			},
		])
		expect(requireValue(results[2])).toEqual([
			{ selector: '.x', property: 'display', important: true, layered: true, layer: 'bootstrap' },
		])
		expect(
			results.map((entries) =>
				entries.every((entry) => (entry.important ? !entry.layered : entry.layer === 'bootstrap')),
			),
		).toEqual([true, true, false])
	})

	it('lifts important declarations at source position without losing media conditions', () => {
		const adopted = adoptSheet(layered)
		try {
			expect(flattenRules(adopted.sheet)).toEqual([
				{
					selector: '.before',
					context: '',
					declarations: [{ property: 'display', value: 'block', important: false }],
				},
				{
					selector: '.responsive',
					context: '(min-width: 40rem)',
					declarations: [
						{ property: 'display', value: 'none', important: true },
						{ property: 'visibility', value: 'hidden', important: true },
					],
				},
				{
					selector: '.mixed',
					context: '',
					declarations: [
						{ property: 'color', value: 'red', important: false },
						{ property: 'opacity', value: '0.5', important: true },
					],
				},
				{
					selector: '.hazards',
					context: '',
					declarations: [
						{ property: 'position', value: 'sticky', important: true },
						{ property: 'font-family', value: 'Georgia, serif', important: true },
						{ property: 'aspect-ratio', value: '16 / 9', important: true },
						{ property: 'color', value: 'RGBA(var(--x-rgb), 0.5)', important: true },
						{ property: '--empty', value: '', important: true },
						{ property: 'content', value: '"—\u00a0"', important: true },
						{
							property: 'background-image',
							value: 'url("data:image/svg+xml,<svg xmlns=\\"http://www.w3.org/2000/svg\\"/>")',
							important: true,
						},
						{ property: 'margin-left', value: 'calc(-1 * var(--border-width))', important: true },
					],
				},
				{
					selector: '.after',
					context: '',
					declarations: [{ property: 'width', value: '1px', important: false }],
				},
			])
		} finally {
			adopted.release()
		}
	})

	it('refuses literal importance and layer blocks outside the centralized Sass files', () => {
		const sources = import.meta.glob<string>('../../../src/bootstrap/**/*.scss', {
			query: '?raw',
			import: 'default',
			eager: true,
		})
		expect(Object.keys(sources)).toEqual(
			expect.arrayContaining([
				'../../../src/bootstrap/_tokens.scss',
				'../../../src/bootstrap/_mixins.scss',
				'../../../src/bootstrap/_reset.scss',
				'../../../src/bootstrap/index.scss',
				'../../../src/bootstrap/_utilities.scss',
				'../../../src/bootstrap/elements/_index.scss',
				'../../../src/bootstrap/components/_buttons.scss',
				'../../../src/bootstrap/components/_navbar.scss',
			]),
		)
		expect(scanBootstrapSources(sources)).toEqual([])
		expect(
			scanBootstrapSources({ ...sources, 'control.scss': '.x { display: none !important; }' }),
		).toEqual(['control.scss'])
		expect(scanBootstrapSources({ ...sources, 'control.scss': '@layer bootstrap { }' })).toEqual([
			'control.scss',
		])
		const tokens = '../../../src/bootstrap/_tokens.scss'
		expect(
			scanBootstrapSources({
				...sources,
				[tokens]: requireValue(sources[tokens]) + BOOTSTRAP_LAYER_CONTROL,
			}),
		).toEqual([tokens])
	})

	it('pins every Bootstrap registry leaf to every official root declaration', () => {
		const css = official
		const declared = collectRootNames(css)
		const renamed = {
			...TOKEN_NAMES.bootstrap,
			blue: '--bs-renamed-control',
		}
		const populations = [TOKEN_NAMES.bootstrap, renamed].map((registry) =>
			collectLeaves(registry)
				.map(([, value]) => value)
				.sort(),
		)
		const original = requireValue(populations[0])
		const control = requireValue(populations[1])
		expect(original).toHaveLength(117)
		expect(original).toEqual(
			expect.arrayContaining(['--bs-primary', '--bs-body-bg', '--bs-border-radius-2xl']),
		)
		expect(original).toEqual(declared)
		expect(control).not.toEqual(declared)
		const appended = css.replace(
			/(:root\s*,\s*\[data-bs-theme=light\]\s*\{[^}]*)(\})/u,
			'$1--bs-appended-control: 1;$2',
		)
		expect(collectRootNames(appended)).toContain('--bs-appended-control')
		expect(original).not.toEqual(collectRootNames(appended))
	})

	it('derives every Bootstrap leaf from its key path and rejects a mis-keyed control', () => {
		const control = { primary: { subtle: '--bs-primary-bg-subtle' } }
		const mismatches = [TOKEN_NAMES.bootstrap, control].map((registry) =>
			collectLeaves(registry).filter(
				([path, value]) => value !== `--bs-${path.filter((key) => key !== 'base').join('-')}`,
			),
		)
		expect(requireValue(mismatches[0])).toEqual([])
		expect(requireValue(mismatches[1])).toEqual([[['primary', 'subtle'], '--bs-primary-bg-subtle']])
	})

	it.todo('recreates Bootstrap 5.3.8 in the Bootstrap cascade chunk of ROADMAP.md § Sequence')
})

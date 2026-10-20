import { adoptSheet, readLayerNames } from '@orkestrel/test/browser'
import sheet from '../../../dist/src/styles/index.css?raw'
import bootstrap from '../../../dist/src/bootstrap/index.css?raw'
import { collectSelectorClasses, requireValue } from '@orkestrel/test'
import {
	ATTRIBUTE_NAMES,
	CLASS_NAMES,
	HIGHLIGHT_NAMES,
	TOASTER_ATTRIBUTES,
	TOKEN_NAMES,
} from '@src/core'
import { describe, expect, it } from 'vitest'
import { LAYER_ORDER, LAYER_STATEMENT, collectLeaves } from '../../setup.js'
import {
	collectSheetClasses,
	collectSheetNames,
	collectSheetRootNames,
	readAtPlacement,
	readPlacement,
	scanSheetRules,
} from '../../setupStyles.js'

const OWNED: readonly string[] = Object.freeze([
	'theme',
	'reset',
	'elements',
	'components',
	'surfaces',
	'composables',
	'modifiers',
	'utilities',
])

describe('styles entry', () => {
	it('ships its declared order and writes no foreign layer or Bootstrap declarations', () => {
		const adopted = adoptSheet(sheet)
		try {
			expect(requireValue(adopted.sheet.cssRules[0]).cssText).toBe(LAYER_STATEMENT)
			expect(readLayerNames(adopted.sheet).slice(0, LAYER_ORDER.length)).toEqual(LAYER_ORDER)
			expect(
				scanSheetRules(adopted.sheet)
					.filter(({ rule }) => rule instanceof CSSLayerBlockRule)
					.every(({ rule }) => rule instanceof CSSLayerBlockRule && OWNED.includes(rule.name)),
			).toBe(true)
			expect(
				readPlacement(adopted.sheet).every(
					(entry) => entry.layer !== undefined && OWNED.includes(entry.layer),
				),
			).toBe(true)
		} finally {
			adopted.release()
		}
	})

	it('places every at-rule inside an owned layer and nests no layer, beside planted controls', () => {
		const adopted = adoptSheet(sheet)
		try {
			const misplaced = () =>
				readAtPlacement(adopted.sheet).filter(({ keyword, layer }) =>
					layer === undefined
						? keyword !== '@layer'
						: keyword === '@layer' || !OWNED.includes(layer),
				)
			expect(readAtPlacement(adopted.sheet)).toContainEqual({
				keyword: '@layer',
				name: 'composables',
				layer: undefined,
			})
			expect(misplaced()).toEqual([])
			const end = adopted.sheet.cssRules.length
			adopted.sheet.insertRule(
				'@layer composables { @keyframes vn-owned { to { opacity: 0 } } }',
				end,
			)
			expect(misplaced()).toEqual([])
			for (const [control, entry] of [
				[
					'@keyframes vn-control { to { opacity: 0 } }',
					{ keyword: '@keyframes', name: 'vn-control', layer: undefined },
				],
				[
					'@layer composables { @layer bootstrap { .vn-control { opacity: 0 } } }',
					{ keyword: '@layer', name: 'composables.bootstrap', layer: 'composables' },
				],
			] as const) {
				const index = adopted.sheet.insertRule(control, adopted.sheet.cssRules.length)
				expect(misplaced()).toEqual([entry])
				adopted.sheet.deleteRule(index)
			}
		} finally {
			adopted.release()
		}
	})

	it('pins every Veneer token leaf to the built styles sheet both ways', () => {
		const adopted = adoptSheet(sheet)
		try {
			const declared = collectSheetNames(adopted.sheet).filter(({ name }) =>
				name.startsWith('--vn-'),
			)
			const names = collectLeaves(TOKEN_NAMES.veneer)
				.map(([, name]) => name)
				.sort()
			expect(declared.map(({ name }) => name)).toEqual(names)
			for (const name of Object.values(TOKEN_NAMES.veneer.splitter))
				expect(requireValue(declared.find((entry) => entry.name === name)).sites).toEqual([
					{ selector: '[data-vn-splitter]', context: '', layer: 'surfaces' },
				])
			for (const name of Object.values(TOKEN_NAMES.veneer.listbox))
				expect(requireValue(declared.find((entry) => entry.name === name)).sites).toEqual([
					{ selector: '[data-vn-autocomplete]', context: '', layer: 'surfaces' },
				])
			const paint = collectLeaves(TOKEN_NAMES.veneer)
				.filter(([path]) => ['btn', 'form', 'table'].includes(path[0] ?? ''))
				.map(([, name]) => name)
				.sort()
			expect(paint).toHaveLength(100)
			expect(
				declared
					.filter(({ sites }) =>
						sites.every(
							(site) =>
								site.selector === ':where(:root)' && site.context === '' && site.layer === 'theme',
						),
					)
					.map(({ name, sites }) => [name, sites.length]),
			).toEqual(paint.map((name) => [name, 1]))
			const rootless = adoptSheet(sheet.replace(/:where\(:root\)\s*\{[^}]*\}/u, ''))
			try {
				const remaining = collectSheetNames(rootless.sheet).map(({ name }) => name)
				expect(names.filter((name) => !remaining.includes(name))).toEqual(paint)
			} finally {
				rootless.release()
			}
			const incomplete = adoptSheet(sheet.replace('--vn-splitter-size: 50;', ''))
			try {
				const remaining = collectSheetNames(incomplete.sheet).map(({ name }) => name)
				expect(names.filter((name) => !remaining.includes(name))).toEqual(['--vn-splitter-size'])
			} finally {
				incomplete.release()
			}
			const modifiers = collectLeaves(CLASS_NAMES.veneer.modifiers).map(([, name]) => name)
			const colors = declared.filter(({ name }) => /^--vn-.*-color$/u.test(name))
			expect(colors.length).toBeGreaterThan(0)
			for (const { sites } of colors)
				expect(
					sites.every(
						({ layer, selector }) =>
							layer === 'modifiers' &&
							collectSelectorClasses(selector).some((name) => modifiers.includes(name)),
					),
				).toBe(true)
			const planted = adopted.sheet.insertRule(
				'@layer surfaces { [data-vn-drag] { --vn-drag-planted: initial; } }',
				adopted.sheet.cssRules.length,
			)
			expect(
				collectSheetNames(adopted.sheet)
					.map(({ name }) => name)
					.filter((name) => name.startsWith('--vn-')),
			).not.toEqual(names)
			adopted.sheet.deleteRule(planted)
			const late = adopted.sheet.insertRule(
				'@layer composables { [data-vn-drag] { --vn-drag-color: var(--bs-list-group-active-bg); } }',
				adopted.sheet.cssRules.length,
			)
			expect(
				collectSheetNames(adopted.sheet)
					.filter(({ name }) => /^--vn-.*-color$/u.test(name))
					.flatMap(({ sites }) => sites)
					.every(
						({ layer, selector }) =>
							layer === 'modifiers' &&
							collectSelectorClasses(selector).some((name) => modifiers.includes(name)),
					),
			).toBe(false)
			adopted.sheet.deleteRule(late)
			const missing = adoptSheet(
				sheet.replace(/\[data-vn-drag\]\.drag-[^{}]+\{\s*--vn-drag-color:[^}]+\}/gu, ''),
			)
			try {
				const remaining = collectSheetNames(missing.sheet)
					.map(({ name }) => name)
					.filter((name) => name.startsWith('--vn-'))
				expect(remaining).not.toEqual(names)
				expect(names.filter((name) => !remaining.includes(name))).toEqual(['--vn-drag-color'])
			} finally {
				missing.release()
			}
		} finally {
			adopted.release()
		}
	})

	it('declares Bootstrap component properties on registered components or native meters and never a root name, beside planted controls', () => {
		const adopted = adoptSheet(sheet)
		const stock = adoptSheet(bootstrap)
		try {
			const roots = collectSheetRootNames(stock.sheet)
			const leaves = collectLeaves(TOKEN_NAMES.bootstrap).map(([, name]) => name)
			const components = collectLeaves(CLASS_NAMES.veneer.components).map(([, name]) => name)
			const attributes = [
				...collectLeaves(ATTRIBUTE_NAMES),
				...collectLeaves(TOASTER_ATTRIBUTES),
			].map(([, name]) => name)
			const misplaced = () =>
				collectSheetNames(adopted.sheet)
					.filter(({ name }) => !name.startsWith('--vn-'))
					.filter(
						({ name, sites }) =>
							!leaves.includes(name) ||
							roots.includes(name) ||
							!sites.every(
								({ layer, selector }) =>
									(layer === 'elements' &&
										selector === ':where(meter)' &&
										name.startsWith('--bs-progress-')) ||
									(layer === 'components' &&
										collectSelectorClasses(selector).length > 0 &&
										collectSelectorClasses(selector).every((entry) =>
											components.includes(entry),
										)) ||
									(layer === 'composables' &&
										collectSelectorClasses(selector).length === 0 &&
										(selector.match(/\[[^\]]+\]/gu) ?? []).length > 0 &&
										(selector.match(/\[[^\]]+\]/gu) ?? []).every((part) =>
											attributes.includes(part.slice(1, -1).split('=')[0] ?? ''),
										)),
							),
					)
					.map(({ name }) => name)
			expect(
				collectSheetNames(adopted.sheet)
					.map(({ name }) => name)
					.filter((name) => !name.startsWith('--vn-')),
			).toEqual(
				expect.arrayContaining(['--bs-btn-hover-bg', '--bs-table-bg', '--bs-progress-bar-bg']),
			)
			expect(misplaced()).toEqual([])
			for (const [control, name] of [
				['@layer components { .btn-primary { --bs-primary: red; } }', '--bs-primary'],
				['@layer components { .vn-planted { --bs-invented: 1; } }', '--bs-invented'],
				['@layer surfaces { .btn-primary { --bs-btn-color: red; } }', '--bs-btn-color'],
				['@layer elements { :where(meter) { --bs-btn-color: red; } }', '--bs-btn-color'],
				['@layer elements { :where(div) { --bs-progress-bg: red; } }', '--bs-progress-bg'],
				['@layer composables { [data-planted] { --bs-toast-bg: red; } }', '--bs-toast-bg'],
				[
					"@layer composables { [data-vn-toaster] > .planted[data-vn-severity='alert'] { --bs-toast-bg: red; } }",
					'--bs-toast-bg',
				],
			] as const) {
				const index = adopted.sheet.insertRule(control, adopted.sheet.cssRules.length)
				expect(misplaced()).toEqual([name])
				adopted.sheet.deleteRule(index)
			}
		} finally {
			stock.release()
			adopted.release()
		}
	})

	it('pins every highlight name to the built styles sheet both ways, beside planted controls', () => {
		const names = Object.values(HIGHLIGHT_NAMES).sort()
		const readings = [
			sheet,
			sheet.replaceAll('::highlight(vn-match)', '::highlight(vn-planted)'),
			sheet.replace(/[^{}]*::highlight\(vn-match\)\s*\{[^}]*\}/gu, ''),
		].map((text) => {
			const adopted = adoptSheet(text)
			try {
				return [
					...new Set(
						scanSheetRules(adopted.sheet).flatMap(({ selector, layer }) =>
							Array.from(
								(selector ?? '').matchAll(/::highlight\(([^)]+)\)/gu),
								(match) => `${layer}:${match[1]}`,
							),
						),
					),
				].sort()
			} finally {
				adopted.release()
			}
		})
		expect(readings[0]).toEqual(names.map((name) => `composables:${name}`))
		expect(readings[1]).not.toEqual(readings[0])
		expect(readings[2]).toEqual([])
		expect(names).toEqual(['vn-match'])
	})

	it('pins every Veneer class leaf to the built styles sheet both ways', () => {
		const adopted = adoptSheet(sheet)
		try {
			const names = [...new Set(collectLeaves(CLASS_NAMES.veneer).map(([, name]) => name))].sort()
			expect(collectSheetClasses(adopted.sheet)).toEqual(names)
			const planted = adopted.sheet.insertRule(
				'@layer modifiers { [data-vn-drag].drag-planted { --vn-drag-color: initial; } }',
				adopted.sheet.cssRules.length,
			)
			expect(collectSheetClasses(adopted.sheet)).not.toEqual(names)
			adopted.sheet.deleteRule(planted)
			expect(collectSheetClasses(adopted.sheet)).not.toEqual(
				names.filter((name) => name !== CLASS_NAMES.veneer.modifiers.drag.success),
			)
			expect(collectSheetClasses(adopted.sheet)).toEqual(names)
		} finally {
			adopted.release()
		}
	})
})

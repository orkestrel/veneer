import sheet from '../../../dist/src/styles/index.css?raw'
import { requireValue } from '@orkestrel/test'
import { CLASS_NAMES, TOKEN_NAMES } from '@src/core'
import { describe, expect, it } from 'vitest'
import { LAYER_ORDER, LAYER_STATEMENT, collectLeaves, collectSelectorClasses } from '../../setup.js'
import {
	adoptSheet,
	collectSheetClasses,
	collectSheetNames,
	readAtPlacement,
	readLayerNames,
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
			const declared = collectSheetNames(adopted.sheet)
			const names = collectLeaves(TOKEN_NAMES.veneer)
				.map(([, name]) => name)
				.sort()
			expect(declared.map(({ name }) => name)).toEqual(names)
			for (const name of Object.values(TOKEN_NAMES.veneer.splitter))
				expect(requireValue(declared.find((entry) => entry.name === name)).sites).toEqual([
					{ selector: '[data-vn-splitter]', context: '', layer: 'surfaces' },
				])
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
			expect(collectSheetNames(adopted.sheet).map(({ name }) => name)).not.toEqual(names)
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
				const remaining = collectSheetNames(missing.sheet).map(({ name }) => name)
				expect(remaining).not.toEqual(names)
				expect(names.filter((name) => !remaining.includes(name))).toEqual(['--vn-drag-color'])
			} finally {
				missing.release()
			}
		} finally {
			adopted.release()
		}
	})

	it('pins every Veneer class leaf to the built styles sheet both ways', () => {
		const adopted = adoptSheet(sheet)
		try {
			const names = collectLeaves(CLASS_NAMES.veneer)
				.map(([, name]) => name)
				.sort()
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

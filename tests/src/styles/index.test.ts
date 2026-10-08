import sheet from '../../../dist/src/styles/index.css?raw'
import { requireValue } from '@orkestrel/test'
import { TOKEN_NAMES } from '@src/core'
import { describe, expect, it } from 'vitest'
import { LAYER_ORDER, LAYER_STATEMENT, collectLeaves } from '../../setup.js'
import {
	adoptSheet,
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
			const colors = declared.filter(({ sites }) =>
				sites.some(({ selector }) => selector.includes('[data-vn-color=')),
			)
			expect(colors.length).toBeGreaterThan(0)
			for (const { sites } of colors)
				expect(
					sites.every(
						({ layer, selector }) => layer === 'surfaces' && selector.includes('[data-vn-color='),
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
					.filter(({ sites }) => sites.some(({ selector }) => selector.includes('[data-vn-color=')))
					.flatMap(({ sites }) => sites)
					.every(
						({ layer, selector }) => layer === 'surfaces' && selector.includes('[data-vn-color='),
					),
			).toBe(false)
			adopted.sheet.deleteRule(late)
			const missing = adoptSheet(
				sheet.replace(/\[data-vn-drag\]\[data-vn-color=[^{}]+\{\s*--vn-drag-color:[^}]+\}/gu, ''),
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
})

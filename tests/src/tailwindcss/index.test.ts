import sheet from '../../../dist/src/tailwindcss/index.css?raw'
import { requireValue } from '@orkestrel/test'
import { describe, expect, it } from 'vitest'
import { CLASS_NAMES } from '../../../src/core/constants.js'
import { collectLeaves, LAYER_ORDER, LAYER_STATEMENT } from '../../setup.js'
import {
	adoptSheet,
	collectSheetClasses,
	readLayerNames,
	readPlacement,
	scanSheetRules,
} from '../../setupStyles.js'

describe('tailwindcss entry', () => {
	it('ships its declared order and writes no foreign layer or Bootstrap declarations', () => {
		const owned = ['base']
		const adopted = adoptSheet(sheet)
		try {
			expect(readPlacement(adopted.sheet).every((entry) => !entry.important)).toBe(true)
			expect(requireValue(adopted.sheet.cssRules[0]).cssText).toBe(LAYER_STATEMENT)
			expect(readLayerNames(adopted.sheet).slice(0, LAYER_ORDER.length)).toEqual(LAYER_ORDER)
			expect(
				scanSheetRules(adopted.sheet).filter(({ rule }) => rule instanceof CSSLayerBlockRule),
			).toHaveLength(1)
			expect(
				scanSheetRules(adopted.sheet)
					.filter(({ rule }) => rule instanceof CSSLayerBlockRule)
					.every(({ rule }) => rule instanceof CSSLayerBlockRule && owned.includes(rule.name)),
			).toBe(true)
			expect(
				readPlacement(adopted.sheet).every(
					(entry) => entry.layer !== undefined && owned.includes(entry.layer),
				),
			).toBe(true)
		} finally {
			adopted.release()
		}
		expect(/--bs-[\w-]+\s*:/u.test(sheet)).toBe(false)
	})
	it('declares no class name', () => {
		const adopted = adoptSheet(sheet)
		try {
			expect(collectSheetClasses(adopted.sheet)).toEqual([])
			for (const name of ['btn', 'collapse']) {
				const index = adopted.sheet.insertRule(
					`.${name} { color: red }`,
					adopted.sheet.cssRules.length,
				)
				expect(collectSheetClasses(adopted.sheet)).not.toEqual([])
				expect(collectSheetClasses(adopted.sheet)).toEqual([name])
				adopted.sheet.deleteRule(index)
			}
		} finally {
			adopted.release()
		}
	})
	it('excludes every Bootstrap name in one directive and exposes no source rule in CSSOM', () => {
		const statements = [...sheet.matchAll(/@source not inline\("([^"]+)"\);/gu)]
		expect(statements).toHaveLength(1)
		const names = requireValue(requireValue(statements[0])[1]).split(' ')
		const expected = collectLeaves(CLASS_NAMES.bootstrap)
			.map(([, name]) => name)
			.sort()
		expect(names).toEqual(expected)
		expect(names.slice(1)).not.toEqual(expected)
		expect([...names, 'evidence-appended'].sort()).not.toEqual(expected)
		const adopted = adoptSheet(sheet)
		try {
			expect(
				scanSheetRules(adopted.sheet).filter(({ rule }) => rule.cssText.startsWith('@source')),
			).toEqual([])
		} finally {
			adopted.release()
		}
	})
})

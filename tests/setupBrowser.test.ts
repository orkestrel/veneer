import { afterEach, describe, expect, it } from 'vitest'
import { createTeardown, requireValue } from '@orkestrel/test'
import plain from './fixtures/styles/plain.css?inline'
import layered from './fixtures/styles/layered.css?inline'
import adjacent from './fixtures/styles/adjacent.css?inline'
import lossy from './fixtures/styles/lossy.css?inline'
import reduced from './fixtures/styles/reduced.css?inline'
import placement from './fixtures/styles/placement.css?inline'
import {
	adoptSheet,
	flattenRules,
	readLayerNames,
	readPlacement,
	scanSheetRules,
} from './setupStyles.js'

const teardown = createTeardown()
afterEach(() => teardown.destroy())

describe('CSSOM instruments', () => {
	it('adopts and releases only its own sheet, including repeated release', () => {
		const previous = [...document.adoptedStyleSheets]
		const first = adoptSheet(plain)
		teardown.add(() => first.release())
		const second = adoptSheet(reduced)
		teardown.add(() => second.release())
		expect(document.adoptedStyleSheets).toEqual([...previous, first.sheet, second.sheet])
		expect(first.sheet.cssRules.length).toBeGreaterThan(0)
		first.release()
		first.release()
		expect(document.adoptedStyleSheets).toEqual([...previous, second.sheet])
		second.release()
		expect(document.adoptedStyleSheets).toEqual(previous)
	})

	it('compares layered and unlayered fixture sequences with nested grouping context', () => {
		const original = adoptSheet(plain)
		teardown.add(() => original.release())
		const wrapped = adoptSheet(layered)
		teardown.add(() => wrapped.release())
		expect(flattenRules(original.sheet)).toEqual(flattenRules(wrapped.sheet))
		expect(flattenRules(original.sheet).map((entry) => entry.selector)).toEqual([
			'.sample',
			'.contained',
			'.last',
		])
		expect(requireValue(flattenRules(original.sheet)[1]).context).toBe(
			'(min-width: 10px) and (display: grid) and panel (min-width: 5px)',
		)
		expect(scanSheetRules(wrapped.sheet).map((entry) => entry.rule.cssText)).toContainEqual(
			expect.stringContaining('.contained'),
		)
		expect(
			scanSheetRules(wrapped.sheet)
				.filter((entry) => entry.rule instanceof CSSStyleRule)
				.map((entry) => entry.layer),
		).toEqual(['foundation', 'foundation', 'foundation'])
	})

	it('merges adjacent selectors across layer blocks without losing declaration order', () => {
		const adopted = adoptSheet(adjacent)
		teardown.add(() => adopted.release())
		expect(flattenRules(adopted.sheet)).toEqual([
			{
				selector: '.sample',
				context: '',
				declarations: [
					{ property: 'color', value: 'red', important: false },
					{ property: 'margin-top', value: '1px', important: true },
				],
			},
		])
	})

	it('distinguishes changed values, importance, rule order, and media conditions', () => {
		const original = adoptSheet(plain)
		teardown.add(() => original.release())
		for (const text of [
			plain.replace('red', 'blue'),
			plain.replace('!important', ''),
			requireValue(/\.last\s*\{[^}]*\}/u.exec(plain)?.[0]) +
				plain.replace(/\.last\s*\{[^}]*\}/u, ''),
			plain.replace('min-width: 10px', 'min-width: 11px'),
		]) {
			const control = adoptSheet(text)
			teardown.add(() => control.release())
			expect(flattenRules(control.sheet)).not.toEqual(flattenRules(original.sheet))
		}
	})

	it('records the duplicate and unsupported declaration loss that requires Node text equality', () => {
		const original = adoptSheet(lossy)
		teardown.add(() => original.release())
		const control = adoptSheet(reduced)
		teardown.add(() => control.release())
		expect(lossy).not.toBe(reduced)
		expect(flattenRules(original.sheet)).toEqual(flattenRules(control.sheet))
	})

	it('reads statement and block names and reports planted layered importance', () => {
		const adopted = adoptSheet(placement)
		teardown.add(() => adopted.release())
		expect(readLayerNames(adopted.sheet)).toEqual(['first', 'second', 'first', 'first.nested', ''])
		expect(readPlacement(adopted.sheet)).toEqual([
			{ selector: '.sample', property: 'color', important: false, layered: true, layer: 'first' },
			{
				selector: '.sample',
				property: 'margin-top',
				important: true,
				layered: true,
				layer: 'first',
			},
			{
				selector: '.nested',
				property: 'display',
				important: false,
				layered: true,
				layer: 'first.nested',
			},
			{
				selector: '.outside',
				property: 'color',
				important: true,
				layered: false,
				layer: undefined,
			},
			{
				selector: '.outside',
				property: 'opacity',
				important: false,
				layered: false,
				layer: undefined,
			},
			{ selector: '.anonymous', property: 'color', important: true, layered: true, layer: '' },
		])
		expect(
			readPlacement(adopted.sheet).filter((entry) => entry.important && entry.layered),
		).toHaveLength(2)
	})

	it('returns empty readings for an empty sheet', () => {
		const adopted = adoptSheet('')
		teardown.add(() => adopted.release())
		expect(scanSheetRules(adopted.sheet)).toEqual([])
		expect(flattenRules(adopted.sheet)).toEqual([])
		expect(readLayerNames(adopted.sheet)).toEqual([])
		expect(readPlacement(adopted.sheet)).toEqual([])
	})
})

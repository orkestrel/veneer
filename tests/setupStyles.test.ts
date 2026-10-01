import { afterEach, describe, expect, it } from 'vitest'
import { createTeardown, requireValue } from '@orkestrel/test'
import plain from './fixtures/styles/plain.css?inline'
import layered from './fixtures/styles/layered.css?inline'
import adjacent from './fixtures/styles/adjacent.css?inline'
import lossy from './fixtures/styles/lossy.css?inline'
import reduced from './fixtures/styles/reduced.css?inline'
import placement from './fixtures/styles/placement.css?inline'
import {
	collectSheetClasses,
	adoptSheet,
	flattenRules,
	readLayerNames,
	readPlacement,
	readLayerExceptions,
	scanSheetRules,
	readSequences,
	readKeyframes,
	collectSheetNames,
	collectSheetRootNames,
} from './setupStyles.js'
import { CLASS_SHEET_SAMPLE, CLASS_SHEET_NAMES } from './setup.js'

const teardown = createTeardown()
afterEach(() => teardown.destroy())

describe('CSSOM instruments', () => {
	it('reads classes at every layer and nesting depth and round-trips escaped identifiers', () => {
		const sheet = new CSSStyleSheet()
		sheet.replaceSync(CLASS_SHEET_SAMPLE)
		expect(collectSheetClasses(sheet)).toEqual(CLASS_SHEET_NAMES)
		expect(collectSheetClasses(sheet)).not.toContain('frame-control')
		for (const name of ['10', '-offset', 'a:b', 'a.b', 'café', 'space name', 'bracket[name]']) {
			sheet.replaceSync(`.${CSS.escape(name)} { color: red }`)
			expect(collectSheetClasses(sheet)).toEqual([name])
		}
		expect(collectSheetClasses(new CSSStyleSheet())).toEqual([])
	})
	it('reads layer exception candidates with grouping kinds and container names', () => {
		const sheet = new CSSStyleSheet()
		sheet.replaceSync(
			'@layer bootstrap { .sample { color: red !important; width: 1px } @media print { .sample { color: blue !important } } @supports (display: grid) { @container panel (min-width: 5px) { .sample { display: grid !important } } } } @layer other { .other { opacity: .5 !important } } .outside { color: red !important }',
		)
		expect(readLayerExceptions(sheet)).toEqual([
			{ selector: '.sample', property: 'color', condition: 'all', layer: 'bootstrap' },
			{ selector: '.sample', property: 'color', condition: '@media print', layer: 'bootstrap' },
			{
				selector: '.sample',
				property: 'display',
				condition: '@supports (display: grid) and @container panel (min-width: 5px)',
				layer: 'bootstrap',
			},
			{ selector: '.other', property: 'opacity', condition: 'all', layer: 'other' },
		])
		sheet.replaceSync('@container (min-width: 5px) { .sample { color: red } }')
		expect(readSequences(sheet).normal).toEqual([
			{
				selector: '.sample',
				property: 'color',
				value: 'red',
				context: '@container (min-width: 5px)',
			},
		])
		expect(readLayerExceptions(sheet)).toEqual([])
	})
	it('keeps whole-sheet priority order across intervening selectors and hoisted media rules', () => {
		const sheet = new CSSStyleSheet()
		sheet.replaceSync(
			'@media (min-width: 10px) { .sample { color: red; opacity: .5 !important; width: 1px; height: 2px !important } .other { color: blue } } .sample { color: green }',
		)
		expect(readSequences(sheet)).toEqual({
			normal: [
				{
					selector: '.sample',
					context: '@media (min-width: 10px)',
					property: 'color',
					value: 'red',
				},
				{
					selector: '.sample',
					context: '@media (min-width: 10px)',
					property: 'width',
					value: '1px',
				},
				{
					selector: '.other',
					context: '@media (min-width: 10px)',
					property: 'color',
					value: 'blue',
				},
				{ selector: '.sample', context: '', property: 'color', value: 'green' },
			],
			important: [
				{
					selector: '.sample',
					context: '@media (min-width: 10px)',
					property: 'opacity',
					value: '0.5',
				},
				{
					selector: '.sample',
					context: '@media (min-width: 10px)',
					property: 'height',
					value: '2px',
				},
			],
		})
		const regrouped = new CSSStyleSheet()
		regrouped.replaceSync(
			'@layer bootstrap { @media (min-width: 10px) { .sample { color: red; width: 1px } .other { color: blue } } } @media (min-width: 10px) { .sample { opacity: .5 !important; height: 2px !important } } @layer bootstrap { .sample { color: green } }',
		)
		expect(readSequences(regrouped)).toEqual(readSequences(sheet))
		const changed = new CSSStyleSheet()
		for (const text of [
			'@media (min-width: 10px) { .sample { color: red !important; opacity: .5 !important; width: 1px; height: 2px !important } .other { color: blue } } .sample { color: green }',
			'@media (min-width: 10px) { .sample { width: 1px; opacity: .5 !important; color: red; height: 2px !important } .other { color: blue } } .sample { color: green }',
			'@media (min-width: 10px) { .sample { color: red; height: 2px !important; width: 1px; opacity: .5 !important } .other { color: blue } } .sample { color: green }',
		]) {
			changed.replaceSync(text)
			expect(readSequences(changed)).not.toEqual(readSequences(sheet))
		}
	})

	it('reads animation steps, declarations, conditions, and layer and detects deletion or relocation', () => {
		const sheet = new CSSStyleSheet()
		sheet.replaceSync(
			'@layer bootstrap { @media (min-width: 10px) { @keyframes pulse { from { opacity: 0; color: red } 50%, to { opacity: 1 } } } }',
		)
		const baseline = readKeyframes(sheet)
		expect(baseline).toEqual([
			{
				name: 'pulse',
				layer: 'bootstrap',
				context: '@media (min-width: 10px)',
				frames: [
					{
						keyText: '0%',
						declarations: [
							{ property: 'opacity', value: '0', important: false },
							{ property: 'color', value: 'red', important: false },
						],
					},
					{
						keyText: '50%, 100%',
						declarations: [{ property: 'opacity', value: '1', important: false }],
					},
				],
			},
		])
		const animation = requireValue(
			scanSheetRules(sheet).find(({ rule }) => rule instanceof CSSKeyframesRule),
		).rule
		if (!(animation instanceof CSSKeyframesRule)) throw new Error('Expected an animation')
		animation.deleteRule('50%, 100%')
		expect(requireValue(readKeyframes(sheet)[0]).frames).toHaveLength(1)
		expect(readKeyframes(sheet)).not.toEqual(baseline)
		animation.appendRule('50%, to { opacity: .5 }')
		expect(readKeyframes(sheet)).not.toEqual(baseline)
		sheet.replaceSync(
			'@media (min-width: 10px) { @keyframes pulse { from { opacity: 0; color: red } 50%, to { opacity: 1 } } }',
		)
		expect(readKeyframes(sheet)).not.toEqual(baseline)
		expect(requireValue(readKeyframes(sheet)[0]).layer).toBeUndefined()
	})

	it('collects sorted custom names and ordered sites including frame declarations', () => {
		const sheet = new CSSStyleSheet()
		sheet.replaceSync(
			':root { --bs-zeta: 1; --bs-alpha: 2; } @layer bootstrap { .sample { --bs-alpha: 3 } @media print { .sample { --bs-alpha: 4; --other: 1 } } @keyframes pulse { to { --bs-alpha: 5 } } }',
		)
		expect(collectSheetNames(sheet)).toEqual([
			{
				name: '--bs-alpha',
				sites: [
					{ selector: ':root', context: '', layer: undefined },
					{ selector: '.sample', context: '', layer: 'bootstrap' },
					{ selector: '.sample', context: '@media print', layer: 'bootstrap' },
					{ selector: '100%', context: '@keyframes pulse', layer: 'bootstrap' },
				],
			},
			{ name: '--bs-zeta', sites: [{ selector: ':root', context: '', layer: undefined }] },
			{
				name: '--other',
				sites: [{ selector: '.sample', context: '@media print', layer: 'bootstrap' }],
			},
		])
	})

	it('classifies only unconditional roots through the Bootstrap wrapper and distinguishes absent from empty roots', () => {
		const sheet = new CSSStyleSheet()
		sheet.replaceSync(
			':root, [data-bs-theme="light"] { --bs-alpha: 1 } @layer bootstrap { :root { --bs-zeta: ; } [data-bs-theme=dark] { --bs-dark: 2 } [data-bs-theme=dark] .child { --bs-descendant: 3 } :root, .child { --bs-mixed: 4 } @media print { :root { --bs-conditional: 5 } } @layer nested { :root { --bs-nested: 6 } } } @layer other { :root { --bs-other: 7 } }',
		)
		expect(collectSheetRootNames(sheet)).toEqual(['--bs-alpha', '--bs-dark', '--bs-zeta'])
		sheet.replaceSync(':root { color: red }')
		expect(collectSheetRootNames(sheet)).toEqual([])
		sheet.replaceSync('@media print { :root { --bs-conditional: 1 } }')
		expect(() => collectSheetRootNames(sheet)).toThrow('no top-level')
	})

	it('records Chromium retaining the empty custom property and discarding the WebKit sticky fallback', () => {
		const sheet = new CSSStyleSheet()
		sheet.replaceSync(
			'.sample { --bs-btn-font-family: ; position: -webkit-sticky !important; position: sticky !important; }',
		)
		expect(readSequences(sheet)).toEqual({
			normal: [{ selector: '.sample', context: '', property: '--bs-btn-font-family', value: '' }],
			important: [{ selector: '.sample', context: '', property: 'position', value: 'sticky' }],
		})
		expect(collectSheetNames(sheet)).toEqual([
			{
				name: '--bs-btn-font-family',
				sites: [{ selector: '.sample', context: '', layer: undefined }],
			},
		])
		const fallback = new CSSStyleSheet()
		fallback.replaceSync('.sample { position: -webkit-sticky !important }')
		expect(readSequences(fallback)).toEqual({ normal: [], important: [] })
	})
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
			'@media (min-width: 10px) and @supports (display: grid) and @container panel (min-width: 5px)',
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
		expect(readSequences(adopted.sheet)).toEqual({ normal: [], important: [] })
		expect(readKeyframes(adopted.sheet)).toEqual([])
		expect(collectSheetNames(adopted.sheet)).toEqual([])
		expect(() => collectSheetRootNames(adopted.sheet)).toThrow('no top-level')
	})
})

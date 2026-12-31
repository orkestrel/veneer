import { afterEach, describe, expect, it } from 'vitest'
import { createTeardown, requireValue } from '@orkestrel/test'
import { adoptSheet, readToken, render } from '@orkestrel/test/browser'
import { CLASS_NAMES, TOKEN_NAMES } from '@src/core'
import bootstrap from '../dist/src/bootstrap/index.css?raw'
import styles from '../dist/src/styles/index.css?raw'
import plain from './fixtures/styles/plain.css?inline'
import layered from './fixtures/styles/layered.css?inline'
import adjacent from './fixtures/styles/adjacent.css?inline'
import lossy from './fixtures/styles/lossy.css?inline'
import reduced from './fixtures/styles/reduced.css?inline'
import placement from './fixtures/styles/placement.css?inline'
import {
	CARET_CONTROLS,
	SYNTAX_FAMILIES,
	THEME_INKS,
	THEME_KEYS,
	buildControlComponents,
	buildDragCells,
	buildPackBars,
	buildPaintRows,
	buildSolidBar,
	buildSortTable,
	buildSyntaxBars,
	collectLayerClasses,
	collectMisplacedAtRules,
	collectMisplacedNames,
	collectSheetClasses,
	collectSheetNames,
	collectSheetRootNames,
	extractSelectors,
	flattenRules,
	inferAdmission,
	inferTwin,
	readAtPlacement,
	readChromiumMajor,
	readControlStyles,
	readDeclarations,
	readDragItem,
	readKeyframes,
	readLayerExceptions,
	readPlacement,
	readRedeclarations,
	readScopeBounds,
	readScopes,
	readSequences,
	readSortMark,
	scanSheetRules,
	scanSyntaxVerdicts,
	visitDragCells,
	measureCaretOffset,
	measureCaretSpace,
} from './setupStyles.js'
import { CLASS_SHEET_SAMPLE, CLASS_SHEET_NAMES, collectLeaves } from './setup.js'

const teardown = createTeardown()
describe('CSSOM instruments', () => {
	afterEach(() => teardown.destroy())

	it('reads control geometry and paint and detects a changed declaration', () => {
		const fixture = render('<button>Action</button>')
		teardown.add(() => fixture.remove())
		const button = requireValue(fixture.querySelector('button'))
		const before = readControlStyles(button)
		const control = adoptSheet('button { padding: 19px; border-radius: 23px }')
		teardown.add(() => control.release())
		expect(readControlStyles(button)).not.toEqual(before)
		expect(readControlStyles(button)).toMatchObject({ padding: '19px', 'border-radius': '23px' })
	})

	it('builds measured Bootstrap component fixtures including compound forms and indicators', () => {
		const markup = buildControlComponents()
		expect(markup.some((entry) => entry.includes('btn-close'))).toBe(true)
		expect(markup.some((entry) => entry.includes('btn-outline-danger'))).toBe(true)
		expect(markup.some((entry) => entry.includes('form-floating'))).toBe(true)
		expect(markup.some((entry) => entry.includes('input-group'))).toBe(true)
		expect(markup.some((entry) => entry.includes('data-bs-slide-to'))).toBe(true)
		for (const entry of markup) {
			const fixture = render(entry)
			try {
				expect(fixture.querySelectorAll('[data-control]')).toHaveLength(1)
			} finally {
				fixture.remove()
			}
		}
	})

	it('reads classes at every layer and nesting depth and round-trips escaped identifiers', () => {
		const sheet = new CSSStyleSheet()
		sheet.replaceSync(CLASS_SHEET_SAMPLE)
		expect(collectSheetClasses(sheet)).toEqual(CLASS_SHEET_NAMES)
		expect(collectSheetClasses(sheet)).not.toContain('frame-control')
		for (const name of ['10', '-offset', 'a:b', 'a.b', 'café', 'space name', 'bracket[name]']) {
			sheet.replaceSync(`.${CSS.escape(name)} { color: red }`)
			expect(collectSheetClasses(sheet)).toEqual([name])
		}
		sheet.replaceSync('@layer a { @scope (.zone) to (.hole) { .inner { color: red } } }')
		expect(collectSheetClasses(sheet)).toEqual(['hole', 'inner', 'zone'])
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

	it('reads nested container declarations with their media context and layer beside a flat control', () => {
		const sheet = new CSSStyleSheet()
		sheet.replaceSync('@layer x { .container { @media (min-width: 40rem) { max-width: 40rem } } }')
		const flat = new CSSStyleSheet()
		flat.replaceSync('.container { max-width: 40rem }')
		const block = requireValue(sheet.cssRules[0])
		if (!(block instanceof CSSLayerBlockRule)) throw new Error('Expected a layer block')
		const container = requireValue(block.cssRules[0])
		if (!(container instanceof CSSStyleRule)) throw new Error('Expected a style rule')
		const media = requireValue(container.cssRules[0])
		if (!(media instanceof CSSMediaRule)) throw new Error('Expected a media rule')
		const declaration = requireValue(media.cssRules[0])
		if (!(declaration instanceof CSSNestedDeclarations))
			throw new Error('Expected nested declarations')
		const entries = scanSheetRules(sheet).map(({ rule, context, layer, selector }) => ({
			rule: rule.constructor.name,
			context,
			layer: layer ?? '<undefined>',
			selector: selector ?? '<undefined>',
		}))
		const control = scanSheetRules(flat).map(({ rule, context, layer, selector }) => ({
			rule: rule.constructor.name,
			context,
			layer: layer ?? '<undefined>',
			selector: selector ?? '<undefined>',
		}))
		console.info(
			'Nested container reading',
			JSON.stringify({ entries, control, grouping: container instanceof CSSGroupingRule }),
		)
		expect(declaration.style.getPropertyValue('max-width')).toBe('40rem')
		expect(control).toEqual([
			{ rule: 'CSSStyleRule', context: '', layer: '<undefined>', selector: '.container' },
		])
		expect(requireValue(flat.cssRules[0]) instanceof CSSStyleRule).toBe(true)
		expect(entries).toEqual([
			{ rule: 'CSSLayerBlockRule', context: '', layer: '<undefined>', selector: '<undefined>' },
			{ rule: 'CSSStyleRule', context: '', layer: 'x', selector: '.container' },
			{ rule: 'CSSMediaRule', context: '', layer: 'x', selector: '<undefined>' },
			{
				rule: 'CSSNestedDeclarations',
				context: '@media (min-width: 40rem)',
				layer: 'x',
				selector: '.container',
			},
		])
	})
	it('omits nested style rules and their descendants beside a flat control', () => {
		const nested = new CSSStyleSheet()
		nested.replaceSync('.a { &.b { color: red } }')
		const grouped = new CSSStyleSheet()
		grouped.replaceSync(
			'.a { @media (min-width: 1px) { &.b { color: red; @supports (display: block) { background-color: red } } } }',
		)
		const flat = new CSSStyleSheet()
		flat.replaceSync('.a.b { color: red }')
		expect(scanSheetRules(nested)).toEqual([
			{ rule: nested.cssRules[0], selector: '.a', context: '', layer: undefined },
		])
		const parent = requireValue(grouped.cssRules[0])
		if (!(parent instanceof CSSStyleRule)) throw new Error('Expected a style rule')
		expect(scanSheetRules(grouped)).toEqual([
			{ rule: parent, selector: '.a', context: '', layer: undefined },
			{ rule: parent.cssRules[0], selector: undefined, context: '', layer: undefined },
		])
		expect(scanSheetRules(flat)).toEqual([
			{ rule: flat.cssRules[0], selector: '.a.b', context: '', layer: undefined },
		])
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

	it('reports planted layered importance', () => {
		const adopted = adoptSheet(placement)
		teardown.add(() => adopted.release())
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
		expect(readPlacement(adopted.sheet)).toEqual([])
		expect(readSequences(adopted.sheet)).toEqual({ normal: [], important: [] })
		expect(readKeyframes(adopted.sheet)).toEqual([])
		expect(collectSheetNames(adopted.sheet)).toEqual([])
		expect(() => collectSheetRootNames(adopted.sheet)).toThrow('no top-level')
	})
})

describe('Chromium instruments', () => {
	it('reads the live Chromium major and refuses a planted user agent', () => {
		expect(Number.isSafeInteger(readChromiumMajor())).toBe(true)
		expect(readChromiumMajor()).toBeGreaterThanOrEqual(100)
		expect(readChromiumMajor('Chrome/141.0.0.0')).toBe(141)
		expect(readChromiumMajor('HeadlessChrome/153.0.0.0')).toBe(153)
		for (const agent of ['Firefox/141.0', 'Chrome/0.0', 'Chrome/99999999999999999999.0'])
			expect(() => readChromiumMajor(agent)).toThrow('Chromium major')
	})
})

describe('layer class instruments', () => {
	it('collects classes within qualified layers through nested selectors and conditions', () => {
		const sheet = new CSSStyleSheet()
		sheet.replaceSync(
			'.bare { opacity: .5 } @layer example { .sample { &.nested { opacity: .5 } } @media (min-width: 1px) { .sample { opacity: .5 } } @layer inner { .child { opacity: .5 } } } @layer utilities { .sample { opacity: .5 } } @keyframes sample { to { opacity: .5 } }',
		)
		expect(collectLayerClasses(sheet)).toEqual(
			new Map([
				[undefined, ['bare']],
				['example', ['nested', 'sample']],
				['example.inner', ['child']],
				['utilities', ['sample']],
			]),
		)
		sheet.insertRule('@layer example { .planted { opacity: .5 } }')
		expect(collectLayerClasses(sheet).get('example')).toEqual(['nested', 'planted', 'sample'])
		expect(collectLayerClasses(new CSSStyleSheet())).toEqual(new Map())
	})
})

describe('at-rule placement instruments', () => {
	it('reads at-rules with qualified layers and skips style and condition rules', () => {
		const sheet = new CSSStyleSheet()
		sheet.replaceSync(
			"@layer reset, composables; @keyframes outside { to { opacity: 0 } } @property --vn-probe { syntax: '<length>'; inherits: false; initial-value: 0px; } @font-face { font-family: Harbor; src: local(Arial); } @counter-style marks { system: cyclic; symbols: '*'; } @layer composables { .sample { color: red } @keyframes pulse { to { opacity: 0 } } @media (min-width: 1px) { @keyframes wide { to { opacity: 0 } } } @layer bootstrap { @keyframes nested { to { opacity: 0 } } } @layer inner, outer; }",
		)
		expect(readAtPlacement(sheet)).toEqual([
			{ keyword: '@layer', name: 'reset, composables', layer: undefined },
			{ keyword: '@keyframes', name: 'outside', layer: undefined },
			{ keyword: '@property', name: '--vn-probe', layer: undefined },
			{ keyword: '@font-face', name: 'Harbor', layer: undefined },
			{ keyword: '@counter-style', name: 'marks', layer: undefined },
			{ keyword: '@layer', name: 'composables', layer: undefined },
			{ keyword: '@keyframes', name: 'pulse', layer: 'composables' },
			{ keyword: '@keyframes', name: 'wide', layer: 'composables' },
			{ keyword: '@layer', name: 'composables.bootstrap', layer: 'composables' },
			{ keyword: '@keyframes', name: 'nested', layer: 'composables.bootstrap' },
			{ keyword: '@layer', name: 'composables.inner, composables.outer', layer: 'composables' },
		])
		sheet.replaceSync('.sample { color: red } @media print { .sample { color: blue } }')
		expect(readAtPlacement(sheet)).toEqual([])
		expect(readAtPlacement(new CSSStyleSheet())).toEqual([])
	})
})

describe('sortable matrix instruments', () => {
	afterEach(() => teardown.destroy())

	const group = CLASS_NAMES.bootstrap.components.list.group
	const responsive = Object.entries(group.horizontal)
		.filter(([key]) => key !== 'base')
		.map(([, name]) => name)

	it('builds every list-group variant in both modes and refuses a sheet missing a breakpoint', () => {
		const sheet = new CSSStyleSheet()
		const text = responsive
			.map(
				(name, index) =>
					`@media (min-width: ${600 + index}px) { .${name} { flex-direction: row } }`,
			)
			.join(' ')
		sheet.replaceSync(text)
		const cells = buildDragCells(sheet)
		expect(new Set(cells.map(({ name }) => name)).size).toBe(cells.length)
		for (const [index, name] of responsive.entries()) {
			for (const theme of ['light', 'dark']) {
				expect(cells).toContainEqual(
					expect.objectContaining({
						name: `${name} at ${599 + index}px ${theme}`,
						width: 599 + index,
						row: false,
					}),
				)
				expect(cells).toContainEqual(
					expect.objectContaining({
						name: `${name} at ${600 + index}px ${theme}`,
						width: 600 + index,
						row: true,
					}),
				)
			}
		}
		const template = document.createElement('template')
		const placed = cells.map(({ markup }) => {
			template.innerHTML = markup
			const host = requireValue(template.content.querySelector('ul[data-vn-drag]'))
			return {
				theme: template.content.firstElementChild?.getAttribute('data-bs-theme'),
				host: [...host.classList],
				item: [...requireValue(host.lastElementChild).classList],
				items: host.children.length,
			}
		})
		expect(new Set(placed.map(({ items }) => items))).toEqual(new Set([3]))
		expect(new Set(placed.map(({ theme }) => theme))).toEqual(new Set(['light', 'dark']))
		const hosts = new Set(placed.flatMap(({ host }) => host))
		const items = new Set(placed.flatMap(({ item }) => item))
		expect(
			[group.flush, group.numbered, ...Object.values(group.horizontal)].filter(
				(name) => !hosts.has(name),
			),
		).toEqual([])
		expect(
			[
				...Object.values(group.item),
				CLASS_NAMES.bootstrap.composables.active,
				CLASS_NAMES.bootstrap.components.disabled,
			].filter((name) => !items.has(name)),
		).toEqual([])
		const partial = new CSSStyleSheet()
		partial.replaceSync(text.slice(0, text.lastIndexOf('@media')))
		expect(() => buildDragCells(partial)).toThrow(`no min-width boundary for ${responsive.at(-1)}`)
	})

	it('visits each cell at its width, removes its fixture, and restores the viewport after a failure', async () => {
		const start = [innerWidth, innerHeight]
		const sheet = new CSSStyleSheet()
		sheet.replaceSync(
			responsive
				.map(
					(name, index) =>
						`@media (min-width: ${600 + index}px) { .${name} { flex-direction: row } }`,
				)
				.join(' '),
		)
		const cells = buildDragCells(sheet).filter(({ name }) =>
			['plain light', `${responsive[0]} at 599px dark`, `${responsive[1]} at 601px light`].includes(
				name,
			),
		)
		const visited: unknown[] = []
		await visitDragCells(cells, (host, cell) => {
			visited.push([cell.name, host.isConnected, innerWidth])
		})
		expect(visited).toEqual(cells.map(({ name, width }) => [name, true, width ?? start[0]]))
		expect([innerWidth, innerHeight]).toEqual(start)
		expect(document.querySelector('[data-vn-drag]')).toBeNull()
		await expect(
			visitDragCells(cells.slice(1), () => {
				throw new Error('Visitor refused the cell')
			}),
		).rejects.toThrow('Visitor refused the cell')
		expect([innerWidth, innerHeight]).toEqual(start)
		expect(document.querySelector('[data-vn-drag]')).toBeNull()
	})

	it('reads the item box, the numbered marker, and the radii, and sees a border change the box', () => {
		const adopted = adoptSheet(
			"li { display: block; box-sizing: content-box; width: 10px; height: 5px; border: 0 solid; border-radius: 1px 2px 3px 4px } li::before { content: 'A' } li.raised { border-top-width: 2px }",
		)
		teardown.add(() => adopted.release())
		const fixture = render('<ul><li></li></ul>')
		teardown.add(() => fixture.remove())
		const item = requireValue(fixture.querySelector('li'))
		const reading = readDragItem(item)
		const { x, y } = item.getBoundingClientRect()
		expect(reading).toEqual({
			box: [x, y, 10, 5],
			marker: '"A"',
			radii: ['1px', '2px', '3px', '4px'],
		})
		item.classList.add('raised')
		expect(readDragItem(item).box).toEqual([x, y, 10, 7])
	})
})

describe('sort mark instruments', () => {
	afterEach(() => teardown.destroy())

	it('builds a sortable table with three header buttons and a text header in the requested mode', () => {
		const template = document.createElement('template')
		const placed = ['light', 'dark'].map((theme) => {
			template.innerHTML = buildSortTable(theme)
			const table = requireValue(template.content.querySelector('table[data-vn-table]'))
			return {
				theme: template.content.firstElementChild?.getAttribute('data-bs-theme'),
				table: [...table.classList],
				buttons: Array.from(table.querySelectorAll('thead th > button'), (button) => [
					button.textContent,
					[...button.classList],
				]),
				headers: Array.from(table.querySelectorAll('thead th'), (header) => header.textContent),
				cells: Array.from(table.querySelectorAll('tbody tr'), (row) => row.children.length),
			}
		})
		const { btn, table } = CLASS_NAMES.bootstrap.components
		const button = [btn.base, btn.link, CLASS_NAMES.bootstrap.utilities.p['0']]
		expect(placed).toEqual(
			['light', 'dark'].map((theme) => ({
				theme,
				table: [table.base],
				buttons: ['Reference', 'Service', 'Parcels'].map((name) => [name, button]),
				headers: ['Reference', 'Service', 'Parcels', 'Destination'],
				cells: [4, 4],
			})),
		)
	})

	it('reads the content, the borders, the text color match, and where the drawn corner points, beside planted controls', () => {
		const adopted = adoptSheet(
			"button { color: rgb(10, 20, 30) } button::after { display: inline-block; width: 4px; height: 4px; content: ''; border: 0 solid; border-right-width: 2px; border-bottom-width: 2px } .up::after { transform: translateY(35%) rotate(-135deg) } .right::after { transform: rotate(-45deg) } .down::after { transform: rotate(45deg) } .left::after { transform: rotate(135deg) } .single::after { border-bottom-width: 0 } .opposite::after { border-width: 0 2px } .tinted::after { border-right-color: rgb(200, 0, 0) } .bare::after { content: none; border-width: 0 }",
		)
		teardown.add(() => adopted.release())
		const fixture = render('<button type="button">Parcels</button>')
		teardown.add(() => fixture.remove())
		const button = requireValue(fixture.querySelector('button'))
		const readings = [
			'',
			'up',
			'right',
			'down',
			'left',
			'single',
			'opposite',
			'tinted',
			'bare',
		].map((name) => {
			button.className = name
			return [name, readSortMark(button)]
		})
		const drawn = { content: '""', widths: ['0px', '2px', '2px', '0px'], current: true }
		expect(readings).toEqual([
			['', { ...drawn, vertex: undefined }],
			['up', { ...drawn, vertex: 'up' }],
			['right', { ...drawn, vertex: 'right' }],
			['down', { ...drawn, vertex: 'down' }],
			['left', { ...drawn, vertex: 'left' }],
			['single', { ...drawn, widths: ['0px', '2px', '0px', '0px'], vertex: undefined }],
			['opposite', { ...drawn, widths: ['0px', '2px', '0px', '2px'], vertex: undefined }],
			['tinted', { ...drawn, current: false, vertex: undefined }],
			[
				'bare',
				{
					content: 'none',
					widths: ['0px', '0px', '0px', '0px'],
					current: false,
					vertex: undefined,
				},
			],
		])
	})
})

describe('theme pack instruments', () => {
	afterEach(() => teardown.destroy())

	it('reads each scope with its bounds, layer, and own rules, an empty scope included, beside an unscoped control', () => {
		const adopted = adoptSheet(
			"@layer theme { @scope ([data-vn-theme='harbor']) to ([data-vn-theme]) {} } @layer theme { @scope ([data-vn-theme='meadow']) to ([data-vn-theme]) { :scope { --vn-probe: light; } .pier { color: red; } } } @scope (.dock) { .berth { color: blue; } } .unscoped { color: green; }",
		)
		teardown.add(() => adopted.release())
		expect(readScopes(adopted.sheet)).toEqual([
			{ start: '[data-vn-theme="harbor"]', end: '[data-vn-theme]', layer: 'theme', rules: [] },
			{
				start: '[data-vn-theme="meadow"]',
				end: '[data-vn-theme]',
				layer: 'theme',
				rules: [
					{
						selector: ':scope',
						context: '',
						declarations: [{ property: '--vn-probe', value: 'light', important: false }],
					},
					{
						selector: '.pier',
						context: '',
						declarations: [{ property: 'color', value: 'red', important: false }],
					},
				],
			},
			{
				start: '.dock',
				end: undefined,
				layer: undefined,
				rules: [
					{
						selector: '.berth',
						context: '',
						declarations: [{ property: 'color', value: 'blue', important: false }],
					},
				],
			},
		])
		expect(flattenRules(adopted.sheet).map(({ selector }) => selector)).toEqual([
			':scope',
			'.pier',
			'.berth',
			'.unscoped',
		])
		const empty = adoptSheet('')
		teardown.add(() => empty.release())
		expect(readScopes(empty.sheet)).toEqual([])
	})

	it('derives the focus admission in the reset layer and refuses, each alone, another property, a value that names no ring token, a selector with no :focus-visible, and a class that Bootstrap gives an outline, beside a rule that meets it and the same rule in another layer', () => {
		const stock = new CSSStyleSheet()
		stock.replaceSync(
			'.dropdown-item:focus-visible { color: var(--bs-dropdown-link-hover-color) } .btn:focus-visible { outline: 0; box-shadow: var(--bs-btn-focus-box-shadow) } .dropdown-item.active { color: var(--bs-dropdown-link-active-color) } .list-group-item { color: var(--bs-list-group-color) } .modal { outline: 0 }',
		)
		const rules = [
			'@layer reset { :where(.dropdown-item):where(:focus-visible) { outline-offset: calc(var(--bs-focus-ring-width) * -1) } }',
			'@layer reset { :where(.dropdown-item):where(.active:focus-visible) { outline-color: color-mix(in srgb, var(--bs-white) calc(var(--vn-btn-focus-opacity) * 100%), transparent) } }',
			'@layer reset { :where(.dropdown-item):where(:focus-visible) { outline-color: var(--bs-black) } }',
			'@layer reset { :where(.dropdown-item) { outline-color: var(--bs-focus-ring-color) } }',
			'@layer reset { :where(.modal):where(:focus-visible) { outline-offset: calc(var(--bs-focus-ring-width) * -1) } }',
			'@layer reset { :where(.dropdown-item):where(.active:focus-visible) { outline-color: color-mix(in srgb, currentcolor 50%, transparent) } }',
			'@layer reset { :where(.list-group-item):where(:focus-visible) { outline-offset: calc(var(--bs-focus-ring-width) * -1); color: var(--bs-body-color) } }',
			'@layer reset { :where(.btn):where(:focus-visible) { outline-offset: calc(var(--bs-focus-ring-width) * -1) } }',
			'@layer components { :where(.dropdown-item):where(:focus-visible) { outline-offset: calc(var(--bs-focus-ring-width) * -1) } }',
		]
		expect(
			rules.map((rule) => {
				const sheet = new CSSStyleSheet()
				sheet.replaceSync(rule)
				return readRedeclarations(sheet, stock).map(({ layer, admission, refusals }) => ({
					layer,
					admission,
					refusals,
				}))
			}),
		).toEqual([
			[{ layer: 'reset', admission: 'focus', refusals: [] }],
			[{ layer: 'reset', admission: 'focus', refusals: [] }],
			[
				{
					layer: 'reset',
					admission: 'focus',
					refusals: ['outline-color: var(--bs-black) names no ring token'],
				},
			],
			[
				{
					layer: 'reset',
					admission: 'focus',
					refusals: [':where(.dropdown-item) names no :focus-visible'],
				},
			],
			[
				{
					layer: 'reset',
					admission: 'focus',
					refusals: [
						':where(.modal):where(:focus-visible) names a class that Bootstrap gives an outline',
					],
				},
			],
			[
				{
					layer: 'reset',
					admission: 'focus',
					refusals: [
						'outline-color: color-mix(in srgb, currentcolor, transparent) names no ring token',
					],
				},
			],
			[
				{
					layer: 'reset',
					admission: 'focus',
					refusals: [
						'color: var(--bs-body-color) is not outline-offset or outline-color',
						'color: var(--bs-body-color) names no ring token',
					],
				},
			],
			[
				{
					layer: 'reset',
					admission: 'focus',
					refusals: [
						':where(.btn):where(:focus-visible) names a class that Bootstrap gives an outline',
					],
				},
			],
			[{ layer: 'components', admission: 'token', refusals: [] }],
		])
		expect(inferAdmission(':where(.btn)', 'all', 'reset')).toBe('focus')
		expect(inferAdmission(':where(.btn)', 'all', 'components')).toBe('token')
		expect(inferAdmission(':where(.btn)', '@media (forced-colors: active)', 'reset')).toBe('forced')
	})

	it('builds one paint row per re-expressed component property, each a property Bootstrap declares on its subject, beside a planted property', () => {
		const rows = buildPaintRows()
		expect(THEME_KEYS).toEqual([
			'primary',
			'secondary',
			'success',
			'info',
			'warning',
			'danger',
			'light',
			'dark',
		])
		expect(Object.keys(THEME_INKS)).toEqual(THEME_KEYS)
		expect(new Set(rows.map(({ subject, property }) => `${subject} ${property}`)).size).toBe(
			rows.length,
		)
		expect(
			[
				...new Set(rows.map(({ token }) => token).filter((token) => token.startsWith('--vn-'))),
			].sort(),
		).toEqual(
			collectLeaves(TOKEN_NAMES.veneer)
				.filter(([path]) => path[0] === 'btn' || path[0] === 'table')
				.map(([, name]) => name)
				.sort(),
		)
		// The button's ring reads its variant's channels, then the button ring's opacity, inside rgba().
		expect(rows).toContainEqual({
			subject: 'btn btn-primary',
			property: '--bs-btn-focus-box-shadow',
			token: '--vn-btn-focus-opacity',
			prefix: '0 0 0 0.25rem rgba(',
			suffix: ')',
			channels: '--vn-btn-primary-focus-rgb',
		})
		expect(rows).toContainEqual({
			subject: 'btn btn-outline-dark',
			property: '--bs-btn-focus-shadow-rgb',
			token: '--vn-btn-outline-dark-focus-rgb',
			prefix: '',
		})
		expect(rows).toContainEqual({
			subject: 'pagination',
			property: '--bs-pagination-focus-box-shadow',
			token: '--bs-focus-ring-color',
			prefix: '0 0 0 0.25rem ',
		})
		const adopted = adoptSheet(bootstrap)
		teardown.add(() => adopted.release())
		const fixture = render(
			[...rows, { subject: 'btn btn-primary', property: '--bs-btn-planted' }]
				.map(({ subject }, index) => `<div class="${subject}" data-row="${index}"></div>`)
				.join(''),
		)
		teardown.add(() => fixture.remove())
		expect(
			[...rows.map(({ property }) => property), '--bs-btn-planted'].flatMap((property, index) =>
				readToken(requireValue(fixture.querySelector(`[data-row="${index}"]`)), property) === ''
					? [property]
					: [],
			),
		).toEqual(['--bs-btn-planted'])
	})

	it("builds the One Half bars from the ruling's table, with each mode-only row, the navbar and floating label inks, and every name a registered token", () => {
		const rows = buildPackBars()
		const tokens = new Set([
			...collectLeaves(TOKEN_NAMES.bootstrap).map(([, name]) => name),
			...collectLeaves(TOKEN_NAMES.veneer).map(([, name]) => name),
		])
		expect(
			rows.filter(
				({ foreground, background }) => !tokens.has(foreground) || !tokens.has(background),
			),
		).toEqual([])
		expect(tokens.has('--bs-emphasis-color-rgb')).toBe(true)
		// The ring, the field's focus border, and the toggler's ring read 3:1 on the four text surfaces.
		const surfaces = ['--bs-body-bg', '--bs-tertiary-bg', '--bs-secondary-bg', '--vn-page-bg']
		for (const foreground of [
			'--bs-focus-ring-color',
			'--vn-form-focus-border',
			'--vn-navbar-toggler-focus-ring',
		])
			expect(
				surfaces.map((background) =>
					rows.find((row) => row.foreground === foreground && row.background === background),
				),
			).toEqual(
				surfaces.map((background) => buildSolidBar(['light', 'dark'], foreground, background, 3)),
			)
		expect(rows.filter(({ modes }) => modes.length === 1)).toEqual([
			buildSolidBar(['light'], '--bs-primary', '--bs-body-bg', 4.5),
			buildSolidBar(['light'], '--bs-secondary', '--bs-body-bg', 4.5),
			buildSolidBar(['light'], '--bs-success', '--bs-body-bg', 4.5),
			buildSolidBar(['light'], '--bs-danger', '--bs-body-bg', 4.5),
			buildSolidBar(['light'], '--bs-tertiary-color', '--bs-body-bg', 3.12),
			buildSolidBar(['dark'], '--bs-tertiary-color', '--bs-body-bg', 4.09),
			buildSolidBar(['dark'], '--bs-tertiary-color', '--vn-page-bg', 4.09),
			buildSolidBar(['dark'], '--bs-form-valid-color', '--vn-page-bg', 4.5),
			buildSolidBar(['dark'], '--bs-form-invalid-color', '--vn-page-bg', 4.5),
		])
		const translucent = rows.filter(({ ink }) => !ink.startsWith('var('))
		expect(translucent).toEqual([
			...surfaces.map((background) => ({
				modes: ['light', 'dark'],
				foreground: '--bs-emphasis-color',
				ink: 'rgba(var(--bs-emphasis-color-rgb), var(--vn-navbar-opacity))',
				background,
				bar: 4.5,
			})),
			...surfaces.map((background) => ({
				modes: ['light', 'dark'],
				foreground: '--bs-body-color',
				ink: 'rgba(var(--bs-body-color-rgb), var(--vn-form-floating-label-opacity))',
				background,
				bar: 4.5,
			})),
			...['--bs-body-bg', '--bs-tertiary-bg', '--vn-page-bg'].map((background) => ({
				modes: ['light', 'dark'],
				foreground: '--bs-emphasis-color',
				ink: 'rgba(var(--bs-emphasis-color-rgb), var(--vn-carousel-opacity))',
				background,
				bar: 3,
			})),
		])
		expect(rows).toContainEqual(buildSolidBar(['light', 'dark'], '--bs-black', '--bs-warning', 4.5))
		expect(rows).toContainEqual(
			buildSolidBar(['light', 'dark'], '--vn-table-dark-ink', '--vn-table-dark-hover-bg', 4.5),
		)
		expect(rows).toContainEqual(
			buildSolidBar(['light', 'dark'], '--vn-purple-text-emphasis', '--vn-purple-bg-subtle', 4.5),
		)
		expect(rows).toContainEqual(
			buildSolidBar(['light', 'dark'], '--vn-syntax-keyword', '--bs-danger-bg-subtle', 4.5),
		)
		expect(
			rows
				.filter(({ foreground }) => foreground === '--bs-code-color')
				.map(({ background }) => background),
		).toEqual([
			...surfaces,
			...THEME_KEYS.map((key) => `--bs-${key}-bg-subtle`),
			'--vn-purple-bg-subtle',
		])
		expect(rows).not.toContainEqual(
			expect.objectContaining({ foreground: '--bs-info', background: '--bs-body-bg' }),
		)
		// The focus border is the ring's color, so it carries the ring's bar on the four text surfaces.
		expect(rows.filter(({ foreground }) => foreground === '--vn-form-focus-border')).toHaveLength(4)
		expect(
			rows.filter(({ foreground }) => foreground === '--vn-form-contrast-focus-border'),
		).toHaveLength(4)
		expect(rows).toHaveLength(264)
		// The navbar ink at the styles sheet's root default is the color Bootstrap alone paints a navbar
		// link with, beside an opaque control. Each reading mounts its own nodes.
		const adopted = adoptSheet(bootstrap)
		teardown.add(() => adopted.release())
		const navbar = render(
			'<nav class="navbar"><ul class="navbar-nav"><li class="nav-item"><a class="nav-link" href="#harbor">Harbor</a></li></ul></nav>',
		)
		teardown.add(() => navbar.remove())
		const link = getComputedStyle(requireValue(navbar.querySelector('.nav-link'))).color
		const added = adoptSheet(styles)
		teardown.add(() => added.release())
		const fixture = render(`
			<span style="color: ${requireValue(translucent[0]).ink}">Harbor</span>
			<span style="color: var(--bs-emphasis-color)">Harbor</span>
		`)
		teardown.add(() => fixture.remove())
		const [ink, opaque] = Array.from(
			fixture.querySelectorAll('span'),
			(element) => getComputedStyle(element).color,
		)
		expect(ink).toBe(link)
		expect(opaque).not.toBe(link)
	})
})

describe('contrast bar builder', () => {
	it('builds a bar whose ink is the foreground token itself', () => {
		expect(buildSolidBar(['light'], '--bs-primary', '--bs-body-bg', 4.5)).toEqual({
			modes: ['light'],
			foreground: '--bs-primary',
			ink: 'var(--bs-primary)',
			background: '--bs-body-bg',
			bar: 4.5,
		})
	})
})

describe('syntax readers', () => {
	it('returns no finding for whole rulings and names each planted missing name, unknown name, repeated name, unknown leaf, unknown stock class, and unreached leaf', () => {
		const sources = { harbor: { names: ['berth', 'quay'] } }
		const whole = {
			harbor: { berth: 'type', quay: { refusal: 'a slant says it', stock: 'fst-italic' } },
		}
		const leaves = ['line', 'numbered', 'type']
		expect(scanSyntaxVerdicts(sources, whole, leaves, ['fst-italic'])).toEqual([])
		expect(
			scanSyntaxVerdicts(sources, { harbor: { berth: 'type' } }, leaves, ['fst-italic']),
		).toEqual(['harbor quay has no ruling'])
		expect(
			scanSyntaxVerdicts(sources, { harbor: { ...whole.harbor, pier: 'type' } }, leaves, [
				'fst-italic',
			]),
		).toEqual(['harbor pier is no name of the vocabulary'])
		expect(
			scanSyntaxVerdicts({ harbor: { names: ['berth', 'quay', 'berth'] } }, whole, leaves, [
				'fst-italic',
			]),
		).toEqual(['harbor berth is repeated'])
		expect(
			scanSyntaxVerdicts(
				sources,
				{ harbor: { ...whole.harbor, berth: 'element' } },
				['line', 'numbered'],
				['fst-italic'],
			),
		).toEqual(['harbor berth names no leaf: element'])
		expect(scanSyntaxVerdicts(sources, whole, leaves, ['fw-bold'])).toEqual([
			'harbor quay names no stock class: fst-italic',
		])
		expect(scanSyntaxVerdicts(sources, whole, [...leaves, 'tag'], ['fst-italic'])).toEqual([
			'tag answers to no name',
		])
		// A name that every object inherits still needs its own ruling, and a vocabulary its own rulings.
		expect(
			scanSyntaxVerdicts({ harbor: { names: ['constructor'] } }, { harbor: {} }, ['line'], []),
		).toEqual(['harbor constructor has no ruling'])
		expect(scanSyntaxVerdicts({ harbor: { names: ['berth'] } }, {}, ['line'], [])).toEqual([
			'harbor berth has no ruling',
		])
	})

	it('builds a bar at 4.5 for each family on six surfaces and at 3 for each underline on four', () => {
		const rows = buildSyntaxBars()
		expect(
			rows
				.filter(({ foreground }) => foreground === '--vn-syntax-tag')
				.map(({ background, bar }) => [background, bar]),
		).toEqual([
			['--vn-page-bg', 4.5],
			['--bs-body-bg', 4.5],
			['--bs-tertiary-bg', 4.5],
			['--bs-secondary-bg', 4.5],
			['--bs-success-bg-subtle', 4.5],
			['--bs-danger-bg-subtle', 4.5],
		])
		expect(
			rows
				.filter(({ foreground }) => foreground === '--bs-warning-text-emphasis')
				.map(({ background, bar }) => [background, bar]),
		).toEqual([
			['--vn-page-bg', 3],
			['--bs-body-bg', 3],
			['--bs-tertiary-bg', 3],
			['--bs-secondary-bg', 3],
		])
		expect(rows).toHaveLength(SYNTAX_FAMILIES.length * 6 + 3 * 4)
	})
})

describe('sheet placement readers', () => {
	it('lists at-rules outside an owned layer and layer statements nested in one', () => {
		const sheet = new CSSStyleSheet()
		sheet.replaceSync(
			'@layer reset; @keyframes outside { to { opacity: 0 } } @layer owned { @keyframes inside { to { opacity: 0 } } @layer nested; } @layer other { @keyframes stray { to { opacity: 0 } } }',
		)
		expect(collectMisplacedAtRules(sheet, ['owned'])).toEqual([
			{ keyword: '@keyframes', name: 'outside', layer: undefined },
			{ keyword: '@layer', name: 'owned.nested', layer: 'owned' },
			{ keyword: '@keyframes', name: 'stray', layer: 'other' },
		])
		expect(collectMisplacedAtRules(new CSSStyleSheet(), ['owned'])).toEqual([])
	})

	it('lists custom properties declared outside the places the law allows and ignores vn names', () => {
		const sheet = new CSSStyleSheet()
		sheet.replaceSync(
			'.known { --bs-a: 1 } .alien { --bs-b: 1 } :root { --bs-c: 1 } @layer components { .known { --bs-d: 1 } .unlisted { --bs-e: 1 } } @layer composables { [data-x] { --bs-f: 1 } [data-y] { --bs-g: 1 } } @layer elements { :where(meter) { --bs-progress-h: 1 } } .vn { --vn-ignored: 1 }',
		)
		const leaves = ['--bs-a', '--bs-c', '--bs-d', '--bs-e', '--bs-f', '--bs-g', '--bs-progress-h']
		expect(
			[...collectMisplacedNames(sheet, leaves, ['--bs-c'], ['known'], ['data-x'])].sort(),
		).toEqual(['--bs-a', '--bs-b', '--bs-c', '--bs-e', '--bs-g'])
		expect(collectMisplacedNames(new CSSStyleSheet(), leaves, [], [], [])).toEqual([])
	})

	it('reads rules that name Bootstrap classes alone with their layer and condition, once each, beside opt-in, scoped, attribute, and bare controls', () => {
		const sheet = new CSSStyleSheet()
		sheet.replaceSync(
			'.btn { color: red } @layer components { .btn-primary, .btn-link:hover { color: red } .btn.chip { color: red } .btn:not(.chip) { color: red } .btn[data-vn-copier-copied] { color: red } @scope (.chip) { .btn { color: red } } @scope (.card) { .btn { color: red } } button { color: red } :root { color: red } } @layer utilities { @media print { .btn { color: red } .btn { opacity: 0 } } }',
		)
		const stock = new CSSStyleSheet()
		stock.replaceSync('.btn, .btn-primary, .btn-link, .card { color: var(--bs-body-color) }')
		expect(
			readRedeclarations(sheet, stock).map(({ selector, layer, condition }) => ({
				selector,
				layer,
				condition,
			})),
		).toEqual([
			{ selector: '.btn', layer: undefined, condition: 'all' },
			{ selector: '.btn-primary, .btn-link:hover', layer: 'components', condition: 'all' },
			{ selector: '.btn', layer: 'components', condition: 'all' },
			{ selector: '.btn', layer: 'utilities', condition: '@media print' },
		])
		expect(readRedeclarations(sheet, new CSSStyleSheet())).toEqual([])
		expect(readRedeclarations(new CSSStyleSheet(), stock)).toEqual([])
	})

	it('reads a ring token as focus inside a scope of active rows alone, and collects the classes of the scope bounds', () => {
		const stock = new CSSStyleSheet()
		stock.replaceSync('.btn, .card, .row, .active { color: var(--bs-body-color) }')
		const ring = '.btn { --bs-btn-focus-box-shadow: 0 0 0 4px var(--bs-focus-ring-color) }'
		const starts = [
			['.row[aria-current]', 'focus'],
			['.row.active', 'focus'],
			['.row:is(.active, [aria-current])', 'focus'],
			['.row.active, .card', 'token'],
			['.row[aria-disabled="true"]', 'token'],
			['.card', 'token'],
		] as const
		for (const [start, admission] of starts) {
			const sheet = new CSSStyleSheet()
			sheet.replaceSync(`@layer components { @scope (${start}) to (.card) { ${ring} } }`)
			expect(
				readRedeclarations(sheet, stock).map((entry) => [start, entry.admission]),
			).toStrictEqual([[start, admission]])
			expect(collectLayerClasses(sheet).get('components')).toContain('card')
		}
		const nested = new CSSStyleSheet()
		nested.replaceSync(`@layer components { @scope (.card) { @scope (.row.active) { ${ring} } } }`)
		expect(readRedeclarations(nested, stock).map((entry) => entry.admission)).toStrictEqual([
			'token',
		])
	})

	it('derives each rule its token, state, or motion admission and refuses a literal, a state selector that matches its class, an undeclared state paint, and a value other than none', () => {
		const stock = new CSSStyleSheet()
		stock.replaceSync(
			'.nav-pills .nav-link.active, .nav-pills .show > .nav-link { color: var(--bs-nav-pills-link-active-color); background-color: var(--bs-nav-pills-link-active-bg) } .btn:disabled, .btn.disabled { color: var(--bs-btn-disabled-color); border-color: var(--bs-btn-disabled-border-color) } .btn-primary { --bs-btn-bg: #0d6efd } .badge { color: var(--bs-badge-color) } .placeholder-wave { animation: placeholder-wave 2s linear infinite }',
		)
		const sheet = new CSSStyleSheet()
		sheet.replaceSync(
			'@layer components { .btn-primary { --bs-btn-bg: var(--bs-primary) } .badge { color: red; --bs-badge-color: var(--bs-white) } .nav-pills .nav-link[aria-current]:not([aria-current="false"], .active) { color: var(--bs-nav-pills-link-active-color) } .nav-pills .nav-link[aria-current] { color: var(--bs-nav-pills-link-active-color); font-style: italic } .btn[aria-disabled="true"]:not(.disabled, :disabled), .btn[aria-busy="true"]:not(.disabled) { border-color: var(--bs-btn-disabled-border-color) } .btn[aria-busy="true"]:not(.disabled), .badge { color: var(--bs-btn-disabled-color) } .btn:not([aria-disabled="true"]) { color: var(--bs-body-color) } @media (prefers-reduced-motion: reduce) { .placeholder-wave { animation: none; mask-image: none } .badge { opacity: 0.5 } .placeholder-wave { opacity: 0 } } }',
		)
		expect(
			readRedeclarations(sheet, stock).map(({ selector, admission, refusals }) => ({
				selector,
				admission,
				refusals,
			})),
		).toEqual([
			{ selector: '.btn-primary', admission: 'token', refusals: [] },
			{ selector: '.badge', admission: 'token', refusals: ['color: red holds no var()'] },
			{
				selector: '.nav-pills .nav-link[aria-current]:not([aria-current="false"], .active)',
				admission: 'state',
				refusals: [],
			},
			{
				selector: '.nav-pills .nav-link[aria-current]',
				admission: 'state',
				refusals: [
					'.nav-pills .nav-link[aria-current] matches .active',
					'font-style: italic is not declared by .nav-pills .nav-link.active',
				],
			},
			{
				selector:
					'.btn[aria-disabled="true"]:not(.disabled, :disabled), .btn[aria-busy="true"]:not(.disabled)',
				admission: 'state',
				refusals: [],
			},
			{
				selector: '.btn[aria-busy="true"]:not(.disabled), .badge',
				admission: 'token',
				refusals: [],
			},
			{ selector: '.btn:not([aria-disabled="true"])', admission: 'token', refusals: [] },
			{ selector: '.placeholder-wave', admission: 'motion', refusals: ['opacity: 0 is not none'] },
			{ selector: '.badge', admission: 'motion', refusals: ['opacity: 0.5 is not none'] },
		])
		expect(
			requireValue(
				readRedeclarations(sheet, stock).find(({ admission }) => admission === 'motion'),
			).declarations.map(({ property }) => property),
		).toEqual(['animation', 'mask-image', 'opacity'])
	})

	it('admits a disabled state rule with a parent or element twin and refuses a missing exclusion, another exclusion form, and an undeclared declaration', () => {
		const stock = new CSSStyleSheet()
		stock.replaceSync(
			'.disabled > .page-link { color: var(--bs-pagination-disabled-color); pointer-events: none; background-color: var(--bs-pagination-disabled-bg); border-color: var(--bs-pagination-disabled-border-color) } .btn:disabled, .btn.disabled { color: var(--bs-btn-disabled-color); border-color: var(--bs-btn-disabled-border-color) } .active > .page-link { color: var(--bs-pagination-active-color) } .form-range:disabled::-webkit-slider-thumb { background-color: var(--bs-secondary-color) }',
		)
		const disabledDeclarations =
			'color: var(--bs-pagination-disabled-color); pointer-events: none; background-color: var(--bs-pagination-disabled-bg); border-color: var(--bs-pagination-disabled-border-color)'
		const rules = [
			`.page-link:disabled:not(.disabled > *) { ${disabledDeclarations} }`,
			`.page-link:disabled { ${disabledDeclarations} }`,
			`.page-link:disabled:not(.disabled > *) { ${disabledDeclarations}; opacity: 0.5 }`,
			'.btn:disabled:not(.disabled) { color: var(--bs-btn-disabled-color) }',
			'.btn:disabled { color: var(--bs-btn-disabled-color); opacity: 0.5 }',
			`.page-link:disabled:not(.disabled *) { ${disabledDeclarations} }`,
			`.page-link:disabled:not(.disabled > .page-link) { ${disabledDeclarations} }`,
			'.page-link[aria-current]:not(.active > *) { color: var(--bs-pagination-active-color) }',
			'.form-range:disabled::-webkit-slider-thumb { background-color: var(--bs-secondary-color) }',
			'.form-range:disabled::-webkit-slider-thumb { background-color: gray }',
		]
		expect(
			rules.map((rule) => {
				const sheet = new CSSStyleSheet()
				sheet.replaceSync(`@layer components { ${rule} }`)
				return readRedeclarations(sheet, stock).map(({ selector, admission, refusals }) => ({
					selector,
					admission,
					refusals,
				}))
			}),
		).toEqual([
			[{ selector: '.page-link:disabled:not(.disabled > *)', admission: 'state', refusals: [] }],
			[
				{
					selector: '.page-link:disabled',
					admission: 'state',
					refusals: [
						'.page-link:disabled matches .disabled',
						'color: var(--bs-pagination-disabled-color) is not declared by .page-link.disabled',
						'pointer-events: none is not declared by .page-link.disabled',
						'background-color: var(--bs-pagination-disabled-bg) is not declared by .page-link.disabled',
						'border-color: var(--bs-pagination-disabled-border-color) is not declared by .page-link.disabled',
					],
				},
			],
			[
				{
					selector: '.page-link:disabled:not(.disabled > *)',
					admission: 'state',
					refusals: ['opacity: 0.5 is not declared by .disabled > .page-link'],
				},
			],
			[{ selector: '.btn:disabled:not(.disabled)', admission: 'state', refusals: [] }],
			[
				{
					selector: '.btn:disabled',
					admission: 'state',
					refusals: [
						'.btn:disabled matches .disabled',
						'opacity: 0.5 is not declared by .btn.disabled',
					],
				},
			],
			[
				{
					selector: '.page-link:disabled:not(.disabled *)',
					admission: 'state',
					refusals: [
						'.page-link:disabled:not(.disabled *) matches .disabled',
						'color: var(--bs-pagination-disabled-color) is not declared by .page-link.disabled',
						'pointer-events: none is not declared by .page-link.disabled',
						'background-color: var(--bs-pagination-disabled-bg) is not declared by .page-link.disabled',
						'border-color: var(--bs-pagination-disabled-border-color) is not declared by .page-link.disabled',
					],
				},
			],
			[
				{
					selector: '.page-link:disabled:not(.disabled > .page-link)',
					admission: 'state',
					refusals: [
						'.page-link:disabled:not(.disabled > .page-link) matches .disabled',
						'color: var(--bs-pagination-disabled-color) is not declared by .page-link.disabled',
						'pointer-events: none is not declared by .page-link.disabled',
						'background-color: var(--bs-pagination-disabled-bg) is not declared by .page-link.disabled',
						'border-color: var(--bs-pagination-disabled-border-color) is not declared by .page-link.disabled',
					],
				},
			],
			[
				{
					selector: '.page-link[aria-current]:not(.active > *)',
					admission: 'state',
					refusals: [
						'.page-link[aria-current]:not(.active > *) matches .active',
						'color: var(--bs-pagination-active-color) is not declared by .page-link.active',
					],
				},
			],
			[
				{
					selector: '.form-range:disabled::-webkit-slider-thumb',
					admission: 'token',
					refusals: [],
				},
			],
			[
				{
					selector: '.form-range:disabled::-webkit-slider-thumb',
					admission: 'token',
					refusals: ['background-color: gray holds no var()'],
				},
			],
		])
	})

	it('derives the forced admission under forced colors and refuses, each alone, a fill with no currentcolor twin, a fill in another color, a fill that keeps the forced repaint, a ring in another color, a ring with no zero-outline twin, another property, an opacity other than 1, an opacity beside no fill, and an opacity that Bootstrap does not lower, beside a fill, a ring, and a restored opacity that meet it', () => {
		// Chromium's serialization of a literal outline sets where its color sits, so the refused ring's
		// expected text reads the browser's own serialization; the token-routed ring reads its color last.
		const literal = new CSSStyleSheet()
		literal.replaceSync('.btn:focus-visible { outline: 2px solid red }')
		const ring = literal.cssRules[0]
		const serialized = ring instanceof CSSStyleRule ? ring.style.getPropertyValue('outline') : ''
		const stock = new CSSStyleSheet()
		stock.replaceSync(
			'.placeholder { background-color: currentcolor; opacity: 0.5 } .btn:focus-visible { outline: 0; box-shadow: var(--bs-btn-focus-box-shadow) } .vr { background-color: currentcolor; opacity: 0.25 } .pier { background-color: currentcolor } .badge { color: var(--bs-badge-color) } .dropdown-item:focus { color: var(--bs-dropdown-link-hover-color) }',
		)
		const rules = [
			'.placeholder { background-color: CanvasText; forced-color-adjust: none } .btn:focus-visible { outline: calc(var(--bs-border-width) * 2) solid Highlight }',
			'.badge { background-color: CanvasText; forced-color-adjust: none }',
			'.placeholder { background-color: red; forced-color-adjust: none }',
			'.placeholder { background-color: CanvasText }',
			'.btn:focus-visible { outline: 2px solid red }',
			'.dropdown-item:focus { outline: 2px solid Highlight }',
			'.placeholder { background-color: CanvasText; forced-color-adjust: none; border-color: CanvasText }',
			'.vr { background-color: CanvasText; forced-color-adjust: none; opacity: 1 }',
			'.vr { background-color: CanvasText; forced-color-adjust: none; opacity: 0.5 }',
			'.vr { opacity: 1 }',
			'.pier { background-color: CanvasText; forced-color-adjust: none; opacity: 1 }',
			'.placeholder { background-color: CanvasText; forced-color-adjust: none; margin: 0 }',
		]
		expect(
			rules.map((rule) => {
				const sheet = new CSSStyleSheet()
				sheet.replaceSync(`@layer components { @media (forced-colors: active) { ${rule} } }`)
				return readRedeclarations(sheet, stock).map(({ selector, admission, refusals }) => ({
					selector,
					admission,
					refusals,
				}))
			}),
		).toEqual([
			[
				{ selector: '.placeholder', admission: 'forced', refusals: [] },
				{ selector: '.btn:focus-visible', admission: 'forced', refusals: [] },
			],
			[
				{
					selector: '.badge',
					admission: 'forced',
					refusals: ['.badge declares no background-color: currentcolor'],
				},
			],
			[
				{
					selector: '.placeholder',
					admission: 'forced',
					refusals: ['background-color: red names no system color'],
				},
			],
			[
				{
					selector: '.placeholder',
					admission: 'forced',
					refusals: ['background-color: canvastext without forced-color-adjust: none'],
				},
			],
			[
				{
					selector: '.btn:focus-visible',
					admission: 'forced',
					refusals: [`outline: ${serialized} names no system color`],
				},
			],
			[
				{
					selector: '.dropdown-item:focus',
					admission: 'forced',
					refusals: ['.dropdown-item:focus declares no outline: 0'],
				},
			],
			[
				{
					selector: '.placeholder',
					admission: 'forced',
					refusals: [
						'border-color: canvastext is not background-color, forced-color-adjust, opacity, or outline',
					],
				},
			],
			[{ selector: '.vr', admission: 'forced', refusals: [] }],
			[
				{
					selector: '.vr',
					admission: 'forced',
					refusals: ['opacity: 0.5 is not 1'],
				},
			],
			[
				{
					selector: '.vr',
					admission: 'forced',
					refusals: ['opacity: 1 without a background-color fill'],
				},
			],
			[
				{
					selector: '.pier',
					admission: 'forced',
					refusals: ['.pier declares no opacity below 1'],
				},
			],
			[
				{
					selector: '.placeholder',
					admission: 'forced',
					refusals: [
						'margin: 0px is not background-color, forced-color-adjust, opacity, or outline',
					],
				},
			],
		])
	})

	it('admits a system color in a token that Bootstrap draws a border of the arrow with under forced colors, and refuses another color, a kept repaint, and a token that draws no border there', () => {
		const stock = new CSSStyleSheet()
		stock.replaceSync(
			'.tooltip { --bs-tooltip-bg: #000 } .bs-tooltip-top .tooltip-arrow::before { border-top-color: var(--bs-tooltip-bg) } .tooltip-inner { background-color: var(--bs-tooltip-bg) }',
		)
		const rules = [
			'.tooltip-arrow { --bs-tooltip-bg: CanvasText; forced-color-adjust: none }',
			'.tooltip-arrow { --bs-tooltip-bg: red; forced-color-adjust: none }',
			'.tooltip-arrow { --bs-tooltip-bg: CanvasText }',
			'.tooltip-arrow { --bs-tooltip-color: CanvasText; forced-color-adjust: none }',
			'.tooltip-inner { --bs-tooltip-bg: CanvasText; forced-color-adjust: none }',
		]
		expect(
			rules.map((rule) => {
				const sheet = new CSSStyleSheet()
				sheet.replaceSync(`@layer components { @media (forced-colors: active) { ${rule} } }`)
				return readRedeclarations(sheet, stock).map(({ refusals }) => refusals)
			}),
		).toEqual([
			[[]],
			[['--bs-tooltip-bg: red names no system color']],
			[['--bs-tooltip-bg: CanvasText without forced-color-adjust: none']],
			[['.tooltip-arrow draws no border in --bs-tooltip-color']],
			[['.tooltip-inner draws no border in --bs-tooltip-bg']],
		])
	})

	it('extracts complex selectors at commas outside parentheses', () => {
		expect(extractSelectors('.a:not(.b, :is(.c, .d)), .e > .f,[x]')).toEqual([
			'.a:not(.b, :is(.c, .d))',
			'.e > .f',
			'[x]',
		])
		expect(extractSelectors('.a:where(:not(.b:is(.c, [d]:not([e], [f])), .g)), .h')).toEqual([
			'.a:where(:not(.b:is(.c, [d]:not([e], [f])), .g))',
			'.h',
		])
		expect(extractSelectors('.a')).toEqual(['.a'])
		expect(extractSelectors('')).toEqual([])
	})

	it('reads declarations as authored, a var() shorthand whole and an expanded animation as its longhands serialize', () => {
		const sheet = new CSSStyleSheet()
		sheet.replaceSync(
			'.a { border-color: var(--x); color: red !important; --y: var(--z); animation: none }',
		)
		const rule = requireValue(sheet.cssRules[0])
		if (!(rule instanceof CSSStyleRule)) throw new Error('The sheet holds no style rule')
		expect(rule.style.getPropertyValue('border-top-color')).toBe('')
		expect(readDeclarations(rule.style)).toEqual([
			{ property: 'border-color', value: 'var(--x)', important: false },
			{ property: '--y', value: 'var(--z)', important: false },
			{ property: 'animation', value: 'auto ease 0s 1 normal none running none', important: false },
			{ property: 'color', value: 'red', important: true },
		])
		expect(readDeclarations(document.createElement('div').style)).toEqual([])
	})

	it('infers the twin a state selector repeats and the admission a rule takes', () => {
		expect(
			inferTwin(
				'.page-link[aria-current]:not([aria-current="false"], .active):not(.disabled > *, .active > *)',
			),
		).toEqual({ state: 'active', twin: '.page-link.active' })
		expect(inferTwin('.btn[aria-busy="true"]:not(.disabled)')).toEqual({
			state: 'disabled',
			twin: '.btn.disabled',
		})
		expect(inferTwin('.btn[aria-disabled="true"]')).toEqual({
			state: 'disabled',
			twin: '.btn.disabled',
		})
		expect(inferTwin('.page-link:disabled:not(.disabled > *)')).toEqual({
			state: 'disabled',
			twin: '.disabled > .page-link',
		})
		expect(inferTwin('.btn:disabled:not(.disabled)')).toEqual({
			state: 'disabled',
			twin: '.btn.disabled',
		})
		expect(inferTwin('.page-link:disabled:not(.disabled *)')).toEqual({
			state: 'disabled',
			twin: '.page-link.disabled',
		})
		expect(inferTwin('.btn:not([aria-disabled="true"])')).toBeUndefined()
		expect(inferTwin('.nav-link[aria-current="page"]')).toBeUndefined()
		expect(inferAdmission('.btn[aria-busy="true"], .nav-link[aria-current]', 'all')).toBe('state')
		expect(inferAdmission('.page-link:disabled:not(.disabled > *)', 'all')).toBe('state')
		expect(inferAdmission('.btn[aria-busy="true"], .btn-primary', 'all')).toBe('token')
		expect(
			inferAdmission('.btn[aria-busy="true"]', '@media (prefers-reduced-motion: reduce)'),
		).toBe('motion')
		expect(inferAdmission('.btn', '@media (prefers-reduced-motion: no-preference)')).toBe('token')
		expect(inferAdmission('.placeholder', '@media (forced-colors: active)')).toBe('forced')
		expect(inferAdmission('.placeholder', '@media (forced-colors: none)')).toBe('token')
	})

	it('reads scope bounds from the innermost scope outward through conditions, omitting an implicit root and an absent limit', () => {
		const sheet = new CSSStyleSheet()
		sheet.replaceSync(
			'@scope (.outer) to (.stop) { @media print { @scope (.inner) { .leaf { color: red } } } } @scope { .bare { color: red } } .flat { color: red }',
		)
		const leaves = scanSheetRules(sheet).flatMap(({ rule }) =>
			rule instanceof CSSStyleRule ? [readScopeBounds(rule.parentRule)] : [],
		)
		expect(leaves).toEqual([['.inner', '.outer', '.stop'], [], []])
		expect(readScopeBounds(null)).toEqual([])
	})

	it('measures the space toward the text on both sides and in both directions, a flex row by its gap, and the offset of a chevron that turns with no shift', () => {
		const sheet = adoptSheet(
			'.probe::before, .probe::after { content: ""; display: inline-block; width: 10px; margin: 0 3px 0 5px } .probe-row { display: flex; column-gap: 7px } .probe-turn::before { transform: rotate(-45deg) } .probe-shift::before { transform: translateX(-35.36%) rotate(-45deg) }',
		)
		teardown.add(() => sheet.release())
		const fixture = render(
			'<div dir="ltr"><p class="probe">Oslo</p></div><div dir="rtl"><p class="probe">Oslo</p></div><p class="probe probe-row">Oslo</p><p class="probe probe-turn">Oslo</p><p class="probe probe-shift">Oslo</p>',
		)
		teardown.add(() => fixture.remove())
		const probes = Array.from(fixture.querySelectorAll('.probe'))
		const [upright, mirrored, row, turned, shifted] = probes.map((probe) => requireValue(probe))
		expect([
			measureCaretSpace(requireValue(upright), '::before'),
			measureCaretSpace(requireValue(upright), '::after'),
			measureCaretSpace(requireValue(mirrored), '::before'),
			measureCaretSpace(requireValue(mirrored), '::after'),
			measureCaretSpace(requireValue(row), '::after'),
		]).toEqual([3, 5, 5, 3, 7])
		expect(measureCaretOffset(requireValue(turned), '::before')).toBeCloseTo(3.54, 1)
		expect(measureCaretOffset(requireValue(shifted), '::before')).toBeCloseTo(0, 1)
	})

	it('lists each caret control with one subject', () => {
		const fixture = render(
			Object.values(CARET_CONTROLS)
				.map(({ markup }) => markup)
				.join(''),
		)
		teardown.add(() => fixture.remove())
		expect(fixture.querySelectorAll('[data-subject]')).toHaveLength(
			Object.keys(CARET_CONTROLS).length,
		)
	})
})

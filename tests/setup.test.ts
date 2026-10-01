import { createRequire } from 'node:module'
import { describe, expect, it } from 'vitest'
import {
	LAYER_ORDER,
	LAYER_STATEMENT,
	collectLeaves,
	collectRootNames,
	scanBootstrapSources,
	INVENTORY_SAMPLE,
	collectInventoryRules,
	collectInventoryImportant,
	collectInventoryNames,
	collectInventoryRootNames,
	isInventoryRecord,
	matchesBootstrapRoot,
	stripCharset,
} from './setup.js'
import { readBootstrapInventory, readSheet } from './setupServer.js'

describe('inventory projections', () => {
	it('validates every inventory variant and refuses malformed metadata, nodes, cycles, and hostile access', () => {
		expect(isInventoryRecord(INVENTORY_SAMPLE)).toBe(true)
		expect(isInventoryRecord(readBootstrapInventory())).toBe(true)
		for (const value of [
			undefined,
			null,
			[],
			{},
			{ ...INVENTORY_SAMPLE, lines: NaN },
			{ ...INVENTORY_SAMPLE, bytes: Infinity },
			{ ...INVENTORY_SAMPLE, census: { rules: -1, important: 0 } },
			{
				...INVENTORY_SAMPLE,
				regions: [{ partial: 'bad', firstLine: 2, lastLine: 1, important: 0 }],
			},
			{ ...INVENTORY_SAMPLE, nodes: [{ kind: 'unknown', line: 1 }] },
			{
				...INVENTORY_SAMPLE,
				nodes: [
					{
						kind: 'rule',
						line: 1,
						selector: '.x',
						declarations: [{ property: 'color', value: 'red', important: 'yes' }],
					},
				],
			},
			{
				...INVENTORY_SAMPLE,
				nodes: [
					{
						kind: 'keyframes',
						line: 1,
						name: 'bad',
						frames: [{ kind: 'comment', line: 2, text: '' }],
					},
				],
			},
			{ ...INVENTORY_SAMPLE, nodes: Array(1) },
		])
			expect(isInventoryRecord(value)).toBe(false)
		const cyclic: unknown[] = []
		cyclic.push({ kind: 'group', line: 1, name: 'media', params: 'print', nodes: cyclic })
		expect(isInventoryRecord({ ...INVENTORY_SAMPLE, nodes: cyclic })).toBe(false)
		expect(
			isInventoryRecord({
				get source() {
					throw new Error('hostile')
				},
			}),
		).toBe(false)
	})

	it('retains declaration occurrences, nested contexts, and frame sites in source order', () => {
		expect(
			collectInventoryRules(INVENTORY_SAMPLE).map(({ rule, context }) => [rule.selector, context]),
		).toEqual([
			[':root, [data-bs-theme="light"]', []],
			["[data-bs-theme='dark']", []],
			['[data-bs-theme=dark] .child', []],
			[':root', ['@media (min-width: 10px)']],
			['from', ['@media (min-width: 10px)', '@keyframes pulse']],
		])
		expect(collectInventoryImportant(INVENTORY_SAMPLE)).toEqual([
			{
				selector: ':root, [data-bs-theme="light"]',
				context: [],
				line: 3,
				property: '--bs-alpha',
				value: 'red',
			},
			{
				selector: ':root, [data-bs-theme="light"]',
				context: [],
				line: 3,
				property: '--bs-alpha',
				value: 'blue',
			},
			{
				selector: 'from',
				context: ['@media (min-width: 10px)', '@keyframes pulse'],
				line: 20,
				property: 'opacity',
				value: '0',
			},
		])
		expect(collectInventoryRules({ ...INVENTORY_SAMPLE, nodes: [] })).toEqual([])
		expect(collectInventoryImportant({ ...INVENTORY_SAMPLE, nodes: [] })).toEqual([])
	})

	it('sorts declared names, preserves every site, and excludes conditional and descendant roots', () => {
		expect(collectInventoryNames(INVENTORY_SAMPLE)).toEqual([
			{
				name: '--bs-alpha',
				sites: [
					{ selector: ':root, [data-bs-theme="light"]', context: [], line: 3 },
					{ selector: ':root, [data-bs-theme="light"]', context: [], line: 3 },
				],
			},
			{
				name: '--bs-child',
				sites: [{ selector: '[data-bs-theme=dark] .child', context: [], line: 12 }],
			},
			{
				name: '--bs-conditional',
				sites: [{ selector: ':root', context: ['@media (min-width: 10px)'], line: 16 }],
			},
			{ name: '--bs-dark', sites: [{ selector: "[data-bs-theme='dark']", context: [], line: 9 }] },
			{
				name: '--bs-zeta',
				sites: [{ selector: ':root, [data-bs-theme="light"]', context: [], line: 3 }],
			},
		])
		expect(collectInventoryRootNames(INVENTORY_SAMPLE)).toEqual([
			'--bs-alpha',
			'--bs-dark',
			'--bs-zeta',
		])
		expect(collectInventoryNames({ ...INVENTORY_SAMPLE, nodes: [] })).toEqual([])
		expect(() => collectInventoryRootNames({ ...INVENTORY_SAMPLE, nodes: [] })).toThrow(
			'no top-level',
		)
		expect(
			collectInventoryRootNames({
				...INVENTORY_SAMPLE,
				nodes: [{ kind: 'rule', line: 1, selector: ':root', declarations: [] }],
			}),
		).toEqual([])
		for (const selector of [
			':root',
			':root, [data-bs-theme=light]',
			"[data-bs-theme='dark']",
			'[data-bs-theme="dark"]',
		])
			expect(matchesBootstrapRoot(selector)).toBe(true)
		for (const selector of [
			'',
			':root, .child',
			'[data-bs-theme=dark] .child',
			':root:hover',
			'[data-bs-theme]',
		])
			expect(matchesBootstrapRoot(selector)).toBe(false)
	})

	it('pins the bundled census, all declared names, and roots beyond the legacy light block', () => {
		const record = readBootstrapInventory()
		const css = readSheet(
			createRequire(import.meta.url).resolve('bootstrap/dist/css/bootstrap.css'),
			'npm ci',
		)
		const legacy = collectRootNames(css)
		const roots = collectInventoryRootNames(record)
		expect(collectInventoryImportant(record)).toHaveLength(1716)
		expect(collectInventoryNames(record)).toHaveLength(449)
		expect(
			collectInventoryRules(record).filter(
				({ context }) => !context.some((header) => header.startsWith('@keyframes ')),
			),
		).toHaveLength(record.census.rules)
		expect(legacy).toHaveLength(117)
		expect(roots).toHaveLength(127)
		expect(roots.filter((name) => legacy.includes(name))).toEqual(legacy)
		expect(roots.filter((name) => !legacy.includes(name))).toEqual([
			'--bs-breakpoint-lg',
			'--bs-breakpoint-md',
			'--bs-breakpoint-sm',
			'--bs-breakpoint-xl',
			'--bs-breakpoint-xs',
			'--bs-breakpoint-xxl',
			'--bs-btn-close-filter',
			'--bs-carousel-caption-color',
			'--bs-carousel-control-icon-filter',
			'--bs-carousel-indicator-active-bg',
		])
	})
})

describe('pure CSS text helpers', () => {
	it('pins the frozen layer tuple and its order statement', () => {
		expect(Object.isFrozen(LAYER_ORDER)).toBe(true)
		expect(LAYER_ORDER).toEqual([
			'reset',
			'base',
			'bootstrap',
			'theme',
			'elements',
			'components',
			'surfaces',
			'composables',
			'modifiers',
			'utilities',
		])
		expect(LAYER_STATEMENT).toBe(
			'@layer reset, base, bootstrap, theme, elements, components, surfaces, composables, modifiers, utilities;',
		)
	})

	it('strips one leading charset line and leaves every other text alone', () => {
		expect(stripCharset(`@charset "UTF-8";\n${LAYER_STATEMENT}`)).toBe(LAYER_STATEMENT)
		expect(stripCharset(`@charset "UTF-8";\r\n${LAYER_STATEMENT}`)).toBe(LAYER_STATEMENT)
		expect(stripCharset(LAYER_STATEMENT)).toBe(LAYER_STATEMENT)
		expect(stripCharset(`/*! banner */\n@charset "UTF-8";\n`)).toBe(
			`/*! banner */\n@charset "UTF-8";\n`,
		)
		expect(stripCharset('@charset "UTF-8";\n@charset "UTF-8";\n')).toBe('@charset "UTF-8";\n')
	})

	it('exempts only mixins and the conditional shared token order from the source guard', () => {
		expect(scanBootstrapSources({})).toEqual([])
		expect(scanBootstrapSources({ '_tokens.scss': `@if $layered { ${LAYER_STATEMENT} }` })).toEqual(
			[],
		)
		expect(
			scanBootstrapSources({ '_mixins.scss': '@layer bootstrap { color: red !important; }' }),
		).toEqual([])
		expect(scanBootstrapSources({ '_tokens.scss': `${LAYER_STATEMENT}` })).toEqual(['_tokens.scss'])
		expect(
			scanBootstrapSources({
				'_tokens.scss': `@if $layered { ${LAYER_STATEMENT} } @layer foreign {}`,
			}),
		).toEqual(['_tokens.scss'])
		expect(
			scanBootstrapSources({
				'_tokens.scss': `@if $layered { ${LAYER_STATEMENT} color: red !important; }`,
			}),
		).toEqual(['_tokens.scss'])
		expect(
			scanBootstrapSources({ 'components/_button.scss': `@if $layered { ${LAYER_STATEMENT} }` }),
		).toEqual(['components/_button.scss'])
	})

	it('collects complete leaf paths without deduplicating values and refuses invalid nodes', () => {
		expect(
			collectLeaves({
				primary: { base: '--bs-primary', bg: { subtle: '--bs-primary-bg-subtle' } },
				repeated: '--bs-primary',
				gray: { 100: '--bs-gray-100' },
				border: { radius: { '2xl': '--bs-border-radius-2xl' } },
			}),
		).toEqual([
			[['primary', 'base'], '--bs-primary'],
			[['primary', 'bg', 'subtle'], '--bs-primary-bg-subtle'],
			[['repeated'], '--bs-primary'],
			[['gray', '100'], '--bs-gray-100'],
			[['border', 'radius', '2xl'], '--bs-border-radius-2xl'],
		])
		expect(collectLeaves({})).toEqual([])
		expect(collectLeaves('--bs-primary')).toEqual([[[], '--bs-primary']])
		expect(() => collectLeaves({ primary: 1 })).toThrow('not a token or group')
		expect(() => collectLeaves(['--bs-primary'])).toThrow('not a token or group')
	})

	it('collects only the unique root declarations and detects an added name', () => {
		const css = `:root, [data-bs-theme=light] {
			--bs-zeta: 1; --bs-alpha: 2; --bs-zeta: 3; --vn-control: 4;
		}
		[data-bs-theme=dark] { --bs-dark-only: 1; }
		.button { --bs-later: 1; }`
		expect(collectRootNames(css)).toEqual(['--bs-alpha', '--bs-zeta'])
		const changed = css.replace('--bs-alpha: 2;', '--bs-alpha: 2; --bs-added: 1;')
		expect(collectRootNames(changed)).toEqual(['--bs-added', '--bs-alpha', '--bs-zeta'])
		expect(collectRootNames(changed)).not.toEqual(collectRootNames(css))
		expect(() => collectRootNames('.button { --bs-only: 1; }')).toThrow(
			'The Bootstrap root and light-theme block is missing',
		)
	})
	it('rejects absent root text and returns no names for an ordinary declaration', () => {
		expect(() => collectRootNames('')).toThrow('block is missing')
		expect(collectRootNames(':root, [data-bs-theme=light] { color: red; }')).toEqual([])
	})
})

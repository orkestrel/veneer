import { describe, expect, it } from 'vitest'
import guide from '../guides/veneer.md?raw'
import { createDepartureFamilies, matchesDepartureProof } from './setup.js'
import { readCuration, SHEET_LAYERS } from './setup.js'
import { readFileSync } from 'node:fs'
import { compile, compileString } from 'sass'
import { roundTrip } from './setupServer.js'
import { requireValue } from '@orkestrel/test'
import { CLASS_NAMES } from '../src/core/constants.js'

it('pins the curation table and shared literals to their sources with planted and removed controls', () => {
	const configuration = readFileSync('src/tailwindcss/_tokens.scss', 'utf8')
	const rows = readCuration(guide)
	const curation = requireValue(/\$curation:\s*\(([\s\S]*?)\);/u.exec(configuration)?.[1])
	const names = [...curation.matchAll(/'([^']+)'/gu)].map((match) => match[1])
	expect(rows.filter((row) => row.form === 'reboot').map((row) => row.selector)).toEqual(names)
	const defaults = requireValue(/\$defaults:\s*\(([\s\S]*?)\n\);/u.exec(configuration)?.[1])
	const restored = [...defaults.matchAll(/'([^']+)':\s*\(\s*([a-z,\s-]+)\)/gu)].map((match) => ({
		selector: match[1],
		longhands: requireValue(match[2])
			.split(',')
			.map((value) => value.trim())
			.filter(Boolean),
	}))
	expect(
		rows
			.filter((row) => row.form === 'restore')
			.map(({ selector, longhands }) => ({ selector, longhands })),
	).toEqual(restored)
	expect(names.slice(1)).not.toEqual(
		rows.filter((row) => row.form === 'reboot').map((row) => row.selector),
	)
	expect([...restored, { selector: 'div:where(.planted)', longhands: ['display'] }]).not.toEqual(
		rows
			.filter((row) => row.form === 'restore')
			.map(({ selector, longhands }) => ({ selector, longhands })),
	)
	const shared = [
		...requireValue(/\$shared:\s*\(([\s\S]*?)\);/u.exec(configuration)?.[1]).matchAll(
			/'([^']+)'/gu,
		),
	].map((match) => match[1])
	const comparison: unknown = JSON.parse(
		readFileSync('tests/fixtures/tailwindcss/comparison.json', 'utf8'),
	)
	const record = requireValue(isComparisonRecord(comparison) ? comparison : undefined)
	const utilities = new Set(collectLeaves(CLASS_NAMES.bootstrap.utilities).map(([, name]) => name))
	expect(shared).toEqual(record.shared.filter((name) => utilities.has(name)).sort())
})

it('recreates the tuned built sheet from its Sass barrel after one round trip', () => {
	const compiled = compile('src/tailwindcss/index.scss').css
	const built = readFileSync('dist/src/tailwindcss/index.css', 'utf8').replace('/*$vite$:1*/', '')
	expect(roundTrip(compiled)).toBe(roundTrip(built))
	expect(roundTrip(compiled + '\n.planted { opacity: .5 }')).not.toBe(roundTrip(built))
	expect(() =>
		compileString("@use 'src/bootstrap/tokens' with ($reset: true, $layered: false);", {
			loadPaths: ['.'],
		}),
	).toThrow('The reset switch requires layered output')
})

it('reads only the unique curation table and rejects planted, removed, and malformed rows', () => {
	const header =
		'| Form | Class or selector | Longhands | Witness | Reading |\n| --- | --- | --- | --- | --- |\n'
	const prefix = '## Tailwind compatibility sheet\n' + header
	const row =
		'| reboot | `card-text` | `margin-bottom` | `<p class="card-text">Archive note</p>` | Keeps paragraph margin |\n'
	const expected = [
		{
			form: 'reboot',
			selector: 'card-text',
			longhands: ['margin-bottom'],
			witness: '<p class="card-text">Archive note</p>',
			reading: 'Keeps paragraph margin',
		},
	]
	const text = prefix + row
	expect(readCuration(text)).toEqual(expected)
	expect(readCuration(text.replaceAll('\n', '\r\n'))).toEqual(expected)
	expect(readCuration(prefix)).toEqual([])
	expect(readCuration(prefix)).not.toEqual(expected)
	expect(
		readCuration(
			text +
				'| restore | `svg:where(.bi)` | `display` | `<svg class="bi"></svg>` | Keeps inline display |\n',
		),
	).not.toEqual(expected)
	expect(readCuration(text + '\n## Other\n' + header)).toEqual(expected)
	expect(() => readCuration('')).toThrow('Missing Tailwind compatibility sheet heading')
	expect(() => readCuration(text + '\n' + header)).toThrow('Expected one curation table')
	expect(() => readCuration(text + row)).toThrow('Duplicate curation row')
	expect(() => readCuration(prefix + row.replace('reboot', 'unknown'))).toThrow(
		'Malformed curation row',
	)
	expect(() => readCuration(prefix + row.replace('margin-bottom', ''))).toThrow(
		'Malformed curation row',
	)
	expect(() => readCuration(prefix + row.replace('|\n', '\n'))).toThrow('Malformed curation row')
	expect(() => readCuration(text.replace('| --- |', '| invalid |'))).toThrow(
		'Malformed curation separator',
	)
})

it('assigns reset and bootstrap to the tuned sheet and refuses the mirror ownership', () => {
	expect(SHEET_LAYERS[1]).toEqual(['reset', 'bootstrap'])
	expect(SHEET_LAYERS[1]).not.toEqual(['base'])
})

it('matches departure proof titles to consumers and rejects missing or unrelated titles', () => {
	const row = {
		scenario: 'proof',
		path: '$::title',
		bootstrap: 'Before',
		engine: 'After',
		reason: 'Title control',
		proof: 'Tip.test.ts: preserves the title, profile=%s',
	}
	expect(matchesDepartureProof(row, 'preserves the title, profile=tooltip')).toBe(true)
	expect(matchesDepartureProof(row, 'removes the title, profile=tooltip')).toBe(false)
	expect(matchesDepartureProof({ ...row, proof: 'Tip.test.ts: $name' }, 'anything')).toBe(false)
	expect(matchesDepartureProof({ ...row, proof: 'Tip.test.ts:' }, 'anything')).toBe(false)
	expect(
		matchesDepartureProof(
			{ ...row, proof: 'Tip.test.ts: preserves the title' },
			'preserves the title',
		),
	).toBe(true)
})

it('assigns every Engine departure to exactly one proof family', () => {
	const families = createDepartureFamilies()
	const rows = readDepartures(guide, 'Engine departures')
	expect(rows.length).toBeGreaterThan(0)
	for (const row of rows)
		expect(
			Object.values(families).filter((select) => select(row)),
			`${row.scenario} ${row.path}`,
		).toHaveLength(1)
	const planted = {
		scenario: 'unclaimed',
		path: '$::title',
		bootstrap: '<unset>',
		engine: 'Title',
		reason: 'Control',
		proof: 'unknown.test.ts: no family',
	}
	expect(Object.values(families).filter((select) => select(planted))).toHaveLength(0)
})
import {
	TAILWIND_SAMPLE,
	isTailwindRecord,
	collectTailwindNames,
	collectTailwindProperties,
	CLASS_SAMPLE,
	CLASS_EXPECTATIONS,
	ENGINE_SAMPLE,
	isEngineRecord,
	collectSelectorClasses,
	joinKeys,
	collectPaths,
	collectInventoryClasses,
	collectEngineLiterals,
	scanEngineEvidence,
	LAYER_ORDER,
	LAYER_STATEMENT,
	collectLeaves,
	scanBootstrapSources,
	INVENTORY_SAMPLE,
	collectInventoryRules,
	collectInventoryImportant,
	collectInventoryNames,
	collectInventoryRootNames,
	isInventoryRecord,
	matchesBootstrapRoot,
	stripCharset,
	readDepartures,
	collectPriorityCollisions,
	collectFallbackGroups,
	isSassPassRecord,
} from './setup.js'
import { readBootstrapEngine, readBootstrapInventory } from './setupServer.js'

describe('Tailwind record guards', () => {
	it('reads custom-property declarations without counting references', () => {
		expect(
			collectTailwindProperties(
				':root {\n --spacing: var(--absent);\n --tone: red;\n --spacing: 2px;\n}\n@property --registered {\n syntax: "<number>";\n}',
			),
		).toEqual(['--registered', '--spacing', '--tone'])
		expect(collectTailwindProperties('color: var(--reference);')).toEqual([])
	})
	it('accepts the handwritten record and refuses missing fields, wrong types, and functions', () => {
		expect(isTailwindRecord(TAILWIND_SAMPLE)).toBe(true)
		for (const key of Object.keys(TAILWIND_SAMPLE)) {
			const missing = Object.fromEntries(
				Object.entries(TAILWIND_SAMPLE).filter(([name]) => name !== key),
			)
			expect(isTailwindRecord(missing)).toBe(false)
			expect(isTailwindRecord({ ...TAILWIND_SAMPLE, [key]: 123 })).toBe(false)
			expect(isTailwindRecord({ ...TAILWIND_SAMPLE, [key]: () => [] })).toBe(false)
		}
		expect(
			isTailwindRecord({
				...TAILWIND_SAMPLE,
				variants: [{ ...TAILWIND_SAMPLE.variants[0], selectors: () => [] }],
			}),
		).toBe(false)
		expect(
			isTailwindRecord({
				...TAILWIND_SAMPLE,
				classes: [{ name: 'flex', order: '0', css: '', suffixes: 2 }],
			}),
		).toBe(false)
		expect(
			isTailwindRecord({ ...TAILWIND_SAMPLE, classes: [{ name: 'flex', order: 0, css: '' }] }),
		).toBe(false)
		expect(
			isTailwindRecord({
				...TAILWIND_SAMPLE,
				theme: {
					entries: [{ name: '--spacing', value: '1px', options: ['UNKNOWN'] }],
					keyframes: '',
				},
			}),
		).toBe(false)
		expect(isTailwindRecord(null)).toBe(false)
	})
	it('selects exact selector identities and accepted Bootstrap names without duplicates', () => {
		expect(collectTailwindNames(TAILWIND_SAMPLE)).toEqual(['collapse', 'flex'])
		expect(collectTailwindNames({ ...TAILWIND_SAMPLE, classes: [], bootstrap: [] })).toEqual([])
		expect(
			collectTailwindNames({
				...TAILWIND_SAMPLE,
				classes: [{ name: 'w-1/2', order: '0', css: '.w-1\\/2 {\n width: 50%;\n}\n' }],
				bootstrap: [],
			}),
		).toEqual(['w-1/2'])
		expect(
			collectTailwindNames({
				...TAILWIND_SAMPLE,
				classes: [{ name: 'flex', order: '0', css: '.flex.other {\n display: flex;\n}\n' }],
				bootstrap: [],
			}),
		).toEqual([])
	})
})

describe('class projections', () => {
	it('excludes event and selector className literals that do not reach a class write', () => {
		expect(
			scanEngineEvidence(
				{ ...ENGINE_SAMPLE, writes: [] },
				{
					'node_modules/bootstrap/js/src/sample.js':
						"const Default = { className: 'event-name' }\nconst selector = { className: '.selector' }\nEventHandler.trigger(element, Default.className)\nelement.querySelector(selector.className)",
				},
			),
		).toEqual([])
	})
	it.each(['root', 'root-variant', 'tint', 'state'])(
		'refuses mixed API regions before classifying %s',
		(name) => {
			const record = {
				...CLASS_SAMPLE,
				nodes: [
					...CLASS_SAMPLE.nodes,
					{
						kind: 'rule' as const,
						line: 25,
						selector: `.${name}`,
						declarations: [{ property: '--tone', value: 'red', important: false }],
					},
				],
			}
			expect(() => collectInventoryClasses(record, ENGINE_SAMPLE)).toThrow(
				new Error(`Mixed class regions: ${name}`),
			)
		},
	)
	it('admits container across distinct non-API regions', () => {
		const member = collectInventoryClasses(readBootstrapInventory(), readBootstrapEngine()).find(
			({ name }) => name === 'container',
		)
		expect(member?.category).toBe('components')
		expect([...new Set(member?.sites.map(({ region }) => region))].sort()).toEqual([
			'scss/_containers.scss',
			'scss/_navbar.scss',
		])
	})
	it.each([
		{ names: ['x', 'x'], message: 'Registry path collision: duplicate name' },
		{ names: ['x', 'x-base'], message: 'Registry leaf/group conflict: x' },
		{
			names: ['x', 'x-base-tone'],
			message: 'Registry path collision or leaf/group conflict: x-base-tone',
		},
		{ names: ['x-base', 'x-base-base'], message: 'Registry leaf/group conflict: x-base' },
		{ names: [''], message: 'Empty registry segment: ' },
		{ names: ['-x'], message: 'Empty registry segment: -x' },
		{ names: ['x-'], message: 'Empty registry segment: x-' },
		{ names: ['x--y'], message: 'Empty registry segment: x--y' },
	])('pins the exact path refusal %#', ({ names, message }) => {
		expect(() => collectPaths(names)).toThrow(new Error(message))
	})
	it('files a namespaced root segment as a component on its own path', () => {
		const classes = collectInventoryClasses(
			{
				...CLASS_SAMPLE,
				nodes: [
					...CLASS_SAMPLE.nodes,
					{
						kind: 'rule',
						line: 7,
						selector: '.ns-root-auto',
						declarations: [{ property: '--tone', value: 'red', important: false }],
					},
				],
			},
			{
				...ENGINE_SAMPLE,
				writes: [...ENGINE_SAMPLE.writes, { name: 'ns-root-auto', operation: 'add', sites: [] }],
			},
		)
		expect(classes.find(({ name }) => name === 'ns-root-auto')?.category).toBe('components')
		expect(collectPaths(['ns-root-auto'])).toEqual([[['ns', 'root', 'auto'], 'ns-root-auto']])
	})
	it('keeps a non-engine namespaced root segment in the utilities API a utility', () => {
		const classes = collectInventoryClasses(
			{
				...CLASS_SAMPLE,
				nodes: [
					...CLASS_SAMPLE.nodes,
					{
						kind: 'rule',
						line: 25,
						selector: '.ns-root-auto',
						declarations: [{ property: 'color', value: 'red', important: false }],
					},
				],
			},
			ENGINE_SAMPLE,
		)
		expect(classes.find(({ name }) => name === 'ns-root-auto')?.category).toBe('utilities')
	})
	it('keeps an engine-written inflection without a root segment composable', () => {
		const classes = collectInventoryClasses(
			{
				...CLASS_SAMPLE,
				nodes: [
					...CLASS_SAMPLE.nodes,
					{
						kind: 'rule',
						line: 7,
						selector: '.rooting',
						declarations: [{ property: 'color', value: 'red', important: false }],
					},
				],
			},
			{
				...ENGINE_SAMPLE,
				writes: [...ENGINE_SAMPLE.writes, { name: 'rooting', operation: 'add', sites: [] }],
			},
		)
		expect(classes.find(({ name }) => name === 'rooting')?.category).toBe('composables')
	})
	it('keeps a custom-property-only root with its parts under a terminal base', () => {
		const record = {
			...CLASS_SAMPLE,
			nodes: [
				{
					kind: 'rule' as const,
					line: 2,
					selector: '.root',
					declarations: [{ property: '--tone', value: 'red', important: false }],
				},
				{
					kind: 'rule' as const,
					line: 3,
					selector: '.root-part',
					declarations: [{ property: 'color', value: 'red', important: false }],
				},
			],
		}
		const classes = collectInventoryClasses(record, ENGINE_SAMPLE)
		expect(classes.map(({ name, category }) => [name, category])).toEqual([
			['root', 'components'],
			['root-part', 'components'],
		])
		expect(
			collectPaths(
				classes.filter(({ category }) => category === 'components').map(({ name }) => name),
			),
		).toEqual([
			[['root', 'base'], 'root'],
			[['root', 'part'], 'root-part'],
		])
	})
	it('binds direct and aliased engine literals and refuses unrelated writes', () => {
		expect(
			collectEngineLiterals(
				'orderClassName',
				"const CLASS_NAME_NEXT = 'next'\nconst CLASS_NAME_PREV = 'prev'\nconst orderClassName = forward ? CLASS_NAME_NEXT : CLASS_NAME_PREV",
			),
		).toEqual(['next', 'prev'])
		expect(
			collectEngineLiterals("'literal', CLASS_NAME_SHOW", "const CLASS_NAME_SHOW = 'show'"),
		).toEqual(['literal', 'show'])
		expect(collectEngineLiterals('extraClass', '')).toEqual([])
		const record = { ...ENGINE_SAMPLE, writes: ENGINE_SAMPLE.writes.slice(0, 1) }
		expect(
			scanEngineEvidence(record, {
				'node_modules/bootstrap/js/src/sample.js': "element.classList.add('root')",
			}),
		).toEqual([])
		expect(
			scanEngineEvidence(record, {
				'node_modules/bootstrap/js/src/sample.js': "element.classList.add('other')",
			}),
		).toEqual([
			'Citation does not bind the name: root at node_modules/bootstrap/js/src/sample.js:1',
			'Citation text differs: root at node_modules/bootstrap/js/src/sample.js:1',
		])
		expect(
			scanEngineEvidence(
				{ ...ENGINE_SAMPLE, writes: [] },
				{
					'node_modules/bootstrap/js/src/sample.js':
						"const CLASS_NAME_LOST = 'lost'\nelement.classList.remove(CLASS_NAME_LOST)",
				},
			),
		).toEqual(['Written literal missing: lost in node_modules/bootstrap/js/src/sample.js'])
		expect(scanEngineEvidence(record, {})).toEqual([
			'Citation carries no add write: root at node_modules/bootstrap/js/src/sample.js:1',
			'Citation text differs: root at node_modules/bootstrap/js/src/sample.js:1',
		])
	})
	it('reads every selector token, excludes quoted and attribute text, and decodes escapes', () => {
		expect(
			collectSelectorClasses(
				'.panel.active:is(.child, .other):not([title=".false"]) > .-offset, .panel',
			),
		).toEqual(['-offset', 'active', 'child', 'other', 'panel'])
		expect(
			collectSelectorClasses(
				String.raw`.\31 0, .a\:b, .\000061 lpha, .x\00002e y, .café, .\0 , .\110000 `,
			),
		).toEqual(['10', 'a:b', 'alpha', 'café', 'x.y', '�'])
		expect(
			collectSelectorClasses(
				String.raw`[title='escaped\' .false'][data-value=\.ignored] .real /* .comment */ :lang('.string')`,
			),
		).toEqual(['real'])
		expect(collectSelectorClasses(String.raw`type\.not-a-class #id\.not-a-class .actual`)).toEqual([
			'actual',
		])
		expect(collectSelectorClasses('')).toEqual([])
		for (const selector of [
			'.valid { color: red }',
			'.valid[',
			'.valid]',
			'.valid:not(',
			'.valid)',
			'.valid\\',
			'.1bad',
			'.valid/*',
			'.valid[title="x]',
			'.valid[[]]',
		])
			expect(() => collectSelectorClasses(selector)).toThrow('Unreadable selector')
	})

	it('derives canonical paths and refuses duplicate, empty, and base-conflicting names', () => {
		expect(collectPaths(['btn-primary', 'lh-base', 'btn', 'w-25', 'base'])).toEqual([
			[['base', 'base'], 'base'],
			[['btn', 'base'], 'btn'],
			[['btn', 'primary'], 'btn-primary'],
			[['lh', 'base', 'base'], 'lh-base'],
			[['w', '25'], 'w-25'],
		])
		expect(joinKeys(['lh', 'base', 'base'])).toBe('lh-base')
		expect(joinKeys(['base', 'tone'])).toBe('base-tone')
		expect(joinKeys(['btn', 'base'])).toBe('btn')
		expect(joinKeys([])).toBe('')
		expect(collectPaths([])).toEqual([])
	})

	it('classifies handwritten rules in precedence order and uses each nested rule line', () => {
		const classes = collectInventoryClasses(CLASS_SAMPLE, ENGINE_SAMPLE)
		expect(classes.map(({ name, category }) => [name, category])).toEqual(CLASS_EXPECTATIONS)
		expect(classes.find(({ name }) => name === 'utility')?.sites).toEqual([
			{
				selector: '.utility',
				context: ['@media print', '@supports (display: grid)'],
				line: 24,
				region: 'scss/utilities/_api.scss',
			},
		])
		expect(classes.map(({ name }) => name)).not.toContain('frame-control')
		const direct = {
			...CLASS_SAMPLE,
			nodes: CLASS_SAMPLE.nodes.map((node) =>
				node.kind === 'rule' && node.selector === '.tint'
					? { ...node, declarations: [{ property: 'color', value: 'red', important: false }] }
					: node,
			),
		}
		expect(
			collectInventoryClasses(direct, ENGINE_SAMPLE).find(({ name }) => name === 'tint')?.category,
		).toBe('components')
		const planted = {
			...ENGINE_SAMPLE,
			writes: [...ENGINE_SAMPLE.writes, { name: 'isolated', operation: 'add' as const, sites: [] }],
		}
		expect(
			collectInventoryClasses(CLASS_SAMPLE, planted).find(({ name }) => name === 'isolated')
				?.category,
		).toBe('composables')
		expect(
			collectInventoryClasses(CLASS_SAMPLE, planted).find(({ name }) => name === 'root')?.category,
		).toBe('components')
		expect(() =>
			collectInventoryClasses(
				{
					...CLASS_SAMPLE,
					nodes: [
						...CLASS_SAMPLE.nodes,
						{
							kind: 'rule',
							line: 25,
							selector: '.isolated',
							declarations: [{ property: 'color', value: 'red', important: false }],
						},
					],
				},
				ENGINE_SAMPLE,
			),
		).toThrow('Mixed class regions: isolated')
		expect(() => collectInventoryClasses({ ...CLASS_SAMPLE, regions: [] }, ENGINE_SAMPLE)).toThrow(
			'No unique class region',
		)
		expect(collectInventoryClasses({ ...CLASS_SAMPLE, nodes: [] }, ENGINE_SAMPLE)).toEqual([])
	})

	it('guards engine records without throwing on malformed or hostile input', () => {
		expect(isEngineRecord(ENGINE_SAMPLE)).toBe(true)
		expect(isEngineRecord(readBootstrapEngine())).toBe(true)
		for (const value of [
			null,
			{},
			{ ...ENGINE_SAMPLE, files: { bad: '0'.repeat(64) } },
			{ ...ENGINE_SAMPLE, writes: Array(1) },
			{ ...ENGINE_SAMPLE, writes: [{ name: 'x', operation: 'contains', sites: [] }] },
			{ ...ENGINE_SAMPLE, writes: [...ENGINE_SAMPLE.writes, ...ENGINE_SAMPLE.writes] },
			{
				...ENGINE_SAMPLE,
				get files() {
					throw new Error('hostile')
				},
			},
		])
			expect(isEngineRecord(value)).toBe(false)
	})

	it('reads the committed class census under the category law', () => {
		const classes = collectInventoryClasses(readBootstrapInventory(), readBootstrapEngine())
		expect(classes).toHaveLength(2025)
		expect(new Set(classes.map(({ name }) => name)).size).toBe(2025)
	})
})

describe('inventory projections', () => {
	it('projects priority collisions and same-priority fallback groups from handwritten rules', () => {
		const rules = collectInventoryRules(INVENTORY_SAMPLE)
		expect(collectPriorityCollisions(rules)).toEqual([])
		const collision = rules.map(({ rule }) => ({
			rule: {
				...rule,
				declarations: [
					...rule.declarations,
					{ property: '--bs-alpha', value: 'green', important: false },
				],
			},
		}))
		expect(collectPriorityCollisions(collision)).toEqual([
			{ property: '--bs-alpha', value: 'red', important: true },
			{ property: '--bs-alpha', value: 'blue', important: true },
		])
		expect(collectFallbackGroups(rules)).toEqual([
			{
				selector: ':root, [data-bs-theme="light"]',
				property: '--bs-alpha',
				important: true,
				values: ['red', 'blue'],
			},
		])
		expect(collectPriorityCollisions([])).toEqual([])
		expect(collectFallbackGroups([])).toEqual([])
	})
	it('validates the indexed Sass pass record and refuses malformed pairs or digest', () => {
		const record = { digest: 'a'.repeat(64), pairs: [{ index: 0, before: 'a;', after: 'b;' }] }
		expect(isSassPassRecord(record)).toBe(true)
		expect(isSassPassRecord({ ...record, pairs: [] })).toBe(true)
		for (const value of [
			null,
			{},
			{ ...record, digest: 'bad' },
			{ ...record, pairs: [{}] },
			{ ...record, pairs: [{ index: -1, before: '', after: '' }] },
			{ ...record, pairs: [{ index: 0, before: 1, after: '' }] },
			{ ...record, pairs: Array(1) },
			{
				...record,
				get pairs() {
					throw new Error('hostile')
				},
			},
		])
			expect(isSassPassRecord(value)).toBe(false)
	})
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
		const roots = collectInventoryRootNames(record)
		expect(record.census.rules).toBe(2550)
		expect(record.census.important).toBe(1716)
		expect(collectInventoryImportant(record)).toHaveLength(1716)
		expect(collectInventoryNames(record)).toHaveLength(449)
		expect(
			collectInventoryRules(record).filter(
				({ context }) => !context.some((header) => header.startsWith('@keyframes ')),
			),
		).toHaveLength(record.census.rules)
		expect(roots).toHaveLength(127)
		expect(roots).toEqual(
			expect.arrayContaining([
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
			]),
		)
	})
})

describe('pure CSS text helpers', () => {
	it('selects the sheet and engine tables independently and refuses an unknown section', () => {
		const markdown =
			'## Departures\n| Selector | Property | Condition | Reason |\n| --- | --- | --- | --- |\n| .alert | color | all | Sheet proof |\n## Browser entry\n### Engine departures\n| Scenario | Path | Bootstrap | Engine | Reason | Proof |\n| --- | --- | --- | --- | --- | --- |\n| 1:click | $::class | <absent> | ["active"] | Button event | button proof |\n### Next\n| ignored |'
		expect(readDepartures(markdown, 'Departures')).toEqual([
			{ selector: '.alert', property: 'color', condition: 'all', reason: 'Sheet proof' },
		])
		expect(readDepartures(markdown, 'Engine departures')).toEqual([
			{
				scenario: '1:click',
				path: '$::class',
				bootstrap: '<absent>',
				engine: '["active"]',
				reason: 'Button event',
				proof: 'button proof',
			},
		])
		expect(() => readDepartures(markdown, 'Unknown')).toThrow('Missing Unknown heading')
		expect(() => readDepartures(markdown.replace('button proof', ''), 'Engine departures')).toThrow(
			'Incomplete row',
		)
	})
	it('reads populated and empty departure tables and refuses missing or incomplete records', () => {
		const empty =
			'## Departures\n\n| Selector | Property | Condition | Reason |\n| --- | --- | --- | --- |\n'
		expect(readDepartures(empty, 'Departures')).toEqual([])
		expect(
			readDepartures(
				empty +
					'| `.alpha` | `color` | `all` | `alpha proof` |\n| `.beta` | `display` | `@media print` | beta proof |\n## Next\n| ignored |',
				'Departures',
			),
		).toEqual([
			{ selector: '.alpha', property: 'color', condition: 'all', reason: 'alpha proof' },
			{ selector: '.beta', property: 'display', condition: '@media print', reason: 'beta proof' },
		])
		expect(readDepartures(empty.replaceAll('\n', '\r\n'), 'Departures')).toEqual([])
		expect(() => readDepartures('', 'Departures')).toThrow('Missing Departures heading')
		expect(() =>
			readDepartures(
				'## Departures\n## Next\n' + empty.split('\n').slice(1).join('\n'),
				'Departures',
			),
		).toThrow('Missing Departures table columns')
		expect(() =>
			readDepartures(empty.replace('| --- | --- | --- | --- |', ''), 'Departures'),
		).toThrow('Missing Departures table separator')
		expect(() => readDepartures(empty + '| .alpha | color | all | |', 'Departures')).toThrow(
			'Incomplete row in the Bootstrap departure table',
		)
		expect(() => readDepartures(empty + '| .alpha | color | all | because', 'Departures')).toThrow(
			'Unterminated row in the Bootstrap departure table',
		)
		expect(() =>
			readDepartures(empty + empty.split('\n').slice(2).join('\n'), 'Departures'),
		).toThrow('Second Departures table')
	})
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
		expect(scanBootstrapSources({ 'quoted.scss': '.x { content: "Hello!"; }' })).toEqual([])
		expect(scanBootstrapSources({ 'content.scss': '.x { content: "Layer (1)"; }' })).toEqual([])
		expect(
			scanBootstrapSources({ 'comment.scss': '// the bootstrap layer (see _mixins)' }),
		).toEqual([])
		expect(scanBootstrapSources({ 'unlayer.scss': '@include unlayer((display none,));' })).toEqual(
			[],
		)
		expect(
			scanBootstrapSources({ 'flag.scss': '.x { color: red ! /* note */ important; }' }),
		).toEqual(['flag.scss'])
		expect(scanBootstrapSources({ 'space.scss': '.x { color: red ! important; }' })).toEqual([
			'space.scss',
		])
		expect(scanBootstrapSources({ 'newline.scss': '.x { color: red !\n important; }' })).toEqual([
			'newline.scss',
		])
		expect(scanBootstrapSources({ 'import.scss': "@import url('x.css') layer(foreign);" })).toEqual(
			['import.scss'],
		)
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
})

import preflightRecord from './fixtures/tailwindcss/preflight.json'
import { PREFLIGHT_SAMPLE, isPreflightRecord, readPreflight } from './setup.js'
import { readTailwindInventory } from './setupServer.js'

describe('preflight record binding', () => {
	it('accepts a handwritten record and refuses malformed populations and rows', () => {
		expect(isPreflightRecord(PREFLIGHT_SAMPLE)).toBe(true)
		for (const key of Object.keys(PREFLIGHT_SAMPLE)) {
			expect(
				isPreflightRecord(
					Object.fromEntries(Object.entries(PREFLIGHT_SAMPLE).filter(([name]) => name !== key)),
				),
			).toBe(false)
			expect(isPreflightRecord({ ...PREFLIGHT_SAMPLE, [key]: 1 })).toBe(false)
		}
		expect(isPreflightRecord(null)).toBe(false)
		expect(isPreflightRecord({ ...PREFLIGHT_SAMPLE, elements: ['div', 'div'] })).toBe(false)
		expect(isPreflightRecord({ ...PREFLIGHT_SAMPLE, elements: ['span', 'div'] })).toBe(false)
		expect(isPreflightRecord({ ...PREFLIGHT_SAMPLE, elements: ['.div'] })).toBe(false)
		expect(isPreflightRecord({ ...PREFLIGHT_SAMPLE, pseudos: [':hover'] })).toBe(false)
		expect(
			isPreflightRecord({ ...PREFLIGHT_SAMPLE, rows: [...PREFLIGHT_SAMPLE.rows].reverse() }),
		).toBe(false)
		for (const row of PREFLIGHT_SAMPLE.rows) {
			expect(
				isPreflightRecord({ ...PREFLIGHT_SAMPLE, rows: [{ ...row, preflight: row.alone }] }),
			).toBe(false)
			expect(isPreflightRecord({ ...PREFLIGHT_SAMPLE, rows: [{ ...row, element: 'span' }] })).toBe(
				false,
			)
			expect(
				isPreflightRecord({ ...PREFLIGHT_SAMPLE, rows: [{ ...row, pseudo: '::after' }] }),
			).toBe(false)
			expect(
				isPreflightRecord({ ...PREFLIGHT_SAMPLE, rows: [{ ...row, longhand: '--custom' }] }),
			).toBe(false)
			for (const key of ['element', 'longhand', 'alone', 'preflight'])
				expect(
					isPreflightRecord({ ...PREFLIGHT_SAMPLE, rows: [{ ...row, [key]: undefined }] }),
				).toBe(false)
		}
		expect(
			isPreflightRecord({
				...PREFLIGHT_SAMPLE,
				tailwindcss: { ...PREFLIGHT_SAMPLE.tailwindcss, integrity: 'invalid' },
			}),
		).toBe(false)
		expect(
			isPreflightRecord({ ...PREFLIGHT_SAMPLE, bootstrap: { version: 'invalid', digest: 'bad' } }),
		).toBe(false)
		expect(
			isPreflightRecord({
				get tailwindcss() {
					throw new Error('getter control')
				},
			}),
		).toBe(false)
	})
	it('binds every package field and rejects each changed field independently', () => {
		expect(readPreflight(PREFLIGHT_SAMPLE, PREFLIGHT_SAMPLE)).toBe(PREFLIGHT_SAMPLE)
		expect(() => readPreflight({}, PREFLIGHT_SAMPLE)).toThrow('malformed')
		for (const field of ['version', 'integrity', 'digest'])
			expect(() =>
				readPreflight(PREFLIGHT_SAMPLE, {
					...PREFLIGHT_SAMPLE,
					tailwindcss: { ...PREFLIGHT_SAMPLE.tailwindcss, [field]: 'changed' },
				}),
			).toThrow('binding')
		for (const field of ['version', 'digest'])
			expect(() =>
				readPreflight(PREFLIGHT_SAMPLE, {
					...PREFLIGHT_SAMPLE,
					bootstrap: { ...PREFLIGHT_SAMPLE.bootstrap, [field]: 'changed' },
				}),
			).toThrow('binding')
	})
	it('binds the committed record to both independently validated installed inventories', () => {
		const record = readPreflight(preflightRecord, {
			tailwindcss: readTailwindInventory(),
			bootstrap: readBootstrapInventory(),
		})
		expect(record.tailwindcss.version).toBe('4.3.3')
		expect(record.bootstrap.version).toBe('5.3.8')
		expect(record.rows.length).toBeGreaterThan(0)
	})
})

import { createHash } from 'node:crypto'
import { createHostileValues } from '@orkestrel/test'
import {
	COMPARISON_SAMPLE,
	collectSimilarSites,
	digestSimilar,
	isComparisonRecord,
	isSimilarRecord,
} from './setup.js'

describe('Tailwind comparison shapes', () => {
	it('accepts the handwritten comparison and refuses malformed bindings and rows', () => {
		expect(isComparisonRecord(COMPARISON_SAMPLE)).toBe(true)
		expect(
			isComparisonRecord({ ...COMPARISON_SAMPLE, bootstrap: { version: 'sample', digest: 'bad' } }),
		).toBe(false)
		expect(isComparisonRecord({ ...COMPARISON_SAMPLE, shared: ['mt-3', 'collapse'] })).toBe(false)
		expect(isComparisonRecord({ ...COMPARISON_SAMPLE, shared: ['collapse', 'collapse'] })).toBe(
			false,
		)
		expect(
			isComparisonRecord({
				...COMPARISON_SAMPLE,
				correspondences: [{ bootstrap: 'd-flex', candidates: [] }],
			}),
		).toBe(false)
		expect(
			isComparisonRecord({
				...COMPARISON_SAMPLE,
				correspondences: [{ bootstrap: 'd-flex', candidates: ['[display:flex]'] }],
			}),
		).toBe(false)
		for (const value of createHostileValues()) expect(isComparisonRecord(value)).toBe(false)
	})
	it('accepts similar shapes and refuses missing reasons and invalid digests', () => {
		const row = {
			bootstrap: 'd-flex',
			tailwindcss: 'block',
			reason: 'Control pair',
			digest: '0'.repeat(64),
		}
		expect(isSimilarRecord({ rows: [] })).toBe(true)
		expect(isSimilarRecord({ rows: [row] })).toBe(true)
		expect(isSimilarRecord({ rows: [{ ...row, reason: ' ' }] })).toBe(false)
		expect(isSimilarRecord({ rows: [{ ...row, digest: 'stale' }] })).toBe(false)
		expect(isSimilarRecord({ rows: [{ ...row, tailwindcss: 3 }] })).toBe(false)
		for (const value of createHostileValues()) expect(isSimilarRecord(value)).toBe(false)
	})
	it('hashes both site projections against the independent Node digest', async () => {
		const sites = ['.d-flex { display: flex !important; }', '.d-grid { display: grid; }']
		const text = '.block {\n  display: block;\n}\n'
		const expected = createHash('sha256')
			.update(
				'.d-flex { display: flex !important; }\n.d-grid { display: grid; }\n.block {\n  display: block;\n}\n',
			)
			.digest('hex')
		expect(await digestSimilar(sites, text)).toBe(expected)
		expect(await digestSimilar([...sites].reverse(), text)).not.toBe(expected)
		expect(await digestSimilar(sites, `${text} `)).not.toBe(expected)
		expect(await digestSimilar([], '')).toBe(createHash('sha256').update('\n').digest('hex'))
	})
	it('projects token declarations separately and binds one level of referenced values', async () => {
		const inventory = {
			...INVENTORY_SAMPLE,
			nodes: [
				{
					kind: 'rule',
					line: 1,
					selector: ':root, [data-bs-theme=light]',
					declarations: [
						{ property: '--bs-radius', value: 'var(--bs-other)', important: false },
						{ property: '--bs-other', value: '2rem', important: false },
					],
				},
				{
					kind: 'rule',
					line: 2,
					selector: '.rounded',
					declarations: [{ property: 'border-radius', value: 'var(--bs-radius)', important: true }],
				},
			],
		} as const
		expect(collectSimilarSites(inventory, '--bs-radius')).toEqual(['--bs-radius: var(--bs-other)'])
		expect(collectSimilarSites(inventory, 'missing')).toEqual([])
		const sites = collectSimilarSites(inventory, 'rounded')
		expect(sites).toEqual(['.rounded { border-radius: var(--bs-radius) !important; }'])
		const record = {
			...TAILWIND_SAMPLE,
			theme: {
				...TAILWIND_SAMPLE.theme,
				entries: [
					{ name: '--radius', value: 'var(--other)', options: [] },
					{ name: '--other', value: '3rem', options: [] },
				],
			},
		}
		const text = '.round { border-radius: var(--radius); }'
		const expected = createHash('sha256')
			.update(
				'.rounded { border-radius: var(--bs-radius) !important; }\n.round { border-radius: var(--radius); }\n--bs-radius: var(--bs-other)\n--radius: var(--other)',
			)
			.digest('hex')
		expect(await digestSimilar(sites, text, inventory, record)).toBe(expected)
		expect(
			await digestSimilar(sites, text, inventory, {
				...record,
				theme: {
					...record.theme,
					entries: record.theme.entries.map((entry) =>
						entry.name === '--other' ? { ...entry, value: '99rem' } : entry,
					),
				},
			}),
		).toBe(expected)
	})
})
import { isRecipeRecord, readExemptions } from './setup.js'

describe('compatibility recipe guards and exemptions', () => {
	it('guards every recipe field and nested package identity', () => {
		const record = {
			tailwindcss: { version: '4.3.3', integrity: 'sha512-example', digest: 'a'.repeat(64) },
			sheet: 'b'.repeat(64),
			candidates: ['flex'],
			recipe: '.flex { display: flex }',
			unexcluded: '',
		}
		expect(isRecipeRecord(record)).toBe(true)
		for (const key of Object.keys(record)) {
			expect(
				isRecipeRecord(Object.fromEntries(Object.entries(record).filter(([name]) => name !== key))),
			).toBe(false)
			expect(isRecipeRecord({ ...record, [key]: 123 })).toBe(false)
		}
		for (const key of Object.keys(record.tailwindcss))
			expect(
				isRecipeRecord({ ...record, tailwindcss: { ...record.tailwindcss, [key]: 123 } }),
			).toBe(false)
		expect(isRecipeRecord({ ...record, candidates: [123] })).toBe(false)
		expect(isRecipeRecord({ ...record, sheet: 'bad' })).toBe(false)
		expect(
			isRecipeRecord({ ...record, tailwindcss: { ...record.tailwindcss, digest: 'bad' } }),
		).toBe(false)
	})
	it('reads only the unique preflight table and refuses malformed rows', () => {
		const table = '| Selector | Property | Condition | Reason |\n| --- | --- | --- | --- |\n'
		const text =
			'## Departures\n' +
			table +
			'| `.other` | color | all | Another proof |\n## Tailwind compatibility sheet\n' +
			table
		expect(readExemptions(text)).toEqual([])
		expect(readExemptions(text.replaceAll('\n', '\r\n'))).toEqual([])
		expect(readExemptions(text + '| `img` | `display` | `all` | Image proof |\n')).toEqual([
			{ selector: 'img', property: 'display', condition: 'all', reason: 'Image proof' },
		])
		expect(readExemptions(text + '| `[hidden]` | `display` | | Hidden proof |\n')).toEqual([
			{ selector: '[hidden]', property: 'display', condition: '', reason: 'Hidden proof' },
		])
		expect(readExemptions(text + '\n| Override | Result |\n| --- | --- |\n')).toEqual([])
		expect(() => readExemptions('')).toThrow('Missing Tailwind compatibility sheet heading')
		expect(() => readExemptions('## Tailwind compatibility sheet\n## Next\n' + table)).toThrow(
			'Expected one preflight exemption table',
		)
		expect(() => readExemptions(text + table)).toThrow('Expected one preflight exemption table')
		expect(() => readExemptions(text + '| img | display | all | proof')).toThrow(
			'Unterminated row in the Tailwind exemption table',
		)
		expect(() => readExemptions(text + '| img | display | all | |')).toThrow(
			'Incomplete row in the Tailwind exemption table',
		)
	})
})
import { isIncompatibleRecord, RELATION_WIDTHS } from './setup.js'
import comparisonBinding from './fixtures/tailwindcss/comparison.json'
import incompatibleRecord from './fixtures/tailwindcss/incompatible.json'

describe('incompatible record guard', () => {
	it('accepts ordered bound rows and rejects malformed, duplicated, and out-of-population addresses', () => {
		const row = { name: 'sample', longhand: 'opacity', width: 0, alone: '1', unexcluded: '0.5' }
		const record = {
			bootstrap: comparisonBinding.bootstrap,
			tailwindcss: comparisonBinding.tailwindcss,
			widths: RELATION_WIDTHS,
			rows: [row],
		}
		expect(isIncompatibleRecord(record)).toBe(true)
		expect(isIncompatibleRecord(incompatibleRecord)).toBe(true)
		expect(isIncompatibleRecord({ ...record, rows: [] })).toBe(true)
		expect(
			isIncompatibleRecord({
				...record,
				rows: [row, { ...row, width: 575 }, { ...row, name: 'zebra' }],
			}),
		).toBe(true)
		for (const value of [
			null,
			{},
			{ ...record, bootstrap: { ...record.bootstrap, digest: 'changed' } },
			{ ...record, tailwindcss: { ...record.tailwindcss, integrity: 'changed' } },
			{ ...record, widths: [640, 0] },
			{ ...record, widths: [0, 0] },
			{ ...record, widths: [NaN] },
			{ ...record, widths: [-1] },
			{ ...record, rows: [row, row] },
			{ ...record, rows: [{ ...row, width: 1 }] },
			{ ...record, rows: [{ ...row, alone: 1 }] },
			{ ...record, rows: [{ ...row, longhand: '--custom' }] },
			{ ...record, widths: [Infinity] },
			{ ...record, widths: [0.5] },
			{ ...record, rows: [{ ...row, name: '' }] },
			{ ...record, rows: [{ ...row, width: 575 }, row] },
			{ ...record, rows: [{ ...row, name: 'zebra' }, row] },
			{ ...record, rows: [{ ...row, longhand: 'width' }, row] },
			{
				...record,
				get rows() {
					throw new Error('hostile getter')
				},
			},
		])
			expect(isIncompatibleRecord(value)).toBe(false)
		expect(() =>
			expect(isIncompatibleRecord({ ...record, rows: [{ ...row, width: 1 }] })).toBe(true),
		).toThrow('to be')
	})
})

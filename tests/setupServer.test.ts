import { existsSync, globSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import {
	appendMatrixConflict,
	dropMatrixRow,
	parseMatrix,
	renderTLAFindings,
	requireValue,
} from '@orkestrel/test'
import { readTLASpec, scanTLA, scanTLACitations } from '@orkestrel/test/server'
import * as tla from 'tla'
import { describe, expect, it } from 'vitest'
import {
	BOOTSTRAP_LAYER_CONTROL,
	INVENTORY_SAMPLE,
	checkInventoryBindings,
	collectInventoryImportant,
	scanBootstrapSources,
} from './setup.js'
import {
	CLAIM_SHARES,
	collectClaimHomes,
	computeClaimDigest,
	computeEvidenceDigest,
	filterClaimCases,
	filterClaimRows,
	filterRuledClaims,
	indexClaimStatements,
	inferClaimScope,
	matchesCaseEngine,
	matchesClaimHome,
	readClaimCell,
	readEngineHelpers,
	readEngineMatrices,
	renderClaimRow,
	scanClaimStatements,
	readCaseTitles,
	WORKSPACE_ROOT,
	createWorkspaceScratch,
	compileSass,
	loadSheet,
	readBootstrapVersion,
	readBootstrapEngine,
	readBootstrapSamples,
	readModuleKeys,
	readSheet,
	roundTrip,
	BOOTSTRAP_DIGEST,
	readBootstrapInventory,
	readInventoryRegion,
	renderNodes,
	compileContrastProbe,
	compileEntry,
	compilePublicSass,
	compileSassAs,
	compileStepProbe,
	collectUtilityPasses,
	collectBootstrapPartials,
	collectStatements,
	diffStatements,
	readStyleSources,
	readPackageBins,
	readPackageImports,
	readScriptCommands,
	collectPartHomes,
	collectUndrivenRows,
	readMatrixProofs,
	collectUnprovenRows,
	PART_SCOPES,
	readPartSubjects,
	readPlatformUse,
	TLA_CASES,
	TLA_DIRECTORY,
	BOOTSTRAP_MATRIX_ROOT,
	BOOTSTRAP_RESOLVE_SCRIPT,
	VENEER_MATRIX_PAIRS,
	VENEER_MATRIX_ROOT,
	buildChainedSubjects,
	collectBaseOutcomes,
	collectChainedTasks,
	executeResolveScript,
	indexRowFacts,
	readMatrixDefaults,
	readSelectionTasks,
	scanChainedTasks,
	scanRecipeReport,
	scanSelectionTasks,
	collectEventEmissions,
	collectMethodParameters,
	collectOptionDefaults,
	compileWorkspaceModules,
	inspectSkillAssertions,
} from './setupServer.js'

describe('engine source readers', () => {
	it('resolves an emitted event through a constant, a conditional, a pattern, a getter, and a parameter, and leaves each other form unresolved', () => {
		const registries = {
			LAMP_EVENTS: { dim: 'dim.vn.lamp', glow: 'glow.vn.lamp', query: 'query.vn.lamp' },
			FAN_EVENTS: { query: 'query.vn.fan' },
		}
		const code = `export class Lamp {
	get #names() { return this.fan ? FAN_EVENTS : LAMP_EVENTS }
	#emit(name) { emitVeneerEvent(host, LAMP_EVENTS[name], null, false) }
	run(on, given) {
		const name = LAMP_EVENTS.dim
		emitVeneerEvent(host, name, null, true)
		emitVeneerEvent(host, on ? LAMP_EVENTS.dim : LAMP_EVENTS.glow, null, false)
		this.#emit('glow')
		emitBootstrapEvent(host, this.#names.query)
		emitVeneerEvent(host, given, null, on)
		emitVeneerEvent(host, LAMP_EVENTS.mood, null, false)
	}
}
export function bindQuery(host, map) {
	const { query: wire, ...others } = map
	return () => emitVeneerEvent(host, wire, null, false)
}
`
		const other = `bindQuery(host, LAMP_EVENTS)
bindQuery(host, FAN_EVENTS)
if (emitBootstrapEvent(host, LAMP_EVENTS.dim).defaultPrevented) stop()
const event = ready ? emitBootstrapEvent(host, LAMP_EVENTS.glow) : undefined
if (event?.defaultPrevented) stop()
`
		expect(
			collectEventEmissions({ 'lamp.ts': code, 'other.ts': other }, registries).map(
				({ file, line, event, cancelable }) => [`${file}:${String(line)}`, event, cancelable],
			),
		).toEqual([
			['lamp.ts:3', 'glow.vn.lamp', false],
			['lamp.ts:6', 'dim.vn.lamp', true],
			['lamp.ts:7', 'dim.vn.lamp', false],
			['lamp.ts:7', 'glow.vn.lamp', false],
			['lamp.ts:9', 'query.vn.fan', false],
			['lamp.ts:9', 'query.vn.lamp', false],
			['lamp.ts:10', undefined, undefined],
			['lamp.ts:11', undefined, false],
			['lamp.ts:16', 'query.vn.lamp', false],
			['lamp.ts:16', 'query.vn.fan', false],
			['other.ts:3', 'dim.vn.lamp', true],
			['other.ts:4', 'glow.vn.lamp', true],
		])
	})

	it('collects the default an engine reads for each option, a bare literal among them', () => {
		const code = `resolveOptions(options, {
	min: defaultOption(isNumber, LAMP_DEFAULTS.min),
	describe: defaultOption(isFunction, describeLampLevel),
	on: optionalOption(isObject),
})
const step = this.#options.step ?? 5
const label = host.title ?? 'Lamp'
const held = match === undefined ? computeMatch(text) : match(text)
`
		expect(collectOptionDefaults('lamp.ts', code)).toEqual({
			min: ['LAMP_DEFAULTS.min'],
			describe: ['describeLampLevel'],
			step: ['5'],
			match: ['computeMatch'],
		})
	})

	it('collects a default behind an optional chain, an `||`, a chain of fallbacks, and a pattern', () => {
		const code = `class Lamp {
	constructor(host, { hue = 'warm' }: LampOptions = {}, { size = 2 }: Box = {}) {}
	read() {
		const { min = 0, max, on: held = [] } = this.#options
		const { delay = 9 } = resolveBoxOptions(input)
		return [options?.step ?? 5, resolved.level || 1, step ?? options.glow?.hold ?? 7, options.off && 3]
	}
}
`
		expect(collectOptionDefaults('lamp.ts', code)).toEqual({
			hue: ["'warm'"],
			min: ['0'],
			on: ['[]'],
			step: ['5'],
			level: ['1'],
			hold: ['7'],
		})
	})

	it('collects the parameter names of each method of an interface, and no property', () => {
		const code =
			'export interface Lamp { readonly level: number; dim(step: number, slow?: boolean): void; off(): void }'
		expect(collectMethodParameters('types.ts', code)).toEqual({
			'Lamp.dim': ['step', 'slow'],
			'Lamp.off': [],
		})
	})

	it('locates a diagnostic in its module, and labels each assertion that does not compile', () => {
		expect(
			compileWorkspaceModules({
				kept: "import { VeneerTime } from '@orkestrel/veneer/browser'\nexport const held = VeneerTime\n",
				planted: "export {}\nconst size: number = 'wide'\n",
			}).map(({ module, line, code }) => [module, line, code]),
		).toEqual([['planted', 2, 'TS2322']])
		expect(
			inspectSkillAssertions([
				{ column: 'Detail', label: 'kept', code: ';(true) satisfies Same<string, string>' },
				{ column: 'Detail', label: 'planted', code: ';(true) satisfies Same<string, number>' },
			]),
		).toEqual([expect.stringMatching(/^planted: /u)])
	}, 60000)
})

describe('public Sass compilation', () => {
	it('resolves the workspace package through its manifest and refuses an absent route', () => {
		expect(
			compilePublicSass("@use 'pkg:@orkestrel/veneer/bootstrap/scss' with ($layered: false);"),
		).toBe(compileSass('tests/fixtures/bootstrap/published.scss'))
		expect(() => compilePublicSass("@use 'pkg:@orkestrel/veneer/absent-module';")).toThrow(
			"Can't find stylesheet",
		)
		expect(compilePublicSass('.consumer { width: 1px; }')).toBe('.consumer {\n  width: 1px;\n}')
	})
})

describe('test title inventory', () => {
	it('reads nested TypeScript registrations and excludes placeholder-only titles', () => {
		const scratch = createWorkspaceScratch()
		try {
			scratch.write(
				'tests/nested/cases.ts',
				[
					"describe('suite', () => {",
					'  it("double quoted", () => {})',
					'  test(`plain template`, () => {})',
					"  it.each(['value'])('reads %s at %d', () => {})",
					"  it.skipIf(false)('conditional', () => {})",
					'  it(`reads ${choose({ value: 1 })} result`, () => {})',
					"  it.each([{ name: 'value' }])('$name', () => {})",
					"  it('%s%d', () => {})",
					'  test(`${value}`, () => {})',
					"  // it('comment impostor', () => {})",
					'  const source = "it(\'string impostor\', () => {})"',
					"  other('non-test', () => {})",
					'  it(title, () => {})',
					'})',
				].join('\n'),
			)
			scratch.write('tests/root.ts', "test('root title', () => {})")
			scratch.write('tests/conditional.ts', "it.runIf(true)('enabled title', () => {})")
			scratch.write('tests/ignored.js', "it('wrong extension', () => {})")
			scratch.write('outside.ts', "it('outside tree', () => {})")
			scratch.write('tests/punctuation.ts', "it.each([])('$plugin-$motion', () => {})")
			scratch.write('tests/pending.ts', "it.only.todo('pending title')")
			const { titles, excluded, todo } = readCaseTitles(scratch.path)
			expect(
				titles
					.map(({ title, file, line }) => ({ title, file, line }))
					.sort((first, second) => first.line - second.line),
			).toEqual([
				{ title: 'enabled title', file: 'tests/conditional.ts', line: 1 },
				{ title: 'suite', file: 'tests/nested/cases.ts', line: 1 },
				{ title: 'root title', file: 'tests/root.ts', line: 1 },
				{ title: 'double quoted', file: 'tests/nested/cases.ts', line: 2 },
				{ title: 'plain template', file: 'tests/nested/cases.ts', line: 3 },
				{ title: 'reads %s at %d', file: 'tests/nested/cases.ts', line: 4 },
				{ title: 'conditional', file: 'tests/nested/cases.ts', line: 5 },
				{ title: 'reads ${...} result', file: 'tests/nested/cases.ts', line: 6 },
			])
			expect(
				excluded
					.toSorted((first, second) => first.line - second.line)
					.map(({ title, file, line }) => ({ title, file, line })),
			).toEqual([
				{ title: '$plugin-$motion', file: 'tests/punctuation.ts', line: 1 },
				{ title: '$name', file: 'tests/nested/cases.ts', line: 7 },
				{ title: '%s%d', file: 'tests/nested/cases.ts', line: 8 },
				{ title: '${...}', file: 'tests/nested/cases.ts', line: 9 },
			])
			expect(
				titles
					.find(({ title }) => title === 'reads ${...} result')
					?.matcher?.test('reads a nested value result'),
			).toBe(true)
			expect(titles.some(({ matcher }) => matcher?.test('walks the moon on a Tuesday'))).toBe(false)
			expect(todo).toMatchObject([
				{ title: 'pending title', file: 'tests/pending.ts', line: 1, modifiers: ['only', 'todo'] },
			])
		} finally {
			scratch.destroy()
		}
	})
	it('returns no titles for an empty test tree and reports missing roots', () => {
		const scratch = createWorkspaceScratch()
		try {
			scratch.ensure('tests')
			expect(readCaseTitles(scratch.path)).toEqual({ titles: [], excluded: [], todo: [] })
			expect(() => readCaseTitles(resolve(scratch.path, 'missing'))).toThrow('ENOENT')
		} finally {
			scratch.destroy()
		}
	})
	it('collects each matrix row whose proof names no case that runs', () => {
		const scratch = createWorkspaceScratch()
		try {
			scratch.write(
				'tests/berths.test.ts',
				"it('opens a berth', () => {})\nit.skip('closes a berth', () => {})",
			)
			const matrix = parseMatrix(
				'berth',
				[
					'# Berth',
					'',
					'What a berth does.',
					'',
					'## Reading',
					'',
					'- Each row is one rule.',
					'',
					'## Axes',
					'',
					'| column | part | from |',
					'| --- | --- | --- |',
					'| act | condition | the act |',
					'| proof | outcome | the title of the case |',
					'',
					'## Acts',
					'',
					'| id | act | proof | why | state | today |',
					'| --- | --- | --- | --- | --- | --- |',
					'| berth-1 | open | opens a berth | It is free. | holds | |',
					'| berth-2 | close | closes a berth | It is full. | holds | |',
					'| berth-3 | move | moves a berth | It is small. | holds | |',
					'| berth-4 | sell | | It is old. | holds | |',
				].join('\n'),
			)
			expect(collectUnprovenRows(matrix, scratch.path)).toEqual(['berth-2', 'berth-3', 'berth-4'])
		} finally {
			scratch.destroy()
		}
	})
	it('collects each matrix row that no case reads by its section, as a whole matrix, by its ID, or through its table of proving tests', () => {
		const scratch = createWorkspaceScratch()
		try {
			const [berth, crane, tide] = ['berth', 'crane', 'tide'].map((scope) =>
				parseMatrix(
					scope,
					[
						`# ${scope}`,
						'',
						'What the port does.',
						'',
						'## Reading',
						'',
						'- Each row is one rule.',
						'',
						'## Axes',
						'',
						'| column | part | from |',
						'| --- | --- | --- |',
						'| act | condition | the act |',
						'| gives | outcome | what the act gives |',
						'| ruling | outcome | refused |',
						'',
						'## Acts',
						'',
						'| id | act | gives | why | state | today |',
						'| --- | --- | --- | --- | --- | --- |',
						`| ${scope}-1 | open | light | It is free. | holds | |`,
						'',
						'## Closes',
						'',
						'| id | act | gives | why | state | today |',
						'| --- | --- | --- | --- | --- | --- |',
						`| ${scope}-2 | close | dark | It is full. | holds | |`,
						`| ${scope}-3 | shut | dark | It is late. | holds | |`,
						`| ${scope}-4 | lock | dark | It is planned. | owed U1 | dark |`,
						'',
						'## Impossible pairs',
						'',
						'| id | act | ruling | why | state | today |',
						'| --- | --- | --- | --- | --- | --- |',
						`| ${scope}-5 | sail | refused | A berth has no sail. | holds | |`,
					].join('\n'),
				),
			)
			const matrices = [requireValue(berth), requireValue(crane), requireValue(tide)]
			scratch.write(
				'tests/src/berth.test.ts',
				[
					"describe('berth', () => {",
					"	it('opens', () => {",
					"		const matrix = filterMatrixRows(parseMatrix('berth', raw), (row) => row.section === 'Acts')",
					'		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])',
					'	})',
					'',
					"	it('closes', () => {",
					"		expect(close('berth-2')).toBe('dark')",
					'	})',
					'',
					"	it.skip('shuts', () => {",
					"		expect(shut('berth-3')).toBe('dark')",
					'	})',
					'})',
				].join('\n'),
			)
			scratch.write(
				'tests/src/crane.test.ts',
				[
					"it('lifts', () => {",
					"	const matrix = parseMatrix('crane', raw)",
					'	expect(scanMatrixCases(matrix, cases)).toStrictEqual([])',
					'})',
				].join('\n'),
			)
			scratch.write('tests/app/tide.test.ts', "it('turns', () => {})")
			expect(collectUndrivenRows(matrices, scratch.path)).toEqual([
				'berth-3',
				'tide-1',
				'tide-2',
				'tide-3',
			])
			scratch.write(
				'tests/fixtures/matrices/tide.md',
				[
					'| row | test |',
					'| --- | --- |',
					'| tide-1 | turns |',
					'| tide-2 | rises where no test rises |',
				].join('\n'),
			)
			expect(readMatrixProofs('tide', scratch.path)).toEqual([
				{ row: 'tide-1', test: 'turns' },
				{ row: 'tide-2', test: 'rises where no test rises' },
			])
			expect(readMatrixProofs('crane', scratch.path)).toEqual([])
			expect(collectUndrivenRows(matrices, scratch.path)).toEqual(['berth-3', 'tide-2', 'tide-3'])
		} finally {
			scratch.destroy()
		}
	})
	it('reports matrix rows cited only in comments or inside describe.skip suites as undriven', () => {
		const scratch = createWorkspaceScratch()
		try {
			const [berth, crane] = ['berth', 'crane'].map((scope) =>
				parseMatrix(
					scope,
					[
						`# ${scope}`,
						'',
						'What the port does.',
						'',
						'## Reading',
						'',
						'- Each row is one rule.',
						'',
						'## Axes',
						'',
						'| column | part | from |',
						'| --- | --- | --- |',
						'| act | condition | the act |',
						'| gives | outcome | what the act gives |',
						'',
						'## Acts',
						'',
						'| id | act | gives | why | state | today |',
						'| --- | --- | --- | --- | --- | --- |',
						`| ${scope}-1 | open | light | It is free. | holds | |`,
						`| ${scope}-2 | close | dark | It is full. | holds | |`,
						`| ${scope}-3 | shut | dark | It is late. | holds | |`,
					].join('\n'),
				),
			)
			scratch.write(
				'tests/src/berth.test.ts',
				[
					"describe('berth', () => {",
					"	it('cites rows in comments alone', () => {",
					'		// berth-1',
					'		/* berth-2 */',
					"		expect(close('berth-3')).toBe('dark')",
					'	})',
					'})',
				].join('\n'),
			)
			scratch.write(
				'tests/src/crane.test.ts',
				[
					"describe.skip('crane', () => {",
					"	it('drives crane while skipped', () => {",
					"		const matrix = parseMatrix('crane', raw)",
					'		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])',
					"		expect(lift('crane-1')).toBe('light')",
					'	})',
					'})',
				].join('\n'),
			)
			scratch.write('tests/app/empty.test.ts', '')
			expect(collectUndrivenRows([requireValue(berth), requireValue(crane)], scratch.path)).toEqual(
				['berth-1', 'berth-2', 'crane-1', 'crane-2', 'crane-3'],
			)
		} finally {
			scratch.destroy()
		}
	})
	it('reports a lexed failure for a registration file without titles', () => {
		const scratch = createWorkspaceScratch()
		try {
			scratch.write('tests/literals.ts', '// it(\nconst source = "test.todo(ghost)"')
			expect(readCaseTitles(scratch.path)).toEqual({ titles: [], excluded: [], todo: [] })
			scratch.write('tests/broken.ts', "it('unterminated\n")
			expect(() => readCaseTitles(scratch.path)).toThrow(
				'lexed: tests/broken.ts: registration heads yielded no titles',
			)
			scratch.write('tests/broken.ts', 'test.skipIf(true)(dynamic)')
			expect(() => readCaseTitles(scratch.path)).toThrow('lexed: tests/broken.ts')
		} finally {
			scratch.destroy()
		}
	})
})

describe('styles face disk inventory', () => {
	it('reads every Sass and TypeScript file in the styles faces and nothing else', () => {
		const files = readStyleSources()
		const expected = globSync('src/{bootstrap,styles,onehalf,highcontrast}/**/*.{scss,ts}', {
			cwd: WORKSPACE_ROOT,
		})
			.map((file) => file.replaceAll('\\', '/'))
			.sort()
		expect([...files.keys()].sort()).toEqual(expected)
		for (const face of ['bootstrap', 'styles', 'onehalf', 'highcontrast']) {
			expect(files.has(`src/${face}/index.scss`)).toBe(true)
			expect(files.has(`src/${face}/index.ts`)).toBe(true)
		}
		expect(files.has('src/styles/themes/sheet.ts')).toBe(true)
		expect(files.has('src/bootstrap/components/_accordion.scss')).toBe(true)
		for (const [file, text] of files)
			expect(text).toBe(readFileSync(resolve(WORKSPACE_ROOT, file), 'utf8'))
		console.info(JSON.stringify({ files: files.size }))
	})

	it('excludes other extensions and faces from a supplied root', () => {
		const scratch = createWorkspaceScratch()
		try {
			scratch.write('src/bootstrap/index.scss', "@use 'tokens';\n")
			scratch.write('src/bootstrap/sheet.ts', "import './index.scss'\n")
			scratch.write('src/styles/themes/_tokens.scss', '$accent: blue;\n')
			scratch.write('src/onehalf/_tokens.scss', '$accent: teal;\n')
			scratch.write('src/highcontrast/_tokens.scss', '$accent: navy;\n')
			scratch.write('src/styles/index.css', '.surface { color: blue; }\n')
			scratch.write('src/styles/README.md', '# Styles\n')
			scratch.write('src/browser/index.ts', 'export {}\n')
			expect([...readStyleSources(scratch.path)].sort()).toEqual([
				['src/bootstrap/index.scss', "@use 'tokens';\n"],
				['src/bootstrap/sheet.ts', "import './index.scss'\n"],
				['src/highcontrast/_tokens.scss', '$accent: navy;\n'],
				['src/onehalf/_tokens.scss', '$accent: teal;\n'],
				['src/styles/themes/_tokens.scss', '$accent: blue;\n'],
			])
		} finally {
			scratch.destroy()
		}
	})
})

describe('package import census', () => {
	it('reads value, type, re-exported, and destructured names under the package and its subpaths only', () => {
		const scratch = createWorkspaceScratch()
		try {
			scratch.write(
				'tests/a.test.ts',
				[
					"import type { Shape } from 'kit'",
					"import { alpha, type Beta, gamma as local } from 'kit'",
					"import kitDefault from 'kit/server'",
					"import * as everything from 'kit/server'",
					"import 'kit/side'",
					"import { kitchenSink } from 'kitchen'",
					"import { extra } from 'kit-extra/server'",
				].join('\n'),
			)
			scratch.write(
				'tests/b.ts',
				[
					"export { delta, type Epsilon } from 'kit'",
					"export { 'a-b' as c, d as e } from 'kit'",
					"export type { Zeta } from 'kit/server'",
					"export * from 'kit/all'",
					"export {} from 'kit/empty'",
					'const kept = 1',
					'export { kept }',
					"export const loaded = await import('kit/lazy')",
					"const { eta, theta: renamed, ...others } = await import('kit')",
					"const { ['iota']: computed } = await import('kit/server')",
					"const secret = 'omega'",
					"const { [secret]: hiddenValue } = await import('kit')",
					"const hidden = 'kit/hidden'",
					'const { kappa } = await import(hidden)',
				].join('\n'),
			)
			scratch.write(
				'tests/d.tsx',
				"import { mu, 'string-name' as named } from 'kit'\nexport const view = <div />\n",
			)
			scratch.write(
				'configs/c.ts',
				"import type { Shape, Beta } from 'kit'\nimport { type alpha } from 'kit'\nimport type KitType from 'kit/types'\n",
			)
			scratch.write('configs/e.cts', "import type { Nu } from 'kit/types'\n")
			scratch.write('configs/f.mts', "import { xi } from 'kit/types'\n")
			scratch.write('configs/g.ts', "import * as namespace from 'kit/namespace'\n")
			scratch.write('vite.config.ts', "import { lambda } from 'kit/server'\n")
			scratch.write('tests/e.md', "import { markdown } from 'kit'\n")
			scratch.write('tests/g.js', "import { script } from 'kit'\n")
			scratch.write('src/f.ts', "import { outside } from 'kit'\n")
			expect(readPackageImports('kit', scratch.path)).toStrictEqual([
				{
					specifier: 'kit',
					values: ['a-b', 'alpha', 'd', 'delta', 'eta', 'gamma', 'mu', 'string-name', 'theta'],
					types: ['Beta', 'Epsilon', 'Shape'],
					files: ['configs/c.ts', 'tests/a.test.ts', 'tests/b.ts', 'tests/d.tsx'],
				},
				{ specifier: 'kit/all', values: [], types: [], files: ['tests/b.ts'] },
				{ specifier: 'kit/empty', values: [], types: [], files: ['tests/b.ts'] },
				{ specifier: 'kit/lazy', values: [], types: [], files: ['tests/b.ts'] },
				{ specifier: 'kit/namespace', values: [], types: [], files: ['configs/g.ts'] },
				{
					specifier: 'kit/server',
					values: ['default', 'lambda'],
					types: ['Zeta'],
					files: ['tests/a.test.ts', 'tests/b.ts', 'vite.config.ts'],
				},
				{ specifier: 'kit/side', values: [], types: [], files: ['tests/a.test.ts'] },
				{
					specifier: 'kit/types',
					values: ['xi'],
					types: ['Nu', 'default'],
					files: ['configs/c.ts', 'configs/e.cts', 'configs/f.mts'],
				},
			])
			expect(readPackageImports('kitchen', scratch.path)).toStrictEqual([
				{ specifier: 'kitchen', values: ['kitchenSink'], types: [], files: ['tests/a.test.ts'] },
			])
			expect(readPackageImports('absent', scratch.path)).toStrictEqual([])
		} finally {
			scratch.destroy()
		}
	})

	it('refuses a missing toolchain target and a file that does not parse', () => {
		const scratch = createWorkspaceScratch()
		try {
			scratch.write('tests/a.ts', "import { alpha } from 'kit'\n")
			scratch.write('configs/b.ts', 'export {}\n')
			expect(() => readPackageImports('kit', scratch.path)).toThrow('ENOENT')
			scratch.write('vite.config.ts', 'export {}\n')
			expect(readPackageImports('kit', scratch.path)).toStrictEqual([
				{ specifier: 'kit', values: ['alpha'], types: [], files: ['tests/a.ts'] },
			])
			scratch.write('tests/broken.ts', "import { from 'kit'\n")
			expect(() => readPackageImports('kit', scratch.path)).toThrow(
				'Unreadable imports at tests/broken.ts: ',
			)
		} finally {
			scratch.destroy()
		}
	})

	it('reads the capture package specifiers the workspace toolchain imports', () => {
		const rows = readPackageImports('@orkestrel/capture')
		expect(rows.map(({ specifier }) => specifier)).toStrictEqual([
			'@orkestrel/capture',
			'@orkestrel/capture/server',
		])
		expect(rows[0]?.values).toContain('matchesCaptureSelector')
		expect(rows[0]?.files).toContain('tests/setupBrowser.ts')
		expect(rows[1]?.types).toContain('CaptureCheckFrame')
	})
})

describe('package command readers', () => {
	it('reads a string, record, and absent bin and refuses every other shape', () => {
		const scratch = createWorkspaceScratch()
		try {
			scratch.write('named/package.json', '{ "name": "@scope/tool", "bin": "dist/main.js" }')
			scratch.write(
				'record/package.json',
				'{ "name": "multi", "bin": { "one": "a.js", "two": "./b/c.js" } }',
			)
			scratch.write('bare/package.json', '{ "name": "bare" }')
			scratch.write('nameless/package.json', '{ "bin": "a.js" }')
			scratch.write('listed/package.json', '{ "name": "listed", "bin": ["a.js"] }')
			scratch.write('numeric/package.json', '{ "name": "numeric", "bin": { "one": 1 } }')
			expect(readPackageBins(resolve(scratch.path, 'named'))).toStrictEqual({
				tool: resolve(scratch.path, 'named/dist/main.js'),
			})
			expect(readPackageBins(resolve(scratch.path, 'record'))).toStrictEqual({
				one: resolve(scratch.path, 'record/a.js'),
				two: resolve(scratch.path, 'record/b/c.js'),
			})
			expect(readPackageBins(resolve(scratch.path, 'bare'))).toStrictEqual({})
			expect(() => readPackageBins(resolve(scratch.path, 'nameless'))).toThrow('names no package')
			expect(() => readPackageBins(resolve(scratch.path, 'listed'))).toThrow(
				'declares a bin that is not a path or a record',
			)
			expect(() => readPackageBins(resolve(scratch.path, 'numeric'))).toThrow(
				'declares no path for the one command',
			)
			expect(() => readPackageBins(resolve(scratch.path, 'missing'))).toThrow('ENOENT')
			expect(
				readPackageBins(resolve(WORKSPACE_ROOT, 'node_modules/@orkestrel/capture')),
			).toStrictEqual({
				capture: resolve(WORKSPACE_ROOT, 'node_modules/@orkestrel/capture/dist/bin/main.js'),
			})
		} finally {
			scratch.destroy()
		}
	})

	it('reads the scripts a named command opens and refuses a manifest without string scripts', () => {
		const scratch = createWorkspaceScratch()
		try {
			scratch.write(
				'package.json',
				JSON.stringify({
					scripts: {
						journey: 'capture journey --flag',
						bare: 'capture',
						chained: 'npm run build && capture frames',
						other: 'vitest run',
						spaced: '  capture   stale  ',
						prefixed: 'captures frames',
					},
				}),
			)
			expect(readScriptCommands(['capture'], scratch.path)).toStrictEqual([
				{ script: 'journey', bin: 'capture', subcommand: 'journey' },
				{ script: 'bare', bin: 'capture', subcommand: undefined },
				{ script: 'spaced', bin: 'capture', subcommand: 'stale' },
			])
			expect(readScriptCommands([], scratch.path)).toStrictEqual([])
			scratch.write('package.json', '{ "name": "unscripted" }')
			expect(() => readScriptCommands(['capture'], scratch.path)).toThrow('declares no scripts')
			scratch.write('package.json', '{ "scripts": { "numeric": 1 } }')
			expect(() => readScriptCommands(['capture'], scratch.path)).toThrow(
				'declares no text for numeric',
			)
		} finally {
			scratch.destroy()
		}
		expect(readScriptCommands(['capture'])).toContainEqual({
			script: 'journey',
			bin: 'capture',
			subcommand: 'journey',
		})
	})
})

describe('statement projections', () => {
	it('drops comments, keeps duplicate statements, and splits nested blocks', () => {
		expect(
			collectStatements(
				'/* omitted; { } */ @media print {\n .sample { color: red; color: red; } }',
			),
		).toEqual(['@media print {', '.sample {', 'color: red;', 'color: red;'])
		expect(collectStatements(' \n /* empty */ } ')).toEqual([])
	})

	it('reads index-aligned changes, swaps, and both length directions', () => {
		expect(diffStatements('.sample { color: red; }', '.sample { color: blue; }')).toEqual([
			{ index: 1, before: 'color: red;', after: 'color: blue;' },
		])
		expect(diffStatements('color: red; width: 1px;', 'width: 1px; color: red;')).toEqual([
			{ index: 0, before: 'color: red;', after: 'width: 1px;' },
			{ index: 1, before: 'width: 1px;', after: 'color: red;' },
		])
		expect(diffStatements('color: red;', '')).toEqual([
			{ index: 0, before: 'color: red;', after: '' },
		])
		expect(diffStatements('', 'color: red;')).toEqual([
			{ index: 0, before: '', after: 'color: red;' },
		])
		expect(diffStatements('color: red; color: red;', 'color: red; color: red;')).toEqual([])
		expect(diffStatements('', '')).toEqual([])
	})
})

describe('inventory oracle', () => {
	it('projects literal regions by authored module and excludes the utilities API', () => {
		const synthetic = collectBootstrapPartials({
			...INVENTORY_SAMPLE,
			regions: [
				{ partial: 'scss/mixins/_banner.scss', firstLine: 1, lastLine: 2, important: 0 },
				{ partial: 'scss/_root.scss', firstLine: 3, lastLine: 4, important: 0 },
				{ partial: 'scss/_reboot.scss', firstLine: 5, lastLine: 6, important: 0 },
				{ partial: 'scss/_type.scss', firstLine: 7, lastLine: 8, important: 0 },
				{ partial: 'scss/forms/_labels.scss', firstLine: 9, lastLine: 10, important: 0 },
				{ partial: 'scss/utilities/_api.scss', firstLine: 11, lastLine: 12, important: 1 },
			],
		})
		expect(synthetic).toEqual([
			{
				module: 'src/bootstrap/_tokens.scss',
				partials: ['scss/mixins/_banner.scss', 'scss/_root.scss'],
			},
			{ module: 'src/bootstrap/_reset.scss', partials: ['scss/_reboot.scss'] },
			{ module: 'src/bootstrap/components/_type.scss', partials: ['scss/_type.scss'] },
			{ module: 'src/bootstrap/components/_labels.scss', partials: ['scss/forms/_labels.scss'] },
		])
		expect(synthetic.flatMap(({ partials }) => partials)).not.toContain('scss/utilities/_api.scss')
		expect(collectBootstrapPartials({ ...INVENTORY_SAMPLE, regions: [] })).toEqual([])
		const record = readBootstrapInventory()
		const modules = collectBootstrapPartials(record)
		expect(modules).toHaveLength(51)
		expect(modules.flatMap(({ partials }) => partials)).toEqual(
			record.regions
				.filter(({ partial }) => partial !== 'scss/utilities/_api.scss')
				.map(({ partial }) => partial),
		)
		for (const entry of modules) {
			expect(existsSync(resolve(WORKSPACE_ROOT, entry.module))).toBe(true)
			expect(Object.isFrozen(entry)).toBe(true)
			expect(Object.isFrozen(entry.partials)).toBe(true)
		}
		expect(Object.isFrozen(modules)).toBe(true)
	})

	it('binds every node line and every comment record to bundled text without a parser', () => {
		const record = readBootstrapInventory()
		const lines = readSheet(
			createRequire(import.meta.url).resolve('bootstrap/dist/css/bootstrap.css'),
			'npm ci',
		).split(/\r\n|\n/u)
		const comment = requireValue(
			record.nodes.find((node) => node.kind === 'comment' && node.text.startsWith('/* rtl:')),
		)
		const shifted = requireValue(record.nodes.find((node) => node.kind === 'rule'))
		const print = requireValue(
			record.nodes.find((node) => node.kind === 'group' && node.params === 'print'),
		)
		if (print.kind !== 'group') throw new Error('Expected the print group')
		const inline = requireValue(
			print.nodes.find((node) => node.kind === 'rule' && node.selector === '.d-print-inline'),
		)
		const block = requireValue(
			print.nodes.find((node) => node.kind === 'rule' && node.selector === '.d-print-inline-block'),
		)
		const multiline = requireValue(
			record.nodes.find((node) => node.kind === 'comment' && /\r\n|\n/u.test(node.text)),
		)
		if (multiline.kind !== 'comment') throw new Error('Expected a multiline comment')
		const scratch = createWorkspaceScratch()
		try {
			const readings = [
				record,
				{
					...record,
					nodes: record.nodes.map((node) =>
						node === shifted ? { ...node, line: node.line + 1 } : node,
					),
				},
				{ ...record, nodes: record.nodes.filter((node) => node !== comment) },
				{
					...record,
					nodes: record.nodes.map((node) =>
						node === print
							? {
									...print,
									nodes: print.nodes.map((child) =>
										child === inline ? { ...child, line: block.line } : child,
									),
								}
							: node,
					),
				},
				{
					...record,
					nodes: record.nodes.map((node) =>
						node === multiline
							? { ...multiline, text: requireValue(multiline.text.split(/\r\n|\n/u)[0]) }
							: node,
					),
				},
			].map((copy, index) => {
				const path = scratch.write(`record-${index}.json`, JSON.stringify(copy))
				return checkInventoryBindings(lines, readBootstrapInventory(path).nodes)
			})
			expect(readings.map(({ mismatches }) => mismatches)).toEqual([
				[],
				[shifted.line + 1],
				[],
				[],
				[],
			])
			const count = lines.filter((line) => line.trim().startsWith('/*')).length
			expect(readings.map(({ comments }) => comments)).toEqual([
				count,
				count,
				count - 1,
				count,
				count,
			])
			expect(readings.map(({ order }) => order)).toEqual([[], [], [], [block.line], []])
			expect(readings.map(({ text }) => text)).toEqual([[], [], [], [], [multiline.line]])
		} finally {
			scratch.destroy()
		}
	})
	it('projects utilities passes from inventory groups and keeps repeated media headers distinct', () => {
		const record = readBootstrapInventory()
		const passes = collectUtilityPasses(record)
		expect(passes.map(({ name, first, last }) => [name, first, last])).toEqual([
			['base', 7194, 9192],
			['@media (min-width: 576px)', 9193, 9753],
			['@media (min-width: 768px)', 9754, 10314],
			['@media (min-width: 992px)', 10315, 10875],
			['@media (min-width: 1200px)', 10876, 11436],
			['@media (min-width: 1400px)', 11437, 11997],
			['@media (min-width: 1200px) #2', 11998, 12011],
			['@media print', 12012, 12047],
		])
		expect(roundTrip(passes.map((pass) => renderNodes(pass.nodes)).join('\n'))).toBe(
			roundTrip(readInventoryRegion(record, 'scss/utilities/_api.scss')),
		)
		expect(() => collectUtilityPasses({ ...record, regions: [] })).toThrow('missing')
		expect(() => collectUtilityPasses({ ...record, nodes: [] })).toThrow('missing')
		const group = requireValue(record.nodes.find((node) => node.line === 9193))
		const changed = collectUtilityPasses({
			...record,
			nodes: record.nodes.map((node) => (node === group ? { ...node, line: node.line + 1 } : node)),
		})
		expect(changed[0]?.last).toBe(9193)
		expect(changed[1]?.first).toBe(9194)
		expect(changed).not.toEqual(passes)
	})

	it('loads the committed pin once and refuses malformed or mismatched scratch inventories', () => {
		const record = readBootstrapInventory()
		expect(record).toBe(readBootstrapInventory())
		expect(record.digest).toBe(BOOTSTRAP_DIGEST)
		expect(Object.isFrozen(record.nodes)).toBe(true)
		const scratch = createWorkspaceScratch()
		try {
			const wrong = scratch.write(
				'wrong.json',
				JSON.stringify({ ...record, digest: '0'.repeat(64) }),
			)
			const malformed = scratch.write(
				'malformed.json',
				JSON.stringify({
					...record,
					nodes: [{ kind: 'rule', line: 1, selector: '.bad', declarations: [{}] }],
				}),
			)
			expect(() => readBootstrapInventory(wrong)).toThrow('bundled source pin')
			expect(() => readBootstrapInventory(malformed)).toThrow('malformed')
			scratch.write('malformed.json', JSON.stringify(record))
			const loaded = readBootstrapInventory(malformed)
			expect(loaded).toEqual(record)
			scratch.write('malformed.json', '{}')
			expect(readBootstrapInventory(malformed)).toBe(loaded)
		} finally {
			scratch.destroy()
		}
	})

	it('serializes all node kinds, duplicate declarations, empty values, and nesting without parsing', () => {
		expect(renderNodes(INVENTORY_SAMPLE.nodes)).toBe(
			[
				'@charset "UTF-8";',
				'/*! sample */',
				':root, [data-bs-theme="light"] {',
				'  --bs-zeta: ;',
				'  --bs-alpha: red !important;',
				'  --bs-alpha: blue !important;',
				'  --other: 1;',
				'}',
				'',
				"[data-bs-theme='dark'] {",
				'  --bs-dark: 1;',
				'}',
				'',
				'[data-bs-theme=dark] .child {',
				'  --bs-child: 1;',
				'}',
				'',
				'@media (min-width: 10px) {',
				'  :root {',
				'    --bs-conditional: 1;',
				'  }',
				'  @keyframes pulse {',
				'    from {',
				'      opacity: 0 !important;',
				'    }',
				'  }',
				'}',
			].join('\n'),
		)
		expect(renderNodes([])).toBe('')
		expect(renderNodes([{ kind: 'group', line: 1, name: 'layer', params: '', nodes: [] }])).toBe(
			'@layer {\n}',
		)
	})

	it.each(readBootstrapInventory().regions)(
		'renders $partial equal after one round trip per side',
		(region) => {
			const record = readBootstrapInventory()
			const nodes = record.nodes.filter(
				(node) => node.line >= region.firstLine && node.line <= region.lastLine,
			)
			const rendered = renderNodes(nodes)
			const raw = readInventoryRegion(record, region.partial)
			expect(roundTrip(rendered)).toBe(roundTrip(raw))
			expect(collectInventoryImportant({ ...record, nodes })).toHaveLength(region.important)
		},
	)

	it('covers contiguous spans, region census, exact renderings, and whole-sheet equality', () => {
		const record = readBootstrapInventory()
		const original = readSheet(
			createRequire(import.meta.url).resolve('bootstrap/dist/css/bootstrap.css'),
			'npm ci',
		)
		for (const [index, region] of record.regions.entries())
			expect(region.firstLine).toBe(
				index === 0 ? 1 : requireValue(record.regions[index - 1]).lastLine + 1,
			)
		const exact = record.regions
			.filter(
				(region) =>
					renderNodes(
						record.nodes.filter(
							(node) => node.line >= region.firstLine && node.line <= region.lastLine,
						),
					) === readInventoryRegion(record, region.partial),
			)
			.map((region) => region.partial)
		expect(requireValue(record.regions.at(-1)).lastLine + 1).toBe(12049)
		expect(record.regions).toHaveLength(53)
		expect(record.regions.reduce((sum, region) => sum + region.important, 0)).toBe(
			record.census.important,
		)
		// The fixture collapses selector whitespace and omits inter-region blank lines from its nodes.
		expect(exact).toEqual([
			'scss/mixins/_banner.scss',
			'scss/forms/_labels.scss',
			'scss/helpers/_clearfix.scss',
			'scss/helpers/_stacks.scss',
		])
		expect(roundTrip(renderNodes(record.nodes))).toBe(roundTrip(original))
	})

	it('refuses a missing region, invalid span, and changed bundled digest', () => {
		const record = readBootstrapInventory()
		expect(() => readInventoryRegion(record, 'absent')).toThrow('missing')
		expect(() =>
			readInventoryRegion({ ...record, digest: '0'.repeat(64) }, 'scss/_root.scss'),
		).toThrow('bundled digest')
		expect(() =>
			readInventoryRegion(
				{ ...record, regions: [{ partial: 'bad', firstLine: 0, lastLine: 1, important: 0 }] },
				'bad',
			),
		).toThrow('bounds')
	})

	it('detects a changed value, removed importance, moved rule, and changed media parameter in inventory copies', () => {
		const record = readBootstrapInventory()
		const original = roundTrip(renderNodes(record.nodes))
		const rule = requireValue(
			record.nodes.find(
				(node) =>
					node.kind === 'rule' && node.declarations.some((declaration) => declaration.important),
			),
		)
		if (rule.kind !== 'rule') throw new Error('Expected an important style rule')
		const group = requireValue(record.nodes.find((node) => node.kind === 'group'))
		if (group.kind !== 'group') throw new Error('Expected a media group')
		const first = requireValue(record.nodes.find((node) => node.kind === 'rule'))
		for (const nodes of [
			record.nodes.map((node) =>
				node === rule
					? {
							...rule,
							declarations: rule.declarations.map((declaration, index) =>
								index === 0 ? { ...declaration, value: 'initial' } : declaration,
							),
						}
					: node,
			),
			record.nodes.map((node) =>
				node === rule
					? {
							...rule,
							declarations: rule.declarations.map((declaration) => ({
								...declaration,
								important: false,
							})),
						}
					: node,
			),
			[...record.nodes.filter((node) => node !== first), first],
			record.nodes.map((node) =>
				node === group ? { ...group, params: '(min-width: 123px)' } : node,
			),
		])
			expect(roundTrip(renderNodes(nodes))).not.toBe(original)
	})

	it('compiles a two-line scratch entry with workspace load paths and refuses a missing module', () => {
		expect(
			roundTrip(compileEntry('@use "tests/fixtures/styles/compiled";\n.sample { opacity: 0.5; }')),
		).toBe('@layer fixture{.sample{color:red}}.sample{opacity:.5}')
		expect(() => compileEntry('@use "tests/fixtures/missing";')).toThrow("Can't find stylesheet")
	})
})

describe('server loaders', () => {
	it('loads the committed engine record and refuses malformed records and changed digests', () => {
		const record = readBootstrapEngine()
		expect(record.version).toBe('5.3.8')
		expect(record.writes.map(({ name }) => name)).toContain('bs-popover-auto')
		const scratch = createWorkspaceScratch()
		try {
			expect(() => readBootstrapEngine(scratch.write('malformed.json', '{}'))).toThrow('malformed')
			const file = requireValue(Object.keys(record.files)[0])
			expect(() =>
				readBootstrapEngine(
					scratch.write(
						'digest.json',
						JSON.stringify({ ...record, files: { ...record.files, [file]: '0'.repeat(64) } }),
					),
				),
			).toThrow('digest does not match')
			expect(() =>
				readBootstrapEngine(
					scratch.write('version.json', JSON.stringify({ ...record, version: '0.0.0' })),
				),
			).toThrow('version does not match')
			expect(readBootstrapEngine(scratch.write('valid.json', JSON.stringify(record)))).toEqual(
				record,
			)
		} finally {
			scratch.destroy()
		}
	})
	it('certifies the Sass round trip on comments, an empty property, and duplicate declarations', () => {
		const fixture = '\uFEFF' + readSheet('tests/fixtures/styles/instrument.css', 'fixture')
		const normalized = roundTrip(fixture)
		expect(normalized).toBe(
			'/*! retained banner */.sample{--empty: ;color:red;color:blue;-unsupported-probe:1;margin-top:1px !important}@media(min-width: 10px){.inside{display:grid}}.last{opacity:.5}',
		)
		expect(normalized).toContain('/*! retained banner */')
		expect(normalized).not.toContain('ordinary comment')
		expect(normalized).not.toContain('sourceMappingURL')
		expect(normalized).toContain('--empty: ')
		expect(normalized).toContain('color:red;color:blue')
		expect(normalized).toContain('-unsupported-probe:1')
	})

	it('distinguishes changed values, importance, rule order, and media conditions in CSS text', () => {
		const fixture = readSheet('tests/fixtures/styles/instrument.css', 'fixture')
		const last = requireValue(/\.last\s*\{[^}]*\}/u.exec(fixture)?.[0])
		const moved = last + fixture.replace(last, '')
		expect(moved).not.toBe(fixture)
		expect(moved).toHaveLength(fixture.length)
		for (const control of [
			fixture.replace('color: red', 'color: green'),
			fixture.replace('!important', ''),
			moved,
			fixture.replace('min-width: 10px', 'min-width: 11px'),
		])
			expect(roundTrip(control)).not.toBe(roundTrip(fixture))
		expect(roundTrip('.sample { color: red; color: blue; -unsupported-probe: 1 }')).not.toBe(
			roundTrip('.sample { color: blue }'),
		)
	})

	it('reads the sample outputs from their JSON fixture and refuses a malformed one', () => {
		const samples = readBootstrapSamples()
		expect(samples.dropin).toContain('.hazards {')
		expect(samples.dropin).not.toContain('@layer')
		expect(samples.layered).toContain('@layer bootstrap {')
		expect(samples.layered).toContain('content: "" !important;')
		const scratch = createWorkspaceScratch()
		try {
			expect(() => readBootstrapSamples(scratch.write('samples.json', '{"dropin":"a"}'))).toThrow(
				'malformed',
			)
		} finally {
			scratch.destroy()
		}
	})

	it('compares Bootstrap with one pass per side and records the second-pass banner difference as a limit', () => {
		const path = createRequire(import.meta.url).resolve('bootstrap/dist/css/bootstrap.css')
		const original = readSheet(path, 'npm ci')
		const first = roundTrip(original)
		const second = roundTrip(first)
		expect(second).not.toBe(first)
		// Compressed output opens with a byte-order mark in place of `@charset`, ahead of the banner.
		const banner = requireValue(/^\uFEFF?\/\*![\s\S]*?\*\//u.exec(first)?.[0])
		expect(banner).toBe(
			'\uFEFF/*!\n * Bootstrap  v5.3.8 (https://getbootstrap.com/)\n * Copyright 2011-2025 The Bootstrap Authors\n * Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)\n */',
		)
		const changed = requireValue(/^\uFEFF?\/\*![\s\S]*?\*\//u.exec(second)?.[0])
		expect(banner.startsWith('\uFEFF/*!')).toBe(true)
		expect(changed).toBe(banner.replace(/^ (\*)/gmu, '$1'))
		expect(second.slice(changed.length)).toBe(first.slice(banner.length))
	})

	it('refuses an unused foreign-layer mixin in a scratch tokens copy whose compile is unchanged', () => {
		const original = readSheet('src/bootstrap/_tokens.scss', 'source')
		const scratch = createWorkspaceScratch()
		try {
			scratch.write('_mixins.scss', readSheet('src/bootstrap/_mixins.scss', 'source'))
			const path = scratch.write('_tokens.scss', original + BOOTSTRAP_LAYER_CONTROL)
			expect(compileSass(path)).toBe(compileSass('src/bootstrap/_tokens.scss'))
			expect(scanBootstrapSources({ '_tokens.scss': original })).toEqual([])
			expect(scanBootstrapSources({ '_tokens.scss': readSheet(path, 'fixture') })).toEqual([
				'_tokens.scss',
			])
		} finally {
			scratch.destroy()
		}
	})

	it('compiles a Sass fixture with its layer and reports an absent entry', () => {
		expect(roundTrip(compileSass('tests/fixtures/styles/compiled.scss'))).toBe(
			'@layer fixture{.sample{color:red}}',
		)
		expect(() => compileSass('tests/fixtures/styles/missing.scss')).toThrow(/missing\.scss/u)
	})
	it('reads fresh text and caches each sheet independently', () => {
		const scratch = createWorkspaceScratch()
		try {
			const path = scratch.write('sheet.css', ':root { --control: before; }')
			const other = scratch.write('other.css', ':root { --control: other; }')
			expect(readSheet(path, 'build:fixture')).toBe(':root { --control: before; }')
			expect(loadSheet(path, 'build:fixture')).toBe(':root { --control: before; }')
			scratch.write('sheet.css', ':root { --control: after; }')
			expect(loadSheet(path, 'build:fixture')).toBe(':root { --control: before; }')
			expect(readSheet(path, 'build:fixture')).toBe(':root { --control: after; }')
			expect(loadSheet(other, 'build:fixture')).toBe(':root { --control: other; }')
		} finally {
			scratch.destroy()
		}
	})

	it('names the missing sheet build command and permits a later successful load', () => {
		const scratch = createWorkspaceScratch()
		try {
			const path = resolve(scratch.path, 'missing.css')
			expect(() => readSheet(path, 'npm run build:fixture')).toThrow('npm run build:fixture')
			expect(() => loadSheet(path, 'npm run build:fixture')).toThrow('npm run build:fixture')
			scratch.write('missing.css', '@layer fixture;')
			expect(loadSheet(path, 'npm run build:fixture')).toBe('@layer fixture;')
		} finally {
			scratch.destroy()
		}
	})

	it('drives a scratch module in a child Node process and keeps the first export list', () => {
		const scratch = createWorkspaceScratch()
		try {
			const path = scratch.write(
				'module with spaces.mjs',
				'export const value = 17\nexport function run() {}\n',
			)
			const keys = readModuleKeys(path, 'build:fixture')
			expect(keys).toEqual(['run', 'value'])
			scratch.write('module with spaces.mjs', 'export const later = 29\n')
			expect(readModuleKeys(path, 'build:fixture')).toBe(keys)
			const other = scratch.write('other.mjs', 'export const other = 31\n')
			expect(readModuleKeys(other, 'build:fixture')).toEqual(['other'])
		} finally {
			scratch.destroy()
		}
	})

	it('names the missing module build command and reports a module that fails to load', () => {
		const scratch = createWorkspaceScratch()
		try {
			const path = resolve(scratch.path, 'missing.mjs')
			expect(() => readModuleKeys(path, 'npm run build:fixture')).toThrow('npm run build:fixture')
			scratch.write('missing.mjs', 'export const ready = true\n')
			expect(readModuleKeys(path, 'npm run build:fixture')).toEqual(['ready'])
			const broken = scratch.write('broken.mjs', 'export const = \n')
			expect(() => readModuleKeys(broken, 'build:fixture')).toThrow('failed to load in Node')
		} finally {
			scratch.destroy()
		}
	})

	it('reads the Bootstrap 5.3.8 pin', () => {
		expect(readBootstrapVersion()).toBe('5.3.8')
	})
})

describe('Sass probe compilation', () => {
	it('compiles a contrast probe that clears its bar and refuses one under it', () => {
		expect(compileContrastProbe('#0177a9')).toContain('--probe: #0177a9;')
		expect(() => compileContrastProbe('#0184bc')).toThrow(
			'--bs-primary-text-emphasis reads 4:1 on #fafafa, under 4.5:1',
		)
	})

	it('compiles a contrast probe that reads a translucent ink as its composite over the surface', () => {
		expect(compileContrastProbe('#383a42', '#e5e5e5', '1')).toContain('--probe: #383a42;')
		expect(compileContrastProbe('#383a42', '#e5e5e5', '0.75')).toContain('--probe: #383a42;')
		expect(() => compileContrastProbe('#383a42', '#e5e5e5', '0.65')).toThrow(
			'--bs-primary-text-emphasis reads',
		)
	})

	it('compiles a step probe that steps a hue and composites a translucent ink', () => {
		expect(compileStepProbe('--bs-primary', '#0184bc', '((#fff 4.5), (#fafafa 4.5))')).toContain(
			'--probe: #0177a9;',
		)
		expect(compileStepProbe('--bs-emphasis-color', '#383a42', '((#fafafa 4.5),)', '1')).toContain(
			'--probe: #383a42;',
		)
		expect(() => compileStepProbe('--bs-primary', '#0184bc', '((#fff 4.5), (#3a3f4b 3))')).toThrow(
			'--bs-primary: no 5% step of #0184bc toward #000 clears its bars',
		)
	})

	it('compiles Sass text as the file at a path and reports an error the text raises', () => {
		const path = resolve(WORKSPACE_ROOT, 'src/styles/_probe.scss')
		expect(compileSassAs('.a { b: c }', path)).toContain('b: c')
		expect(() => compileSassAs('@error "planted";', path)).toThrow('planted')
	})
})

describe('part catalogs', () => {
	it.for([
		['css.properties.field-sizing', 'textarea { field-sizing: content; }', '', true],
		['css.properties.field-sizing', 'textarea { sizing: content; }', '', false],
		['css.properties.text-wrap.balance', 'h1 { text-wrap: balance; }', '', true],
		['css.properties.text-wrap.balance', 'h1 { text-wrap: pretty; }', '', false],
		['css.properties.break-inside.avoid_page', 'li { break-inside: avoid-page; }', '', true],
		['css.at-rules.starting-style', '@starting-style { .a { opacity: 0; } }', '', true],
		['css.at-rules.scope', '@scoped { }', '', false],
		['css.at-rules.media.prefers-contrast', '@media (prefers-contrast: more) { }', '', true],
		[
			'css.at-rules.media.prefers-contrast',
			'@media (prefers-reduced-motion: reduce) { }',
			'',
			false,
		],
		['css.at-rules.media.prefers-contrast', '@media print { } .prefers-contrast { }', '', false],
		['css.types.pow', '.a { width: math.pow(2, 3); }', '', false],
		['css.types.pow', '.a { width: pow(2, 3); }', '', true],
		['css.properties.background.text', '.a { background: var(--bs-warning-text); }', '', false],
		[
			'css.properties.align-items.stretch',
			'@media (min-width: 576px) { .a { align-items: stretch; } }',
			'',
			true,
		],
		[
			'css.properties.min-width.stretch',
			'@media (min-width: 576px) { .a { align-items: stretch; } }',
			'',
			false,
		],
		[
			'css.types.basic-shape.polygon.round',
			'.a { clip-path: polygon(0 0, 1px 0, 0 1px); }',
			'',
			false,
		],
		['css.selectors.nth-child.of_syntax', '.a:nth-child(2) { }', '', false],
		['css.properties.a+b', '.a { aab: c; }', '', false],
		['css.selectors.has', '.a:has(.b) { }', '', true],
		['css.selectors.has', '.a:has-slotted { }', '', false],
		['css.selectors.details-content', 'details::details-content { }', '', true],
		['css.types.color.light-dark', '.a { color: light-dark(#000, #fff); }', '', true],
		['css.types.color.light-dark', '.a { color: not-light-dark(#000); }', '', false],
		['api.CloseWatcher', '', 'const watcher = new CloseWatcher()', true],
		['api.CloseWatcher', '', 'const watcher = new ResizeObserver(report)', false],
		['api.Element.moveBefore', '', 'host.moveBefore(node, null)', false],
		['html.global_attributes.inert', '', "element.toggleAttribute('inert', true)", true],
		['html.global_attributes.inert', '.a[inert] { }', '', true],
		['html.global_attributes.inert', '', 'const inertia = 1', false],
		['javascript.builtins.Array.at', '.at { }', 'list.at(0)', false],
		['css.types.corner-shape-value.round', '.a { inline-size: round(1ch, 1px); }', '', false],
	] as const)('reads %s in %j and %j as used %j', ([key, sheets, scripts, used]) => {
		expect(readPlatformUse(key, sheets, scripts)).toBe(used)
	})

	it('reads one subject for each catalog part, with the cells its scope rules on', () => {
		const counts = PART_SCOPES.map((scope) => readPartSubjects(scope).length)
		expect(counts.every((count) => count > 0)).toBe(true)
		expect(readPartSubjects('uicookies')).toContainEqual({
			family: 'pagination',
			part: 'classic-numbered-pagination',
		})
		expect(readPartSubjects('applications')).toContainEqual({
			source: 'brokerage',
			kind: 'utility',
			part: 'max-height',
		})
		expect(readPartSubjects('drafts')).toContainEqual({
			source: 'mailbox',
			kind: 'component',
			part: 'btn-reveal',
		})
	})

	it('reads the floor and the use of a platform part from the catalog and the workspace source', () => {
		const scratch = createWorkspaceScratch()
		try {
			scratch.write(
				'parts/chromium.json',
				JSON.stringify({
					floor: 153,
					parts: [
						{
							part: 'used-sheet',
							chrome: 123,
							domain: 'css',
							group: 'css',
							keys: ['css.properties.field-sizing'],
						},
						{ part: 'used-script', chrome: 153, domain: 'api', keys: ['api.CloseWatcher'] },
						{
							part: 'unused',
							chrome: 100,
							domain: 'css',
							group: 'none',
							keys: ['css.at-rules.scope', 'css.at-rules.function', 'api.ResizeObserver'],
						},
						{ part: 'later', chrome: 154, domain: 'html', group: 'forms', keys: [] },
						{ part: 'never', chrome: null, domain: 'api', group: 'sensors', keys: [] },
					],
				}),
			)
			scratch.write(
				'src/styles/index.scss',
				'@function grow() { @return content; } textarea { field-sizing: grow(); }',
			)
			scratch.write('src/styles/_unloaded.scss', '@scope (.a) { .b { color: red; } }')
			scratch.write(
				'src/browser/watch.ts',
				'// A ResizeObserver comment names no use.\nexport const watcher = new CloseWatcher()',
			)
			expect(readPartSubjects('chromium', scratch.path, resolve(scratch.path, 'parts'))).toEqual([
				{ floor: 'at', domain: 'css', group: 'css', used: 'yes', part: 'used-sheet' },
				{ floor: 'at', domain: 'api', group: 'unset', used: 'yes', part: 'used-script' },
				{ floor: 'at', domain: 'css', group: 'unset', used: 'no', part: 'unused' },
				{ floor: 'after', domain: 'html', group: 'forms', used: 'no', part: 'later' },
				{ floor: 'absent', domain: 'api', group: 'sensors', used: 'no', part: 'never' },
			])
		} finally {
			scratch.destroy()
		}
	})

	it.for([
		['[]', 'Expected the planted catalog to hold a parts list'],
		['{"parts":{}}', 'Expected the planted catalog to hold a parts list'],
		['{"parts":[{"part":7}]}', 'Expected every planted part to be a record with a string part'],
		['{"parts":["pagination"]}', 'Expected every planted part to be a record with a string part'],
	] as const)('refuses the catalog %s', ([text, message]) => {
		const scratch = createWorkspaceScratch()
		try {
			scratch.write('parts/planted.json', text)
			expect(() =>
				readPartSubjects('planted', scratch.path, resolve(scratch.path, 'parts')),
			).toThrow(message)
		} finally {
			scratch.destroy()
		}
	})

	it('collects the sections, the page modules, and the engines of a workspace as homes', () => {
		const scratch = createWorkspaceScratch()
		try {
			scratch.write('app/browser/sections/steps-timeline.html', '')
			scratch.write('app/browser/sections/index.ts', '')
			scratch.write('app/browser/Files.ts', '')
			scratch.write('app/browser/helpers.ts', '')
			scratch.write('src/browser/VeneerTable.ts', '')
			scratch.write('src/browser/Veneer.ts', '')
			scratch.write('src/browser/factories.ts', '')
			scratch.write('src/browser/bootstrap/BootstrapModal.ts', '')
			scratch.write('src/browser/bootstrap/index.ts', '')
			expect(collectPartHomes(scratch.path).toSorted()).toEqual([
				'BootstrapModal',
				'Files',
				'VeneerTable',
				'src',
				'steps-timeline',
			])
		} finally {
			scratch.destroy()
		}
		const homes = collectPartHomes()
		expect(homes).toEqual(
			expect.arrayContaining(['src', 'pagination', 'Files', 'VeneerTable', 'BootstrapModal']),
		)
		expect(homes).not.toContain('planted-home')
	})

	it(
		'pins the exact distinct state count of the playground TLA-ts model',
		{ timeout: 60_000 },
		async () => {
			const entry = requireValue(TLA_CASES.find(({ name }) => name === 'playground'))
			const result = await scanTLA(tla, entry, readTLASpec(TLA_DIRECTORY, 'playground'))
			expect(renderTLAFindings(result.findings)).toBe('')
			expect(result.distinct).toBe(entry.states)
		},
	)

	it(
		'verifies the popout TLA-ts model, citations, and planted controls',
		{ timeout: 60_000 },
		async () => {
			const entry = requireValue(TLA_CASES.find(({ name }) => name === 'popout'))
			const source = readTLASpec(TLA_DIRECTORY, 'popout')
			expect(renderTLAFindings(scanTLACitations(WORKSPACE_ROOT, entry, source))).toBe('')
			const result = await scanTLA(tla, entry, source)
			expect(renderTLAFindings(result.findings)).toBe('')
			expect(result.distinct).toBeGreaterThan(0)
		},
	)
})

describe('chained skill matrix helpers', () => {
	const baseFixture = parseMatrix(
		'base',
		[
			'# Base',
			'',
			'Which part?',
			'',
			'## Reading',
			'',
			'- One row is one rule.',
			'',
			'## Axes',
			'',
			'| column | part | from |',
			'| --- | --- | --- |',
			'| kind | condition | input kind |',
			'| part | outcome | chosen part or refused |',
			'',
			'## Rules',
			'',
			'| id | kind | part | why | state | today |',
			'| --- | --- | --- | --- | --- | --- |',
			'| base-1 | alpha | box | Box fits alpha. | holds | |',
			'| base-2 | beta | refused | Beta takes none. | holds | |',
			'| base-3 | delta | crate | Crate fits delta. | holds | |',
		].join('\n'),
	)
	const chainedFixture = parseMatrix(
		'chain',
		[
			'# Chain',
			'',
			'Which task?',
			'',
			'## Reading',
			'',
			'- One row is one rule.',
			'',
			'## Axes',
			'',
			'| column | part | from |',
			'| --- | --- | --- |',
			'| part | condition | base outcome |',
			'| extra | condition | boolean |',
			'| task | outcome | selection task |',
			'',
			'## Rules',
			'',
			'| id | part | extra | task | why | state | today |',
			'| --- | --- | --- | --- | --- | --- | --- |',
			'| chain-1 | box \\| crate | false | `Use a plain box` | Plain box. | holds | |',
			'| chain-2 | box | true | `Use an extra box` | Extra box. | holds | |',
		].join('\n'),
	)

	it('reads scalar defaults from Defaults tables and refuses malformed values', () => {
		expect(
			readMatrixDefaults(
				[
					'# Sample',
					'',
					'## Defaults',
					'',
					'| column | default |',
					'| --- | --- |',
					'| flag | false |',
					'| depth | 0 |',
					'| order | value |',
				].join('\n'),
			),
		).toStrictEqual({ flag: false, depth: 0, order: 'value' })
		expect(readMatrixDefaults('| column | default |\n| --- | --- |\n')).toStrictEqual({})
		expect(() =>
			readMatrixDefaults('| column | default |\n| --- | --- |\n| bad | 1..2 |\n'),
		).toThrow('Invalid matrix default')
		expect(() => readMatrixDefaults('| column | default |\n| --- | --- |\n| bad | |\n')).toThrow(
			'Invalid matrix default',
		)
		expect(() =>
			readMatrixDefaults('| column | default |\n| --- | --- |\n| bad | not x |\n'),
		).toThrow('Invalid matrix default')
	})

	it('reads selection tasks and reports absent or duplicated tasks', () => {
		const selection = readSelectionTasks(
			[
				'# Selection',
				'',
				'| Task | Take |',
				'| --- | --- |',
				'| Use a plain box | `box` |',
				'| Repeated task | `a` |',
				'| Repeated task | `b` |',
			].join('\n'),
		)
		expect(selection).toStrictEqual(['Use a plain box', 'Repeated task', 'Repeated task'])
		expect(scanSelectionTasks(['Use a plain box'], selection)).toStrictEqual([])
		expect(
			scanSelectionTasks(['Use a plain box', 'Absent task', 'Repeated task'], selection),
		).toStrictEqual(['Absent task', 'Repeated task'])
	})

	it('collects non-refused base outcomes and active chained tasks', () => {
		expect(collectBaseOutcomes(baseFixture, chainedFixture)).toStrictEqual([
			{ column: 'part', values: ['box', 'crate'] },
		])
		expect(collectChainedTasks(chainedFixture)).toStrictEqual([
			'Use a plain box',
			'Use an extra box',
		])
	})

	it('joins non-refused base conclusions with defaults and catches dropped rows and conflicts', () => {
		const joined = buildChainedSubjects(baseFixture, 'part', {}, { extra: false }, [
			{ kind: 'alpha' },
			{ kind: 'alpha', extra: true },
			{ kind: 'beta' },
		])
		expect(joined).toStrictEqual([
			{ extra: false, part: 'box', kind: 'alpha' },
			{ extra: true, part: 'box', kind: 'alpha' },
		])
		expect(scanChainedTasks(chainedFixture, joined)).toStrictEqual([])
		expect(scanChainedTasks(dropMatrixRow(chainedFixture, 'chain-1'), joined)).toHaveLength(1)
		expect(
			scanChainedTasks(
				appendMatrixConflict(chainedFixture, 'chain-1', 'task', 'Other task'),
				joined,
			).length,
		).toBeGreaterThan(0)
	})

	it('indexes the facts of the first subject that reaches a chained row by each base outcome, or a refusal', () => {
		expect([
			...indexRowFacts(baseFixture, chainedFixture, 'part', {}, { extra: false }, [
				{ kind: 'alpha' },
				{ kind: 'alpha', extra: false },
				{ kind: 'alpha', extra: true },
				{ kind: 'delta' },
				{ kind: 'beta' },
				{ kind: 'gamma' },
			]),
		]).toStrictEqual([
			['chain-1 box', ['kind=alpha']],
			['chain-2 box', ['kind=alpha', 'extra=true']],
			['chain-1 crate', ['kind=delta']],
			['base-2 refused', ['kind=beta']],
		])
	})

	it('reports a Take cell, a section, and a body that differ from the selection row', () => {
		const rows = '| Class | Draws |\n| --- | --- |\n| `box` | A box |'
		const fence = '```html\n<div class="box"></div>\n```'
		const section = `- Keep it.\n\n${rows}\n| \`lid\` | A lid on a \`box\` |\n\n${fence}\n\n\`\`\`sh\n# lid\n\`\`\``
		const files = {
			'base.md': '# Base\n\n### Crate\n\nOne.\n\n### Barrel\n\nTwo.\n',
			'sample.md': `# Sample\n\n## Open a box\n\n${section}\n\n## Next\n\nText.\n`,
		}
		const route = {
			Take: '`box`',
			Open: 'Base § Crate, § Barrel; `sample.md` § Open a box; Other § Card',
		}
		const head = 'task: Open a box (chain-1)\nassumed: extra=false\ntake: `box`\nopen: Other § Card'
		const barrel = 'recipe: refs/base.md § Barrel\nTwo.'
		const box = 'recipe: refs/sample.md § Open a box'
		const cut = [head, barrel, `${box}\n${rows}\n\n${fence}`].join('\n\n')
		expect(scanRecipeReport(cut, route, files)).toStrictEqual([])
		expect(
			scanRecipeReport([head, barrel, `${box}\n${section}`].join('\n\n'), route, files),
		).toStrictEqual([])
		expect(
			[
				cut.replace('take: `box`', 'take: `lid`'),
				cut.replace('open: Other § Card', 'open: Other § Lid'),
				cut.replace(barrel, `${barrel}\n\nrecipe: refs/base.md § Crate\nOne.`),
				cut.replace(`${barrel}\n\n`, ''),
				cut.replace(rows, `${rows}\n| \`lid\` | A lid on a \`box\` |`),
				cut.replace(`\n\n${fence}`, ''),
				cut.replace('Two.', ''),
			].map((report) => scanRecipeReport(report, route, files)),
		).toStrictEqual([
			['ends in no "take: `box`"'],
			['lacks Other § Card', 'adds Other § Lid'],
			['adds base.md § Barrel'],
			['lacks base.md § Crate or base.md § Barrel'],
			['cuts sample.md § Open a box'],
			['cuts sample.md § Open a box'],
			['cuts base.md § Barrel'],
		])
	})

	it('executes the resolve script on a pair and returns status 0 and status 3', () => {
		expect(existsSync(BOOTSTRAP_RESOLVE_SCRIPT)).toBe(true)
		expect(VENEER_MATRIX_PAIRS.map(({ file }) => file)).toStrictEqual([
			'ways.md',
			'fields.md',
			'surfaces.md',
			'notices.md',
			'records.md',
		])
		const basePath = resolve(BOOTSTRAP_MATRIX_ROOT, 'places.md')
		const chainedPath = resolve(VENEER_MATRIX_ROOT, 'ways.md')
		const ok = executeResolveScript(basePath, chainedPath, [
			'place=view',
			'count=5',
			'address=false',
		])
		expect(ok.status).toBe(0)
		expect(ok.stdout).toContain('task: Fit tabs that have no room (ways-3)')
		const absent = executeResolveScript(basePath, chainedPath, ['place=view', 'count=5'])
		expect(absent.status).toBe(3)
		expect(absent.stdout).toMatch(/^address:/mu)
	})
})

describe('claims file helpers', () => {
	const path = 'references/engines-berths.md'
	const heading = 'VeneerBerth'
	const statement = {
		path,
		heading,
		subject: '`close()` > Effect',
		column: 'Effect',
		text: '`close()` | ends "a" stay',
	}
	const digest = computeClaimDigest(path, heading, statement.subject, statement.text)
	const ruled = parseMatrix(
		'claimsEnginesBerths',
		[
			'# Claims of engines-berths.md',
			'',
			'Which case proves each statement?',
			'',
			'## Reading',
			'',
			'- Each row rules one statement.',
			'',
			'## Axes',
			'',
			'| column | part | from |',
			'| --- | --- | --- |',
			'| statement | condition | the digest |',
			...['lead', 'role', 'home', 'proof', 'rows', 'evidence'].map(
				(column) => `| ${column} | outcome | the ruling |`,
			),
			'',
			'## VeneerBerth',
			'',
			'| id | statement | lead | role | home | proof | rows | evidence | why | state | today |',
			'| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |',
			renderClaimRow('claimsEnginesBerths-1', statement).replace(
				' | | | | | | | | |',
				` | claim | src/browser/VeneerBerth.test.ts | "ends a stay" | berth-1 berth-2 | ${computeEvidenceDigest('close()')} | The call ends it. | holds | |`,
			),
		].join('\n'),
	)

	it('names the scope of a skill file, and one digest for each file, heading, subject, and text', () => {
		expect(['SKILL.md', 'references/engines-lists.md'].map(inferClaimScope)).toStrictEqual([
			'claimsSkill',
			'claimsEnginesLists',
		])
		const digests = [
			[path, heading, 'a', 'b c'],
			[path, heading, 'a b', 'c'],
			[path, 'VeneerQuay', 'a', 'b c'],
			['SKILL.md', heading, 'a', 'b c'],
		].map(([file = '', title = '', subject = '', text = '']) =>
			computeClaimDigest(file, title, subject, text),
		)
		expect(new Set(digests).size).toBe(4)
		expect(computeClaimDigest(path, heading, 'a', ' b\n\tc ')).toBe(digests[0])
		expect(computeEvidenceDigest('open()\n\tclose()')).toBe(computeEvidenceDigest('open() close()'))
		expect(computeEvidenceDigest('open()')).not.toBe(computeEvidenceDigest('close()'))
	})

	it('digests a cited row by its conditions and its outcomes, not by its reason', () => {
		const [row] = ruled.rows
		const cited = requireValue(row)
		const digested = computeEvidenceDigest('close()', [cited])
		expect(computeEvidenceDigest('close()', [{ ...cited, why: 'Another reason.' }])).toBe(digested)
		expect(computeEvidenceDigest('close()', [{ ...cited, outcomes: [] }])).not.toBe(digested)
		expect(computeEvidenceDigest('open()', [cited])).not.toBe(digested)
		expect(computeEvidenceDigest('close()')).not.toBe(digested)
	})

	it('reads a ruled row back to its statement, its cells, and its case', () => {
		expect(ruled.findings).toStrictEqual([])
		expect(scanClaimStatements(ruled, [statement])).toStrictEqual([])
		expect([...indexClaimStatements([statement, statement])]).toStrictEqual([[digest, statement]])
		const [row] = filterRuledClaims(ruled)
		const claim = requireValue(row)
		expect(
			['statement', 'lead', 'rows', 'absent'].map((name) => readClaimCell(claim, name)),
		).toEqual([digest, 'close() ends a stay', 'berth-1 berth-2', ''])
		const item = {
			title: 'ends "a" stay',
			head: 'it',
			body: 'close()',
			line: 1,
			modifiers: [],
			suites: [],
			matcher: undefined,
		}
		const file = 'tests/src/browser/VeneerBerth.test.ts'
		const held = { ...item, file }
		expect(
			filterClaimCases(claim, [held, { ...held, file: 'tests/other.test.ts' }, item]),
		).toStrictEqual([held])
	})

	it('finds the cited rows of the engine matrices in the order of the cell', () => {
		const claim = requireValue(ruled.rows[0])
		const berth = {
			...ruled,
			scope: 'berth',
			rows: ['berth-2', 'berth-1', 'berth-3'].map((id) => ({ ...claim, id })),
		}
		expect(filterClaimRows(claim, new Map([['berth', berth]])).map(({ id }) => id)).toStrictEqual([
			'berth-1',
			'berth-2',
		])
		expect(filterClaimRows(claim, new Map())).toStrictEqual([])
	})

	it('admits a mirror case, a shared case that names the engine, and the homes of a section', () => {
		const item = {
			title: 'opens the list',
			head: 'it',
			body: '',
			line: 1,
			modifiers: [],
			suites: [],
			matcher: undefined,
		}
		const card = { path: 'references/engines-lists.md', heading: 'VeneerAutocomplete' }
		expect(collectClaimHomes(card.path, card.heading)).toStrictEqual([
			'src/browser/VeneerAutocomplete.test.ts',
			'src/browser/VeneerListbox.test.ts',
			...CLAIM_SHARES,
		])
		const shared = 'tests/src/browser/integration.test.ts'
		expect(
			[
				{ file: 'tests/src/browser/VeneerAutocomplete.test.ts', body: '' },
				{ file: 'tests/src/browser/VeneerListbox.test.ts', body: '' },
				{ file: 'tests/src/browser/VeneerTagger.test.ts', body: 'createVeneerAutocomplete(host)' },
				{ file: shared, body: '' },
				{ file: shared, body: 'createVeneerAutocomplete(host)' },
				{ file: shared, body: 'new VeneerListbox(anatomy)' },
				{ file: shared, body: 'new VeneerListbox(anatomy); createVeneerTagger(host)' },
				{ file: 'tests/app/browser/VeneerAutocomplete.test.ts', body: '' },
			].map((part) => matchesClaimHome(card, { ...item, ...part }, new Map())),
		).toStrictEqual([true, true, false, false, true, true, false, false])
		const sheets = { path: 'references/scope.md', heading: 'Load the sheets' }
		const packed = { ...item, file: 'tests/distribution.test.ts' }
		expect(matchesClaimHome(sheets, packed, new Map())).toBe(true)
		expect(matchesClaimHome({ ...sheets, heading: 'Create a scope' }, packed, new Map())).toBe(
			false,
		)
	})

	it('finds the engine of a case by its class, its factory, its registry, its event, or its matrix, and not by a word', () => {
		const title = 'opens the list'
		expect(
			[
				{ title, body: 'createVeneerMenu(host)' },
				{ title, body: 'createVeneerMenuPlugin()' },
				{ title, body: 'VENEER_MENU_EVENTS.show' },
				{ title, body: "listen('show.vn.menu')" },
				{ title: 'opens the list as menu.md rules', body: '' },
				{ title: 'opens each line of the menu', body: 'createVeneerOverflow(host)' },
				{ title, body: "host.className = 'dropdown-menu'" },
				{ title, body: 'createVeneerMenubar(host)' },
				{ title, body: "listen('show.vn.menubar')" },
				{ title: 'opens the list as submenu.md rules', body: '' },
			].map((item) => matchesCaseEngine(item, 'Menu', new Map())),
		).toStrictEqual([true, true, true, true, true, false, false, false, false, false])
		const helpers = 'tests/src/browser/helpers.test.ts'
		expect(
			[
				{ title, body: 'readMenuMarkup(host)', file: helpers },
				{ title, body: 'readMenuMarkup(host)', file: 'tests/src/browser/integration.test.ts' },
				{ title, body: 'readDropdownMenu(host)', file: helpers },
				{ title, body: 'readMenubar(host)', file: helpers },
				{ title, body: 'findParent(host)', file: helpers },
				{ title, body: 'browser.findParent(host)', file: helpers },
				{ title, body: 'findParent(host)', file: 'tests/src/browser/integration.test.ts' },
				{ title, body: 'host.findParent(); findParents(host)', file: helpers },
				{ title, body: 'findRow(host)', file: helpers },
			].map((item) =>
				matchesCaseEngine(
					item,
					'Menu',
					new Map([
						['Menu', ['findParent']],
						['Table', ['findRow']],
					]),
				),
			),
		).toStrictEqual([true, false, false, false, true, true, false, false, false])
	})

	it('reads the helpers that each engine imports, and none of another file', () => {
		const scratch = createWorkspaceScratch()
		try {
			scratch.write(
				'src/browser/VeneerBerth.ts',
				"import { openBerth } from './factories.js'\nimport {\n\tfindBerth,\n\treadBerth as read,\n} from './helpers.js'\nimport { closeBerth } from './helpers.js'\n",
			)
			scratch.write('src/browser/VeneerQuay.ts', 'export const quay = 1\n')
			scratch.write('src/browser/plugins.ts', "import { findCrane } from './helpers.js'\n")
			expect([...readEngineHelpers(scratch.path)]).toStrictEqual([
				['Berth', ['findBerth', 'readBerth', 'closeBerth']],
				['Quay', []],
			])
		} finally {
			scratch.destroy()
		}
	})

	it('reads the engine matrices that a test outside the app reads', () => {
		const matrices = readEngineMatrices()
		expect(
			['autocomplete', 'listbox', 'claimsEnginesLists'].map((scope) => matrices.has(scope)),
		).toEqual([true, true, false])
		const scratch = createWorkspaceScratch()
		try {
			for (const scope of ['berth', 'quay', 'crane', 'claimsQuay'])
				scratch.write(`tests/fixtures/matrices/${scope}.md`, `# ${scope}\n`)
			scratch.write('tests/a.test.ts', "import berth from './fixtures/matrices/berth.md?raw'")
			scratch.write('tests/b.test.ts', "readMatrix(MATRIX_ROOT, 'claimsQuay')")
			scratch.write('tests/app/c.test.ts', "import quay from '../fixtures/matrices/quay.md?raw'")
			expect([...readEngineMatrices(scratch.path).keys()]).toStrictEqual(['berth'])
		} finally {
			scratch.destroy()
		}
	})
})

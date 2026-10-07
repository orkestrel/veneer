import type { TokenDeclaration } from './setup.js'
import { createHash } from 'node:crypto'
import { cpSync, globSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { isRecord, isString } from '@orkestrel/contract'
import { requireValue } from '@orkestrel/test'
import { createScratch } from '@orkestrel/test/server'
import { compile, compileString } from 'sass'
import { chromium } from 'playwright'
import { resolveBrowser, resolvePinnedBrowser } from '../configs/browsers.js'
import { parse } from 'postcss'
import {
	readTokenRecord,
	readPaletteRecord,
	collectTokenColors,
	readTokenCoverage,
	readTokenFunctions,
	readTokenBases,
	evaluateTokenOrigin,
	compareTokenColors,
	encodeTokenHex,
	readTokenChannels,
	resolveTokenPalette,
	convertTokenColor,
	scanStyleLoads,
	TOKEN_PAIRINGS,
	TOKEN_EXEMPTIONS,
	computePairingFloor,
} from './setup.js'
import guide from '../guides/veneer.md?raw'
import { readCuration, isComparisonRecord } from './setup.js'
import { describe, expect, it } from 'vitest'
import {
	LAYER_STATEMENT,
	stripCharset,
	collectInventoryRules,
	collectPriorityCollisions,
	collectFallbackGroups,
	isSassPassRecord,
	scanEngineEvidence,
	collectTailwindNames,
	collectTailwindProperties,
	collectSimilarSites,
	digestSimilar,
} from './setup.js'
import {
	contrastColor,
	contrastRatio,
	BROWSER_SURFACE_PATH,
	BROWSER_BUILD_SCRIPT,
	VUE_SURFACE_PATH,
	VUE_BUILD_SCRIPT,
	readModuleKeys,
	readSheet,
	BOOTSTRAP_BUILD_SCRIPT,
	BOOTSTRAP_SHEET_PATH,
	WORKSPACE_ROOT,
	compileEntry,
	compileSass,
	loadSheet,
	readBootstrapVersion,
	readBootstrapEngine,
	roundTrip,
	readBootstrapInventory,
	readInventoryRegion,
	renderNodes,
	collectUtilityPasses,
	collectBootstrapPartials,
	readBootstrapSamples,
	collectStatements,
	diffStatements,
	TAILWIND_ROOT,
	TAILWIND_FLAGS,
	readTailwindInventory,
	collectTailwindInventory,
	compileTailwind,
	loadTailwindSystem,
	readTailwindStylesheet,
	readStyleSources,
} from './setupServer.js'

describe('Tailwind artifact conformance', () => {
	it('binds the record to the installed version and lockfile integrity', () => {
		const record = readTailwindInventory()
		const manifest: unknown = JSON.parse(
			readFileSync(resolve(TAILWIND_ROOT, 'package.json'), 'utf8'),
		)
		const lock: unknown = JSON.parse(
			readFileSync(resolve(WORKSPACE_ROOT, 'package-lock.json'), 'utf8'),
		)
		if (
			!isRecord(manifest) ||
			!isRecord(lock) ||
			!isRecord(lock.packages) ||
			!isRecord(lock.packages['node_modules/tailwindcss'])
		)
			throw new Error('Missing installed metadata')
		expect(record.version).toBe('4.3.3')
		expect(record.version).toBe(manifest.version)
		expect(record.integrity).toBe(lock.packages['node_modules/tailwindcss'].integrity)
		const scratch = createScratch({ parent: resolve(WORKSPACE_ROOT, 'tmp') })
		try {
			expect(() =>
				readTailwindInventory(
					scratch.write('version.json', JSON.stringify({ ...record, version: '0.0.0' })),
				),
			).toThrow('Tailwind version does not match')
		} finally {
			scratch.destroy()
		}
	})
	it('pins the complete record and rejects renamed, appended, and changed-css classes', async () => {
		const record = readTailwindInventory()
		const live = await collectTailwindInventory()
		expect(record).toEqual(live)
		const first = requireValue(record.classes[0])
		const renamed = {
			...record,
			classes: [{ ...first, name: 'evidence-renamed' }, ...record.classes.slice(1)],
		}
		const appended = {
			...record,
			classes: [...record.classes, { name: 'evidence-appended', order: null, css: null }],
		}
		const changed = {
			...record,
			classes: [{ ...first, css: '.evidence { display: block; }' }, ...record.classes.slice(1)],
		}
		expect(renamed).not.toEqual(live)
		expect(appended).not.toEqual(live)
		expect(changed).not.toEqual(live)
	}, 20000)
	it('pins a fresh whole build and rejects a dropped name', async () => {
		const record = readTailwindInventory()
		const names = record.classes.map(({ name }) => name)
		const built = await compileTailwind(record.input, names)
		expect(createHash('sha256').update(built).digest('hex')).toBe(record.built)
		expect(await compileTailwind("@import 'tailwindcss/preflight.css';", [])).toBe(record.preflight)
		expect(names).toContain('collapse')
		const dropped = await compileTailwind(
			record.input,
			names.filter((name) => name !== 'collapse'),
		)
		expect(createHash('sha256').update(dropped).digest('hex')).not.toBe(record.built)
	})
	it('pins theme values, reference flags, source census, and static emission', async () => {
		const record = readTailwindInventory()
		const system = await loadTailwindSystem()
		const entries = [...system.theme.entries()]
		expect(
			record.theme.entries.map(({ name, value, options }) => ({
				name,
				value,
				options: options.reduce((bits, flag) => bits | requireValue(TAILWIND_FLAGS[flag]), 0),
			})),
		).toEqual(entries.map(([name, { value, options }]) => ({ name, value, options })))
		expect(
			record.theme.entries
				.filter(({ options }) => options.includes('REFERENCE'))
				.map(({ name }) => name)
				.sort(),
		).toEqual([
			'--blur',
			'--drop-shadow',
			'--max-width-prose',
			'--radius',
			'--shadow',
			'--shadow-inner',
		])
		expect(
			entries
				.filter(([, { options }]) => (options & 2) !== 0)
				.map(([name]) => name)
				.sort(),
		).toEqual([
			'--blur',
			'--drop-shadow',
			'--max-width-prose',
			'--radius',
			'--shadow',
			'--shadow-inner',
		])
		const source = readTailwindStylesheet(
			TAILWIND_ROOT,
			'tailwindcss/theme.css',
			TAILWIND_ROOT,
		).content
		expect(collectTailwindProperties(source)).toEqual(
			record.theme.entries.map(({ name }) => name).sort(),
		)
		const ordinary = record.theme.entries.filter(({ options }) => !options.includes('REFERENCE'))
		const fallbacks = ordinary.filter(({ value }) => {
			const target = /^--theme\(\s*(--[\w-]+),\s*initial\s*\)$/u.exec(value)?.[1]
			return target !== undefined && !entries.some(([name]) => name === target)
		})
		expect(fallbacks.map(({ name }) => name).sort()).toEqual([
			'--default-font-feature-settings',
			'--default-font-variation-settings',
			'--default-mono-font-feature-settings',
			'--default-mono-font-variation-settings',
		])
		const expected = ordinary
			.filter((entry) => !fallbacks.includes(entry))
			.map(({ name }) => name)
			.sort()
		expect(expected).toHaveLength(409)
		const input = "@import 'tailwindcss' theme(static);"
		expect(collectTailwindProperties(await compileTailwind(input, []))).toEqual(expected)
		const planted = await compileTailwind(`${input}\n@theme static { --shadow: 1px 1px red; }`, [])
		expect(collectTailwindProperties(planted)).toContain('--shadow')
		expect(collectTailwindProperties(planted)).not.toEqual(expected)
	})
	it('pins all internal custom properties and rejects a planted foreign declaration', async () => {
		const record = readTailwindInventory()
		const full = await compileTailwind(
			record.input,
			record.classes.map(({ name }) => name),
		)
		const properties = collectTailwindProperties(full)
		const internal = properties.filter((name) => name.startsWith('--tw-'))
		const projection = collectTailwindProperties(
			record.classes.map(({ css }) => css ?? '').join('\n'),
		).filter((name) => name.startsWith('--tw-'))
		expect(internal).toHaveLength(130)
		expect(internal).toEqual(projection)
		const allowed = new Set([...projection, ...record.theme.entries.map(({ name }) => name)])
		expect(properties.filter((name) => !allowed.has(name))).toEqual([])
		const planted = collectTailwindProperties(
			`${full}\n.evidence {\n --evidence-planted: 1;\n}\n`,
		).filter((name) => !allowed.has(name))
		expect(planted).not.toEqual([])
	})
	it('includes the listed population and beyond-list Bootstrap acceptances and rejects dropped collapse', async () => {
		const record = readTailwindInventory()
		const names = collectTailwindNames(record)
		const listed = record.classes.map(({ name }) => name)
		const accepted = record.bootstrap.filter(({ css }) => css !== null).map(({ name }) => name)
		expect(listed).toHaveLength(23286)
		expect(record.classes.every(({ css }) => isString(css) && css.length > 0)).toBe(true)
		expect(record.classes.filter(({ suffixes }) => suffixes !== undefined)).toHaveLength(14941)
		expect(record.variants).toHaveLength(88)
		expect(record.theme.entries).toHaveLength(419)
		expect(accepted).toHaveLength(209)
		expect(accepted.filter((name) => !listed.includes(name))).toHaveLength(42)
		expect(names).toEqual([...new Set([...listed, ...accepted])].sort())
		expect(names).toHaveLength(23328)
		expect(listed.some((name) => /[:[(!\s]/u.test(name))).toBe(false)
		expect(names).not.toContain('group')
		expect(names).not.toContain('peer')
		expect((await loadTailwindSystem()).candidatesToCss(['group', 'peer'])).toEqual([null, null])
		const dropped = collectTailwindNames({
			...record,
			classes: record.classes.filter(({ name }) => name !== 'collapse'),
			bootstrap: record.bootstrap.filter(({ name }) => name !== 'collapse'),
		})
		expect(dropped).not.toEqual(names)
	})
})

describe('Bootstrap artifact conformance', () => {
	it.each([
		['bs-tooltip-auto', 'tooltip.js'],
		['bs-popover-auto', 'tooltip.js'],
		['modal-backdrop', 'util/backdrop.js'],
		['offcanvas-backdrop', 'offcanvas.js'],
	])('detects a missing fixed engine name %s', (name, file) => {
		const record = readBootstrapEngine()
		const sources = Object.fromEntries(
			globSync('node_modules/bootstrap/js/src/**/*.js', { cwd: WORKSPACE_ROOT }).map((path) => [
				path.replaceAll('\\', '/'),
				readFileSync(resolve(WORKSPACE_ROOT, path), 'utf8'),
			]),
		)
		expect(
			scanEngineEvidence(
				{ ...record, writes: record.writes.filter((write) => write.name !== name) },
				sources,
			),
		).toEqual([`Written literal missing: ${name} in node_modules/bootstrap/js/src/${file}`])
	})
	it('cites a class write at every engine fixture site and finds no written literal the fixture lacks', () => {
		const record = readBootstrapEngine()
		const sources = Object.fromEntries(
			globSync('node_modules/bootstrap/js/src/**/*.js', { cwd: WORKSPACE_ROOT }).map((file) => [
				file.replaceAll('\\', '/'),
				readFileSync(resolve(WORKSPACE_ROOT, file), 'utf8'),
			]),
		)
		expect(scanEngineEvidence(record, sources)).toEqual([])
		for (const [file, digest] of Object.entries(record.files))
			expect(
				createHash('sha256')
					.update(readFileSync(resolve(WORKSPACE_ROOT, file)))
					.digest('hex'),
			).toBe(digest)
		const collapse = requireValue(record.writes.find(({ name }) => name === 'collapse'))
		const site = requireValue(collapse.sites[0])
		const lines = requireValue(sources[site.file]).split(/\r\n|\n/u)
		const scratch = createScratch({ parent: resolve(WORKSPACE_ROOT, 'tmp') })
		try {
			const shifted = { ...site, line: site.line + 1 }
			const other = { ...site, line: 151, text: requireValue(lines[150]).trim() }
			const contains = { ...site, line: 209, text: requireValue(lines[208]).trim() }
			for (const [label, control] of [
				['shifted', shifted],
				['other', other],
				['contains', contains],
			] as const) {
				const changed = {
					...record,
					writes: record.writes.map((write) =>
						write === collapse ? { ...write, sites: [control] } : write,
					),
				}
				const loaded = readBootstrapEngine(scratch.write(`${label}.json`, JSON.stringify(changed)))
				expect(scanEngineEvidence(loaded, sources)).not.toEqual([])
			}
			const changed = { ...record, files: { ...record.files, [site.file]: '0'.repeat(64) } }
			expect(() =>
				readBootstrapEngine(scratch.write('digest.json', JSON.stringify(changed))),
			).toThrow('digest does not match')
			const missing = { ...record, writes: record.writes.filter(({ name }) => name !== 'collapse') }
			expect(scanEngineEvidence(missing, sources)).toContain(
				'Written literal missing: collapse in node_modules/bootstrap/js/src/collapse.js',
			)
		} finally {
			scratch.destroy()
		}
	})
	it("proves the link 3 precondition from the inventory: no rule declares one property at both priorities, so CSSOM's duplicate collapse cannot differ between the forms, and the 17 fallback groups sit within one priority", () => {
		const rules = collectInventoryRules(readBootstrapInventory()).filter(
			({ context }) => !context.some((header) => header.startsWith('@keyframes ')),
		)
		expect(rules).toHaveLength(2550)
		const populations = [
			rules,
			[
				...rules,
				{
					context: [],
					rule: {
						kind: 'rule' as const,
						line: 1,
						selector: '.control',
						declarations: [
							{ property: 'color', value: 'red', important: false },
							{ property: 'color', value: 'blue', important: true },
							{ property: 'color', value: 'green', important: true },
						],
					},
				},
			],
		]
		const collisions = populations.map(collectPriorityCollisions)
		expect(collisions[0]).toEqual([])
		expect(collisions[1]).toEqual([
			{ property: 'color', value: 'blue', important: true },
			{ property: 'color', value: 'green', important: true },
		])
		const duplicates = populations.map(collectFallbackGroups)
		expect(duplicates[1]).not.toEqual(duplicates[0])
		expect(requireValue(duplicates[1]).at(-1)).toEqual({
			selector: '.control',
			property: 'color',
			important: true,
			values: ['blue', 'green'],
		})
		expect(duplicates[0]).toEqual([
			{
				selector: 'th',
				property: 'text-align',
				important: false,
				values: ['inherit', '-webkit-match-parent'],
			},
			{
				selector: '.toast-container',
				property: 'width',
				important: false,
				values: ['-webkit-max-content', '-moz-max-content', 'max-content'],
			},
			{ selector: '.tooltip', property: 'text-align', important: false, values: ['left', 'start'] },
			{ selector: '.popover', property: 'text-align', important: false, values: ['left', 'start'] },
			{
				selector: '.sticky-top',
				property: 'position',
				important: false,
				values: ['-webkit-sticky', 'sticky'],
			},
			{
				selector: '.sticky-bottom',
				property: 'position',
				important: false,
				values: ['-webkit-sticky', 'sticky'],
			},
			{
				selector: '.sticky-sm-top',
				property: 'position',
				important: false,
				values: ['-webkit-sticky', 'sticky'],
			},
			{
				selector: '.sticky-sm-bottom',
				property: 'position',
				important: false,
				values: ['-webkit-sticky', 'sticky'],
			},
			{
				selector: '.sticky-md-top',
				property: 'position',
				important: false,
				values: ['-webkit-sticky', 'sticky'],
			},
			{
				selector: '.sticky-md-bottom',
				property: 'position',
				important: false,
				values: ['-webkit-sticky', 'sticky'],
			},
			{
				selector: '.sticky-lg-top',
				property: 'position',
				important: false,
				values: ['-webkit-sticky', 'sticky'],
			},
			{
				selector: '.sticky-lg-bottom',
				property: 'position',
				important: false,
				values: ['-webkit-sticky', 'sticky'],
			},
			{
				selector: '.sticky-xl-top',
				property: 'position',
				important: false,
				values: ['-webkit-sticky', 'sticky'],
			},
			{
				selector: '.sticky-xl-bottom',
				property: 'position',
				important: false,
				values: ['-webkit-sticky', 'sticky'],
			},
			{
				selector: '.sticky-xxl-top',
				property: 'position',
				important: false,
				values: ['-webkit-sticky', 'sticky'],
			},
			{
				selector: '.sticky-xxl-bottom',
				property: 'position',
				important: false,
				values: ['-webkit-sticky', 'sticky'],
			},
			{
				selector: '.position-sticky',
				property: 'position',
				important: true,
				values: ['-webkit-sticky', 'sticky'],
			},
		])
	})
	it.each(
		collectBootstrapPartials(readBootstrapInventory()).map(
			({ module, partials }) => [module, partials] as const,
		),
	)('recreates the literal regions of %s', (module, partials) => {
		const record = readBootstrapInventory()
		const tokens = module === 'src/bootstrap/_tokens.scss'
		const compiled = compileEntry(
			tokens
				? `@use '${module}' with ($layered: false);`
				: `@use 'src/bootstrap/mixins' with ($layered: false); @use '${module}';`,
		)
		const expected = partials.map((partial) => readInventoryRegion(record, partial)).join('\n')
		expect(roundTrip(compiled)).toBe(roundTrip(expected))
	})

	it('pins the bundled fixture to one Sass pass and detects a changed bundled value', () => {
		const bundled = readFileSync(
			createRequire(import.meta.url).resolve('bootstrap/dist/css/bootstrap.css'),
			'utf8',
		)
		const compiled = compileSass('tests/fixtures/bootstrap/bundled.scss')
		expect(compiled).toBe(compileString(bundled, { syntax: 'css' }).css)
		expect(roundTrip(compiled)).toBe(roundTrip(bundled))
		const fixture = readSheet('tests/fixtures/bootstrap/bundled.scss', 'fixture')
		const scratch = createScratch({ parent: resolve(WORKSPACE_ROOT, 'tmp') })
		try {
			const entry = scratch.write(
				'bundled.scss',
				fixture.replace('../../../node_modules/bootstrap/dist/css/bootstrap', './bootstrap.css'),
			)
			scratch.write('bootstrap.css', bundled)
			expect(compileSass(entry)).toBe(compiled)
			scratch.write('bootstrap.css', bundled.replace('--bs-blue: #0d6efd', '--bs-blue: #0d6efe'))
			const changed = compileSass(entry)
			expect(changed).not.toBe(compiled)
			expect(roundTrip(changed)).not.toBe(roundTrip(bundled))
		} finally {
			scratch.destroy()
		}
	})

	it('measures the one Sass pass over bootstrap.css as 16 of 8214 statements and detects a seventeenth', () => {
		const bundled = readFileSync(
			createRequire(import.meta.url).resolve('bootstrap/dist/css/bootstrap.css'),
			'utf8',
		)
		const compiled = compileString(bundled, { syntax: 'css' }).css
		const fixture: unknown = JSON.parse(
			readFileSync(resolve(WORKSPACE_ROOT, 'tests/fixtures/bootstrap/pass.json'), 'utf8'),
		)
		if (!isSassPassRecord(fixture)) throw new Error('The Sass pass record is malformed')
		const reading = diffStatements(bundled, compiled)
		expect(collectStatements(bundled)).toHaveLength(8214)
		expect(collectStatements(compiled)).toHaveLength(8214)
		expect(reading).toEqual(fixture.pairs)
		expect(createHash('sha256').update(compiled).digest('hex')).toBe(fixture.digest)
		expect(reading).toHaveLength(16)
		expect(reading.filter(({ before }) => before.includes('calc('))).toHaveLength(12)
		expect(reading.filter(({ before }) => before.endsWith(' ;'))).toHaveLength(4)
		for (const { before, after } of reading.filter((pair) => pair.before.includes('calc('))) {
			const inner = before.lastIndexOf('calc(')
			expect(inner).toBeGreaterThan(before.indexOf('calc('))
			expect(before.match(/calc\(/gu)).toHaveLength(2)
			expect(before.endsWith('));')).toBe(true)
			expect(after).toBe(before.slice(0, inner) + before.slice(inner + 5, -3) + ');')
		}
		for (const { before, after } of reading.filter((pair) => pair.before.endsWith(' ;'))) {
			expect(after).toBe(before.slice(0, -2) + ';')
		}
		const scratch = createScratch({ parent: resolve(WORKSPACE_ROOT, 'tmp') })
		try {
			const path = scratch.write(
				'bootstrap.css',
				bundled.replace('box-sizing: border-box;', 'box-sizing: border-box ;'),
			)
			const changed = readFileSync(path, 'utf8')
			expect(changed).not.toBe(bundled)
			const passed = compileString(changed, { syntax: 'css' }).css
			const control = diffStatements(changed, passed)
			expect(collectStatements(changed)).toHaveLength(8214)
			expect(collectStatements(passed)).toHaveLength(8214)
			expect(control).toHaveLength(17)
			expect(control).not.toEqual(fixture.pairs)
			expect(control.slice(1)).toEqual(reading)
			expect(control[0]).toEqual({
				index: collectStatements(changed).indexOf('box-sizing: border-box ;'),
				before: 'box-sizing: border-box ;',
				after: 'box-sizing: border-box;',
			})
		} finally {
			scratch.destroy()
		}
	})

	it('detects a rule moved across adjacent partials while link 1 stays equal', () => {
		const record = readBootstrapInventory()
		const scratch = createScratch({ parent: resolve(WORKSPACE_ROOT, 'tmp') })
		try {
			cpSync(resolve(WORKSPACE_ROOT, 'src/bootstrap'), resolve(scratch.path, 'bootstrap'), {
				recursive: true,
			})
			const source = readFileSync(resolve(scratch.path, 'bootstrap/components/_type.scss'), 'utf8')
			const images = readFileSync(
				resolve(scratch.path, 'bootstrap/components/_images.scss'),
				'utf8',
			)
			const start = source.lastIndexOf('\t.blockquote-footer::before {')
			const end = source.indexOf('}', start) + 1
			expect(start).toBeGreaterThan(0)
			const rule = source.slice(start, end)
			const entry = scratch.write('entry.scss', "@use 'bootstrap' with ($layered: false);")
			const original = readFileSync(
				createRequire(import.meta.url).resolve('bootstrap/dist/css/bootstrap.css'),
				'utf8',
			)
			expect(roundTrip(compileSass(entry))).toBe(roundTrip(original))
			for (const mutated of [false, true]) {
				if (mutated) {
					scratch.write(
						'bootstrap/components/_type.scss',
						source.slice(0, start) + source.slice(end),
					)
					scratch.write(
						'bootstrap/components/_images.scss',
						images.replace('@include layer {', '@include layer {\n' + rule),
					)
				}
				for (const name of ['type', 'images']) {
					const partial = scratch.write(
						'partial.scss',
						`@use 'bootstrap/mixins' with ($layered: false); @use 'bootstrap/components/${name}';`,
					)
					expect(
						roundTrip(compileSass(partial)) ===
							roundTrip(readInventoryRegion(record, `scss/_${name}.scss`)),
					).toBe(!mutated)
				}
				expect(roundTrip(compileSass(entry))).toBe(roundTrip(original))
			}
		} finally {
			scratch.destroy()
		}
	})
	it('pins the installed Bootstrap version', () => {
		expect(readBootstrapVersion()).toBe('5.3.8')
	})

	it('pins the official CSS digest', () => {
		const path = createRequire(import.meta.url).resolve('bootstrap/dist/css/bootstrap.css')
		const original = readFileSync(path)
		const expected = '4a50207b956a4ab943640ee993118b554a34e96a23261cfe58b9aa1807a7849b'
		expect(createHash('sha256').update(original).digest('hex')).toBe(expected)
	})

	it('proves link 2 between the authored Sass compile and the built sheet with an appended-rule control', () => {
		const built = loadSheet(BOOTSTRAP_SHEET_PATH, BOOTSTRAP_BUILD_SCRIPT)
		const compiled = compileSass('src/bootstrap/index.scss')
		expect(stripCharset(built).startsWith(LAYER_STATEMENT)).toBe(true)
		expect(roundTrip(built)).toBe(roundTrip(compiled))
		const scratch = createScratch({ parent: resolve(WORKSPACE_ROOT, 'tmp') })
		try {
			const control = scratch.write('bootstrap.css', built + '\n.appended-control { color: red; }')
			expect(roundTrip(readFileSync(control, 'utf8'))).not.toBe(roundTrip(compiled))
		} finally {
			scratch.destroy()
		}
	})

	it('configures the drop-in through the published barrel and defaults to the shared order', () => {
		const published = compileSass('tests/fixtures/bootstrap/published.scss')
		const configured = compileSass('tests/fixtures/bootstrap/configured.scss')
		const control = compileSass('tests/fixtures/bootstrap/published-default.scss')
		expect(published).not.toContain('@layer')
		expect(roundTrip(published)).toBe(roundTrip(configured))
		expect(stripCharset(control).startsWith(LAYER_STATEMENT)).toBe(true)
		expect(roundTrip(control)).not.toBe(roundTrip(published))
	})

	it('compiles the drop-in fixture through the tokens switch without layers and keeps importance in place', () => {
		const compiled = compileSass('tests/fixtures/bootstrap/dropin.scss')
		expect(compiled).not.toContain('@layer')
		expect(roundTrip(compiled)).toBe(
			roundTrip(
				compileEntry("@use 'src/bootstrap/tokens' with ($layered: false);") +
					readBootstrapSamples().dropin,
			),
		)
	})

	it('compiles the layered fixture through the tokens switch with the shared order first and importance lifted in place', () => {
		const compiled = compileSass('tests/fixtures/bootstrap/layered.scss')
		const tokens = compileEntry("@use 'src/bootstrap/tokens';")
		expect(stripCharset(tokens).startsWith(LAYER_STATEMENT)).toBe(true)
		expect(roundTrip(compiled)).toBe(roundTrip(tokens + readBootstrapSamples().layered))
	})

	it('compiles an isolated partial with only the mixins switch configured', () => {
		const compiled = compileSass('tests/fixtures/bootstrap/alone.scss')
		expect(compiled).not.toContain('@layer')
		expect(roundTrip(compiled)).toBe(roundTrip(readBootstrapSamples().dropin))
		expect(compileSass('src/bootstrap/_mixins.scss')).toBe('')
		const scratch = createScratch({ parent: resolve(WORKSPACE_ROOT, 'tmp') })
		try {
			scratch.write(
				'_mixins.scss',
				readFileSync(resolve(WORKSPACE_ROOT, 'src/bootstrap/_mixins.scss'), 'utf8'),
			)
			scratch.write(
				'_sample.scss',
				readFileSync(
					resolve(WORKSPACE_ROOT, 'tests/fixtures/bootstrap/_sample.scss'),
					'utf8',
				).replace('../../../src/bootstrap/mixins', 'mixins'),
			)
			const entry = scratch.write(
				'alone.scss',
				"@use 'mixins' with ($layered: false);\n@use 'sample';",
			)
			expect(roundTrip(compileSass(entry))).toBe(roundTrip(compiled))
			const mixins = readFileSync(resolve(WORKSPACE_ROOT, 'src/bootstrap/_mixins.scss'), 'utf8')
			scratch.write(
				'_mixins.scss',
				mixins.replaceAll(
					'#{$property}: $value !important;',
					'#{$property}: #{$value} !important;',
				),
			)
			for (const layered of [false, true]) {
				scratch.write('alone.scss', `@use 'mixins' with ($layered: ${layered}); @use 'sample';`)
				const changed = compileSass(entry)
				const expected = readBootstrapSamples()[layered ? 'layered' : 'dropin']
				expect(changed).toContain('--quoted: a !important;')
				expect(changed).not.toContain('--quoted: "a" !important;')
				expect(changed).toContain('content: !important;')
				expect(changed).not.toContain('content: "" !important;')
				expect(roundTrip(changed)).not.toBe(roundTrip(expected))
			}
		} finally {
			scratch.destroy()
		}
	})

	it('refuses the tokens-to-mixins-to-tokens module cycle', () => {
		const scratch = createScratch({ parent: resolve(WORKSPACE_ROOT, 'tmp') })
		try {
			const tokens = scratch.write(
				'_tokens.scss',
				readFileSync(resolve(WORKSPACE_ROOT, 'src/bootstrap/_tokens.scss'), 'utf8'),
			)
			scratch.write(
				'_mixins.scss',
				"@use 'tokens';\n" +
					readFileSync(resolve(WORKSPACE_ROOT, 'src/bootstrap/_mixins.scss'), 'utf8'),
			)
			expect(() => compileSass(tokens)).toThrow('Module loop: this module is already being loaded.')
		} finally {
			scratch.destroy()
		}
	})

	it('recreates the utilities API region', () => {
		const compiled = compileEntry(
			"@use 'src/bootstrap/mixins' with ($layered: false); @use 'src/bootstrap/utilities';",
		)
		expect(roundTrip(compiled)).toBe(
			roundTrip(readInventoryRegion(readBootstrapInventory(), 'scss/utilities/_api.scss')),
		)
	})

	it('preserves fallback and merge order and emits null stems at breakpoint infixes', () => {
		const compiled = compileEntry(`
			@use 'sass:list';
			@use 'sass:map';
			@use 'src/bootstrap/mixins' as * with ($layered: false);
			$fallback: [-webkit-sticky, sticky];
			$values: map.merge((first: list.nth($fallback, 1), second: list.nth($fallback, 2)), (first: fixed, third: absolute));
			@include utility((property: position, values: $values));
			@include utility((property: visibility, class: null, values: (visible: visible)), '-sm');
			@include utility((property: font-family, class: family, values: (null: (Georgia, serif))));
		`)
		expect(roundTrip(compiled)).toBe(
			roundTrip(`
			.position-first { position: fixed !important; }
			.position-second { position: sticky !important; }
			.position-third { position: absolute !important; }
			.sm-visible { visibility: visible !important; }
			.family { font-family: Georgia, serif !important; }
		`),
		)
	})

	it.each(collectUtilityPasses(readBootstrapInventory()).map((pass) => [pass.name, pass] as const))(
		'recreates the utilities pass %s',
		(_name, pass) => {
			const compiled = compileEntry(
				"@use 'src/bootstrap/mixins' with ($layered: false); @use 'src/bootstrap/utilities';",
			)
			const passes = collectUtilityPasses(readBootstrapInventory())
			const offsets = [0]
			for (const current of passes.slice(1)) {
				const node = requireValue(current.nodes[0])
				if (node.kind !== 'group') throw new Error('Expected a utility group')
				const start = compiled.indexOf(
					`@${node.name} ${node.params} {`,
					requireValue(offsets.at(-1)) + 1,
				)
				expect(start).toBeGreaterThan(requireValue(offsets.at(-1)))
				offsets.push(start)
			}
			const index = passes.findIndex((current) => current.name === pass.name)
			const start = requireValue(offsets[index])
			const end = offsets[index + 1] ?? compiled.length
			expect(roundTrip(compiled.slice(start, end))).toBe(roundTrip(renderNodes(pass.nodes)))
		},
	)

	it('rejects a missing property twin, print pass, RFS map, swapped utility keys, and changed value', () => {
		const source = readFileSync(resolve(WORKSPACE_ROOT, 'src/bootstrap/_utilities.scss'), 'utf8')
		const expected = roundTrip(
			readInventoryRegion(readBootstrapInventory(), 'scss/utilities/_api.scss'),
		)
		const boundary = source.indexOf('$breakpoints:')
		expect(boundary).toBeGreaterThan(0)
		const scratch = createScratch({ parent: resolve(WORKSPACE_ROOT, 'tmp') })
		try {
			scratch.write(
				'_mixins.scss',
				readFileSync(resolve(WORKSPACE_ROOT, 'src/bootstrap/_mixins.scss'), 'utf8'),
			)
			const entry = scratch.write(
				'entry.scss',
				"@use 'mixins' with ($layered: false); @use 'utilities';",
			)
			scratch.write('_utilities.scss', source)
			expect(roundTrip(compileSass(entry))).toBe(expected)
			const count = scratch.write(
				'count.scss',
				"@use 'sass:list'; @use 'sass:map'; @use 'mixins' with ($layered: false); @use 'utilities'; .population { count: list.length(map.keys(utilities.$utilities)); }",
			)
			expect(compileSass(count)).toContain('count: 90;')
			for (const mutation of [
				"$utilities: map.set($utilities, 'opacity', values, 25, 0.26);",
				"$utilities: map.set($utilities, 'object-fit', property, object-fit);",
				"$utilities: map.set($utilities, 'display', map.remove(map.get($utilities, 'display'), print));",
				"$utilities: map.set($utilities, 'font-size', rfs, ());",
				"$utilities: map.merge(('float': map.get($utilities, 'float'), 'align': map.get($utilities, 'align')), map.remove($utilities, 'float', 'align'));",
			]) {
				scratch.write(
					'_utilities.scss',
					source.slice(0, boundary) + mutation + '\n' + source.slice(boundary),
				)
				expect(roundTrip(compileSass(entry))).not.toBe(expected)
			}
			scratch.write(
				'_utilities.scss',
				source.slice(0, boundary) +
					"$utilities: map.remove($utilities, 'opacity');\n" +
					source.slice(boundary),
			)
			expect(compileSass(count)).toContain('count: 89;')
			expect(compileSass(count)).not.toContain('count: 90;')
		} finally {
			scratch.destroy()
		}
	})

	it('proves link 1: the pure published drop-in matches bootstrap.css with value, importance, order, and media controls', () => {
		const compiled = compileSass('tests/fixtures/bootstrap/published.scss')
		const original = readFileSync(
			createRequire(import.meta.url).resolve('bootstrap/dist/css/bootstrap.css'),
			'utf8',
		)
		const expected = roundTrip(original)
		expect(roundTrip(compiled)).toBe(expected)
		const passes = collectUtilityPasses(readBootstrapInventory())
		const rules = requireValue(passes[0]).nodes.filter((node) => node.kind === 'rule')
		const first = requireValue(rules[0])
		const second = requireValue(rules[1])
		const start = compiled.indexOf(`${first.selector} {`)
		const middle = compiled.indexOf(`${second.selector} {`, start)
		const end = compiled.indexOf(`${requireValue(rules[2]).selector} {`, middle)
		expect(start).toBeGreaterThan(0)
		expect(middle).toBeGreaterThan(start)
		expect(end).toBeGreaterThan(middle)
		const scratch = createScratch({ parent: resolve(WORKSPACE_ROOT, 'tmp') })
		try {
			for (const changed of [
				compiled.replace('--bs-blue: #0d6efd', '--bs-blue: #0d6efe'),
				compiled.replace(' !important', ''),
				compiled.slice(0, start) +
					compiled.slice(middle, end) +
					compiled.slice(start, middle) +
					compiled.slice(end),
				compiled.replace('576px', '577px'),
			]) {
				expect(changed).not.toBe(compiled)
				const control = scratch.write('control.css', changed)
				expect(roundTrip(readFileSync(control, 'utf8'))).not.toBe(expected)
			}
		} finally {
			scratch.destroy()
		}
	})
})

describe('src vue entry', () => {
	it('does not re-export the browser entry public surface', () => {
		const vueKeys = readModuleKeys(VUE_SURFACE_PATH, VUE_BUILD_SCRIPT)
		const browserKeys = readModuleKeys(BROWSER_SURFACE_PATH, BROWSER_BUILD_SCRIPT)
		const source = readSheet(VUE_SURFACE_PATH, VUE_BUILD_SCRIPT)
		expect(/from\s*['"][^'"]*browser[^'"]*['"]/.test(source)).toBe(false)
		for (const key of browserKeys) {
			expect(vueKeys.includes(key)).toBe(false)
		}
	})

	it('ships no vue package import', () => {
		const source = readSheet(VUE_SURFACE_PATH, VUE_BUILD_SCRIPT)
		expect(/from\s*['"]vue(?:\/[^'"]*)?['"]/.test(source)).toBe(false)
	})
})

import { CLASS_NAMES } from '../src/core/constants.js'
import {
	collectLeaves,
	collectSelectorClasses,
	CORRESPONDENCE_SAMPLES,
	SIMILAR_CONTROLS,
} from './setup.js'
import {
	collectSharedNames,
	collectCorrespondences,
	readComparison,
	readSimilar,
} from './setupServer.js'

describe('Tailwind comparison conformance', () => {
	it('agrees on the shared set through record acceptance, projection intersection, and fresh build selectors', async () => {
		const record = readTailwindInventory()
		const names = collectLeaves(CLASS_NAMES.bootstrap).map(([, name]) => name)
		const shared = collectSharedNames(record, names)
		const projection = collectTailwindNames(record).filter((name) => names.includes(name))
		const all = await compileTailwind(record.input, names)
		const built = [
			...new Set(
				[...all.matchAll(/^\s*(\.[^{}\r\n]+)\s*\{/gmu)].flatMap((match) =>
					collectSelectorClasses(requireValue(match[1])),
				),
			),
		].sort()
		expect(shared).toEqual(projection)
		expect(shared).toEqual(built)
		expect(readComparison().shared).toEqual(shared)
		expect(await compileTailwind(record.input, shared)).toBe(all)
	}, 20000)

	it('detects a planted record acceptance', () => {
		const record = readTailwindInventory()
		const names = collectLeaves(CLASS_NAMES.bootstrap).map(([, name]) => name)
		const altered = {
			...record,
			bootstrap: [...record.bootstrap, { name: 'd-flex', css: '.d-flex {\n display: flex;\n}\n' }],
		}
		expect(collectSharedNames(altered, names)).not.toEqual(readComparison().shared)
	})

	it('detects a dropped member in the second fresh build', async () => {
		const record = readTailwindInventory()
		const names = collectLeaves(CLASS_NAMES.bootstrap).map(([, name]) => name)
		const all = await compileTailwind(record.input, names)
		const dropped = await compileTailwind(
			record.input,
			readComparison().shared.filter((name) => name !== 'collapse'),
		)
		expect(dropped).not.toBe(all)
	})

	it('refuses acceptance when generated selectors declare another name', () => {
		const record = readTailwindInventory()
		const names = collectLeaves(CLASS_NAMES.bootstrap).map(([, name]) => name)
		const altered = {
			...record,
			bootstrap: record.bootstrap.map((row) =>
				row.name === 'collapse'
					? { ...row, css: '.different {\n visibility: collapse;\n}\n' }
					: row,
			),
		}
		expect(collectSharedNames(altered, names)).not.toEqual(readComparison().shared)
		expect(collectSharedNames(altered, names)).not.toContain('collapse')
	})

	it('pins the correspondence rows to the live canonicalizer', async () => {
		expect(collectCorrespondences(readBootstrapInventory(), await loadTailwindSystem())).toEqual(
			readComparison().correspondences,
		)
	}, 20000)
	it('credits only an exact class selector and refuses contextual candidate contributions', async () => {
		const inventory = readBootstrapInventory()
		const system = await loadTailwindSystem()
		const rows = collectCorrespondences(inventory, system)
		expect(rows.find(({ bootstrap }) => bootstrap === 'btn')?.candidates ?? []).not.toContain(
			'w-full',
		)
		expect(rows.find(({ bootstrap }) => bootstrap === 'show')?.candidates ?? []).not.toContain(
			'hidden',
		)
		expect(rows.find(({ bootstrap }) => bootstrap === 'd-flex')?.candidates).toEqual(['flex'])
		expect(rows.find(({ bootstrap }) => bootstrap === 'mt-3')?.candidates).toEqual(['mt-4'])
		for (const selector of [
			'.btn.control',
			'.btn:hover',
			'.control > .btn',
			'.btn, .d-flex',
			'.collapse:not(.show)',
		]) {
			const planted = {
				...inventory,
				nodes: [
					...inventory.nodes,
					{
						kind: 'rule',
						line: 1,
						selector,
						declarations: [{ property: 'width', value: '100%', important: false }],
					} as const,
				],
			}
			expect(collectCorrespondences(planted, system)).toEqual(rows)
		}
	}, 20000)

	it('detects a changed correspondence candidate', async () => {
		const record = readComparison()
		const altered = record.correspondences.map((row) =>
			row.bootstrap === 'd-flex' ? { ...row, candidates: ['block'] } : row,
		)
		expect(
			collectCorrespondences(readBootstrapInventory(), await loadTailwindSystem()),
		).not.toEqual(altered)
	}, 20000)

	it('joins ten correspondence witnesses by their independently declared longhand names', () => {
		const inventory = readBootstrapInventory()
		const record = readTailwindInventory()
		const comparison = readComparison()
		for (const bootstrap of CORRESPONDENCE_SAMPLES) {
			const witness = requireValue(
				collectInventoryRules(inventory).find(
					({ rule, context }) => context.length === 0 && rule.selector === `.${bootstrap}`,
				),
			).rule
			const correspondence = requireValue(
				comparison.correspondences.find((row) => row.bootstrap === bootstrap),
			)
			const expected = [...new Set(witness.declarations.map(({ property }) => property))].sort()
			const actual = [
				...new Set(
					correspondence.candidates.flatMap((name) => {
						const css = requireValue(
							[...record.classes, ...record.bootstrap].find((row) => row.name === name)?.css,
						)
						return [...css.matchAll(/^\s+([a-z][a-z-]*):/gmu)].map((match) =>
							requireValue(match[1]),
						)
					}),
				),
			].sort()
			expect(actual).toEqual(expected)
			expect(actual).not.toEqual([...expected, 'comparison-longhand'])
		}
	})
})

describe('Tailwind similar-pair conformance', () => {
	it('binds class digests to directly referenced theme and Bootstrap root values', async () => {
		const inventory = readBootstrapInventory()
		const record = readTailwindInventory()
		const sites = collectSimilarSites(inventory, 'fs-5')
		const text = requireValue(record.classes.find(({ name }) => name === 'text-xl')?.css)
		const before = await digestSimilar(sites, text, inventory, record)
		const changed = {
			...record,
			theme: {
				...record.theme,
				entries: record.theme.entries.map((entry) =>
					entry.name === '--text-xl' ? { ...entry, value: '2rem' } : entry,
				),
			},
		}
		expect(await digestSimilar(sites, text, inventory, changed)).not.toBe(before)
		const rounded = collectSimilarSites(inventory, 'rounded')
		const radius = requireValue(record.classes.find(({ name }) => name === 'rounded-md')?.css)
		const altered = {
			...inventory,
			nodes: [
				...inventory.nodes,
				{
					kind: 'rule',
					line: 1,
					selector: ':root',
					declarations: [{ property: '--bs-border-radius', value: '2rem', important: false }],
				} as const,
			],
		}
		expect(await digestSimilar(rounded, radius, altered, record)).not.toBe(
			await digestSimilar(rounded, radius, inventory, record),
		)
		const ordered = ['.sample { color: red; background: blue; }']
		const reordered = ['.sample { background: blue; color: red; }']
		expect(await digestSimilar(ordered, text, inventory, record)).not.toBe(
			await digestSimilar(reordered, text, inventory, record),
		)
	})
	it('pins the committed similar table and accepts a current nonmechanical class pair', async () => {
		const similar = await readSimilar()
		expect(similar.rows).toHaveLength(139)
		expect(similar.rows.filter(({ bootstrap }) => !bootstrap.startsWith('--bs-'))).toHaveLength(84)
		expect(similar.rows.filter(({ bootstrap }) => bootstrap.startsWith('--bs-'))).toHaveLength(55)
		const record = readTailwindInventory()
		const text = requireValue(record.classes.find(({ name }) => name === 'block')?.css)
		const row = {
			bootstrap: 'd-flex',
			tailwindcss: 'block',
			reason: 'Control pair comparing display modes',
			digest: createHash('sha256')
				.update(`.d-flex { display: flex !important; }\n${text}`)
				.digest('hex'),
		}
		const scratch = createScratch({ parent: resolve(WORKSPACE_ROOT, 'tmp') })
		try {
			expect(
				await readSimilar(scratch.write('valid.json', JSON.stringify({ rows: [row] }))),
			).toEqual({ rows: [row] })
		} finally {
			scratch.destroy()
		}
	})

	it('accepts token pairs pinned to their own declaration and the exact theme value', async () => {
		const inventory = readBootstrapInventory()
		const record = readTailwindInventory()
		const sites = collectSimilarSites(inventory, '--bs-blue')
		expect(sites).toEqual(['--bs-blue: #0d6efd'])
		const theme = requireValue(record.theme.entries.find(({ name }) => name === '--color-blue-500'))
		const row = {
			bootstrap: '--bs-blue',
			tailwindcss: theme.name,
			reason: 'Blue palette tokens',
			digest: createHash('sha256')
				.update(`--bs-blue: #0d6efd\n${theme.name}: ${theme.value}`)
				.digest('hex'),
		}
		const scratch = createScratch({ parent: resolve(WORKSPACE_ROOT, 'tmp') })
		try {
			expect(
				await readSimilar(scratch.write('tokens.json', JSON.stringify({ rows: [row] }))),
			).toEqual({ rows: [row] })
		} finally {
			scratch.destroy()
		}
	})

	it.each(SIMILAR_CONTROLS)('refuses $label in isolation', async (control) => {
		const record = readTailwindInventory()
		const valid = {
			bootstrap: 'd-flex',
			tailwindcss: 'block',
			reason: 'Control pair comparing display modes',
			digest: createHash('sha256')
				.update(
					`.d-flex { display: flex !important; }\n${requireValue(record.classes.find(({ name }) => name === 'block')?.css)}`,
				)
				.digest('hex'),
		}
		const text = record.classes.find(({ name }) => name === control.tailwindcss)?.css ?? ''
		const site =
			control.bootstrap === 'mt-3'
				? '.mt-3 { margin-top: 1rem !important; }'
				: `.${control.bootstrap} { display: ${control.bootstrap === 'd-grid' ? 'grid' : 'flex'} !important; }`
		const planted = {
			bootstrap: control.bootstrap,
			tailwindcss: control.tailwindcss,
			reason: 'Isolated control',
			digest:
				control.label === 'stale digest'
					? '0'.repeat(64)
					: createHash('sha256').update(`${site}\n${text}`).digest('hex'),
		}
		const rows = control.label.startsWith('unsorted')
			? [planted, valid]
			: control.label === 'duplicate row'
				? [valid, valid]
				: [planted]
		const scratch = createScratch({ parent: resolve(WORKSPACE_ROOT, 'tmp') })
		try {
			const path = scratch.write('control.json', JSON.stringify({ rows }))
			await expect(readSimilar(path)).rejects.toThrow(control.error)
		} finally {
			scratch.destroy()
		}
	})
})
import { TAILWIND_CLASSES } from '../app/browser/constants.js'
import {
	collectUtilityClasses,
	compileUnexcluded,
	collectRecipeClasses,
	compileRecipe,
	readRecipe,
	RECIPE_INPUT,
	TAILWIND_SHEET_PATH,
} from './setupServer.js'

describe('Tailwind compatibility recipe', () => {
	it('maps spacer steps consistently across base, responsive, and axis names in the recipe', async () => {
		const names = ['p-5', 'p-md-5', 'gap-5', 'column-gap-5', 'px-5', 'px-lg-4', 'p-4', 'p-md-3']
		const forms = [
			{ face: 'bootstrap', css: readFileSync(BOOTSTRAP_SHEET_PATH, 'utf8'), factor: 1 },
			{ face: 'recipe', css: await compileRecipe(RECIPE_INPUT, names), factor: 1 },
			{
				face: 'theme',
				css: await compileRecipe(RECIPE_INPUT + '\n@theme { --spacing: 0.5rem; }', names),
				factor: 2,
			},
			{
				face: 'prefix',
				css: await compileRecipe(
					RECIPE_INPUT.replace("@import 'tailwindcss';", "@import 'tailwindcss' prefix(tw);"),
					names.map((name) => 'tw:' + name),
				),
				factor: 1,
			},
		]
		const options = resolveBrowser(resolvePinnedBrowser(), process.platform, process.env)
		const browser = options.connectOptions
			? await chromium.connect(options.connectOptions.wsEndpoint)
			: await chromium.launch(options.launchOptions)
		try {
			const page = await browser.newPage()
			for (const { face, css, factor } of forms) {
				const base = face === 'prefix' ? 'tw:' : ''
				const classes = [
					base + 'p-5',
					'p-md-5',
					base + 'gap-5',
					'column-gap-5',
					base + 'px-5',
					base + 'px-5 px-lg-4',
					base + 'p-4',
					base + 'p-4 p-md-3',
				]
				await page.setContent(
					`<style>${css}</style>${classes.map((name) => `<div data-spacing class="${name}"></div>`).join('')}`,
				)
				for (const width of [390, 1280]) {
					await page.setViewportSize({ width, height: 800 })
					const values = await page.locator('[data-spacing]').evaluateAll((elements) =>
						elements.map((element, index) => {
							const style = getComputedStyle(element)
							return index === 2 || index === 3 ? style.columnGap : style.paddingLeft
						}),
					)
					console.info('Spacer conformance', JSON.stringify({ face, width, values }))
					const bootstrap = face === 'bootstrap'
					const step5 = bootstrap ? '48px' : `${20 * factor}px`
					const step4 = bootstrap ? '24px' : `${16 * factor}px`
					const step3 = bootstrap ? '16px' : `${12 * factor}px`
					expect
						.soft(values)
						.toEqual([
							step5,
							width === 1280 ? step5 : '0px',
							step5,
							step5,
							step5,
							width === 1280 ? step4 : step5,
							step4,
							width === 1280 ? step3 : step4,
						])
				}
			}
		} finally {
			await browser.close()
		}
	}, 60000)
	it('admits only Tailwind Sass uses of Bootstrap across styles faces', () => {
		const result = scanStyleLoads(readStyleSources())
		expect(
			result.violations.map(
				(load) => `${load.file}:${load.line} ${load.statement} -> ${load.target}`,
			),
		).toEqual([])
		const admitted = result.admitted
			.map((load) => `${load.file}:${load.line} -> ${load.target}`)
			.sort()
		console.info(JSON.stringify(admitted))
		expect(admitted).toEqual([
			'src/tailwindcss/_tokens.scss:473 -> ../bootstrap/tokens',
			'src/tailwindcss/index.scss:2 -> ../bootstrap/reset',
			'src/tailwindcss/index.scss:3 -> ../bootstrap/elements',
			'src/tailwindcss/index.scss:4 -> ../bootstrap/components',
			'src/tailwindcss/index.scss:5 -> ../bootstrap/utilities',
		])
	})

	it('pins the palette and scale maps to the token record', () => {
		const record = readTokenRecord(
			JSON.parse(readFileSync('tests/fixtures/tailwindcss/tokens.json', 'utf8')),
		)
		const source = readFileSync('src/tailwindcss/_tokens.scss', 'utf8').split('$withhold:')[0]
		const expected = [
			...record.palette.map((row) => ({
				selector: `[data-palette="${row.lifted}${row.context ? '@' + row.context : ''}"]`,
				value: row.light,
			})),
			...record.scale.map((row) => ({ selector: `[data-scale=${row.role}]`, value: row.value })),
		]
		expect(record.palette).toHaveLength(126)
		expect(record.scale).toHaveLength(29)
		const variants = [
			source,
			source + '\n$palette: map.set($palette, "#0d6efe", "#155dfc");',
			source + '\n$scale: map.remove($scale, "radius");',
		]
		const readings = variants.map((value) => {
			const css = compileString(
				`@use 'sass:map';\n${value}\n@each $key, $value in $palette { [data-palette="#{$key}"] { --value: #{$value}; } }\n@each $key, $value in $scale { [data-scale="#{$key}"] { --value: #{$value}; } }`,
			).css
			const rows: Array<{ readonly selector: string; readonly value: string }> = []
			parse(css).walkRules((rule) => {
				rule.walkDecls((declaration) => {
					rows.push({ selector: rule.selector, value: declaration.value })
				})
			})
			return rows
		})
		expect(readings[0]).toEqual(expected)
		expect(readings[1]).not.toEqual(expected)
		expect(readings[2]).not.toEqual(expected)
	})
	it('maps every lifted color literal through the token record or keeps it, in both directions', () => {
		const record = readTokenRecord(
			JSON.parse(readFileSync('tests/fixtures/tailwindcss/tokens.json', 'utf8')),
		)
		const source = readFileSync(BOOTSTRAP_SHEET_PATH, 'utf8')
		const declarations: TokenDeclaration[] = []
		parse(source).walkRules((rule) => {
			rule.walkDecls((declaration) => {
				declarations.push({
					selector: rule.selector,
					property: declaration.prop,
					value: declaration.value,
				})
			})
		})
		expect(collectTokenColors(source)).toHaveLength(571)
		const configuration = record.palette
			.map((row) => `'${row.lifted}${row.context ? '@' + row.context : ''}': '${row.light}'`)
			.join(', ')
		const mapped = compileString(
			`@use 'src/bootstrap/tokens' with ($palette: (${configuration})); @use 'src/bootstrap';`,
			{ loadPaths: ['.'] },
		).css
		const output: TokenDeclaration[] = []
		parse(mapped).walkRules((rule) => {
			rule.walkDecls((declaration) => {
				output.push({
					selector: rule.selector,
					property: declaration.prop,
					value: declaration.value,
				})
			})
		})
		expect(readTokenCoverage(record, declarations, output)).toEqual([])
		for (const value of ['#123456', 'RGBA(18, 52, 86, var(--bs-link-opacity, 1))']) {
			expect(
				readTokenCoverage(
					record,
					[...declarations, { selector: '.planted', property: 'color', value }],
					declarations,
				),
			).toContain('Unrecorded literal: ' + (value.startsWith('#') ? value : '18, 52, 86'))
		}
		const white = output.map((row) => ({
			...row,
			value: row.value.replace(/#fff(?![\da-f])/gu, '#fafafa'),
		}))
		expect(readTokenCoverage(record, declarations, white).length).toBeGreaterThan(0)
		expect(
			readTokenCoverage(
				{
					...record,
					palette: [
						...record.palette,
						{ ...requireValue(record.palette[0]), lifted: '#123456', spellings: ['#123456'] },
					],
				},
				declarations,
				declarations,
			),
		).toContain('Orphan palette row: #123456')
	})

	it('reads the token record as a function of the lifted value', () => {
		const record = readTokenRecord(
			JSON.parse(readFileSync('tests/fixtures/tailwindcss/tokens.json', 'utf8')),
		)
		expect(readTokenFunctions(record)).toEqual([])
		expect(
			record.palette.filter((row) => row.context).map((row) => row.lifted + '@' + row.context),
		).toEqual(['#dee2e6@dark'])
		const row = requireValue(record.palette.find((entry) => entry.lifted === '#ced4da'))
		expect(
			readTokenFunctions({
				...record,
				palette: [...record.palette, { ...row, light: '#123456', dark: '#123456' }],
			}),
		).toContain('Conflicting token: #ced4da')
	})

	it("evaluates every token record row's origin over Bootstrap's bases and over the map's bases", () => {
		const record = readTokenRecord(
			JSON.parse(readFileSync('tests/fixtures/tailwindcss/tokens.json', 'utf8')),
		)
		const palette = readPaletteRecord(
			JSON.parse(readFileSync('tests/fixtures/tailwindcss/palette.json', 'utf8')),
		)
		const declarations: TokenDeclaration[] = []
		parse(readFileSync(BOOTSTRAP_SHEET_PATH, 'utf8')).walkRules((rule) => {
			rule.walkDecls((declaration) => {
				declarations.push({
					selector: rule.selector,
					property: declaration.prop,
					value: declaration.value,
				})
			})
		})
		const original = readTokenBases(declarations, record, palette, false)
		const mapped = readTokenBases(declarations, record, palette, true)
		const origins = record.palette.map((row) => ({
			key: row.lifted + (row.context ?? ''),
			original: compareTokenColors(evaluateTokenOrigin(row.origin, original), row.lifted),
			light: compareTokenColors(evaluateTokenOrigin(row.origin, mapped), row.light),
			dark: compareTokenColors(evaluateTokenOrigin(row.origin, mapped), row.dark),
		}))
		expect(origins.filter((row) => row.original > 1 || row.light > 1 || row.dark > 1)).toEqual([])
		const amounts = record.amounts.map((row) => ({
			key: row.selector + ' / ' + row.property,
			original: compareTokenColors(evaluateTokenOrigin(row.origin, original), row.original),
			tuned: compareTokenColors(evaluateTokenOrigin(row.origin, mapped), row.tuned),
		}))
		expect(amounts.filter((row) => row.original > 1 || row.tuned > 1)).toEqual([])
		const row = requireValue(record.palette.find((entry) => entry.lifted === '#0b5ed7'))
		const shifted = encodeTokenHex(readTokenChannels(row.light).map((channel) => channel + 2))
		expect(compareTokenColors(evaluateTokenOrigin(row.origin, mapped), shifted)).toBe(2)
		expect(() => evaluateTokenOrigin('shade-color(primary, 16%)', mapped)).toThrow(
			'Invalid token origin',
		)
		expect(
			compareTokenColors(evaluateTokenOrigin('mix(black, primary, 16)', mapped), row.light),
		).toBeGreaterThan(1)
	})

	it("agrees every tuned amount row with Bootstrap's own Sass compiled from the map's bases within one channel unit", () => {
		const record = readTokenRecord(
			JSON.parse(readFileSync('tests/fixtures/tailwindcss/tokens.json', 'utf8')),
		)
		const mapping = new Map(
			record.palette.filter((row) => !row.context).map((row) => [row.lifted, row.light]),
		)
		const preamble: string[] = []
		const variables = readFileSync('node_modules/bootstrap/scss/_variables.scss', 'utf8')
		for (const match of variables.matchAll(
			/^\$([a-z]+(?:-\d+)?):\s+(#[\da-f]{3,6}) !default;/gmu,
		)) {
			const value = mapping.get(encodeTokenHex(readTokenChannels(requireValue(match[2]))))
			if (value) preamble.push('$' + requireValue(match[1]) + ': ' + value + ';')
		}
		const declarations: TokenDeclaration[] = []
		parse(readFileSync(BOOTSTRAP_SHEET_PATH, 'utf8')).walkRules((rule) => {
			rule.walkDecls((declaration) => {
				declarations.push({
					selector: rule.selector,
					property: declaration.prop,
					value: declaration.value,
				})
			})
		})
		for (const row of declarations) {
			const dark = row.selector.replace(/["'\s]/gu, '') === '[data-bs-theme=dark]'
			if (
				(dark || row.selector.includes(':root')) &&
				/^--bs-(primary|secondary|success|info|warning|danger)-(text-emphasis|bg-subtle|border-subtle)$/u.test(
					row.property,
				)
			)
				preamble.push(
					'$' +
						row.property.slice(5) +
						(dark ? '-dark' : '') +
						': ' +
						requireValue(mapping.get(encodeTokenHex(readTokenChannels(row.value)))) +
						';',
				)
		}
		const darkLink = requireValue(
			record.palette.find((row) => row.token === '--color-blue-300'),
		).light
		preamble.push('$link-color-dark: ' + darkLink + ';')
		const tables = declarations
			.filter((row) => /^\.table-[a-z]+$/u.test(row.selector) && row.property === '--bs-table-bg')
			.map(
				(row) =>
					'"' +
					row.selector.slice(7) +
					'": ' +
					requireValue(mapping.get(encodeTokenHex(readTokenChannels(row.value)))),
			)
		preamble.push('$table-variants: (' + tables.join(', ') + ');')
		const oracle = compileString(preamble.join('\n') + '\n@import "bootstrap";', {
			loadPaths: ['node_modules/bootstrap/scss'],
			logger: { warn() {}, debug() {} },
		}).css
		const readings = new Map<string, string>()
		parse(oracle).walkRules((rule) => {
			rule.walkDecls((declaration) => {
				readings.set(
					rule.selector.replace(/["'\s]/gu, '') + '\0' + declaration.prop,
					declaration.value,
				)
			})
		})
		const unjoined: string[] = []
		const differences: Array<{ key: string; maximum: number; control: number }> = []
		let joined = 0
		for (const row of record.amounts) {
			const key =
				row.selector.replace(/["'\s]/gu, '') + '\0' + row.property.replace(/^-webkit-/u, '')
			const actual = readings.get(key)
			if (actual === undefined) unjoined.push(row.selector + ' / ' + row.property)
			else {
				joined += 1
				const shifted = encodeTokenHex(
					readTokenChannels(actual).map(
						(channel) => Math.round(channel + 1e-10) + (channel > 253 ? -2 : 2),
					),
				)
				differences.push({
					key,
					maximum: compareTokenColors(actual, row.tuned),
					control: compareTokenColors(actual, shifted),
				})
			}
		}
		console.info('Token oracle', { joined, unjoined })
		expect(unjoined).toEqual(record.unjoined)
		expect(joined).toBe(105)
		expect(differences.filter((row) => row.maximum > 1 || row.control !== 2)).toEqual([])
	})

	it('resolves every palette row from the installed Tailwind theme as Chromium serializes it', () => {
		const record = readPaletteRecord(
			JSON.parse(readFileSync('tests/fixtures/tailwindcss/palette.json', 'utf8')),
		)
		const theme = new Map<string, string>()
		parse(readFileSync('node_modules/tailwindcss/theme.css', 'utf8')).walkDecls((declaration) => {
			theme.set(declaration.prop, declaration.value)
		})
		const resolved = resolveTokenPalette(record, theme)
		expect(record.chromium).toBe(141)
		expect(record.rows).toHaveLength(288)
		expect([...theme.keys()].filter((name) => name.startsWith('--color-')).sort()).toEqual(
			record.rows.map((row) => row.name).sort(),
		)
		for (const row of record.rows) {
			expect(theme.get(row.name)).toBe(row.raw)
			expect(resolved.get(row.name)).toBe(row.hex)
			expect(compareTokenColors(convertTokenColor(row.raw), row.hex)).toBeLessThanOrEqual(1)
		}
		expect(record.rows.filter((row) => row.rounding === 'chromium').map((row) => row.name)).toEqual(
			[
				'--color-orange-200',
				'--color-orange-600',
				'--color-green-100',
				'--color-green-500',
				'--color-teal-300',
				'--color-cyan-400',
				'--color-sky-900',
				'--color-blue-950',
				'--color-fuchsia-400',
				'--color-zinc-700',
			],
		)
		const blue = requireValue(record.rows.find((row) => row.name === '--color-blue-600'))
		for (const changed of [
			{ ...blue, name: '--color-blue-500' },
			{ ...blue, hex: blue.hex.slice(0, -1) + 'd' },
			{ ...blue, raw: 'oklch(1% 0 0)' },
		]) {
			const rows = record.rows.map((row) => (row.name === changed.name ? changed : row))
			expect(() => resolveTokenPalette({ ...record, rows }, theme)).toThrow(
				/Palette (raw|rounding|conversion) differs/u,
			)
		}
		const tokens = readTokenRecord(
			JSON.parse(readFileSync('tests/fixtures/tailwindcss/tokens.json', 'utf8')),
		)
		for (const row of tokens.palette.filter((entry) => /^(?:base|step)\(/u.test(entry.origin))) {
			expect({ [row.origin]: row.light }).toEqual({ [row.origin]: resolved.get(row.token) })
			expect({ [row.origin]: row.dark }).toEqual({ [row.origin]: resolved.get(row.token) })
		}
		const declarations: TokenDeclaration[] = []
		parse(readFileSync(BOOTSTRAP_SHEET_PATH, 'utf8')).walkRules((rule) => {
			rule.walkDecls((declaration) => {
				declarations.push({
					selector: rule.selector,
					property: declaration.prop,
					value: declaration.value,
				})
			})
		})
		const pairings = TOKEN_PAIRINGS.map((pairing) => ({
			...pairing,
			colors: [pairing.fg, pairing.bg].map((address) => {
				const declaration = requireValue(
					declarations.findLast(
						(row) =>
							row.selector.replace(/["'\s]/gu, '') ===
								requireValue(address[0]).replace(/["'\s]/gu, '') && row.property === address[1],
					),
					'Missing pairing: ' + pairing.id,
				)
				let value = declaration.value
				while (value.includes('var(')) {
					const previous = value
					value = value.replace(
						/var\((--[\w-]+)(?:,\s*([^()]+))?\)/gu,
						(_match, name: string, fallback: string | undefined) => {
							const variable = declarations.findLast(
								(row) =>
									row.property === name &&
									(row.selector === declaration.selector ||
										row.selector.includes(':root') ||
										(pairing.mode === 'dark' &&
											row.selector.replace(/["'\s]/gu, '') === '[data-bs-theme=dark]')),
							)
							return requireValue(
								variable?.value ?? fallback,
								'Missing variable: ' + pairing.id + ' / ' + name,
							)
						},
					)
					if (value === previous)
						throw new Error('Unresolved pairing: ' + pairing.id + ' / ' + value)
				}
				const literal = encodeTokenHex(readTokenChannels(value))
				const context =
					pairing.mode === 'dark' &&
					literal === '#dee2e6' &&
					/body-color|secondary-color|tertiary-color/u.test(requireValue(address[1]))
						? 'dark'
						: undefined
				const row = requireValue(
					tokens.palette.find((entry) => entry.lifted === literal && entry.context === context),
					'Missing record pairing: ' + pairing.id + ' / ' + literal,
				)
				return { row, alpha: Number(/rgba\([^)]*,\s*([\d.]+)\)$/u.exec(value)?.[1] ?? 1) }
			}),
		}))
		const candidates = tokens.palette
			.filter((row) =>
				/^base\((blue|indigo|purple|pink|red|orange|yellow|green|teal|cyan)\)$/u.test(row.origin),
			)
			.flatMap((base) =>
				record.rows
					.filter((row) => row.name.startsWith(base.token.replace(/\d+$/u, '')))
					.map((step) => ({ base, step })),
			)
		for (const base of tokens.palette.filter(
			(row) =>
				/^base\([a-z]+\)$/u.test(row.origin) &&
				!['base(black)', 'base(white)'].includes(row.origin),
		)) {
			const family = requireValue(/^base\(([^)]+)\)$/u.exec(base.origin)?.[1])
			const steps = candidates
				.filter((candidate) => candidate.base === base)
				.map(({ step }) => step.name)
			expect({ ['Same-family candidates: ' + base.token]: steps }).toEqual({
				['Same-family candidates: ' + base.token]: record.rows
					.filter((row) => row.name.startsWith('--color-' + family + '-'))
					.map((row) => row.name),
			})
			expect(steps).toContain(base.token)
		}
		const identity = {
			...tokens,
			palette: tokens.palette.map((row) =>
				row.origin === 'base(blue)' ? { ...row, token: '--color-blue-500' } : row,
			),
		}
		expect(identity).not.toEqual(tokens)
		const readings = [
			tokens,
			identity,
			...candidates.map((candidate) => ({
				...tokens,
				palette: tokens.palette.map((row) =>
					row === candidate.base ? { ...row, token: candidate.step.name } : row,
				),
			})),
		].map((reading) => {
			const mapped = readTokenBases(declarations, reading, record, true)
			const failures: string[] = []
			for (const pairing of pairings) {
				const foreground = requireValue(pairing.colors[0])
				const background = requireValue(pairing.colors[1])
				const colors = [false, true].map((mappedValue) => {
					const back = mappedValue
						? evaluateTokenOrigin(background.row.origin, mapped)
						: background.row.lifted
					const front = mappedValue
						? evaluateTokenOrigin(foreground.row.origin, mapped)
						: foreground.row.lifted
					const channels = readTokenChannels(back)
					const opaque = encodeTokenHex(
						readTokenChannels(front).map(
							(channel, index) =>
								channel * foreground.alpha + requireValue(channels[index]) * (1 - foreground.alpha),
						),
					)
					return { back, front, ratio: contrastRatio(back, opaque) }
				})
				const original = requireValue(colors[0])
				const tuned = requireValue(colors[1])
				if (
					!TOKEN_EXEMPTIONS.includes(pairing.id) &&
					tuned.ratio < computePairingFloor(pairing.group, original.ratio)
				)
					failures.push('Pairing floor: ' + pairing.id)
				if (
					foreground.alpha === 1 &&
					['#ffffff', '#000000'].includes(foreground.row.lifted) &&
					encodeTokenHex(readTokenChannels(contrastColor(tuned.back))) !== tuned.front
				)
					failures.push('Identity text row: ' + pairing.id + ' / ' + pairing.fg.join(' / '))
			}
			return failures
		})
		expect(readings[0]).toEqual([])
		expect(readings[1]).toContain(
			'Identity text row: btn-primary@blue / .btn-primary / --bs-btn-color',
		)
		console.info('Identity control', readings[1])
		const eligible = new Map<string, string[]>()
		for (const [index, candidate] of candidates.entries()) {
			if (requireValue(readings[index + 2]).length === 0)
				eligible.set(candidate.base.token, [
					...(eligible.get(candidate.base.token) ?? []),
					candidate.step.name,
				])
		}
		const measurements = compileString(
			"@use 'sass:color';" +
				candidates
					.map(
						({ base, step }, index) =>
							`a { --distance-${index}: #{color.channel(color.to-space(${base.lifted}, oklab), 'lightness')} #{color.channel(color.to-space(${base.lifted}, oklab), 'a')} #{color.channel(color.to-space(${base.lifted}, oklab), 'b')} #{color.channel(color.to-space(${step.raw}, oklab), 'lightness')} #{color.channel(color.to-space(${step.raw}, oklab), 'a')} #{color.channel(color.to-space(${step.raw}, oklab), 'b')}; }`,
					)
					.join('\n'),
		).css
		const distances = new Map<string, number>()
		parse(measurements).walkDecls((declaration) => {
			const candidate = requireValue(
				candidates[Number(declaration.prop.replace('--distance-', ''))],
			)
			const channels = declaration.value.split(/\s+/u).map(Number.parseFloat)
			expect(declaration.value.split(/\s+/u)[0]).toMatch(/%$/u)
			expect(declaration.value.split(/\s+/u)[3]).toMatch(/%$/u)
			distances.set(
				candidate.step.name,
				Math.hypot(
					(requireValue(channels[0]) - requireValue(channels[3])) / 100,
					requireValue(channels[1]) - requireValue(channels[4]),
					requireValue(channels[2]) - requireValue(channels[5]),
				),
			)
			console.info('Palette candidate distance', {
				base: candidate.base.token,
				step: candidate.step.name,
				distance: distances.get(candidate.step.name),
			})
		})
		for (const [token, distance] of [
			['--color-blue-600', 0.038],
			['--color-indigo-600', 0.052],
			['--color-purple-800', 0.077],
			['--color-orange-400', 0.027],
		] as const)
			expect({
				['Verdict OKLab distance: ' + token]: Number(requireValue(distances.get(token)).toFixed(3)),
			}).toEqual({ ['Verdict OKLab distance: ' + token]: distance })
		for (const [selected, steps] of eligible) {
			const nearest = steps.toSorted(
				(first, second) => requireValue(distances.get(first)) - requireValue(distances.get(second)),
			)[0]
			expect({ ['Nearest eligible same-family step: ' + selected]: nearest }).toEqual({
				['Nearest eligible same-family step: ' + selected]: selected,
			})
		}
	})

	it('spells every swatch form and returns the Bootstrap literal under an empty palette', () => {
		const forms = [
			'#123',
			'#112233',
			'rgb(17, 34, 51)',
			'rgba(17, 34, 51, 0.75)',
			'RGBA(17, 34, 51, var(--bs-link-opacity, 1))',
			'17, 34, 51',
			'%23123',
			'%23112233',
			'rgba%2817, 34, 51, 0.75%29',
		]
		const mapped = [
			'#123456',
			'#123456',
			'rgb(18, 52, 86)',
			'rgba(18, 52, 86, 0.75)',
			'RGBA(18, 52, 86, var(--bs-link-opacity, 1))',
			'18, 52, 86',
			'%23123456',
			'%23123456',
			'rgba%2818, 52, 86, 0.75%29',
		]
		const input = forms
			.map((literal, index) => `--form-${index}: #{mixins.swatch('${literal}')};`)
			.join('\n')
		for (const [configuration, expected] of [
			['()', forms],
			["('#112233': '#123456')", mapped],
			["('#112233': '#112233')", forms],
		] as const) {
			const css = compileString(
				`@use 'src/bootstrap/mixins' with ($palette: ${configuration}); a { ${input} --uri: url("data:image/svg+xml,<svg fill='#{mixins.swatch('%23123')}'/>"); }`,
				{ loadPaths: ['.'] },
			).css
			for (const [index, value] of expected.entries())
				expect(css).toContain(`--form-${index}: ${value};`)
			expect(css).toContain("fill='" + requireValue(expected[6]) + "'")
			expect(css).not.toContain('rgb(86, 52, 18)')
		}
		const reversed = compileString(
			`@use 'src/bootstrap/mixins' with ($palette: ('#112233': '#563412')); a { ${input} }`,
			{ loadPaths: ['.'] },
		).css
		expect(reversed).toContain('--form-2: rgb(86, 52, 18);')
		expect(mapped.every((value, index) => reversed.includes(`--form-${index}: ${value};`))).toBe(
			false,
		)
		const context = compileString(
			"@use 'src/bootstrap/mixins' with ($palette: ('#dee2e6': '#d1d5dc', '#dee2e6@dark': '#e5e7eb')); a { --light: #{mixins.swatch('#dee2e6')}; --dark: #{mixins.swatch('222, 226, 230', dark)}; --fallback: #{mixins.swatch('#dee2e6', other)}; }",
			{ loadPaths: ['.'] },
		).css
		expect(context).toContain('--light: #d1d5dc;')
		expect(context).toContain('--dark: 229, 231, 235;')
		expect(context).toContain('--fallback: #d1d5dc;')
		expect(() =>
			compileString(
				"@use 'src/bootstrap/mixins' with ($palette: ('#112233': '#123456')); a { color: mixins.swatch('#abcdef'); }",
				{ loadPaths: ['.'] },
			),
		).toThrow('The palette carries no key #abcdef')
	})

	it('returns the literal under an empty scale and the row under a set scale, and refuses a missing role', () => {
		const literal = compileString(
			"@use 'src/bootstrap/mixins'; a { --width: #{mixins.measure('breakpoint-sm', '576px')}; width: mixins.measure('breakpoint-sm', 576px); }",
			{ loadPaths: ['.'] },
		).css
		const mapped = compileString(
			"@use 'src/bootstrap/mixins' with ($scale: ('breakpoint-sm': '40rem')); a { --width: #{mixins.measure('breakpoint-sm', '576px')}; width: mixins.measure('breakpoint-sm', 576px); }",
			{ loadPaths: ['.'] },
		).css
		expect(literal).toContain('--width: 576px;')
		expect(mapped).toContain('--width: 40rem;')
		expect(mapped).toContain('  width: 40rem;')
		expect(mapped).not.toContain('576px')
		expect(() =>
			compileString(
				"@use 'src/bootstrap/mixins' with ($scale: ('breakpoint-sm': '40rem')); a { --width: #{mixins.measure('breakpoint-md', '768px')}; }",
				{ loadPaths: ['.'] },
			),
		).toThrow('The scale carries no role breakpoint-md')
	})

	it('keeps the Bootstrap digest under empty switches and changes it under a palette that changes one row', () => {
		const built = readFileSync(BOOTSTRAP_SHEET_PATH, 'utf8')
		const record = readTokenRecord(
			JSON.parse(readFileSync('tests/fixtures/tailwindcss/tokens.json', 'utf8')),
		)
		expect(createHash('sha256').update(built).digest('hex')).toBe(
			'7932f7a573bbacf39037481c0e0bbc94a0de59c029b4d494fd1956f301c6d49f',
		)
		const scratch = createScratch()
		try {
			cpSync('src/bootstrap', scratch.ensure('bootstrap'), { recursive: true })
			const palette = record.palette
				.map(
					(row) =>
						`'${row.lifted}${row.context ? '@' + row.context : ''}': '${row.lifted === '#0d6efd' ? '#155dfc' : row.lifted}'`,
				)
				.join(', ')
			const entry = scratch.write(
				'control.scss',
				`@use 'bootstrap/tokens' with ($palette: (${palette})); @use 'bootstrap';`,
			)
			const changed = compile(entry).css
			const baseline = compile('src/bootstrap/index.scss').css
			expect(changed).toContain('#155dfc')
			expect(createHash('sha256').update(changed).digest('hex')).not.toBe(
				createHash('sha256').update(baseline).digest('hex'),
			)
			expect(roundTrip(compile('src/bootstrap/index.scss').css)).toBe(roundTrip(built))
		} finally {
			scratch.destroy()
		}
	})

	it('preserves prefixed declarations and keyframes through the token map in shared rules', () => {
		const lifted = readFileSync('dist/src/bootstrap/index.css', 'utf8')
		const tuned = readFileSync('dist/src/tailwindcss/index.css', 'utf8')
		const record = readTokenRecord(
			JSON.parse(readFileSync('tests/fixtures/tailwindcss/tokens.json', 'utf8')),
		)
		const fallback = tuned.replace('position: -webkit-sticky;', '')
		const rotation = tuned.replace('rotate(360deg)', 'rotate(180deg)')
		let spacerPrefixes = 0
		const readings = [lifted, tuned, fallback, rotation].map((text, index) => {
			const root = parse(text)
			root.walkDecls((declaration) => {
				let value = declaration.value
				for (const occurrence of [...collectTokenColors(value)].reverse()) {
					const color =
						index === 0
							? requireValue(
									record.palette.find(
										(row) => row.lifted === occurrence.lifted && row.context === undefined,
									),
									'Unrecorded token: ' + occurrence.literal,
								).light
							: occurrence.lifted
					const replacement = occurrence.literal.startsWith('%23')
						? color.replace('#', '%23')
						: occurrence.literal.startsWith('#')
							? color
							: readTokenChannels(color).join(', ')
					value =
						value.slice(0, occurrence.offset) +
						replacement +
						value.slice(occurrence.offset + occurrence.literal.length)
				}
				if (
					index === 0 &&
					declaration.prop === '-moz-column-gap' &&
					declaration.parent?.type === 'rule'
				) {
					const match = /^\.column-gap(?:-(?:sm|md|lg|xl|xxl))?-([345])$/u.exec(
						declaration.parent.selector,
					)
					if (match) {
						const spacer = requireValue(
							record.scale.find(
								(row) => row.role === 'spacer-' + match[1] && row.literal === value,
							),
							'Unrecorded spacer prefix: ' + declaration.parent.selector + ': ' + value,
						)
						value = spacer.value
						spacerPrefixes += 1
					}
				}
				declaration.value = value
			})
			const rules = new Map<string, string[]>()
			let count = 0
			root.walkRules((rule) => {
				const context: string[] = []
				for (
					let parent = rule.parent;
					parent;
					parent = parent.type === 'root' ? undefined : parent.parent
				) {
					if (parent.type === 'atrule' && parent.name !== 'layer')
						context.unshift('@' + parent.name + ' ' + parent.params)
				}
				if (context.some((entry) => /keyframes /u.test(entry))) return
				count += 1
				const key = JSON.stringify([context, rule.selector.replace(/\s+/gu, ' ')])
				const declarations = rules.get(key) ?? []
				for (const declaration of rule.nodes) {
					if (
						declaration.type === 'decl' &&
						/-(webkit|moz|ms)-/u.test(declaration.prop + ':' + declaration.value)
					)
						declarations.push(
							JSON.stringify([declaration.prop, declaration.value, Boolean(declaration.important)]),
						)
				}
				rules.set(key, declarations.sort())
			})
			const animations: string[] = []
			root.walkAtRules(/keyframes$/u, (animation) => {
				const context: string[] = []
				for (
					let parent = animation.parent;
					parent;
					parent = parent.type === 'root' ? undefined : parent.parent
				) {
					if (parent.type === 'atrule' && parent.name !== 'layer')
						context.unshift('@' + parent.name + ' ' + parent.params)
				}
				animations.push(
					JSON.stringify([
						context,
						animation.name,
						animation.params,
						animation.nodes
							?.filter((frame) => frame.type === 'rule')
							.map((frame) => [
								frame.selector,
								frame.nodes
									.filter((declaration) => declaration.type === 'decl')
									.map((declaration) => [
										declaration.prop,
										declaration.value,
										Boolean(declaration.important),
									]),
							]),
					]),
				)
			})
			return { rules, animations, count }
		})
		const original = requireValue(readings[0])
		const adopted = requireValue(readings[1])
		expect(spacerPrefixes).toBe(18)
		// Withheld, copied, and restored selectors have no counterpart; layers can move.
		const shared = [...original.rules.keys()].filter((key) => adopted.rules.has(key))
		expect(shared.length).toBeGreaterThan(0)
		expect(original.animations.length).toBeGreaterThan(0)
		console.info(
			'Node derivation counts',
			JSON.stringify({
				lifted: original.count,
				tuned: adopted.count,
				shared: shared.length,
				prefixed: shared.filter((key) => requireValue(original.rules.get(key)).length > 0).length,
				keyframes: original.animations.length,
				spacerPrefixes,
			}),
		)
		const expected = shared.map((key) => [key, original.rules.get(key)])
		expect(shared.map((key) => [key, adopted.rules.get(key)])).toEqual(expected)
		expect(adopted.animations).toEqual(original.animations)
		expect(fallback).not.toBe(tuned)
		expect(rotation).not.toBe(tuned)
		expect(shared.map((key) => [key, requireValue(readings[2]).rules.get(key)])).not.toEqual(
			expected,
		)
		expect(requireValue(readings[3]).animations).not.toEqual(original.animations)
	})

	it('pins the curation table and shared literals to their sources with planted and removed controls', () => {
		const configuration = readFileSync('src/tailwindcss/_tokens.scss', 'utf8')
		const rows = readCuration(guide)
		const curation = requireValue(/\$curated:\s*\(([\s\S]*?)\);/u.exec(configuration)?.[1])
		const names = [...curation.matchAll(/'([^']+)'/gu)].map((match) => match[1])
		const reboot = rows.filter((row) => row.form === 'reboot').map((row) => row.selector)
		expect(reboot).toEqual(names)
		expect(names).toHaveLength(75)
		expect([...names, 'planted']).not.toEqual(reboot)
		expect(reboot.slice(1)).not.toEqual(names)
		expect([...reboot, 'planted']).not.toEqual(names)

		const unscoped = requireValue(/\$unscoped:\s*\(([\s\S]*?)\n\);/u.exec(configuration)?.[1])
		const tags = [...unscoped.matchAll(/'([^']+)':\s*true/gu)].map((match) => match[1])
		expect(tags).toEqual(['a'])
		expect(guide).toContain('| unscoped | `a` |')
		expect(guide).toContain('`$unscoped`')
		const defaults = requireValue(/\$restored:\s*\(([\s\S]*?)\n\);/u.exec(configuration)?.[1])
		const restored = [...defaults.matchAll(/'([^']+)':\s*\(\s*([a-z,\s-]+)\)/gu)].map((match) => ({
			selector: match[1],
			longhands: requireValue(match[2])
				.split(',')
				.map((value) => value.trim())
				.filter(Boolean),
		}))
		const restores = rows
			.filter((row) => row.form === 'restore')
			.map(({ selector, longhands }) => ({ selector, longhands }))
		expect(restores).toEqual(restored)
		expect(restored).toHaveLength(11)
		const reverted = requireValue(/\$reverted:\s*\(([\s\S]*?)\n\);/u.exec(configuration)?.[1])
		const namesInBase = ['', 'sm-', 'md-', 'lg-', 'xl-', 'xxl-'].flatMap((infix) =>
			['contain', 'cover', 'fill', 'none', 'scale'].map((fit) => `.object-fit-${infix}${fit}`),
		)
		expect(
			[...reverted.matchAll(/'([^']+)':\s*\(\s*([a-z,\s-]+)\)/gu)].map((match) => ({
				selector: match[1],
				longhands: requireValue(match[2])
					.split(',')
					.map((value) => value.trim())
					.filter(Boolean),
			})),
		).toEqual([
			{
				selector: `:is(img, video):is(${namesInBase.join(', ')})`,
				longhands: ['display', 'max-width', 'height'],
			},
		])
		expect(guide).toContain('`$reverted` map')
		expect(guide).toContain('`revert` mixin')
		expect(restored.slice(1)).not.toEqual(restores)
		expect(restores.slice(1)).not.toEqual(restored)
		expect([...restores, { selector: 'div:where(.planted)', longhands: ['display'] }]).not.toEqual(
			restored,
		)
		const scoped = requireValue(/\$scoped:\s*\(([\s\S]*?)\n\);/u.exec(configuration)?.[1])
		const selectors = [...scoped.matchAll(/'([^']+)':\s*\(([^)]+)\)/gu)].flatMap((match) =>
			[...requireValue(match[2]).matchAll(/'([^']+)'/gu)].map(
				(tag) => `:where(.${requireValue(match[1])}) ${requireValue(tag[1])}`,
			),
		)
		const documented = rows.filter((row) => row.form === 'scoped').map((row) => row.selector)
		expect(selectors).toEqual(documented)
		expect(selectors).toHaveLength(7)
		expect(rows).toHaveLength(93)
		expect(selectors.slice(1)).not.toEqual(documented)
		expect([...selectors, ':where(.table) caption']).not.toEqual(documented)
		expect(documented.slice(1)).not.toEqual(selectors)
		expect([...documented, ':where(.table) caption']).not.toEqual(selectors)
		expect(names.slice(1)).not.toEqual(
			rows.filter((row) => row.form === 'reboot').map((row) => row.selector),
		)
		expect([...restored, { selector: 'div:where(.planted)', longhands: ['display'] }]).not.toEqual(
			rows
				.filter((row) => row.form === 'restore')
				.map(({ selector, longhands }) => ({ selector, longhands })),
		)
		const shared = [
			...requireValue(/\$withhold:\s*\(([\s\S]*?)\);/u.exec(configuration)?.[1]).matchAll(
				/'([^']+)'/gu,
			),
		].map((match) => match[1])
		const comparison: unknown = JSON.parse(
			readFileSync('tests/fixtures/tailwindcss/comparison.json', 'utf8'),
		)
		const record = requireValue(isComparisonRecord(comparison) ? comparison : undefined)
		const utilities = new Set(
			collectLeaves(CLASS_NAMES.bootstrap.utilities).map(([, name]) => name),
		)
		expect(shared).toEqual(
			record.shared
				.filter(
					(name) =>
						utilities.has(name) &&
						!/^(?:[wh]-(?:25|50|75|100)|(?:top|bottom|start|end)-(?:50|100))$/u.test(name),
				)
				.sort(),
		)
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

	it('pins the tuned-sheet statement sequence to the measured syntactic rewrites', async () => {
		const sheet = readFileSync(TAILWIND_SHEET_PATH, 'utf8')
		const record = readRecipe()
		// Rewrite 1 joins adjacent identical selectors without dropping either declaration list.
		// Rewrite 2 writes empty bootstrap blocks as statements; rewrite 3 consumes the source directive.
		// Rewrite 4 writes the empty reset block as a statement.
		// Rewrites 5 and 6 join adjacent identical bootstrap and media blocks without moving their contents.
		expect(sheet.match(/@source not inline\("[^"]+"\);/gu)).toHaveLength(1)
		const counts = new Map<string, number>()
		const expected = sheet
			.replace('/*$vite$:1*/', '')
			.replace(/@source not inline\("[^"]+"\);/u, '')
			.replace(/@layer (bootstrap|reset)\s*\{\s*\}/gu, (_, name: string) => {
				counts.set(`empty ${name}`, (counts.get(`empty ${name}`) ?? 0) + 1)
				return `@layer ${name};`
			})
		const lines = expected.split('\n')
		const stack: string[] = []
		const rewritten: string[] = []
		// The built Sass text places every closing block delimiter on its own indented line.
		for (let index = 0; index < lines.length; index += 1) {
			const line = requireValue(lines[index])
			if (line.trim() === '}' && stack.at(-1) === lines[index + 1]) {
				const header = requireValue(stack.at(-1)).trim()
				counts.set(header, (counts.get(header) ?? 0) + 1)
				index += 1
				continue
			}
			if (line.endsWith(' {')) stack.push(line)
			if (line.trim() === '}') stack.pop()
			rewritten.push(line)
		}
		expect(stack).toEqual([])
		expect([...counts]).toEqual([
			['empty reset', 1],
			['empty bootstrap', 231],
			['@layer bootstrap {', 48],
			[':where(.table) th {', 1],
			['.dropstart .dropdown-toggle::after {', 1],
			['@media (min-width: 40rem) {', 175],
			['@media (min-width: 48rem) {', 175],
			['@media (min-width: 64rem) {', 175],
			['@media (min-width: 80rem) {', 175],
			['@media (min-width: 96rem) {', 175],
			['@media (min-width: 1200px) {', 3],
			['@media print {', 10],
		])
		const normalized = roundTrip(rewritten.join('\n'))
		expect(normalized).toContain(
			'.dropstart .dropdown-toggle::after{display:inline-block;margin-left:.255em;vertical-align:.255em;content:"";display:none}',
		)
		const scratch = createScratch({ parent: resolve(WORKSPACE_ROOT, 'tmp') })
		try {
			const control = scratch.write(
				'sheet.css',
				sheet + '\n@layer bootstrap { .planted { color: red } }',
			)
			const outputs = [
				await compileRecipe(RECIPE_INPUT, record.candidates),
				await compileRecipe(RECIPE_INPUT, record.candidates, control),
			].map((css) => {
				const start = css.indexOf(
					LAYER_STATEMENT,
					css.indexOf(LAYER_STATEMENT) + LAYER_STATEMENT.length,
				)
				const end = css.indexOf('@property ', start)
				expect(start).toBeGreaterThan(0)
				expect(end).toBeGreaterThan(start)
				expect(css).not.toContain('@source')
				return roundTrip(css.slice(start, end))
			})
			const actual = requireValue(outputs[0])
			expect(collectStatements(actual)).toHaveLength(8646)
			expect(collectStatements(actual)).toEqual(collectStatements(normalized))
			expect(actual.replace(/\/\*[\s\S]*?\*\//gu, '')).toBe(
				normalized.replace(/\/\*[\s\S]*?\*\//gu, ''),
			)
			expect(collectStatements(requireValue(outputs[1]))).not.toEqual(collectStatements(normalized))
		} finally {
			scratch.destroy()
		}
	})
	it('pins the exclusion to the registry minus shared utilities after the Bootstrap tokens', () => {
		const source = readFileSync(resolve(WORKSPACE_ROOT, 'src/tailwindcss/_tokens.scss'), 'utf8')
		const sheet = readFileSync(TAILWIND_SHEET_PATH, 'utf8')
		const utilities = new Set(
			collectLeaves(CLASS_NAMES.bootstrap.utilities).map(([, name]) => name),
		)
		const shared = readComparison().shared.filter((name) => utilities.has(name))
		expect(shared).toHaveLength(192)
		const names = collectLeaves(CLASS_NAMES.bootstrap)
			.map(([, name]) => name)
			.filter((name) => !shared.includes(name))
			.sort()
		expect(names).toHaveLength(1833)
		const expected = '@source not inline("' + names.join(' ') + '");'
		const configuration = requireValue(
			/@use '\.\.\/bootstrap\/tokens' with \([\s\S]*?\);/u.exec(source)?.[0],
		)
		expect(source.slice(source.indexOf(configuration) + configuration.length).trim()).toBe(expected)
		const outcomes = [
			sheet,
			sheet.replace(expected, '').replace(LAYER_STATEMENT, LAYER_STATEMENT + '\n' + expected),
			sheet.replace(expected, '@source not inline("' + names.slice(1).join(' ') + '");'),
		].map((text) => {
			const statements = collectStatements(stripCharset(text))
			try {
				expect(statements[0]).toBe(LAYER_STATEMENT)
				expect(statements.filter((statement) => statement.startsWith('@source'))).toEqual([
					expected,
				])
				const position = text.indexOf(expected)
				expect(position).toBeGreaterThan(text.indexOf(':root'))
				expect(text.slice(0, position).trimEnd()).toMatch(/\}\s*\}$/u)
				expect(statements[statements.indexOf(expected) + 1]).toBe('@layer reset {')
				return undefined
			} catch (error) {
				return String(error)
			}
		})
		expect(outcomes[0]).toBeUndefined()
		expect(outcomes[1]).toContain('to be greater than')
		expect(outcomes[2]).toContain('to deeply equal')
		console.info('Exclusion order control', outcomes[1])
		console.info(
			'Exclusion name control: expected',
			names.length,
			'received',
			names.slice(1).length,
		)
		expect(Buffer.byteLength(expected)).toBe(23585)
	})
	it('excludes Bootstrap candidates while retaining px-8 and rejects a stripped exclusion', async () => {
		const record = readRecipe()
		const registry = new Set(collectLeaves(CLASS_NAMES.bootstrap).map(([, name]) => name))
		const utilities = new Set(
			collectLeaves(CLASS_NAMES.bootstrap.utilities).map(([, name]) => name),
		)
		const shared = readComparison()
			.shared.filter((name) => utilities.has(name))
			.sort()
		const names = collectUtilityClasses(await compileRecipe(RECIPE_INPUT, record.candidates))
		expect(names.filter((name) => registry.has(name))).toEqual(shared)
		expect(names).toContain('mt-3')
		expect(
			names.filter((name) =>
				[
					'collapse',
					'container',
					'table',
					'col-auto',
					'caption-top',
					...Array.from({ length: 12 }, (_, index) => 'col-' + (index + 1)),
				].includes(name),
			),
		).toEqual([])
		expect(names).toContain('px-8')
		const scratch = createScratch({ parent: resolve(WORKSPACE_ROOT, 'tmp') })
		try {
			const sheet = scratch.write(
				'sheet.css',
				readFileSync(TAILWIND_SHEET_PATH, 'utf8').replace(/@source not inline\("[^"]+"\);/u, ''),
			)
			const control = collectUtilityClasses(
				await compileRecipe(RECIPE_INPUT, record.candidates, sheet),
			).filter((name) => registry.has(name))
			expect(control).not.toEqual([])
			expect(control).toContain('collapse')
		} finally {
			scratch.destroy()
		}
	})
	it('excludes theme-generated and user-defined Bootstrap names', async () => {
		const additions = '\n@theme { --color-primary: red; }\n@utility btn { color: red; }'
		const names = ['bg-primary', 'btn', 'px-8']
		const included = collectUtilityClasses(await compileRecipe(RECIPE_INPUT + additions, names))
		const unexcluded = collectUtilityClasses(
			await compileRecipe(
				RECIPE_INPUT.replace("\n@import '@orkestrel/veneer/tailwindcss';", '') + additions,
				names,
			),
		)
		expect(included).toEqual(['px-8'])
		expect(unexcluded).toEqual(['bg-primary', 'btn', 'px-8'])
		expect(unexcluded).not.toEqual(included)
	})
	it('excludes exact candidates while preserving authored selectors and variant and arbitrary names', async () => {
		const css = await compileRecipe(
			RECIPE_INPUT +
				'\n@utility escape { .collapse { margin-top: 99px } }\n@source inline("collapse");',
			['escape', 'collapse', 'md:collapse', 'mt-[1rem]'],
		)
		expect(css).toContain('.escape .collapse {\n    margin-top: 99px;')
		expect(collectUtilityClasses(css)).toEqual(['collapse', 'escape', 'md:collapse', 'mt-[1rem]'])
		const exact = await compileRecipe(RECIPE_INPUT + '\n@source inline("collapse");', ['collapse'])
		expect(collectUtilityClasses(exact)).toEqual([])
		expect(await compileRecipe(RECIPE_INPUT + '\n.evidence { @apply md:collapse; }', [])).toContain(
			'visibility: collapse',
		)
	})
	it('pins the unexcluded Bootstrap census to accepted selector identities in the inventory', async () => {
		const inventory = readTailwindInventory()
		const names = collectLeaves(CLASS_NAMES.bootstrap)
			.map(([, name]) => name)
			.sort()
		const expected = inventory.bootstrap
			.filter(
				({ name, css }) =>
					css !== null && css.length > 0 && collectRecipeClasses(css).includes(name),
			)
			.map(({ name }) => name)
			.sort()
		const css = await compileUnexcluded(names)
		expect(collectRecipeClasses(css)).toEqual(expected)
		expect(collectRecipeClasses(css).filter((name) => name !== 'collapse')).not.toEqual(expected)
	})
	it('refuses apply of an excluded component utility and permits a shared utility', async () => {
		await expect(
			compileRecipe(RECIPE_INPUT + '\n.evidence { @apply collapse; }', []),
		).rejects.toThrow(
			'Cannot apply utility class `collapse` because it has been explicitly disabled: https://tailwindcss.com/docs/detecting-classes-in-source-files#explicitly-excluding-classes',
		)
		expect(await compileRecipe(RECIPE_INPUT + '\n.evidence { @apply mt-3; }', [])).toContain(
			'margin-top:',
		)
	})
	it('places properties before the literal order and Tailwind order and preflight before the tuned sheet', async () => {
		const record = readRecipe()
		const css = await compileRecipe(RECIPE_INPUT, record.candidates)
		const statements = collectStatements(css)
		expect(statements.slice(0, 3)).toEqual([
			'@layer properties;',
			LAYER_STATEMENT,
			'@layer theme, base, components, utilities;',
		])
		const upstream = collectStatements(await compileTailwind("@import 'tailwindcss';", []))
		const preflight = upstream.slice(
			upstream.indexOf('@layer base {') + 1,
			upstream.indexOf('@layer base {') +
				1 +
				collectStatements(readTailwindInventory().preflight).length,
		)
		const base = statements.indexOf('@layer base {')
		expect(statements.slice(base + 1, base + 1 + preflight.length)).toEqual(preflight)
		const tuned = statements.indexOf(LAYER_STATEMENT, 2)
		expect(tuned).toBeGreaterThan(base + preflight.length)
		expect(statements[tuned + 1]).toBe('@layer bootstrap {')
		expect(statements[tuned + 2]).toBe(':root, [data-bs-theme=light] {')
		expect(css).not.toContain('@source')
		const withoutProperties = await compileRecipe(RECIPE_INPUT, ['mt-3', 'px-8'])
		expect(collectStatements(withoutProperties)[0]).not.toBe('@layer properties;')
		const withoutOrder = await compileRecipe(
			RECIPE_INPUT.replace(LAYER_STATEMENT + '\n', ''),
			record.candidates,
		)
		expect(collectStatements(withoutOrder).slice(0, 3)).not.toEqual(statements.slice(0, 3))
		expect(collectStatements(withoutOrder)[1]).toBe('@layer theme, base, components, utilities;')
		const reversed = collectStatements(
			await compileRecipe(
				RECIPE_INPUT.replace(
					"@import 'tailwindcss';\n@import '@orkestrel/veneer/tailwindcss';",
					"@import '@orkestrel/veneer/tailwindcss';\n@import 'tailwindcss';",
				),
				record.candidates,
			),
		)
		expect(reversed.slice(0, 2)).toEqual(statements.slice(0, 2))
		const firstBase = reversed.indexOf('@layer base {')
		const reversedTuned = reversed.indexOf(LAYER_STATEMENT, 2)
		expect(reversedTuned).toBeLessThan(firstBase)
		const restoration = statements.indexOf('@layer base {', base + 1)
		expect(restoration).toBeGreaterThan(tuned)
		expect(reversed.slice(firstBase, firstBase + 5)).toEqual(
			statements.slice(restoration, restoration + 5),
		)
		const reversedPreflight = reversed.indexOf('@layer base {', firstBase + 1)
		expect(reversedPreflight).toBeGreaterThan(firstBase)
		expect(reversed.slice(reversedPreflight + 1, reversedPreflight + 1 + preflight.length)).toEqual(
			preflight,
		)
		expect(reversed[reversedTuned + 1]).toBe('@layer bootstrap {')
	})
	it('pins the recipe record to live compiles, candidate membership, and the built-sheet digest', async () => {
		const record = readRecipe()
		const inventory = readTailwindInventory()
		expect(record.tailwindcss).toEqual({
			version: inventory.version,
			integrity: inventory.integrity,
			digest: inventory.digest,
		})
		expect(record.candidates).toEqual(
			[
				...new Set([
					...collectLeaves(CLASS_NAMES.bootstrap).map(([, name]) => name),
					'px-8',
					'ring',
					'translate-x-1',
					'flex',
					'mt-3',
				]),
			].sort(),
		)
		expect(record.sheet).toBe(
			createHash('sha256').update(readFileSync(TAILWIND_SHEET_PATH)).digest('hex'),
		)
		expect(record.recipe).toBe(await compileRecipe(RECIPE_INPUT, record.candidates))
		expect(record.unexcluded).toBe(await compileUnexcluded(record.candidates))
		expect(record.recipe + '\n.planted { color: red }').not.toBe(
			await compileRecipe(RECIPE_INPUT, record.candidates),
		)
	})
	it('pins the showcase recipe record to live compiles over the registry and the Tailwind specimens', async () => {
		const record = readRecipe('app/browser/recipe.json')
		const inventory = readTailwindInventory()
		const registry = collectLeaves(CLASS_NAMES.bootstrap).map(([, name]) => name)
		expect(record.tailwindcss).toEqual({
			version: inventory.version,
			integrity: inventory.integrity,
			digest: inventory.digest,
		})
		expect(record.sheet).toBe(
			createHash('sha256').update(readFileSync(TAILWIND_SHEET_PATH)).digest('hex'),
		)
		expect(record.candidates).toEqual([...new Set([...registry, ...TAILWIND_CLASSES])].sort())
		const recipe = await compileRecipe(RECIPE_INPUT, record.candidates)
		const unexcluded = await compileUnexcluded(record.candidates)
		expect(record.recipe).toBe(recipe)
		expect(record.unexcluded).toBe(unexcluded)
		const utilities = new Set(
			collectLeaves(CLASS_NAMES.bootstrap.utilities).map(([, name]) => name),
		)
		const shared = readComparison().shared.filter(
			(name) => utilities.has(name) && record.candidates.includes(name),
		)
		expect(collectUtilityClasses(record.recipe)).toEqual(
			[...new Set([...TAILWIND_CLASSES, ...shared])].sort(),
		)
		expect(collectRecipeClasses(record.unexcluded)).toEqual(
			expect.arrayContaining(['collapse', 'container', 'mt-3']),
		)
		expect(record.recipe + '\n.planted { color: red }').not.toBe(recipe)
		expect(record.unexcluded + '\n.planted { color: red }').not.toBe(unexcluded)
	})
})

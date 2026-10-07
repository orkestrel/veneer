import { createHash } from 'node:crypto'
import { cpSync, globSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { requireValue } from '@orkestrel/test'
import { createScratch } from '@orkestrel/test/server'
import { compileString } from 'sass'
import { describe, expect, it } from 'vitest'
import {
	LAYER_STATEMENT,
	stripCharset,
	collectInventoryRules,
	collectPriorityCollisions,
	collectFallbackGroups,
	isSassPassRecord,
	scanEngineEvidence,
	scanStyleLoads,
} from './setup.js'
import {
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
	readStyleSources,
} from './setupServer.js'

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

describe('Bootstrap token switches', () => {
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

	it('refuses the reset switch without layered output', () => {
		expect(() =>
			compileString("@use 'src/bootstrap/tokens' with ($reset: true, $layered: false);", {
				loadPaths: ['.'],
			}),
		).toThrow('The reset switch requires layered output')
	})
})

describe('styles face boundaries', () => {
	it('refuses every Sass load between styles faces', () => {
		expect(
			scanStyleLoads(readStyleSources()).map(
				(load) => `${load.file}:${load.line} ${load.statement} -> ${load.target}`,
			),
		).toEqual([])
	})
})

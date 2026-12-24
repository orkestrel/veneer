import { createHash } from 'node:crypto'
import { cpSync, globSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, relative, resolve } from 'node:path'
import { createRecorder, requireValue } from '@orkestrel/test'
import { createScratch } from '@orkestrel/test/server'
import { compileString } from 'sass'
import { describe, expect, it } from 'vitest'
import { viteSingleFile } from 'vite-plugin-singlefile'
import maps from './fixtures/bootstrap/maps.json'
import modules from './fixtures/styles/modules.json'
import meter from './fixtures/styles/meter.json'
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
	readSheet,
	BOOTSTRAP_BUILD_SCRIPT,
	BOOTSTRAP_SHEET_PATH,
	WORKSPACE_ROOT,
	compileContrastProbe,
	compileEntry,
	compilePublicSass,
	compileSass,
	compileSassAs,
	compileStepProbe,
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

describe('public Sass modules', () => {
	it('configures unlayered utilities through the public Bootstrap sheet entry', () => {
		const compiled = compilePublicSass(`
			@use 'pkg:@orkestrel/veneer/bootstrap/scss' with ($layered: false);
		`)
		expect(compiled).toContain('.d-flex {')
		expect(compiled).toContain('display: flex !important;')
		expect(/@layer\s/u.test(compiled)).toBe(false)
	})

	it('emits drag rules once through the public sheet entry alone', () => {
		const compiled = compilePublicSass(`
			@use 'pkg:@orkestrel/veneer/styles/scss';
		`)
		expect(compiled.match(/\[data-vn-drag\] \{/gu)).toHaveLength(1)
	})

	it('orders layers through the sheet entry before an emission route opens its block', () => {
		const standalone = compilePublicSass(
			`@use 'pkg:@orkestrel/veneer/styles/scss/composables/drag';`,
		)
		expect(standalone).toContain('@layer composables {')
		expect(standalone).toContain('[data-vn-drag] {')
		expect(/@layer\s+[^{};]+;/u.test(standalone)).toBe(false)
		const composed = compilePublicSass(`
			@use 'pkg:@orkestrel/veneer/styles/scss';
			@use 'pkg:@orkestrel/veneer/styles/scss/composables/drag';
		`)
		expect(composed).toContain('[data-vn-drag] {')
		expect(composed.indexOf(LAYER_STATEMENT)).toBeGreaterThanOrEqual(0)
		expect(composed.indexOf('@layer composables {')).toBeGreaterThan(
			composed.indexOf(LAYER_STATEMENT),
		)
	})

	it.each(modules)(
		'publishes the exact members and target of $route',
		({ route, target, functions, mixins, variables }) => {
			const manifest: unknown = JSON.parse(
				readFileSync(resolve(WORKSPACE_ROOT, 'package.json'), 'utf8'),
			)
			if (typeof manifest !== 'object' || manifest === null || !('exports' in manifest))
				throw new Error('Expected package exports')
			const exports = manifest.exports
			if (typeof exports !== 'object' || exports === null) throw new Error('Expected export routes')
			const entry: unknown = Reflect.get(exports, `./${route}`)
			expect(entry).toEqual({ sass: `./${target}`, default: `./${target}` })
			if (typeof entry !== 'object' || entry === null) throw new Error('Expected Sass conditions')
			expect(Object.keys(entry)).toEqual(['sass', 'default'])
			const compiled = compilePublicSass(`
			@use 'sass:meta';
			@use 'sass:map';
			@use 'pkg:@orkestrel/veneer/${route}' as surface;
			.inventory {
				--functions: #{meta.inspect(map.keys(meta.module-functions('surface')))};
				--mixins: #{meta.inspect(map.keys(meta.module-mixins('surface')))};
				--variables: #{meta.inspect(map.keys(meta.module-variables('surface')))};
			}
		`)
			for (const [category, names] of Object.entries({ functions, mixins, variables })) {
				const value = requireValue(new RegExp(`--${category}: ([^;]+);`, 'u').exec(compiled)?.[1])
				expect(Array.from(value.matchAll(/"([^"]+)"/gu), (match) => match[1]).sort()).toEqual(
					[...names].sort(),
				)
			}
		},
	)

	it.each(modules.filter(({ emits }) => !emits))('emits no CSS from $route', ({ route }) => {
		expect(compilePublicSass(`@use 'pkg:@orkestrel/veneer/${route}';`)).toBe('')
	})

	it.each(modules.filter(({ emits }) => emits))(
		'retains the CSS emitted by $route',
		({ route, target }) => {
			const expected = compileSass(target)
			expect(expected.length).toBeGreaterThan(0)
			expect(compilePublicSass(`@use 'pkg:@orkestrel/veneer/${route}';`)).toBe(expected)
		},
	)

	it('executes public color, map, and transition callables', () => {
		const compiled = compilePublicSass(`
			@use 'pkg:@orkestrel/veneer/styles/scss/mixins' as veneer;
			.probe {
				color: veneer.pick-ink(#fff, (#fff, #000));
				background: veneer.pick-ink(#777, (#888, #999));
				width: veneer.require-key((width: 2px), width, 'geometry');
				--channels: #{veneer.channels(#123456)};
				--ratio: #{veneer.contrast-ratio(#000, #fff)};
				--solid: #{veneer.meter-fill(success, true)};
				--emphasis: #{veneer.meter-fill(warning, false)};
				@include veneer.transition(opacity 0.2s ease);
			}
		`)
		expect(roundTrip(compiled)).toBe(
			roundTrip(`
			.probe { color: #000; background: #999; width: 2px; --channels: 18, 52, 86; --ratio: 21; --solid: var(--bs-success); --emphasis: var(--bs-warning-text-emphasis); transition: opacity 0.2s ease; }
			@media (prefers-reduced-motion: reduce) { .probe { transition: none; } }
		`),
		)
	})

	it('reports the public require-key missing-key error', () => {
		expect(() =>
			compilePublicSass(`
			@use 'pkg:@orkestrel/veneer/styles/scss/mixins' as veneer;
			.probe { width: veneer.require-key((width: 2px), height, 'geometry'); }
		`),
		).toThrow('geometry holds no height key')
	})

	it('executes the public recreation emitters with the configured switch', () => {
		const compiled = compilePublicSass(`
			@use 'pkg:@orkestrel/veneer/bootstrap/scss/mixins' as bootstrap with ($layered: false);
			@include bootstrap.reboot { .reset { margin: 0; } }
			@include bootstrap.layer { .normal { display: block; } }
			@include bootstrap.utility((property: display, values: (flex: flex)));
			.important { @include bootstrap.unlayer(((color red),)); }
		`)
		expect(roundTrip(compiled)).toBe(
			roundTrip(
				'.reset { margin: 0; } .normal { display: block; } .display-flex { display: flex !important; } .important { color: red !important; }',
			),
		)
	})

	it('preserves the complete meter output through the public mixins', () => {
		expect(compileSass('src/styles/elements/_meter.scss')).toBe(meter)
		const source = readFileSync(resolve(WORKSPACE_ROOT, 'src/styles/elements/_meter.scss'), 'utf8')
		const consumer = source.replace(
			/^@use [^\r\n]+;/u,
			"@use 'pkg:@orkestrel/veneer/styles/scss/mixins' as *;",
		)
		expect(compilePublicSass(consumer)).toBe(meter)
		expect(
			compilePublicSass(
				consumer.replace(
					'--bs-progress-height: var(--bs-body-font-size);',
					'--bs-progress-height: 1px;',
				),
			),
		).not.toBe(meter)
	})
})

describe('single-file dependency compatibility', () => {
	it('inlines matching scripts and styles while preserving excluded assets', async () => {
		const plugin = viteSingleFile({ inlinePattern: ['app-{one,two}.@(js|css)'] })
		if (typeof plugin !== 'object' || plugin === null || !('generateBundle' in plugin))
			throw new Error('Expected a bundle plugin')
		const hook = plugin.generateBundle
		if (typeof hook !== 'function') throw new Error('Expected a generateBundle hook')
		const messages = createRecorder<[string]>()
		const html = {
			source:
				'<script type="module" src="app-one.js"></script><link rel="stylesheet" href="app-two.css"><script src="external.js"></script>',
		}
		const script = { fileName: 'app-one.js', code: 'globalThis.inlineMarker = true;' }
		const style = { fileName: 'app-two.css', source: '.inline-marker { color: red; }' }
		const external = { fileName: 'external.js', code: 'globalThis.externalMarker = true;' }
		const bundle = {
			'index.html': html,
			'app-one.js': script,
			'app-two.css': style,
			'external.js': external,
		}
		await Reflect.apply(hook, { info: messages.handler }, [{}, bundle])
		expect(html.source).toContain('<script type="module">globalThis.inlineMarker = true;</script>')
		expect(html.source).toContain('<style rel="stylesheet">.inline-marker { color: red; }</style>')
		expect(html.source).toContain('<script src="external.js"></script>')
		expect(html.source).not.toContain('globalThis.externalMarker')
		expect(Object.keys(bundle)).toEqual(['index.html', 'external.js'])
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
				scratch.write(
					'bootstrap/components/_type.scss',
					mutated ? source.slice(0, start) + source.slice(end) : source,
				)
				scratch.write(
					'bootstrap/components/_images.scss',
					mutated ? images.replace('@include layer {', '@include layer {\n' + rule) : images,
				)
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

describe('bootstrap maps', () => {
	it('loads alone without emitting CSS and exposes only the pinned maps', () => {
		expect(compileEntry("@use 'src/bootstrap/maps';")).toBe('')
		const compiled = compileEntry(`
			@use 'sass:meta';
			@use 'src/bootstrap/maps';
			.maps { @each $name, $value in meta.module-variables('maps') { --#{$name}: present; } }
		`)
		expect([...compiled.matchAll(/--([\w-]+): present;/gu)].map((match) => match[1])).toEqual(
			Object.keys(maps),
		)
	})

	it.each(Object.entries(maps))('pins the ordered keys and resolved values of $%s', (name, pin) => {
		const compiled = compileEntry(`
			@use 'sass:meta';
			@use 'src/bootstrap/maps';
			.probe {
				@each $key, $value in maps.$${name} {
					--key-#{$key}: #{$value};
					--kind-#{$key}: #{meta.type-of($key)};
				}
			}
		`)
		const entries = [...compiled.matchAll(/--key-([\w-]+): ([^;]+);/gu)]
		expect(entries.map((entry) => entry[1])).toEqual(pin.keys.map(String))
		expect(entries.map((entry) => entry[2])).toEqual(pin.values)
		expect([...compiled.matchAll(/--kind-[\w-]+: ([^;]+);/gu)].map((entry) => entry[1])).toEqual(
			pin.keys.map((key) => typeof key),
		)
		expect(
			compileEntry(
				`@use 'src/bootstrap/maps' with ($${name}: ()); .probe { @each $key, $value in maps.$${name} { --key-#{$key}: #{$value}; } }`,
			),
		).toBe('')
	})

	it('references only custom properties declared on the built sheet root', () => {
		const built = loadSheet(BOOTSTRAP_SHEET_PATH, BOOTSTRAP_BUILD_SCRIPT)
		const statements = collectStatements(built + '\n.component { --bs-component-only: 0; }')
		const openers = statements.flatMap((statement, index) =>
			statement.endsWith('{') ? [index] : [],
		)
		const root = new Set<string>(
			openers
				.map((start, block) => statements.slice(start, openers[block + 1] ?? statements.length))
				.filter(([opener]) => /(?:^|,\s*):root(?:\s*,|\s*\{)/u.test(opener ?? ''))
				.flatMap((block) =>
					block
						.slice(1)
						.filter((statement) => statement.startsWith('--'))
						.map((statement) => statement.split(':')[0] ?? ''),
				),
		)
		expect(root.has('--bs-primary')).toBe(true)
		expect(root.has('--bs-breakpoint-sm')).toBe(true)
		expect(root.has('--bs-component-only')).toBe(false)
		const compiled = compileEntry(`
			@use 'sass:meta';
			@use 'src/bootstrap/maps';
			.probe {
				@each $name, $map in meta.module-variables('maps') {
					@each $key, $value in $map { --#{$name}-#{$key}: #{$value}; }
				}
			}
		`)
		const references = [...compiled.matchAll(/var\((--bs-[\w-]+)\)/gu)]
		expect(references.length).toBeGreaterThan(0)
		for (const reference of references) expect(root.has(requireValue(reference[1]))).toBe(true)
		const scratch = createScratch({ parent: resolve(WORKSPACE_ROOT, 'tmp') })
		try {
			const control = scratch.write(
				'_maps.scss',
				readFileSync(resolve(WORKSPACE_ROOT, 'src/bootstrap/_maps.scss'), 'utf8').replace(
					'var(--bs-primary)',
					'var(--bs-component-only)',
				),
			)
			const changed = compileEntry(
				`@use '${relative(WORKSPACE_ROOT, control).replaceAll('\\', '/')}' as maps; .probe { @each $key, $value in maps.$theme-colors { --#{$key}: #{$value}; } }`,
			)
			expect(
				[...changed.matchAll(/var\((--bs-[\w-]+)\)/gu)].every((match) =>
					root.has(requireValue(match[1])),
				),
			).toBe(false)
		} finally {
			scratch.destroy()
		}
	})

	it('generates a theme declaration for every upstream key through one each loop', () => {
		const compiled = compileEntry(`
			@use 'src/bootstrap/maps';
			.variants { @each $key, $value in maps.$theme-colors { --variant-#{$key}: #{$value}; } }
		`)
		expect(collectStatements(compiled)).toEqual([
			'.variants {',
			...maps['theme-colors'].keys.map(
				(key, index) => `--variant-${key}: ${maps['theme-colors'].values[index]};`,
			),
		])
	})
})

describe('styles color classes', () => {
	it('generates one sortable color rule per theme-color key from the text-emphasis map', () => {
		const compiled = compileEntry("@use 'src/styles/modifiers/drag';")
		const statements = collectStatements(compiled)
		expect(statements.filter((statement) => statement.startsWith('@layer'))).toEqual([
			'@layer modifiers {',
		])
		const rules = statements.flatMap((statement, index) =>
			statement.startsWith('--vn-drag-color:')
				? [
						{
							selectors: requireValue(statements[index - 1])
								.replace(/\s*\{$/u, '')
								.split(',')
								.map((selector) => selector.trim().replace(/\s+/gu, ' ')),
							value: statement,
						},
					]
				: [],
		)
		expect(rules).toEqual(
			maps['theme-colors'].keys.map((key, index) => ({
				selectors: [`[data-vn-drag].drag-${key}`, `[data-vn-drag].drag-${key} > [data-bs-theme]`],
				value: `--vn-drag-color: ${maps['theme-colors-text'].values[index]};`,
			})),
		)
	})

	it('generates exactly a planted key set through @use with, where a hand-listed control emits every key', () => {
		const configuration =
			"@use 'src/bootstrap/maps' with ($theme-colors: ('harbor': var(--planted-harbor), 'meadow': var(--planted-meadow)), $theme-colors-text: ('harbor': var(--planted-harbor-text), 'meadow': var(--planted-meadow-text), 'unused': var(--planted-unused-text)));"
		const compiled = compileEntry(configuration + " @use 'src/styles/modifiers/drag';")
		expect(collectStatements(compiled).filter((statement) => statement.includes('.drag-'))).toEqual(
			[
				'[data-vn-drag].drag-harbor, [data-vn-drag].drag-harbor > [data-bs-theme] {',
				'[data-vn-drag].drag-meadow, [data-vn-drag].drag-meadow > [data-bs-theme] {',
			],
		)
		expect(
			collectStatements(compiled).filter((statement) => statement.startsWith('--vn-drag-color:')),
		).toEqual([
			'--vn-drag-color: var(--planted-harbor-text);',
			'--vn-drag-color: var(--planted-meadow-text);',
		])
		const control = compileEntry(
			configuration +
				" @layer modifiers { @each $key in ('primary', 'secondary', 'success', 'info', 'warning', 'danger', 'light', 'dark') { [data-vn-drag].drag-#{$key} { --vn-drag-color: var(--bs-#{$key}-text-emphasis); } } }",
		)
		expect(collectStatements(control).filter((statement) => statement.includes('.drag-'))).toEqual(
			maps['theme-colors'].keys.map((key) => `[data-vn-drag].drag-${key} {`),
		)
		expect(control).not.toBe(compiled)
	})

	it('refuses a family map that lacks a theme-color key', () => {
		expect(() =>
			compileEntry(
				"@use 'src/bootstrap/maps' with ($theme-colors-text: ('primary': var(--bs-primary-text-emphasis))); @use 'src/styles/modifiers/drag';",
			),
		).toThrow('maps.$theme-colors-text holds no secondary key')
	})

	it('refuses a theme-color key the paint defaults hold no Bootstrap data for', () => {
		expect(() =>
			compileEntry(
				"@use 'src/bootstrap/maps' with ($theme-colors: ('primary': var(--bs-primary), 'harbor': var(--planted-harbor))); @use 'src/styles/variants';",
			),
		).toThrow('variants.$variants holds no harbor key')
		expect(
			compileEntry(
				"@use 'src/bootstrap/maps' with ($theme-colors: ('primary': var(--bs-primary))); @use 'src/styles/defaults';",
			),
		).toContain('--vn-btn-primary-hover-bg: #0b5ed7;')
	})
})

describe('styles paint tokens', () => {
	it('refuses a derived token under its contrast bar and names the token', () => {
		expect(() => compileContrastProbe('#0184bc')).toThrow(
			'--bs-primary-text-emphasis reads 4:1 on #fafafa, under 4.5:1',
		)
		expect(compileContrastProbe('#0177a9')).toContain('--probe: #0177a9;')
	})

	it('steps a hue by the smallest 5% that clears every bar and refuses a hue no step clears', () => {
		expect(compileStepProbe('--bs-primary', '#0184bc', '((#fff 4.5), (#fafafa 4.5))')).toContain(
			'--probe: #0177a9;',
		)
		expect(compileStepProbe('--bs-primary', '#0184bc', '((#fff 4),)')).toContain(
			'--probe: #0184bc;',
		)
		expect(() => compileStepProbe('--bs-primary', '#0184bc', '((#fff 4.5), (#3a3f4b 3))')).toThrow(
			'--bs-primary: no 5% step of #0184bc toward #000 clears its bars',
		)
	})

	it('steps a translucent ink by its composite over each surface and refuses one no step clears', () => {
		expect(
			compileStepProbe(
				'--bs-emphasis-color',
				'#383a42',
				'((#fafafa 4.5), (#f0f0f0 4.5), (#e5e5e5 4.5))',
				'0.65',
			),
		).toContain('--probe: #1f2024;')
		expect(
			compileStepProbe(
				'--bs-emphasis-color',
				'#383a42',
				'((#fafafa 4.5), (#f0f0f0 4.5), (#e5e5e5 4.5))',
				'1',
			),
		).toContain('--probe: #383a42;')
		expect(() =>
			compileStepProbe('--bs-emphasis-color', '#383a42', '((#808080 4.5),)', '0.65'),
		).toThrow('--bs-emphasis-color: no 5% step of #383a42 toward #000 clears its bars')
	})

	it('emits the paint roots from the defaults partial alone, so the themes sheet carries none', () => {
		expect(compileEntry("@use 'src/styles/tokens';").trim()).toBe(LAYER_STATEMENT)
		const styles = compileEntry("@use 'src/styles/tokens'; @use 'src/styles/defaults';")
		expect(styles.startsWith(LAYER_STATEMENT)).toBe(true)
		expect([...styles.matchAll(/:where\(:root\)/gu)]).toHaveLength(1)
		expect([...styles.matchAll(/^\s+--vn-[\w-]+: [^;]+;$/gmu)]).toHaveLength(113)
		const themes = compileEntry("@use 'src/styles/themes';")
		expect(themes.startsWith(LAYER_STATEMENT)).toBe(true)
		expect(themes).not.toContain(':where(:root)')
	})

	it("stops the One Half pack's compile when a palette edit breaks a bar, where the committed palette compiles", () => {
		const path = resolve(WORKSPACE_ROOT, 'src/styles/themes/_one-half.scss')
		const source = readFileSync(path, 'utf8')
		const planted = source.replace("'background': #282c34,", "'background': #3a3f4b,")
		expect(planted).not.toBe(source)
		expect(() => compileSassAs(planted, path)).toThrow('--bs-primary: no 5% step of #61afef')
		expect(compileSassAs(source, path)).toContain(
			"@scope ([data-vn-theme='one-half']) to ([data-vn-theme])",
		)
	})

	it("stops the One Half pack's compile when its light label opacity reads under the bar, where the committed opacity compiles", () => {
		const path = resolve(WORKSPACE_ROOT, 'src/styles/themes/_one-half.scss')
		const source = readFileSync(path, 'utf8')
		const planted = source.replace("'label-opacity': 0.75,", "'label-opacity': 0.65,")
		expect(planted).not.toBe(source)
		expect(() => compileSassAs(planted, path)).toThrow('--vn-form-floating-label-opacity reads')
		expect(compileSassAs(source, path)).toContain('--vn-form-floating-label-opacity: 0.75;')
	})

	it("stops the One Half pack's compile when its light navbar opacity is Bootstrap's 0.65, where the committed 0.74 compiles", () => {
		const path = resolve(WORKSPACE_ROOT, 'src/styles/themes/_one-half.scss')
		const source = readFileSync(path, 'utf8')
		const planted = source.replace("'navbar-opacity': 0.74,", "'navbar-opacity': 0.65,")
		expect(planted).not.toBe(source)
		expect(() => compileSassAs(planted, path)).toThrow('--vn-navbar-opacity reads')
		expect(compileSassAs(source, path)).toContain('--vn-navbar-opacity: 0.74;')
	})

	it("stops the One Half pack's compile when its light carousel opacity is Bootstrap's 0.5, where the committed 0.6 compiles", () => {
		const path = resolve(WORKSPACE_ROOT, 'src/styles/themes/_one-half.scss')
		const source = readFileSync(path, 'utf8')
		const planted = source.replace("'carousel-opacity': 0.6,", "'carousel-opacity': 0.5,")
		expect(planted).not.toBe(source)
		// The guard reads the body before the tertiary surface, so the compile stops at the body's 2.69.
		expect(() => compileSassAs(planted, path)).toThrow(
			'--vn-carousel-opacity reads 2.69:1 on #fafafa, under 3:1',
		)
		expect(compileSassAs(source, path)).toContain('--vn-carousel-opacity: 0.6;')
	})
})

describe('styles face boundaries', () => {
	it('admits only the Bootstrap maps module from styles and reports every other crossing', () => {
		const scratch = createScratch({ parent: resolve(WORKSPACE_ROOT, 'tmp') })
		try {
			scratch.write(
				'src/styles/_allowed.scss',
				"@use '../bootstrap/maps';\n@forward '../bootstrap/./_maps.scss';",
			)
			scratch.write(
				'src/styles/_refused.scss',
				"@use '../bootstrap/tokens';\n@use 'pkg:bootstrap/scss/maps';\n@use 'pkg:@orkestrel/veneer/bootstrap/scss';\n@use 'src/bootstrap/reset';\n@use 'src/bootstrap';",
			)
			scratch.write('src/bootstrap/index.scss', "@use 'maps';\n@use '../styles/tokens';")
			for (const [index, files] of [readStyleSources(), readStyleSources(scratch.path)].entries()) {
				const violations = []
				for (const [file, source] of files) {
					const targets = new Map<string, string>()
					const normalized = source.replace(
						/'(?:\\[\s\S]|[^'\\])*'|"(?:\\[\s\S]|[^"\\])*"/gu,
						(literal) => {
							const target = literal.slice(1, -1)
							const path = resolve(
								WORKSPACE_ROOT,
								target.startsWith('src/') ? '' : dirname(file),
								target,
							).replaceAll('\\', '/')
							const module = path.replace(/\.scss$/u, '').replace(/\/_([^/]+)$/u, '/$1')
							const matchesMaps =
								module === resolve(WORKSPACE_ROOT, 'src/bootstrap/maps').replaceAll('\\', '/')
							const styles = file.startsWith('src/styles/')
							const packaged = /^(?:pkg:|@orkestrel\/veneer\/|bootstrap(?:\/|$))/u.test(target)
							const opposite = resolve(
								WORKSPACE_ROOT,
								styles ? 'src/bootstrap' : 'src/styles',
							).replaceAll('\\', '/')
							const crossing = path === opposite || path.startsWith(opposite + '/')
							if (!packaged && !crossing && !(matchesMaps && !styles)) return literal
							if (!packaged && styles && matchesMaps) return "'sass:map'"
							// Route forbidden targets through the existing lexer while retaining their diagnostic spelling.
							const alias =
								'./' +
								relative(
									dirname(resolve(WORKSPACE_ROOT, file)),
									resolve(
										WORKSPACE_ROOT,
										styles ? 'src/bootstrap' : 'src/styles',
										`load-${targets.size}`,
									),
								).replaceAll('\\', '/')
							targets.set(alias, target)
							return `'${alias}'`
						},
					)
					for (const load of scanStyleLoads(new Map([[file, normalized]]))) {
						violations.push(
							`${load.file}:${load.line} ${load.statement} -> ${targets.get(load.target) ?? load.target}`,
						)
					}
				}
				expect(violations.sort()).toEqual(
					index === 0
						? []
						: [
								'src/bootstrap/index.scss:1 @use -> maps',
								'src/bootstrap/index.scss:2 @use -> ../styles/tokens',
								'src/styles/_refused.scss:1 @use -> ../bootstrap/tokens',
								'src/styles/_refused.scss:2 @use -> pkg:bootstrap/scss/maps',
								'src/styles/_refused.scss:3 @use -> pkg:@orkestrel/veneer/bootstrap/scss',
								'src/styles/_refused.scss:4 @use -> src/bootstrap/reset',
								'src/styles/_refused.scss:5 @use -> src/bootstrap',
							],
				)
			}
		} finally {
			scratch.destroy()
		}
	})
})

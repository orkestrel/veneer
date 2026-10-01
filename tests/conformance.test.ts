import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { requireValue } from '@orkestrel/test'
import { createScratch } from '@orkestrel/test/server'
import { describe, expect, it } from 'vitest'
import { LAYER_STATEMENT, stripCharset } from './setup.js'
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
	roundTrip,
	readBootstrapInventory,
	readInventoryRegion,
	renderNodes,
	collectUtilityPasses,
} from './setupServer.js'

// The hazard rule of the sample fixture as the exported CSS carries it, in both forms.
const HAZARDS = `
	.hazards {
		position: -webkit-sticky !important;
		position: sticky !important;
		font-family: Georgia, serif !important;
		aspect-ratio: 16/9 !important;
		color: RGBA(var(--x-rgb), 0.5) !important;
		--empty: !important;
		content: "\\2014\\00A0" !important;
		background-image: url('data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg"/>') !important;
		margin-left: calc(-1 * var(--border-width)) !important;
	}
`

// The sample fixture's drop-in compile, without the tokens module's output.
const SAMPLE_DROPIN = `
	.before { display: block; }
	@media (min-width: 40rem) {
		.responsive { display: none !important; visibility: hidden !important; }
	}
	.mixed { color: red; opacity: 0.5 !important; }
	${HAZARDS}
	.after { width: 1px; }
`

// The sample fixture's lifted compile, without the order statement and the tokens module's output.
const SAMPLE_LAYERED = `
	@layer bootstrap { .before { display: block; } }
	@media (min-width: 40rem) {
		.responsive { display: none !important; visibility: hidden !important; }
	}
	@layer bootstrap { .mixed { color: red; } }
	.mixed { opacity: 0.5 !important; }
	@layer bootstrap {}
	${HAZARDS}
	@layer bootstrap { .after { width: 1px; } }
`

describe('Bootstrap artifact conformance', () => {
	it('pins the installed Bootstrap version', () => {
		expect(readBootstrapVersion()).toBe('5.3.8')
	})

	it('pins the official CSS digest and rejects a scratch copy changed by one byte', () => {
		const path = createRequire(import.meta.url).resolve('bootstrap/dist/css/bootstrap.css')
		const original = readFileSync(path)
		const expected = '4a50207b956a4ab943640ee993118b554a34e96a23261cfe58b9aa1807a7849b'
		expect(createHash('sha256').update(original).digest('hex')).toBe(expected)
		const scratch = createScratch({ parent: resolve(WORKSPACE_ROOT, 'tmp') })
		try {
			const text = original.toString('utf8')
			const changed = scratch.write('bootstrap.css', text.replace('Bootstrap', 'Bootstraq'))
			const bytes = readFileSync(changed)
			expect(bytes.byteLength).toBe(original.byteLength)
			expect(Array.from(bytes).filter((value, index) => value !== original[index])).toHaveLength(1)
			expect(createHash('sha256').update(bytes).digest('hex')).not.toBe(expected)
		} finally {
			scratch.destroy()
		}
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
				compileEntry("@use 'src/bootstrap/tokens' with ($layered: false);") + SAMPLE_DROPIN,
			),
		)
	})

	it('compiles the layered fixture through the tokens switch with the shared order first and importance lifted in place', () => {
		const compiled = compileSass('tests/fixtures/bootstrap/layered.scss')
		const tokens = compileEntry("@use 'src/bootstrap/tokens';")
		expect(stripCharset(tokens).startsWith(LAYER_STATEMENT)).toBe(true)
		expect(roundTrip(compiled)).toBe(roundTrip(tokens + SAMPLE_LAYERED))
	})

	it('compiles an isolated partial with only the mixins switch configured', () => {
		const compiled = compileSass('tests/fixtures/bootstrap/alone.scss')
		expect(compiled).not.toContain('@layer')
		expect(roundTrip(compiled)).toBe(roundTrip(SAMPLE_DROPIN))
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

	it.each(
		Array.from(
			readFileSync(resolve(WORKSPACE_ROOT, 'src/bootstrap/_utilities.scss'), 'utf8').matchAll(
				/^\t'([^']+)': \(/gmu,
			),
			(match) => requireValue(match[1]),
		),
	)('emits utility %s inside every pass that lists it', (key) => {
		const compiled = compileEntry(`
			@use 'sass:map';
			@use 'src/bootstrap/mixins' as * with ($layered: false);
			@use 'src/bootstrap/utilities';
			$utility: map.get(utilities.$utilities, '${key}');
			/*! utility:base */
			@include utility($utility);
			@if map.get($utility, responsive) {
				@each $name, $width in utilities.$breakpoints {
					/*! utility:@media (min-width: #{$width}) */
					@include utility($utility, '-#{$name}');
				}
			}
			@if map.has-key($utility, rfs) {
				/*! utility:@media (min-width: 1200px) #2 */
				@include utility(map.merge($utility, (values: map.get($utility, rfs))));
			}
			@if map.get($utility, print) {
				/*! utility:@media print */
				@include utility($utility, '-print');
			}
		`)
		const fragments = compiled.split(/\/\*! utility:([^*]+) \*\//u)
		expect(fragments.length).toBeGreaterThan(1)
		for (let index = 1; index < fragments.length; index += 2) {
			const name = requireValue(fragments[index])
			const text = roundTrip(requireValue(fragments[index + 1]))
			const pass = requireValue(
				collectUtilityPasses(readBootstrapInventory()).find((entry) => entry.name === name),
			)
			expect(text.length).toBeGreaterThan(0)
			expect(roundTrip(renderNodes(pass.nodes))).toContain(text)
		}
	})

	it('rejects a missing property twin, print pass, RFS map, and swapped utility keys', () => {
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
			for (const mutation of [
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

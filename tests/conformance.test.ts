import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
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
		expect(roundTrip(published)).toBe(
			roundTrip(compileEntry("@use 'src/bootstrap/index' with ($layered: false);") + SAMPLE_DROPIN),
		)
		expect(stripCharset(control).startsWith(LAYER_STATEMENT)).toBe(true)
		expect(roundTrip(control)).toBe(
			roundTrip(compileSass('src/bootstrap/index.scss') + SAMPLE_LAYERED),
		)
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

	it.todo(
		'proves link 1: the drop-in compile matches bootstrap.css in the Bootstrap cascade chunk of ROADMAP.md § Sequence',
	)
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

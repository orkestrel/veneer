import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { createScratch } from '@orkestrel/test/server'
import { describe, expect, it } from 'vitest'
import { LAYER_STATEMENT } from './setup.js'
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
	compileSass,
	loadSheet,
	readBootstrapVersion,
	roundTrip,
} from './setupServer.js'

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
		expect(built.startsWith(LAYER_STATEMENT)).toBe(true)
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
		expect(control.startsWith(LAYER_STATEMENT)).toBe(true)
		expect(roundTrip(control)).not.toBe(roundTrip(published))
	})

	it('compiles the drop-in fixture without layers and keeps importance in place', () => {
		const compiled = compileSass('tests/fixtures/bootstrap/dropin.scss')
		expect(compiled).not.toContain('@layer')
		expect(roundTrip(compiled)).toBe(
			roundTrip(`
			.before { display: block; }
			@media (min-width: 40rem) {
				.responsive { display: none !important; visibility: hidden !important; }
			}
			.mixed { color: red; opacity: 0.5 !important; }
			.after { width: 1px; }
		`),
		)
	})

	it('compiles the layered fixture with the shared order first and importance lifted in place', () => {
		const compiled = compileSass('tests/fixtures/bootstrap/layered.scss')
		expect(roundTrip(compiled)).toBe(
			roundTrip(`
			${LAYER_STATEMENT}
			@layer bootstrap { .before { display: block; } }
			@media (min-width: 40rem) {
				.responsive { display: none !important; visibility: hidden !important; }
			}
			@layer bootstrap { .mixed { color: red; } }
			.mixed { opacity: 0.5 !important; }
			@layer bootstrap { .after { width: 1px; } }
		`),
		)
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

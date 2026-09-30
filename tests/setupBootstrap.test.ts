import { readFileSync, writeFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
	BOOTSTRAP_BUILD_SCRIPT,
	BOOTSTRAP_SHEET_PATH,
	loadBootstrapSheet,
	readBootstrapSheet,
} from './setupBootstrap.js'

describe('setupBootstrap', () => {
	it('loads the built sheet once and returns the same text on later calls', () => {
		const first = loadBootstrapSheet()
		expect(first.length).toBeGreaterThan(0)
		const second = loadBootstrapSheet()
		expect(second).toBe(first)
		const original = readFileSync(BOOTSTRAP_SHEET_PATH, 'utf8')
		writeFileSync(BOOTSTRAP_SHEET_PATH, `${original}\n/* mutated-after-load */\n`)
		try {
			expect(loadBootstrapSheet()).toBe(first)
			expect(loadBootstrapSheet().includes('/* mutated-after-load */')).toBe(false)
		} finally {
			writeFileSync(BOOTSTRAP_SHEET_PATH, original)
		}
	})

	it('reads the built sheet from disk on every call', () => {
		const original = readFileSync(BOOTSTRAP_SHEET_PATH, 'utf8')
		const before = readBootstrapSheet()
		expect(before).toBe(original)
		writeFileSync(BOOTSTRAP_SHEET_PATH, `${original}\n/* mutated-for-read */\n`)
		try {
			expect(readBootstrapSheet().includes('/* mutated-for-read */')).toBe(true)
		} finally {
			writeFileSync(BOOTSTRAP_SHEET_PATH, original)
		}
		expect(readBootstrapSheet()).toBe(original)
	})

	it('names the build script that produces the built sheet', () => {
		expect(BOOTSTRAP_BUILD_SCRIPT).toBe('npm run build:src:bootstrap')
		expect(
			BOOTSTRAP_SHEET_PATH.replaceAll('\\', '/').endsWith('dist/src/bootstrap/index.css'),
		).toBe(true)
	})
})

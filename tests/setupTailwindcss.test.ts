import { readFileSync, renameSync, writeFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
	TAILWINDCSS_BUILD_SCRIPT,
	TAILWINDCSS_SHEET_PATH,
	loadTailwindcssSheet,
	readTailwindcssSheet,
} from './setupTailwindcss.js'

describe('setupTailwindcss', () => {
	it('loads the built sheet once and returns the same text on later calls', () => {
		const first = loadTailwindcssSheet()
		expect(first.length).toBeGreaterThan(0)
		const second = loadTailwindcssSheet()
		expect(second).toBe(first)
		const original = readFileSync(TAILWINDCSS_SHEET_PATH, 'utf8')
		writeFileSync(TAILWINDCSS_SHEET_PATH, `${original}\n/* mutated-after-load */\n`)
		try {
			expect(loadTailwindcssSheet()).toBe(first)
			expect(loadTailwindcssSheet().includes('/* mutated-after-load */')).toBe(false)
		} finally {
			writeFileSync(TAILWINDCSS_SHEET_PATH, original)
		}
	})

	it('reads the built sheet from disk on every call', () => {
		const original = readFileSync(TAILWINDCSS_SHEET_PATH, 'utf8')
		expect(readTailwindcssSheet()).toBe(original)
		writeFileSync(TAILWINDCSS_SHEET_PATH, `${original}\n/* mutated-for-read */\n`)
		try {
			expect(readTailwindcssSheet().includes('/* mutated-for-read */')).toBe(true)
		} finally {
			writeFileSync(TAILWINDCSS_SHEET_PATH, original)
		}
	})

	it('throws naming the build script when the built sheet is missing', () => {
		const backup = `${TAILWINDCSS_SHEET_PATH}.missing-proof`
		renameSync(TAILWINDCSS_SHEET_PATH, backup)
		try {
			let thrown: unknown
			try {
				readTailwindcssSheet()
			} catch (error: unknown) {
				thrown = error
			}
			expect(thrown).toBeInstanceOf(Error)
			if (!(thrown instanceof Error)) throw new Error('expected Error')
			expect(thrown.message.includes(TAILWINDCSS_BUILD_SCRIPT)).toBe(true)
			expect(thrown.message.includes(TAILWINDCSS_SHEET_PATH)).toBe(true)
		} finally {
			renameSync(backup, TAILWINDCSS_SHEET_PATH)
		}
	})

	it('names the build script that produces the built sheet', () => {
		expect(TAILWINDCSS_BUILD_SCRIPT).toBe('npm run build:src:tailwindcss')
		expect(
			TAILWINDCSS_SHEET_PATH.replaceAll('\\', '/').endsWith('dist/src/tailwindcss/index.css'),
		).toBe(true)
	})
})

import { readFileSync, renameSync, writeFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
	STYLES_BUILD_SCRIPT,
	STYLES_SHEET_PATH,
	loadStylesSheet,
	readStylesSheet,
} from './setupStyles.js'

describe('setupStyles', () => {
	it('loads the built sheet once and returns the same text on later calls', () => {
		const first = loadStylesSheet()
		expect(first.length).toBeGreaterThan(0)
		const second = loadStylesSheet()
		expect(second).toBe(first)
		const original = readFileSync(STYLES_SHEET_PATH, 'utf8')
		writeFileSync(STYLES_SHEET_PATH, `${original}\n/* mutated-after-load */\n`)
		try {
			expect(loadStylesSheet()).toBe(first)
			expect(loadStylesSheet().includes('/* mutated-after-load */')).toBe(false)
		} finally {
			writeFileSync(STYLES_SHEET_PATH, original)
		}
	})

	it('reads the built sheet from disk on every call', () => {
		const original = readFileSync(STYLES_SHEET_PATH, 'utf8')
		expect(readStylesSheet()).toBe(original)
		writeFileSync(STYLES_SHEET_PATH, `${original}\n/* mutated-for-read */\n`)
		try {
			expect(readStylesSheet().includes('/* mutated-for-read */')).toBe(true)
		} finally {
			writeFileSync(STYLES_SHEET_PATH, original)
		}
	})

	it('throws naming the build script when the built sheet is missing', () => {
		const backup = `${STYLES_SHEET_PATH}.missing-proof`
		renameSync(STYLES_SHEET_PATH, backup)
		try {
			let thrown: unknown
			try {
				readStylesSheet()
			} catch (error: unknown) {
				thrown = error
			}
			expect(thrown).toBeInstanceOf(Error)
			if (!(thrown instanceof Error)) throw new Error('expected Error')
			expect(thrown.message.includes(STYLES_BUILD_SCRIPT)).toBe(true)
			expect(thrown.message.includes(STYLES_SHEET_PATH)).toBe(true)
		} finally {
			renameSync(backup, STYLES_SHEET_PATH)
		}
	})

	it('names the build script that produces the built sheet', () => {
		expect(STYLES_BUILD_SCRIPT).toBe('npm run build:src:styles')
		expect(STYLES_SHEET_PATH.replaceAll('\\', '/').endsWith('dist/src/styles/index.css')).toBe(true)
	})
})

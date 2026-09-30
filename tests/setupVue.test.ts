import { readFileSync, writeFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
	BROWSER_BUILD_SCRIPT,
	BROWSER_SURFACE_PATH,
	VUE_BUILD_SCRIPT,
	VUE_SURFACE_PATH,
	loadVueSurface,
} from './setupVue.js'

describe('setupVue', () => {
	it('loads the built surface once and returns the same module on later calls', () => {
		const first = loadVueSurface()
		expect(typeof first).toBe('object')
		expect(first).not.toBeNull()
		const second = loadVueSurface()
		expect(second).toBe(first)
		const original = readFileSync(VUE_SURFACE_PATH, 'utf8')
		writeFileSync(VUE_SURFACE_PATH, `${original}\n/* mutated-after-load */\n`)
		try {
			expect(loadVueSurface()).toBe(first)
		} finally {
			writeFileSync(VUE_SURFACE_PATH, original)
		}
	})

	it('names the build scripts that produce the built surface', () => {
		expect(VUE_BUILD_SCRIPT).toBe('npm run build:src:vue')
		expect(BROWSER_BUILD_SCRIPT).toBe('npm run build:src:browser')
		expect(VUE_SURFACE_PATH.replaceAll('\\', '/').endsWith('dist/src/vue/index.js')).toBe(true)
		expect(BROWSER_SURFACE_PATH.replaceAll('\\', '/').endsWith('dist/src/browser/index.js')).toBe(
			true,
		)
	})
})

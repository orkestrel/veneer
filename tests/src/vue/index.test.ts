import { describe, expect, it } from 'vitest'
import {
	BROWSER_SURFACE_PATH,
	BROWSER_BUILD_SCRIPT,
	VUE_SURFACE_PATH,
	VUE_BUILD_SCRIPT,
	readModuleKeys,
	readSheet,
} from '../../setupServer.js'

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

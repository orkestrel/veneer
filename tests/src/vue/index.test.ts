import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import * as browserEntry from '../../../dist/src/browser/index.js'
import { VUE_SURFACE_PATH, loadVueSurface } from '../../setupVue.js'

describe('src vue entry', () => {
	it('does not re-export the browser entry public surface', () => {
		const vueEntry = loadVueSurface()
		const source = readFileSync(VUE_SURFACE_PATH, 'utf8')
		expect(/from\s*['"][^'"]*browser[^'"]*['"]/.test(source)).toBe(false)
		const browserKeys = Object.keys(browserEntry)
		for (const key of browserKeys) {
			expect(Object.hasOwn(vueEntry, key)).toBe(false)
		}
	})

	it('ships no vue package import', () => {
		const source = readFileSync(VUE_SURFACE_PATH, 'utf8')
		expect(/from\s*['"]vue(?:\/[^'"]*)?['"]/.test(source)).toBe(false)
	})
})

import { describe, expect, it } from 'vitest'
import { loadBootstrapSheet, readBootstrapVersion } from '../../setupBootstrap.js'

describe('bootstrap entry', () => {
	it('ships the installed Bootstrap 5.3.8 cascade without other surface markers', () => {
		expect(readBootstrapVersion()).toBe('5.3.8')
		const sheet = loadBootstrapSheet()
		expect(sheet.includes('--bs-')).toBe(true)
		expect(sheet.includes('--orkestrel-veneer-tailwindcss')).toBe(false)
		expect(sheet.includes('--orkestrel-veneer-styles')).toBe(false)
		expect(/veneer/iu.test(sheet)).toBe(false)
		expect(/tailwind/iu.test(sheet)).toBe(false)
	})
})

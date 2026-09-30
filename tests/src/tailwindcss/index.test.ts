import { describe, expect, it } from 'vitest'
import { loadTailwindcssSheet } from '../../setupTailwindcss.js'

describe('tailwindcss entry', () => {
	it('ships the compatibility layer without Bootstrap or styles markers', () => {
		const sheet = loadTailwindcssSheet()
		expect(sheet.includes('--orkestrel-veneer-tailwindcss')).toBe(true)
		expect(sheet.includes('@layer theme, reset, base, elements, components, utilities')).toBe(true)
		expect(sheet.includes('--orkestrel-veneer-styles')).toBe(false)
		expect(sheet.includes('--bs-')).toBe(false)
		expect(sheet.includes('.btn')).toBe(false)
		expect(sheet.includes('.navbar')).toBe(false)
	})
})

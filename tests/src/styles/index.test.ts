import { describe, expect, it } from 'vitest'
import { loadStylesSheet } from '../../setupStyles.js'

describe('styles entry', () => {
	it('ships the Veneer styles marker without Bootstrap or Tailwind markers', () => {
		const sheet = loadStylesSheet()
		expect(sheet.includes('--orkestrel-veneer-styles')).toBe(true)
		expect(sheet.includes('@layer theme')).toBe(true)
		expect(
			sheet.includes('reset,base,elements,components,surfaces,composables,modifiers,utilities') ||
				sheet.includes(
					'reset, base, elements, components, surfaces, composables, modifiers, utilities',
				),
		).toBe(true)
		expect(sheet.includes('--orkestrel-veneer-tailwindcss')).toBe(false)
		expect(sheet.includes('--bs-')).toBe(false)
		expect(sheet.includes('.btn')).toBe(false)
		expect(sheet.includes('.navbar')).toBe(false)
	})
})

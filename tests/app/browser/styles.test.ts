import { requireValue } from '@orkestrel/test'
import { readStyle } from '@orkestrel/test/browser'
import { afterEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { applyTheme, buildShowcase, destroyShowcase } from '../../setupBrowser.js'

afterEach(destroyShowcase)

describe('workbench styles', () => {
	it.each(['light', 'dark'])(
		'resolves adaptive scrollbars, stable textareas, and empty targets in %s',
		async (theme) => {
			const original = { width: innerWidth, height: innerHeight }
			try {
				for (const width of [320, 390, 1280]) {
					await page.viewport(width, 844)
					await buildShowcase()
					await applyTheme(`${theme}-${width}`)
					const comparison = requireValue(document.querySelector('#records .table-responsive'))
					expect(readStyle(comparison, 'scrollbar-color')).toBe(
						readStyle(document.documentElement, 'scrollbar-color'),
					)
					expect(readStyle(comparison, 'scrollbar-color')).not.toBe('auto')
					expect(
						readStyle(requireValue(document.querySelector('#settings textarea')), 'resize'),
					).toBe('none')
					expect(
						requireValue(document.querySelector('#board-complete')).getBoundingClientRect().height,
					).toBeGreaterThanOrEqual(128)
					expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(width)
				}
			} finally {
				await page.viewport(original.width, original.height)
			}
		},
	)
})

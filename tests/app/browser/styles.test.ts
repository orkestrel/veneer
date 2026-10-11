import { requireValue } from '@orkestrel/test'
import { readContrast, readStyle, waitForAnimations } from '@orkestrel/test/browser'
import { afterEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import {
	applyTheme,
	buildShowcase,
	clickContents,
	destroyShowcase,
	parkShowcasePointer,
	readOutlineColors,
} from '../../setupBrowser.js'

afterEach(destroyShowcase)

describe('workbench styles', () => {
	it.each(['light', 'dark'])(
		'keeps current example links readable through interaction in %s',
		async (theme) => {
			const original = { width: innerWidth, height: innerHeight }
			try {
				await page.viewport(1280, 844)
				await buildShowcase()
				await applyTheme(theme)
				for (const name of ['Board', 'Settings', 'Records']) {
					await clickContents(name)
					await parkShowcasePointer()
					const link = requireValue(
						document.querySelector<HTMLElement>(
							'[data-workbench-examples] a[aria-current="location"]',
						),
					)
					expect(link.textContent).toBe(name)
					await waitForAnimations(link)
					expect(readContrast(link)).toBeGreaterThanOrEqual(4.5)
					const colors = await readOutlineColors(link)
					expect(colors.contrast.hover, `${name} hover`).toBeGreaterThanOrEqual(4.5)
					expect(colors.contrast.press, `${name} press`).toBeGreaterThanOrEqual(4.5)
				}
				await clickContents('Reference')
				for (const link of document.querySelectorAll('.workbench-primary a')) {
					expect(readStyle(link, 'text-decoration-line')).toBe(
						link.getAttribute('aria-current') === 'location' ? 'underline' : 'none',
					)
				}
			} finally {
				await parkShowcasePointer()
				await page.viewport(original.width, original.height)
			}
		},
	)
	it.each(['light', 'dark'])(
		'resolves adaptive scrollbars, stable textareas, and empty targets in %s',
		async (theme) => {
			const original = { width: innerWidth, height: innerHeight }
			try {
				for (const width of [320, 390, 1280]) {
					await page.viewport(width, 844)
					await buildShowcase()
					await applyTheme(`${theme}-${width}`)
					await clickContents('Board')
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

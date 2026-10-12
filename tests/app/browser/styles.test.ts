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
	it.each([
		{ width: 992, height: 480 },
		{ width: 992, height: 844 },
		{ width: 1280, height: 480 },
		{ width: 1280, height: 844 },
	])('fits the reference rail inside its padded viewport at $width × $height', async (viewport) => {
		const original = { width: innerWidth, height: innerHeight }
		try {
			await page.viewport(viewport.width, viewport.height)
			await buildShowcase()
			await clickContents('Tooltips')
			const workbench = requireValue(document.querySelector('.workbench'))
			const header = requireValue(workbench.querySelector('header'))
			const rail = requireValue(workbench.querySelector<HTMLElement>('.workbench-navigation'))
			const shell = requireValue(rail.closest('.workbench-sidebar')?.parentElement?.parentElement)
			const screen = requireValue(workbench.querySelector('[data-workbench-screen]:not([hidden])'))
			const padding =
				Number.parseFloat(readStyle(shell, 'padding-top')) +
				Number.parseFloat(readStyle(shell, 'padding-bottom'))
			const height = rail.getBoundingClientRect().height
			const chrome = header.getBoundingClientRect().height + padding
			const content =
				screen.getBoundingClientRect().height +
				Number.parseFloat(readStyle(screen, 'margin-top')) +
				Number.parseFloat(readStyle(screen, 'margin-bottom')) +
				Number.parseFloat(readStyle(requireValue(screen.lastElementChild), 'margin-bottom'))
			console.info(
				'Reference rail geometry',
				JSON.stringify({
					...viewport,
					header: header.getBoundingClientRect().height,
					padding,
					rail: height,
					content,
					workbench: workbench.getBoundingClientRect().height,
				}),
			)
			expect(height).toBeGreaterThan(0)
			expect(height + chrome).toBeLessThanOrEqual(viewport.height + 1)
			expect(workbench.getBoundingClientRect().height).toBeLessThanOrEqual(
				Math.max(viewport.height, content + chrome) + 1,
			)
			expect(readStyle(rail, 'overflow-y')).toBe('auto')
			expect(rail.scrollHeight).toBeGreaterThan(rail.clientHeight)
			const last = requireValue(Array.from(rail.querySelectorAll('a')).at(-1))
			const name = requireValue(last.textContent)
			await clickContents(name)
			expect(rail.scrollTop).toBeGreaterThan(0)
			expect(last.getBoundingClientRect().top).toBeGreaterThanOrEqual(
				rail.getBoundingClientRect().top,
			)
			expect(last.getBoundingClientRect().bottom).toBeLessThanOrEqual(
				rail.getBoundingClientRect().bottom + 1,
			)
		} finally {
			await page.viewport(original.width, original.height)
		}
	})

	it.each(['light', 'dark'])(
		'keeps current example links readable through interaction in %s',
		async (theme) => {
			const original = { width: innerWidth, height: innerHeight }
			try {
				await page.viewport(1280, 844)
				await buildShowcase()
				await applyTheme(theme)
				for (const name of ['Board', 'Settings', 'Records', 'Files', 'Workspace']) {
					await clickContents(name === 'Files' ? 'Files Resizable and collapsible panes' : name)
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
				for (const width of [
					320, 390, 575, 576, 577, 767, 768, 769, 991, 992, 993, 1199, 1200, 1201, 1280,
				]) {
					await page.viewport(width, 844)
					await buildShowcase()
					await applyTheme(`${theme}-${width}`)
					await clickContents('Board')
					const columns = Array.from(
						requireValue(document.querySelector('[data-board-columns]')).children,
						(column) => column.getBoundingClientRect(),
					)
					expect(columns.length, `${theme}/${width}: Board columns present`).toBeGreaterThan(1)
					const first = requireValue(columns[0])
					for (const column of columns) {
						expect(column.width, `${theme}/${width}: Board column width`).toBeGreaterThan(0)
						expect(column.height, `${theme}/${width}: Board column height`).toBeGreaterThan(0)
						expect(
							width < 992 ? column.left : column.top,
							`${theme}/${width}: Board column alignment`,
						).toBeCloseTo(width < 992 ? first.left : first.top, 1)
					}
					for (const [index, column] of columns.slice(1).entries()) {
						const previous = requireValue(columns[index])
						expect(
							width < 992 ? column.top : column.left,
							`${theme}/${width}: separated Board columns`,
						).toBeGreaterThanOrEqual(width < 992 ? previous.bottom : previous.right)
					}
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
		20_000,
	)
})

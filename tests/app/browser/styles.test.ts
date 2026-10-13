import { requireValue } from '@orkestrel/test'
import {
	readContrast,
	readStyle,
	waitForAnimations,
	waitForFrame,
	driveHold,
	releasePointer,
} from '@orkestrel/test/browser'
import { afterEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import {
	applyTheme,
	applyPack,
	buildShowcase,
	clickContents,
	destroyShowcase,
	parkShowcasePointer,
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
			await clickContents('Spacing')
			const header = page.getByRole('banner').element()
			const column = page.getByRole('region', { name: 'Contents', exact: true }).element()
			const rail = requireValue(document.getElementById('contents-panel'))
			const scroller = requireValue(rail.querySelector<HTMLElement>('.offcanvas-body'))
			const main = page.getByRole('main').element()
			expect(column.classList.contains('col-lg-3')).toBe(true)
			expect(main.classList.contains('col-lg-9')).toBe(true)
			expect(column.getBoundingClientRect().width).toBeCloseTo(
				requireValue(column.parentElement).getBoundingClientRect().width / 4,
				1,
			)
			expect(readStyle(rail, 'position')).toBe('sticky')
			expect(readStyle(rail, 'top')).toBe('0px')
			scrollTo({ top: 0, behavior: 'instant' })
			await waitForFrame()
			expect(scroller.getBoundingClientRect().top).toBeCloseTo(
				document.getElementById('spacing')?.getBoundingClientRect().top ?? -1,
				1,
			)
			scrollTo({ top: 900, behavior: 'instant' })
			await waitForFrame()
			expect(rail.getBoundingClientRect().top).toBe(0)
			expect(scroller.getBoundingClientRect().top).toBeGreaterThanOrEqual(
				header.getBoundingClientRect().bottom,
			)
			expect(rail.getBoundingClientRect().bottom).toBeLessThanOrEqual(innerHeight)
			expect(readStyle(scroller, 'overflow-y')).toBe('auto')
			expect(scroller.scrollHeight).toBeGreaterThan(scroller.clientHeight)
			const last = requireValue(Array.from(scroller.querySelectorAll('a')).at(-1))
			await clickContents(requireValue(last.textContent))
			expect(scroller.scrollTop).toBeGreaterThan(0)
			expect(last.getBoundingClientRect().top).toBeGreaterThanOrEqual(
				scroller.getBoundingClientRect().top,
			)
			expect(last.getBoundingClientRect().bottom).toBeLessThanOrEqual(
				scroller.getBoundingClientRect().bottom + 1,
			)
			expect(
				scroller.getBoundingClientRect().right - last.getBoundingClientRect().right,
			).toBeGreaterThanOrEqual(16)
			// Control: the main column is normal flow and is not the rail's scroll owner.
			expect(readStyle(main, 'position')).toBe('static')
			expect(readStyle(main, 'overflow-y')).toBe('visible')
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
					await userEvent.hover(link)
					await waitForAnimations(link)
					expect(readContrast(link)).toBeGreaterThanOrEqual(4.5)
					await driveHold(() => link, name)
					await waitForAnimations(link)
					expect(readContrast(link)).toBeGreaterThanOrEqual(4.5)
					await releasePointer()
				}
				await clickContents('Reference')
				for (const link of page
					.getByRole('navigation', { name: 'Primary', exact: true })
					.element()
					.querySelectorAll('a')) {
					expect(link.classList.contains('active')).toBe(link.hasAttribute('aria-current'))
				}
				const current = requireValue(
					document.querySelector<HTMLElement>('#contents-panel a.active[aria-current="location"]'),
				)
				await parkShowcasePointer()
				expect(readContrast(current)).toBeGreaterThanOrEqual(4.5)
				await userEvent.hover(current)
				await waitForAnimations(current)
				expect(readContrast(current)).toBeGreaterThanOrEqual(4.5)
				await driveHold(() => current, 'Reference')
				await waitForAnimations(current)
				expect(readContrast(current)).toBeGreaterThanOrEqual(4.5)
				await releasePointer()
				const idle = requireValue(document.querySelector('#contents-panel a:not(.active)'))
				expect(idle.hasAttribute('aria-current')).toBe(false)
				expect(idle.classList.contains('link-body-emphasis')).toBe(true)
			} finally {
				await parkShowcasePointer()
				await releasePointer()
				await page.viewport(original.width, original.height)
			}
		},
	)
	it.each(['light', 'dark'])(
		'resolves native color schemes, resizable textareas, and empty targets in %s',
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
					expect(readStyle(comparison, 'scrollbar-color')).toBe('auto')
					expect(readStyle(document.documentElement, 'color-scheme')).toBe(
						theme === 'dark' ? 'dark' : 'normal',
					)
					await applyPack(true)
					expect(readStyle(document.documentElement, 'color-scheme')).toBe(theme)
					await applyPack(false)
					expect(
						readStyle(requireValue(document.querySelector('#settings textarea')), 'resize'),
					).toBe('vertical')
					expect(
						requireValue(document.querySelector('#board-complete')).getBoundingClientRect().height,
					).toBeGreaterThanOrEqual(width >= 992 ? 128 : 96)
					expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(width)
				}
			} finally {
				await page.viewport(original.width, original.height)
			}
		},
		60_000,
	)
})

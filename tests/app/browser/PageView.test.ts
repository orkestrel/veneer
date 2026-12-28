import pagesMatrix from '../../fixtures/matrices/pages.md?raw'
import type { MatrixCase } from '@orkestrel/test'
import {
	filterMatrixRows,
	parseMatrix,
	requireValue,
	scanMatrix,
	scanMatrixCases,
	scanMatrixIdle,
	waitForCondition,
} from '@orkestrel/test'
import {
	pressKeys,
	readName,
	readPerception,
	readStyle,
	readToken,
	waitForFrame,
	sendProtocol,
} from '@orkestrel/test/browser'
import { afterEach, describe, expect, it, onTestFinished } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { EXAMPLE_SECTIONS, PAGE_SECTIONS } from '../../../app/browser/constants.js'
import {
	buildShowcase,
	collectOverlays,
	collectShownToasts,
	COMPONENT_WAIT,
	enterPage,
	resetShowcase,
	waitForPaint,
} from '../../setupBrowser.js'

const VIEWPORT = Object.freeze({ width: innerWidth, height: innerHeight })

describe('PageView', () => {
	afterEach(() => resetShowcase(VIEWPORT))

	it('proves every Full view row of pages.md against the mounted showcase', async () => {
		const matrix = parseMatrix('pages', pagesMatrix)
		expect(scanMatrix(matrix)).toStrictEqual([])
		const table = filterMatrixRows(matrix, (row) => row.section === 'Full view')
		expect(table.rows.map(({ id }) => id)).toStrictEqual([
			'pages-47',
			'pages-48',
			'pages-49',
			'pages-50',
			'pages-51',
			'pages-52',
			'pages-53',
			'pages-54',
		])

		await page.viewport(1280, 900)
		await buildShowcase()
		await enterPage('Yard')

		const banner = requireValue(document.querySelector<HTMLElement>('[data-workbench-banner]'))
		const floater = requireValue(document.querySelector<HTMLElement>('[data-workbench-floater]'))
		const cases: MatrixCase[] = []

		// pages-47: framed + show (between)
		await page.getByRole('button', { name: 'Full view', exact: true }).click()
		await waitForPaint()
		window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' })
		await waitForFrame()
		const yardFloaterBox = floater.getBoundingClientRect()
		const yardCovered = [
			...document.querySelectorAll<HTMLElement>(
				'#yard [data-workbench-frame] button, #yard [data-workbench-frame] a[href], #yard [data-workbench-frame] input, #yard [data-workbench-frame] select, #yard [data-workbench-frame] textarea',
			),
		]
			.filter((control) => control.checkVisibility({ visibilityProperty: true }))
			.filter((control) => {
				const box = control.getBoundingClientRect()
				return (
					box.width > 0 &&
					box.height > 0 &&
					box.right > yardFloaterBox.left &&
					box.left < yardFloaterBox.right &&
					box.bottom > yardFloaterBox.top &&
					box.top < yardFloaterBox.bottom
				)
			})
		cases.push({
			subject: { view: 'framed', act: 'show', place: 'between' },
			observed: {
				banner: banner.checkVisibility() ? 'shown' : 'hidden',
				floater: floater.checkVisibility()
					? (floater.getAttribute('data-vn-place') ?? 'other')
					: 'nothing',
				covered: yardCovered.length === 0 ? 'nothing' : 'covered',
				focus:
					readName(requireValue(document.activeElement)) === 'Close full view' ? 'Close' : 'other',
			},
		})

		// pages-48: full + close (between)
		await page.getByRole('button', { name: 'Close full view', exact: true }).click()
		await waitForPaint()
		cases.push({
			subject: { view: 'full', act: 'close', place: 'between' },
			observed: {
				banner: banner.checkVisibility() ? 'shown' : 'hidden',
				floater: floater.checkVisibility()
					? (floater.getAttribute('data-vn-place') ?? 'other')
					: 'nothing',
				covered: 'nothing',
				focus:
					readName(requireValue(document.activeElement)) === 'Full view' ? 'Full view' : 'other',
			},
		})

		// pages-49: full + previous (between -> first)
		await page.getByRole('button', { name: 'Full view', exact: true }).click()
		await waitForPaint()
		await page.getByRole('link', { name: 'Previous page: Dispatch', exact: true }).click()
		await waitForCondition(
			'Previous navigates to Dispatch heading',
			() => document.activeElement?.id === 'dispatch-title',
			COMPONENT_WAIT,
		)
		await waitForPaint()
		cases.push({
			subject: { view: 'full', act: 'previous', place: 'between' },
			observed: {
				banner: banner.checkVisibility() ? 'shown' : 'hidden',
				floater: floater.checkVisibility()
					? (floater.getAttribute('data-vn-place') ?? 'other')
					: 'nothing',
				covered: 'nothing',
				focus: document.activeElement?.id === 'dispatch-title' ? 'heading' : 'other',
			},
		})

		// pages-50: full + previous (first, disabled without href)
		await page.getByRole('button', { name: 'Close full view', exact: true }).click()
		await waitForPaint()
		await page.getByRole('button', { name: 'Full view', exact: true }).click()
		await waitForPaint()
		const previousDisabled = requireValue(
			floater.querySelector<HTMLAnchorElement>('[data-workbench-previous]'),
		)
		expect(previousDisabled.hasAttribute('href')).toBe(false)
		expect(previousDisabled.classList.contains('disabled')).toBe(true)
		expect(previousDisabled.getAttribute('aria-disabled')).toBe('true')
		expect(previousDisabled.getAttribute('tabindex')).toBe('-1')
		cases.push({
			subject: { view: 'full', act: 'previous', place: 'first' },
			observed: {
				banner: banner.checkVisibility() ? 'shown' : 'hidden',
				floater: floater.checkVisibility()
					? (floater.getAttribute('data-vn-place') ?? 'other')
					: 'nothing',
				covered: 'nothing',
				focus:
					readName(requireValue(document.activeElement)) === 'Close full view' ? 'Close' : 'other',
			},
		})

		// pages-51: full + next (first -> between)
		await page.getByRole('link', { name: 'Next page: Yard', exact: true }).click()
		await waitForCondition(
			'Next navigates to Yard heading',
			() => document.activeElement?.id === 'yard-title',
			COMPONENT_WAIT,
		)
		await waitForPaint()
		cases.push({
			subject: { view: 'full', act: 'next', place: 'first' },
			observed: {
				banner: banner.checkVisibility() ? 'shown' : 'hidden',
				floater: floater.checkVisibility()
					? (floater.getAttribute('data-vn-place') ?? 'other')
					: 'nothing',
				covered: 'nothing',
				focus: document.activeElement?.id === 'yard-title' ? 'heading' : 'other',
			},
		})

		// pages-53: full + list (between -> last)
		await page.getByRole('button', { name: 'Pages', exact: true }).click()
		await waitForPaint()
		const listItems = [...floater.querySelectorAll<HTMLAnchorElement>('.dropdown-menu a')]
		expect(listItems.map((link) => link.textContent?.trim())).toStrictEqual(
			PAGE_SECTIONS.map((section) => section.title),
		)
		expect(
			listItems
				.filter((link) => link.getAttribute('aria-current') === 'page')
				.map((link) => link.textContent?.trim()),
		).toStrictEqual(['Yard'])
		await page.elementLocator(floater).getByRole('link', { name: 'Article', exact: true }).click()
		await waitForCondition(
			'Pages list navigates to Article heading',
			() => document.activeElement?.id === 'article-title',
			COMPONENT_WAIT,
		)
		await waitForPaint()
		cases.push({
			subject: { view: 'full', act: 'list', place: 'between' },
			observed: {
				banner: banner.checkVisibility() ? 'shown' : 'hidden',
				floater: floater.checkVisibility()
					? (floater.getAttribute('data-vn-place') ?? 'other')
					: 'nothing',
				covered: 'nothing',
				focus: document.activeElement?.id === 'article-title' ? 'heading' : 'other',
			},
		})

		// pages-52: full + next (last, disabled without href)
		await page.getByRole('button', { name: 'Close full view', exact: true }).click()
		await waitForPaint()
		await page.getByRole('button', { name: 'Full view', exact: true }).click()
		await waitForPaint()
		const nextDisabled = requireValue(
			floater.querySelector<HTMLAnchorElement>('[data-workbench-next]'),
		)
		expect(nextDisabled.hasAttribute('href')).toBe(false)
		expect(nextDisabled.classList.contains('disabled')).toBe(true)
		expect(nextDisabled.getAttribute('aria-disabled')).toBe('true')
		expect(nextDisabled.getAttribute('tabindex')).toBe('-1')
		cases.push({
			subject: { view: 'full', act: 'next', place: 'last' },
			observed: {
				banner: banner.checkVisibility() ? 'shown' : 'hidden',
				floater: floater.checkVisibility()
					? (floater.getAttribute('data-vn-place') ?? 'other')
					: 'nothing',
				covered: 'nothing',
				focus:
					readName(requireValue(document.activeElement)) === 'Close full view' ? 'Close' : 'other',
			},
		})

		// pages-54: full + another area (last -> Board)
		location.hash = '#board'
		await waitForCondition(
			'Route outside pages ends full view and focuses Board heading',
			() => document.activeElement?.id === 'board-title' && banner.checkVisibility(),
			COMPONENT_WAIT,
		)
		await waitForPaint()
		cases.push({
			subject: { view: 'full', act: 'another area', place: 'last' },
			observed: {
				banner: banner.checkVisibility() ? 'shown' : 'hidden',
				floater: floater.checkVisibility()
					? (floater.getAttribute('data-vn-place') ?? 'other')
					: 'nothing',
				covered: 'nothing',
				focus: document.activeElement?.id === 'board-title' ? 'heading' : 'other',
			},
		})

		expect(scanMatrixCases(table, cases)).toStrictEqual([])
		expect(
			scanMatrixIdle(
				table,
				cases.map(({ subject }) => subject),
			),
		).toStrictEqual([])
	})

	it('places Full view beside About on Harborline pages alone and wraps below md without clipping at 320 px, 390 px, and 1280 px', async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
		const shell = requireValue(document.querySelector<HTMLElement>('[data-workbench]'))

		for (const section of PAGE_SECTIONS) {
			const stage = requireValue(shell.querySelector<HTMLElement>(`#${section.id}`))
			const about = requireValue(stage.querySelector<HTMLButtonElement>('button[data-bs-toggle]'))
			const full = requireValue(
				stage.querySelector<HTMLButtonElement>('button[data-workbench-full]'),
			)
			expect(full.previousElementSibling).toBe(about)
			expect(full.classList.contains('btn')).toBe(true)
			expect(full.classList.contains('btn-sm')).toBe(true)
			expect(full.classList.contains('btn-body')).toBe(true)
			expect(full.querySelector('svg.bi-arrows-fullscreen')).not.toBeNull()
			expect(full.textContent?.trim()).toBe('Full view')
		}
		for (const section of EXAMPLE_SECTIONS)
			expect(shell.querySelector(`#${section.id} [data-workbench-full]`)).toBeNull()
		expect(shell.querySelector('#reference [data-workbench-full]')).toBeNull()

		// Floater sits first after the banner in the shell document order and is hidden in framed view.
		const banner = requireValue(shell.querySelector<HTMLElement>('[data-workbench-banner]'))
		const floater = requireValue(shell.querySelector<HTMLElement>('[data-workbench-floater]'))
		expect(banner.nextElementSibling).toBe(floater)
		expect(floater.hidden).toBe(true)
		expect(floater.checkVisibility()).toBe(false)

		await enterPage('Dispatch')
		for (const width of [320, 390, 1280]) {
			await page.viewport(width, 844)
			await waitForPaint()
			const stage = requireValue(document.querySelector<HTMLElement>('#dispatch'))
			const full = requireValue(stage.querySelector<HTMLButtonElement>('[data-workbench-full]'))
			const about = requireValue(stage.querySelector<HTMLButtonElement>('button[data-bs-toggle]'))
			const fullBox = full.getBoundingClientRect()
			const aboutBox = about.getBoundingClientRect()
			expect(fullBox.left, `${width} Full view left`).toBeGreaterThanOrEqual(0)
			expect(fullBox.right, `${width} Full view right`).toBeLessThanOrEqual(width + 0.5)
			expect(aboutBox.right, `${width} About right`).toBeLessThanOrEqual(width + 0.5)
			expect(document.documentElement.scrollWidth, `${width} sideways`).toBeLessThanOrEqual(width)
		}
	})

	it('hides chrome without style attributes, announces Mail, ignores Escape, restores every class and attribute on close, and resets on reload', async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
		await enterPage('Mail')

		const shell = requireValue(document.querySelector<HTMLElement>('[data-workbench]'))
		const banner = requireValue(shell.querySelector<HTMLElement>('[data-workbench-banner]'))
		const pagesNav = requireValue(shell.querySelector<HTMLElement>('[data-workbench-pages]'))
		const footer = requireValue(shell.querySelector<HTMLElement>(':scope > footer'))
		const body = requireValue(shell.querySelector<HTMLElement>('[data-workbench-body]'))
		const row = requireValue(body.querySelector<HTMLElement>(':scope > .row'))
		const floater = requireValue(shell.querySelector<HTMLElement>('[data-workbench-floater]'))
		const stage = requireValue(shell.querySelector<HTMLElement>('#mail'))
		const headerRow = requireValue(
			stage.firstElementChild instanceof HTMLElement ? stage.firstElementChild : undefined,
		)
		const heading = requireValue(stage.querySelector<HTMLElement>('h1'))
		const frame = requireValue(stage.querySelector<HTMLElement>('[data-workbench-frame]'))
		const toasts = requireValue(frame.querySelector<HTMLElement>('.toast-container'))
		const tracked = [
			banner,
			pagesNav,
			footer,
			body,
			row,
			floater,
			headerRow,
			heading,
			frame,
			toasts,
			...[...headerRow.children].filter(
				(child): child is HTMLElement => child instanceof HTMLElement,
			),
		]
		const initialSearch = location.search
		const before = tracked.map((element) => [
			element.className,
			element.getAttribute('hidden'),
			element.getAttribute('style'),
		])

		await page.getByRole('button', { name: 'Full view', exact: true }).click()
		await waitForPaint()

		expect(readName(requireValue(document.activeElement))).toBe('Close full view')
		expect(readPerception('Showcase state')).toBe('Full view of Mail.')
		expect(banner.hidden).toBe(true)
		expect(pagesNav.hidden).toBe(true)
		expect(footer.hidden).toBe(true)
		expect(heading.hidden).toBe(false)
		expect(heading.classList.contains('visually-hidden')).toBe(true)
		for (const part of [...headerRow.children].filter((child) => child !== heading))
			expect(part.hasAttribute('hidden')).toBe(true)
		expect(frame.classList.contains('border')).toBe(false)
		expect(frame.classList.contains('rounded-3')).toBe(false)
		expect(frame.classList.contains('shadow-sm')).toBe(false)
		expect(Math.round(frame.getBoundingClientRect().left)).toBe(0)
		expect(Math.round(frame.getBoundingClientRect().right)).toBe(1280)
		for (const element of tracked) expect(element.hasAttribute('style')).toBe(false)
		expect(location.hash).toBe('#mail')
		expect(location.search).toBe(initialSearch)

		// Escape does nothing in PageView.
		await pressKeys('{Escape}')
		await waitForPaint()
		expect(banner.hidden).toBe(true)
		expect(floater.checkVisibility()).toBe(true)

		// Scroll away from top, then close: chrome returns, header scrolls into view, focus returns to Full view.
		window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' })
		await waitForFrame()
		await page.getByRole('button', { name: 'Close full view', exact: true }).click()
		await waitForPaint()

		const after = tracked.map((element) => [
			element.className,
			element.getAttribute('hidden'),
			element.getAttribute('style'),
		])
		expect(after).toStrictEqual(before)
		expect(readName(requireValue(document.activeElement))).toBe('Full view')
		const headerBox = headerRow.getBoundingClientRect()
		expect(headerBox.top).toBeGreaterThanOrEqual(banner.getBoundingClientRect().bottom - 1)
		expect(headerBox.bottom).toBeLessThanOrEqual(innerHeight)

		// Reload (fresh mount at #mail) opens in framed view.
		await page.getByRole('button', { name: 'Full view', exact: true }).click()
		await waitForPaint()
		await buildShowcase()
		await waitForPaint()
		expect(document.querySelector<HTMLElement>('[data-workbench-banner]')?.hidden).toBe(false)
		expect(document.querySelector<HTMLElement>('[data-workbench-floater]')?.hidden).toBe(true)
	})

	it('moves across toolbar controls by VeneerRove arrows and across top-and-bottom places by the Move grip at 390 px and 1280 px', async () => {
		for (const width of [390, 1280]) {
			await page.viewport(width, 844)
			await buildShowcase()
			await enterPage('Yard')
			await page.getByRole('button', { name: 'Full view', exact: true }).click()
			await waitForPaint()

			const floater = requireValue(document.querySelector<HTMLElement>('[data-workbench-floater]'))
			const grip = requireValue(floater.querySelector<HTMLButtonElement>('[data-vn-grip]'))
			expect(readName(grip)).toBe('Move')
			expect(readName(requireValue(document.activeElement))).toBe('Close full view')

			await pressKeys('{ArrowLeft}')
			expect(readName(requireValue(document.activeElement))).toBe('Next page: Shipment')
			await pressKeys('{ArrowLeft}')
			expect(readName(requireValue(document.activeElement))).toBe('Pages')
			await pressKeys('{ArrowLeft}')
			expect(readName(requireValue(document.activeElement))).toBe('Previous page: Dispatch')
			await pressKeys('{End}')
			expect(readName(requireValue(document.activeElement))).toBe('Close full view')
			await pressKeys('{Home}')
			expect(readName(requireValue(document.activeElement))).toBe('Previous page: Dispatch')

			// Tab leaves the roving toolbar for the Move grip; ArrowUp moves to top, ArrowLeft to top-start, Home back to bottom.
			await pressKeys('{Tab}')
			expect(document.activeElement).toBe(grip)
			await pressKeys('{ArrowUp}')
			expect(floater.getAttribute('data-vn-place')).toBe('top')
			await pressKeys('{ArrowLeft}')
			expect(floater.getAttribute('data-vn-place')).toBe('top-start')
			await pressKeys('{Home}')
			expect(floater.getAttribute('data-vn-place')).toBe('bottom')

			// Only Pages shows visible text inside the floater.
			const texts = [...floater.querySelectorAll('a.btn, button.btn')].map((control) =>
				control.textContent?.trim(),
			)
			expect(texts).toStrictEqual(['', 'Pages', '', '', ''])
		}
	})

	it('zeros sticky size when the banner hides so Article sticky elements stand at the top edge after scrolling', async () => {
		await page.viewport(1280, 800)
		await buildShowcase()
		await enterPage('Article')
		const banner = requireValue(document.querySelector<HTMLElement>('[data-workbench-banner]'))
		const beforeSticky = Number.parseFloat(readToken(document.documentElement, '--vn-sticky-size'))
		expect(beforeSticky).toBeGreaterThan(0)

		await page.getByRole('button', { name: 'Full view', exact: true }).click()
		await waitForCondition(
			'VeneerSticky writes zero for the hidden banner',
			() => Number.parseFloat(readToken(document.documentElement, '--vn-sticky-size')) === 0,
			COMPONENT_WAIT,
		)
		window.scrollTo({ top: 600, behavior: 'instant' })
		await waitForFrame()
		const progress = requireValue(document.querySelector<HTMLElement>('#article .sticky-below'))
		const rail = requireValue(document.querySelector<HTMLElement>('#article .sticky-lg-below'))
		expect(Math.round(progress.getBoundingClientRect().top)).toBe(0)
		expect(Math.round(rail.getBoundingClientRect().top)).toBe(0)

		await page.getByRole('button', { name: 'Close full view', exact: true }).click()
		await waitForCondition(
			'VeneerSticky restores the banner height on close',
			() =>
				Math.abs(
					Number.parseFloat(readToken(document.documentElement, '--vn-sticky-size')) -
						banner.getBoundingClientRect().height,
				) <= 1,
			COMPONENT_WAIT,
		)
	})

	it.each([
		{ pointer: 'mouse', enabled: false },
		{ pointer: 'finger', enabled: true },
	])(
		'fits the floater row inside 320 px minus both floater gaps without wrapping or clipping, with tools of one height under a $pointer',
		async ({ enabled }) => {
			await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled, maxTouchPoints: 1 })
			onTestFinished(() =>
				sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: false }).then(
					() => undefined,
				),
			)
			await page.viewport(320, 720)
			await buildShowcase()
			await enterPage('Yard')
			await page.getByRole('button', { name: 'Full view', exact: true }).click()
			await waitForPaint()

			const floater = requireValue(document.querySelector<HTMLElement>('[data-workbench-floater]'))
			const box = floater.getBoundingClientRect()
			const controls = [...floater.querySelectorAll<HTMLElement>('a.btn, button.btn')]
			const controlBoxes = controls.map((control) => control.getBoundingClientRect())
			const tops = controlBoxes.map((entry) => entry.top)
			expect(controls).toHaveLength(5)
			expect(box.width).toBeLessThanOrEqual(320 - 32 + 0.5)
			expect(box.left).toBeGreaterThanOrEqual(15.5)
			expect(box.right).toBeLessThanOrEqual(304.5)
			expect(Math.max(...tops) - Math.min(...tops)).toBeLessThan(1)
			const heights = controlBoxes.map((entry) => Math.round(entry.height))
			expect([...new Set(heights)]).toStrictEqual([enabled ? 44 : 31])
			for (const entry of controlBoxes) {
				expect(entry.left).toBeGreaterThanOrEqual(box.left - 0.5)
				expect(entry.right).toBeLessThanOrEqual(box.right + 0.5)
			}
			expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(320)
		},
	)

	it('clears bottom toasts, leaves room below the last control at end of scroll, and stacks beneath open drawers and dialogs', async () => {
		// Toast clearance and elementFromPoint on Yard at 390 px.
		await page.viewport(390, 844)
		await buildShowcase()
		await enterPage('Yard')
		await page.getByRole('button', { name: 'Full view', exact: true }).click()
		await waitForPaint()

		const floater = requireValue(document.querySelector<HTMLElement>('[data-workbench-floater]'))
		const floaterBox = floater.getBoundingClientRect()
		const center = {
			x: floaterBox.left + floaterBox.width / 2,
			y: floaterBox.top + floaterBox.height / 2,
		}
		const yardToaster = requireValue(
			document.querySelector<HTMLElement>('#yard [data-yard-notifications]'),
		)
		const firstDepart = requireValue(
			document.querySelector<HTMLButtonElement>('#yard [data-yard-depart]'),
		)
		await userEvent.click(firstDepart)
		await waitForCondition(
			'Yard departure toast settles open',
			() => collectShownToasts(yardToaster).length === 1,
			COMPONENT_WAIT,
		)
		await waitForPaint()
		const toast = requireValue(collectShownToasts(yardToaster)[0])
		const toastBox = toast.getBoundingClientRect()
		const hitWithToast = document.elementFromPoint(center.x, center.y)
		expect(toastBox.bottom).toBeLessThanOrEqual(floaterBox.top + 0.5)
		expect(floater.contains(hitWithToast)).toBe(true)

		// End-of-scroll room: floater covers no control at end of scroll on Yard.
		window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' })
		await waitForFrame()
		const restingFloater = floater.getBoundingClientRect()
		const lastControls = [
			...document.querySelectorAll<HTMLElement>('#yard [data-workbench-frame] button'),
		]
			.filter((control) => control.checkVisibility({ visibilityProperty: true }))
			.filter((control) => {
				const box = control.getBoundingClientRect()
				return (
					box.right > restingFloater.left &&
					box.left < restingFloater.right &&
					box.bottom > restingFloater.top &&
					box.top < restingFloater.bottom
				)
			})
		expect(lastControls).toStrictEqual([])

		// Switch to Accounts in full view at 390 px: test drawer and dialog stacking over the floater.
		await page.getByRole('button', { name: 'Pages', exact: true }).click()
		await waitForPaint()
		await page.elementLocator(floater).getByRole('link', { name: 'Accounts', exact: true }).click()
		await waitForCondition(
			'Accounts opens in full view',
			() => document.activeElement?.id === 'accounts-title',
			COMPONENT_WAIT,
		)
		await waitForPaint()

		// Drawer (offcanvas) stands over the floater.
		await page.getByRole('button', { name: 'Filters', exact: true }).click()
		await waitForCondition(
			'Accounts filters drawer opens',
			() =>
				document.getElementById('accounts-filters')?.classList.contains('show') === true &&
				collectOverlays().length > 0,
			COMPONENT_WAIT,
		)
		await waitForPaint()
		const drawerBox = floater.getBoundingClientRect()
		const hitWithDrawer = document.elementFromPoint(
			drawerBox.left + drawerBox.width / 2,
			drawerBox.top + drawerBox.height / 2,
		)
		expect(floater.contains(hitWithDrawer)).toBe(false)
		expect(hitWithDrawer?.closest('#accounts-filters, .offcanvas-backdrop') !== null).toBe(true)
		await pressKeys('{Escape}')
		await waitForCondition(
			'Accounts filters drawer closes on Escape while full view stays active',
			() =>
				document.getElementById('accounts-filters')?.classList.contains('show') === false &&
				collectOverlays().length === 0,
			COMPONENT_WAIT,
		)
		expect(floater.checkVisibility()).toBe(true)

		// Dialog (modal) stands over the floater.
		await page.getByRole('button', { name: 'New', exact: true }).click()
		await waitForCondition(
			'Accounts editor dialog opens',
			() =>
				document.getElementById('accounts-editor')?.classList.contains('show') === true &&
				collectOverlays().length > 0,
			COMPONENT_WAIT,
		)
		await waitForPaint()
		const dialogBox = floater.getBoundingClientRect()
		const hitWithDialog = document.elementFromPoint(
			dialogBox.left + dialogBox.width / 2,
			dialogBox.top + dialogBox.height / 2,
		)
		expect(floater.contains(hitWithDialog)).toBe(false)
		expect(hitWithDialog?.closest('.modal, .modal-backdrop') !== null).toBe(true)
		expect(readStyle(yardToaster, 'z-index')).toBe('3')
		expect(readStyle(floater, 'z-index')).toBe('1030')
		expect(readStyle(requireValue(document.getElementById('accounts-filters')), 'z-index')).toBe(
			'1045',
		)
		expect(readStyle(requireValue(document.getElementById('accounts-editor')), 'z-index')).toBe(
			'1055',
		)
	})
})

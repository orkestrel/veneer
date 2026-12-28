import type { VeneerFloaterPlace, VeneerFloaterSpot } from '@src/browser'
import { VENEER_FLOATER_LEAD, createVeneerFloater, readFloaterGeometry } from '@src/browser'
import { CLASS_NAMES } from '@src/core'
import { requireValue, waitForDelay } from '@orkestrel/test'
import {
	parkPointer,
	pressKeys,
	readClasses,
	readHit,
	releaseMedia,
	sendProtocol,
	stageMedia,
} from '@orkestrel/test/browser'
import { afterEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { GROUPS, PACK_STORAGE, SECTIONS } from '../../../../app/browser/constants.js'
import { collectNames } from '../../../../app/browser/helpers.js'
import floaterFragment from '../../../../app/browser/sections/floater.html?raw'
import {
	buildShowcase,
	destroyShowcase,
	dragFloaterPointer,
	enterShowcaseRegion,
	resetShowcase,
	waitForPaint,
} from '../../../setupBrowser.js'

const VIEWPORT = Object.freeze({ width: innerWidth, height: innerHeight })
const STORAGE_KEY = 'veneer.floater.place'
const SNAP_PLACES: readonly VeneerFloaterPlace[] = Object.freeze([
	'bottom-end',
	'bottom',
	'bottom-start',
	'start',
	'top-start',
	'top',
	'top-end',
	'end',
])
const FREE_SPOTS: readonly VeneerFloaterSpot[] = Object.freeze([
	'top-start',
	'top-end',
	'bottom-end',
	'bottom-start',
	Object.freeze({ inline: 0.5, block: 0.5 }),
])

describe('Floater section', () => {
	afterEach(async () => {
		await releaseMedia()
		await sendProtocol('Input.dispatchMouseEvent', {
			type: 'mouseReleased',
			x: 0,
			y: 0,
			button: 'left',
			buttons: 0,
		})
		await parkPointer()
		localStorage.removeItem(STORAGE_KEY)
		localStorage.removeItem(PACK_STORAGE)
		await resetShowcase(VIEWPORT)
	})

	it('carries exact wording, no style attribute, and only registry and glyph classes in every specimen of Floater', () => {
		const components = requireValue(GROUPS.find(({ id }) => id === 'components'))
		const ids = components.sections.map(({ id }) => id)
		expect(ids.indexOf('floater')).toBe(ids.indexOf('button-group') + 1)
		expect(SECTIONS.find(({ id }) => id === 'floater')).toStrictEqual({
			id: 'floater',
			title: 'Floater',
			group: 'components',
			lead: 'Toolbars and panels a person moves over the work by drag, press, or arrow key, to a named place or free point.',
			kind: 'veneer-engine',
		})
		const host = document.createElement('div')
		host.innerHTML = floaterFragment
		expect(host.querySelectorAll('[style]')).toHaveLength(0)
		expect(
			[...host.querySelectorAll('figcaption .fw-semibold')].map((node) => node.textContent.trim()),
		).toStrictEqual([
			'Tools that snap to a place',
			'Note that rests at any point',
			'Tools on the window',
		])
		expect(
			[...host.querySelectorAll('figcaption .badge')].map((node) => node.textContent.trim()),
		).toStrictEqual(['Veneer', 'Veneer', 'Veneer'])
		expect(
			[...host.querySelectorAll('figcaption > code')].map((node) => node.textContent.trim()),
		).toStrictEqual([
			'data-vn-floater data-vn-place data-vn-grip',
			'data-vn-floater data-vn-free card',
			'position-fixed data-vn-floater form-switch',
		])
		expect(
			[...host.querySelectorAll('figcaption > span:last-child')].map((node) =>
				node.textContent.replaceAll(/\s+/gu, ' ').trim(),
			),
		).toStrictEqual([
			'Drag Move to any edge or corner, or press it for the next one; at either side the tools stand upright. On Move, an arrow key goes the way it points, Home goes back, and Escape ends a drag where it began.',
			'Drag Move and let go: the note stays at that point. A press on Move sends it to the next corner, and an arrow key moves it 5 percent of the room.',
			'The switch stands the same tools on the window, clear of the banner and of the edges that a phone reports. The page keeps their place for the next visit.',
		])
		expect(
			requireValue(host.querySelector(':scope > p')).textContent.replaceAll(/\s+/gu, ' ').trim(),
		).toBe('Related: Button group and Splitter.')
		const registry = new Set(collectNames(CLASS_NAMES))
		for (const glyph of host.querySelectorAll('svg.bi'))
			glyph.classList.remove(...[...glyph.classList].filter((name) => name.startsWith('bi-')))
		expect([...readClasses(host)].filter((name) => !registry.has(name))).toStrictEqual([])
	})

	it.each([390, 1280])(
		'holds every rest of each specimen inside its frame at %i px with no frame control covered at its first rest',
		async (width) => {
			await stageMedia({ motion: false })
			await page.viewport(width, 844)
			await buildShowcase()
			await enterShowcaseRegion('Floater')
			expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(width)

			// Specimen a: every one of the 4 snap rests fits inside its scan frame and covers no frame control at rest.
			const snapHost = requireValue(document.getElementById('floater-snap-host'))
			const snapFrame = requireValue(snapHost.parentElement)
			const snapFloater = createVeneerFloater(snapHost)
			const snapFrameControls = [
				...snapFrame.querySelectorAll('button, a, input, textarea'),
			].filter((control) => !snapHost.contains(control))
			expect(snapFrameControls).toHaveLength(0)
			const snapFrameBox = snapFrame.getBoundingClientRect()
			for (const place of SNAP_PLACES) {
				snapFloater.move(place)
				await waitForPaint()
				const box = snapHost.getBoundingClientRect()
				expect(box.left, `snap ${place} left`).toBeGreaterThanOrEqual(snapFrameBox.left - 0.6)
				expect(box.top, `snap ${place} top`).toBeGreaterThanOrEqual(snapFrameBox.top - 0.6)
				expect(box.right, `snap ${place} right`).toBeLessThanOrEqual(snapFrameBox.right + 0.6)
				expect(box.bottom, `snap ${place} bottom`).toBeLessThanOrEqual(snapFrameBox.bottom + 0.6)
			}

			// Specimen b: every corner rest and a centered free point fit inside its scan frame and cover no frame control.
			const freeHost = requireValue(document.getElementById('floater-free-host'))
			const freeFrame = requireValue(freeHost.parentElement)
			const freeFloater = createVeneerFloater(freeHost)
			const freeFrameControls = [
				...freeFrame.querySelectorAll('button, a, input, textarea'),
			].filter((control) => !freeHost.contains(control))
			expect(freeFrameControls).toHaveLength(0)
			const freeFrameBox = freeFrame.getBoundingClientRect()
			for (const spot of FREE_SPOTS) {
				freeFloater.move(spot)
				await waitForPaint()
				const box = freeHost.getBoundingClientRect()
				expect(box.left, `free left`).toBeGreaterThanOrEqual(freeFrameBox.left - 0.6)
				expect(box.top, `free top`).toBeGreaterThanOrEqual(freeFrameBox.top - 0.6)
				expect(box.right, `free right`).toBeLessThanOrEqual(freeFrameBox.right + 0.6)
				expect(box.bottom, `free bottom`).toBeLessThanOrEqual(freeFrameBox.bottom + 0.6)
			}

			// Specimen c: switch is uncovered at rest, and when toggled on every window rest stands inside the viewport clear of the banner.
			const toggle = requireValue(
				document.querySelector<HTMLInputElement>('#floater-window-toggle'),
			)
			const windowHost = requireValue(document.getElementById('floater-window-host'))
			const banner = requireValue(document.querySelector<HTMLElement>('[data-workbench-banner]'))
			expect(windowHost.classList.contains('d-none')).toBe(true)
			expect(windowHost.hasAttribute('style')).toBe(false)
			await userEvent.click(toggle)
			await waitForPaint()
			const windowFloater = createVeneerFloater(windowHost)
			const bannerBox = banner.getBoundingClientRect()
			const toggleBox = toggle.getBoundingClientRect()
			const firstBox = windowHost.getBoundingClientRect()
			const overlapsSwitch =
				firstBox.left < toggleBox.right &&
				firstBox.right > toggleBox.left &&
				firstBox.top < toggleBox.bottom &&
				firstBox.bottom > toggleBox.top
			expect(overlapsSwitch).toBe(false)
			for (const place of SNAP_PLACES) {
				windowFloater.move(place)
				await waitForPaint()
				const box = windowHost.getBoundingClientRect()
				expect(box.left, `window ${place} left`).toBeGreaterThanOrEqual(-0.6)
				expect(box.right, `window ${place} right`).toBeLessThanOrEqual(width + 0.6)
				expect(box.top, `window ${place} top`).toBeGreaterThanOrEqual(bannerBox.bottom + 15)
				expect(box.bottom, `window ${place} bottom`).toBeLessThanOrEqual(844 + 0.6)
			}
		},
	)

	it('fits the note panel inside its frame at 390 px using cols as the smaller width option beside w-75', async () => {
		await stageMedia({ motion: false })
		await page.viewport(390, 844)
		await buildShowcase()
		await enterShowcaseRegion('Floater')
		const freeHost = requireValue(document.getElementById('floater-free-host'))
		const freeFrame = requireValue(freeHost.parentElement)
		const input = requireValue(freeHost.querySelector<HTMLTextAreaElement>('#floater-note-input'))
		const frameBox = freeFrame.getBoundingClientRect()
		const authoredBox = freeHost.getBoundingClientRect()
		expect(input.getAttribute('cols')).toBe('18')
		expect(authoredBox.width).toBeLessThan(frameBox.width - 32)
		expect(authoredBox.right).toBeLessThanOrEqual(frameBox.right - 15)
		expect(freeHost.scrollWidth).toBeLessThanOrEqual(freeHost.clientWidth + 1)
		// Compare against plain textarea (no cols) and a width utility (w-75) on the same panel at 390 px.
		input.removeAttribute('cols')
		const plainBox = freeHost.getBoundingClientRect()
		freeHost.classList.add('w-75')
		const utilityBox = freeHost.getBoundingClientRect()
		freeHost.classList.remove('w-75')
		input.setAttribute('cols', '18')
		expect(plainBox.width).toBeLessThan(frameBox.width - 32)
		expect(authoredBox.width).toBeLessThan(plainBox.width)
		expect(authoredBox.width).toBeLessThan(utilityBox.width)
	})

	it.each([390, 1280])(
		'drives the snap toolbar by mouse, touch, and keyboard at %i px',
		async (width) => {
			await stageMedia({ motion: false })
			await page.viewport(width, 844)
			await buildShowcase()
			await enterShowcaseRegion('Floater')
			const host = requireValue(document.getElementById('floater-snap-host'))
			const grip = requireValue(host.querySelector<HTMLButtonElement>('[data-vn-grip]'))
			const toolbar = requireValue(host.querySelector<HTMLElement>('[role="toolbar"]'))
			const group = requireValue(toolbar.querySelector<HTMLElement>('.btn-group'))
			const floater = createVeneerFloater(host)
			host.scrollIntoView({ behavior: 'instant', block: 'center' })
			await waitForPaint()

			// Press cycles bottom-end -> bottom -> bottom-start -> start (upright), and three more reach end (upright).
			for (const place of ['bottom', 'bottom-start', 'start'] as const) {
				await userEvent.click(grip)
				expect(floater.place).toBe(place)
			}
			expect(toolbar.getAttribute('aria-orientation')).toBe('vertical')
			expect(group.classList.contains('btn-group-vertical')).toBe(true)
			for (const place of ['top-start', 'top', 'top-end', 'end'] as const) {
				await userEvent.click(grip)
				expect(floater.place).toBe(place)
			}
			expect(toolbar.getAttribute('aria-orientation')).toBe('vertical')
			expect(group.classList.contains('btn-group-vertical')).toBe(true)

			// Keyboard arrows, Home, and Escape on an active drag.
			grip.focus()
			await pressKeys('{ArrowUp}')
			expect(floater.place).toBe('top-end')
			expect(toolbar.getAttribute('aria-orientation')).toBeNull()
			expect(group.classList.contains('btn-group')).toBe(true)
			await pressKeys('{Home}')
			expect(floater.place).toBe('bottom-end')
			requireValue(host.parentElement).scrollIntoView({ behavior: 'instant', block: 'center' })
			await waitForPaint()
			expect(grip.contains(readHit(grip) ?? null), `hit at ${width}px`).toBe(true)

			// Escape aborts an active drag back to bottom-end.
			await dragFloaterPointer(grip, 'mouse', 0, -140, {
				beforeRelease: () => pressKeys('{Escape}'),
			})
			expect(floater.captured).toBe(false)
			expect(floater.place).toBe('bottom-end')

			// Mouse drag to top-end, then touch drag to bottom.
			await dragFloaterPointer(grip, 'mouse', 0, -180)
			expect(floater.place).toBe('top-end')
			await dragFloaterPointer(grip, 'touch', -240, 220)
			expect(floater.place).toBe('bottom-start')
		},
	)

	it.each([
		{ width: 390, host: 'floater-snap-host' },
		{ width: 1280, host: 'floater-snap-host' },
		{ width: 390, host: 'floater-window-host' },
		{ width: 1280, host: 'floater-window-host' },
	])(
		'rests $host upright at the left edge and at the right edge at $width px after a drag that drifts',
		async ({ width, host: id }) => {
			await stageMedia({ motion: false })
			await page.viewport(width, 844)
			await buildShowcase()
			await enterShowcaseRegion('Floater')
			await userEvent.click(requireValue(document.querySelector('[data-floater-toggle]')))
			const host = requireValue(document.getElementById(id))
			const grip = requireValue(host.querySelector<HTMLButtonElement>('[data-vn-grip]'))
			const toolbar = requireValue(host.querySelector<HTMLElement>('[role="toolbar"]'))
			requireValue(document.getElementById('floater-snap')).scrollIntoView({
				behavior: 'instant',
				block: 'center',
			})
			await waitForPaint()
			// The page binds the window tools alone; the demo boot binds the other bar.
			const floaters = id === 'floater-snap-host' ? [createVeneerFloater(host)] : []
			for (const [side, drift] of [
				[-1, 0.4],
				[1, 0.12],
				[-1, -0.12],
				[1, -0.1],
			] as const) {
				grip.focus()
				await pressKeys('{Home}')
				await pressKeys('{ArrowLeft}')
				expect(host.dataset.vnPlace).toBe('bottom')
				const room = readFloaterGeometry(host)
				await dragFloaterPointer(
					grip,
					'touch',
					side * room.inline * 0.38,
					-room.block * (0.5 + drift * 0.5),
					{ beforeRelease: () => waitForDelay(VENEER_FLOATER_LEAD.time + 20) },
				)
				expect(host.dataset.vnPlace, `${side} ${drift}`).toBe(side < 0 ? 'start' : 'end')
				expect(toolbar.getAttribute('aria-orientation')).toBe('vertical')
			}
			for (const floater of floaters) floater.destroy()
		},
	)

	it.each([390, 1280])(
		'drives the free note panel by mouse, touch, and keyboard at %i px',
		async (width) => {
			await stageMedia({ motion: false })
			await page.viewport(width, 844)
			await buildShowcase()
			await enterShowcaseRegion('Floater')
			const host = requireValue(document.getElementById('floater-free-host'))
			const grip = requireValue(host.querySelector<HTMLButtonElement>('[data-vn-grip]'))
			const input = requireValue(host.querySelector<HTMLTextAreaElement>('#floater-note-input'))
			const floater = createVeneerFloater(host)
			host.scrollIntoView({ behavior: 'instant', block: 'center' })
			await waitForPaint()

			expect(floater.place).toBe('top-start')
			expect(input.placeholder).toBe('Pallet 3 arrived wet.')
			await userEvent.fill(input, 'Checked at gate 2.')
			expect(input.value).toBe('Checked at gate 2.')
			requireValue(host.parentElement).scrollIntoView({ behavior: 'instant', block: 'center' })
			await waitForPaint()
			expect(grip.contains(readHit(grip) ?? null), `free hit at ${width}px`).toBe(true)

			// Mouse drag rests at a free point.
			await dragFloaterPointer(grip, 'mouse', 45, 35)
			expect(floater.place).toBeUndefined()
			expect(floater.point.inline).toBeGreaterThan(0)
			expect(floater.point.block).toBeGreaterThan(0)

			// Press from a free point goes to the first corner, then next corner.
			await userEvent.click(grip)
			expect(floater.place).toBe('top-start')
			await userEvent.click(grip)
			expect(floater.place).toBe('top-end')

			// Touch drag rests at a free point.
			await dragFloaterPointer(grip, 'touch', -40, 40)
			expect(floater.place).toBeUndefined()

			// Arrow keys move 5 percent of the room; Home returns to top-start.
			await userEvent.click(grip)
			expect(floater.place).toBe('top-start')
			grip.focus()
			await pressKeys('{ArrowRight}{ArrowDown}')
			expect(floater.place).toBeUndefined()
			expect(floater.point.inline).toBeCloseTo(0.05, 5)
			expect(floater.point.block).toBeCloseTo(0.05, 5)
			await pressKeys('{Home}')
			expect(floater.place).toBe('top-start')
		},
	)

	it.each([390, 1280])(
		'toggles window tools, stands one gap under the showcase banner, keeps the place across visits, and cleans up on destroy at %i px',
		async (width) => {
			await stageMedia({ motion: false })
			await page.viewport(width, 844)
			await buildShowcase()
			await enterShowcaseRegion('Floater')
			const toggle = requireValue(
				document.querySelector<HTMLInputElement>('#floater-window-toggle'),
			)
			const status = requireValue(
				document.querySelector<HTMLOutputElement>('#floater-window-status'),
			)
			const host = requireValue(document.getElementById('floater-window-host'))
			const grip = requireValue(host.querySelector<HTMLButtonElement>('[data-vn-grip]'))
			const banner = requireValue(document.querySelector<HTMLElement>('[data-workbench-banner]'))

			expect(status.value).toBe('No place kept.')
			expect(host.classList.contains('d-none')).toBe(true)

			await userEvent.click(toggle)
			await waitForPaint()
			expect(host.classList.contains('d-none')).toBe(false)
			expect(host.hasAttribute('style')).toBe(false)

			// Move by press, keyboard, mouse, and touch, verifying banner clearance and storage persistence.
			await userEvent.click(grip)
			expect(status.value).toBe('Kept for the next visit: bottom.')
			expect(localStorage.getItem(STORAGE_KEY)).toBe('"bottom"')

			grip.focus()
			await pressKeys('{ArrowRight}{ArrowUp}')
			await waitForPaint()
			expect(host.getAttribute('data-vn-place')).toBe('end')
			await pressKeys('{ArrowUp}')
			await waitForPaint()
			expect(host.getAttribute('data-vn-place')).toBe('top-end')
			expect(status.value).toBe('Kept for the next visit: top-end.')
			expect(host.getBoundingClientRect().top - banner.getBoundingClientRect().bottom).toBeCloseTo(
				16,
				0,
			)

			await dragFloaterPointer(grip, 'mouse', 0, 560)
			await waitForPaint()
			expect(host.getAttribute('data-vn-place')).toBe('bottom-end')
			expect(status.value).toBe('Kept for the next visit: bottom-end.')

			await dragFloaterPointer(grip, 'touch', 0, -560)
			await waitForPaint()
			expect(host.getAttribute('data-vn-place')).toBe('top-end')
			expect(status.value).toBe('Kept for the next visit: top-end.')

			// Destroy and rebuild showcase: stored place restores on the next visit.
			destroyShowcase()
			await buildShowcase()
			await enterShowcaseRegion('Floater')
			const nextToggle = requireValue(
				document.querySelector<HTMLInputElement>('#floater-window-toggle'),
			)
			const nextStatus = requireValue(
				document.querySelector<HTMLOutputElement>('#floater-window-status'),
			)
			const nextHost = requireValue(document.getElementById('floater-window-host'))
			const nextBanner = requireValue(
				document.querySelector<HTMLElement>('[data-workbench-banner]'),
			)
			expect(nextStatus.value).toBe('Kept for the next visit: top-end.')
			expect(nextHost.getAttribute('data-vn-place')).toBe('top-end')
			await userEvent.click(nextToggle)
			await waitForPaint()
			expect(
				nextHost.getBoundingClientRect().top - nextBanner.getBoundingClientRect().bottom,
			).toBeCloseTo(16, 0)
			// Switching off hides the tools and leaves no inline style.
			await userEvent.click(nextToggle)
			expect(nextHost.classList.contains('d-none')).toBe(true)
			expect(nextHost.hasAttribute('style')).toBe(false)
		},
	)
})

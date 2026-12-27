import { requireValue, waitForCondition, waitForDelay } from '@orkestrel/test'
import {
	clickAccessible,
	parkPointer,
	pressKeys,
	readStyle,
	releaseTouch,
	sendTouch,
} from '@orkestrel/test/browser'
import { createBootstrapToast } from '@src/browser'
import { Toasts } from '@app/browser'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { PACK_STORAGE } from '../../../../app/browser/constants.js'
import markup from '../../../../app/browser/sections/toasts.html?raw'
import {
	readPaintedContrast,
	COMPONENT_WAIT,
	applyPack,
	applyTheme,
	buildShowcase,
	collectShownToasts,
	enterShowcaseRegion,
	readToastFit,
	resetShowcase,
	resolveSpecimen,
	waitForPaint,
} from '../../../setupBrowser.js'

const VIEWPORT = Object.freeze({ width: innerWidth, height: innerHeight })

describe('Toasts', () => {
	describe('page', () => {
		beforeEach(async () => {
			await page.viewport(1280, 844)
			await buildShowcase()
			await enterShowcaseRegion('Toasts')
			await applyPack(false)
			await applyTheme('light')
			await parkPointer()
		})

		afterEach(async () => {
			await releaseTouch()
			localStorage.removeItem(PACK_STORAGE)
			await resetShowcase(VIEWPORT)
		})

		it('shows no toast in the stack before a press, and an opaque tint, titled, and one-line toast at the bottom end on their buttons', async () => {
			const stack = page.getByRole('group', { name: 'Notifications', exact: true }).element()
			expect(stack.querySelectorAll('.toast')).toHaveLength(0)
			await clickAccessible('button', 'Tint')
			await clickAccessible('button', 'Title')
			await clickAccessible('button', 'Line')
			await waitForCondition(
				'three toasts show',
				() => collectShownToasts(stack).length === 3,
				COMPONENT_WAIT,
			)
			const [tint, titled, line] = collectShownToasts(stack)
			expect(requireValue(tint).innerText).toContain('Invoice INV-2048 is paid.')
			expect(requireValue(tint).querySelectorAll('svg')).toHaveLength(1)
			expect(requireValue(titled).querySelector('strong')?.innerText).toBe('Loading bay 2')
			expect(requireValue(titled).querySelector('time')?.innerText).toMatch(/^\d{2}:\d{2}$/u)
			expect(requireValue(line).innerText.trim()).toBe('Rate saved.')
			expect(requireValue(line).offsetWidth).toBeLessThan(requireValue(titled).offsetWidth)
			for (const toast of [tint, titled, line].map((node) => requireValue(node))) {
				const box = toast.getBoundingClientRect()
				expect(box.right).toBe(document.documentElement.clientWidth - 16)
				expect(box.bottom).toBeLessThanOrEqual(innerHeight - 16)
				expect(box.top).toBeGreaterThan(innerHeight / 2)
				// Three color channels and no fourth: the toast covers the text under it.
				expect(readStyle(toast, 'background-color').split(',')).toHaveLength(3)
			}
			expect(
				readPaintedContrast(requireValue(tint?.querySelector('[data-vn-toast-text]'))),
			).toBeGreaterThan(4.5)
		})

		it('shows an avatar beside the name and the message of its toast', async () => {
			const stack = page.getByRole('group', { name: 'Notifications', exact: true }).element()
			await clickAccessible('button', 'Avatar')
			await waitForCondition('the toast shows', () => collectShownToasts(stack).length === 1)
			const toast = requireValue(collectShownToasts(stack)[0])
			const avatar = requireValue(toast.querySelector<HTMLElement>('.avatar'))
			const name = requireValue(toast.querySelector<HTMLElement>('[data-vn-toast-title]'))
			expect(avatar.offsetWidth).toBe(avatar.offsetHeight)
			expect(avatar.getBoundingClientRect().right).toBeLessThan(name.getBoundingClientRect().left)
			expect(name.innerText).toBe('Lena Moss')
			expect(toast.innerText).toContain('Can you check the customs form?')
		})

		it(
			'keeps the Undo toast, brings the invoice back on Undo, and commits the archive on a dismissal and on Escape with its reason',
			{ timeout: 30_000 },
			async () => {
				const figure = resolveSpecimen('Toast with Undo')
				const stack = page.getByRole('group', { name: 'Invoice receipts', exact: true }).element()
				const line = requireValue(figure.querySelector('[role="status"]'))
				const height = figure.offsetHeight
				expect(line.textContent).toBe('INV-2048 is open.')

				await clickAccessible('button', 'Archive')
				await waitForCondition('the toast shows', () => collectShownToasts(stack).length === 1)
				await waitForPaint()
				expect(line.textContent).toBe('INV-2048 waits for Undo.')
				const [toast] = collectShownToasts(stack)
				expect(requireValue(toast).getAttribute('data-bs-autohide')).toBe('false')
				await clickAccessible('button', 'Undo')
				await waitForCondition('the toast leaves', () => stack.querySelector('.toast') === null)
				expect(line.textContent).toBe('INV-2048 is open.')

				await clickAccessible('button', 'Archive')
				await waitForCondition('the toast shows', () => collectShownToasts(stack).length === 1)
				await waitForPaint()
				await clickAccessible('button', 'Close notification')
				await waitForCondition('the archive commits', () => stack.querySelector('.toast') === null)
				expect(line.textContent).toBe('INV-2048 is archived (dismiss).')

				await clickAccessible('button', 'Reset')
				expect(line.textContent).toBe('INV-2048 is open.')
				await clickAccessible('button', 'Archive')
				await waitForCondition('the toast shows', () => collectShownToasts(stack).length === 1)
				await waitForPaint()
				requireValue(stack.querySelector<HTMLElement>('[data-toasts-undo]')).focus()
				await pressKeys('{Escape}')
				await waitForCondition('the archive commits', () => stack.querySelector('.toast') === null)
				expect(line.textContent).toBe('INV-2048 is archived (escape).')
				expect(figure.offsetHeight).toBe(height)
			},
		)

		it('turns the toast that waits on the work into its result in the same place', async () => {
			const stack = page.getByRole('group', { name: 'Export receipts', exact: true }).element()
			await clickAccessible('button', 'Export')
			await waitForCondition(
				'the work shows',
				() => stack.querySelector('.toast .spinner-border') !== null,
			)
			const working = requireValue(stack.querySelector<HTMLElement>('.toast'))
			expect(working.innerText.trim()).toBe('Exporting 24 manifests.')
			expect(working.getAttribute('data-bs-autohide')).toBe('false')
			await waitForCondition(
				'the result shows',
				() => working.innerText.trim() === '24 manifests exported.',
				COMPONENT_WAIT,
			)
			expect([...stack.querySelectorAll('.toast')]).toStrictEqual([working])
			expect(working.querySelector('.spinner-border')).toBeNull()
			expect(working.getAttribute('data-bs-autohide')).not.toBe('false')
		})

		it(
			'draws the time left on a line that stops under the pointer, a finger, and keyboard focus',
			{ timeout: 30_000 },
			async () => {
				const stack = page.getByRole('group', { name: 'Gate receipts', exact: true }).element()
				await clickAccessible('button', 'Start')
				await waitForCondition('the toast shows', () => collectShownToasts(stack).length === 1)
				const toast = requireValue(collectShownToasts(stack)[0])
				const line = requireValue(toast.querySelector('[data-vn-toast-time]'))
				const [state] = line.getAnimations()
				const time = requireValue(state)
				await waitForCondition('the line runs', () => time.playState === 'running')
				expect(readStyle(line, 'animation-duration')).toBe('8s')

				await userEvent.hover(toast)
				await waitForCondition('the pointer stops the line', () => time.playState === 'paused')
				const held = line.getBoundingClientRect().width
				await waitForDelay(200)
				expect(line.getBoundingClientRect().width).toBe(held)
				await parkPointer()
				await waitForCondition('the line runs on', () => time.playState === 'running')

				await sendTouch('touchStart', toast)
				await waitForCondition('a finger stops the line', () => time.playState === 'paused')
				await sendTouch('touchEnd')
				await waitForCondition('the line runs on', () => time.playState === 'running')

				const close = requireValue(toast.querySelector<HTMLElement>('.btn-close'))
				await pressKeys('{Shift}')
				close.focus()
				expect(close.matches(':focus-visible')).toBe(true)
				await waitForCondition('keyboard focus stops the line', () => time.playState === 'paused')
				close.blur()
				await waitForCondition('the line runs on', () => time.playState === 'running')
			},
		)

		it('stops the long text at five lines and keeps the close button whole at 320 px', async () => {
			await page.viewport(320, 844)
			await waitForPaint()
			const stack = page.getByRole('group', { name: 'Customs receipts', exact: true }).element()
			await clickAccessible('button', 'Open')
			await waitForCondition('the toast shows', () => collectShownToasts(stack).length === 1)
			const toast = requireValue(collectShownToasts(stack)[0])
			expect(readToastFit(toast)).toStrictEqual({
				close: [21, 21],
				whole: true,
				lines: 5,
				scrolls: true,
			})
			expect(toast.offsetWidth).toBe(document.documentElement.clientWidth - 32)
			expect(document.documentElement.scrollWidth).toBe(document.documentElement.clientWidth)
			expect(toast.getAttribute('data-bs-autohide')).toBe('false')
		})

		it('brings a dismissed toast back on Reset, which rests while its toast stands', async () => {
			const figure = resolveSpecimen('Header with an icon')
			const toast = requireValue(figure.querySelector<HTMLElement>('.toast'))
			const reset = requireValue(figure.querySelector<HTMLButtonElement>('[data-toasts-reset]'))
			expect(reset.disabled).toBe(true)
			await clickAccessible('button', 'Close the build pipeline toast')
			await waitForCondition('Reset is ready', () => !reset.disabled, COMPONENT_WAIT)
			expect(readStyle(toast, 'display')).toBe('none')
			await clickAccessible('button', 'Reset the build pipeline toast')
			await waitForCondition(
				'the toast shows again',
				() => readStyle(toast, 'opacity') === '1',
				COMPONENT_WAIT,
			)
			expect(toast.innerText).toContain('Release 4.2.0 deployed to the staging cluster.')
			expect(reset.disabled).toBe(true)
			expect(document.activeElement).toBe(toast.querySelector('.btn-close'))
		})

		it('gives the corner to the live toast or to the stack, and never to both', async () => {
			const stack = page.getByRole('group', { name: 'Notifications', exact: true }).element()
			const live = requireValue(document.querySelector<HTMLElement>('#toasts-live-toast'))
			await clickAccessible('button', 'Tint')
			await waitForCondition('the stack shows', () => collectShownToasts(stack).length === 1)
			await clickAccessible('button', 'Show')
			await waitForCondition('the stack empties', () => stack.querySelector('.toast') === null)
			await waitForPaint()
			expect(readStyle(live, 'display')).toBe('block')
			await clickAccessible('button', 'Line')
			await waitForCondition(
				'the live toast leaves and the stack shows',
				() => readStyle(live, 'display') === 'none' && collectShownToasts(stack).length === 1,
				COMPONENT_WAIT,
			)
		})
	})

	it('starts nothing until a press and returns the authored toasts and an empty stack on destroy', async () => {
		const host = document.createElement('div')
		host.innerHTML = markup
		document.body.append(host)
		const before = host.innerHTML
		const toasts = new Toasts(host)
		try {
			expect(toasts.element).toBe(host)
			expect(host.innerHTML).toBe(before)
			requireValue(host.querySelector<HTMLElement>('[data-toasts-export]')).click()
			requireValue(host.querySelector<HTMLElement>('[data-toasts-archive]')).click()
			expect(host.querySelectorAll('[data-vn-toaster] > .toast')).toHaveLength(2)
			toasts.destroy()
			toasts.destroy()
			expect(toasts.destroyed).toBe(true)
			expect(host.innerHTML).toBe(before)
			requireValue(host.querySelector<HTMLElement>('[data-toasts-export]')).click()
			// The work answers after 600 ms, so 800 ms reads whether destroy stopped it.
			await waitForDelay(800)
			expect(host.innerHTML).toBe(before)
		} finally {
			toasts.destroy()
			host.remove()
		}
	})

	it('restores a dismissed toast on destroy and holds its geometry at 390 px and 1200 px', async () => {
		const rects: Record<string, readonly number[]> = {}
		await page.viewport(1280, 844)
		await buildShowcase()
		await enterShowcaseRegion('Toasts')
		await applyPack(false)
		await applyTheme('light')
		try {
			const figure = resolveSpecimen('Header with an icon')
			const toast = requireValue(figure.querySelector<HTMLElement>('.toast'))
			const reset = requireValue(figure.querySelector<HTMLButtonElement>('[data-toasts-reset]'))
			for (const width of [390, 1200]) {
				await page.viewport(width, 844)
				await waitForPaint()
				const toastBox = toast.getBoundingClientRect()
				const resetBox = reset.getBoundingClientRect()
				rects[`rest-${width}`] = [
					Math.round(toastBox.width * 10) / 10,
					Math.round(toastBox.height * 10) / 10,
					Math.round(resetBox.width * 10) / 10,
					Math.round(resetBox.height * 10) / 10,
				]
			}
			expect(rects).toStrictEqual({
				'rest-390': [324, 106, 55.1, 31],
				'rest-1200': [350, 85, 55.1, 31],
			})
		} finally {
			localStorage.removeItem(PACK_STORAGE)
			await resetShowcase(VIEWPORT)
		}
		const host = document.createElement('div')
		host.innerHTML = markup
		document.body.append(host)
		const toasts = new Toasts(host)
		const first = requireValue(host.querySelector<HTMLElement>('.toast'))
		const reset = requireValue(host.querySelector<HTMLButtonElement>('[data-toasts-reset]'))
		try {
			createBootstrapToast(first, { animation: false }).hide()
			await waitForCondition(
				'the toast hides before destroy',
				() => !first.classList.contains('show') && !reset.disabled,
				COMPONENT_WAIT,
			)
			toasts.destroy()
			await waitForCondition(
				'destroy restores the dismissed toast',
				() => first.classList.contains('show') && !first.classList.contains('hide'),
				COMPONENT_WAIT,
			)
			expect(reset.disabled).toBe(true)
		} finally {
			toasts.destroy()
			createBootstrapToast(first).dispose()
			host.remove()
		}
	})
})

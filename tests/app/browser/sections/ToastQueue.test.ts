import { requireValue, waitForCondition, waitForDelay } from '@orkestrel/test'
import {
	clickAccessible,
	parkPointer,
	pressKeys,
	readStyle,
	releaseTouch,
	sendProtocol,
	sendTouch,
	tapTouch,
	waitForFrame,
} from '@orkestrel/test/browser'
import { ToastQueue } from '@app/browser'
import { ATTRIBUTE_NAMES, TOKEN_NAMES } from '@src/core'
import { VENEER_TOASTER_EVENTS } from '@src/browser'
import { afterEach, beforeEach, describe, expect, it, onTestFinished } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { PACK_STORAGE } from '../../../../app/browser/constants.js'
import markup from '../../../../app/browser/sections/toast-queue.html?raw'
import {
	readPaintedContrast,
	COMPONENT_WAIT,
	applyPack,
	applyTheme,
	buildShowcase,
	collectShownToasts,
	enterShowcaseRegion,
	resetShowcase,
	resolveSpecimen,
	waitForPaint,
} from '../../../setupBrowser.js'

const VIEWPORT = Object.freeze({ width: innerWidth, height: innerHeight })

describe('ToastQueue', () => {
	describe('page', () => {
		beforeEach(async () => {
			await page.viewport(1280, 844)
			await buildShowcase()
			await enterShowcaseRegion('Toast queue')
			await applyPack(false)
			await applyTheme('light')
			await parkPointer()
		})

		afterEach(async () => {
			await releaseTouch()
			localStorage.removeItem(PACK_STORAGE)
			await resetShowcase(VIEWPORT)
		})

		it('starts empty, shows two receipts and counts the rest, admits an alert at once with its glyph, pauses under the pointer, and clears on the second press', async () => {
			const stack = page.getByRole('group', { name: 'Receipts', exact: true }).element()
			expect(stack.querySelectorAll('.toast')).toHaveLength(0)
			expect(readStyle(stack, 'position')).toBe('fixed')
			await clickAccessible('button', 'Push')
			await waitForCondition('the first press shows a receipt', () =>
				collectShownToasts(stack).some((toast) => toast.innerText.trim() === 'Receipt saved.'),
			)
			await clickAccessible('button', 'Silent')
			await clickAccessible('button', 'Push')
			await waitForCondition(
				'one receipt waits behind two shown ones',
				() => stack.textContent.includes('1 more') && collectShownToasts(stack).length === 2,
			)
			expect(collectShownToasts(stack).map((toast) => toast.innerText.trim())).toStrictEqual([
				'Receipt saved.',
				'Background receipt saved.',
			])
			expect(collectShownToasts(stack)[1]?.hasAttribute('data-vn-silent')).toBe(true)

			await clickAccessible('button', 'Alert')
			await waitForCondition(
				'the alert passes the waiting receipt',
				() => collectShownToasts(stack).length === 3,
			)
			const alert = requireValue(stack.querySelector<HTMLElement>('[data-vn-severity="alert"]'))
			const glyph = requireValue(alert.querySelector<SVGElement>('svg'))
			expect(glyph.getBoundingClientRect().width).toBeGreaterThan(12)
			const words = requireValue(alert.querySelector('[data-vn-toast-text]'))
			await waitForCondition(
				'the alert fades in to a readable text',
				() => readPaintedContrast(words) > 4.5,
			)
			expect(stack.getAttribute('data-vn-toaster-queued')).toBe('1')

			expect(stack.hasAttribute('data-vn-paused')).toBe(false)
			await userEvent.hover(alert)
			await waitForCondition('the pointer pauses the stack', () =>
				stack.hasAttribute('data-vn-paused'),
			)
			await parkPointer()
			await waitForCondition(
				'the stack runs on',
				() => !stack.hasAttribute('data-vn-paused'),
				COMPONENT_WAIT,
			)

			const figure = resolveSpecimen('Receipts with a shared pause')
			const strip = requireValue(figure.querySelector<HTMLElement>('[data-toast-queue-line]'))
			const line = requireValue(figure.querySelector<HTMLOutputElement>('output[role="status"]'))
			const clear = requireValue(
				figure.querySelector<HTMLButtonElement>('[data-toast-queue-clear]'),
			)
			await clickAccessible('button', 'Clear')
			await waitForPaint()
			expect([clear.textContent.trim(), clear.classList.contains('btn-danger')]).toStrictEqual([
				'Clear',
				true,
			])
			expect([line.textContent, strip.dataset.vnTone]).toStrictEqual([
				'Press Clear again to drop every receipt.',
				'warning',
			])
			expect(stack.querySelector('[data-vn-severity="alert"]')).toBe(alert)
			await clickAccessible('button', 'Clear')
			await waitForCondition('the stack empties', () => stack.querySelector('.toast') === null)
			expect([
				clear.classList.contains('btn-body'),
				line.textContent,
				strip.dataset.vnTone,
			]).toStrictEqual([true, 'Receipts are admitted.', 'secondary'])
			expect(stack.textContent).not.toContain('more')
		})

		it('refuses each receipt while the switch is on, and drops the refusal line when it goes off', async () => {
			const figure = resolveSpecimen('Receipts with a shared pause')
			const line = requireValue(figure.querySelector<HTMLElement>('[data-toast-queue-line]'))
			const stack = page.getByRole('group', { name: 'Receipts', exact: true }).element()
			const height = figure.offsetHeight
			await clickAccessible('switch', 'Refuse new receipts')
			expect(line.innerText.trim()).toBe('Receipts are refused.')
			await clickAccessible('button', 'Push')
			await waitForCondition(
				'the line names the refusal',
				() => line.innerText.trim() === 'Receipt refused.',
			)
			expect(stack.querySelectorAll('.toast')).toHaveLength(0)
			await waitForPaint()
			expect(readPaintedContrast(requireValue(line.lastElementChild))).toBeGreaterThan(4.5)
			await clickAccessible('switch', 'Refuse new receipts')
			expect(line.innerText.trim()).toBe('Receipts are admitted.')
			expect(figure.offsetHeight).toBe(height)
			await clickAccessible('button', 'Push')
			await waitForCondition(
				'the next receipt shows',
				() => collectShownToasts(stack).length === 1,
				COMPONENT_WAIT,
			)
		})

		it('holds a receipt behind the open dialog and shows it after the dialog closes', async () => {
			const stack = page.getByRole('group', { name: 'Receipts', exact: true }).element()
			await clickAccessible('button', 'Dialog')
			await expect
				.element(page.getByRole('dialog', { name: 'Hold receipts', exact: true }))
				.toBeVisible()
			await waitForPaint()
			await clickAccessible('button', 'Queue')
			await waitForDelay(400)
			expect(collectShownToasts(stack)).toHaveLength(0)
			expect(stack.querySelectorAll('.toast')).toHaveLength(1)
			await clickAccessible('button', 'Close')
			await waitForCondition(
				'the receipt shows',
				() => collectShownToasts(stack)[0]?.innerText.trim() === 'Receipt queued from the dialog.',
				COMPONENT_WAIT,
			)
		})

		it('shows one toast that counts the arrivals of a repeated key', async () => {
			const stack = page.getByRole('group', { name: 'Scanner receipts', exact: true }).element()
			await clickAccessible('button', 'Repeat')
			await waitForCondition('the toast shows', () => collectShownToasts(stack).length === 1)
			const toast = requireValue(collectShownToasts(stack)[0])
			const count = requireValue(toast.querySelector<HTMLElement>('[data-vn-toast-arrivals]'))
			expect(count.innerText).toBe('5')
			await clickAccessible('button', 'Repeat')
			expect(count.innerText).toBe('10')
			expect([...stack.querySelectorAll('.toast')]).toStrictEqual([toast])
		})

		it(
			'moves the stack to each of six positions, spans the width under sm, and puts the later receipt first in descending order',
			{ timeout: 30_000 },
			async () => {
				const stack = page.getByRole('group', { name: 'Truck receipts', exact: true }).element()
				const body = requireValue(
					resolveSpecimen('Position and order').querySelector<HTMLElement>('.card-body'),
				)
				const select = page.getByRole('combobox', { name: 'Position', exact: true })
				// Each row holds the share of the free height over the stack and of the free width before it.
				for (const [name, block, inline] of [
					['Top start', 0, 0],
					['Top center', 0, 0.5],
					['Top end', 0, 1],
					['Bottom start', 1, 0],
					['Bottom center', 1, 0.5],
					['Bottom end', 1, 1],
				] as const) {
					await page.viewport(1280, 844)
					await select.selectOptions(name)
					await waitForCondition(
						`${name} shows two receipts`,
						() => collectShownToasts(stack).length === 2,
						COMPONENT_WAIT,
					)
					expect(body.scrollWidth).toBe(body.clientWidth)
					const width = document.documentElement.clientWidth
					for (const toast of collectShownToasts(stack)) {
						const box = toast.getBoundingClientRect()
						expect(box.left).toBeCloseTo(16 + (width - 32 - box.width) * inline, 0)
					}
					const box = stack.getBoundingClientRect()
					expect(box.height).toBeLessThan(innerHeight / 2)
					expect(box.top).toBeCloseTo((innerHeight - box.height) * block, 0)

					await page.viewport(390, 844)
					await waitForFrame()
					const narrow = stack.getBoundingClientRect()
					expect([Math.round(narrow.left), narrow.width]).toStrictEqual([
						0,
						document.documentElement.clientWidth,
					])
					for (const toast of collectShownToasts(stack))
						expect(toast.offsetWidth).toBe(document.documentElement.clientWidth - 32)
					expect(narrow.top).toBeCloseTo((innerHeight - narrow.height) * block, 0)
				}

				await page.viewport(1280, 844)
				expect(collectShownToasts(stack).map((toast) => toast.innerText.trim())).toStrictEqual([
					'Truck 1 checked in.',
					'Truck 2 checked in.',
				])
				await userEvent.click(
					requireValue(document.querySelector('label[for="toast-queue-descending"]')),
				)
				await waitForCondition(
					'the order turns',
					() =>
						collectShownToasts(stack)
							.map((toast) => toast.innerText.trim())
							.join(' ') === 'Truck 2 checked in. Truck 1 checked in.',
					COMPONENT_WAIT,
				)
			},
		)

		it('moves the focus to the first receipt and back on the shortcut, and dismisses a receipt on a sideways swipe', async () => {
			const stack = page.getByRole('group', { name: 'Yard receipts', exact: true }).element()
			const send = page.getByRole('button', { name: 'Send', exact: true }).element()
			// The swipe binds only on a device that takes touch.
			await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 })
			await clickAccessible('button', 'Send')
			await waitForCondition('the receipt shows', () => collectShownToasts(stack).length === 1)
			const toast = requireValue(collectShownToasts(stack)[0])
			expect(document.activeElement).toBe(send)
			await pressKeys('{Control>}j{/Control}')
			expect(document.activeElement).toBe(toast.querySelector('.btn-close'))
			await pressKeys('{Control>}j{/Control}')
			expect(document.activeElement).toBe(send)

			// The swipe starts on the text, which is a scroller.
			const text = requireValue(toast.querySelector<HTMLElement>('.toast-body'))
			await sendTouch('touchStart', text, { x: 20, y: 10 })
			await sendTouch('touchMove', text, { x: 70, y: 10 })
			await sendTouch('touchMove', text, { x: 140, y: 10 })
			await sendTouch('touchEnd')
			await waitForCondition('the swipe dismisses it', () => stack.querySelector('.toast') === null)
		})

		it('draws the time left under a receipt of one line, holds it while the pointer rests on the stack, and closes the receipt at its end, at 390 px and 1280 px', async () => {
			const stack = page.getByRole('group', { name: 'Gate receipts', exact: true }).element()
			const figure = resolveSpecimen('Time left')
			for (const width of [1280, 390]) {
				await page.viewport(width, 844)
				await waitForPaint()
				requireValue(figure.querySelector('button')).focus()
				await pressKeys('{Enter}')
				await waitForCondition('the receipt shows', () => collectShownToasts(stack).length === 1)
				const toast = requireValue(collectShownToasts(stack)[0])
				const text = requireValue(toast.querySelector<HTMLElement>('[data-vn-toast-text]'))
				expect(text.innerText).toBe('Gate 7 closes at 09:40.')
				expect(text.getClientRects()).toHaveLength(1)
				expect(text.clientHeight).toBeLessThan(50)
				expect(toast.offsetWidth).toBeLessThan(350)
				await waitForCondition(
					'the receipt fades in to a readable text',
					() => readPaintedContrast(text) > 4.5,
				)
				const line = requireValue(toast.querySelector('[data-vn-toast-time]'))
				const [state] = line.getAnimations()
				const time = requireValue(state)
				await waitForCondition('the line runs', () => time.playState === 'running')
				const full = line.getBoundingClientRect().width
				await waitForCondition(
					'the line shortens',
					() => line.getBoundingClientRect().width < full - 2,
					COMPONENT_WAIT,
				)
				await userEvent.hover(toast)
				await waitForCondition('the pointer stops the line', () => time.playState === 'paused')
				const held = line.getBoundingClientRect().width
				await waitForDelay(200)
				expect(line.getBoundingClientRect().width).toBe(held)
				await parkPointer()
				await waitForCondition('the line runs on', () => time.playState === 'running')
				await waitForCondition(
					'the receipt closes at the end of its line',
					() => stack.querySelector('.toast') === null,
					{ budget: 12_000 },
				)
			}
		}, 60_000)

		it('scrolls the field clear of a receipt that lands over it and keeps room at the foot of the page at 390 px', async () => {
			// The runner's page sets `html { padding: 0 }` outside every layer, which hides the room that
			// the sheet gives the root, so the case runs with that sheet off.
			const reset = requireValue(
				[...document.querySelectorAll('style')].find((style) =>
					style.textContent.trim().startsWith('html {\n  padding: 0;'),
				)?.sheet,
			)
			reset.disabled = true
			onTestFinished(() => {
				reset.disabled = false
			})
			await page.viewport(390, 844)
			await waitForPaint()
			const stack = page.getByRole('group', { name: 'Note receipts', exact: true }).element()
			const field = page.getByRole('textbox', { name: 'Note for the driver', exact: true })
			const rest = document.documentElement.scrollHeight
			field.element().scrollIntoView({ block: 'end', behavior: 'instant' })
			await tapTouch(field.element())
			const before = field.element().getBoundingClientRect()
			expect(innerHeight - before.bottom).toBeLessThan(40)
			await pressKeys('{Enter}')
			await waitForCondition('the receipt shows', () => collectShownToasts(stack).length === 1)
			await waitForPaint()
			const toast = requireValue(collectShownToasts(stack)[0]).getBoundingClientRect()
			// The field stood under the receipt before the page scrolled.
			expect(before.bottom).toBeGreaterThan(toast.top)
			expect(field.element().getBoundingClientRect().bottom).toBeLessThanOrEqual(toast.top)
			expect(document.activeElement).toBe(field.element())
			const room = Math.round(innerHeight - stack.getBoundingClientRect().top)
			expect(document.documentElement.scrollHeight).toBe(rest + room)
		})
	})

	it('names every attribute, slot, method, event, and token of the engine in the reference table', () => {
		const template = document.createElement('template')
		template.innerHTML = markup
		const names = new Set(
			[...template.content.querySelectorAll('dl > dt')].flatMap((name) =>
				name.textContent.split(',').map((part) => part.trim()),
			),
		)
		expect([...names]).toStrictEqual(
			expect.arrayContaining([
				...Object.values(ATTRIBUTE_NAMES.veneer.toaster),
				...Object.values(VENEER_TOASTER_EVENTS),
				...Object.values(TOKEN_NAMES.veneer.toast),
				...Object.values(TOKEN_NAMES.veneer.toaster),
				...['limit', 'delay', 'order', 'swipeable', 'shortcut', 'overlay', 'describe(count)', 'on'],
				...['text', 'title', 'template', 'autohide', 'severity', 'silent', 'key'],
				...['push(input)', 'clear()', 'destroy()', 'toasts', 'swipes', 'hold', 'holds', 'room'],
				...['element', 'destroyed'],
			]),
		)
	})

	it('starts nothing until a press and returns the stack and every control on destroy', () => {
		const host = document.createElement('div')
		host.innerHTML = markup
		document.body.append(host)
		const before = host.innerHTML
		const queue = new ToastQueue(host)
		try {
			expect(queue.element).toBe(host)
			expect(host.innerHTML).toBe(before)
			const select = requireValue(host.querySelector('select'))
			const refuse = requireValue(host.querySelector<HTMLInputElement>('#toast-queue-refuse'))
			select.selectedIndex = 0
			select.dispatchEvent(new Event('change', { bubbles: true }))
			expect(host.querySelectorAll('[data-vn-toaster] > .toast')).toHaveLength(2)
			refuse.click()
			expect(host.innerHTML).not.toBe(before)
			queue.destroy()
			queue.destroy()
			expect(queue.destroyed).toBe(true)
			expect(host.innerHTML).toBe(before)
			expect([select.selectedIndex, refuse.checked]).toStrictEqual([5, false])
			requireValue(host.querySelector<HTMLElement>('[data-toast-queue-push]')).click()
			expect(host.innerHTML).toBe(before)
		} finally {
			queue.destroy()
			host.remove()
		}
	})
})

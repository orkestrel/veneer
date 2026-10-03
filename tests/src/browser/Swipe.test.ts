import { createRecorder } from '@orkestrel/test'
import { build, createPointerEvent } from '@orkestrel/test/browser'
import { cdp } from 'vitest/browser'
import { describe, expect, it } from 'vitest'
import { Swipe } from '@src/browser'

describe('Swipe', () => {
	it.each([false, true])(
		'retains a shared pointer class until the last owner: author=%s',
		async (author) => {
			await cdp().send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 })
			const host = build('div', { classes: author ? 'pointer-event' : '' })
			const first = new Swipe(host)
			const end = createRecorder<readonly []>()
			const second = new Swipe(host, { end: end.handler })
			try {
				expect(host.classList.contains('pointer-event')).toBe(true)
				first.destroy()
				expect(second.destroyed).toBe(false)
				expect(host.classList.contains('pointer-event')).toBe(true)
				host.dispatchEvent(createPointerEvent('pointerup', { pointerType: 'touch', clientX: 80 }))
				expect(end.count).toBe(1)
				second.destroy()
				expect(host.classList.contains('pointer-event')).toBe(author)
			} finally {
				first.destroy()
				second.destroy()
				await cdp().send('Emulation.setTouchEmulationEnabled', { enabled: false })
			}
		},
	)
	it.each([
		['touch', 40, false],
		['touch', 41, true],
		['pen', -41, true],
		['mouse', 80, false],
	] as const)(
		'recognizes %s displacement %s with a strict threshold',
		async (pointerType, distance, accepted) => {
			await cdp().send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 })
			const host = build('div')
			const calls = createRecorder<readonly [string]>()
			const swipe = new Swipe(host, {
				left: () => calls.handler('left'),
				right: () => calls.handler('right'),
				end: () => calls.handler('end'),
			})
			try {
				expect(navigator.maxTouchPoints).toBe(1)
				expect(host.classList.contains('pointer-event')).toBe(true)
				host.dispatchEvent(createPointerEvent('pointerdown', { pointerType, clientX: 100 }))
				host.dispatchEvent(
					createPointerEvent('pointerup', { pointerType, clientX: 100 + distance }),
				)
				expect(calls.calls).toEqual(
					accepted ? [[distance > 0 ? 'right' : 'left'], ['end']] : [['end']],
				)
				swipe.destroy()
				swipe.destroy()
				expect(swipe.destroyed).toBe(true)
				expect(swipe.element).toBe(host)
				expect(host.classList.contains('pointer-event')).toBe(false)
				host.dispatchEvent(createPointerEvent('pointerup', { pointerType: 'touch', clientX: 300 }))
				expect(calls.count).toBe(accepted ? 2 : 1)
			} finally {
				swipe.destroy()
				await cdp().send('Emulation.setTouchEmulationEnabled', { enabled: false })
			}
		},
	)
	it('keeps an existing pointer class and refuses unsupported input', async () => {
		await cdp().send('Emulation.setTouchEmulationEnabled', { enabled: false })
		const host = build('div', { classes: 'pointer-event' })
		const end = createRecorder<readonly []>()
		const swipe = new Swipe(host, { end: end.handler })
		try {
			expect('ontouchstart' in document.documentElement || navigator.maxTouchPoints > 0).toBe(false)
			host.dispatchEvent(createPointerEvent('pointerup', { pointerType: 'touch', clientX: 80 }))
			expect(end.count).toBe(0)
			swipe.destroy()
			expect(host.className).toBe('pointer-event')
		} finally {
			swipe.destroy()
		}
	})
})

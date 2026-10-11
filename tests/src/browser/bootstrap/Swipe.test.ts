import type { TranscriptCheckpoint } from '../../../setupBrowser.js'
import { createRecorder, requireValue } from '@orkestrel/test'
import { build, createPointerEvent } from '@orkestrel/test/browser'
import { cdp } from 'vitest/browser'
import { describe, expect, it } from 'vitest'
import { Swipe } from '@src/browser'
import { compareTranscripts, createHelperOracle, recordTranscript } from '../../../setupBrowser.js'

describe('Swipe', () => {
	it.each([false, true])(
		'matches Bootstrap pointer support with ontouchstart alone: present=%s',
		async (present) => {
			await cdp().send('Emulation.setTouchEmulationEnabled', { enabled: false })
			const host = build('div', { attributes: { id: 'swipe' } })
			const oracle = await createHelperOracle(host.outerHTML)
			const expectedHost = requireValue(oracle.root.querySelector<HTMLElement>('#swipe'))
			const transcripts: Array<readonly TranscriptCheckpoint[]> = []
			document.body.append(host)
			try {
				for (const element of [expectedHost, host]) {
					const root = element.ownerDocument.documentElement
					const realm = requireValue(element.ownerDocument.defaultView)
					const calls = createRecorder<readonly []>()
					let swipe: Swipe | undefined
					expect(realm.navigator.maxTouchPoints).toBe(0)
					expect(typeof realm.PointerEvent).toBe('function')
					expect('ontouchstart' in root).toBe(false)
					try {
						if (present) root.ontouchstart = calls.handler
						transcripts.push(
							await recordTranscript(element, (checkpoint) => {
								if (element === expectedHost)
									oracle.helper('swipe', [element, { endCallback: calls.handler }])
								else swipe = new Swipe(element, { end: calls.handler })
								checkpoint('swipe-support')
								element.dispatchEvent(
									createPointerEvent('pointerdown', { pointerType: 'touch', clientX: 100 }),
								)
								const prevented = !element.dispatchEvent(
									createPointerEvent('pointerup', { pointerType: 'touch', clientX: 100 }),
								)
								checkpoint('swipe-release', [
									{ path: '$', property: 'calls', value: JSON.stringify(calls.calls) },
									{ path: '$', property: 'prevented', value: String(prevented) },
								])
							}),
						)
						expect(element.classList.contains('pointer-event')).toBe(present)
						expect(calls.calls).toEqual(present ? [[]] : [])
					} finally {
						swipe?.destroy()
						if (present) Reflect.deleteProperty(root, 'ontouchstart')
					}
				}
				expect(
					compareTranscripts(requireValue(transcripts[0]), requireValue(transcripts[1]), []),
				).toEqual({ differences: [], unused: [] })
			} finally {
				oracle.destroy()
				host.remove()
			}
		},
	)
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

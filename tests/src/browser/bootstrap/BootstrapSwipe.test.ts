import type { TranscriptCheckpoint } from '../../../setupBrowser.js'
import { createRecorder, createTeardown, requireValue } from '@orkestrel/test'
import { build, createPointerEvent, sendProtocol } from '@orkestrel/test/browser'
import { describe, expect, it } from 'vitest'
import { BootstrapSwipe } from '@src/browser'
import { compareTranscripts, createHelperOracle, recordTranscript } from '../../../setupBrowser.js'

describe('Swipe', () => {
	it.each([false, true])('exposes the swipe hold with supported input=%s', async (supported) => {
		await sendProtocol('Emulation.setTouchEmulationEnabled', {
			enabled: supported,
			maxTouchPoints: 1,
		})
		const host = build('div')
		const end = createRecorder<readonly []>()
		const swipe = new BootstrapSwipe(host, { end: end.handler })
		try {
			const hold = requireValue(swipe.hold)
			hold.attributes.acquire(host, 'data-export-proof')
			host.setAttribute('data-export-proof', 'held')
			host.dispatchEvent(createPointerEvent('pointerup', { pointerType: 'touch', clientX: 80 }))
			expect(end.count).toBe(supported ? 1 : 0)
			expect(host.classList.contains('pointer-event')).toBe(supported)
			swipe.destroy()
			expect(swipe.hold).toBe(hold)
			expect(host.hasAttribute('data-export-proof')).toBe(false)
			expect(host.classList.contains('pointer-event')).toBe(false)
		} finally {
			swipe.destroy()
			await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: false })
		}
	})
	it.each([
		{ present: false },
		{
			present: true,
			install(root: HTMLElement, handler: () => void) {
				root.ontouchstart = handler
			},
		},
	])(
		'matches Bootstrap pointer support with ontouchstart alone: present=$present',
		async ({ present, install }) => {
			await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: false })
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
					const teardown = createTeardown()
					expect(realm.navigator.maxTouchPoints).toBe(0)
					expect(typeof realm.PointerEvent).toBe('function')
					expect('ontouchstart' in root).toBe(false)
					try {
						install?.(root, calls.handler)
						teardown.add(() => {
							Reflect.deleteProperty(root, 'ontouchstart')
						})
						transcripts.push(
							await recordTranscript(element, (checkpoint) => {
								if (element === expectedHost)
									oracle.helper('swipe', [element, { endCallback: calls.handler }])
								else {
									const swipe = new BootstrapSwipe(element, { end: calls.handler })
									teardown.add(() => swipe.destroy())
								}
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
						await teardown.destroy()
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
			await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 })
			const host = build('div', { classes: author ? 'pointer-event' : '' })
			const first = new BootstrapSwipe(host)
			const end = createRecorder<readonly []>()
			const second = new BootstrapSwipe(host, { end: end.handler })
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
				await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: false })
			}
		},
	)
	it.each([
		['touch', 40, false],
		['touch', 41, true],
	] as const)(
		'recognizes %s displacement %s with a strict threshold',
		async (pointerType, distance, accepted) => {
			await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 })
			const host = build('div')
			const calls = createRecorder<readonly [string]>()
			const swipe = new BootstrapSwipe(host, {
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
				await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: false })
			}
		},
	)
	it.each([
		['pen', -41],
		['pen', 41],
		['mouse', 80],
		['mouse', -80],
	] as const)(
		'matches Bootstrap pointer recognition for %s displacement %s',
		async (pointerType, distance) => {
			await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 })
			const host = build('div', { attributes: { id: 'swipe' } })
			const oracle = await createHelperOracle(host.outerHTML)
			const expectedHost = requireValue(oracle.root.querySelector<HTMLElement>('#swipe'))
			const transcripts: Array<readonly TranscriptCheckpoint[]> = []
			document.body.append(host)
			try {
				for (const element of [expectedHost, host]) {
					const calls = createRecorder<readonly [string]>()
					const teardown = createTeardown()
					try {
						transcripts.push(
							await recordTranscript(element, (checkpoint) => {
								if (element === expectedHost)
									oracle.helper('swipe', [
										element,
										{
											leftCallback: () => calls.handler('left'),
											rightCallback: () => calls.handler('right'),
											endCallback: () => calls.handler('end'),
										},
									])
								else {
									const swipe = new BootstrapSwipe(element, {
										left: () => calls.handler('left'),
										right: () => calls.handler('right'),
										end: () => calls.handler('end'),
									})
									teardown.add(() => swipe.destroy())
								}
								element.dispatchEvent(
									createPointerEvent('pointerdown', { pointerType, clientX: 100 }),
								)
								element.dispatchEvent(
									createPointerEvent('pointerup', { pointerType, clientX: 100 + distance }),
								)
								checkpoint('swipe-recognition', [
									{ path: '$', property: 'calls', value: JSON.stringify(calls.calls) },
								])
							}),
						)
					} finally {
						await teardown.destroy()
					}
				}
				expect(
					compareTranscripts(requireValue(transcripts[0]), requireValue(transcripts[1]), []),
				).toEqual({ differences: [], unused: [] })
			} finally {
				oracle.destroy()
				host.remove()
				await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: false })
			}
		},
	)
	it('keeps an existing pointer class and refuses unsupported input', async () => {
		await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: false })
		const host = build('div', { classes: 'pointer-event' })
		const end = createRecorder<readonly []>()
		const swipe = new BootstrapSwipe(host, { end: end.handler })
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

import type { TranscriptCheckpoint } from '../../../setupBrowser.js'
import { createRecorder, createTeardown, requireValue } from '@orkestrel/test'
import { build, createPointerEvent, sendProtocol } from '@orkestrel/test/browser'
import { describe, expect, it } from 'vitest'
import { BootstrapSwipe } from '@src/browser'
import { readDepartures } from '../../../setup.js'
import {
	compareTranscripts,
	createHelperOracle,
	DepartureLedger,
	recordTranscript,
} from '../../../setupBrowser.js'
import guide from '../../../../guides/veneer.md?raw'

const ledger = new DepartureLedger(readDepartures(guide, 'Engine departures'), 'BootstrapSwipe')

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
			swipe.dispose()
			expect(swipe.hold).toBe(hold)
			expect(host.hasAttribute('data-export-proof')).toBe(false)
			expect(host.classList.contains('pointer-event')).toBe(false)
		} finally {
			swipe.dispose()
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
									teardown.add(() => swipe.dispose())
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
				first.dispose()
				expect(second.isDisposed()).toBe(false)
				expect(host.classList.contains('pointer-event')).toBe(true)
				host.dispatchEvent(createPointerEvent('pointerup', { pointerType: 'touch', clientX: 80 }))
				expect(end.count).toBe(1)
				second.dispose()
				expect(host.classList.contains('pointer-event')).toBe(author)
			} finally {
				first.dispose()
				second.dispose()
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
				swipe.dispose()
				swipe.dispose()
				expect(swipe.isDisposed()).toBe(true)
				expect(swipe.element).toBe(host)
				expect(host.classList.contains('pointer-event')).toBe(false)
				host.dispatchEvent(createPointerEvent('pointerup', { pointerType: 'touch', clientX: 300 }))
				expect(calls.count).toBe(accepted ? 2 : 1)
			} finally {
				swipe.dispose()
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
									teardown.add(() => swipe.dispose())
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
	it.each([
		{
			scenario: 'swipe:pair',
			events: [
				['pointerdown', { pointerType: 'touch', pointerId: 2, clientX: 100 }],
				['pointerdown', { pointerType: 'touch', pointerId: 3, clientX: 300, isPrimary: false }],
				['pointerup', { pointerType: 'touch', pointerId: 2, clientX: 100 }],
				['pointerup', { pointerType: 'touch', pointerId: 3, clientX: 300, isPrimary: false }],
			],
		},
		{
			scenario: 'swipe:cancel',
			events: [
				['pointerdown', { pointerType: 'touch', pointerId: 2, clientX: 100 }],
				['pointercancel', { pointerType: 'touch', pointerId: 2 }],
				['pointerup', { pointerType: 'mouse', pointerId: 1, clientX: 100 }],
			],
		},
		{
			scenario: 'swipe:entry',
			events: [['pointerup', { pointerType: 'touch', pointerId: 2, clientX: 100 }]],
		},
	] as const)(
		'calls no direction for a press that moved no distance in $scenario, where Bootstrap calls one',
		async ({ scenario, events }) => {
			await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 })
			const host = build('div', { attributes: { id: 'swipe' } })
			const oracle = await createHelperOracle(host.outerHTML)
			const expectedHost = requireValue(oracle.root.querySelector<HTMLElement>('#swipe'))
			const expectedCalls = createRecorder<readonly [string]>()
			const actualCalls = createRecorder<readonly [string]>()
			document.body.append(host)
			oracle.helper('swipe', [
				expectedHost,
				{
					leftCallback: () => expectedCalls.handler('left'),
					rightCallback: () => expectedCalls.handler('right'),
					endCallback: () => expectedCalls.handler('end'),
				},
			])
			const swipe = new BootstrapSwipe(host, {
				left: () => actualCalls.handler('left'),
				right: () => actualCalls.handler('right'),
				end: () => actualCalls.handler('end'),
			})
			try {
				for (const element of [expectedHost, host])
					for (const [name, options] of events)
						element.dispatchEvent(createPointerEvent(name, options))
				const [expected, actual] = [expectedCalls, actualCalls].map((recorder) => [
					{
						label: scenario,
						readings: [
							{ path: '$', property: 'calls', value: JSON.stringify(recorder.calls.flat()) },
						],
					},
				])
				const rows = ledger.rows.filter(
					(row) => row.scenario.startsWith('swipe:') && row.scenario === scenario,
				)
				expect(rows).toHaveLength(1)
				expect(ledger.compare(requireValue(expected), requireValue(actual), rows)).toEqual({
					differences: [],
					unused: [],
				})
			} finally {
				swipe.dispose()
				oracle.destroy()
				host.remove()
				await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: false })
			}
		},
	)
	it('recognizes the next primary press after a release the host never received', async () => {
		await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 })
		const host = build('div')
		const calls = createRecorder<readonly [string]>()
		const swipe = new BootstrapSwipe(host, {
			left: () => calls.handler('left'),
			right: () => calls.handler('right'),
		})
		try {
			host.dispatchEvent(
				createPointerEvent('pointerdown', { pointerType: 'touch', pointerId: 2, clientX: 300 }),
			)
			host.dispatchEvent(
				createPointerEvent('pointerdown', { pointerType: 'touch', pointerId: 3, clientX: 100 }),
			)
			host.dispatchEvent(
				createPointerEvent('pointerup', { pointerType: 'touch', pointerId: 3, clientX: 160 }),
			)
			expect(calls.calls).toEqual([['right']])
		} finally {
			swipe.dispose()
			await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: false })
		}
	})
	it('consumes every selected departure', () => {
		expect(ledger.unused).toEqual([])
		expect(ledger.unproven).toEqual([])
	})
	it('keeps an existing pointer class and refuses unsupported input', async () => {
		await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: false })
		const host = build('div', { classes: 'pointer-event' })
		const end = createRecorder<readonly []>()
		const swipe = new BootstrapSwipe(host, { end: end.handler })
		try {
			expect('ontouchstart' in document.documentElement || navigator.maxTouchPoints > 0).toBe(false)
			host.dispatchEvent(createPointerEvent('pointerup', { pointerType: 'touch', clientX: 80 }))
			expect(end.count).toBe(0)
			swipe.dispose()
			expect(host.className).toBe('pointer-event')
		} finally {
			swipe.dispose()
		}
	})
})

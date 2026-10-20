import type { ComponentEvent } from '@src/browser'
import type { OracleStep, StepTarget } from '../../../setupBrowser.js'
import {
	createBootstrapPlugins,
	createBootstrapToastPlugin,
	VeneerRegistry,
	createVeneer,
	createBootstrapToast,
} from '@src/browser'
import { readDepartures } from '../../../setup.js'
import { createRecorder, requireValue, waitForDelay, waitForEvent } from '@orkestrel/test'
import { build, createPointerEvent, parkPointer, render } from '@orkestrel/test/browser'
import { beforeEach, describe, expect, it } from 'vitest'
import {
	DepartureLedger,
	buildToast,
	createOracle,
	recordTranscript,
	recordWindowErrors,
	runSteps,
} from '../../../setupBrowser.js'
import guide from '../../../../guides/veneer.md?raw'
import 'bootstrap/dist/css/bootstrap.css'

// Oracle steps own interaction; a pointer left by another file must not hold dismissal.
beforeEach(parkPointer)

/** Drives the same real delays and mouseout events through either family method adapter. */
export async function driveToast(
	target: StepTarget,
	element: Element,
	method: string,
	args: readonly unknown[],
): Promise<void> {
	if (method === 'wait') return
	if (method === 'absence') {
		await waitForDelay(60)
		return
	}
	if (method === 'delay') {
		const [duration] = args
		if (typeof duration !== 'number') throw new Error('Missing toast delay')
		await waitForDelay(duration)
		return
	}
	if (method === 'mouseout') {
		const [selector] = args
		const related =
			typeof selector === 'string' ? requireValue(target.root.querySelector(selector)) : null
		element.dispatchEvent(createPointerEvent('mouseout', { bubbles: true, relatedTarget: related }))
		return
	}
	await target.call(element, method, args)
}

/** Drives one toast scenario against Bootstrap and the engine with identical markup and steps. */
export async function compareToast(
	steps: readonly OracleStep[],
	fade: boolean | 'default' = false,
	automatic = false,
	veto = false,
	planted = false,
	vetoShow = false,
	delay = 30,
) {
	const root = build('div')
	const fixture = buildToast({ fade: fade === true }, automatic)
	if (fade === 'default') fixture.element.removeAttribute('data-bs-animation')
	fixture.element.setAttribute('data-bs-delay', String(delay))
	root.append(
		fixture.element,
		build('button', { attributes: { id: 'outside', type: 'button' }, text: 'Outside' }),
	)
	const oracle = await createOracle({ plugin: 'Toast', markup: root.outerHTML })
	const expectedRoot = requireValue(oracle.root.querySelector('div'))
	const expectedHost = requireValue(expectedRoot.querySelector('.toast'))
	oracle.call(expectedHost, 'isShown')
	document.body.append(root)
	const engine = createVeneer(root, { plugins: createBootstrapPlugins() })
	const toast = createBootstrapToast(fixture.element, {
		on: {
			show: (event) => {
				if (vetoShow) event.preventDefault()
			},
			hide: (event) => {
				if (veto) event.preventDefault()
			},
		},
	})
	if (veto) expectedHost.addEventListener('hide.bs.toast', (event) => event.preventDefault())
	if (vetoShow) expectedHost.addEventListener('show.bs.toast', (event) => event.preventDefault())
	if (planted)
		fixture.element.addEventListener('show.bs.toast', () =>
			fixture.element.classList.add('planted'),
		)
	try {
		requireValue(expectedRoot.querySelector<HTMLElement>('#outside')).focus()
		const expected = await runSteps(
			{
				root: expectedRoot,
				call: (element, method, args) =>
					driveToast({ ...oracle, root: expectedRoot }, element, method, args),
			},
			steps,
		)
		requireValue(root.querySelector<HTMLElement>('#outside')).focus()
		const actual = await runSteps(
			{
				root,
				call: (element, method, args) =>
					driveToast(
						{
							root,
							call(_element, operation) {
								if (operation === 'show') toast.show()
								else if (operation === 'hide') toast.hide()
								else if (operation === 'dispose') toast.destroy()
								else throw new Error(`Unknown toast method ${operation}`)
							},
						},
						element,
						method,
						args,
					),
			},
			steps,
		)
		return {
			expected,
			actual,
			comparison: ledger.compare(expected, actual, []),
		}
	} finally {
		toast.destroy()
		engine.destroy()

		root.remove()
		oracle.destroy()
	}
}

describe('Toast', () => {
	it('matches a vetoed show without shown events or class writes', async () => {
		const result = await compareToast(
			[
				{ action: 'call', selector: '.toast', method: 'show' },
				{ action: 'call', method: 'absence' },
			],
			false,
			true,
			false,
			false,
			true,
		)
		expect(result.comparison).toEqual({ differences: [], unused: [] })
		expect(
			result.actual
				.flatMap((checkpoint) => checkpoint.readings)
				.filter((reading) => reading.property.endsWith('.name')),
		).toEqual([{ path: '$/div[1]', property: 'events[0].name', value: 'show.bs.toast' }])
		expect(result.actual[0]?.readings).toContainEqual({
			path: '$/div[1]',
			property: 'events[0].defaultPrevented',
			value: 'true',
		})
		expect(
			result.actual
				.flatMap((checkpoint) => checkpoint.readings)
				.filter((reading) => reading.property.startsWith('writes')),
		).toEqual([])
	})
	it('matches re-show cancellation of the pending automatic dismissal', async () => {
		// Each 200 ms window stays below the 300 ms delay; together they cross the old deadline.
		const result = await compareToast(
			[
				{ action: 'call', selector: '.toast', method: 'show', until: 'shown.bs.toast' },
				{ action: 'call', method: 'delay', arguments: [200] },
				{ action: 'call', selector: '.toast', method: 'show', until: 'shown.bs.toast' },
				{ action: 'call', method: 'delay', arguments: [200] },
				{ action: 'call', method: 'wait', until: 'hidden.bs.toast' },
			],
			false,
			true,
			false,
			false,
			false,
			300,
		)
		expect(result.comparison).toEqual({ differences: [], unused: [] })
		for (const index of [1, 3]) {
			expect(result.actual[index]?.readings).toContainEqual({
				path: '$/div[1]',
				property: 'class',
				value: '["show","toast"]',
			})
			expect(
				result.actual[index]?.readings.filter((reading) => reading.property.endsWith('.name')),
			).toEqual([])
		}
		expect(result.actual[4]?.readings).toContainEqual({
			path: '$/div[1]',
			property: 'events[1].name',
			value: 'hidden.bs.toast',
		})
	})
	it('matches mouseover cancellation of the pending automatic dismissal', async () => {
		const result = await compareToast(
			[
				{ action: 'call', selector: '.toast', method: 'show', until: 'shown.bs.toast' },
				{ action: 'hover', selector: '.toast' },
				{ action: 'call', method: 'absence' },
				{ action: 'call', selector: '.toast', method: 'mouseout', arguments: ['#outside'] },
				{ action: 'call', method: 'wait', until: 'hidden.bs.toast' },
			],
			false,
			true,
		)
		expect(result.comparison).toEqual({ differences: [], unused: [] })
		expect(result.actual[2]?.readings).toContainEqual({
			path: '$/div[1]',
			property: 'class',
			value: '["show","toast"]',
		})
		expect(
			result.actual[2]?.readings.filter((reading) => reading.property.endsWith('.name')),
		).toEqual([])
	})
	it.each(['both leave', 'focus leaves', 'pointer leaves'])(
		'matches combined interactions when %s',
		async (scenario) => {
			const steps: OracleStep[] = [
				{ action: 'call', selector: '.toast', method: 'show', until: 'shown.bs.toast' },
				{ action: 'hover', selector: '.toast' },
				{ action: 'focus', selector: '#first' },
				scenario === 'focus leaves'
					? { action: 'focus', selector: '#outside' }
					: {
							action: 'call',
							selector: '.toast',
							method: 'mouseout',
							arguments: scenario === 'both leave' ? [] : ['#outside'],
						},
				{ action: 'call', method: 'absence' },
				scenario === 'focus leaves'
					? { action: 'call', selector: '.toast', method: 'mouseout', arguments: ['#outside'] }
					: { action: 'focus', selector: '#outside' },
				{ action: 'call', method: 'wait', until: 'hidden.bs.toast' },
			]
			const result = await compareToast(steps, false, true)
			expect(result.comparison).toEqual({ differences: [], unused: [] })
			expect(result.actual[4]?.readings).toContainEqual({
				path: '$/div[1]',
				property: 'class',
				value: '["show","toast"]',
			})
			expect(
				result.actual[4]?.readings.filter((reading) => reading.property.endsWith('.name')),
			).toEqual([])
			expect(result.actual[6]?.readings).toContainEqual({
				path: '$/div[1]',
				property: 'events[1].name',
				value: 'hidden.bs.toast',
			})
		},
	)
	it('matches hide on a never-shown toast without events or writes', async () => {
		const result = await compareToast([{ action: 'call', selector: '.toast', method: 'hide' }])
		expect(result.comparison).toEqual({ differences: [], unused: [] })
		expect(
			result.actual[0]?.readings.filter(
				(reading) => reading.property.startsWith('events') || reading.property.startsWith('writes'),
			),
		).toEqual([])
	})
	it('matches default animation fade and showing writes', async () => {
		const result = await compareToast(
			[{ action: 'call', selector: '.toast', method: 'show', until: 'shown.bs.toast' }],
			'default',
		)
		expect(result.comparison).toEqual({ differences: [], unused: [] })
		expect(result.actual[0]?.readings).toContainEqual({
			path: '$/div[1]',
			property: 'class',
			value: '["fade","show","toast"]',
		})
		expect(
			result.actual[0]?.readings.some(
				(reading) => reading.property.startsWith('writes') && reading.value?.includes('showing'),
			),
		).toBe(true)
	})
	it('records orphan dismiss errors against Bootstrap', async () => {
		const root = render('<button type="button" data-bs-dismiss="toast">Dismiss</button>')
		const oracle = await createOracle({ plugin: 'Toast', markup: root.outerHTML })
		const expectedRoot = requireValue(oracle.root.querySelector('div'))
		document.body.append(root)
		const scope = createVeneer(root, { plugins: [createBootstrapToastPlugin()] })
		const bootstrapErrors = createRecorder<readonly [string]>()
		const engineErrors = createRecorder<readonly [string]>()
		const stopBootstrap = recordWindowErrors(oracle.window, (event) =>
			bootstrapErrors.handler(event.message),
		)
		const stopEngine = recordWindowErrors(window, (event) => engineErrors.handler(event.message))
		try {
			const steps: readonly OracleStep[] = [
				{ action: 'click', selector: '[data-bs-dismiss="toast"]' },
			]
			const expected = await runSteps({ ...oracle, root: expectedRoot }, steps)
			const actual = await runSteps({ root, call() {} }, steps)
			const bootstrap = expected.map((checkpoint) => ({
				label: 'toast:orphan-dismiss',
				readings: [
					...checkpoint.readings,
					{ path: '$', property: 'errors', value: String(bootstrapErrors.count) },
				],
			}))
			const engine = actual.map((checkpoint) => ({
				label: 'toast:orphan-dismiss',
				readings: [
					...checkpoint.readings,
					{ path: '$', property: 'errors', value: String(engineErrors.count) },
				],
			}))
			const rows = ledger.rows.filter((row) => row.scenario === 'toast:orphan-dismiss')
			expect(bootstrapErrors.count).toBe(1)
			expect(engineErrors.count).toBe(0)
			expect(actual[0]?.readings).toContainEqual({
				path: '$',
				property: 'prevented',
				value: 'false',
			})
			expect(ledger.compare(bootstrap, engine, rows)).toEqual({ differences: [], unused: [] })
			expect(ledger.compare(bootstrap, engine, []).differences).toHaveLength(1)
			expect(ledger.compare(engine, engine, rows).unused).toHaveLength(1)
			const wrong = ledger.compare(
				bootstrap,
				engine,
				rows.map((row) => ({ ...row, engine: '1' })),
			)
			expect(wrong.differences.length).toBeGreaterThan(0)
			expect(wrong.unused).toHaveLength(1)
		} finally {
			stopBootstrap()
			stopEngine()
			scope.destroy()
			root.remove()
			oracle.destroy()
		}
	})
	it.each([false, true])('matches show and hide with animation=%s', async (fade) => {
		const result = await compareToast(
			[
				{ action: 'call', selector: '.toast', method: 'show', until: 'shown.bs.toast' },
				{ action: 'call', selector: '.toast', method: 'hide', until: 'hidden.bs.toast' },
			],
			fade,
		)
		expect(result.comparison).toEqual({ differences: [], unused: [] })
	})
	it.each([false, true])(
		'matches automatic dismissal after the 30 ms delay with animation=%s',
		async (fade) => {
			const result = await compareToast(
				[
					{ action: 'call', selector: '.toast', method: 'show', until: 'shown.bs.toast' },
					{ action: 'call', method: 'wait', until: 'hidden.bs.toast' },
				],
				fade,
				true,
			)
			expect(result.comparison).toEqual({ differences: [], unused: [] })
			expect(result.actual[1]?.readings).toContainEqual({
				path: '$/div[1]',
				property: 'events[1].name',
				value: 'hidden.bs.toast',
			})
		},
	)
	it('matches a hover hold through bounded no-hide windows and release outside the toast', async () => {
		const result = await compareToast(
			[
				{ action: 'hover', selector: '.toast' },
				{ action: 'call', selector: '.toast', method: 'show', until: 'shown.bs.toast' },
				{ action: 'call', method: 'absence' },
				{ action: 'call', selector: '.toast', method: 'mouseout', arguments: ['#first'] },
				{ action: 'call', method: 'absence' },
				{ action: 'hover', selector: '.toast' },
				{
					action: 'call',
					selector: '.toast',
					method: 'mouseout',
					arguments: ['#outside'],
				},
				{ action: 'call', method: 'wait', until: 'hidden.bs.toast' },
			],
			false,
			true,
		)
		expect(result.comparison).toEqual({ differences: [], unused: [] })
		for (const index of [2, 4])
			expect(result.actual[index]?.readings).toContainEqual({
				path: '$/div[1]',
				property: 'class',
				value: '["show","toast"]',
			})
	})
	it.each([false, true])(
		'matches focus hold through bounded no-hide windows with internal move=%s',
		async (internal) => {
			const steps: OracleStep[] = [
				{ action: 'call', selector: '.toast', method: 'show', until: 'shown.bs.toast' },
				{ action: 'focus', selector: '#first' },
				{ action: 'call', method: 'absence' },
			]
			if (internal)
				steps.push({ action: 'focus', selector: '#second' }, { action: 'call', method: 'absence' })
			steps.push(
				{ action: 'focus', selector: '#outside' },
				{ action: 'call', method: 'wait', until: 'hidden.bs.toast' },
			)
			const result = await compareToast(steps, false, true)
			expect(result.comparison).toEqual({ differences: [], unused: [] })
			expect(result.actual[2]?.readings).toContainEqual({
				path: '$/div[1]',
				property: 'class',
				value: '["show","toast"]',
			})
			expect(result.actual[internal ? 4 : 2]?.readings).toContainEqual({
				path: '$/div[1]',
				property: 'class',
				value: '["show","toast"]',
			})
		},
	)
	it('matches repeated show', async () => {
		const result = await compareToast(
			[
				{ action: 'call', selector: '.toast', method: 'show', until: 'shown.bs.toast' },
				{ action: 'call', selector: '.toast', method: 'show', until: 'shown.bs.toast' },
			],
			true,
		)
		expect(result.comparison).toEqual({ differences: [], unused: [] })
	})
	it('matches prevented hide', async () => {
		const result = await compareToast(
			[
				{ action: 'call', selector: '.toast', method: 'show', until: 'shown.bs.toast' },
				{ action: 'call', selector: '.toast', method: 'hide' },
			],
			false,
			false,
			true,
		)
		expect(result.comparison).toEqual({ differences: [], unused: [] })
		expect(result.actual[1]?.readings).toContainEqual({
			path: '$/div[1]',
			property: 'events[0].defaultPrevented',
			value: 'true',
		})
	})
	it('matches data API dismiss', async () => {
		const result = await compareToast(
			[
				{ action: 'call', selector: '.toast', method: 'show', until: 'shown.bs.toast' },
				{ action: 'click', selector: '[data-bs-dismiss]', until: 'hidden.bs.toast' },
			],
			true,
		)
		expect(result.comparison).toEqual({ differences: [], unused: [] })
	})
	it('matches disposal during scheduled hide through a bounded no-event window', async () => {
		const result = await compareToast(
			[
				{ action: 'call', selector: '.toast', method: 'show', until: 'shown.bs.toast' },
				{ action: 'call', selector: '.toast', method: 'dispose' },
				{ action: 'call', method: 'absence' },
			],
			false,
			true,
		)
		expect(result.comparison).toEqual({ differences: [], unused: [] })
		expect(
			result.actual[2]?.readings.filter((reading) => reading.property.endsWith('.name')),
		).toEqual([])
	})
	it('reddens an extra engine class write', async () => {
		const result = await compareToast(
			[{ action: 'call', selector: '.toast', method: 'show', until: 'shown.bs.toast' }],
			false,
			false,
			false,
			true,
		)
		expect(result.comparison.differences.length).toBeGreaterThan(0)
	})
	it('projects markup and explicit leaves and binds and tears down every hook', async () => {
		const fixture = buildToast()
		fixture.element.setAttribute(
			'data-bs-config',
			'{"animation":true,"autohide":false,"delay":5000}',
		)
		fixture.element.setAttribute('data-bs-delay', '10')
		document.body.append(fixture.element)
		const events = createRecorder<readonly [ComponentEvent]>()
		const toast = createBootstrapToast(fixture.element, {
			animation: false,
			dismiss: { automatic: true, delay: 30 },
			on: {
				show: events.handler,
				open: events.handler,
				hide: events.handler,
				close: events.handler,
			},
		})
		try {
			expect(createBootstrapToast(fixture.element)).toBe(toast)
			expect(toast.phase).toBe('hidden')
			const closed = waitForEvent<readonly [Event]>((listener) => {
				fixture.element.addEventListener('hidden.bs.toast', listener)
				return () => fixture.element.removeEventListener('hidden.bs.toast', listener)
			}, 'projected autohide')
			const start = performance.now()
			toast.show()
			expect(toast.phase).toBe('shown')
			expect(toast.visible).toBe(true)
			expect(fixture.element.classList.contains('fade')).toBe(false)
			await closed
			expect(performance.now() - start).toBeGreaterThanOrEqual(25)
			expect(events.calls.map(([event]) => event.type)).toEqual([
				'show.bs.toast',
				'shown.bs.toast',
				'hide.bs.toast',
				'hidden.bs.toast',
			])
			expect(toast.phase).toBe('hidden')
			toast.destroy()
			for (const name of ['show.bs.toast', 'shown.bs.toast', 'hide.bs.toast', 'hidden.bs.toast'])
				fixture.element.dispatchEvent(new Event(name))
			toast.show()
			toast.hide()
			expect(events.count).toBe(4)
			expect(toast.destroyed).toBe(true)
			expect(createBootstrapToast(fixture.element)).not.toBe(toast)
			new VeneerRegistry(document)
				.component(createBootstrapToastPlugin(), fixture.element)
				?.destroy()
		} finally {
			toast.destroy()

			fixture.element.remove()
		}
	})
	it('honors show veto without a class write', async () => {
		const fixture = buildToast()
		const toast = createBootstrapToast(fixture.element, {
			on: { show: (event) => event.preventDefault() },
		})
		try {
			const transcript = await recordTranscript(fixture.element, (checkpoint) => {
				toast.show()
				checkpoint('veto')
			})
			expect(toast.visible).toBe(false)
			expect(
				transcript[0]?.readings.filter((reading) => reading.property.startsWith('writes')),
			).toEqual([])
		} finally {
			toast.destroy()
		}
	})
	it('derives pending phases and observes a bounded no-completion-event window after destroy', async () => {
		const fixture = buildToast({ fade: true }, true)
		document.body.append(fixture.element)
		const opened = createRecorder<readonly [ComponentEvent]>()
		const toast = createBootstrapToast(fixture.element, { on: { open: opened.handler } })
		try {
			toast.show()
			expect(toast.phase).toBe('showing')
			expect(toast.visible).toBe(true)
			toast.destroy()
			await waitForDelay(60)
			expect(opened.count).toBe(0)
			expect(toast.phase).toBe('hidden')
			expect(toast.destroyed).toBe(true)
			expect(fixture.element.classList.contains('showing')).toBe(true)
			expect(fixture.element.classList.contains('show')).toBe(false)
		} finally {
			toast.destroy()

			fixture.element.remove()
		}
	})
	it('keeps explicit automatic false over markup true and observes bounded no-hide and no-write windows', async () => {
		const fixture = buildToast({ fade: true }, true)
		document.body.append(fixture.element)
		const toast = createBootstrapToast(fixture.element, { dismiss: { automatic: false } })
		try {
			await runSteps(
				{
					root: fixture.element,
					call() {
						toast.show()
					},
				},
				[{ action: 'call', method: 'show', until: 'shown.bs.toast' }],
			)
			await waitForDelay(60)
			expect(toast.phase).toBe('shown')
			toast.hide()
			expect(toast.phase).toBe('hiding')
			expect(toast.visible).toBe(false)
			toast.destroy()
			await waitForDelay(60)
			expect(fixture.element.classList.contains('hide')).toBe(false)
		} finally {
			toast.destroy()

			fixture.element.remove()
		}
	})
	it('replaces a markup-built lifetime with explicit hooks and keeps the configured lifetime', () => {
		const root = render(
			'<div id="configured" class="toast show" data-bs-animation="false"><button data-bs-dismiss="toast">Dismiss</button></div>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLElement>('#configured'))

		const scope = createVeneer(document, { plugins: createBootstrapPlugins() })
		const first = createRecorder<readonly [Event]>()
		const second = createRecorder<readonly [Event]>()
		try {
			requireValue(root.querySelector<HTMLElement>('button')).click()
			const automatic = createBootstrapToast(host)
			const configured = createBootstrapToast(host, { on: { open: first.handler } })
			expect(automatic.destroyed).toBe(true)
			expect(configured).not.toBe(automatic)
			expect(createBootstrapToast(host, { on: { open: second.handler } })).toBe(configured)
			host.dispatchEvent(new Event('shown.bs.toast'))
			expect(first.count).toBe(1)
			expect(second.count).toBe(0)
		} finally {
			new VeneerRegistry(document).component(createBootstrapToastPlugin(), host)?.destroy()
			scope.destroy()
			root.remove()
		}
	})
})

const ledger = new DepartureLedger(readDepartures(guide, 'Engine departures'), 'BootstrapToast')
it('hides on document overlay show only when opted in and releases the listener', async () => {
	const oracle = await createOracle({
		plugin: 'Toast',
		markup:
			'<div class="toast" data-bs-animation="false" data-bs-autohide="false"></div><div class="modal"></div>',
	})
	const expected = requireValue(oracle.root.querySelector('.toast'))
	const root = render(
		'<div class="toast" data-bs-animation="false"></div><div class="toast" data-bs-animation="false"></div><div class="modal"></div>',
	)
	document.body.append(root)
	const hosts = root.querySelectorAll<HTMLElement>('.toast')
	const opted = createBootstrapToast(requireValue(hosts[0]), {
		dismiss: { automatic: false, overlay: true },
	})
	const ordinary = createBootstrapToast(requireValue(hosts[1]), { dismiss: { automatic: false } })
	try {
		for (const name of ['show.bs.modal', 'show.bs.offcanvas']) {
			await oracle.call(expected, 'show')
			requireValue(oracle.root.querySelector('.modal')).dispatchEvent(
				new Event(name, { bubbles: true }),
			)
			opted.show()
			ordinary.show()
			requireValue(root.querySelector('.modal')).dispatchEvent(new Event(name, { bubbles: true }))
			expect(opted.visible).toBe(false)
			expect(ordinary.visible).toBe(true)
			const bootstrap = [
				{
					label: 'toast:overlay-dismiss',
					readings: [
						{ path: '$', property: 'visible', value: String(expected.classList.contains('show')) },
					],
				},
			]
			const engine = [
				{
					label: 'toast:overlay-dismiss',
					readings: [{ path: '$', property: 'visible', value: String(opted.visible) }],
				},
			]
			const rows = ledger.rows.filter((row) => row.scenario === 'toast:overlay-dismiss')
			expect(ledger.compare(bootstrap, engine, rows)).toEqual({ differences: [], unused: [] })
			expect(ledger.compare(bootstrap, engine, []).differences).toHaveLength(1)
		}
		opted.destroy()
		opted.element.classList.add('show')
		document.dispatchEvent(new Event('show.bs.modal'))
		expect(opted.element.classList.contains('show')).toBe(true)
	} finally {
		opted.destroy()
		ordinary.destroy()
		oracle.destroy()
		root.remove()
	}
})
it('consumes every selected departure', () => {
	expect(ledger.unused).toEqual([])
	expect(ledger.unproven).toEqual([])
})

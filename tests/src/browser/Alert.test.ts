import type { OracleStep } from '../../setupBrowser.js'
import {
	createBootstrapPlugins,
	createAlertPlugin,
	Registry,
	createAlert,
	createVeneer,
} from '@src/browser'
import { readDepartures } from '../../setup.js'
import { createRecorder, requireValue, waitForCondition, waitForDelay } from '@orkestrel/test'
import { build, render } from '@orkestrel/test/browser'
import { describe, expect, it } from 'vitest'
import {
	DepartureLedger,
	buildAlert,
	createOracle,
	recordTranscript,
	runSteps,
} from '../../setupBrowser.js'
import guide from '../../../guides/veneer.md?raw'
import 'bootstrap/dist/css/bootstrap.css'

/** Drives an alert scenario against Bootstrap and the engine with identical markup and steps. */
export async function compareAlert(
	fade: boolean,
	steps: readonly OracleStep[],
	veto = false,
	anchor = false,
	reduced = false,
	planted = false,
) {
	const root = build('div')
	const fixture = buildAlert({ fade })
	root.append(fixture.element)
	if (anchor) {
		root.append(
			build('a', { attributes: { href: '#alert', 'data-bs-dismiss': 'alert' }, text: 'Dismiss' }),
		)
	}
	if (reduced) root.append(build('style', { text: '.alert { transition: none !important; }' }))
	const oracle = await createOracle({ plugin: 'Alert', markup: root.outerHTML })
	const expectedRoot = requireValue(oracle.root.querySelector('div'))
	document.body.append(root)
	const engine = createVeneer(root, { plugins: createBootstrapPlugins() })
	const alert = createAlert(fixture.element, {
		on: {
			close: (event) => {
				if (veto) event.preventDefault()
			},
		},
	})
	const expectedHost = requireValue(expectedRoot.querySelector('.alert'))
	if (veto) expectedHost.addEventListener('close.bs.alert', (event) => event.preventDefault())
	if (planted)
		fixture.element.addEventListener('close.bs.alert', () =>
			fixture.element.classList.add('planted'),
		)
	try {
		fixture.element.getBoundingClientRect()
		expectedHost.getBoundingClientRect()
		const expected = await runSteps({ ...oracle, root: expectedRoot }, steps)
		const actual = await runSteps(
			{
				root,
				call() {
					alert.close()
				},
			},
			steps,
		)
		return { expected, actual, comparison: ledger.compare(expected, actual, []) }
	} finally {
		alert.destroy()
		engine.destroy()

		root.remove()
		oracle.destroy()
	}
}

describe('Alert', () => {
	it.each([false, true])(
		'matches data API dismissal with fade=%s and records detached completion',
		async (fade) => {
			const result = await compareAlert(fade, [
				{ action: 'click', selector: 'button', until: 'closed.bs.alert' },
			])
			expect(result.comparison).toEqual({ differences: [], unused: [] })
			expect(result.actual[0]?.readings).toContainEqual({
				path: '$/div[1]',
				property: 'events[1].name',
				value: 'closed.bs.alert',
			})
		},
	)
	it('matches programmatic close', async () => {
		const result = await compareAlert(false, [
			{ action: 'call', selector: '.alert', method: 'close', until: 'closed.bs.alert' },
		])
		expect(result.comparison).toEqual({ differences: [], unused: [] })
	})
	it('matches a prevented close', async () => {
		const result = await compareAlert(true, [{ action: 'click', selector: 'button' }], true)
		expect(result.comparison).toEqual({ differences: [], unused: [] })
		expect(result.actual[0]?.readings).toContainEqual({
			path: '$/div[1]',
			property: 'events[0].defaultPrevented',
			value: 'true',
		})
	})
	it('matches a delegated anchor dismissing its href target', async () => {
		const result = await compareAlert(
			true,
			[{ action: 'click', selector: 'a', host: '#alert', until: 'closed.bs.alert' }],
			false,
			true,
		)
		expect(result.comparison).toEqual({ differences: [], unused: [] })
	})
	it('matches reduced motion emulated by transition none', async () => {
		const result = await compareAlert(
			true,
			[{ action: 'click', selector: 'button', until: 'closed.bs.alert' }],
			false,
			false,
			true,
		)
		expect(result.comparison).toEqual({ differences: [], unused: [] })
	})
	it('reddens an extra engine class write', async () => {
		const result = await compareAlert(
			false,
			[{ action: 'call', selector: '.alert', method: 'close' }],
			false,
			false,
			false,
			true,
		)
		expect(result.comparison.differences.length).toBeGreaterThan(0)
	})
	it('binds hooks, derives state, removes synchronously without fade, and releases its registry', () => {
		const fixture = buildAlert()
		fixture.element.setAttribute('data-bs-animation', 'true')
		fixture.element.setAttribute('data-bs-config', '{"animation":true}')
		document.body.append(fixture.element)
		const closed = createRecorder<readonly [Event]>()
		const alert = createAlert(fixture.element, { on: { remove: closed.handler } })
		try {
			expect(alert.visible).toBe(true)
			expect(alert.phase).toBe('shown')
			expect(createAlert(fixture.element)).toBe(alert)
			alert.close()
			expect(fixture.element.isConnected).toBe(false)
			expect(alert.phase).toBe('hidden')
			expect(alert.destroyed).toBe(true)
			expect(closed.count).toBe(1)
			fixture.element.dispatchEvent(new Event('closed.bs.alert'))
			expect(closed.count).toBe(1)
			expect(createAlert(fixture.element)).not.toBe(alert)
			new Registry(document).component(createAlertPlugin(), fixture.element)?.destroy()
		} finally {
			fixture.element.remove()
		}
	})
	it('aborts close without restoring the removed show class and observes a bounded no-event window', async () => {
		const fixture = buildAlert({ fade: true })
		fixture.element.style.transition = 'opacity 0.03s linear'
		document.body.append(fixture.element)
		fixture.element.getBoundingClientRect()
		const removed = createRecorder<readonly [Event]>()
		const alert = createAlert(fixture.element, { on: { remove: removed.handler } })
		try {
			const transcript = await recordTranscript(fixture.element, async (checkpoint) => {
				alert.close()
				expect(alert.phase).toBe('hiding')
				expect(alert.visible).toBe(false)
				alert.destroy()
				await waitForDelay(60)
				checkpoint('destroy')
			})
			expect(alert.destroyed).toBe(true)
			expect(fixture.element.isConnected).toBe(true)
			expect(fixture.element.classList.contains('show')).toBe(false)
			expect(removed.count).toBe(0)
			expect(
				transcript[0]?.readings
					.filter((reading) => reading.property.endsWith('.name'))
					.map((reading) => reading.value),
			).toEqual(['close.bs.alert'])
			alert.close()
		} finally {
			alert.destroy()

			fixture.element.remove()
		}
	})
	it('compares destruction during close against Bootstrap disposal with a bounded no-error window', async () => {
		const root = build('div')
		const fixture = buildAlert({ fade: true })
		fixture.element.style.transition = 'opacity 0.03s linear'
		root.append(fixture.element)
		const oracle = await createOracle({ plugin: 'Alert', markup: root.outerHTML })
		const expectedRoot = requireValue(oracle.root.querySelector('div'))
		const expectedHost = requireValue(expectedRoot.querySelector<HTMLElement>('.alert'))
		document.body.append(root)
		const alert = createAlert(fixture.element)
		const errors = createRecorder<readonly [string]>()
		const engineErrors = createRecorder<readonly [string]>()
		const lifetime = new AbortController()
		window.addEventListener(
			'error',
			(event) => {
				engineErrors.handler(event.message)
				event.preventDefault()
			},
			{ signal: lifetime.signal },
		)
		oracle.window.addEventListener(
			'error',
			(event) => {
				errors.handler(event.message)
				event.preventDefault()
			},
			{ signal: lifetime.signal },
		)
		try {
			expectedHost.getBoundingClientRect()
			fixture.element.getBoundingClientRect()
			const expected = await recordTranscript(expectedRoot, async (checkpoint) => {
				oracle.call(expectedHost, 'close')
				oracle.call(expectedHost, 'dispose')
				await waitForCondition('Bootstrap disposed close error', () => errors.count === 1)
				checkpoint('alert-destroy')
			})
			const actual = await recordTranscript(root, async (checkpoint) => {
				alert.close()
				alert.destroy()
				await waitForDelay(60)
				checkpoint('alert-destroy')
			})
			expect(ledger.compare(expected, actual, [])).toEqual({ differences: [], unused: [] })
			expect(errors.count).toBe(1)
			expect(errors.calls[0]?.[0]).toContain('remove')
			const rows = ledger.rows.filter((row) => row.scenario.startsWith('alert-destroy'))
			const bootstrap = [
				{
					label: 'alert-destroy',
					readings: [{ path: '$', property: 'errors', value: String(errors.count) }],
				},
			]
			const engine = [
				{
					label: 'alert-destroy',
					readings: [{ path: '$', property: 'errors', value: String(engineErrors.count) }],
				},
			]
			expect(ledger.compare(bootstrap, engine, rows)).toEqual({ differences: [], unused: [] })
			expect(ledger.compare(bootstrap, engine, []).differences).toHaveLength(1)
			expect(ledger.compare(engine, engine, rows).unused).toHaveLength(1)
			expect(expectedHost.isConnected).toBe(true)
			expect(fixture.element.isConnected).toBe(true)
		} finally {
			lifetime.abort()
			alert.destroy()

			root.remove()
			oracle.destroy()
		}
	})
	it('measures the reduced-motion synthetic transition departure in both directions', async () => {
		const fixture = buildAlert({ fade: true })
		fixture.element.style.transition = 'none'
		const oracle = await createOracle({
			plugin: 'Alert',
			markup: fixture.markup.replace('role="alert"', 'role="alert" style="transition: none;"'),
		})
		const expectedHost = requireValue(oracle.root.querySelector('.alert'))
		const synthetic = createRecorder<readonly [Event]>()
		const actualEvents = createRecorder<readonly [Event]>()
		expectedHost.addEventListener('transitionend', synthetic.handler)
		fixture.element.addEventListener('transitionend', actualEvents.handler)
		document.body.append(fixture.element)
		const alert = createAlert(fixture.element)
		try {
			await runSteps(oracle, [
				{ action: 'call', selector: '.alert', method: 'close', until: 'closed.bs.alert' },
			])
			alert.close()
			await waitForCondition('alert removed', () => alert.phase === 'hidden')
			expect(synthetic.calls[0]?.[0].isTrusted).toBe(false)
			const rows = ledger.rows.filter((row) => row.scenario.startsWith('alert-reduced'))
			const expected = [
				{
					label: 'alert-reduced',
					readings: [
						{ path: '$', property: 'synthetic-transitionend', value: String(synthetic.count) },
					],
				},
			]
			const actual = [
				{
					label: 'alert-reduced',
					readings: [
						{ path: '$', property: 'synthetic-transitionend', value: String(actualEvents.count) },
					],
				},
			]
			expect(ledger.compare(expected, actual, rows)).toEqual({ differences: [], unused: [] })
			expect(ledger.compare(expected, actual, []).differences).toHaveLength(1)
			expect(ledger.compare(actual, actual, rows).unused).toHaveLength(1)
		} finally {
			alert.destroy()

			fixture.element.remove()
			oracle.destroy()
		}
	})
	it('replaces a markup-built lifetime with explicit hooks and keeps the configured lifetime', () => {
		const root = render(
			'<div id="configured" class="alert show"><button data-bs-dismiss="alert">Dismiss</button></div>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLElement>('#configured'))
		host.addEventListener('close.bs.alert', (event) => event.preventDefault())
		const scope = createVeneer(document, { plugins: createBootstrapPlugins() })
		const first = createRecorder<readonly [Event]>()
		const second = createRecorder<readonly [Event]>()
		try {
			requireValue(root.querySelector<HTMLElement>('button')).click()
			const automatic = createAlert(host)
			const configured = createAlert(host, { on: { close: first.handler } })
			expect(automatic.destroyed).toBe(true)
			expect(configured).not.toBe(automatic)
			expect(createAlert(host, { on: { close: second.handler } })).toBe(configured)
			host.dispatchEvent(new Event('close.bs.alert'))
			expect(first.count).toBe(1)
			expect(second.count).toBe(0)
		} finally {
			new Registry(document).component(createAlertPlugin(), host)?.destroy()
			scope.destroy()
			root.remove()
		}
	})
})

const ledger = new DepartureLedger(readDepartures(guide, 'Engine departures'), 'Alert')
it('consumes every selected departure', () => {
	expect(ledger.unused).toEqual([])
	expect(ledger.unproven).toEqual([])
})

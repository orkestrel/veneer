import type { OracleStep, TranscriptCheckpoint } from '../../../setupBrowser.js'
import {
	createBootstrapPlugins,
	createBootstrapAlertPlugin,
	VeneerRegistry,
	createBootstrapAlert,
	createVeneer,
} from '@src/browser'
import { readDepartures } from '../../../setup.js'
import { attempt } from '@orkestrel/contract'
import { createRecorder, requireValue, waitForCondition, waitForDelay } from '@orkestrel/test'
import { build, createPointerEvent, render } from '@orkestrel/test/browser'
import { describe, expect, it } from 'vitest'
import {
	DepartureLedger,
	buildAlert,
	buildAlertErrors,
	createOracle,
	recordTranscript,
	recordWindowErrors,
	runSteps,
} from '../../../setupBrowser.js'
import guide from '../../../../guides/veneer.md?raw'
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
	const alert = createBootstrapAlert(fixture.element, {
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

/** Compares alert transcripts and rejects absent, unused, and incorrect error departures.
 * @param expected - Bootstrap's observed transcript.
 * @param actual - The engine's observed transcript.
 * @param label - The guide row's checkpoint label.
 */
export function compareAlertErrors(
	expected: readonly TranscriptCheckpoint[],
	actual: readonly TranscriptCheckpoint[],
	label: string,
) {
	const rows = ledger.rows.filter((row) => row.scenario === label)
	expect(rows).toHaveLength(1)
	expect(ledger.compare(expected, actual, rows)).toEqual({ differences: [], unused: [] })
	expect(ledger.compare(expected, actual, []).differences).toHaveLength(1)
	expect(ledger.compare(actual, actual, rows).unused).toHaveLength(1)
	const wrong = ledger.compare(
		expected,
		actual,
		rows.map((row) => ({ ...row, engine: '1' })),
	)
	expect(wrong.differences.length).toBeGreaterThan(0)
	expect(wrong.unused).toHaveLength(1)
}

describe('Alert', () => {
	it('records close after completion errors against Bootstrap', async () => {
		const fixture = await buildAlertErrors()
		try {
			const expected = await recordTranscript(fixture.expectedRoot, (checkpoint) => {
				fixture.instance.call('close')
				expect(fixture.expectedHost.isConnected).toBe(false)
				const result = attempt(() => fixture.instance.call('close'))
				if (!result.success) fixture.errors.handler(String(result.error))
				checkpoint('alert-closed', [
					{ path: '$', property: 'errors', value: String(fixture.errors.count) },
				])
			})
			const actual = await recordTranscript(fixture.root, (checkpoint) => {
				fixture.alert.close()
				expect(fixture.host.isConnected).toBe(false)
				const result = attempt(() => fixture.alert.close())
				if (!result.success) fixture.engineErrors.handler(String(result.error))
				checkpoint('alert-closed', [
					{ path: '$', property: 'errors', value: String(fixture.engineErrors.count) },
				])
			})
			expect(fixture.errors.calls[0]?.[0]).toContain('defaultPrevented')
			expect(
				actual[0]?.readings
					.filter((reading) => reading.property.endsWith('.name'))
					.map((reading) => reading.value),
			).toEqual(['close.bs.alert', 'closed.bs.alert'])
			compareAlertErrors(expected, actual, 'alert-closed')
		} finally {
			fixture.destroy()
		}
	})
	it('records repeated fade close errors against Bootstrap', async () => {
		const fixture = await buildAlertErrors(true)
		try {
			const expected = await recordTranscript(fixture.expectedRoot, async (checkpoint) => {
				const first = !fixture.expectedButton.dispatchEvent(createPointerEvent('click'))
				const second = !fixture.expectedButton.dispatchEvent(createPointerEvent('click'))
				expect(fixture.expectedHost.isConnected).toBe(true)
				await waitForCondition('Bootstrap repeated close error', () => fixture.errors.count === 1)
				checkpoint('alert-reclose', [
					{ path: '$', property: 'errors', value: String(fixture.errors.count) },
					{ path: '$', property: 'prevented', value: JSON.stringify([first, second]) },
				])
			})
			const actual = await recordTranscript(fixture.root, async (checkpoint) => {
				const first = !fixture.button.dispatchEvent(createPointerEvent('click'))
				const second = !fixture.button.dispatchEvent(createPointerEvent('click'))
				expect(fixture.host.isConnected).toBe(true)
				await waitForDelay(220)
				checkpoint('alert-reclose', [
					{ path: '$', property: 'errors', value: String(fixture.engineErrors.count) },
					{ path: '$', property: 'prevented', value: JSON.stringify([first, second]) },
				])
			})
			expect(fixture.errors.calls[0]?.[0]).toContain('remove')
			expect(fixture.expectedHost.isConnected).toBe(false)
			expect(fixture.host.isConnected).toBe(false)
			expect(
				actual[0]?.readings
					.filter((reading) => reading.property.endsWith('.name'))
					.map((reading) => reading.value),
			).toEqual(['close.bs.alert', 'close.bs.alert', 'closed.bs.alert'])
			compareAlertErrors(expected, actual, 'alert-reclose')
		} finally {
			fixture.destroy()
		}
	})
	it('records destruction inside the close listener errors against Bootstrap', async () => {
		const fixture = await buildAlertErrors()
		try {
			fixture.expectedHost.addEventListener(
				'close.bs.alert',
				() => fixture.instance.call('dispose'),
				{ once: true },
			)
			fixture.host.addEventListener('close.bs.alert', () => fixture.alert.destroy(), { once: true })
			const expected = await recordTranscript(fixture.expectedRoot, (checkpoint) => {
				const result = attempt(() => fixture.instance.call('close'))
				if (!result.success) fixture.errors.handler(String(result.error))
				checkpoint('alert-hook-destroy', [
					{ path: '$', property: 'errors', value: String(fixture.errors.count) },
				])
			})
			const actual = await recordTranscript(fixture.root, (checkpoint) => {
				const result = attempt(() => fixture.alert.close())
				if (!result.success) fixture.engineErrors.handler(String(result.error))
				checkpoint('alert-hook-destroy', [
					{ path: '$', property: 'errors', value: String(fixture.engineErrors.count) },
				])
			})
			expect(fixture.errors.calls[0]?.[0]).toContain('classList')
			expect(fixture.expectedHost.isConnected).toBe(true)
			expect(fixture.host.isConnected).toBe(true)
			expect(fixture.expectedHost.classList.contains('show')).toBe(true)
			expect(fixture.host.classList.contains('show')).toBe(true)
			expect(
				actual[0]?.readings
					.filter((reading) => reading.property.endsWith('.name'))
					.map((reading) => reading.value),
			).toEqual(['close.bs.alert'])
			compareAlertErrors(expected, actual, 'alert-hook-destroy')
		} finally {
			fixture.destroy()
		}
	})
	it('records orphan dismiss errors against Bootstrap', async () => {
		const fixture = await buildAlertErrors(false, true)
		try {
			const expected = await recordTranscript(fixture.expectedRoot, (checkpoint) => {
				const prevented = !fixture.expectedButton.dispatchEvent(createPointerEvent('click'))
				checkpoint('alert-orphan', [
					{ path: '$', property: 'errors', value: String(fixture.errors.count) },
					{ path: '$', property: 'prevented', value: String(prevented) },
				])
			})
			const actual = await recordTranscript(fixture.root, (checkpoint) => {
				const prevented = !fixture.button.dispatchEvent(createPointerEvent('click'))
				checkpoint('alert-orphan', [
					{ path: '$', property: 'errors', value: String(fixture.engineErrors.count) },
					{ path: '$', property: 'prevented', value: String(prevented) },
				])
			})
			expect(fixture.errors.calls[0]?.[0]).toContain('defaultPrevented')
			expect(fixture.host.classList.contains('show')).toBe(true)
			expect(actual[0]?.readings.filter((reading) => reading.property.endsWith('.name'))).toEqual(
				[],
			)
			expect(actual[0]?.readings).toContainEqual({
				path: '$',
				property: 'prevented',
				value: 'false',
			})
			compareAlertErrors(expected, actual, 'alert-orphan')
		} finally {
			fixture.destroy()
		}
	})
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
		const alert = createBootstrapAlert(fixture.element, { on: { remove: closed.handler } })
		try {
			expect(alert.visible).toBe(true)
			expect(alert.phase).toBe('shown')
			expect(createBootstrapAlert(fixture.element)).toBe(alert)
			alert.close()
			expect(fixture.element.isConnected).toBe(false)
			expect(alert.phase).toBe('hidden')
			expect(alert.destroyed).toBe(true)
			expect(closed.count).toBe(1)
			fixture.element.dispatchEvent(new Event('closed.bs.alert'))
			expect(closed.count).toBe(1)
			expect(createBootstrapAlert(fixture.element)).not.toBe(alert)
			new VeneerRegistry(document)
				.component(createBootstrapAlertPlugin(), fixture.element)
				?.destroy()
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
		const alert = createBootstrapAlert(fixture.element, { on: { remove: removed.handler } })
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
		const alert = createBootstrapAlert(fixture.element)
		const errors = createRecorder<readonly [string]>()
		const engineErrors = createRecorder<readonly [string]>()
		const stopEngine = recordWindowErrors(window, (event) => engineErrors.handler(event.message))
		const stopOracle = recordWindowErrors(oracle.window, (event) => errors.handler(event.message))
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
			stopEngine()
			stopOracle()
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
		const alert = createBootstrapAlert(fixture.element)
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
			const automatic = createBootstrapAlert(host)
			const configured = createBootstrapAlert(host, { on: { close: first.handler } })
			expect(automatic.destroyed).toBe(true)
			expect(configured).not.toBe(automatic)
			expect(createBootstrapAlert(host, { on: { close: second.handler } })).toBe(configured)
			host.dispatchEvent(new Event('close.bs.alert'))
			expect(first.count).toBe(1)
			expect(second.count).toBe(0)
		} finally {
			new VeneerRegistry(document).component(createBootstrapAlertPlugin(), host)?.destroy()
			scope.destroy()
			root.remove()
		}
	})
})

const ledger = new DepartureLedger(readDepartures(guide, 'Engine departures'), 'BootstrapAlert')
it('consumes every selected departure', () => {
	expect(ledger.unused).toEqual([])
	expect(ledger.unproven).toEqual([])
})

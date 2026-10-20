import type { ComponentEvent, ToggleDetail } from '@src/browser'
import type { OracleStep } from '../../../setupBrowser.js'
import {
	createBootstrapPlugins,
	createBootstrapButtonPlugin,
	VeneerRegistry,
	createBootstrapButton,
	createVeneer,
} from '@src/browser'
import { createRecorder, requireValue } from '@orkestrel/test'
import { build, render } from '@orkestrel/test/browser'
import { describe, expect, it } from 'vitest'
import { readDepartures } from '../../../setup.js'
import { DepartureLedger, buildButton, createOracle, runSteps } from '../../../setupBrowser.js'
import guide from '../../../../guides/veneer.md?raw'
import 'bootstrap/dist/css/bootstrap.css'

describe('button route restriction', () => {
	it.each(['a', 'button'])('pins a CSS-disabled %s toggle against Bootstrap', async (tag) => {
		const root = render(
			`<${tag} class="btn disabled" href="#" data-bs-toggle="button" aria-pressed="false"><span>Toggle</span></${tag}>`,
		)
		const oracle = await createOracle({ plugin: 'Button', markup: root.innerHTML })
		const scope = createVeneer(root, { plugins: [createBootstrapButtonPlugin()] })
		const readings: unknown[] = []
		try {
			for (const container of [oracle.root, root]) {
				const event = new MouseEvent('click', { bubbles: true, cancelable: true })
				requireValue(container.querySelector('span')).dispatchEvent(event)
				const host = requireValue(container.querySelector('.btn'))
				readings.push([
					host.classList.contains('active'),
					host.getAttribute('aria-pressed'),
					event.defaultPrevented,
				])
			}
			expect(readings[1]).toEqual(readings[0])
			expect(readings[0]).toEqual([true, 'true', true])
		} finally {
			scope.destroy()
			oracle.destroy()
			root.remove()
		}
	})
})

/** Drives identical toggles and requires the notification departure at every step. */
export async function compareButton(steps: readonly OracleStep[], anchor = false, planted = false) {
	const root = build('div')
	const fixture = buildButton({}, anchor)
	root.append(fixture.element)
	const oracle = await createOracle({ plugin: 'Button', markup: root.outerHTML })
	const expectedRoot = requireValue(oracle.root.querySelector('div'))
	document.body.append(root)
	const engine = createVeneer(root, { plugins: createBootstrapPlugins() })
	const button = createBootstrapButton(fixture.element)
	const events = createRecorder<readonly [Event]>()
	fixture.element.addEventListener('toggle.vn.button', events.handler)
	if (planted)
		fixture.element.addEventListener('toggle.vn.button', () =>
			fixture.element.classList.add('planted'),
		)
	const rows = ledger.rows.filter(
		(row) =>
			row.scenario.startsWith('button') && row.path.startsWith(anchor ? '$/a[1]' : '$/button[1]'),
	)
	try {
		const expected = await runSteps({ ...oracle, root: expectedRoot }, steps)
		const actual = await runSteps(
			{
				root,
				call() {
					button.toggle()
				},
			},
			steps,
		)
		return {
			events: events.count,
			comparisons: expected.map((checkpoint, index) =>
				ledger.compare(
					[{ ...checkpoint, label: 'button-toggle' }],
					[{ ...requireValue(actual[index]), label: 'button-toggle' }],
					rows,
				),
			),
			missing: ledger.compare(
				[{ ...requireValue(expected[0]), label: 'button-toggle' }],
				[{ ...requireValue(actual[0]), label: 'button-toggle' }],
				rows.slice(1),
			),
			orphan: ledger.compare(
				[{ ...requireValue(expected[0]), label: 'button-toggle' }],
				[{ ...requireValue(expected[0]), label: 'button-toggle' }],
				rows,
			),
			wrong: ledger.compare(
				[{ ...requireValue(expected[0]), label: 'button-toggle' }],
				[{ ...requireValue(actual[0]), label: 'button-toggle' }],
				rows.map((row, index) => (index === 0 ? { ...row, engine: 'wrong.vn.button' } : row)),
			),
		}
	} finally {
		button.destroy()
		engine.destroy()
		createVeneer().destroy()
		root.remove()
		oracle.destroy()
	}
}

describe('Button', () => {
	it.each(['a', 'button'])('toggles a CSS-disabled %s through the data API', async (tag) => {
		const root = render(
			`<${tag} class="btn disabled" data-bs-toggle="button" aria-pressed="false"><span>Toggle</span></${tag}>`,
		)
		const oracle = await createOracle({ plugin: 'Button', markup: root.innerHTML })
		const scope = createVeneer(root, { plugins: [createBootstrapButtonPlugin()] })
		try {
			const readings = [oracle.root, root].map((container) => {
				requireValue(container.querySelector<HTMLElement>('span')).click()
				const host = requireValue(container.querySelector('.btn'))
				return {
					active: host.classList.contains('active'),
					pressed: host.getAttribute('aria-pressed'),
				}
			})
			expect(readings).toEqual([
				{ active: true, pressed: 'true' },
				{ active: true, pressed: 'true' },
			])
		} finally {
			scope.destroy()
			oracle.destroy()
			root.remove()
		}
	})
	it.each(['button', 'span', 'a', 'repeat', 'method'])(
		'matches button, nested child, anchor, repeat, and method toggles: %s',
		async (scenario) => {
			const result = await compareButton(
				scenario === 'method'
					? [{ action: 'call', selector: 'button', method: 'toggle' }]
					: scenario === 'repeat'
						? [
								{ action: 'click', selector: 'button' },
								{ action: 'click', selector: 'button' },
							]
						: [{ action: 'click', selector: scenario }],
				scenario === 'a',
			)
			expect(result.comparisons).toEqual(
				scenario === 'repeat'
					? [
							{ differences: [], unused: [] },
							{ differences: [], unused: [] },
						]
					: [{ differences: [], unused: [] }],
			)
			expect(result.events).toBe(scenario === 'repeat' ? 2 : 1)
			expect(result.missing.differences).toHaveLength(1)
			expect(result.orphan.unused).toHaveLength(8)
			expect(result.wrong.unused).toHaveLength(1)
			expect(result.wrong.differences).toHaveLength(2)
		},
	)
	it('reddens a planted class write', async () => {
		const result = await compareButton([{ action: 'click', selector: 'button' }], false, true)
		expect(result.comparisons[0]?.differences.length).toBeGreaterThan(0)
	})
	it('binds typed hooks after writes and tears them down', () => {
		const fixture = buildButton()
		fixture.element.setAttribute('data-bs-config', '{"active":true}')
		fixture.element.setAttribute('data-bs-active', 'true')
		const events = createRecorder<readonly [ComponentEvent<ToggleDetail>]>()
		const button = createBootstrapButton(fixture.element, {
			on: {
				toggle: (event) => {
					expect(event.detail.active).toBe(fixture.element.classList.contains('active'))
					expect(fixture.element.getAttribute('aria-pressed')).toBe(String(event.detail.active))
					event.preventDefault()
					events.handler(event)
				},
			},
		})
		try {
			expect(button.active).toBe(false)
			expect(createBootstrapButton(fixture.element)).toBe(button)
			button.toggle()
			expect(button.active).toBe(true)
			expect(events.calls[0]?.[0].detail).toEqual({ active: true })
			button.toggle()
			expect(events.calls[1]?.[0].detail).toEqual({ active: false })
			fixture.element.classList.add('active')
			expect(button.active).toBe(true)
			button.destroy()
			button.destroy()
			button.toggle()
			fixture.element.dispatchEvent(new Event('toggle.vn.button'))
			expect(events.count).toBe(2)
			expect(button.destroyed).toBe(true)
			expect(button.active).toBe(true)
			expect(createBootstrapButton(fixture.element)).not.toBe(button)
		} finally {
			createVeneer().destroy()
		}
	})
	it('compares a toggle after teardown against Bootstrap disposal', async () => {
		const fixture = buildButton()
		const oracle = await createOracle({ plugin: 'Button', markup: fixture.markup })
		const expectedHost = requireValue(oracle.root.querySelector('button'))
		document.body.append(fixture.element)
		const button = createBootstrapButton(fixture.element)
		const bootstrapErrors: string[] = []
		const engineErrors: string[] = []
		try {
			const instance = oracle.construct(expectedHost, 'Button')
			instance.call('dispose')
			try {
				instance.call('toggle')
			} catch (error) {
				bootstrapErrors.push(String(error))
			}
			button.destroy()
			try {
				button.toggle()
			} catch (error) {
				engineErrors.push(String(error))
			}
			expect(bootstrapErrors[0]).toContain('setAttribute')
			const host = (element: Element) => [
				{ path: '$', property: 'active', value: String(element.classList.contains('active')) },
				{
					path: '$',
					property: 'aria-pressed',
					value: element.getAttribute('aria-pressed') ?? undefined,
				},
			]
			const rows = ledger.rows.filter((row) => row.scenario === 'button-destroyed')
			const bootstrap = [
				{
					label: 'button-destroyed',
					readings: [
						...host(expectedHost),
						{ path: '$', property: 'errors', value: String(bootstrapErrors.length) },
					],
				},
			]
			const engine = [
				{
					label: 'button-destroyed',
					readings: [
						...host(fixture.element),
						{ path: '$', property: 'errors', value: String(engineErrors.length) },
					],
				},
			]
			expect(ledger.compare(bootstrap, engine, rows)).toEqual({ differences: [], unused: [] })
			expect(ledger.compare(bootstrap, engine, []).differences).toHaveLength(1)
			expect(ledger.compare(engine, engine, rows).unused).toHaveLength(1)
		} finally {
			button.destroy()
			createVeneer().destroy()
			fixture.element.remove()
			oracle.destroy()
		}
	})
	it('toggles only the innermost of nested toggles like Bootstrap', async () => {
		const root = render(
			'<div data-bs-toggle="button"><span data-bs-toggle="button">Inner</span></div>',
		)
		const oracle = await createOracle({ plugin: 'Button', markup: root.innerHTML })
		document.body.append(root)
		const scope = createVeneer(root, { plugins: [createBootstrapButtonPlugin()] })
		try {
			const readings = [oracle.root, root].map((container) => {
				requireValue(container.querySelector<HTMLElement>('span')).click()
				return ['div', 'span'].map((selector) => {
					const host = requireValue(container.querySelector(selector))
					return [host.classList.contains('active'), host.getAttribute('aria-pressed')]
				})
			})
			expect(readings[1]).toEqual(readings[0])
			expect(readings[0]).toEqual([
				[false, null],
				[true, 'true'],
			])
		} finally {
			scope.destroy()
			oracle.destroy()
			root.remove()
		}
	})
	it('replaces a markup-built lifetime with explicit hooks and keeps the configured lifetime', () => {
		const root = render('<button id="configured" data-bs-toggle="button">Toggle</button>')
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLElement>('#configured'))

		const scope = createVeneer(document, { plugins: createBootstrapPlugins() })
		const first = createRecorder<readonly [Event]>()
		const second = createRecorder<readonly [Event]>()
		try {
			requireValue(root.querySelector<HTMLElement>('button')).click()
			const automatic = createBootstrapButton(host)
			const configured = createBootstrapButton(host, { on: { toggle: first.handler } })
			expect(automatic.destroyed).toBe(true)
			expect(configured).not.toBe(automatic)
			expect(createBootstrapButton(host, { on: { toggle: second.handler } })).toBe(configured)
			host.dispatchEvent(new Event('toggle.vn.button'))
			expect(first.count).toBe(1)
			expect(second.count).toBe(0)
		} finally {
			new VeneerRegistry(document).component(createBootstrapButtonPlugin(), host)?.destroy()
			scope.destroy()
			root.remove()
		}
	})
})

const ledger = new DepartureLedger(readDepartures(guide, 'Engine departures'), 'BootstrapButton')
it('consumes every selected departure', () => {
	expect(ledger.unused).toEqual([])
	expect(ledger.unproven).toEqual([])
})

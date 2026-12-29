import { compareButton } from '../../../setupBrowser.js'
import type { BootstrapButtonDetail } from '@src/browser'
import {
	createBootstrapPlugins,
	createBootstrapButtonPlugin,
	VeneerRegistry,
	createBootstrapButton,
	createVeneer,
} from '@src/browser'
import { createRecorder, requireValue } from '@orkestrel/test'
import { render } from '@orkestrel/test/browser'
import { describe, expect, it } from 'vitest'
import { readDepartures } from '../../../setup.js'
import {
	DepartureLedger,
	buildButton,
	createOracle,
	readButtonResults,
	runSteps,
	type OracleStep,
} from '../../../setupBrowser.js'
import guide from '../../../../guides/veneer.md?raw'
import 'bootstrap/dist/css/bootstrap.css'

const ledger = new DepartureLedger(readDepartures(guide, 'Engine departures'), 'BootstrapButton')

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
	it.each([
		[
			'a native disabled button',
			'<button type="button" class="btn btn-primary" disabled data-bs-toggle="button">Disabled toggle button</button>',
			'button',
		],
		[
			'an aria-disabled link',
			'<a class="btn btn-primary disabled" role="button" data-bs-toggle="button" aria-disabled="true">Disabled toggle link</a>',
			'a',
		],
	] as const)(
		'matches the click on %s through the button route in the docs markup',
		async (_shape, trigger, tag) => {
			const root = render(trigger)
			root.id = 'fixture'
			const oracle = await createOracle({ plugin: 'Button', markup: root.outerHTML })
			document.body.append(root)
			const scope = createVeneer(root, { plugins: [createBootstrapButtonPlugin()] })
			const expectedRoot = requireValue(oracle.root.querySelector<HTMLElement>('#fixture'))
			try {
				const steps: readonly OracleStep[] = [{ action: 'click', selector: '.btn' }]
				const expected = (await runSteps({ ...oracle, root: expectedRoot }, steps)).map(
					(checkpoint) => ({
						...checkpoint,
						label: 'button-toggle',
					}),
				)
				const actual = (await runSteps({ root, call() {} }, steps)).map((checkpoint) => ({
					...checkpoint,
					label: 'button-toggle',
				}))
				// The route is unrestricted, so both realms toggle the trigger and the engine adds its toggle event.
				const rows = ledger.rows.filter((row) => row.path.startsWith(`$/${tag}[1]`))
				expect(ledger.compare(expected, actual, rows)).toEqual({ differences: [], unused: [] })
				// Control: the dispatched click toggled the trigger in both realms.
				for (const container of [expectedRoot, root]) {
					const host = requireValue(container.querySelector('.btn'))
					expect(host.classList.contains('active')).toBe(true)
					expect(host.getAttribute('aria-pressed')).toBe('true')
				}
			} finally {
				scope.destroy()
				oracle.destroy()
				root.remove()
			}
		},
	)
	it.each(['button', 'span', 'a', 'repeat', 'method'])(
		'matches button, nested child, anchor, repeat, and method toggles: %s',
		async (scenario) => {
			const result = await compareButton(
				ledger,
				ledger.rows.filter((row) => row.scenario.startsWith('button')),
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
			expect(result.absent.differences).toHaveLength(1)
			expect(result.orphan.unused).toHaveLength(8)
			expect(result.wrong.unused).toHaveLength(1)
			expect(result.wrong.differences).toHaveLength(2)
		},
	)
	it('reddens a planted class write', async () => {
		const result = await compareButton(
			ledger,
			ledger.rows.filter((row) => row.scenario.startsWith('button')),
			[{ action: 'click', selector: 'button' }],
			false,
			true,
		)
		expect(result.comparisons[0]?.differences.length).toBeGreaterThan(0)
	})
	it('binds typed hooks after writes and tears them down', () => {
		const fixture = buildButton()
		fixture.element.setAttribute('data-bs-config', '{"active":true}')
		fixture.element.setAttribute('data-bs-active', 'true')
		const events = createRecorder<readonly [CustomEvent<BootstrapButtonDetail>]>()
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
			expect(button.isActive()).toBe(false)
			expect(createBootstrapButton(fixture.element)).toBe(button)
			button.toggle()
			expect(button.isActive()).toBe(true)
			expect(events.calls[0]?.[0].detail).toEqual({ active: true })
			button.toggle()
			expect(events.calls[1]?.[0].detail).toEqual({ active: false })
			fixture.element.classList.add('active')
			expect(button.isActive()).toBe(true)
			button.dispose()
			button.dispose()
			button.toggle()
			fixture.element.dispatchEvent(new Event('toggle.vn.button'))
			expect(events.count).toBe(2)
			expect(button.isDisposed()).toBe(true)
			expect(button.isActive()).toBe(true)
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
			button.dispose()
			try {
				button.toggle()
			} catch (error) {
				engineErrors.push(String(error))
			}
			expect(bootstrapErrors[0]).toContain('setAttribute')
			const rows = ledger.rows.filter((row) => row.scenario === 'button-destroyed')
			const bootstrap = [
				{
					label: 'button-destroyed',
					results: [
						...readButtonResults(expectedHost),
						{ path: '$', property: 'errors', value: String(bootstrapErrors.length) },
					],
				},
			]
			const engine = [
				{
					label: 'button-destroyed',
					results: [
						...readButtonResults(fixture.element),
						{ path: '$', property: 'errors', value: String(engineErrors.length) },
					],
				},
			]
			expect(ledger.compare(bootstrap, engine, rows)).toEqual({ differences: [], unused: [] })
			expect(ledger.compare(bootstrap, engine, []).differences).toHaveLength(1)
			expect(ledger.compare(engine, engine, rows).unused).toHaveLength(1)
		} finally {
			button.dispose()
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
			expect(automatic.isDisposed()).toBe(true)
			expect(configured).not.toBe(automatic)
			expect(createBootstrapButton(host, { on: { toggle: second.handler } })).toBe(configured)
			host.dispatchEvent(new Event('toggle.vn.button'))
			expect(first.count).toBe(1)
			expect(second.count).toBe(0)
		} finally {
			new VeneerRegistry(document).component(createBootstrapButtonPlugin(), host)?.dispose()
			scope.destroy()
			root.remove()
		}
	})
	it('sets the pressed state with force and skips the event when state matches', () => {
		const fixture = buildButton()
		fixture.element.removeAttribute('aria-pressed')
		document.body.append(fixture.element)
		const events = createRecorder<readonly [CustomEvent<BootstrapButtonDetail>]>()
		const button = createBootstrapButton(fixture.element, { on: { toggle: events.handler } })
		const heard = createRecorder<readonly [Event]>()
		fixture.element.addEventListener('toggle.vn.button', heard.handler)
		const observer = new MutationObserver(() => undefined)
		observer.observe(fixture.element, { attributes: true, attributeFilter: ['aria-pressed'] })
		try {
			button.toggle(false)
			expect(button.isActive()).toBe(false)
			expect(fixture.element.getAttribute('aria-pressed')).toBe('false')
			expect(events.count).toBe(0)
			expect(observer.takeRecords()).toHaveLength(1)

			button.toggle(false)
			expect(events.count).toBe(0)
			expect(observer.takeRecords()).toHaveLength(0)

			button.toggle(true)
			expect(button.isActive()).toBe(true)
			expect(fixture.element.classList.contains('active')).toBe(true)
			expect(fixture.element.getAttribute('aria-pressed')).toBe('true')
			expect(events.count).toBe(1)
			expect(events.calls[0]?.[0].detail).toEqual({ active: true })
			expect(observer.takeRecords()).toHaveLength(1)

			button.toggle(true)
			expect([events.count, heard.count]).toEqual([1, 1])
			expect(observer.takeRecords()).toHaveLength(0)

			fixture.element.setAttribute('aria-pressed', 'false')
			observer.takeRecords()
			button.toggle(true)
			expect(fixture.element.getAttribute('aria-pressed')).toBe('true')
			expect(events.count).toBe(1)
			expect(observer.takeRecords()).toHaveLength(1)

			button.toggle(false)
			expect(button.isActive()).toBe(false)
			expect(fixture.element.classList.contains('active')).toBe(false)
			expect(fixture.element.getAttribute('aria-pressed')).toBe('false')
			expect(events.count).toBe(2)
			expect(events.calls[1]?.[0].detail).toEqual({ active: false })

			for (const active of [true, false, true]) {
				button.toggle()
				expect(button.isActive()).toBe(active)
			}
			expect(events.count).toBe(5)

			button.dispose()
			button.toggle(false)
			expect(button.isActive()).toBe(true)
			expect(fixture.element.getAttribute('aria-pressed')).toBe('true')
			expect(events.count).toBe(5)
		} finally {
			observer.disconnect()
			button.dispose()
			fixture.element.remove()
		}
	})
	it('consumes every selected departure', () => {
		expect(ledger.unused).toEqual([])
		expect(ledger.unproven).toEqual([])
	})
})

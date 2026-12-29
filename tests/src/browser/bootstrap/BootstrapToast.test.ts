import { compareToast } from '../../../setupBrowser.js'
import type { OracleStep } from '../../../setupBrowser.js'
import {
	createBootstrapModal,
	createBootstrapOffcanvas,
	createBootstrapPlugins,
	createBootstrapToastPlugin,
	VeneerRegistry,
	createVeneer,
	createBootstrapToast,
} from '@src/browser'
import { readDepartures } from '../../../setup.js'
import {
	createRecorder,
	requireValue,
	waitForCondition,
	waitForDelay,
	waitForEvent,
} from '@orkestrel/test'
import {
	build,
	createPointerEvent,
	parkPointer,
	pressKeys,
	render,
	sendProtocol,
	waitForFrame,
} from '@orkestrel/test/browser'
import { beforeEach, describe, expect, it } from 'vitest'
import { userEvent } from 'vitest/browser'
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

const ledger = new DepartureLedger(readDepartures(guide, 'Engine departures'), 'BootstrapToast')

describe('Toast', () => {
	// Oracle steps own interaction; a pointer left by another file must not hold dismissal.
	beforeEach(parkPointer)

	it('matches a vetoed show without shown events or class writes', async () => {
		const result = await compareToast(
			ledger,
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
				.flatMap((checkpoint) => checkpoint.results)
				.filter((reading) => reading.property.endsWith('.name')),
		).toEqual([{ path: '$/div[1]', property: 'events[0].name', value: 'show.bs.toast' }])
		expect(result.actual[0]?.results).toContainEqual({
			path: '$/div[1]',
			property: 'events[0].defaultPrevented',
			value: 'true',
		})
		expect(
			result.actual
				.flatMap((checkpoint) => checkpoint.results)
				.filter((reading) => reading.property.startsWith('writes')),
		).toEqual([])
	})
	it('matches re-show cancellation of the pending automatic dismissal', async () => {
		// Each 200 ms window stays below the 300 ms delay; together they cross the old deadline.
		const result = await compareToast(
			ledger,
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
			expect(result.actual[index]?.results).toContainEqual({
				path: '$/div[1]',
				property: 'class',
				value: '["show","toast"]',
			})
			expect(
				result.actual[index]?.results.filter((reading) => reading.property.endsWith('.name')),
			).toEqual([])
		}
		expect(result.actual[4]?.results).toContainEqual({
			path: '$/div[1]',
			property: 'events[1].name',
			value: 'hidden.bs.toast',
		})
	})
	it('matches mouseover cancellation of the pending automatic dismissal', async () => {
		const result = await compareToast(
			ledger,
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
		expect(result.actual[2]?.results).toContainEqual({
			path: '$/div[1]',
			property: 'class',
			value: '["show","toast"]',
		})
		expect(
			result.actual[2]?.results.filter((reading) => reading.property.endsWith('.name')),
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
			const result = await compareToast(ledger, steps, false, true)
			expect(result.comparison).toEqual({ differences: [], unused: [] })
			expect(result.actual[4]?.results).toContainEqual({
				path: '$/div[1]',
				property: 'class',
				value: '["show","toast"]',
			})
			expect(
				result.actual[4]?.results.filter((reading) => reading.property.endsWith('.name')),
			).toEqual([])
			expect(result.actual[6]?.results).toContainEqual({
				path: '$/div[1]',
				property: 'events[1].name',
				value: 'hidden.bs.toast',
			})
		},
	)
	it('matches hide on a never-shown toast without events or writes', async () => {
		const result = await compareToast(ledger, [
			{ action: 'call', selector: '.toast', method: 'hide' },
		])
		expect(result.comparison).toEqual({ differences: [], unused: [] })
		expect(
			result.actual[0]?.results.filter(
				(reading) => reading.property.startsWith('events') || reading.property.startsWith('writes'),
			),
		).toEqual([])
	})
	it('matches default animation fade and showing writes', async () => {
		const result = await compareToast(
			ledger,
			[{ action: 'call', selector: '.toast', method: 'show', until: 'shown.bs.toast' }],
			'default',
		)
		expect(result.comparison).toEqual({ differences: [], unused: [] })
		expect(result.actual[0]?.results).toContainEqual({
			path: '$/div[1]',
			property: 'class',
			value: '["fade","show","toast"]',
		})
		expect(
			result.actual[0]?.results.some(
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
				results: [
					...checkpoint.results,
					{ path: '$', property: 'errors', value: String(bootstrapErrors.count) },
				],
			}))
			const engine = actual.map((checkpoint) => ({
				label: 'toast:orphan-dismiss',
				results: [
					...checkpoint.results,
					{ path: '$', property: 'errors', value: String(engineErrors.count) },
				],
			}))
			const rows = ledger.rows.filter((row) => row.scenario === 'toast:orphan-dismiss')
			expect(bootstrapErrors.count).toBe(1)
			expect(engineErrors.count).toBe(0)
			expect(actual[0]?.results).toContainEqual({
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
			ledger,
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
				ledger,
				[
					{ action: 'call', selector: '.toast', method: 'show', until: 'shown.bs.toast' },
					{ action: 'call', method: 'wait', until: 'hidden.bs.toast' },
				],
				fade,
				true,
			)
			expect(result.comparison).toEqual({ differences: [], unused: [] })
			expect(result.actual[1]?.results).toContainEqual({
				path: '$/div[1]',
				property: 'events[1].name',
				value: 'hidden.bs.toast',
			})
		},
	)
	it('matches a hover hold through bounded no-hide windows and release outside the toast', async () => {
		const result = await compareToast(
			ledger,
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
			expect(result.actual[index]?.results).toContainEqual({
				path: '$/div[1]',
				property: 'class',
				value: '["show","toast"]',
			})
	})
	it.each([
		{ internal: false, moves: [] },
		{
			internal: true,
			moves: [
				{ action: 'focus' as const, selector: '#second' },
				{ action: 'call' as const, method: 'absence' },
			],
		},
	])(
		'matches focus hold through bounded no-hide windows with internal move=$internal',
		async ({ internal, moves }) => {
			const steps: OracleStep[] = [
				{ action: 'call', selector: '.toast', method: 'show', until: 'shown.bs.toast' },
				{ action: 'focus', selector: '#first' },
				{ action: 'call', method: 'absence' },
				...moves,
				{ action: 'focus', selector: '#outside' },
				{ action: 'call', method: 'wait', until: 'hidden.bs.toast' },
			]
			const result = await compareToast(ledger, steps, false, true)
			expect(result.comparison).toEqual({ differences: [], unused: [] })
			expect(result.actual[2]?.results).toContainEqual({
				path: '$/div[1]',
				property: 'class',
				value: '["show","toast"]',
			})
			expect(result.actual[internal ? 4 : 2]?.results).toContainEqual({
				path: '$/div[1]',
				property: 'class',
				value: '["show","toast"]',
			})
		},
	)
	it('matches repeated show', async () => {
		const result = await compareToast(
			ledger,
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
			ledger,
			[
				{ action: 'call', selector: '.toast', method: 'show', until: 'shown.bs.toast' },
				{ action: 'call', selector: '.toast', method: 'hide' },
			],
			false,
			false,
			true,
		)
		expect(result.comparison).toEqual({ differences: [], unused: [] })
		expect(result.actual[1]?.results).toContainEqual({
			path: '$/div[1]',
			property: 'events[0].defaultPrevented',
			value: 'true',
		})
	})
	it('matches data API dismiss', async () => {
		const result = await compareToast(
			ledger,
			[
				{ action: 'call', selector: '.toast', method: 'show', until: 'shown.bs.toast' },
				{ action: 'click', selector: '[data-bs-dismiss]', until: 'hidden.bs.toast' },
			],
			true,
		)
		expect(result.comparison).toEqual({ differences: [], unused: [] })
	})
	it.each([
		['an area', '<area href="#toast" alt="Dismiss" data-bs-dismiss="toast">', true, true],
		['an anchor', '<a href="#toast" data-bs-dismiss="toast">Dismiss</a>', true, true],
		['a button', '<button type="button" data-bs-dismiss="toast">Dismiss</button>', false, true],
		[
			'an anchor with the disabled class',
			'<a href="#toast" class="disabled" data-bs-dismiss="toast">Dismiss</a>',
			true,
			false,
		],
		[
			'an area with the disabled class',
			'<area href="#toast" alt="Dismiss" class="disabled" data-bs-dismiss="toast">',
			true,
			false,
		],
		[
			'a button with the disabled class',
			'<button type="button" class="disabled" data-bs-dismiss="toast">Dismiss</button>',
			false,
			false,
		],
		[
			'a button with the disabled attribute',
			'<button type="button" disabled data-bs-dismiss="toast">Dismiss</button>',
			false,
			false,
		],
		[
			'a span with the disabled attribute',
			'<span disabled data-bs-dismiss="toast">Dismiss</span>',
			false,
			false,
		],
		[
			'a span with disabled set to false',
			'<span disabled="false" data-bs-dismiss="toast">Dismiss</span>',
			false,
			true,
		],
	] as const)(
		'matches the click prevention and refusal of %s as a dismiss trigger',
		async (_shape, trigger, prevents, dismisses) => {
			const root = render(
				`<div id="toast" class="toast show" data-bs-animation="false" data-bs-autohide="false">${trigger}</div>`,
			)
			root.id = 'fixture'
			const oracle = await createOracle({ plugin: 'Toast', markup: root.outerHTML })
			document.body.append(root)
			const scope = createVeneer(root, { plugins: [createBootstrapToastPlugin()] })
			const expectedRoot = requireValue(oracle.root.querySelector<HTMLElement>('#fixture'))
			try {
				const steps: readonly OracleStep[] = [
					dismisses
						? { action: 'click', selector: '[data-bs-dismiss]', until: 'hidden.bs.toast' }
						: { action: 'click', selector: '[data-bs-dismiss]' },
				]
				const expected = await runSteps({ ...oracle, root: expectedRoot }, steps)
				const actual = await runSteps({ root, call() {} }, steps)
				expect(ledger.compare(expected, actual, [])).toEqual({ differences: [], unused: [] })
				for (const transcript of [expected, actual])
					expect(transcript[0]?.results).toContainEqual({
						path: '$',
						property: 'prevented',
						value: String(prevents),
					})
				// Control: a refused trigger leaves the toast shown in both realms, and an accepted one hides it.
				for (const container of [expectedRoot, root])
					expect(container.querySelector('#toast')?.classList.contains('show')).toBe(!dismisses)
			} finally {
				scope.destroy()
				oracle.destroy()
				root.remove()
			}
		},
	)
	it('matches show and hide inside a bounded window under emulated reduced motion', async () => {
		await sendProtocol('Emulation.setEmulatedMedia', {
			features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
		})
		const fixture = buildToast({ fade: true })
		const root = build('div')
		root.append(fixture.element)
		const oracle = await createOracle({ plugin: 'Toast', markup: root.outerHTML })
		document.body.append(root)
		const expectedRoot = requireValue(oracle.root.querySelector<HTMLElement>('div'))
		const bootstrap = oracle.construct(requireValue(expectedRoot.querySelector('.toast')), 'Toast')
		const toast = createBootstrapToast(fixture.element)
		try {
			// Control: the emulation reached both realms, so the fade computes no transition in each.
			for (const host of [expectedRoot.querySelector('.toast'), fixture.element]) {
				const element = requireValue(host)
				const style = requireValue(element.ownerDocument.defaultView).getComputedStyle(element)
				expect(style.transitionDuration).toBe('0s')
			}
			// The animated fade lasts 150 ms, so a settled toast inside 60 ms is the reduced reading.
			const steps: readonly OracleStep[] = [
				{ action: 'call', selector: '.toast', method: 'show' },
				{ action: 'call', selector: '.toast', method: 'bound' },
				{ action: 'call', selector: '.toast', method: 'hide' },
				{ action: 'call', selector: '.toast', method: 'bound' },
			]
			const expected = await runSteps(
				{
					root: expectedRoot,
					call: (_element, method) => {
						if (method === 'bound') return waitForDelay(60)
						return bootstrap.call(method)
					},
				},
				steps,
			)
			const actual = await runSteps(
				{
					root,
					call: (_element, method) => {
						if (method === 'bound') return waitForDelay(60)
						if (method === 'show') return toast.show()
						return toast.hide()
					},
				},
				steps,
			)
			expect(ledger.compare(expected, actual, [])).toEqual({ differences: [], unused: [] })
			for (const transcript of [expected, actual])
				for (const [index, classes] of [
					[1, '["fade","show","toast"]'],
					[3, '["fade","hide","toast"]'],
				] as const)
					expect(transcript[index]?.results).toContainEqual({
						path: '$/div[1]',
						property: 'class',
						value: classes,
					})
		} finally {
			toast.dispose()
			oracle.destroy()
			root.remove()
			await sendProtocol('Emulation.setEmulatedMedia', { features: [] })
		}
	})
	it('matches disposal during scheduled hide through a bounded no-event window', async () => {
		const result = await compareToast(
			ledger,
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
			result.actual[2]?.results.filter((reading) => reading.property.endsWith('.name')),
		).toEqual([])
	})
	it('reddens an extra engine class write', async () => {
		const result = await compareToast(
			ledger,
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
		const events = createRecorder<readonly [Event]>()
		const toast = createBootstrapToast(fixture.element, {
			animation: false,
			autohide: true,
			delay: 30,
			on: {
				show: events.handler,
				shown: events.handler,
				hide: events.handler,
				hidden: events.handler,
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
			expect(toast.isShown()).toBe(true)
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
			toast.dispose()
			for (const name of ['show.bs.toast', 'shown.bs.toast', 'hide.bs.toast', 'hidden.bs.toast'])
				fixture.element.dispatchEvent(new Event(name))
			toast.show()
			toast.hide()
			expect(events.count).toBe(4)
			expect(toast.isDisposed()).toBe(true)
			expect(createBootstrapToast(fixture.element)).not.toBe(toast)
			new VeneerRegistry(document)
				.component(createBootstrapToastPlugin(), fixture.element)
				?.dispose()
		} finally {
			toast.dispose()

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
			expect(toast.isShown()).toBe(false)
			expect(
				transcript[0]?.results.filter((reading) => reading.property.startsWith('writes')),
			).toEqual([])
		} finally {
			toast.dispose()
		}
	})
	it('derives pending phases and observes a bounded no-completion-event window after destroy', async () => {
		const fixture = buildToast({ fade: true }, true)
		document.body.append(fixture.element)
		const opened = createRecorder<readonly [Event]>()
		const toast = createBootstrapToast(fixture.element, { on: { shown: opened.handler } })
		try {
			toast.show()
			expect(toast.phase).toBe('showing')
			expect(toast.isShown()).toBe(true)
			toast.dispose()
			await waitForDelay(60)
			expect(opened.count).toBe(0)
			expect(toast.phase).toBe('hidden')
			expect(toast.isDisposed()).toBe(true)
			expect(fixture.element.classList.contains('showing')).toBe(true)
			expect(fixture.element.classList.contains('show')).toBe(false)
		} finally {
			toast.dispose()

			fixture.element.remove()
		}
	})
	it('keeps a typed autohide of false over markup true and observes bounded no-hide and no-write windows', async () => {
		const fixture = buildToast({ fade: true }, true)
		document.body.append(fixture.element)
		const toast = createBootstrapToast(fixture.element, { autohide: false })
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
			expect(toast.isShown()).toBe(true)
			toast.dispose()
			await waitForDelay(60)
			expect(fixture.element.classList.contains('hide')).toBe(false)
		} finally {
			toast.dispose()

			fixture.element.remove()
		}
	})
	it('keeps a toast shown when a show supersedes its pending hide', async () => {
		const fixture = buildToast({ fade: true })
		document.body.append(fixture.element)
		const events = createRecorder<readonly [string]>()
		const toast = createBootstrapToast(fixture.element, { autohide: false })
		try {
			toast.show()
			await waitForCondition('toast shown', () => toast.phase === 'shown')
			for (const name of ['show', 'shown', 'hide', 'hidden'])
				fixture.element.addEventListener(`${name}.bs.toast`, () => events.handler(name))
			toast.hide()
			toast.show()
			await waitForCondition('superseding show completes', () =>
				events.calls.some(([name]) => name === 'shown'),
			)
			expect(toast.phase).toBe('shown')
			expect(fixture.element.className).toBe('toast fade show')
			expect(events.calls).toEqual([['hide'], ['show'], ['shown']])
		} finally {
			toast.dispose()
			fixture.element.remove()
		}
	})
	it('keeps a hiding toast faded out when its hide supersedes a pending show', async () => {
		const fixture = buildToast({ fade: true })
		document.body.append(fixture.element)
		const events = createRecorder<readonly [string]>()
		const classes = createRecorder<readonly [string]>()
		for (const name of ['show', 'shown', 'hide', 'hidden'])
			fixture.element.addEventListener(`${name}.bs.toast`, () => events.handler(name))
		const observer = new MutationObserver(() => classes.handler(fixture.element.className))
		const toast = createBootstrapToast(fixture.element, { autohide: false })
		try {
			toast.show()
			await waitForDelay(60)
			toast.hide()
			observer.observe(fixture.element, { attributeFilter: ['class'] })
			await waitForCondition('superseding hide completes', () =>
				events.calls.some(([name]) => name === 'hidden'),
			)
			await waitForDelay()
			expect(classes.calls).toEqual([['toast fade hide']])
			expect(events.calls).toEqual([['show'], ['hide'], ['hidden']])
		} finally {
			observer.disconnect()
			toast.dispose()
			fixture.element.remove()
		}
	})
	it('holds a toast shown twice while the pointer rests on it', async () => {
		const fixture = buildToast({ fade: true })
		document.body.append(fixture.element)
		const events = createRecorder<readonly [string]>()
		for (const name of ['shown', 'hide'])
			fixture.element.addEventListener(`${name}.bs.toast`, () => events.handler(name))
		const toast = createBootstrapToast(fixture.element, {
			autohide: true,
			delay: 200,
		})
		try {
			toast.show()
			toast.show()
			await waitForCondition('both shows complete', () => events.count === 2)
			fixture.element.dispatchEvent(createPointerEvent('mouseover'))
			// The window crosses the 200 ms deadline either show armed.
			await waitForDelay(300)
			expect(events.calls).toEqual([['shown'], ['shown']])
			expect(toast.phase).toBe('shown')
		} finally {
			toast.dispose()
			fixture.element.remove()
		}
	})
	it.each([
		{ arm: 'before', enter: [], leave: [] },
		{ arm: 'during', enter: ['mouseover'], leave: ['mouseout'] },
	])(
		'hides one time when the automatic dismissal is armed $arm the hide',
		async ({ enter, leave }) => {
			const fixture = buildToast({ fade: true })
			document.body.append(fixture.element)
			const events = createRecorder<readonly [string]>()
			const toast = createBootstrapToast(fixture.element, {
				autohide: true,
				delay: 40,
			})
			try {
				toast.show()
				await waitForEvent<readonly [Event]>((listener) => {
					fixture.element.addEventListener('shown.bs.toast', listener)
					return () => fixture.element.removeEventListener('shown.bs.toast', listener)
				}, 'shown toast')
				for (const name of ['hide', 'hidden'])
					fixture.element.addEventListener(`${name}.bs.toast`, () => events.handler(name))
				for (const name of enter) fixture.element.dispatchEvent(createPointerEvent(name))
				toast.hide()
				for (const name of leave) fixture.element.dispatchEvent(createPointerEvent(name))
				await waitForCondition('hide completes', () =>
					events.calls.some(([name]) => name === 'hidden'),
				)
				// A dismissal armed 40 ms after the hide completes within this window.
				await waitForDelay(100)
				expect(events.calls).toEqual([['hide'], ['hidden']])
			} finally {
				toast.dispose()
				fixture.element.remove()
			}
		},
	)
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
			const configured = createBootstrapToast(host, { on: { shown: first.handler } })
			expect(automatic.isDisposed()).toBe(true)
			expect(configured).not.toBe(automatic)
			expect(createBootstrapToast(host, { on: { shown: second.handler } })).toBe(configured)
			host.dispatchEvent(new Event('shown.bs.toast'))
			expect(first.count).toBe(1)
			expect(second.count).toBe(0)
		} finally {
			new VeneerRegistry(document).component(createBootstrapToastPlugin(), host)?.dispose()
			scope.destroy()
			root.remove()
		}
	})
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
			autohide: false,
			overlay: true,
		})
		const ordinary = createBootstrapToast(requireValue(hosts[1]), { autohide: false })
		try {
			for (const name of ['show.bs.modal', 'show.bs.offcanvas']) {
				await oracle.call(expected, 'show')
				requireValue(oracle.root.querySelector('.modal')).dispatchEvent(
					new Event(name, { bubbles: true }),
				)
				opted.show()
				ordinary.show()
				requireValue(root.querySelector('.modal')).dispatchEvent(new Event(name, { bubbles: true }))
				expect(opted.isShown()).toBe(false)
				expect(ordinary.isShown()).toBe(true)
				const bootstrap = [
					{
						label: 'toast:overlay-dismiss',
						results: [
							{
								path: '$',
								property: 'shown',
								value: String(expected.classList.contains('show')),
							},
						],
					},
				]
				const engine = [
					{
						label: 'toast:overlay-dismiss',
						results: [{ path: '$', property: 'shown', value: String(opted.isShown()) }],
					},
				]
				const rows = ledger.rows.filter((row) => row.scenario === 'toast:overlay-dismiss')
				expect(ledger.compare(bootstrap, engine, rows)).toEqual({ differences: [], unused: [] })
				expect(ledger.compare(bootstrap, engine, []).differences).toHaveLength(1)
			}
			opted.dispose()
			opted.element.classList.add('show')
			document.dispatchEvent(new Event('show.bs.modal'))
			expect(opted.element.classList.contains('show')).toBe(true)
		} finally {
			opted.dispose()
			ordinary.dispose()
			oracle.destroy()
			root.remove()
		}
	})
	it('returns the focus to the element that held it when a key closes a toast without a stack', async () => {
		const markup =
			'<button type="button" id="origin">Origin</button><div class="toast" data-bs-animation="false" data-bs-autohide="false"><button type="button" data-bs-dismiss="toast">Close</button></div>'
		const oracle = await createOracle({ plugin: 'Toast', markup })
		const root = render(markup)
		const toast = createBootstrapToast(requireValue(root.querySelector<HTMLElement>('.toast')))
		const readings = createRecorder<readonly [string]>()
		try {
			const expected = requireValue(oracle.root.querySelector<HTMLElement>('.toast'))
			await oracle.call(expected, 'show')
			toast.show()
			for (const surface of [oracle.root, root]) {
				requireValue(surface.querySelector<HTMLElement>('#origin')).focus()
				await pressKeys('{Tab}')
				expect(surface.ownerDocument.activeElement).toBe(surface.querySelector('.toast button'))
				// The bundle holds no instance for the engine's toast, so each surface hides its own.
				await (surface === root ? toast.hide() : oracle.call(expected, 'hide'))
				await waitForFrame()
				readings.handler(String(surface.ownerDocument.activeElement?.id === 'origin'))
			}
			const [bootstrap, engine] = readings.calls.map(([value]) => [
				{ label: 'toast:focus-return', results: [{ path: '$', property: 'returned', value }] },
			])
			const rows = ledger.rows.filter((row) => row.scenario === 'toast:focus-return')
			expect(readings.calls).toStrictEqual([['false'], ['true']])
			expect(ledger.compare(requireValue(bootstrap), requireValue(engine), rows)).toEqual({
				differences: [],
				unused: [],
			})
		} finally {
			toast.dispose()
			oracle.destroy()
			root.remove()
		}
	})

	it('returns the focus to the main landmark when the element that held it is gone, and moves none after a press', async () => {
		const root = render(
			'<main><button type="button">Origin</button><div class="toast" data-bs-animation="false" data-bs-autohide="false"><button type="button">Close</button></div></main>',
		)
		const main = requireValue(root.querySelector('main'))
		const origin = requireValue(root.querySelector('button'))
		const host = requireValue(root.querySelector<HTMLElement>('.toast'))
		const close = requireValue(host.querySelector('button'))
		const toast = createBootstrapToast(host)
		close.addEventListener('click', () => toast.hide())
		try {
			toast.show()
			await userEvent.click(origin)
			await userEvent.click(close)
			await waitForFrame()
			expect(document.activeElement).toBe(document.body)
			toast.show()
			origin.focus()
			await pressKeys('{Tab}')
			expect(document.activeElement).toBe(close)
			origin.remove()
			await pressKeys('{Enter}')
			await waitForFrame()
			expect(document.activeElement).toBe(main)
			main.blur()
			expect(main.hasAttribute('tabindex')).toBe(false)
		} finally {
			toast.dispose()
			root.remove()
		}
	})

	it('restores the main landmark through its hold and keeps the hold after teardown', async () => {
		const root = render(
			'<main><button type="button">Origin</button><div class="toast" data-bs-animation="false" data-bs-autohide="false"><button type="button">Close</button></div></main>',
		)
		const main = requireValue(root.querySelector('main'))
		const origin = requireValue(root.querySelector('button'))
		const toast = createBootstrapToast(requireValue(root.querySelector<HTMLElement>('.toast')))
		const { hold } = toast
		try {
			toast.show()
			origin.focus()
			await pressKeys('{Tab}')
			origin.remove()
			toast.hide()
			expect([document.activeElement, main.getAttribute('tabindex')]).toStrictEqual([main, '-1'])
			hold.release()
			expect(main.hasAttribute('tabindex')).toBe(false)
			toast.dispose()
			expect(toast.hold).toBe(hold)
		} finally {
			toast.dispose()
			root.remove()
		}
	})

	it('reports isShown as Bootstrap does before a show, through a hide, and after it', async () => {
		const fixture = buildToast({ fade: true })
		const oracle = await createOracle({ plugin: 'Toast', markup: fixture.markup })
		document.body.append(fixture.element)
		const expected = requireValue(oracle.root.querySelector('.toast'))
		const toast = createBootstrapToast(fixture.element)
		const bootstrap: unknown[] = []
		const engine: unknown[] = []
		try {
			bootstrap.push(oracle.call(expected, 'isShown'))
			engine.push(toast.isShown())
			for (const method of ['show', 'hide'] as const) {
				oracle.call(expected, method)
				toast[method]()
				bootstrap.push(oracle.call(expected, 'isShown'))
				engine.push(toast.isShown())
				expect(toast.phase).toBe(method === 'show' ? 'showing' : 'hiding')
				await waitForCondition(
					'both transitions end',
					() =>
						!expected.classList.contains('showing') &&
						!fixture.element.classList.contains('showing'),
				)
				bootstrap.push(oracle.call(expected, 'isShown'))
				engine.push(toast.isShown())
			}
			expect(bootstrap).toStrictEqual([false, true, true, true, false])
			expect(engine).toStrictEqual(bootstrap)
		} finally {
			toast.dispose()
			oracle.destroy()
			fixture.element.remove()
		}
	})

	it.each([
		{ source: 'data-bs-overlay', attributes: 'data-bs-overlay="true"', options: {}, shown: false },
		{
			source: 'data-bs-config',
			attributes: `data-bs-config='{"overlay":true}'`,
			options: {},
			shown: false,
		},
		{
			source: 'data-bs-overlay over data-bs-config',
			attributes: `data-bs-overlay="false" data-bs-config='{"overlay":true}'`,
			options: {},
			shown: true,
		},
		{
			source: 'the typed option over the markup',
			attributes: 'data-bs-overlay="true"',
			options: { overlay: false },
			shown: true,
		},
	])('reads overlay from $source', ({ attributes, options, shown }) => {
		const root = render(
			`<div class="toast" data-bs-animation="false" data-bs-autohide="false" ${attributes}></div>`,
		)
		const toast = createBootstrapToast(
			requireValue(root.querySelector<HTMLElement>('.toast')),
			options,
		)
		try {
			toast.show()
			document.dispatchEvent(new Event('show.bs.modal'))
			expect(toast.isShown()).toBe(shown)
		} finally {
			toast.dispose()
			root.remove()
		}
	})

	it('ignores a second hide during the hide transition and returns focus', async () => {
		const root = render(
			'<button type="button" id="origin">Origin</button><div class="toast fade" data-bs-animation="true" data-bs-autohide="false"><button type="button" data-bs-dismiss="toast">Close</button></div>',
		)
		const origin = requireValue(root.querySelector<HTMLElement>('#origin'))
		const host = requireValue(root.querySelector<HTMLElement>('.toast'))
		const close = requireValue(host.querySelector<HTMLElement>('button'))
		const events = createRecorder<readonly [string]>()
		for (const name of ['hide', 'hidden'])
			host.addEventListener(`${name}.bs.toast`, () => events.handler(name))
		const toast = createBootstrapToast(host)
		try {
			toast.show()
			await waitForCondition('toast finishes the show transition', () => toast.phase === 'shown')
			origin.focus()
			await pressKeys('{Tab}')
			expect(document.activeElement).toBe(close)
			toast.hide()
			expect(toast.phase).toBe('hiding')
			close.blur()
			toast.hide()
			await waitForCondition('toast finishes the hide transition', () => toast.phase === 'hidden')
			await waitForDelay(200)
			expect(events.calls).toStrictEqual([['hide'], ['hidden']])
			expect(document.activeElement).toBe(origin)
		} finally {
			toast.dispose()
			root.remove()
		}
	})

	it('keeps an overlay toast shown when a listener prevents show.bs.modal or show.bs.offcanvas', () => {
		const root = render(
			'<div class="toast" data-bs-animation="false" data-bs-autohide="false"></div><div class="modal"></div>',
		)
		const host = requireValue(root.querySelector<HTMLElement>('.toast'))
		const surface = requireValue(root.querySelector<HTMLElement>('.modal'))
		const toast = createBootstrapToast(host, { overlay: true })
		try {
			for (const name of ['show.bs.modal', 'show.bs.offcanvas']) {
				toast.show()
				surface.addEventListener(name, (event) => event.preventDefault(), { once: true })
				surface.dispatchEvent(new Event(name, { bubbles: true, cancelable: true }))
				expect(toast.isShown()).toBe(true)
				// Control: the same event hides the toast when no listener prevents it.
				surface.dispatchEvent(new Event(name, { bubbles: true, cancelable: true }))
				expect(toast.isShown()).toBe(false)
			}
		} finally {
			toast.dispose()
			root.remove()
		}
	})

	it.each([true, false])(
		'emits hidden.bs.toast one time when a hide listener calls hide again with animation=%s',
		async (animation) => {
			const root = render(
				`<div class="toast${animation ? ' fade' : ''}" data-bs-animation="${String(animation)}" data-bs-autohide="false"></div>`,
			)
			const host = requireValue(root.querySelector<HTMLElement>('.toast'))
			const hidden = createRecorder<readonly [string]>()
			const reenter = createRecorder<readonly [number]>()
			const toast = createBootstrapToast(host)
			host.addEventListener('hidden.bs.toast', () => hidden.handler('hidden'))
			host.addEventListener(
				'hide.bs.toast',
				() => {
					reenter.handler(1)
					toast.hide()
				},
				{ once: true },
			)
			try {
				toast.show()
				await waitForCondition('toast is shown', () => toast.phase === 'shown')
				toast.hide()
				await waitForCondition('toast is hidden', () => toast.phase === 'hidden')
				await waitForDelay(200)
				expect(reenter.count).toBe(1)
				expect(hidden.calls).toStrictEqual([['hidden']])
			} finally {
				toast.dispose()
				root.remove()
			}
		},
	)

	it('hides an overlay toast at shown.bs.modal for a detached modal and at shown.bs.offcanvas while shown', async () => {
		const root = render(
			'<div class="toast" data-bs-animation="false" data-bs-autohide="false"></div>',
		)
		const host = requireValue(root.querySelector<HTMLElement>('.toast'))
		const modalElement = document.createElement('div')
		modalElement.className = 'modal'
		modalElement.innerHTML = '<div class="modal-dialog"><div class="modal-content"></div></div>'
		const offcanvasElement = document.createElement('div')
		offcanvasElement.className = 'offcanvas offcanvas-start'
		const toast = createBootstrapToast(host, { overlay: true })
		const modal = createBootstrapModal(modalElement, { backdrop: false })
		const offcanvas = createBootstrapOffcanvas(offcanvasElement, { backdrop: false })
		try {
			toast.show()
			expect([modalElement.isConnected, toast.isShown()]).toStrictEqual([false, true])
			modal.show()
			await waitForCondition('detached modal opens', () => modal.phase === 'shown')
			expect([modalElement.isConnected, toast.isShown()]).toStrictEqual([true, false])
			modal.hide()
			await waitForCondition('modal closes', () => modal.phase === 'hidden')
			toast.show()
			document.body.append(offcanvasElement)
			offcanvasElement.dispatchEvent(new Event('shown.bs.offcanvas', { bubbles: true }))
			expect(toast.isShown()).toBe(false)
		} finally {
			toast.dispose()
			modal.dispose()
			offcanvas.dispose()
			modalElement.remove()
			offcanvasElement.remove()
			root.remove()
		}
	})

	it('consumes every selected departure', () => {
		expect(ledger.unused).toEqual([])
		expect(ledger.unproven).toEqual([])
	})
})

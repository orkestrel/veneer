import type { ComponentEvent } from '@src/browser'
import type { OracleStep, StepTarget } from '../../setupBrowser.js'
import {
	createBootstrapPlugins,
	createToastPlugin,
	Registry,
	createVeneer,
	createToast,
} from '@src/browser'
import { readDepartures } from '../../setup.js'
import { createRecorder, requireValue, waitForDelay, waitForEvent } from '@orkestrel/test'
import { build, createPointerEvent, render } from '@orkestrel/test/browser'
import { describe, expect, it } from 'vitest'
import {
	DepartureLedger,
	buildToast,
	createOracle,
	recordTranscript,
	runSteps,
} from '../../setupBrowser.js'
import guide from '../../../guides/veneer.md?raw'
import 'bootstrap/dist/css/bootstrap.css'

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
	fade = false,
	automatic = false,
	veto = false,
	planted = false,
) {
	const root = build('div')
	const fixture = buildToast({ fade }, automatic)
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
	const toast = createToast(fixture.element, {
		on: {
			hide: (event) => {
				if (veto) event.preventDefault()
			},
		},
	})
	if (veto) expectedHost.addEventListener('hide.bs.toast', (event) => event.preventDefault())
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
			comparison: ledger.compare(
				expected,
				actual,
				ledger.rows.filter((row) => row.scenario.startsWith('toast')),
			),
		}
	} finally {
		toast.destroy()
		engine.destroy()

		root.remove()
		oracle.destroy()
	}
}

describe('Toast', () => {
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
				{ action: 'call', selector: '.toast', method: 'show', until: 'shown.bs.toast' },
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
			expect(result.actual[3]?.readings).toContainEqual({
				path: '$/div[1]',
				property: 'class',
				value: '["show","toast"]',
			})
			expect(result.actual[internal ? 5 : 3]?.readings).toContainEqual({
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
		const toast = createToast(fixture.element, {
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
			expect(createToast(fixture.element)).toBe(toast)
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
			expect(createToast(fixture.element)).not.toBe(toast)
			new Registry(document).component(createToastPlugin(), fixture.element)?.destroy()
		} finally {
			toast.destroy()

			fixture.element.remove()
		}
	})
	it('honors show veto without a class write', async () => {
		const fixture = buildToast()
		const toast = createToast(fixture.element, { on: { show: (event) => event.preventDefault() } })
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
		const toast = createToast(fixture.element, { on: { open: opened.handler } })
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
		const toast = createToast(fixture.element, { dismiss: { automatic: false } })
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
			const automatic = createToast(host)
			const configured = createToast(host, { on: { open: first.handler } })
			expect(automatic.destroyed).toBe(true)
			expect(configured).not.toBe(automatic)
			expect(createToast(host, { on: { open: second.handler } })).toBe(configured)
			host.dispatchEvent(new Event('shown.bs.toast'))
			expect(first.count).toBe(1)
			expect(second.count).toBe(0)
		} finally {
			new Registry(document).component(createToastPlugin(), host)?.destroy()
			scope.destroy()
			root.remove()
		}
	})
})

const ledger = new DepartureLedger(readDepartures(guide, 'Engine departures'), 'Toast')
it('consumes every selected departure', () => {
	expect(ledger.unused).toEqual([])
	expect(ledger.unproven).toEqual([])
})

import { Engine } from '@src/browser'
import type { OracleStep, TranscriptCheckpoint } from '../../setupBrowser.js'
import type { TooltipInterface } from '@src/browser'
import { isObject } from '@orkestrel/contract'
import { isVeneerError } from '@src/core'
import { createRecorder, requireValue, waitForCondition, waitForDelay } from '@orkestrel/test'
import { createPointerEvent, waitForFrame, render } from '@orkestrel/test/browser'
import { describe, expect, it } from 'vitest'
import { createEngine, createTooltip } from '@src/browser'
import {
	buildTooltip,
	compareTranscripts,
	createOracle,
	recordTranscript,
	runSteps,
} from '../../setupBrowser.js'
import { readDepartures } from '../../setup.js'
import guide from '../../../guides/veneer.md?raw'
import 'bootstrap/dist/css/bootstrap.css'

describe('Tooltip oracle', () => {
	it('P7 settles a delegated child and replaces its markup lifetime with options', () => {
		const root = render(
			'<section><button class="child" title="Child title" data-bs-content="Child body">Child</button></section>',
		)
		document.body.append(root)
		const child = requireValue(root.querySelector<HTMLElement>('.child'))
		const parent = createTooltip(root, {
			selector: '.child',
			animation: false,
			trigger: { hover: true, focus: false, click: false },
		})
		try {
			child.dispatchEvent(createPointerEvent('mouseover'))
			const registered = requireValue(Engine.registry(document).component(child, 'tooltip'))
			expect(createTooltip(child)).toBe(registered)
			expect(createTooltip(child)).toBe(registered)
			const replacement = createTooltip(child, {
				animation: false,
				content: { title: 'Replacement' },
			})
			expect(registered.destroyed).toBe(true)
			expect(replacement).not.toBe(registered)
			expect(createTooltip(child)).toBe(replacement)
			expect(Engine.registry(document).component(child, 'tooltip')).toBe(replacement)
		} finally {
			Engine.registry(document).component(child, 'tooltip')?.destroy()
			parent.destroy()
			root.remove()
		}
	})
	it('reports TIP_HIDDEN through the browser error contract', () => {
		const trigger = document.createElement('button')
		trigger.style.display = 'none'
		const component = createTooltip(trigger)
		try {
			let failure: unknown
			try {
				component.show()
			} catch (error) {
				failure = error
			}
			expect(failure).toMatchObject({ name: 'VeneerError', code: 'TIP_HIDDEN' })
			expect(isVeneerError(failure) && failure.code).toBe('TIP_HIDDEN')
		} finally {
			component.destroy()
		}
	})
	it.each([
		'hover',
		'focus',
		'simultaneous',
		'click',
		'manual',
		'delegated',
		'cancelled delay',
		'reentry',
		'title restoration',
		'empty trigger',
		'HTML',
		'transform',
		'container',
		'modal',
		'detached',
		'show veto',
		'hide veto',
		'insert veto',
		'reduced motion',
		'no title',
		'display none',
	])('matches lifecycle and content with bounded absence windows: %s', async (scenario) => {
		const fixture = buildTooltip()
		const root = document.createElement('section')
		root.id = 'fixture'
		root.style.cssText = 'position:fixed;left:150px;top:150px'
		fixture.element.setAttribute('data-bs-container', '#fixture')
		fixture.element.setAttribute('data-bs-custom-class', 'message')
		if (['hover', 'focus', 'simultaneous', 'cancelled delay', 'reentry'].includes(scenario))
			fixture.element.setAttribute('data-bs-trigger', 'hover focus')
		if (scenario === 'click') fixture.element.setAttribute('data-bs-trigger', 'click')
		if (['cancelled delay', 'reentry'].includes(scenario))
			fixture.element.setAttribute('data-bs-delay', '{"show":30,"hide":30}')
		if (['title restoration', 'empty trigger'].includes(scenario)) {
			fixture.element.removeAttribute('data-bs-title')
			fixture.element.setAttribute('title', 'Original title')
			if (scenario === 'empty trigger') fixture.element.textContent = ''
		}
		if (['HTML', 'transform'].includes(scenario)) {
			fixture.element.setAttribute('data-bs-html', 'true')
			fixture.element.setAttribute(
				'data-bs-title',
				'<b>Safe</b><img src="x" onerror="evil()"><a href="javascript:evil()">Link</a>',
			)
		}
		if (scenario === 'no title') fixture.element.removeAttribute('data-bs-title')
		if (scenario === 'display none') fixture.element.style.display = 'none'
		if (scenario === 'modal') root.className = 'modal show d-block'
		if (scenario === 'delegated') {
			fixture.element.setAttribute('data-bs-selector', '.child')
			fixture.element.setAttribute('data-bs-trigger', 'hover focus')
			fixture.element.innerHTML = '<span class="child" title="Child title">Child</span>'
		}
		if (scenario === 'reduced motion') {
			fixture.element.setAttribute('data-bs-animation', 'true')
			// Both realms emulate reduced motion without changing the host preference.
			const style = document.createElement('style')
			style.textContent = '.tooltip { transition: none !important; }'
			root.append(style)
		}
		root.append(fixture.element)
		const oracle = await createOracle({ plugin: 'Tooltip', markup: root.outerHTML, frame: {} })
		document.body.append(root)
		const transcripts: Array<readonly TranscriptCheckpoint[]> = []
		let component: TooltipInterface | undefined
		try {
			for (const host of [requireValue(oracle.document.getElementById('fixture')), root]) {
				const trigger = requireValue(host.querySelector<HTMLElement>('#tooltip'))
				const target =
					scenario === 'delegated'
						? requireValue(trigger.querySelector<HTMLElement>('.child'))
						: trigger
				const native = host === root
				const controller = new AbortController()
				// Bootstrap adds `show` before its completion timer fires `shown`, so the wait reads the event.
				const shown = createRecorder<readonly [Event]>()
				host.addEventListener('shown.bs.tooltip', shown.handler, { signal: controller.signal })
				if (scenario.endsWith('veto')) {
					const name = scenario === 'insert veto' ? 'inserted' : scenario.split(' ')[0]
					trigger.addEventListener(`${name}.bs.tooltip`, (event) => event.preventDefault(), {
						signal: controller.signal,
					})
				}
				try {
					transcripts.push(
						await recordTranscript(host, async (checkpoint) => {
							const observations = new Map<string, unknown>()
							if (native)
								component = createTooltip(trigger, {
									...(scenario === 'container' ? { container: host } : {}),
									...(scenario === 'transform'
										? {
												sanitize: {
													transform: (html) =>
														html.includes('tooltip-arrow') ? html : '<em>Replacement</em>',
												},
											}
										: {}),
								})
							else {
								const bootstrap: unknown = Reflect.get(oracle.window, 'bootstrap')
								if (!isObject(bootstrap)) throw new Error('Missing Bootstrap registry')
								const constructor: unknown = Reflect.get(bootstrap, 'Tooltip')
								if (typeof constructor !== 'function')
									throw new Error('Missing Tooltip constructor')
								Reflect.construct(constructor, [
									trigger,
									{
										...(scenario === 'container' ? { container: host } : {}),
										...(scenario === 'transform'
											? {
													sanitizeFn: (html: string) =>
														html.includes('tooltip-arrow') ? html : '<em>Replacement</em>',
												}
											: {}),
									},
								])
							}
							checkpoint('initialize')
							if (scenario === 'detached') trigger.remove()
							if (scenario === 'display none') {
								try {
									if (native) component?.show()
									else oracle.call(trigger, 'show')
								} catch (error) {
									observations.set(
										'refusal',
										native
											? isVeneerError(error) && error.code === 'TIP_HIDDEN'
											: isObject(error) &&
													'message' in error &&
													typeof error.message === 'string' &&
													error.message.includes('show on visible elements'),
									)
								}
							} else if (
								['hover', 'simultaneous', 'delegated', 'cancelled delay', 'reentry'].includes(
									scenario,
								)
							) {
								target.dispatchEvent(createPointerEvent('mouseover'))
								target.dispatchEvent(createPointerEvent('mouseenter', { bubbles: false }))
								if (scenario === 'simultaneous')
									target.dispatchEvent(new FocusEvent('focusin', { bubbles: true }))
								if (scenario === 'cancelled delay')
									target.dispatchEvent(createPointerEvent('mouseout'))
							} else if (scenario === 'focus')
								target.dispatchEvent(new FocusEvent('focusin', { bubbles: true }))
							else if (scenario === 'click') target.dispatchEvent(createPointerEvent('click'))
							else if (scenario === 'manual') {
								target.dispatchEvent(createPointerEvent('mouseover'))
								target.dispatchEvent(createPointerEvent('click'))
								await waitForDelay(40)
								observations.set('manual', host.querySelector('.tooltip') === null)
								if (native) component?.show()
								else oracle.call(trigger, 'show')
							} else if (native) component?.show()
							else oracle.call(trigger, 'show')
							const refused = [
								'cancelled delay',
								'show veto',
								'detached',
								'no title',
								'display none',
							].includes(scenario)
							if (refused) await waitForDelay(40)
							else
								await waitForCondition('tooltip shown', () => shown.count > 0)
							await waitForFrame()
							const panel = host.querySelector('.tooltip')
							expect(Boolean(panel)).toBe(!refused)
							if (scenario === 'HTML') {
								observations.set('html', panel?.querySelector('b')?.textContent)
								observations.set('unsafe', panel?.querySelector('[onerror], [href]') === null)
							}
							if (scenario === 'transform')
								observations.set('transform', panel?.querySelector('em')?.textContent)
							checkpoint('opened', [
								{ path: 'panel', property: 'content', value: panel?.textContent ?? undefined },
							])
							if (['hover', 'simultaneous', 'delegated', 'reentry'].includes(scenario)) {
								target.dispatchEvent(createPointerEvent('mouseout'))
								target.dispatchEvent(createPointerEvent('mouseleave', { bubbles: false }))
								if (scenario === 'reentry') target.dispatchEvent(createPointerEvent('mouseover'))
								if (scenario === 'simultaneous' || scenario === 'reentry') {
									await waitForDelay(40)
									observations.set('retained', host.querySelector('.tooltip.show') !== null)
									checkpoint('retained')
									if (scenario === 'simultaneous')
										target.dispatchEvent(new FocusEvent('focusout', { bubbles: true }))
									else target.dispatchEvent(createPointerEvent('mouseout'))
								}
							} else if (scenario === 'focus')
								target.dispatchEvent(new FocusEvent('focusout', { bubbles: true }))
							else if (scenario === 'click') target.dispatchEvent(createPointerEvent('click'))
							else if (scenario === 'modal')
								host.dispatchEvent(new Event('hide.bs.modal', { bubbles: true, cancelable: true }))
							else if (native) component?.hide()
							else oracle.call(trigger, 'hide')
							if (scenario === 'hide veto' || refused) await waitForDelay(40)
							else
								await waitForCondition(
									'tooltip removed',
									() => host.querySelector('.tooltip') === null,
								)
							expect(Boolean(host.querySelector('.tooltip.show'))).toBe(scenario === 'hide veto')
							checkpoint('closed')
							if (native) component?.destroy()
							else oracle.call(trigger, 'dispose')
							if (scenario === 'delegated') {
								if (native) createTooltip(target).destroy()
								else oracle.call(target, 'dispose')
							}
							if (['title restoration', 'empty trigger'].includes(scenario))
								observations.set('title', trigger.getAttribute('title'))
							checkpoint('destroyed')
							expect(Object.fromEntries(observations)).toEqual({
								...(scenario === 'display none' ? { refusal: true } : {}),
								...(scenario === 'manual' ? { manual: true } : {}),
								...(scenario === 'HTML' ? { html: 'Safe', unsafe: true } : {}),
								...(scenario === 'transform' ? { transform: 'Replacement' } : {}),
								...(['simultaneous', 'reentry'].includes(scenario) ? { retained: true } : {}),
								...(['title restoration', 'empty trigger'].includes(scenario)
									? { title: 'Original title' }
									: {}),
							})
						}),
					)
				} finally {
					controller.abort()
				}
			}
			// Placement styles and its ordered attribute writes have their own departure proof.
			const [before, after] = transcripts.map((transcript) =>
				transcript.map((checkpoint) => {
					const indices = new Map<string, number>()
					return {
						...checkpoint,
						readings: checkpoint.readings
							.filter(
								(reading) =>
									reading.property !== 'style' &&
									!/^writes\[\d+\]\.(?:style|data-popper-placement)\./u.test(reading.property),
							)
							.map((reading) => ({
								...reading,
								property: reading.property.replace(/^writes\[(\d+)\]/u, (_match, index: string) => {
									if (!indices.has(index)) indices.set(index, indices.size)
									return `writes[${indices.get(index)}]`
								}),
							})),
					}
				}),
			)
			expect(compareTranscripts(requireValue(before), requireValue(after), [])).toEqual({
				differences: [],
				unused: [],
			})
			expect(
				compareTranscripts(
					requireValue(before),
					requireValue(after).map((checkpoint) => ({
						...checkpoint,
						readings: [
							...checkpoint.readings,
							{ path: '$', property: 'undeclared', value: 'mutation' },
						],
					})),
					[],
				).differences,
			).toHaveLength(requireValue(before).length)
		} finally {
			component?.destroy()
			createEngine(document).destroy()
			root.remove()
			oracle.destroy()
		}
	})
	it('matches manual insertion, generated relationships, and removal', async () => {
		const fixture = buildTooltip()
		const root = document.createElement('section')
		root.id = 'fixture'
		root.style.cssText = 'position:fixed;left:100px;top:100px'
		fixture.element.setAttribute('data-bs-container', '#fixture')
		root.append(fixture.element)
		const oracle = await createOracle({ plugin: 'Tooltip', markup: root.outerHTML, frame: {} })
		document.body.append(root)
		const engine = createEngine(root)
		const component = createTooltip(fixture.element)
		const steps: readonly OracleStep[] = [
			{ action: 'call', selector: '#tooltip', method: 'show' },
			{ action: 'call', selector: '#tooltip', method: 'hide' },
		]
		try {
			const expectedRoot = requireValue(oracle.document.getElementById('fixture'))
			const expected = await runSteps({ ...oracle, root: expectedRoot }, steps)
			const actual = await runSteps(
				{
					root,
					call(_element, method) {
						if (method === 'show') component.show()
						else component.hide()
					},
				},
				steps,
			)
			const [before, after] = [expected, actual].map((transcript) =>
				transcript.map((checkpoint) => {
					const indices = new Map<string, number>()
					return {
						...checkpoint,
						label: checkpoint.label === '1:call' ? 'tooltip:show' : 'tooltip:hide',
						readings: checkpoint.readings
							.filter(
								(reading) =>
									reading.property !== 'style' &&
									!/^writes\[\d+\]\.style\./u.test(reading.property),
							)
							.map((reading) => ({
								...reading,
								property: reading.property.replace(/^writes\[(\d+)\]/u, (_match, index: string) => {
									if (!indices.has(index)) indices.set(index, indices.size)
									return `writes[${indices.get(index)}]`
								}),
							})),
					}
				}),
			)
			const rows = readDepartures(guide, 'Engine departures').filter((row) =>
				row.scenario.startsWith('tooltip'),
			)
			expect(rows).toHaveLength(10)
			expect(compareTranscripts(requireValue(before), requireValue(after), rows)).toEqual({
				differences: [],
				unused: [],
			})
			for (const row of rows) {
				expect(
					compareTranscripts(
						requireValue(before),
						requireValue(after),
						rows.filter((candidate) => candidate !== row),
					).differences,
				).toHaveLength(1)
				for (const property of ['bootstrap', 'engine'] as const)
					expect(
						compareTranscripts(
							requireValue(before),
							requireValue(after),
							rows.map((candidate) =>
								candidate === row ? { ...row, [property]: 'wrong' } : candidate,
							),
						).differences.length,
					).toBeGreaterThan(0)
			}
			expect(
				compareTranscripts(requireValue(before), requireValue(after), [
					...rows,
					{ ...requireValue(rows[0]), scenario: 'planted' },
				]).unused,
			).toHaveLength(1)
		} finally {
			component.destroy()
			engine.destroy()
			createEngine(document).destroy()
			root.remove()
			oracle.destroy()
		}
	})
	it('replaces a markup-built lifetime with explicit hooks and keeps the configured lifetime', () => {
		const root = render(
			'<button id="configured" data-bs-toggle="tooltip" title="Hint" data-bs-animation="false">Hint</button>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLElement>('#configured'))

		const scope = createEngine(document)
		const first = createRecorder<readonly [Event]>()
		const second = createRecorder<readonly [Event]>()
		try {
			const automatic = createTooltip(host)
			const configured = createTooltip(host, { on: { open: first.handler } })
			expect(automatic.destroyed).toBe(true)
			expect(configured).not.toBe(automatic)
			expect(createTooltip(host, { on: { open: second.handler } })).toBe(configured)
			host.dispatchEvent(new Event('shown.bs.tooltip'))
			expect(first.count).toBe(1)
			expect(second.count).toBe(0)
		} finally {
			Engine.registry(document).component(host, 'tooltip')?.destroy()
			scope.destroy()
			root.remove()
		}
	})
})

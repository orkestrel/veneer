import type { PopoverInterface } from '@src/browser'
import type { OracleStep, TranscriptCheckpoint } from '../../setupBrowser.js'
import { createRecorder, requireValue, waitForCondition, waitForDelay } from '@orkestrel/test'
import { createPointerEvent, waitForFrame, render } from '@orkestrel/test/browser'
import { describe, expect, it } from 'vitest'
import { Engine } from '@src/browser'
import { createEngine, createPopover } from '@src/browser'
import {
	buildPopover,
	compareTranscripts,
	createOracle,
	recordTranscript,
	runSteps,
} from '../../setupBrowser.js'
import { readDepartures } from '../../setup.js'
import guide from '../../../guides/veneer.md?raw'
import 'bootstrap/dist/css/bootstrap.css'

describe('Popover oracle', () => {
	it('P7 settles a delegated child and replaces its markup lifetime with options', () => {
		const root = render(
			'<section><button class="child" title="Child title" data-bs-content="Child body">Child</button></section>',
		)
		document.body.append(root)
		const child = requireValue(root.querySelector<HTMLElement>('.child'))
		const parent = createPopover(root, {
			selector: '.child',
			animation: false,
			trigger: { hover: true, focus: false, click: false },
		})
		try {
			child.dispatchEvent(createPointerEvent('mouseover'))
			const registered = requireValue(Engine.registry(document).component(child, 'popover'))
			expect(createPopover(child)).toBe(registered)
			expect(createPopover(child)).toBe(registered)
			const replacement = createPopover(child, {
				animation: false,
				content: { title: 'Replacement' },
			})
			expect(registered.destroyed).toBe(true)
			expect(replacement).not.toBe(registered)
			expect(createPopover(child)).toBe(replacement)
			expect(Engine.registry(document).component(child, 'popover')).toBe(replacement)
		} finally {
			Engine.registry(document).component(child, 'popover')?.destroy()
			parent.destroy()
			root.remove()
		}
	})
	it.each([
		'absent header',
		'absent body',
		'both',
		'empty',
		'text',
		'HTML',
		'default click',
		'custom triggers',
		'write',
		'flip',
		'destroy',
		'show veto',
		'hide veto',
	])(
		'matches slots, triggers, placement, and disposal with bounded absence windows: %s',
		async (scenario) => {
			const fixture = buildPopover()
			const root = document.createElement('section')
			root.id = 'fixture'
			root.style.cssText = 'position:fixed;left:150px;top:150px'
			fixture.element.setAttribute('data-bs-container', '#fixture')
			if (['absent header', 'empty'].includes(scenario))
				fixture.element.removeAttribute('data-bs-title')
			if (['absent body', 'empty'].includes(scenario))
				fixture.element.removeAttribute('data-bs-content')
			if (['text', 'HTML'].includes(scenario)) {
				fixture.element.setAttribute('data-bs-title', '<b>Title</b>')
				fixture.element.setAttribute('data-bs-content', '<em>Body</em><img onerror="unsafe()">')
				fixture.element.setAttribute('data-bs-html', String(scenario === 'HTML'))
			}
			if (['default click', 'write'].includes(scenario))
				fixture.element.removeAttribute('data-bs-trigger')
			if (scenario === 'custom triggers')
				fixture.element.setAttribute('data-bs-trigger', 'hover focus')
			if (scenario === 'flip') root.style.cssText = 'position:fixed;right:0;top:150px'
			root.append(fixture.element)
			const oracle = await createOracle({ plugin: 'Popover', markup: root.outerHTML, frame: {} })
			document.body.append(root)
			let component: PopoverInterface | undefined
			const transcripts: Array<readonly TranscriptCheckpoint[]> = []
			try {
				for (const host of [requireValue(oracle.document.getElementById('fixture')), root]) {
					const trigger = requireValue(host.querySelector<HTMLElement>('#popover'))
					const native = host === root
					// Bootstrap adds `show` before its completion timer fires `shown`, so the wait reads the event.
					const shown = createRecorder<readonly [Event]>()
					host.addEventListener('shown.bs.popover', shown.handler)
					if (native) component = createPopover(trigger)
					else oracle.call(trigger, 'enable')
					if (scenario.endsWith('veto'))
						trigger.addEventListener(`${scenario.split(' ')[0]}.bs.popover`, (event) =>
							event.preventDefault(),
						)
					transcripts.push(
						await recordTranscript(host, async (checkpoint) => {
							const observations = new Map<string, unknown>()
							if (['default click', 'write'].includes(scenario))
								trigger.dispatchEvent(createPointerEvent('click'))
							else if (scenario === 'custom triggers') {
								trigger.dispatchEvent(createPointerEvent('mouseover'))
								trigger.dispatchEvent(new FocusEvent('focusin', { bubbles: true }))
							} else if (native) component?.show()
							else oracle.call(trigger, 'show')
							if (['empty', 'show veto'].includes(scenario)) await waitForDelay(10)
							else
								await waitForCondition('popover shown', () => shown.count > 0)
							await waitForFrame()
							const panel = host.querySelector('.popover')
							expect(Boolean(panel)).toBe(!['empty', 'show veto'].includes(scenario))
							expect(Boolean(panel?.querySelector('.popover-header'))).toBe(
								!['absent header', 'empty', 'show veto'].includes(scenario),
							)
							expect(Boolean(panel?.querySelector('.popover-body'))).toBe(
								!['absent body', 'empty', 'show veto'].includes(scenario),
							)
							expect(Boolean(panel?.querySelector('.popover-arrow'))).toBe(
								!['empty', 'show veto'].includes(scenario),
							)
							expect(panel?.querySelector('b')?.textContent).toBe(
								scenario === 'HTML' ? 'Title' : undefined,
							)
							expect(panel?.querySelector('em')?.textContent).toBe(
								scenario === 'HTML' ? 'Body' : undefined,
							)
							expect(Boolean(panel?.querySelector('[onerror]'))).toBe(false)
							if (scenario === 'flip')
								observations.set('side', panel?.getAttribute('data-popper-placement'))
							checkpoint('opened', [
								{ path: 'panel', property: 'content', value: panel?.textContent ?? undefined },
							])
							if (scenario === 'write') {
								if (native) component?.write({ title: 'Updated title', body: 'Updated body' })
								else
									oracle.call(trigger, 'setContent', [
										{ '.popover-header': 'Updated title', '.popover-body': 'Updated body' },
									])
								await waitForFrame()
								observations.set('previous', panel?.isConnected)
								observations.set('written', host.querySelector('.popover')?.textContent)
								checkpoint('written')
							}
							if (scenario === 'default click') trigger.dispatchEvent(createPointerEvent('click'))
							else if (scenario === 'custom triggers') {
								trigger.dispatchEvent(createPointerEvent('mouseout'))
								await waitForDelay(10)
								observations.set('retained', host.querySelector('.popover.show') !== null)
								checkpoint('retained')
								trigger.dispatchEvent(new FocusEvent('focusout', { bubbles: true }))
							} else if (scenario !== 'destroy') {
								if (native) component?.hide()
								else oracle.call(trigger, 'hide')
							}
							if (['destroy', 'hide veto', 'empty', 'show veto'].includes(scenario))
								await waitForDelay(10)
							else
								await waitForCondition(
									'popover removed',
									() => host.querySelector('.popover') === null,
								)
							expect(Boolean(host.querySelector('.popover.show'))).toBe(
								['destroy', 'hide veto'].includes(scenario),
							)
							checkpoint('closed')
							if (native) component?.destroy()
							else oracle.call(trigger, 'dispose')
							expect(host.querySelector('.popover')).toBeNull()
							checkpoint('destroyed')
							expect(Object.fromEntries(observations)).toEqual({
								...(scenario === 'flip' ? { side: 'left' } : {}),
								...(scenario === 'write'
									? { previous: false, written: 'Updated titleUpdated body' }
									: {}),
								...(scenario === 'custom triggers' ? { retained: true } : {}),
							})
						}),
					)
				}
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
									property: reading.property.replace(
										/^writes\[(\d+)\]/u,
										(_match, index: string) => {
											if (!indices.has(index)) indices.set(index, indices.size)
											return `writes[${indices.get(index)}]`
										},
									),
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
		},
	)
	it('boots the click profile, replaces markup configuration, and releases hooks and registry', async () => {
		const fixture = buildPopover()
		fixture.element.removeAttribute('data-bs-trigger')
		document.body.append(fixture.element)
		const engine = createEngine(document)
		const owner = Engine.registry(document)
		const boot = requireValue(owner.component(fixture.element, 'popover'))
		const opened = createRecorder<readonly [Event]>()
		try {
			expect(createPopover(fixture.element)).toBe(boot)
			const component = createPopover(fixture.element, {
				content: { body: 'Configured body' },
				on: { open: opened.handler },
			})
			expect(boot.destroyed).toBe(true)
			expect(createPopover(fixture.element, { content: { body: 'Ignored' } })).toBe(component)
			fixture.element.dispatchEvent(createPointerEvent('click'))
			await waitForCondition('configured popover shown', () => opened.count === 1)
			expect(component.panel?.textContent).toBe('PlacementConfigured body')
			expect(opened.count).toBe(1)
			component.destroy()
			expect(component.destroyed).toBe(true)
			expect(component.panel).toBeUndefined()
			expect(owner.component(fixture.element, 'popover')).toBeUndefined()
			fixture.element.dispatchEvent(new Event('shown.bs.popover'))
			expect(opened.count).toBe(1)
		} finally {
			engine.destroy()
			fixture.element.remove()
		}
	})
	it('matches manual insertion, generated relationships, and removal', async () => {
		const fixture = buildPopover()
		const root = document.createElement('section')
		root.id = 'fixture'
		root.style.cssText = 'position:fixed;left:100px;top:100px'
		fixture.element.setAttribute('data-bs-container', '#fixture')
		root.append(fixture.element)
		const oracle = await createOracle({ plugin: 'Popover', markup: root.outerHTML, frame: {} })
		document.body.append(root)
		const engine = createEngine(root)
		const component = createPopover(fixture.element)
		const steps: readonly OracleStep[] = [
			{ action: 'call', selector: '#popover', method: 'show' },
			{ action: 'call', selector: '#popover', method: 'hide' },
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
						label: checkpoint.label === '1:call' ? 'popover:show' : 'popover:hide',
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
				row.scenario.startsWith('popover'),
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
			'<button id="configured" data-bs-toggle="popover" data-bs-content="Context" data-bs-animation="false">Context</button>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLElement>('#configured'))

		const scope = createEngine(document)
		const first = createRecorder<readonly [Event]>()
		const second = createRecorder<readonly [Event]>()
		try {
			const automatic = createPopover(host)
			const configured = createPopover(host, { on: { open: first.handler } })
			expect(automatic.destroyed).toBe(true)
			expect(configured).not.toBe(automatic)
			expect(createPopover(host, { on: { open: second.handler } })).toBe(configured)
			host.dispatchEvent(new Event('shown.bs.popover'))
			expect(first.count).toBe(1)
			expect(second.count).toBe(0)
		} finally {
			Engine.registry(document).component(host, 'popover')?.destroy()
			scope.destroy()
			root.remove()
		}
	})
})

import type { PopoverInterface } from '../../../src/browser/types.js'
import type { TranscriptCheckpoint } from '../../setupBrowser.js'
import { createRecorder, requireValue, waitForDelay } from '@orkestrel/test'
import { createPointerEvent, waitForFrame } from '@orkestrel/test/browser'
import { describe, expect, it } from 'vitest'
import { Engine } from '../../../src/browser/Engine.js'
import { createEngine, createPopover } from '../../../src/browser/factories.js'
import {
	buildPopover,
	compareTranscripts,
	createOracle,
	recordTranscript,
} from '../../setupBrowser.js'
import 'bootstrap/dist/css/bootstrap.css'

describe('Popover oracle', () => {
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
	])('matches slots, triggers, placement, and disposal: %s', async (scenario) => {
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
				if (native) component = createPopover(trigger)
				else oracle.call(trigger, 'enable')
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
						await waitForDelay(10)
						await waitForFrame()
						const panel = host.querySelector('.popover')
						expect(Boolean(panel)).toBe(scenario !== 'empty')
						expect(Boolean(panel?.querySelector('.popover-header'))).toBe(
							!['absent header', 'empty'].includes(scenario),
						)
						expect(Boolean(panel?.querySelector('.popover-body'))).toBe(
							!['absent body', 'empty'].includes(scenario),
						)
						expect(Boolean(panel?.querySelector('.popover-arrow'))).toBe(scenario !== 'empty')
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
						await waitForDelay(10)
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
	it('boots the click profile, replaces markup configuration, and releases hooks and registry', async () => {
		const fixture = buildPopover()
		fixture.element.removeAttribute('data-bs-trigger')
		document.body.append(fixture.element)
		const engine = createEngine(document)
		const owner = Engine.resolve(document)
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
			await waitForDelay(10)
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
})

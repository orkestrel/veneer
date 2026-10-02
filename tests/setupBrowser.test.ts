import { createRecorder, requireValue, waitForDelay } from '@orkestrel/test'
import { build, createPointerEvent } from '@orkestrel/test/browser'
import { userEvent } from 'vitest/browser'
import { describe, expect, it } from 'vitest'
import {
	buildAlert,
	buildModal,
	compareTranscripts,
	createKeyboardEvent,
	createOracle,
	createPlacementFixture,
	readPlacementGeometry,
	isDimension,
	ORACLE_EVENTS,
	recordTranscript,
	runSteps,
} from './setupBrowser.js'

describe('Bootstrap oracle', () => {
	it('P10 preserves aria text whitespace and rejects a planted class difference', async () => {
		const expected = build('div', { attributes: { 'aria-label': 'two words' } })
		const actual = build('div', { attributes: { 'aria-label': 'two  words' } })
		const control = build('div', { classes: 'planted', attributes: { 'aria-label': 'two words' } })
		const transcripts = await Promise.all(
			[expected, actual, control].map((root) =>
				recordTranscript(root, (checkpoint) => checkpoint('read')),
			),
		)
		expect(
			compareTranscripts(requireValue(transcripts[0]), requireValue(transcripts[2]), [])
				.differences,
		).toHaveLength(1)
		expect(
			compareTranscripts(requireValue(transcripts[0]), requireValue(transcripts[1]), [])
				.differences,
		).toEqual([
			{
				checkpoint: 'read',
				path: '$',
				property: 'aria-label',
				expected: 'two words',
				actual: 'two  words',
			},
		])
	})
	it.each(['Dropdown', 'Tooltip', 'Popover'] as const)(
		'builds matched %s placement fixtures and releases their document state',
		async (plugin) => {
			const direction = document.documentElement.getAttribute('dir')
			const fixture = await createPlacementFixture({
				name: 'harness',
				plugin,
				placement: 'bottom',
				direction: 'rtl',
				transformed: true,
			})
			try {
				expect(fixture.oracle.window.innerWidth).toBe(innerWidth)
				expect(fixture.oracle.window.innerHeight).toBe(innerHeight)
				expect(fixture.oracle.document.documentElement.dir).toBe('rtl')
				expect(document.documentElement.dir).toBe('rtl')
				expect(fixture.wrapper.style.transform).toBe('translate(12px, 18px)')
				expect(fixture.expected.ownerDocument).toBe(fixture.oracle.document)
				expect(fixture.options.reference).toBe(fixture.toggle)
				expect(fixture.options.element).toBe(fixture.panel)
				const geometry = readPlacementGeometry(fixture.expected, fixture.expectedArrow)
				expect(geometry.box.width).toBeGreaterThan(0)
				expect(geometry.box.height).toBeGreaterThan(0)
				expect(geometry.placement).toBe(plugin === 'Dropdown' ? 'bottom-end' : 'bottom')
				expect(Boolean(geometry.arrow)).toBe(plugin !== 'Dropdown')
			} finally {
				fixture.destroy()
			}
			expect(document.documentElement.getAttribute('dir')).toBe(direction)
			expect(fixture.wrapper.isConnected).toBe(false)
			expect(fixture.panel.isConnected).toBe(false)
			expect(fixture.oracle.frame.isConnected).toBe(false)
		},
	)
	it('loads a distinct realm and measures userEvent reach with an outside control', async () => {
		const oracle = await createOracle({
			plugin: 'Alert',
			markup: '<button id="oracle-reach">Inside</button>',
		})
		const outside = document.createElement('button')
		outside.id = 'oracle-control'
		outside.textContent = 'Outside'
		document.body.prepend(outside)
		const control = createRecorder<readonly [Event]>()
		const inside = createRecorder<readonly [Event]>()
		outside.addEventListener('click', control.handler)
		const button = requireValue(oracle.document.querySelector('button'))
		button.addEventListener('click', inside.handler)
		try {
			expect(oracle.document).not.toBe(document)
			await userEvent.click(outside)
			expect(control.count).toBe(1)
			expect(control.calls[0]?.[0].isTrusted).toBe(true)
			await userEvent.click(button, { timeout: 300 })
			expect(inside.count).toBe(1)
			expect(inside.calls[0]?.[0].isTrusted).toBe(false)
			await userEvent.hover(outside)
			expect(() => userEvent.hover(button)).toThrow('hover is not a function')
		} finally {
			outside.remove()
			oracle.destroy()
		}
	})

	it('compares Bootstrap alert dismissal against a second isolated Bootstrap frame', async () => {
		const fixture = buildAlert({ fade: true })
		const first = await createOracle({ plugin: 'Alert', markup: fixture.markup })
		try {
			const expected = await runSteps(first, [
				{ action: 'click', selector: 'button', until: 'closed.bs.alert' },
			])
			const second = await createOracle({ plugin: 'Alert', markup: fixture.markup })
			try {
				const actual = await runSteps(second, [
					{ action: 'click', selector: 'button', until: 'closed.bs.alert' },
				])
				expect(compareTranscripts(expected, actual, [])).toEqual({ differences: [], unused: [] })
				expect(expected[0]?.readings).toEqual(
					expect.arrayContaining([
						expect.objectContaining({ property: 'events[0].name', value: 'close.bs.alert' }),
						expect.objectContaining({ property: 'events[1].name', value: 'closed.bs.alert' }),
					]),
				)
				expect(first.root.querySelector('.alert')).toBeNull()
				expect(second.root.querySelector('.alert')).toBeNull()
			} finally {
				second.destroy()
			}
		} finally {
			first.destroy()
		}
	})

	it('keeps Bootstrap document listeners out of the test document', async () => {
		const fixture = buildAlert()
		const oracle = await createOracle({ plugin: 'Alert', markup: fixture.markup })
		document.body.append(fixture.element)
		try {
			requireValue(fixture.element.querySelector('button')).click()
			expect(fixture.element.isConnected).toBe(true)
			expect('bootstrap' in window).toBe(false)
			expect(oracle.root.querySelector('script')).toBeNull()
			expect(oracle.document.head.querySelector('script')?.src).toContain('bootstrap.bundle.js')
		} finally {
			fixture.element.remove()
			oracle.destroy()
		}
	})

	it('uses trusted Tab traversal in the child realm and the main-document control', async () => {
		const root = build('div')
		root.append(
			build('button', { attributes: { id: 'first' }, text: 'First' }),
			build('button', { attributes: { id: 'second' }, text: 'Second' }),
		)
		const oracle = await createOracle({ plugin: 'Alert', markup: root.innerHTML })
		document.body.append(root)
		const inside = createRecorder<readonly [Event]>()
		const outside = createRecorder<readonly [Event]>()
		oracle.root.addEventListener('keydown', inside.handler)
		root.addEventListener('keydown', outside.handler)
		try {
			await runSteps(oracle, [{ action: 'tab', selector: '#first' }])
			expect(oracle.document.activeElement?.id).toBe('second')
			expect(inside.calls[0]?.[0].isTrusted).toBe(true)
			await runSteps({ ...oracle, root }, [{ action: 'tab', selector: '#first' }])
			expect(document.activeElement?.id).toBe('second')
			expect(outside.calls[0]?.[0].isTrusted).toBe(true)
		} finally {
			root.remove()
			oracle.destroy()
		}
	})

	it('compares Bootstrap modal show and hide against a second isolated Bootstrap frame', async () => {
		const fixture = buildModal({ fade: true })
		const first = await createOracle({ plugin: 'Modal', markup: fixture.markup })
		try {
			const expected = await runSteps(first, [
				{ action: 'call', selector: '.modal', method: 'show', until: 'shown.bs.modal' },
				{ action: 'click', selector: 'button', until: 'hidden.bs.modal' },
			])
			const second = await createOracle({ plugin: 'Modal', markup: fixture.markup })
			try {
				const actual = await runSteps(second, [
					{ action: 'call', selector: '.modal', method: 'show', until: 'shown.bs.modal' },
					{ action: 'click', selector: 'button', until: 'hidden.bs.modal' },
				])
				expect(compareTranscripts(expected, actual, [])).toEqual({ differences: [], unused: [] })
				expect(expected[0]?.readings).toEqual(
					expect.arrayContaining([
						expect.objectContaining({ property: 'events[1].name', value: 'shown.bs.modal' }),
						expect.objectContaining({ property: 'focus', value: '$/div[1]' }),
					]),
				)
				expect(expected[1]?.readings).toEqual(
					expect.arrayContaining([
						expect.objectContaining({ property: 'events[1].name', value: 'hidden.bs.modal' }),
					]),
				)
				expect(first.root.querySelector('.modal-backdrop')).toBeNull()
			} finally {
				second.destroy()
			}
		} finally {
			first.destroy()
		}
	})

	it('reddens an extra transient class write even when final classes match', async () => {
		const root = build('div')
		const expected = await recordTranscript(root, (checkpoint) => checkpoint('extra'))
		const actual = await recordTranscript(root, (checkpoint) => {
			root.classList.add('planted')
			root.classList.remove('planted')
			root.removeAttribute('class')
			checkpoint('extra')
		})
		expect(compareTranscripts(expected, actual, []).differences.length).toBeGreaterThan(0)
		expect(actual[0]?.readings).toContainEqual({
			path: '$',
			property: 'writes[0].class.after',
			value: '["planted"]',
		})
	})

	it('reddens a dropped wire event', async () => {
		const root = build('div')
		const expected = await recordTranscript(root, (checkpoint) => {
			root.dispatchEvent(new Event('show.bs.modal', { bubbles: true }))
			checkpoint('dropped')
		})
		const actual = await recordTranscript(root, (checkpoint) => checkpoint('dropped'))
		expect(compareTranscripts(expected, actual, []).differences.length).toBeGreaterThan(0)
	})

	it('reddens an orphan departure row', async () => {
		const root = build('div')
		const transcript = await recordTranscript(root, (checkpoint) => checkpoint('orphan'))
		const result = compareTranscripts(transcript, transcript, [
			{
				scenario: 'orphan',
				path: '$::class',
				bootstrap: '<absent>',
				engine: '["planted"]',
				reason: 'Control',
				proof: 'orphan',
			},
		])
		expect(result.differences.length).toBeGreaterThan(0)
		expect(result.unused).toHaveLength(1)
	})

	it('reddens a departure with the wrong expected value and accepts the exact row', async () => {
		const root = build('div')
		const expected = await recordTranscript(root, (checkpoint) => checkpoint('wrong'))
		root.classList.add('planted')
		const actual = await recordTranscript(root, (checkpoint) => checkpoint('wrong'))
		const row = {
			scenario: 'wrong',
			path: '$::class',
			bootstrap: '<absent>',
			engine: '["planted"]',
			reason: 'Control',
			proof: 'wrong',
		}
		expect(compareTranscripts(expected, actual, [row])).toEqual({ differences: [], unused: [] })
		const result = compareTranscripts(expected, actual, [{ ...row, bootstrap: '["wrong"]' }])
		expect(result.differences.length).toBeGreaterThan(0)
		expect(result.unused).toHaveLength(1)
	})

	it('records cancellation, stopped propagation, legacy payload, and every wire name', async () => {
		const root = build('div')
		const button = build('button')
		root.append(button)
		button.addEventListener('show.bs.modal', (event) => {
			event.preventDefault()
			event.stopPropagation()
		})
		const transcript = await recordTranscript(root, (checkpoint) => {
			for (const name of ORACLE_EVENTS)
				button.dispatchEvent(
					Object.assign(new Event(name, { bubbles: true, cancelable: true }), {
						relatedTarget: button,
						clickEvent: new Event('click'),
						direction: 'left',
						from: 0,
						to: 1,
					}),
				)
			checkpoint('events')
		})
		expect(
			transcript[0]?.readings
				.filter((reading) => reading.property.endsWith('.name'))
				.map((reading) => reading.value),
		).toEqual(ORACLE_EVENTS)
		expect(transcript[0]?.readings).toEqual(
			expect.arrayContaining([
				expect.objectContaining({ property: 'events[12].defaultPrevented', value: 'true' }),
				expect.objectContaining({ property: 'events[0].relatedTarget', value: '$/button[1]' }),
				expect.objectContaining({ property: 'events[0].clickEvent', value: 'true' }),
				expect.objectContaining({ property: 'events[0].from', value: '0' }),
				expect.objectContaining({ property: 'events[0].to', value: '1' }),
			]),
		)
	})

	it('normalizes generated IDs by the referenced relationship and styles by property', async () => {
		const root = build('div')
		const host = build('button', { attributes: { 'aria-describedby': 'tooltip123' } })
		const tip = build('div', {
			attributes: { id: 'tooltip123', style: 'color:red; display:block' },
		})
		root.append(host, tip)
		const expected = await recordTranscript(root, (checkpoint) => checkpoint('ids'))
		host.setAttribute('aria-describedby', 'tooltip987')
		tip.id = 'tooltip987'
		tip.style.cssText = 'display: block; color: red'
		const actual = await recordTranscript(root, (checkpoint) => checkpoint('ids'))
		expect(compareTranscripts(expected, actual, []).differences).toEqual([])
		expect(expected[0]?.readings).toContainEqual({
			path: '$/div[1]',
			property: 'id',
			value: '@$/button[1]:aria-describedby[0]',
		})
		tip.style.color = 'blue'
		const control = await recordTranscript(root, (checkpoint) => checkpoint('ids'))
		expect(compareTranscripts(expected, control, []).differences.length).toBeGreaterThan(0)
	})

	it('builds safe markup and supplies real synthetic keyboard and pointer events', () => {
		const alert = buildAlert({ id: 'notice', text: '<em>Text</em>' })
		const modal = buildModal()
		expect(alert.markup).toBe(alert.element.outerHTML)
		expect(alert.element.textContent).toBe('<em>Text</em>')
		expect(alert.element.classList.contains('fade')).toBe(false)
		expect(
			modal.element.querySelector('.modal-dialog > .modal-content [data-bs-dismiss="modal"]'),
		).not.toBeNull()
		expect(createKeyboardEvent('keydown', { key: 'Escape' }).key).toBe('Escape')
		expect(createKeyboardEvent('keyup').bubbles).toBe(true)
		expect(createPointerEvent('pointerdown', { pointerType: 'touch' }).pointerType).toBe('touch')
	})

	it('drives real key, focus, hover, tab, scroll, and argument-bearing calls', async () => {
		const oracle = await createOracle({ plugin: 'Modal', markup: buildModal().markup })
		try {
			const transcript = await runSteps(oracle, [
				{
					action: 'call',
					selector: '.modal',
					method: 'show',
					arguments: [oracle.root],
					until: 'shown.bs.modal',
				},
				{ action: 'focus', selector: 'button' },
				{ action: 'hover', selector: 'button' },
				{ action: 'tab', selector: 'button' },
				{ action: 'scroll', selector: '.modal', arguments: [0, 0] },
				{ action: 'key', selector: '.modal', key: 'Escape', until: 'hidden.bs.modal' },
			])
			expect(transcript).toHaveLength(6)
			expect(transcript[0]?.readings).toContainEqual({
				path: '$/div[1]',
				property: 'events[0].relatedTarget',
				value: '$',
			})
			expect(transcript[1]?.readings).toContainEqual({
				path: '$',
				property: 'focus',
				value: '$/div[1]/div[1]/div[1]/button[1]',
			})
			expect(transcript[5]?.readings).toEqual(
				expect.arrayContaining([
					expect.objectContaining({ property: 'events[1].name', value: 'hidden.bs.modal' }),
				]),
			)
			expect(() => oracle.call(oracle.root, 'absent')).toThrow('Unknown Bootstrap method')
			await expect(runSteps(oracle, [{ action: 'focus', selector: '.absent' }])).rejects.toThrow(
				'Missing step target',
			)
		} finally {
			oracle.destroy()
		}
	})

	it('subscribes the completion on a named host that leaves the root before it fires', async () => {
		const anchor = '<a href="#alert" data-bs-dismiss="alert">Dismiss</a>'
		const oracle = await createOracle({ plugin: 'Alert', markup: buildAlert().markup + anchor })
		try {
			const transcript = await runSteps(oracle, [
				{ action: 'click', selector: 'a', host: '#alert', until: 'closed.bs.alert' },
			])
			expect(transcript).toHaveLength(1)
			expect(transcript[0]?.readings).toContainEqual({
				path: '$/div[1]',
				property: 'events[1].name',
				value: 'closed.bs.alert',
			})
			expect(oracle.root.querySelector('#alert')).toBeNull()
			await expect(
				runSteps(oracle, [
					{ action: 'click', selector: 'a', host: '.absent', until: 'closed.bs.alert' },
				]),
			).rejects.toThrow('Missing step host')
		} finally {
			oracle.destroy()
		}
	})

	it('records click cancellation, scroll positions, and settled focus', async () => {
		const root = build('div')
		const anchor = build('a', { attributes: { href: '#nowhere' }, text: 'Cancel' })
		const box = build('div', { attributes: { style: 'height:50px;overflow:auto' } })
		box.append(build('div', { attributes: { style: 'height:300px' }, text: 'Tall' }))
		const field = build('button', { text: 'Focus' })
		root.append(anchor, box, field)
		document.body.append(root)
		anchor.addEventListener('click', (event) => event.preventDefault())
		try {
			const transcript = await runSteps({ root, call: () => undefined }, [
				{ action: 'click', selector: 'a' },
				{ action: 'scroll', selector: 'div', arguments: [120, 0] },
				{ action: 'focus', selector: 'button' },
				{ action: 'click', selector: 'button' },
			])
			expect(transcript[0]?.readings).toContainEqual({
				path: '$',
				property: 'prevented',
				value: 'true',
			})
			expect(transcript[1]?.readings).toContainEqual({
				path: '$/div[1]',
				property: 'scroll',
				value: '120,0',
			})
			expect(transcript[2]?.readings).toContainEqual({
				path: '$',
				property: 'focus',
				value: '$/button[1]',
			})
			expect(transcript[3]?.readings).toContainEqual({
				path: '$',
				property: 'prevented',
				value: 'false',
			})
			field.style.display = 'none'
			const settled = await recordTranscript(root, (checkpoint) => checkpoint('hidden'))
			const focus = settled[0]?.readings.find((reading) => reading.property === 'focus')
			expect(focus?.value).toMatch(/body\[1\]$/)
		} finally {
			root.remove()
		}
	})

	it('resizes the oracle frame through the resize step and refuses a bad dimension', async () => {
		const oracle = await createOracle({ plugin: 'Modal', markup: buildModal().markup })
		try {
			const transcript = await runSteps(oracle, [{ action: 'resize', arguments: [1000, 700] }])
			expect(transcript).toHaveLength(1)
			expect(transcript[0]?.label).toBe('1:resize')
			expect([oracle.window.innerWidth, oracle.window.innerHeight]).toEqual([1000, 700])
			expect(isDimension(1000)).toBe(true)
			expect([isDimension(0), isDimension(1.5), isDimension('800')]).toEqual([false, false, false])
			await expect(runSteps(oracle, [{ action: 'resize', arguments: [0, 700] }])).rejects.toThrow(
				'Resize arguments must be positive integer dimensions',
			)
			await expect(
				runSteps({ root: oracle.root, call: oracle.call }, [
					{ action: 'resize', arguments: [900, 700] },
				]),
			).rejects.toThrow('Missing viewport resize driver')
		} finally {
			oracle.destroy()
		}
	})

	it('disconnects after a throwing scenario and permits a fresh recording', async () => {
		const root = build('div')
		await expect(
			recordTranscript(root, () => {
				throw new Error('scenario failure')
			}),
		).rejects.toThrow('scenario failure')
		root.classList.add('after')
		await waitForDelay(0)
		const transcript = await recordTranscript(root, (checkpoint) => checkpoint('fresh'))
		expect(transcript[0]?.readings.some((reading) => reading.property.startsWith('writes'))).toBe(
			false,
		)
	})
})

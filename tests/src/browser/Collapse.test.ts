import type { OracleStep } from '../../setupBrowser.js'
import { createRecorder, requireValue, waitForDelay, waitForEvent } from '@orkestrel/test'
import { createCollapse, createEngine } from '../../../src/browser/factories.js'
import { compareTranscripts, createOracle, recordTranscript, runSteps } from '../../setupBrowser.js'
import { describe, expect, it } from 'vitest'
import 'bootstrap/dist/css/bootstrap.css'

// Local fixture copy pending integration of the report's setupBrowser patch.
function buildCollapse(horizontal = false, parent = '') {
	const element = document.createElement('div')
	element.id = 'fixture'
	element.tabIndex = -1
	element.style.cssText = 'width:600px'
	element.innerHTML = `<a href="#panel" data-bs-toggle="collapse">Toggle</a><div style="${parent}"><div id="panel" class="collapse${horizontal ? ' collapse-horizontal' : ''}" data-bs-toggle="false"><div style="width:240px;height:48px">Disclosure content</div></div></div>`
	return { element, markup: element.outerHTML }
}

// Local fixture copy pending integration of the report's setupBrowser patch.
function buildAccordion() {
	const element = document.createElement('div')
	element.id = 'fixture'
	element.tabIndex = -1
	element.style.width = '600px'
	element.innerHTML =
		'<div id="accordion"><button data-bs-toggle="collapse" data-bs-target="#first">First</button><div id="first" class="collapse show" data-bs-parent="#accordion" data-bs-toggle="false"><div style="height:48px">First content</div><div id="nested" class="collapse show" data-bs-parent="#first"><div style="height:24px">Nested content</div></div></div><button data-bs-toggle="collapse" data-bs-target="#second">Second</button><div id="second" class="collapse" data-bs-parent="#accordion" data-bs-toggle="false"><div style="height:48px">Second content</div></div></div>'
	return { element, markup: element.outerHTML }
}

describe('Collapse oracle', () => {
	it.each([false, true])(
		'matches nested accordion selection with sibling hide veto %s',
		async (veto) => {
			const fixture = buildAccordion()
			const oracle = await createOracle({ plugin: 'Collapse', markup: fixture.markup })
			document.body.append(fixture.element)
			const engine = createEngine(fixture.element)
			const expectedRoot = requireValue(oracle.root.querySelector<HTMLElement>('#fixture'))
			try {
				if (veto)
					for (const root of [expectedRoot, fixture.element])
						requireValue(root.querySelector('#first')).addEventListener(
							'hide.bs.collapse',
							(event) => event.preventDefault(),
						)
				const expected = await runSteps({ ...oracle, root: expectedRoot }, [
					{ action: 'click', selector: '[data-bs-target="#second"]', until: 'shown.bs.collapse' },
				])
				const actual = await runSteps({ ...oracle, root: fixture.element }, [
					{ action: 'click', selector: '[data-bs-target="#second"]', until: 'shown.bs.collapse' },
				])
				expect(compareTranscripts(expected, actual, [])).toEqual({ differences: [], unused: [] })
				expect(fixture.element.querySelector('#nested')?.className).toBe('collapse show')
				expect(fixture.element.querySelector('#first')?.classList.contains('show')).toBe(veto)
			} finally {
				engine.destroy()
				oracle.destroy()
				fixture.element.remove()
			}
		},
	)

	it('matches a prevented show through the data API', async () => {
		const fixture = buildCollapse()
		const oracle = await createOracle({ plugin: 'Collapse', markup: fixture.markup })
		document.body.append(fixture.element)
		const engine = createEngine(fixture.element)
		const expectedRoot = requireValue(oracle.root.querySelector<HTMLElement>('#fixture'))
		try {
			for (const root of [expectedRoot, fixture.element])
				root.addEventListener('show.bs.collapse', (event) => event.preventDefault())
			const expected = await runSteps({ ...oracle, root: expectedRoot }, [
				{ action: 'click', selector: 'a' },
			])
			const actual = await runSteps({ ...oracle, root: fixture.element }, [
				{ action: 'click', selector: 'a' },
			])
			expect(compareTranscripts(expected, actual, [])).toEqual({ differences: [], unused: [] })
			expect(actual[0]?.readings).toContainEqual({
				path: '$/div[1]/div[1]',
				property: 'events[0].defaultPrevented',
				value: 'true',
			})
		} finally {
			engine.destroy()
			oracle.destroy()
			fixture.element.remove()
		}
	})

	it('matches two clicks before transition completion', async () => {
		const fixture = buildCollapse()
		const oracle = await createOracle({ plugin: 'Collapse', markup: fixture.markup })
		document.body.append(fixture.element)
		const engine = createEngine(fixture.element)
		const expectedRoot = requireValue(oracle.root.querySelector<HTMLElement>('#fixture'))
		try {
			const expected = await recordTranscript(expectedRoot, async (checkpoint) => {
				const trigger = requireValue(expectedRoot.querySelector<HTMLElement>('a'))
				trigger.focus()
				trigger.click()
				trigger.click()
				checkpoint('pending')
				await waitForDelay(400)
				checkpoint('settled')
			})
			const actual = await recordTranscript(fixture.element, async (checkpoint) => {
				const trigger = requireValue(fixture.element.querySelector<HTMLElement>('a'))
				trigger.focus()
				trigger.click()
				trigger.click()
				checkpoint('pending')
				await waitForDelay(400)
				checkpoint('settled')
			})
			expect(compareTranscripts(expected, actual, [])).toEqual({ differences: [], unused: [] })
		} finally {
			engine.destroy()
			oracle.destroy()
			fixture.element.remove()
		}
	})
	it.each([
		['vertical data API', false, '', 'click'],
		['vertical methods', false, '', 'call'],
		['horizontal', true, '', 'click'],
		['padded parent', false, 'padding:13px', 'click'],
		['flex parent', false, 'display:flex;width:350px', 'click'],
	] as const)(
		'matches %s including measured inline writes',
		async (_name, horizontal, parent, action) => {
			const fixture = buildCollapse(horizontal, parent)
			const oracle = await createOracle({ plugin: 'Collapse', markup: fixture.markup })
			document.body.append(fixture.element)
			const engine = createEngine(fixture.element)
			try {
				const steps: readonly OracleStep[] =
					action === 'click'
						? [
								{ action, selector: 'a', until: 'shown.bs.collapse' },
								{ action, selector: 'a', until: 'hidden.bs.collapse' },
							]
						: [
								{ action, selector: '#panel', method: 'show', until: 'shown.bs.collapse' },
								{ action, selector: '#panel', method: 'hide', until: 'hidden.bs.collapse' },
							]
				const expectedRoot = requireValue(oracle.root.querySelector<HTMLElement>('#fixture'))
				expectedRoot.focus()
				const expected = await runSteps({ ...oracle, root: expectedRoot }, steps)
				fixture.element.focus()
				const actual = await runSteps(
					{
						root: fixture.element,
						call(element, method) {
							if (!(element instanceof HTMLElement)) throw new Error('Missing panel')
							const collapse = createCollapse(element, { toggle: false })
							if (method === 'show') collapse.show()
							else collapse.hide()
						},
					},
					steps,
				)
				expect(compareTranscripts(expected, actual, [])).toEqual({ differences: [], unused: [] })
				expect(
					expected[0]?.readings.some(
						(reading) =>
							reading.property.endsWith('.style.after') &&
							reading.value?.includes(horizontal ? '240px' : '48px'),
					),
				).toBe(true)
			} finally {
				engine.destroy()
				oracle.destroy()
				fixture.element.remove()
			}
		},
	)

	it('keeps toggle false, projects options, binds hooks, and releases a destroyed lifetime', async () => {
		const fixture = buildCollapse()
		document.body.append(fixture.element)
		const host = requireValue(fixture.element.querySelector<HTMLElement>('#panel'))
		const hooks = createRecorder<readonly [Event]>()
		const collapse = createCollapse(host, { toggle: false, on: { show: hooks.handler } })
		try {
			expect(collapse.visible).toBe(false)
			expect(collapse.phase).toBe('hidden')
			expect(createCollapse(host)).toBe(collapse)
			const complete = waitForEvent<readonly [Event]>((listener) => {
				host.addEventListener('shown.bs.collapse', listener)
				return () => host.removeEventListener('shown.bs.collapse', listener)
			}, 'expanded panel')
			collapse.show()
			expect(collapse.phase).toBe('showing')
			expect(collapse.visible).toBe(true)
			await complete
			expect(collapse.phase).toBe('shown')
			expect(hooks.count).toBe(1)
			collapse.destroy()
			expect(collapse.destroyed).toBe(true)
			host.dispatchEvent(new Event('show.bs.collapse'))
			expect(hooks.count).toBe(1)
			collapse.show()
			collapse.hide()
			collapse.toggle()
			collapse.destroy()
			expect(host.className).toBe('collapse')
			const replacement = createCollapse(host, { toggle: false })
			expect(replacement).not.toBe(collapse)
			replacement.destroy()
		} finally {
			collapse.destroy()
			fixture.element.remove()
		}
	})

	it('prevents show and ignores a second request while a transition is pending', async () => {
		const fixture = buildCollapse()
		document.body.append(fixture.element)
		const host = requireValue(fixture.element.querySelector<HTMLElement>('#panel'))
		const veto = new AbortController()
		host.addEventListener('show.bs.collapse', (event) => event.preventDefault(), {
			signal: veto.signal,
		})
		const collapse = createCollapse(host, { toggle: false })
		try {
			expect(host.getAttribute('style')).toBeNull()
			collapse.show()
			expect(collapse.phase).toBe('hidden')
			veto.abort()
			const events = createRecorder<readonly [Event]>()
			host.addEventListener('show.bs.collapse', events.handler)
			collapse.show()
			collapse.toggle()
			expect(events.count).toBe(1)
			expect(collapse.phase).toBe('showing')
			collapse.destroy()
			expect(host.getAttribute('style')).toBeNull()
			await waitForDelay(400)
			expect(host.className).toBe('collapse')
			expect(host.getAttribute('style')).toBeNull()
		} finally {
			veto.abort()
			collapse.destroy()
			fixture.element.remove()
		}
	})

	it('rejects a transient dimension mutation even when the final state agrees', async () => {
		const fixture = buildCollapse()
		const expected = await recordTranscript(fixture.element, (checkpoint) => checkpoint('control'))
		const actual = await recordTranscript(fixture.element, (checkpoint) => {
			const host = requireValue(fixture.element.querySelector<HTMLElement>('#panel'))
			host.style.height = '1px'
			host.removeAttribute('style')
			checkpoint('control')
		})
		expect(compareTranscripts(expected, actual, []).differences.length).toBeGreaterThan(0)
	})
})

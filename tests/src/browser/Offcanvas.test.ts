import type { OracleStep } from '../../setupBrowser.js'
import {
	createRecorder,
	requireValue,
	waitForCondition,
	waitForDelay,
	waitForEvent,
} from '@orkestrel/test'
import { build } from '@orkestrel/test/browser'
import { describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { createEngine, createOffcanvas } from '../../../src/browser/factories.js'
import { readDepartures } from '../../setup.js'
import { compareTranscripts, createOracle, runSteps } from '../../setupBrowser.js'
import 'bootstrap/dist/css/bootstrap.css'

describe('offcanvas', () => {
	it.each([
		'data API',
		'methods',
		'scroll with backdrop',
		'scroll without backdrop',
		'lock without backdrop',
		'static backdrop',
		'Escape refused',
		'Escape',
		'backdrop',
		'show veto',
		'hide veto',
		'overlap',
		'responsive',
		'load open',
		'transition none',
		'destroy closing',
	])('matches Bootstrap for %s', async (scenario) => {
		// Local buildOffcanvas copy; the report carries the shared harness patch.
		const element = build('div', {
			classes: `${scenario === 'responsive' ? 'offcanvas-lg' : 'offcanvas'} offcanvas-start`,
			attributes: { id: 'offcanvas', tabindex: '-1' },
		})
		element.append(build('div', { classes: 'offcanvas-body', text: 'Panel message' }))
		requireValue(element.firstElementChild).append(
			build('button', {
				classes: 'btn-close',
				attributes: { type: 'button', 'data-bs-dismiss': 'offcanvas', 'aria-label': 'Close' },
			}),
		)
		const parent = build('section', { attributes: { id: 'parent' } })
		parent.append(element)
		const opener = build('button', {
			attributes: { id: 'opener', 'data-bs-toggle': 'offcanvas', 'data-bs-target': '#offcanvas' },
			text: 'Open',
		})
		if (scenario.startsWith('scroll')) element.setAttribute('data-bs-scroll', 'true')
		if (scenario.endsWith('without backdrop')) element.setAttribute('data-bs-backdrop', 'false')
		if (scenario === 'static backdrop') element.setAttribute('data-bs-backdrop', 'static')
		if (scenario === 'Escape refused') element.setAttribute('data-bs-keyboard', 'false')
		const style = build('style', {
			text:
				scenario === 'transition none'
					? '.offcanvas,.offcanvas-backdrop{transition:none!important}'
					: '',
		})
		const steps: OracleStep[] = [
			{
				action: scenario === 'data API' ? 'click' : 'call',
				selector: scenario === 'data API' ? '#opener' : '#offcanvas',
				method: scenario === 'load open' ? 'boot' : scenario === 'overlap' ? 'overlap' : 'open',
				...(scenario === 'show veto'
					? {}
					: { until: scenario === 'overlap' ? 'hidden.bs.offcanvas' : 'shown.bs.offcanvas' }),
			},
		]
		if (scenario.startsWith('scroll') || scenario === 'lock without backdrop')
			steps.push({ action: 'focus', selector: '#opener' })
		if (scenario === 'static backdrop')
			steps.push({
				action: 'click',
				selector: '.offcanvas-backdrop',
				until: 'hidePrevented.bs.offcanvas',
			})
		if (scenario === 'Escape refused')
			steps.push({
				action: 'key',
				selector: '#offcanvas',
				key: 'Escape',
				until: 'hidePrevented.bs.offcanvas',
			})
		if (scenario === 'responsive')
			steps.push({ action: 'resize', arguments: [1200, 896], until: 'hidden.bs.offcanvas' })
		else if (scenario === 'Escape')
			steps.push({
				action: 'key',
				selector: '#offcanvas',
				key: 'Escape',
				until: 'hidden.bs.offcanvas',
			})
		else if (scenario === 'backdrop')
			steps.push({ action: 'click', selector: '.offcanvas-backdrop', until: 'hidden.bs.offcanvas' })
		else if (scenario !== 'overlap' && scenario !== 'show veto')
			steps.push({
				action: scenario === 'data API' ? 'click' : 'call',
				selector: scenario === 'data API' ? '.btn-close' : '#offcanvas',
				method: 'hide',
				...(scenario === 'hide veto' || scenario === 'destroy closing'
					? {}
					: { until: 'hidden.bs.offcanvas' }),
			})
		if (scenario === 'destroy closing')
			steps.push({ action: 'call', selector: '#offcanvas', method: 'dispose' })
		const oracle = await createOracle({
			plugin: 'Offcanvas',
			markup: opener.outerHTML + parent.outerHTML + style.outerHTML,
		})
		const viewport = { width: innerWidth, height: innerHeight }
		try {
			if (scenario === 'show veto' || scenario === 'hide veto')
				requireValue(oracle.root.querySelector('#offcanvas')).addEventListener(
					scenario === 'show veto' ? 'show.bs.offcanvas' : 'hide.bs.offcanvas',
					(event) => event.preventDefault(),
				)
			const expected = await runSteps(
				{
					...oracle,
					call(host, method) {
						if (method === 'boot') {
							host.classList.add('show')
							const event = oracle.document.createEvent('Event')
							event.initEvent('load', false, false)
							oracle.window.dispatchEvent(event)
						} else if (method === 'open' || method === 'overlap') {
							oracle.call(host, 'show', [oracle.root.querySelector('#opener')])
							if (method === 'overlap') oracle.call(host, 'hide')
						} else oracle.call(host, method)
					},
				},
				steps,
			).then((checkpoints) =>
				checkpoints.map((checkpoint) => ({
					...checkpoint,
					label: `offcanvas:${scenario}:${checkpoint.label}`,
				})),
			)
			oracle.destroy()
			const contents = document.createDocumentFragment()
			contents.append(...document.body.childNodes)
			const original = document.body.getAttribute('style')
			document.body.removeAttribute('style')
			document.body.append(opener, parent, style)
			if (scenario === 'show veto' || scenario === 'hide veto')
				element.addEventListener(
					scenario === 'show veto' ? 'show.bs.offcanvas' : 'hide.bs.offcanvas',
					(event) => event.preventDefault(),
				)
			if (scenario !== 'load open') createEngine(document)
			try {
				const actual = await runSteps(
					{
						root: document.body,
						resize: (width, height) => page.viewport(width, height),
						call(host, method) {
							if (method === 'boot') {
								host.classList.add('show')
								createEngine(document)
								return
							}
							const panel = createOffcanvas(
								requireValue(host instanceof HTMLElement ? host : undefined),
							)
							if (method === 'open' || method === 'overlap') {
								panel.show(opener)
								if (method === 'overlap') panel.hide()
							} else if (method === 'dispose') panel.destroy()
							else panel.hide()
						},
					},
					steps,
				).then((checkpoints) =>
					checkpoints.map((checkpoint) => ({
						...checkpoint,
						label: `offcanvas:${scenario}:${checkpoint.label}`,
					})),
				)

				const departures = readDepartures(
					`### Engine departures

| Scenario | Path | Bootstrap | Engine | Reason | Proof |
| --- | --- | --- | --- | --- | --- |
| offcanvas:destroy closing:3:call | $::style | [["overflow-x","hidden",""],["overflow-y","hidden",""],["padding-right","0px",""]] | [] | Teardown aborts completion and releases owned state. | Offcanvas.test.ts: matches Bootstrap for destroy closing |
| offcanvas:destroy closing:3:call | $/section[1]/div[1]::class | ["hiding","offcanvas","offcanvas-start","show"] | ["offcanvas","offcanvas-start"] | Teardown aborts completion and releases owned state. | Offcanvas.test.ts: matches Bootstrap for destroy closing |
| offcanvas:destroy closing:3:call | $/section[1]/div[1]::aria-modal | true | <absent> | Teardown aborts completion and releases owned state. | Offcanvas.test.ts: matches Bootstrap for destroy closing |
| offcanvas:destroy closing:3:call | $/section[1]/div[1]::role | dialog | <absent> | Teardown aborts completion and releases owned state. | Offcanvas.test.ts: matches Bootstrap for destroy closing |
| offcanvas:destroy closing:3:call | $::writes[1].style.before | <absent> | [["overflow-x","hidden",""],["overflow-y","hidden",""],["padding-right","0px",""]] | Teardown aborts completion and releases owned state. | Offcanvas.test.ts: matches Bootstrap for destroy closing |
| offcanvas:destroy closing:3:call | $::writes[1].style.after | <absent> | [["padding-right","0px",""]] | Teardown aborts completion and releases owned state. | Offcanvas.test.ts: matches Bootstrap for destroy closing |
| offcanvas:destroy closing:3:call | $::writes[2].style.before | <absent> | [["padding-right","0px",""]] | Teardown aborts completion and releases owned state. | Offcanvas.test.ts: matches Bootstrap for destroy closing |
| offcanvas:destroy closing:3:call | $::writes[2].style.after | <absent> | [] | Teardown aborts completion and releases owned state. | Offcanvas.test.ts: matches Bootstrap for destroy closing |
| offcanvas:destroy closing:3:call | $/section[1]/div[1]::writes[3].class.before | <absent> | ["hiding","offcanvas","offcanvas-start","show"] | Teardown aborts completion and releases owned state. | Offcanvas.test.ts: matches Bootstrap for destroy closing |
| offcanvas:destroy closing:3:call | $/section[1]/div[1]::writes[3].class.after | <absent> | ["offcanvas","offcanvas-start"] | Teardown aborts completion and releases owned state. | Offcanvas.test.ts: matches Bootstrap for destroy closing |
| offcanvas:destroy closing:3:call | $/section[1]/div[1]::writes[4].aria-modal.before | <absent> | true | Teardown aborts completion and releases owned state. | Offcanvas.test.ts: matches Bootstrap for destroy closing |
| offcanvas:destroy closing:3:call | $/section[1]/div[1]::writes[4].aria-modal.after | <absent> | <absent> | Teardown aborts completion and releases owned state. | Offcanvas.test.ts: matches Bootstrap for destroy closing |
| offcanvas:destroy closing:3:call | $/section[1]/div[1]::writes[5].role.before | <absent> | dialog | Teardown aborts completion and releases owned state. | Offcanvas.test.ts: matches Bootstrap for destroy closing |
| offcanvas:destroy closing:3:call | $/section[1]/div[1]::writes[5].role.after | <absent> | <absent> | Teardown aborts completion and releases owned state. | Offcanvas.test.ts: matches Bootstrap for destroy closing |`,
					'Engine departures',
				).filter((row) => row.scenario.startsWith(`offcanvas:${scenario}:`))
				expect(compareTranscripts(expected, actual, departures)).toEqual({
					differences: [],
					unused: [],
				})
				expect(
					compareTranscripts(
						actual,
						expected,
						departures.map((row) => ({ ...row, bootstrap: row.engine, engine: row.bootstrap })),
					),
				).toEqual({ differences: [], unused: [] })
				for (const row of departures) {
					expect(
						compareTranscripts(
							expected,
							actual,
							departures.filter((candidate) => candidate !== row),
						).differences.length,
					).toBeGreaterThan(0)
					expect(
						compareTranscripts(
							expected,
							actual,
							departures.map((candidate) =>
								candidate === row ? { ...candidate, bootstrap: 'incorrect' } : candidate,
							),
						).differences.length,
					).toBeGreaterThan(0)
				}
				const checkpoint = requireValue(actual[0])
				const reading = requireValue(
					checkpoint.readings.find((candidate) => candidate.property === 'events[0].name'),
				)
				expect(
					compareTranscripts(
						expected,
						[
							{
								...checkpoint,
								readings: checkpoint.readings.map((candidate) =>
									candidate === reading ? { ...candidate, value: 'incorrect' } : candidate,
								),
							},
							...actual.slice(1),
						],
						departures,
					).differences.length,
				).toBeGreaterThan(0)
				expect(scenario !== 'data API' || document.activeElement === opener).toBe(true)
				expect(scenario !== 'responsive' || getComputedStyle(element).position === 'static').toBe(
					true,
				)
			} finally {
				createEngine(document).destroy()
				opener.remove()
				parent.remove()
				style.remove()
				document.body.append(contents)
				if (original === null) document.body.removeAttribute('style')
				else document.body.setAttribute('style', original)
			}
		} finally {
			oracle.destroy()
			await page.viewport(viewport.width, viewport.height)
		}
	})

	it('aborts closing work and releases hooks, registry, backdrop, and the lock', async () => {
		const element = build('div', {
			classes: 'offcanvas offcanvas-start',
			attributes: { tabindex: '-1' },
		})
		document.body.append(element)
		const close = createRecorder<readonly [Event]>()
		element.addEventListener('hidden.bs.offcanvas', close.handler)
		const engine = createEngine(document)
		const panel = createOffcanvas(element, { on: { close: close.handler } })
		try {
			const opened = waitForEvent<readonly [Event]>((listener) => {
				element.addEventListener('shown.bs.offcanvas', listener, { once: true })
				return () => element.removeEventListener('shown.bs.offcanvas', listener)
			}, 'panel opened')
			panel.show()
			await opened
			panel.hide()
			expect(panel.visible).toBe(false)
			expect(panel.phase).toBe('hiding')
			panel.destroy()
			await waitForCondition('panel animations settled', () =>
				element.getAnimations().every((animation) => animation.playState === 'finished'),
			)
			await waitForDelay(400)
			expect(close.count).toBe(0)
			expect(panel.destroyed).toBe(true)
			expect(panel.phase).toBe('hidden')
			expect(document.querySelector('.offcanvas-backdrop')).toBeNull()
			expect(document.body.style.overflow).not.toBe('hidden')
			expect(createOffcanvas(element)).not.toBe(panel)
			panel.show()
			panel.hide()
			panel.toggle()
			panel.destroy()
			expect(element.hasAttribute('aria-modal')).toBe(false)
		} finally {
			engine.destroy()
			element.remove()
		}
	})

	it('hides the previous panel through the data API and holds compensation until the final close', async () => {
		const first = build('div', {
			classes: 'offcanvas offcanvas-start',
			attributes: { id: 'first', tabindex: '-1' },
		})
		const second = build('div', {
			classes: 'offcanvas offcanvas-end',
			attributes: { id: 'second', tabindex: '-1' },
		})
		const trigger = build('button', {
			attributes: { 'data-bs-toggle': 'offcanvas', 'data-bs-target': '#second' },
			text: 'Next panel',
		})
		first.append(trigger)
		document.body.append(first, second)
		const engine = createEngine(document)
		const earlier = createOffcanvas(first)
		const later = createOffcanvas(second)
		try {
			earlier.show()
			await waitForCondition('earlier panel shown', () => earlier.phase === 'shown')
			trigger.click()
			await waitForCondition(
				'panel handoff',
				() => earlier.phase === 'hidden' && later.phase === 'shown',
			)
			expect(earlier.visible).toBe(false)
			expect(later.visible).toBe(true)
			expect(document.body.style.overflow).toBe('hidden')
			later.hide()
			await waitForCondition('final panel hidden', () => later.phase === 'hidden')
			expect(document.body.style.overflow).not.toBe('hidden')
		} finally {
			engine.destroy()
			first.remove()
			second.remove()
		}
	})
})

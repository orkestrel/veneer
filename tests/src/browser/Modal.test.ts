import type { OracleStep } from '../../setupBrowser.js'
import guide from '../../../guides/veneer.md?raw'
import { createRecorder, requireValue, waitForCondition, waitForDelay } from '@orkestrel/test'
import { build, createPointerEvent, render } from '@orkestrel/test/browser'
import { describe, expect, it } from 'vitest'
import { createEngine, createModal } from '../../../src/browser/factories.js'
import { readDepartures } from '../../setup.js'
import { buildModal, compareTranscripts, createOracle, runSteps } from '../../setupBrowser.js'
import 'bootstrap/dist/css/bootstrap.css'

describe('modal', () => {
	it('matches Bootstrap show and hide writes, events, and focus', async () => {
		const fixture = buildModal({ fade: true })
		const opener = build('button', {
			attributes: { id: 'opener', 'data-bs-toggle': 'modal', 'data-bs-target': '#modal' },
			text: 'Open',
		})
		const steps: readonly OracleStep[] = [
			{ action: 'click', selector: '#opener', until: 'shown.bs.modal' },
			{ action: 'click', selector: '.btn-close', until: 'hidden.bs.modal' },
		]
		const oracle = await createOracle({
			plugin: 'Modal',
			markup: opener.outerHTML + fixture.markup,
		})
		const expected = await runSteps(oracle, steps)
		oracle.destroy()
		const contents = document.createDocumentFragment()
		contents.append(...document.body.childNodes)
		const original = document.body.getAttribute('style')
		document.body.removeAttribute('style')
		document.body.append(opener, fixture.element)
		const engine = createEngine(document)
		try {
			const actual = await runSteps(
				{
					root: document.body,
					call(element, method) {
						const modal = createModal(
							requireValue(element instanceof HTMLElement ? element : undefined),
						)
						if (method === 'show') modal.show()
						else if (method === 'hide') modal.hide()
						else if (method === 'dispose') modal.destroy()
					},
				},
				steps,
			)
			expect(compareTranscripts(expected, actual, [])).toEqual({ differences: [], unused: [] })
			for (const instrument of [
				'class',
				'style',
				'aria-modal',
				'focus',
				'added[0]',
				'events[0].name',
			]) {
				const checkpoint = requireValue(actual[0])
				const reading = requireValue(
					checkpoint.readings.find((candidate) => candidate.property.includes(instrument)),
				)
				const control = [
					{
						...checkpoint,
						readings: checkpoint.readings.map((candidate) =>
							candidate === reading ? { ...candidate, value: 'incorrect' } : candidate,
						),
					},
					...actual.slice(1),
				]
				expect(compareTranscripts(expected, control, []).differences.length).toBeGreaterThan(0)
			}
		} finally {
			engine.destroy()
			opener.remove()
			fixture.element.remove()
			document.body.append(contents)
			document.body.removeAttribute('class')
			if (original === null) document.body.removeAttribute('style')
			else document.body.setAttribute('style', original)
		}
	})

	it.each([
		'methods',
		'focus disabled',
		'static backdrop',
		'Escape refused',
		'drag out',
		'overflow',
		'show veto',
		'hide veto',
		'transition none',
		'overlap',
		'saved overflow',
		'fixed and sticky',
		'destroy opening',
		'trap',
	])('matches Bootstrap for %s', async (scenario) => {
		const fixture = buildModal({ fade: scenario !== 'methods' })
		const opener = build('button', {
			attributes: { id: 'opener', 'data-bs-toggle': 'modal', 'data-bs-target': '#modal' },
			text: 'Open',
		})
		const sibling = buildModal({ id: 'sibling', fade: true })
		const next = build('button', {
			attributes: { id: 'next', 'data-bs-toggle': 'modal', 'data-bs-target': '#sibling' },
			text: 'Next',
		})
		if (scenario === 'focus disabled') fixture.element.setAttribute('data-bs-focus', 'false')
		if (scenario === 'static backdrop') fixture.element.setAttribute('data-bs-backdrop', 'static')
		if (scenario === 'Escape refused') {
			fixture.element.setAttribute('data-bs-keyboard', 'false')
			fixture.element.setAttribute('data-bs-backdrop', 'static')
		}
		if (scenario === 'overflow')
			requireValue(fixture.element.querySelector('.modal-content')).append(
				build('div', { attributes: { style: 'height:2000px' } }),
			)
		if (scenario === 'overlap')
			requireValue(fixture.element.querySelector('.modal-content')).append(next)
		const style = build('style', {
			text:
				scenario === 'destroy opening'
					? '.modal-backdrop{transition-duration:1s!important}'
					: // The overlap case races the first modal's fade-out against the second backdrop's fade-in, so it runs without transitions.
						scenario === 'transition none' || scenario === 'overlap'
						? '.modal,.modal-dialog,.modal-backdrop{transition:none!important}'
						: '',
		})
		const navbar = build('nav', {
			classes: 'fixed-top',
			attributes: { style: 'width:100%;padding-right:7px' },
			text: 'Navigation',
		})
		const sticky = build('div', {
			classes: 'sticky-top',
			attributes: { style: 'width:100%;padding-right:5px;margin-right:3px' },
			text: 'Sticky',
		})
		const steps: OracleStep[] = [
			{
				action: 'call',
				selector: '#modal',
				method: 'open',
				...(scenario === 'show veto' || scenario === 'destroy opening'
					? {}
					: { until: 'shown.bs.modal' }),
			},
		]
		if (scenario === 'static backdrop')
			steps.push(
				{ action: 'click', selector: '#modal', until: 'hidePrevented.bs.modal' },
				{ action: 'call', selector: '#modal', method: 'settle' },
			)
		if (scenario === 'Escape refused')
			steps.push(
				{ action: 'key', selector: '#modal', key: 'Escape', until: 'hidePrevented.bs.modal' },
				{ action: 'call', selector: '#modal', method: 'settle' },
			)
		if (scenario === 'drag out') steps.push({ action: 'call', selector: '#modal', method: 'drag' })
		if (scenario === 'focus disabled') steps.push({ action: 'focus', selector: '#opener' })
		if (scenario === 'trap') steps.push({ action: 'focus', selector: '#opener' })
		if (scenario === 'overflow')
			steps.push({ action: 'call', selector: '#modal', method: 'update' })
		if (scenario === 'overlap')
			steps.push(
				{ action: 'click', selector: '#next', until: 'shown.bs.modal' },
				{ action: 'call', selector: '#sibling', method: 'hide', until: 'hidden.bs.modal' },
			)
		else if (scenario === 'destroy opening')
			steps.push({ action: 'call', selector: '#modal', method: 'dispose' })
		else if (scenario !== 'show veto')
			steps.push({
				action: 'call',
				selector: '#modal',
				method: 'hide',
				...(scenario === 'hide veto' ? {} : { until: 'hidden.bs.modal' }),
			})
		const oracle = await createOracle({
			plugin: 'Modal',
			markup:
				opener.outerHTML +
				fixture.element.outerHTML +
				(scenario === 'overlap' ? sibling.markup : '') +
				style.outerHTML +
				(scenario === 'fixed and sticky' ? navbar.outerHTML + sticky.outerHTML : ''),
		})
		try {
			const target = requireValue(oracle.root.querySelector<HTMLElement>('#modal'))
			if (scenario === 'saved overflow') oracle.root.style.overflow = 'auto'
			if (scenario === 'show veto' || scenario === 'hide veto')
				target.addEventListener(
					scenario === 'show veto' ? 'show.bs.modal' : 'hide.bs.modal',
					(event) => event.preventDefault(),
				)
			const expected = await runSteps(
				{
					...oracle,
					async call(element, method) {
						if (method === 'open')
							return oracle.call(element, 'show', [oracle.root.querySelector('#opener')])
						if (method === 'update') {
							if (element.scrollHeight <= oracle.document.documentElement.clientHeight)
								throw new Error('Oracle fixture must overflow')
							return oracle.call(element, 'handleUpdate')
						}
						if (method === 'settle')
							return waitForCondition(
								'Bootstrap static transition',
								() =>
									!element.classList.contains('modal-static') &&
									element.getAttribute('style')?.includes('overflow-y') !== true,
							)
						if (method === 'drag') {
							requireValue(element.querySelector('.modal-dialog')).dispatchEvent(
								createPointerEvent('mousedown'),
							)
							element.dispatchEvent(createPointerEvent('click'))
							return
						}
						return oracle.call(element, method)
					},
				},
				steps,
			).then((checkpoints) =>
				checkpoints.map((checkpoint) => ({
					...checkpoint,
					label: `modal:${scenario}:${checkpoint.label}`,
				})),
			)
			oracle.destroy()
			const contents = document.createDocumentFragment()
			contents.append(...document.body.childNodes)
			const original = document.body.getAttribute('style')
			document.body.removeAttribute('style')
			if (scenario === 'saved overflow') document.body.style.overflow = 'auto'
			document.body.append(opener, fixture.element)
			if (scenario === 'overlap') document.body.append(sibling.element)
			document.body.append(style)
			if (scenario === 'fixed and sticky') document.body.append(navbar, sticky)
			if (scenario === 'show veto' || scenario === 'hide veto')
				fixture.element.addEventListener(
					scenario === 'show veto' ? 'show.bs.modal' : 'hide.bs.modal',
					(event) => event.preventDefault(),
				)
			const engine = createEngine(document)
			try {
				const actual = await runSteps(
					{
						root: document.body,
						async call(element, method) {
							const modal = createModal(
								requireValue(element instanceof HTMLElement ? element : undefined),
							)
							if (method === 'open') modal.show(opener)
							else if (method === 'hide') modal.hide()
							else if (method === 'dispose') modal.destroy()
							else if (method === 'update') {
								if (element.scrollHeight <= document.documentElement.clientHeight)
									throw new Error('Engine fixture must overflow')
								modal.update()
							} else if (method === 'settle')
								await waitForCondition(
									'Engine static transition',
									() =>
										!element.classList.contains('modal-static') &&
										element.getAttribute('style')?.includes('overflow-y') !== true,
								)
							else if (method === 'drag') {
								requireValue(element.querySelector('.modal-dialog')).dispatchEvent(
									createPointerEvent('mousedown'),
								)
								element.dispatchEvent(createPointerEvent('click'))
							}
						},
					},
					steps,
				).then((checkpoints) =>
					checkpoints.map((checkpoint) => ({
						...checkpoint,
						label: `modal:${scenario}:${checkpoint.label}`,
					})),
				)

				const departures = readDepartures(guide, 'Engine departures')
					.filter((row) => row.scenario.startsWith('modal'))
					.filter((row) => row.scenario.startsWith(`modal:${scenario}:`))
				expect(compareTranscripts(expected, actual, departures)).toEqual({
					differences: [],
					unused: [],
				})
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
								candidate === row ? { ...candidate, engine: 'incorrect' } : candidate,
							),
						).differences.length,
					).toBeGreaterThan(0)
				}
				expect(
					compareTranscripts(
						actual,
						expected,
						departures.map((row) => ({ ...row, bootstrap: row.engine, engine: row.bootstrap })),
					),
				).toEqual({ differences: [], unused: [] })
			} finally {
				engine.destroy()
				opener.remove()
				fixture.element.remove()
				sibling.element.remove()
				style.remove()
				navbar.remove()
				sticky.remove()
				document.body.append(contents)
				document.body.removeAttribute('class')
				if (original === null) document.body.removeAttribute('style')
				else document.body.setAttribute('style', original)
			}
		} finally {
			oracle.destroy()
		}
	})

	it('aborts an opening modal and releases its lock and registry without a late shown event', async () => {
		const fixture = buildModal({ fade: true })
		document.body.append(fixture.element)
		const engine = createEngine(document)
		const modal = createModal(fixture.element)
		const events: string[] = []
		fixture.element.addEventListener('shown.bs.modal', (event) => events.push(event.type))
		try {
			modal.show()
			expect(modal.phase).toBe('showing')
			modal.destroy()
			await waitForDelay(550)
			expect(modal.destroyed).toBe(true)
			expect(modal.phase).toBe('hidden')
			expect(document.body.style.overflow).not.toBe('hidden')
			expect(document.querySelector('.modal-backdrop')).toBeNull()
			expect(events).toEqual([])
			expect(createModal(fixture.element)).not.toBe(modal)
		} finally {
			engine.destroy()
			fixture.element.remove()
		}
	})
	it('replaces a markup-built lifetime with explicit hooks and keeps the configured lifetime', () => {
		const root = render(
			'<button data-bs-toggle="modal" data-bs-target="#configured">Open</button><div id="configured" class="modal" tabindex="-1"><div class="modal-dialog"><div class="modal-content">Dialog</div></div></div>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLElement>('#configured'))

		const scope = createEngine(document)
		const first = createRecorder<readonly [Event]>()
		const second = createRecorder<readonly [Event]>()
		try {
			requireValue(root.querySelector<HTMLElement>('button')).click()
			const automatic = createModal(host)
			const configured = createModal(host, { on: { open: first.handler } })
			expect(automatic.destroyed).toBe(true)
			expect(configured).not.toBe(automatic)
			expect(createModal(host, { on: { open: second.handler } })).toBe(configured)
			host.dispatchEvent(new Event('shown.bs.modal'))
			expect(first.count).toBe(1)
			expect(second.count).toBe(0)
		} finally {
			scope.destroy()
			root.remove()
		}
	})
})

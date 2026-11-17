import type { OracleStep, TranscriptCheckpoint } from '../../../setupBrowser.js'
import {
	createBootstrapPlugins,
	createBootstrapModalPlugin,
	VeneerRegistry,
	createVeneer,
	createBootstrapModal,
	VeneerHold,
} from '@src/browser'
import { createRecorder, requireValue, waitForCondition, waitForDelay } from '@orkestrel/test'
import { build, createPointerEvent, render } from '@orkestrel/test/browser'
import { describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { readDepartures } from '../../../setup.js'
import {
	readTargetEvents,
	DepartureLedger,
	buildModal,
	isModalSettled,
	createOracle,
	runSteps,
} from '../../../setupBrowser.js'
import guide from '../../../../guides/veneer.md?raw'
import 'bootstrap/dist/css/bootstrap.css'

it.each([false, true])('exposes parent-owned modal collaborators with backdrop=%s', (enabled) => {
	const body = new VeneerHold()
	body.attributes.acquire(document.body, 'class')
	body.attributes.acquire(document.body, 'style')
	const root = render(
		'<button>Outside</button><div class="modal" tabindex="-1"><div class="modal-dialog"><button>Inside</button></div></div>',
	)
	document.body.append(root)
	const host = requireValue(root.querySelector<HTMLElement>('.modal'))
	const outside = requireValue(root.querySelector('button'))
	const modal = createBootstrapModal(host, { dismiss: { backdrop: enabled } })
	try {
		const backdrop = requireValue(modal.backdrop)
		const trap = requireValue(modal.trap)
		const lock = requireValue(modal.lock)
		expect(backdrop.element).toBeUndefined()
		expect(trap.active).toBe(false)
		expect(lock.active).toBe(false)
		const padding = Number.parseFloat(getComputedStyle(document.body).paddingRight)
		const width = lock.width
		modal.show()
		expect(lock.active).toBe(true)
		expect(document.body.style.overflow).toBe('hidden')
		expect(document.body.style.paddingRight).toBe(`${padding + width}px`)
		expect(trap.active).toBe(true)
		outside.focus()
		expect(host.contains(document.activeElement)).toBe(true)
		expect(backdrop.element?.classList.contains('modal-backdrop')).toBe(enabled ? true : undefined)
		expect(backdrop.element).toBe(document.querySelector('.modal-backdrop') ?? undefined)
		modal.destroy()
		expect(modal.backdrop).toBe(backdrop)
		expect(modal.trap).toBe(trap)
		expect(modal.lock).toBe(lock)
		expect(backdrop.destroyed).toBe(true)
		expect(backdrop.element?.isConnected ?? false).toBe(false)
		expect(trap.destroyed).toBe(true)
		expect(lock.destroyed).toBe(true)
		expect(lock.active).toBe(false)
		outside.focus()
		expect(document.activeElement).toBe(outside)
	} finally {
		modal.destroy()
		root.remove()
		body.release()
	}
})

describe('Modal authored focus', () => {
	it('records opted-in focus and authored dialog departures', async () => {
		const hold = new VeneerHold()
		hold.attributes.acquire(document.body, 'class')
		hold.attributes.acquire(document.body, 'style')
		const root = render(
			'<button id="opener">Open</button><div id="overlay" class="modal" role="alertdialog" tabindex="-1"><div class="modal-dialog"><button id="safe" autofocus>Keep</button></div></div>',
		)
		const oracle = await createOracle({ plugin: 'Modal', markup: root.innerHTML })
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLElement>('#overlay'))
		const component = createBootstrapModal(host, { returnFocus: true })
		const transcripts: Array<readonly TranscriptCheckpoint[]> = []
		try {
			for (const container of [oracle.root, root]) {
				const surface = requireValue(container.querySelector<HTMLElement>('#overlay'))
				const opener = requireValue(container.querySelector<HTMLElement>('#opener'))
				const shown = createRecorder<readonly [Event]>()
				const hidden = createRecorder<readonly [Event]>()
				surface.addEventListener('shown.bs.modal', shown.handler)
				surface.addEventListener('hidden.bs.modal', hidden.handler)
				opener.focus()
				if (container === root) component.show(opener)
				else oracle.call(surface, 'show', [opener])
				await waitForCondition('shown', () => shown.count === 1)
				const role = surface.getAttribute('role')
				const focus = surface.ownerDocument.activeElement?.id
				if (container === root) component.hide()
				else oracle.call(surface, 'hide')
				await waitForCondition('hidden', () => hidden.count === 1)
				transcripts.push([
					{
						label: 'modal:authored-focus',
						readings: [
							{
								path: '$',
								property: 'roles',
								value: JSON.stringify([role, surface.getAttribute('role')]),
							},
							{ path: '$', property: 'focus', value: focus },
							{
								path: '$',
								property: 'returned',
								value: String(surface.ownerDocument.activeElement === opener),
							},
						],
					},
				])
			}
			const expected = requireValue(transcripts[0])
			const actual = requireValue(transcripts[1])
			const rows = ledger.rows.filter((row) => row.scenario === 'modal:authored-focus')
			expect(rows).toHaveLength(3)
			expect(ledger.compare(expected, actual, rows)).toEqual({ differences: [], unused: [] })
			expect(ledger.compare(expected, actual, []).differences.length).toBeGreaterThan(0)
		} finally {
			component.destroy()
			oracle.destroy()
			root.remove()
			hold.release()
		}
	})
	it('returns focus conditionally with ordered fallbacks', async () => {
		const hold = new VeneerHold()
		hold.attributes.acquire(document.body, 'class')
		hold.attributes.acquire(document.body, 'style')
		const root = render(
			'<button id="opener">Open</button><button id="fallback">Fallback</button><button id="outside">Outside</button><div class="modal" tabindex="-1"><div class="modal-dialog"><button id="inside">Inside</button></div></div>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLElement>('.modal'))
		const opener = requireValue(root.querySelector<HTMLButtonElement>('#opener'))
		const fallback = requireValue(root.querySelector<HTMLButtonElement>('#fallback'))
		const outside = requireValue(root.querySelector<HTMLButtonElement>('#outside'))
		const inside = requireValue(root.querySelector<HTMLButtonElement>('#inside'))
		const component = createBootstrapModal(host, { returnFocus: { fallback: [opener, fallback] } })
		try {
			opener.focus()
			component.show(opener)
			await waitForCondition('shown', () => component.phase === 'shown')
			inside.focus()
			opener.disabled = true
			component.hide()
			await waitForCondition('hidden', () => component.phase === 'hidden')
			expect(document.activeElement).toBe(fallback)
			opener.disabled = false
			component.show(opener)
			await waitForCondition('shown again', () => component.phase === 'shown')
			component.hide()
			outside.focus()
			await waitForCondition('hidden again', () => component.phase === 'hidden')
			expect(document.activeElement).toBe(outside)
		} finally {
			component.destroy()
			root.remove()
			hold.release()
		}
	})
	it('preserves an authored alertdialog and selects eligible autofocus', async () => {
		const hold = new VeneerHold()
		hold.attributes.acquire(document.body, 'class')
		hold.attributes.acquire(document.body, 'style')
		const root = render(
			'<div class="modal" role="alertdialog" tabindex="-1"><div class="modal-dialog"><button autofocus hidden>Hidden</button><button autofocus disabled>Disabled</button><button autofocus id="safe">Keep</button></div></div>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLElement>('.modal'))
		const component = createBootstrapModal(host)
		try {
			component.show()
			await waitForCondition('shown', () => component.phase === 'shown')
			expect(host.getAttribute('role')).toBe('alertdialog')
			expect(document.activeElement?.id).toBe('safe')
			component.hide()
			await waitForCondition('hidden', () => component.phase === 'hidden')
			expect(host.getAttribute('role')).toBe('alertdialog')
			component.destroy()
			expect(host.getAttribute('role')).toBe('alertdialog')
		} finally {
			component.destroy()
			root.remove()
			hold.release()
		}
	})
})

describe('modal', () => {
	it('appends a never-connected host before shown in both realms', async () => {
		const hold = new VeneerHold()
		hold.attributes.acquire(document.body, 'class')
		hold.attributes.acquire(document.body, 'style')
		const fixture = buildModal()
		const oracle = await createOracle({ plugin: 'Modal', markup: '' })
		const detached = oracle.document.createElement('div')
		detached.innerHTML = fixture.markup
		const host = requireValue(detached.querySelector<HTMLElement>('.modal'))
		const expected = createRecorder<readonly [boolean]>()
		const actual = createRecorder<readonly [boolean]>()
		host.addEventListener('shown.bs.modal', () =>
			expected.handler(oracle.document.body.contains(host)),
		)
		fixture.element.addEventListener('shown.bs.modal', () =>
			actual.handler(document.body.contains(fixture.element)),
		)
		const modal = createBootstrapModal(fixture.element)
		try {
			expect(host.isConnected).toBe(false)
			expect(fixture.element.isConnected).toBe(false)
			oracle.call(host, 'show')
			modal.show()
			expect(expected.calls).toEqual([[true]])
			expect(actual.calls).toEqual(expected.calls)
		} finally {
			modal.destroy()
			oracle.destroy()
			fixture.element.remove()
			hold.release()
		}
	})
	it('records refusal to show during backdrop fade-out', async () => {
		const hold = new VeneerHold()
		hold.attributes.acquire(document.body, 'class')
		hold.attributes.acquire(document.body, 'style')
		const fixture = buildModal({ fade: true })
		const style = build('style', { text: '.modal-backdrop{transition-duration:.4s!important}' })
		const transcripts: Array<readonly TranscriptCheckpoint[]> = []
		try {
			for (const engine of [false, true]) {
				const oracle = await createOracle({
					plugin: 'Modal',
					markup: fixture.markup + style.outerHTML,
				})
				const host = engine
					? fixture.element
					: requireValue(oracle.root.querySelector<HTMLElement>('.modal'))
				if (engine) document.body.append(fixture.element, style)
				const modal = engine ? createBootstrapModal(host) : undefined
				const events = createRecorder<readonly [string]>()
				for (const name of ['show', 'shown', 'hide', 'hidden'])
					host.addEventListener(`${name}.bs.modal`, () => events.handler(name))
				try {
					if (modal) modal.show()
					else oracle.call(host, 'show')
					await waitForCondition('initial modal shown', () =>
						events.calls.some(([name]) => name === 'shown'),
					)
					if (modal) modal.hide()
					else oracle.call(host, 'hide')
					await waitForCondition(
						'host hidden before backdrop completion',
						() => host.style.display === 'none',
					)
					expect(events.calls.some(([name]) => name === 'hidden')).toBe(false)
					if (modal) modal.show()
					else oracle.call(host, 'show')
					await waitForCondition('backdrop hide completes', () =>
						events.calls.some(([name]) => name === 'hidden'),
					)
					if (!engine)
						await waitForCondition(
							'Bootstrap reopens after its stale hide callback',
							() => events.calls.filter(([name]) => name === 'shown').length === 2,
						)
					transcripts.push([
						{
							label: 'modal:backdrop-reentry',
							readings: [
								{
									path: '$',
									property: 'events',
									value: JSON.stringify(events.calls.map(([name]) => name)),
								},
							],
						},
					])
				} finally {
					modal?.destroy()
					oracle.destroy()
					if (engine) {
						fixture.element.remove()
						style.remove()
					}
				}
			}
			const expected = requireValue(transcripts[0])
			const actual = requireValue(transcripts[1])
			const rows = ledger.rows.filter((row) => row.scenario === 'modal:backdrop-reentry')
			expect(rows).toHaveLength(1)
			expect(ledger.compare(expected, actual, rows)).toEqual({ differences: [], unused: [] })
			expect(ledger.compare(expected, actual, []).differences.length).toBeGreaterThan(0)
			expect(
				ledger.compare(
					expected,
					actual,
					rows.map((row) => ({ ...row, engine: 'incorrect' })),
				).differences.length,
			).toBeGreaterThan(0)
		} finally {
			hold.release()
		}
	})
	it.each([
		'hidden hide',
		'veto then show',
		'host scroll reset',
		'body scroll reset',
		'no backdrop click',
		'static Escape',
		'repeated static dismissal',
		'removed descendant',
		'trap release',
		'open toggle fade',
		'open toggle plain',
		'veto disarms restoration',
		'RTL overflow',
		'prevented bounce',
		'resize adjustment',
		'compensation short',
		'compensation tall',
	])('matches Bootstrap audit: %s', async (scenario) => {
		const hold = new VeneerHold()
		hold.attributes.acquire(document.body, 'class')
		hold.attributes.acquire(document.body, 'style')
		hold.attributes.acquire(document.documentElement, 'dir')
		const viewport = { width: innerWidth, height: innerHeight }
		const fixture = buildModal({ fade: scenario !== 'open toggle plain' })
		const opener = build('button', {
			attributes: { id: 'opener', 'data-bs-toggle': 'modal', 'data-bs-target': '#modal' },
			text: 'Open',
		})
		const outside = build('button', { attributes: { id: 'outside' }, text: 'Outside' })
		const body = requireValue(fixture.element.querySelector<HTMLElement>('.modal-body'))
		if (scenario === 'body scroll reset') body.style.cssText = 'height:120px;overflow:auto'
		if (
			[
				'host scroll reset',
				'body scroll reset',
				'RTL overflow',
				'compensation tall',
				'resize adjustment',
			].includes(scenario)
		)
			body.append(build('div', { attributes: { style: 'height:2000px' } }))
		if (['static Escape', 'repeated static dismissal', 'prevented bounce'].includes(scenario))
			fixture.element.setAttribute('data-bs-backdrop', 'static')
		if (scenario === 'no backdrop click') fixture.element.setAttribute('data-bs-backdrop', 'false')
		const style = build('style', {
			text: scenario.startsWith('compensation')
				? 'body{min-height:2600px}::-webkit-scrollbar{width:16px}'
				: '',
		})
		const steps: OracleStep[] = []
		if (scenario === 'hidden hide')
			steps.push({ action: 'call', selector: '#modal', method: 'hide' })
		else {
			if (scenario === 'veto then show' || scenario === 'veto disarms restoration')
				steps.push({ action: 'click', selector: '#opener' })
			steps.push({ action: 'call', selector: '#modal', method: 'show', until: 'shown.bs.modal' })
			if (scenario.endsWith('scroll reset')) {
				steps.push(
					{
						action: 'scroll',
						selector: scenario.startsWith('body') ? '.modal-body' : '#modal',
						arguments: [150],
					},
					{ action: 'call', selector: '#modal', method: 'hide', until: 'hidden.bs.modal' },
				)
				if (scenario === 'body scroll reset')
					steps.push({ action: 'call', selector: '#modal', method: 'scroll body' })
				steps.push({ action: 'call', selector: '#modal', method: 'show', until: 'shown.bs.modal' })
			}
			if (scenario === 'no backdrop click' || scenario === 'prevented bounce')
				steps.push({ action: 'click', selector: '#modal' })
			if (scenario === 'repeated static dismissal' || scenario === 'removed descendant')
				steps.push({ action: 'call', selector: '#modal', method: scenario })
			if (scenario === 'repeated static dismissal')
				steps.push({ action: 'call', selector: '#modal', method: 'settle' })
			if (scenario === 'RTL overflow' || scenario.startsWith('compensation'))
				steps.push({ action: 'call', selector: '#modal', method: 'update' })
			if (scenario === 'resize adjustment')
				steps.push({ action: 'resize', arguments: [viewport.width, 400] })
			if (scenario === 'trap release')
				steps.push({
					action: 'call',
					selector: '#modal',
					method: 'release',
					until: 'hidden.bs.modal',
				})
			else if (scenario === 'static Escape')
				steps.push({ action: 'key', selector: '#modal', key: 'Escape', until: 'hidden.bs.modal' })
			else if (scenario.startsWith('open toggle'))
				steps.push({
					action: 'click',
					selector: '#opener',
					until: scenario.endsWith('plain') ? 'shown.bs.modal' : 'hidden.bs.modal',
				})
			else
				steps.push({ action: 'call', selector: '#modal', method: 'hide', until: 'hidden.bs.modal' })
		}
		const transcripts: Array<readonly TranscriptCheckpoint[]> = []
		const contents = document.createDocumentFragment()
		contents.append(...document.body.childNodes)
		try {
			for (const engine of [false, true]) {
				const oracle = await createOracle({
					plugin: 'Modal',
					markup:
						opener.outerHTML + outside.outerHTML + fixture.element.outerHTML + style.outerHTML,
					frame: {
						width: viewport.width,
						height: viewport.height,
						direction: scenario === 'RTL overflow' ? 'rtl' : 'ltr',
					},
				})
				const root = engine ? document.body : oracle.root
				if (engine) {
					oracle.destroy()
					document.body.removeAttribute('style')
					document.documentElement.dir = scenario === 'RTL overflow' ? 'rtl' : 'ltr'
					document.body.append(opener, outside, fixture.element, style)
				}
				const host = requireValue(root.querySelector<HTMLElement>('#modal'))
				const scope = engine
					? createVeneer(document, { plugins: createBootstrapPlugins() })
					: undefined
				const modal = engine ? createBootstrapModal(host) : undefined
				if (scenario === 'veto then show' || scenario === 'veto disarms restoration')
					host.addEventListener('show.bs.modal', (event) => event.preventDefault(), { once: true })
				if (scenario === 'prevented bounce')
					host.addEventListener('hidePrevented.bs.modal', (event) => event.preventDefault())
				if (scenario === 'removed descendant') {
					const child = requireValue(host.querySelector('.modal-body'))
					child.addEventListener('click', () => child.remove())
				}
				try {
					const before = Math.abs(
						requireValue(root.ownerDocument.defaultView).innerWidth -
							root.ownerDocument.documentElement.clientWidth,
					)
					const scrolls: number[] = []
					const bounces: boolean[] = []
					const displays: string[] = []
					const focus: boolean[] = []
					const overflowing: boolean[] = []
					const compensated: number[] = []
					transcripts.push(
						await runSteps(
							{
								root,
								async resize(width, height) {
									host.style.paddingLeft = ''
									host.style.paddingRight = ''
									if (engine) await page.viewport(width, height)
									else await oracle.resize(width, height)
									await waitForCondition(
										'resize compensates the overflowing modal',
										() => host.style.paddingLeft === '0px',
									)
								},
								async call(element, method) {
									if (method === 'scroll body') {
										host.style.display = 'block'
										const region = requireValue(host.querySelector('.modal-body'))
										region.scrollTop = 150
										scrolls.push(region.scrollTop)
										host.style.display = 'none'
										return
									}
									if (method === 'settle')
										return waitForCondition('static bounce settles', () => isModalSettled(element))
									if (method === 'repeated static dismissal') {
										for (const attempt of [0, 1]) {
											element.dispatchEvent(createPointerEvent('mousedown'))
											element.dispatchEvent(createPointerEvent('click'))
											bounces[attempt] = element.classList.contains('modal-static')
										}
										return
									}
									if (method === 'removed descendant') {
										element.dispatchEvent(createPointerEvent('mousedown'))
										requireValue(element.querySelector('.modal-body')).dispatchEvent(
											createPointerEvent('click'),
										)
										return
									}
									if (modal) {
										if (method === 'show') modal.show()
										else if (method === 'update') modal.update()
										else modal.hide()
									} else
										oracle.call(
											element,
											method === 'update' ? 'handleUpdate' : method === 'release' ? 'hide' : method,
										)
									if (method === 'release') {
										displays.push(host.style.display)
										const control = requireValue(root.querySelector<HTMLElement>('#outside'))
										control.focus()
										focus.push(root.ownerDocument.activeElement === control)
									}
									if (method === 'show' && scenario.startsWith('compensation')) {
										const after = Math.abs(
											requireValue(root.ownerDocument.defaultView).innerWidth -
												root.ownerDocument.documentElement.clientWidth,
										)
										overflowing.push(before > (import.meta.env.MODE === 'classic' ? 0 : -1))
										compensated.push(after)
										console.log(JSON.stringify({ scenario, engine, before, after }))
									}
								},
							},
							steps,
						),
					)
					expect(scrolls).toEqual(scenario === 'body scroll reset' ? [150] : [])
					expect(bounces).toEqual(scenario === 'repeated static dismissal' ? [true, true] : [])
					expect(displays).toEqual(scenario === 'trap release' ? ['block'] : [])
					expect(focus).toEqual(scenario === 'trap release' ? [true] : [])
					expect(overflowing).toEqual(scenario.startsWith('compensation') ? [true] : [])
					expect(compensated).toEqual(scenario.startsWith('compensation') ? [0] : [])
				} finally {
					modal?.destroy()
					scope?.destroy()
					oracle.destroy()
					if (engine) {
						opener.remove()
						outside.remove()
						fixture.element.remove()
						style.remove()
					}
				}
			}
			expect(
				ledger.compare(requireValue(transcripts[0]), requireValue(transcripts[1]), []),
			).toEqual({ differences: [], unused: [] })
		} finally {
			document.body.append(contents)
			hold.release()
			if (scenario === 'resize adjustment') await page.viewport(viewport.width, viewport.height)
		}
	})
	it('serves a disabled modal toggle as Bootstrap does', async () => {
		const hold = new VeneerHold()
		hold.attributes.acquire(document.body, 'class')
		hold.attributes.acquire(document.body, 'style')
		const root = render(
			'<a class="disabled" href="#disabled-modal" data-bs-toggle="modal">Open</a><div id="disabled-modal" class="modal" tabindex="-1"><div class="modal-dialog"><button>Inside</button></div></div>',
		)
		const oracle = await createOracle({ plugin: 'Modal', markup: root.innerHTML })
		const scope = createVeneer(root, { plugins: [createBootstrapModalPlugin()] })
		try {
			for (const container of [oracle.root, root]) {
				const trigger = requireValue(container.querySelector<HTMLElement>('a'))
				const click = new MouseEvent('click', { bubbles: true, cancelable: true })
				trigger.dispatchEvent(click)
				expect(click.defaultPrevented).toBe(true)
				expect(container.querySelector('.modal')?.classList.contains('show')).toBe(true)
			}
		} finally {
			scope.destroy()
			oracle.destroy()
			root.remove()
			hold.release()
		}
	})
	it.each([false, true])(
		'releases focus wrapping when autofocus destroys the modal: %s',
		async (during) => {
			const hold = new VeneerHold()
			hold.attributes.acquire(document.body, 'class')
			hold.attributes.acquire(document.body, 'style')
			const root = render(
				'<div class="modal" tabindex="-1"><div class="modal-dialog"><button>Inside</button></div></div><button id="outside-autofocus">Outside</button>',
			)
			const element = requireValue(root.querySelector<HTMLElement>('.modal'))
			const outside = requireValue(root.querySelector<HTMLElement>('#outside-autofocus'))
			const modal = createBootstrapModal(element)
			element.addEventListener(
				'focus',
				() => {
					if (during) modal.destroy()
				},
				{ once: true },
			)
			try {
				modal.show()
				await waitForCondition(
					'modal autofocus completes',
					() => modal.destroyed || modal.phase === 'shown',
				)
				if (!during) modal.destroy()
				expect(modal.destroyed).toBe(true)
				element.style.display = 'block'
				outside.focus()
				expect(document.activeElement).toBe(outside)
			} finally {
				modal.destroy()
				root.remove()
				hold.release()
			}
		},
	)
	it('O2 writes nothing after destruction from hidePrevented', async () => {
		const originalClass = document.body.getAttribute('class')
		const originalStyle = document.body.getAttribute('style')
		const fixture = buildModal()
		document.body.append(fixture.element)
		const modal = createBootstrapModal(fixture.element, { dismiss: { escape: false } })
		try {
			modal.show()
			await waitForCondition('modal shown', () => modal.phase === 'shown')
			fixture.element.addEventListener('hidePrevented.bs.modal', () => modal.destroy())
			fixture.element.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
			expect(modal.destroyed).toBe(true)
			expect(fixture.element.classList.contains('modal-static')).toBe(false)
			expect(fixture.element.style.overflowY).toBe('')
		} finally {
			modal.destroy()
			fixture.element.remove()
			if (originalClass === null) document.body.removeAttribute('class')
			else document.body.setAttribute('class', originalClass)
			if (originalStyle === null) document.body.removeAttribute('style')
			else document.body.setAttribute('style', originalStyle)
		}
	})
	it('consumes stale focus restoration without focusing the destroyed opener', async () => {
		const originalClass = document.body.getAttribute('class')
		const originalStyle = document.body.getAttribute('style')
		const root = render(
			'<section><button data-bs-toggle="modal" data-bs-target="#focus-panel">Open</button><button id="outside">Outside</button><div id="focus-panel" class="modal" tabindex="-1"><div class="modal-dialog"><div class="modal-content">Panel</div></div></div></section>',
		)
		document.body.append(root)
		const scope = createVeneer(root, { plugins: createBootstrapPlugins() })
		const opener = requireValue(root.querySelector<HTMLElement>('[data-bs-toggle]'))
		const outside = requireValue(root.querySelector<HTMLElement>('#outside'))
		const host = requireValue(root.querySelector<HTMLElement>('#focus-panel'))
		try {
			opener.click()
			const component = createBootstrapModal(host)
			await waitForCondition('modal open', () => component.phase === 'shown')
			component.destroy()
			outside.focus()
			host.dispatchEvent(new Event('unrelated.bs.modal'))
			expect(document.activeElement).toBe(outside)
			host.dispatchEvent(new Event('hidden.bs.modal'))
			expect(document.activeElement).toBe(outside)
			host.dispatchEvent(new Event('hidden.bs.modal'))
			expect(document.activeElement).toBe(outside)
		} finally {
			scope.destroy()
			root.remove()
			if (originalClass === null) document.body.removeAttribute('class')
			else document.body.setAttribute('class', originalClass)
			if (originalStyle === null) document.body.removeAttribute('style')
			else document.body.setAttribute('style', originalStyle)
		}
	})

	it.each([false, true])(
		'matches same-task show/hide and toggle/toggle; fade: %s',
		async (fade) => {
			const originalClass = document.body.getAttribute('class')
			const originalStyle = document.body.getAttribute('style')
			const fixture = buildModal({ fade })
			const style = build('style', {
				text: '.modal,.modal-dialog,.modal-backdrop{transition:none!important}',
			})
			const oracle = await createOracle({
				plugin: 'Modal',
				markup: style.outerHTML + fixture.markup,
			})
			document.body.append(style, fixture.element)
			const component = createBootstrapModal(fixture.element)
			const host = requireValue(oracle.document.querySelector<HTMLElement>('.modal'))
			const expected = createRecorder<readonly [string]>()
			const actual = createRecorder<readonly [string]>()
			for (const name of ['show', 'shown', 'hide', 'hidden']) {
				host.addEventListener(`${name}.bs.modal`, () => expected.handler(name))
				fixture.element.addEventListener(`${name}.bs.modal`, () => actual.handler(name))
			}
			try {
				for (const toggle of [false, true]) {
					expected.clear()
					actual.clear()
					oracle.call(host, toggle ? 'toggle' : 'show')
					oracle.call(host, toggle ? 'toggle' : 'hide')
					if (toggle) {
						component.toggle()
						component.toggle()
					} else {
						component.show()
						component.hide()
					}
					if (fade)
						await waitForCondition(
							'both fade modals complete opening',
							() =>
								expected.calls.some(([name]) => name === 'shown') &&
								actual.calls.some(([name]) => name === 'shown'),
						)
					expect(actual.calls).toEqual(expected.calls)
					expect(component.visible).toBe(host.classList.contains('show'))
					expect(expected.calls).toEqual(
						(fade ? ['show', 'shown'] : ['show', 'shown', 'hide', 'hidden']).map((name) => [name]),
					)
					if (fade) {
						oracle.call(host, 'hide')
						component.hide()
						await waitForCondition(
							'both fade modals complete closing',
							() =>
								expected.calls.some(([name]) => name === 'hidden') &&
								actual.calls.some(([name]) => name === 'hidden'),
						)
					}
				}
			} finally {
				component.destroy()
				oracle.destroy()
				fixture.element.remove()
				style.remove()
				if (originalClass === null) document.body.removeAttribute('class')
				else document.body.setAttribute('class', originalClass)
				if (originalStyle === null) document.body.removeAttribute('style')
				else document.body.setAttribute('style', originalStyle)
			}
		},
	)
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
		const engine = createVeneer(document, { plugins: createBootstrapPlugins() })
		try {
			const actual = await runSteps(
				{
					root: document.body,
					call(element, method) {
						const modal = createBootstrapModal(
							requireValue(element instanceof HTMLElement ? element : undefined),
						)
						if (method === 'show') modal.show()
						else if (method === 'hide') modal.hide()
						else if (method === 'dispose') modal.destroy()
					},
				},
				steps,
			)
			expect(ledger.compare(expected, actual, [])).toEqual({ differences: [], unused: [] })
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
				expect(ledger.compare(expected, control, []).differences.length).toBeGreaterThan(0)
			}
		} finally {
			new VeneerRegistry(document)
				.component(createBootstrapModalPlugin(), fixture.element)
				?.destroy()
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
		'destroy hidden',
		'destroy shown',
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
		else if (
			scenario === 'destroy opening' ||
			scenario === 'destroy hidden' ||
			scenario === 'destroy shown'
		) {
			// A settled modal is hidden through its own transition before the hidden scenario destroys it.
			if (scenario === 'destroy hidden')
				steps.push({ action: 'call', selector: '#modal', method: 'hide', until: 'hidden.bs.modal' })
			steps.push({ action: 'call', selector: '#modal', method: 'dispose' })
		} else if (scenario !== 'show veto')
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
							return waitForCondition('Bootstrap static transition', () => isModalSettled(element))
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
			const engine = createVeneer(document, { plugins: createBootstrapPlugins() })
			try {
				const actual = await runSteps(
					{
						root: document.body,
						async call(element, method) {
							const modal = createBootstrapModal(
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
								await waitForCondition('Engine static transition', () => isModalSettled(element))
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

				const departures = ledger.rows
					.filter((row) => row.scenario.startsWith('modal'))
					.filter((row) => row.scenario.startsWith(`modal:${scenario}:`))
				expect(ledger.compare(expected, actual, departures)).toEqual({
					differences: [],
					unused: [],
				})
				for (const row of departures) {
					expect(
						ledger.compare(
							expected,
							actual,
							departures.filter((candidate) => candidate !== row),
						).differences.length,
					).toBeGreaterThan(0)
					expect(
						ledger.compare(
							expected,
							actual,
							departures.map((candidate) =>
								candidate === row ? { ...candidate, engine: 'incorrect' } : candidate,
							),
						).differences.length,
					).toBeGreaterThan(0)
				}
				expect(
					ledger.compare(
						actual,
						expected,
						departures.map((row) => ({ ...row, bootstrap: row.engine, engine: row.bootstrap })),
					),
				).toEqual({ differences: [], unused: [] })
			} finally {
				new VeneerRegistry(document)
					.component(createBootstrapModalPlugin(), fixture.element)
					?.destroy()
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

	it('aborts an opening modal and releases its lock and registry within a bounded no-shown-event window', async () => {
		const fixture = buildModal({ fade: true })
		document.body.append(fixture.element)
		const engine = createVeneer(document, { plugins: createBootstrapPlugins() })
		const modal = createBootstrapModal(fixture.element)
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
			expect(createBootstrapModal(fixture.element)).not.toBe(modal)
		} finally {
			new VeneerRegistry(document)
				.component(createBootstrapModalPlugin(), fixture.element)
				?.destroy()
			engine.destroy()
			fixture.element.remove()
		}
	})

	it('releases the body lock when a hiding modal is destroyed beside a frozen specimen, and keeps it for another shown modal', async () => {
		const fixture = buildModal({ fade: true })
		const second = buildModal({ fade: true })
		// A frozen `.modal.show` drawn in flow, as a reference specimen is, holds no lock on the body.
		const frozen = document.createElement('div')
		frozen.className = 'modal show'
		frozen.style.display = 'block'
		frozen.style.position = 'static'
		document.body.append(fixture.element, second.element, frozen)
		const engine = createVeneer(document, { plugins: createBootstrapPlugins() })
		const modal = createBootstrapModal(fixture.element)
		const other = createBootstrapModal(second.element)
		try {
			modal.show()
			await waitForDelay(550)
			expect(modal.phase).toBe('shown')
			expect(document.body.classList.contains('modal-open')).toBe(true)
			modal.hide()
			expect(modal.phase).toBe('hiding')
			modal.destroy()
			await waitForDelay(550)
			expect(modal.destroyed).toBe(true)
			expect(document.body.classList.contains('modal-open')).toBe(false)
			expect(document.body.style.overflow).not.toBe('hidden')
			// Control: another engine-owned modal that is shown keeps the body's lock through the
			// first modal's teardown, and releases it when it hides.
			const next = createBootstrapModal(fixture.element)
			other.show()
			await waitForDelay(550)
			next.show()
			await waitForDelay(550)
			expect(document.body.classList.contains('modal-open')).toBe(true)
			next.destroy()
			await waitForDelay(50)
			expect(document.body.classList.contains('modal-open')).toBe(true)
			other.hide()
			await waitForDelay(550)
			expect(document.body.classList.contains('modal-open')).toBe(false)
		} finally {
			new VeneerRegistry(document)
				.component(createBootstrapModalPlugin(), fixture.element)
				?.destroy()
			other.destroy()
			engine.destroy()
			fixture.element.remove()
			second.element.remove()
			frozen.remove()
		}
	})

	it('replaces a markup-built lifetime with explicit hooks and keeps the configured lifetime', () => {
		const root = render(
			'<button data-bs-toggle="modal" data-bs-target="#configured">Open</button><div id="configured" class="modal" tabindex="-1"><div class="modal-dialog"><div class="modal-content">Dialog</div></div></div>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLElement>('#configured'))

		const scope = createVeneer(document, { plugins: createBootstrapPlugins() })
		const first = createRecorder<readonly [Event]>()
		const second = createRecorder<readonly [Event]>()
		try {
			requireValue(root.querySelector<HTMLElement>('button')).click()
			const automatic = createBootstrapModal(host)
			const configured = createBootstrapModal(host, { on: { open: first.handler } })
			expect(automatic.destroyed).toBe(true)
			expect(configured).not.toBe(automatic)
			expect(createBootstrapModal(host, { on: { open: second.handler } })).toBe(configured)
			host.dispatchEvent(new Event('shown.bs.modal'))
			expect(first.count).toBe(1)
			expect(second.count).toBe(0)
		} finally {
			new VeneerRegistry(document).component(createBootstrapModalPlugin(), host)?.destroy()
			scope.destroy()
			root.remove()
		}
	})
})

const ledger = new DepartureLedger(readDepartures(guide, 'Engine departures'), 'BootstrapModal')
it('consumes every selected departure', () => {
	expect(ledger.unused).toEqual([])
	expect(ledger.unproven).toEqual([])
})

it('routes a class-selector target to only the first host', async () => {
	expect(await readTargetEvents('modal')).toEqual({ bootstrap: 1, engine: 1 })
})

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
import { build, createPointerEvent, render, waitForFrame } from '@orkestrel/test/browser'
import { describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { readDepartures } from '../../../setup.js'
import {
	readEventListeners,
	readTargetEvents,
	recordWindowErrors,
	DepartureLedger,
	buildModal,
	isModalSettled,
	createOracle,
	runSteps,
} from '../../../setupBrowser.js'
import guide from '../../../../guides/veneer.md?raw'
import 'bootstrap/dist/css/bootstrap.css'

const ledger = new DepartureLedger(readDepartures(guide, 'Engine departures'), 'BootstrapModal')

describe('modal', () => {
	it('leaves the markup and the body as the page wrote them when a modal at rest is disposed', () => {
		const body = new VeneerHold()
		body.attributes.acquire(document.body, 'class')
		document.body.classList.add('modal-open')
		const root = render(
			'<div class="modal" tabindex="-1" style="padding-right: 4px"><div class="modal-dialog"></div></div>',
		)
		const host = requireValue(root.querySelector<HTMLElement>('.modal'))
		const before = host.outerHTML
		try {
			createBootstrapModal(host).dispose()
			expect(host.outerHTML).toBe(before)
			expect(document.body.classList.contains('modal-open')).toBe(true)
		} finally {
			root.remove()
			body.release()
		}
	})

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
		const modal = createBootstrapModal(host, { backdrop: enabled })
		try {
			const backdrop = requireValue(modal.backdrop)
			const trap = requireValue(modal.trap)
			const lock = requireValue(modal.lock)
			expect(backdrop.element).toBeUndefined()
			expect(trap.isActive()).toBe(false)
			expect(lock.isActive()).toBe(false)
			const padding = Number.parseFloat(getComputedStyle(document.body).paddingRight)
			const width = lock.width
			modal.show()
			expect(lock.isActive()).toBe(true)
			expect(document.body.style.overflow).toBe('hidden')
			expect(document.body.style.paddingRight).toBe(`${padding + width}px`)
			expect(trap.isActive()).toBe(true)
			outside.focus()
			expect(host.contains(document.activeElement)).toBe(true)
			expect(backdrop.element?.classList.contains('modal-backdrop')).toBe(
				enabled ? true : undefined,
			)
			expect(backdrop.element).toBe(document.querySelector('.modal-backdrop') ?? undefined)
			modal.dispose()
			expect(modal.backdrop).toBe(backdrop)
			expect(modal.trap).toBe(trap)
			expect(modal.lock).toBe(lock)
			expect(backdrop.isDisposed()).toBe(true)
			expect(backdrop.element?.isConnected ?? false).toBe(false)
			expect(trap.isDisposed()).toBe(true)
			expect(lock.isDisposed()).toBe(true)
			expect(lock.isActive()).toBe(false)
			outside.focus()
			expect(document.activeElement).toBe(outside)
		} finally {
			modal.dispose()
			root.remove()
			body.release()
		}
	})

	describe('authored focus', () => {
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
					const show =
						container === root
							? component.show.bind(component, opener)
							: oracle.call.bind(oracle, surface, 'show', [opener])
					const hide =
						container === root
							? component.hide.bind(component)
							: oracle.call.bind(oracle, surface, 'hide')
					opener.focus()
					show()
					await waitForCondition('shown', () => shown.count === 1)
					const role = surface.getAttribute('role')
					const focus = surface.ownerDocument.activeElement?.id
					hide()
					await waitForCondition('hidden', () => hidden.count === 1)
					transcripts.push([
						{
							label: 'modal:authored-focus',
							results: [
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
				component.dispose()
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
			const component = createBootstrapModal(host, {
				returnFocus: { fallback: [opener, '#fallback'] },
			})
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
				component.dispose()
				root.remove()
				hold.release()
			}
		})
		it('returns focus through a fallback function that finds a replaced control and skips a throwing one', async () => {
			const hold = new VeneerHold()
			hold.attributes.acquire(document.body, 'class')
			hold.attributes.acquire(document.body, 'style')
			const root = render(
				'<button id="opener">Open</button><div id="scroller" style="height: 150px; overflow: auto;"><div id="pane" style="height: 2000px; position: relative;"></div></div><div class="modal" tabindex="-1"><div class="modal-dialog"><button id="inside">Inside</button></div></div>',
			)
			document.body.append(root)
			const scroller = requireValue(root.querySelector<HTMLElement>('#scroller'))
			const pane = requireValue(root.querySelector<HTMLElement>('#pane'))
			const host = requireValue(root.querySelector<HTMLElement>('.modal'))
			const opener = requireValue(root.querySelector<HTMLButtonElement>('#opener'))
			const inside = requireValue(root.querySelector<HTMLButtonElement>('#inside'))
			const fault = new Error('modal fallback fault')
			const errors = createRecorder<readonly [unknown]>()
			const stopErrors = recordWindowErrors(window, (event) => errors.handler(event.error))
			const component = createBootstrapModal(host, {
				returnFocus: {
					fallback: [
						() => {
							throw fault
						},
						() => root.querySelector('#replacement'),
					],
					preventScroll: true,
				},
			})
			try {
				scroller.scrollTop = 0
				opener.focus()
				component.show(opener)
				await waitForCondition('shown', () => component.phase === 'shown')
				inside.focus()
				opener.remove()
				const replacement = build('button', {
					attributes: { id: 'replacement', style: 'position: absolute; top: 1500px;' },
					text: 'Replacement',
				})
				pane.append(replacement)
				component.hide()
				await waitForCondition('hidden', () => component.phase === 'hidden')
				expect(document.activeElement).toBe(replacement)
				expect(scroller.scrollTop).toBe(0)
				expect(errors.count).toBe(1)
				expect(errors.calls[0]?.[0]).toBe(fault)
			} finally {
				stopErrors()
				component.dispose()
				root.remove()
				hold.release()
			}
		})
		it('keeps focus return consistent when a modal fallback removes and disposes its modal', async () => {
			const hold = new VeneerHold()
			hold.attributes.acquire(document.body, 'class')
			hold.attributes.acquire(document.body, 'style')
			const root = render(
				'<button id="opener">Open</button><button id="replacement">Replacement</button><div class="modal" tabindex="-1"><div class="modal-dialog"><button id="inside">Inside</button></div></div>',
			)
			document.body.append(root)
			const host = requireValue(root.querySelector<HTMLElement>('.modal'))
			const opener = requireValue(root.querySelector<HTMLButtonElement>('#opener'))
			const replacement = requireValue(root.querySelector<HTMLButtonElement>('#replacement'))
			const inside = requireValue(root.querySelector<HTMLButtonElement>('#inside'))
			const component = createBootstrapModal(host, {
				returnFocus: {
					fallback: [
						() => {
							component.dispose()
							host.remove()
							return replacement
						},
					],
				},
			})
			try {
				opener.focus()
				component.show(opener)
				await waitForCondition('shown', () => component.phase === 'shown')
				inside.focus()
				opener.remove()
				component.hide()
				await waitForCondition('hidden and disposed', () => component.isDisposed())
				expect(host.isConnected).toBe(false)
				expect(document.activeElement).toBe(replacement)
			} finally {
				component.dispose()
				root.remove()
				hold.release()
			}
		})
		it('returns focus to the named toggle after a dropdown action opens the modal', async () => {
			const hold = new VeneerHold()
			hold.attributes.acquire(document.body, 'class')
			hold.attributes.acquire(document.body, 'style')
			const root = render(
				'<div class="dropdown"><button id="toggle" type="button" data-bs-toggle="dropdown" aria-expanded="false">Actions</button><div class="dropdown-menu"><button id="action" class="dropdown-item" type="button">Edit</button></div></div><div class="modal" tabindex="-1"><div class="modal-dialog"><button id="inside" type="button">Inside</button></div></div>',
			)
			document.body.append(root)
			const scope = createVeneer(root, { plugins: createBootstrapPlugins() })
			const toggle = requireValue(root.querySelector<HTMLButtonElement>('#toggle'))
			const menu = requireValue(root.querySelector<HTMLElement>('.dropdown-menu'))
			const action = requireValue(root.querySelector<HTMLButtonElement>('#action'))
			const host = requireValue(root.querySelector<HTMLElement>('.modal'))
			const modal = createBootstrapModal(host, { returnFocus: true })
			action.addEventListener('click', () => modal.show(toggle))
			try {
				await userEvent.click(toggle)
				expect(menu.classList.contains('show')).toBe(true)
				await userEvent.click(action)
				await waitForCondition('modal shown', () => modal.phase === 'shown')
				expect(menu.classList.contains('show')).toBe(false)
				modal.hide()
				await waitForCondition('modal hidden', () => modal.phase === 'hidden')
				expect(document.activeElement).toBe(toggle)
			} finally {
				modal.dispose()
				scope.destroy()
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
				component.dispose()
				expect(host.getAttribute('role')).toBe('alertdialog')
			} finally {
				component.dispose()
				root.remove()
				hold.release()
			}
		})
	})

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
			modal.dispose()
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
		// Only the backdrop's fade-out carries the race, so the other transitions stay short.
		const style = build('style', {
			text: '.modal-dialog{transition-duration:.1s!important}.modal-backdrop{transition-duration:.4s!important}.modal-backdrop.show{transition-duration:.1s!important}',
		})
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
				const installed = engine ? [fixture.element, style] : []
				document.body.append(...installed)
				const modal = engine ? createBootstrapModal(host) : undefined
				const show = modal?.show.bind(modal) ?? oracle.call.bind(oracle, host, 'show')
				const hide = modal?.hide.bind(modal) ?? oracle.call.bind(oracle, host, 'hide')
				// Bootstrap reopens after its stale hide callback; the engine refuses the show for good.
				const openings = engine ? 1 : 2
				const events = createRecorder<readonly [string]>()
				for (const name of ['show', 'shown', 'hide', 'hidden'])
					host.addEventListener(`${name}.bs.modal`, () => events.handler(name))
				try {
					show()
					await waitForCondition('initial modal shown', () =>
						events.calls.some(([name]) => name === 'shown'),
					)
					hide()
					await waitForCondition(
						'host hidden before backdrop completion',
						() => host.style.display === 'none',
					)
					expect(events.calls.some(([name]) => name === 'hidden')).toBe(false)
					show()
					await waitForCondition('backdrop hide completes', () =>
						events.calls.some(([name]) => name === 'hidden'),
					)
					await waitForCondition(
						'realm reaches its own number of openings',
						() => events.calls.filter(([name]) => name === 'shown').length === openings,
					)
					transcripts.push([
						{
							label: 'modal:backdrop-reentry',
							results: [
								{
									path: '$',
									property: 'events',
									value: JSON.stringify(events.calls.map(([name]) => name)),
								},
							],
						},
					])
				} finally {
					modal?.dispose()
					oracle.destroy()
					for (const element of installed) element.remove()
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
	const SHOW: OracleStep = {
		action: 'call',
		selector: '#modal',
		method: 'show',
		until: 'shown.bs.modal',
	}
	const HIDE: OracleStep = {
		action: 'call',
		selector: '#modal',
		method: 'hide',
		until: 'hidden.bs.modal',
	}
	const PRESS: OracleStep = { action: 'click', selector: '#modal' }
	const OPENER: OracleStep = { action: 'click', selector: '#opener' }
	const UPDATE: OracleStep = { action: 'call', selector: '#modal', method: 'update' }
	const SETTLE: OracleStep = { action: 'call', selector: '#modal', method: 'settle' }
	const BARS = 'body{min-height:2600px}::-webkit-scrollbar{width:16px}'
	const SHORT = '.modal,.modal-dialog,.modal-backdrop{transition-duration:.1s!important}'
	it.each([
		{
			name: 'hidden hide',
			steps: (): OracleStep[] => [{ action: 'call', selector: '#modal', method: 'hide' }],
		},
		{
			name: 'veto then show',
			prevented: [{ type: 'show.bs.modal', once: true }],
			steps: (): OracleStep[] => [OPENER, SHOW, HIDE],
		},
		{
			name: 'host scroll reset',
			height: 2000,
			sheet: SHORT,
			steps: (): OracleStep[] => [
				SHOW,
				{ action: 'scroll', selector: '#modal', arguments: [150] },
				HIDE,
				SHOW,
				HIDE,
			],
		},
		{
			name: 'body scroll reset',
			height: 2000,
			sheet: SHORT,
			region: 'height:120px;overflow:auto',
			steps: (): OracleStep[] => [
				SHOW,
				{ action: 'scroll', selector: '.modal-body', arguments: [150] },
				HIDE,
				{ action: 'call', selector: '#modal', method: 'scroll body' },
				SHOW,
				HIDE,
			],
		},
		{
			name: 'no backdrop click',
			attributes: { 'data-bs-backdrop': 'false' },
			steps: (): OracleStep[] => [SHOW, PRESS, HIDE],
		},
		{
			name: 'static Escape',
			attributes: { 'data-bs-backdrop': 'static' },
			steps: (): OracleStep[] => [
				SHOW,
				{ action: 'key', selector: '#modal', key: 'Escape', until: 'hidden.bs.modal' },
			],
		},
		{
			name: 'repeated static dismissal',
			sheet: SHORT,
			attributes: { 'data-bs-backdrop': 'static' },
			steps: (): OracleStep[] => [
				SHOW,
				{ action: 'call', selector: '#modal', method: 'repeated static dismissal' },
				SETTLE,
				HIDE,
			],
		},
		{
			name: 'removed descendant',
			steps: (): OracleStep[] => [
				SHOW,
				{ action: 'call', selector: '#modal', method: 'removed descendant' },
				HIDE,
			],
			prepare(host: HTMLElement) {
				const child = requireValue(host.querySelector('.modal-body'))
				child.addEventListener('click', () => child.remove())
			},
		},
		{
			name: 'trap release',
			steps: (): OracleStep[] => [
				SHOW,
				{ action: 'call', selector: '#modal', method: 'release', until: 'hidden.bs.modal' },
			],
		},
		{
			name: 'open toggle fade',
			steps: (): OracleStep[] => [SHOW, { ...OPENER, until: 'hidden.bs.modal' }],
		},
		{
			name: 'open toggle plain',
			fade: false,
			steps: (): OracleStep[] => [SHOW, { ...OPENER, until: 'shown.bs.modal' }],
		},
		{
			name: 'veto disarms restoration',
			prevented: [{ type: 'show.bs.modal', once: true }],
			steps: (): OracleStep[] => [OPENER, SHOW, HIDE],
		},
		{
			name: 'RTL overflow',
			height: 2000,
			direction: 'rtl' as const,
			steps: (): OracleStep[] => [SHOW, UPDATE, HIDE],
		},
		{
			name: 'prevented bounce',
			attributes: { 'data-bs-backdrop': 'static' },
			prevented: [{ type: 'hidePrevented.bs.modal', once: false }],
			steps: (): OracleStep[] => [SHOW, PRESS, HIDE],
		},
		{
			name: 'resize adjustment',
			height: 2000,
			steps: (width: number): OracleStep[] => [
				SHOW,
				{ action: 'resize', arguments: [width, 400] },
				HIDE,
			],
		},
		{
			name: 'compensation short',
			sheet: BARS,
			steps: (): OracleStep[] => [SHOW, UPDATE, HIDE],
		},
		{
			name: 'compensation tall',
			height: 2000,
			sheet: BARS,
			steps: (): OracleStep[] => [SHOW, UPDATE, HIDE],
		},
	])('matches Bootstrap audit: $name', async (row) => {
		const { name: scenario, direction = 'ltr' } = row
		const hold = new VeneerHold()
		hold.attributes.acquire(document.body, 'class')
		hold.attributes.acquire(document.body, 'style')
		hold.attributes.acquire(document.documentElement, 'dir')
		const viewport = { width: innerWidth, height: innerHeight }
		const fixture = buildModal({ fade: row.fade ?? true })
		const opener = build('button', {
			attributes: { id: 'opener', 'data-bs-toggle': 'modal', 'data-bs-target': '#modal' },
			text: 'Open',
		})
		const outside = build('button', { attributes: { id: 'outside' }, text: 'Outside' })
		const body = requireValue(fixture.element.querySelector<HTMLElement>('.modal-body'))
		body.style.cssText = row.region ?? ''
		const filler =
			row.height === undefined
				? []
				: [build('div', { attributes: { style: `height:${row.height}px` } })]
		body.append(...filler)
		for (const [name, value] of Object.entries(row.attributes ?? {}))
			fixture.element.setAttribute(name, value)
		const style = build('style', { text: row.sheet ?? '' })
		const nodes = [opener, outside, fixture.element, style]
		const steps = row.steps(viewport.width)
		const transcripts: Array<readonly TranscriptCheckpoint[]> = []
		const contents = document.createDocumentFragment()
		contents.append(...document.body.childNodes)
		try {
			const oracle = await createOracle({
				plugin: 'Modal',
				markup: nodes.map((node) => node.outerHTML).join(''),
				frame: { width: viewport.width, height: viewport.height, direction },
			})
			// The first pass ends by destroying the oracle, so the engine pass has the page to itself.
			for (const engine of [false, true]) {
				const root = engine ? document.body : oracle.root
				const installed = engine ? nodes : []
				document.body.removeAttribute('style')
				document.documentElement.dir = direction
				document.body.append(...installed)
				const host = requireValue(root.querySelector<HTMLElement>('#modal'))
				const scope = engine
					? createVeneer(document, { plugins: createBootstrapPlugins() })
					: undefined
				const modal = engine ? createBootstrapModal(host) : undefined
				for (const { type, once } of row.prevented ?? [])
					host.addEventListener(type, (event) => event.preventDefault(), { once })
				row.prepare?.(host)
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
										else if (method === 'update') modal.handleUpdate()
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
					modal?.dispose()
					scope?.destroy()
					oracle.destroy()
					for (const element of installed) element.remove()
				}
			}
			expect(
				ledger.compare(requireValue(transcripts[0]), requireValue(transcripts[1]), []),
			).toEqual({ differences: [], unused: [] })
		} finally {
			document.body.append(contents)
			hold.release()
			await page.viewport(viewport.width, viewport.height)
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
					if (during) modal.dispose()
				},
				{ once: true },
			)
			try {
				modal.show()
				await waitForCondition(
					'modal autofocus completes',
					() => modal.isDisposed() || modal.phase === 'shown',
				)
				expect(modal.isDisposed()).toBe(during)
				modal.dispose()
				expect(modal.isDisposed()).toBe(true)
				element.style.display = 'block'
				outside.focus()
				expect(document.activeElement).toBe(outside)
			} finally {
				modal.dispose()
				root.remove()
				hold.release()
			}
		},
	)
	// O2
	it('writes nothing after destruction from hidePrevented', async () => {
		const originalClass = document.body.getAttribute('class')
		const originalStyle = document.body.getAttribute('style')
		const fixture = buildModal()
		document.body.append(fixture.element)
		const modal = createBootstrapModal(fixture.element, { keyboard: false })
		try {
			modal.show()
			await waitForCondition('modal shown', () => modal.phase === 'shown')
			fixture.element.addEventListener('hidePrevented.bs.modal', () => modal.dispose())
			fixture.element.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
			expect(modal.isDisposed()).toBe(true)
			expect(fixture.element.classList.contains('modal-static')).toBe(false)
			expect(fixture.element.style.overflowY).toBe('')
		} finally {
			modal.dispose()
			fixture.element.remove()
			document.body.setAttribute('class', originalClass ?? '')
			document.body.toggleAttribute('class', originalClass !== null)
			document.body.setAttribute('style', originalStyle ?? '')
			document.body.toggleAttribute('style', originalStyle !== null)
		}
	})
	it.each([
		{ state: 'opened', phases: ['shown'], left: [0, 0, 0, 1, 0] },
		{ state: 'opened and closed', phases: ['shown', 'hidden'], left: [1, 0, 0, 0, 0] },
	])(
		'leaves no listener of a modal its toggler $state on the host after its scope ends',
		async ({ phases, left }) => {
			const names = ['show', 'shown', 'hide', 'hidden', 'hidePrevented'].map(
				(name) => `${name}.bs.modal`,
			)
			const body = new VeneerHold()
			body.attributes.acquire(document.body, 'class')
			body.attributes.acquire(document.body, 'style')
			const root = render(
				'<button data-bs-toggle="modal" data-bs-target="#listener-modal">Open</button><div id="listener-modal" class="modal fade" tabindex="-1"><div class="modal-dialog"></div></div>',
			)
			const scope = createVeneer(root, { plugins: createBootstrapPlugins() })
			const host = requireValue(root.querySelector<HTMLElement>('#listener-modal'))
			try {
				for (const phase of phases) {
					requireValue(root.querySelector('button')).click()
					await waitForCondition(
						`the modal is ${phase}`,
						() => createBootstrapModal(host).phase === phase,
					)
				}
				expect(await readEventListeners(host, names)).toStrictEqual(left)
				scope.destroy()
				expect(
					await readEventListeners(host, [...names, 'keydown', 'mousedown', 'click']),
				).toStrictEqual([0, 0, 0, 0, 0, 0, 0, 0])
			} finally {
				scope.destroy()
				root.remove()
				body.release()
			}
		},
	)

	it('focuses no opener on a completion event after the modal is disposed', async () => {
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
			component.dispose()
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
			document.body.setAttribute('class', originalClass ?? '')
			document.body.toggleAttribute('class', originalClass !== null)
			document.body.setAttribute('style', originalStyle ?? '')
			document.body.toggleAttribute('style', originalStyle !== null)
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
				for (const methods of [
					['show', 'hide'],
					['toggle', 'toggle'],
				] as const) {
					expected.clear()
					actual.clear()
					for (const method of methods) oracle.call(host, method)
					for (const method of methods) component[method]()
					await waitForCondition(
						'both modals complete opening',
						() =>
							expected.calls.some(([name]) => name === 'shown') &&
							actual.calls.some(([name]) => name === 'shown'),
					)
					expect(actual.calls).toEqual(expected.calls)
					expect(component.isShown()).toBe(host.classList.contains('show'))
					expect(expected.calls).toEqual(
						(fade ? ['show', 'shown'] : ['show', 'shown', 'hide', 'hidden']).map((name) => [name]),
					)
					oracle.call(host, 'hide')
					component.hide()
					await waitForCondition(
						'both modals complete closing',
						() =>
							expected.calls.some(([name]) => name === 'hidden') &&
							actual.calls.some(([name]) => name === 'hidden'),
					)
				}
			} finally {
				component.dispose()
				oracle.destroy()
				fixture.element.remove()
				style.remove()
				document.body.setAttribute('class', originalClass ?? '')
				document.body.toggleAttribute('class', originalClass !== null)
				document.body.setAttribute('style', originalStyle ?? '')
				document.body.toggleAttribute('style', originalStyle !== null)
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
						else if (method === 'dispose') modal.dispose()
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
					checkpoint.results.find((candidate) => candidate.property.includes(instrument)),
				)
				const control = [
					{
						...checkpoint,
						results: checkpoint.results.map((candidate) =>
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
				?.dispose()
			engine.destroy()
			opener.remove()
			fixture.element.remove()
			document.body.append(contents)
			document.body.removeAttribute('class')
			document.body.setAttribute('style', original ?? '')
			document.body.toggleAttribute('style', original !== null)
		}
	})

	const OPEN: OracleStep = {
		action: 'call',
		selector: '#modal',
		method: 'open',
		until: 'shown.bs.modal',
	}
	const DISPOSE: OracleStep = { action: 'call', selector: '#modal', method: 'dispose' }
	const FOCUS: OracleStep = { action: 'focus', selector: '#opener' }
	const STILL = '.modal,.modal-dialog,.modal-backdrop{transition:none!important}'
	it.each([
		{ name: 'methods', fade: false, steps: [OPEN, HIDE] },
		{
			name: 'focus disabled',
			attributes: { 'data-bs-focus': 'false' },
			steps: [OPEN, FOCUS, HIDE],
		},
		{
			name: 'static backdrop',
			sheet: SHORT,
			attributes: { 'data-bs-backdrop': 'static' },
			steps: [OPEN, { ...PRESS, until: 'hidePrevented.bs.modal' }, SETTLE, HIDE],
		},
		{
			name: 'Escape refused',
			sheet: SHORT,
			attributes: { 'data-bs-keyboard': 'false', 'data-bs-backdrop': 'static' },
			steps: [
				OPEN,
				{
					action: 'key' as const,
					selector: '#modal',
					key: 'Escape',
					until: 'hidePrevented.bs.modal',
				},
				SETTLE,
				HIDE,
			],
		},
		{
			name: 'drag out',
			steps: [OPEN, { action: 'call' as const, selector: '#modal', method: 'drag' }, HIDE],
		},
		{ name: 'overflow', height: 2000, steps: [OPEN, UPDATE, HIDE] },
		{
			name: 'show veto',
			prevented: ['show.bs.modal'],
			steps: [{ action: 'call' as const, selector: '#modal', method: 'open' }],
		},
		{
			name: 'hide veto',
			prevented: ['hide.bs.modal'],
			steps: [OPEN, { action: 'call' as const, selector: '#modal', method: 'hide' }],
		},
		{ name: 'transition none', sheet: STILL, steps: [OPEN, HIDE] },
		{
			// This case races the first modal's fade-out against the second backdrop's fade-in, so it runs without transitions.
			name: 'overlap',
			sheet: STILL,
			neighbors: true,
			steps: [
				OPEN,
				{ action: 'click' as const, selector: '#next', until: 'shown.bs.modal' },
				{ ...HIDE, selector: '#sibling' },
			],
		},
		{ name: 'saved overflow', overflow: 'auto', steps: [OPEN, HIDE] },
		{ name: 'fixed and sticky', bars: true, steps: [OPEN, HIDE] },
		{
			name: 'destroy opening',
			sheet: '.modal-backdrop{transition-duration:1s!important}',
			steps: [{ action: 'call' as const, selector: '#modal', method: 'open' }, DISPOSE],
		},
		// A settled modal is hidden through its own transition before the hidden scenario destroys it.
		{ name: 'destroy hidden', steps: [OPEN, HIDE, DISPOSE] },
		{ name: 'destroy shown', steps: [OPEN, DISPOSE] },
		{ name: 'trap', steps: [OPEN, FOCUS, HIDE] },
	])('matches Bootstrap for $name', async (variant) => {
		const { name: scenario, neighbors = false, bars = false, overflow = '', steps } = variant
		const fixture = buildModal({ fade: variant.fade ?? true })
		const opener = build('button', {
			attributes: { id: 'opener', 'data-bs-toggle': 'modal', 'data-bs-target': '#modal' },
			text: 'Open',
		})
		const sibling = buildModal({ id: 'sibling', fade: true })
		const next = build('button', {
			attributes: { id: 'next', 'data-bs-toggle': 'modal', 'data-bs-target': '#sibling' },
			text: 'Next',
		})
		for (const [name, value] of Object.entries(variant.attributes ?? {}))
			fixture.element.setAttribute(name, value)
		const filler =
			variant.height === undefined
				? []
				: [build('div', { attributes: { style: `height:${variant.height}px` } })]
		requireValue(fixture.element.querySelector('.modal-content')).append(
			...filler,
			...(neighbors ? [next] : []),
		)
		const style = build('style', { text: variant.sheet ?? '' })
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
		const nodes = [
			opener,
			fixture.element,
			...(neighbors ? [sibling.element] : []),
			style,
			...(bars ? [navbar, sticky] : []),
		]
		const oracle = await createOracle({
			plugin: 'Modal',
			markup: nodes.map((node) => node.outerHTML).join(''),
		})
		try {
			const target = requireValue(oracle.root.querySelector<HTMLElement>('#modal'))
			oracle.root.style.overflow = overflow
			for (const type of variant.prevented ?? [])
				for (const host of [target, fixture.element])
					host.addEventListener(type, (event) => event.preventDefault())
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
			document.body.style.overflow = overflow
			document.body.append(...nodes)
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
							else if (method === 'dispose') modal.dispose()
							else if (method === 'update') {
								if (element.scrollHeight <= document.documentElement.clientHeight)
									throw new Error('Engine fixture must overflow')
								modal.handleUpdate()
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
					?.dispose()
				engine.destroy()
				opener.remove()
				fixture.element.remove()
				sibling.element.remove()
				style.remove()
				navbar.remove()
				sticky.remove()
				document.body.append(contents)
				document.body.removeAttribute('class')
				document.body.setAttribute('style', original ?? '')
				document.body.toggleAttribute('style', original !== null)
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
			modal.dispose()
			await waitForDelay(550)
			expect(modal.isDisposed()).toBe(true)
			expect(modal.phase).toBe('hidden')
			expect(document.body.style.overflow).not.toBe('hidden')
			expect(document.querySelector('.modal-backdrop')).toBeNull()
			expect(events).toEqual([])
			expect(createBootstrapModal(fixture.element)).not.toBe(modal)
		} finally {
			new VeneerRegistry(document)
				.component(createBootstrapModalPlugin(), fixture.element)
				?.dispose()
			engine.destroy()
			fixture.element.remove()
		}
	})

	it('emits no shown event when a focus listener destroys the modal as its trap activates', async () => {
		const hold = new VeneerHold()
		hold.attributes.acquire(document.body, 'class')
		hold.attributes.acquire(document.body, 'style')
		const fixture = buildModal()
		document.body.append(fixture.element)
		const modal = createBootstrapModal(fixture.element)
		const opens = createRecorder<readonly [Event]>()
		fixture.element.addEventListener('shown.bs.modal', opens.handler)
		fixture.element.addEventListener('focus', () => modal.dispose(), { once: true })
		try {
			modal.show()
			await waitForCondition('the listener destroys the modal', () => modal.isDisposed())
			expect(opens.count).toBe(0)
			expect(modal.phase).toBe('hidden')
		} finally {
			modal.dispose()
			fixture.element.remove()
			hold.release()
		}
	})

	it.each(['true', 'static'])(
		'records a press that sends no click before a drag out of the dialog, backdrop %s',
		async (backdrop) => {
			const hold = new VeneerHold()
			hold.attributes.acquire(document.body, 'class')
			hold.attributes.acquire(document.body, 'style')
			const fixture = buildModal()
			fixture.element.setAttribute('data-bs-backdrop', backdrop)
			const oracle = await createOracle({ plugin: 'Modal', markup: fixture.element.outerHTML })
			document.body.append(fixture.element)
			const modal = createBootstrapModal(fixture.element)
			const label = `modal:stale-press:${backdrop}`
			const transcripts: Array<readonly TranscriptCheckpoint[]> = []
			try {
				for (const container of [oracle.root, document.body]) {
					const host = requireValue(container.querySelector<HTMLElement>('#modal'))
					const content = requireValue(host.querySelector<HTMLElement>('.modal-body'))
					const show =
						container === oracle.root
							? oracle.call.bind(oracle, host, 'show')
							: modal.show.bind(modal)
					const shown = createRecorder<readonly [Event]>()
					const events = createRecorder<readonly [string]>()
					host.addEventListener('shown.bs.modal', shown.handler, { once: true })
					show()
					await waitForCondition('modal shown', () => shown.count === 1)
					for (const type of ['click', 'hide.bs.modal', 'hidePrevented.bs.modal'])
						host.addEventListener(type, () => events.handler(type))
					// A right button presses the backdrop twice, and the browser sends no click for it.
					for (const [target, button] of [
						[host, 2],
						[host, 2],
						[content, 0],
					] as const)
						target.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button }))
					host.dispatchEvent(new MouseEvent('click', { bubbles: true }))
					host.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
					host.dispatchEvent(new MouseEvent('click', { bubbles: true }))
					transcripts.push([
						{
							label,
							results: [
								{
									path: '$',
									property: 'events',
									value: JSON.stringify(events.calls.map(([type]) => type)),
								},
							],
						},
					])
				}
				const rows = ledger.rows.filter((row) => row.scenario === label)
				expect(rows).toHaveLength(1)
				expect(
					ledger.compare(requireValue(transcripts[0]), requireValue(transcripts[1]), rows),
				).toEqual({ differences: [], unused: [] })
			} finally {
				modal.dispose()
				oracle.destroy()
				fixture.element.remove()
				hold.release()
			}
		},
	)

	it('releases the body and the backdrop when another writer replaced the class of an open modal', async () => {
		const { element } = buildModal({})
		document.body.append(element)
		const modal = createBootstrapModal(element)
		try {
			modal.show()
			await waitForCondition('the modal shows', () => modal.phase === 'shown')
			element.className = 'modal'
			modal.dispose()
			expect({
				open: document.body.classList.contains('modal-open'),
				backdrop: document.querySelector('.modal-backdrop'),
				display: element.style.display,
				modal: element.getAttribute('aria-modal'),
			}).toStrictEqual({ open: false, backdrop: null, display: 'none', modal: null })
		} finally {
			modal.dispose()
			element.remove()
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
			await waitForCondition('first modal shown', () => modal.phase === 'shown')
			expect(modal.phase).toBe('shown')
			expect(document.body.classList.contains('modal-open')).toBe(true)
			modal.hide()
			expect(modal.phase).toBe('hiding')
			modal.dispose()
			await waitForDelay(550)
			expect(modal.isDisposed()).toBe(true)
			expect(document.body.classList.contains('modal-open')).toBe(false)
			expect(document.body.style.overflow).not.toBe('hidden')
			// Control: another engine-owned modal that is shown keeps the body's lock through the
			// first modal's teardown, and releases it when it hides.
			const next = createBootstrapModal(fixture.element)
			other.show()
			await waitForCondition('other modal shown', () => other.phase === 'shown')
			next.show()
			await waitForCondition('next modal shown', () => next.phase === 'shown')
			expect(document.body.classList.contains('modal-open')).toBe(true)
			next.dispose()
			await waitForDelay(50)
			expect(document.body.classList.contains('modal-open')).toBe(true)
			other.hide()
			await waitForCondition('other modal hidden', () => other.phase === 'hidden')
			expect(document.body.classList.contains('modal-open')).toBe(false)
		} finally {
			new VeneerRegistry(document)
				.component(createBootstrapModalPlugin(), fixture.element)
				?.dispose()
			other.dispose()
			engine.destroy()
			fixture.element.remove()
			second.element.remove()
			frozen.remove()
		}
	})

	it('keeps the body marked for a modal still opening when another modal is destroyed', async () => {
		const hold = new VeneerHold()
		hold.attributes.acquire(document.body, 'class')
		hold.attributes.acquire(document.body, 'style')
		const fixture = buildModal({ id: 'opening', fade: true })
		const second = buildModal({ id: 'leaving', fade: true })
		document.body.append(fixture.element, second.element)
		const modal = createBootstrapModal(fixture.element)
		const other = createBootstrapModal(second.element)
		try {
			modal.show()
			expect(modal.phase).toBe('showing')
			expect(fixture.element.classList.contains('show')).toBe(false)
			other.dispose()
			expect(document.body.classList.contains('modal-open')).toBe(true)
			await waitForCondition('opening modal shown', () => modal.phase === 'shown')
			expect(document.body.classList.contains('modal-open')).toBe(true)
			modal.dispose()
			expect(document.body.classList.contains('modal-open')).toBe(false)
		} finally {
			modal.dispose()
			other.dispose()
			fixture.element.remove()
			second.element.remove()
			hold.release()
		}
	})

	it('restores the authored overflow after a second refusal starts while the first one settles', async () => {
		const hold = new VeneerHold()
		hold.attributes.acquire(document.body, 'class')
		hold.attributes.acquire(document.body, 'style')
		const fixture = buildModal({ fade: true })
		fixture.element.style.overflowY = 'scroll'
		requireValue(fixture.element.querySelector('.modal-content')).append(
			build('div', { attributes: { style: 'height:2000px' } }),
		)
		document.body.append(fixture.element)
		const dialog = requireValue(fixture.element.querySelector('.modal-dialog'))
		const modal = createBootstrapModal(fixture.element, { keyboard: false })
		try {
			modal.show()
			await waitForCondition('tall modal shown', () => modal.phase === 'shown')
			for (const name of ['first', 'second']) {
				fixture.element.dispatchEvent(
					new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
				)
				expect(fixture.element.classList.contains('modal-static')).toBe(true)
				await waitForCondition(
					`${name} refusal lowers the dialog`,
					() => !fixture.element.classList.contains('modal-static'),
				)
				expect(dialog.getAnimations().length).toBeGreaterThan(0)
			}
			await waitForCondition('dialog settles', () => dialog.getAnimations().length === 0)
			await waitForFrame()
			expect(fixture.element.style.overflowY).toBe('scroll')
		} finally {
			modal.dispose()
			fixture.element.remove()
			hold.release()
		}
	})

	it('writes nothing after destruction from a second refusal that outlives the first', async () => {
		const hold = new VeneerHold()
		hold.attributes.acquire(document.body, 'class')
		hold.attributes.acquire(document.body, 'style')
		const fixture = buildModal({ fade: true })
		requireValue(fixture.element.querySelector('.modal-content')).append(
			build('div', { attributes: { style: 'height:2000px' } }),
		)
		document.body.append(fixture.element)
		const modal = createBootstrapModal(fixture.element, { keyboard: false })
		try {
			modal.show()
			await waitForCondition('tall modal shown', () => modal.phase === 'shown')
			for (const name of ['first', 'second']) {
				fixture.element.dispatchEvent(
					new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
				)
				expect(fixture.element.classList.contains('modal-static')).toBe(true)
				await waitForCondition(
					`${name} refusal lowers the dialog`,
					() => !fixture.element.classList.contains('modal-static'),
				)
			}
			modal.dispose()
			fixture.element.style.overflowY = 'scroll'
			await waitForDelay(400)
			expect(fixture.element.style.overflowY).toBe('scroll')
		} finally {
			modal.dispose()
			fixture.element.remove()
			hold.release()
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
			const configured = createBootstrapModal(host, { on: { shown: first.handler } })
			expect(automatic.isDisposed()).toBe(true)
			expect(configured).not.toBe(automatic)
			expect(createBootstrapModal(host, { on: { shown: second.handler } })).toBe(configured)
			host.dispatchEvent(new Event('shown.bs.modal'))
			expect(first.count).toBe(1)
			expect(second.count).toBe(0)
		} finally {
			new VeneerRegistry(document).component(createBootstrapModalPlugin(), host)?.dispose()
			scope.destroy()
			root.remove()
		}
	})

	it('answers a close request of the browser from show to hide, and refuses it with a static backdrop as with keyboard off', async () => {
		const fixture = buildModal()
		document.body.append(fixture.element)
		const refusals = createRecorder<readonly [Event]>()
		fixture.element.addEventListener('hidePrevented.bs.modal', refusals.handler)
		try {
			for (const [options, closed] of [
				[{ keyboard: false }, false],
				[{ backdrop: 'static' }, false],
				[{ keyboard: true }, true],
			] as const) {
				const modal = createBootstrapModal(fixture.element, options)
				expect([modal.closer.isActive(), modal.closer.watcher]).toStrictEqual([false, undefined])
				modal.show()
				expect(modal.closer.isActive()).toBe(true)
				await waitForCondition('modal shown', () => modal.phase === 'shown')
				requireValue(modal.closer.watcher).requestClose()
				expect([modal.isShown(), modal.closer.isActive()]).toStrictEqual([!closed, !closed])
				modal.dispose()
				expect([modal.closer.isActive(), modal.closer.isDisposed()]).toStrictEqual([false, true])
			}
			expect(refusals.count).toBe(2)
		} finally {
			createBootstrapModal(fixture.element).dispose()
			fixture.element.remove()
		}
	})

	it('consumes every selected departure', () => {
		expect(ledger.unused).toEqual([])
		expect(ledger.unproven).toEqual([])
	})

	it('routes a class-selector target to only the first host', async () => {
		expect(await readTargetEvents('modal')).toEqual({ bootstrap: 1, engine: 1 })
	})
})

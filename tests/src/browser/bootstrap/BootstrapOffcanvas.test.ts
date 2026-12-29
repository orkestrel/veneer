import type { BootstrapOffcanvasInterface, VeneerInterface } from '@src/browser'
import type { OracleStep, TranscriptCheckpoint } from '../../../setupBrowser.js'
import {
	createBootstrapPlugins,
	createBootstrapOffcanvasPlugin,
	VeneerHold,
	VeneerRegistry,
	createVeneer,
	createBootstrapOffcanvas,
	createBootstrapModal,
} from '@src/browser'
import {
	createRecorder,
	requireValue,
	waitForCondition,
	waitForDelay,
	waitForEvent,
} from '@orkestrel/test'
import {
	build,
	render,
	stagePane,
	releasePane,
	waitForFrame,
	sendProtocol,
} from '@orkestrel/test/browser'
import { describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { readDepartures } from '../../../setup.js'
import {
	buildOverlayHolds,
	readEventListeners,
	readOverlayHolds,
	readTargetEvents,
	DepartureLedger,
	createOracle,
	recordWindowErrors,
	runSteps,
} from '../../../setupBrowser.js'
import guide from '../../../../guides/veneer.md?raw'
import sheetURL from 'bootstrap/dist/css/bootstrap.css?url'
import 'bootstrap/dist/css/bootstrap.css'

const ledger = new DepartureLedger(readDepartures(guide, 'Engine departures'), 'BootstrapOffcanvas')

describe('Offcanvas authored focus', () => {
	it('records opted-in focus and authored dialog departures', async () => {
		const root = render(
			'<button id="opener">Open</button><div id="overlay" class="offcanvas offcanvas-start" role="alertdialog" tabindex="-1"><div class="modal-dialog"><button id="safe" autofocus>Keep</button></div></div>',
		)
		const oracle = await createOracle({ plugin: 'Offcanvas', markup: root.innerHTML })
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLElement>('#overlay'))
		const component = createBootstrapOffcanvas(host, { returnFocus: true })
		const transcripts: Array<readonly TranscriptCheckpoint[]> = []
		try {
			for (const container of [oracle.root, root]) {
				const surface = requireValue(container.querySelector<HTMLElement>('#overlay'))
				const opener = requireValue(container.querySelector<HTMLElement>('#opener'))
				const shown = createRecorder<readonly [Event]>()
				const hidden = createRecorder<readonly [Event]>()
				surface.addEventListener('shown.bs.offcanvas', shown.handler)
				surface.addEventListener('hidden.bs.offcanvas', hidden.handler)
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
						label: 'offcanvas:authored-focus',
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
			const rows = ledger.rows.filter((row) => row.scenario === 'offcanvas:authored-focus')
			expect(rows).toHaveLength(3)
			expect(ledger.compare(expected, actual, rows)).toEqual({ differences: [], unused: [] })
			expect(ledger.compare(expected, actual, []).differences.length).toBeGreaterThan(0)
		} finally {
			component.dispose()
			oracle.destroy()
			root.remove()
		}
	})
	it('returns focus conditionally with ordered fallbacks', async () => {
		const root = render(
			'<button id="opener">Open</button><button id="fallback">Fallback</button><button id="outside">Outside</button><div class="offcanvas offcanvas-start" tabindex="-1"><div class="modal-dialog"><button id="inside">Inside</button></div></div>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLElement>('.offcanvas'))
		const opener = requireValue(root.querySelector<HTMLButtonElement>('#opener'))
		const fallback = requireValue(root.querySelector<HTMLButtonElement>('#fallback'))
		const outside = requireValue(root.querySelector<HTMLButtonElement>('#outside'))
		const inside = requireValue(root.querySelector<HTMLButtonElement>('#inside'))
		const component = createBootstrapOffcanvas(host, {
			returnFocus: { fallback: [opener, fallback] },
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
		}
	})
	it('preserves an authored alertdialog and selects eligible autofocus', async () => {
		const root = render(
			'<div class="offcanvas offcanvas-start" role="alertdialog" tabindex="-1"><div class="modal-dialog"><button autofocus hidden>Hidden</button><button autofocus disabled>Disabled</button><button autofocus id="safe">Keep</button></div></div>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLElement>('.offcanvas'))
		const component = createBootstrapOffcanvas(host)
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
		}
	})
})

describe('drawer mode', () => {
	it('reads drawer presentation at 390 and 991 and inline presentation at 992 and 1280, in every phase and after destroy', async () => {
		const root = render(
			'<div class="offcanvas-lg offcanvas-start" tabindex="-1"><div class="offcanvas-body">Panel</div></div>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLElement>('.offcanvas-lg'))
		const panel = createBootstrapOffcanvas(host)
		const viewport = { width: innerWidth, height: innerHeight }
		const original = document.body.getAttribute('style')
		const readings: string[] = []
		try {
			for (const width of [390, 991, 992, 1280]) {
				await page.viewport(width, 800)
				await waitForCondition(`viewport at ${width}`, () => innerWidth === width)
				await waitForFrame()
				readings.push(`${width} ${panel.phase} ${panel.isFixed()}`)
				panel.show()
				readings.push(`${width} ${panel.phase} ${panel.isFixed()}`)
				await waitForCondition(`shown at ${width}`, () => panel.phase === 'shown')
				readings.push(`${width} ${panel.phase} ${panel.isFixed()}`)
				panel.hide()
				readings.push(`${width} ${panel.phase} ${panel.isFixed()}`)
				await waitForCondition(`hidden at ${width}`, () => panel.phase === 'hidden')
				readings.push(`${width} ${panel.phase} ${panel.isFixed()}`)
			}
			await page.viewport(390, 800)
			await waitForCondition('viewport at 390', () => innerWidth === 390)
			panel.dispose()
			readings.push(`390 destroyed ${panel.isFixed()}`)
		} finally {
			panel.dispose()
			root.remove()
			document.body.setAttribute('style', original ?? '')
			document.body.toggleAttribute('style', original !== null)
			await page.viewport(viewport.width, viewport.height)
		}
		expect(readings).toEqual([
			...[390, 991].flatMap((width) =>
				['hidden', 'showing', 'shown', 'hiding', 'hidden'].map((phase) => `${width} ${phase} true`),
			),
			...[992, 1280].flatMap((width) =>
				['hidden', 'showing', 'shown', 'hiding', 'hidden'].map(
					(phase) => `${width} ${phase} false`,
				),
			),
			'390 destroyed true',
		])
	})

	it('holds drawer presentation under a hidden ancestor and reads no drawer once detached', async () => {
		const root = render(
			'<div hidden><div class="offcanvas-lg offcanvas-start" tabindex="-1"><div class="offcanvas-body">Panel</div></div></div>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLElement>('.offcanvas-lg'))
		const panel = createBootstrapOffcanvas(host)
		const viewport = { width: innerWidth, height: innerHeight }
		const readings: string[] = []
		try {
			for (const width of [390, 1280]) {
				await page.viewport(width, 800)
				await waitForCondition(`viewport at ${width}`, () => innerWidth === width)
				readings.push(`${width} hidden ancestor ${panel.isFixed()}`)
			}
			await page.viewport(390, 800)
			await waitForCondition('viewport at 390', () => innerWidth === 390)
			host.remove()
			readings.push(`390 detached ${panel.isFixed()}`)
		} finally {
			panel.dispose()
			root.remove()
			await page.viewport(viewport.width, viewport.height)
		}
		expect(readings).toEqual([
			'390 hidden ancestor true',
			'1280 hidden ancestor false',
			'390 detached false',
		])
	})

	// This case reads the resize listener's window; the case after it reads the getter's realm.
	it("hides a shown drawer when its owning window widens past the breakpoint, on the owning window's resize event", async () => {
		const frame = build('iframe', {
			attributes: {
				title: 'Owning window',
				width: '991',
				height: '600',
				srcdoc: `<!doctype html><html><head><link rel="stylesheet" href="${new URL(sheetURL, location.href).href}"></head><body><div id="framed-panel" class="offcanvas-lg offcanvas-start" tabindex="-1"><div class="offcanvas-body">Panel</div></div></body></html>`,
			},
		})
		const viewport = { width: innerWidth, height: innerHeight }
		document.body.append(frame)
		await page.viewport(1280, 800)
		await waitForCondition('viewport at 1280', () => innerWidth === 1280)
		await waitForCondition(
			'framed sheet loaded',
			() =>
				frame.contentDocument?.readyState === 'complete' &&
				frame.contentDocument.getElementById('framed-panel') !== null,
			{ budget: 5000 },
		)
		const owner = requireValue(frame.contentWindow)
		const host = requireValue(frame.contentDocument?.getElementById('framed-panel'))
		const panel = createBootstrapOffcanvas(host)
		const phases: string[] = []
		owner.addEventListener('resize', () => phases.push(`${owner.innerWidth} ${panel.phase}`))
		try {
			const narrow = panel.isFixed()
			panel.show()
			await waitForCondition('framed drawer shown', () => panel.phase === 'shown')
			expect(host.ownerDocument.querySelector('.offcanvas-backdrop')).not.toBeNull()
			const resized = waitForEvent<readonly [Event]>((listener) => {
				owner.addEventListener('resize', listener, { once: true })
				return () => owner.removeEventListener('resize', listener)
			}, 'owning window resize')
			frame.width = '992'
			await resized
			// The engine's listener precedes the recorder, so the recorder reads the hide it started.
			expect({ narrow, phases }).toEqual({ narrow: true, phases: ['992 hiding'] })
			await waitForCondition('framed panel hidden', () => panel.phase === 'hidden')
			expect({ wide: panel.isFixed(), visible: panel.isShown() }).toEqual({
				wide: false,
				visible: false,
			})
			expect(owner.getComputedStyle(host).visibility).toBe('visible')
			await waitForCondition(
				'the framed backdrop leaves',
				() => host.ownerDocument.querySelector('.offcanvas-backdrop') === null,
			)
		} finally {
			panel.dispose()
			frame.remove()
			await page.viewport(viewport.width, viewport.height)
		}
	})

	it("reads the drawer presentation through the owning window's getComputedStyle and never the global one", async () => {
		const frame = build('iframe', {
			attributes: {
				title: 'Owning window',
				width: '390',
				height: '600',
				srcdoc: `<!doctype html><html><head><link rel="stylesheet" href="${new URL(sheetURL, location.href).href}"></head><body><div id="framed-panel" class="offcanvas-lg offcanvas-start" tabindex="-1"><div class="offcanvas-body">Panel</div></div></body></html>`,
			},
		})
		document.body.append(frame)
		await waitForCondition(
			'framed sheet loaded',
			() =>
				frame.contentDocument?.readyState === 'complete' &&
				frame.contentDocument.getElementById('framed-panel') !== null,
			{ budget: 5000 },
		)
		const owner = requireValue(frame.contentWindow)
		const host = requireValue(frame.contentDocument?.getElementById('framed-panel'))
		const panel = createBootstrapOffcanvas(host)
		const owned = createRecorder<readonly [Element]>()
		const global = createRecorder<readonly [Element]>()
		const realms = [
			{ realm: owner, recorder: owned },
			{ realm: window, recorder: global },
		]
		// Each realm keeps its own property, so the case restores the exact descriptor it found.
		const saved = realms.map(({ realm }) => ({
			realm,
			descriptor: Object.getOwnPropertyDescriptor(realm, 'getComputedStyle'),
		}))
		const before = realms.map(({ realm }) => realm.getComputedStyle)
		try {
			for (const { realm, recorder } of realms) {
				const original = realm.getComputedStyle
				Object.defineProperty(realm, 'getComputedStyle', {
					configurable: true,
					writable: true,
					value: (element: Element, pseudo?: string | null) => {
						recorder.handler(element)
						return original.call(realm, element, pseudo)
					},
				})
			}
			const modal = panel.isFixed()
			expect({
				modal,
				owner: owned.calls.map(([element]) => element === host),
				global: global.count,
			}).toEqual({ modal: true, owner: [true], global: 0 })
		} finally {
			for (const { realm, descriptor } of saved) {
				Reflect.deleteProperty(realm, 'getComputedStyle')
				Object.defineProperties(
					realm,
					descriptor === undefined ? {} : { getComputedStyle: descriptor },
				)
			}
			panel.dispose()
			frame.remove()
		}
		// Control: each realm's own getComputedStyle is back in place.
		expect(realms.map(({ realm }) => realm.getComputedStyle)).toEqual(before)
	})
})

describe('offcanvas', () => {
	it.each([false, true])(
		'exposes parent-owned offcanvas collaborators with backdrop=%s',
		async (enabled) => {
			const root = render(
				'<button>Outside</button><div class="offcanvas offcanvas-start" tabindex="-1"><button>Inside</button></div>',
			)
			document.body.append(root)
			const host = requireValue(root.querySelector<HTMLElement>('.offcanvas'))
			const outside = requireValue(root.querySelector('button'))
			const panel = createBootstrapOffcanvas(host, { backdrop: enabled })
			try {
				const backdrop = requireValue(panel.backdrop)
				const trap = requireValue(panel.trap)
				const lock = requireValue(panel.lock)
				expect(backdrop.element).toBeUndefined()
				expect(trap.isActive()).toBe(false)
				expect(lock.isActive()).toBe(false)
				panel.show()
				await waitForCondition('offcanvas collaborators activate', () => panel.phase === 'shown')
				expect(lock.isActive()).toBe(true)
				expect(document.body.style.overflow).toBe('hidden')
				expect(trap.isActive()).toBe(true)
				outside.focus()
				expect(host.contains(document.activeElement)).toBe(true)
				expect(backdrop.element?.classList.contains('offcanvas-backdrop')).toBe(
					enabled ? true : undefined,
				)
				expect(backdrop.element).toBe(root.querySelector('.offcanvas-backdrop') ?? undefined)
				panel.dispose()
				expect(panel.backdrop).toBe(backdrop)
				expect(panel.trap).toBe(trap)
				expect(panel.lock).toBe(lock)
				expect(backdrop.isDisposed()).toBe(true)
				expect(backdrop.element?.isConnected ?? false).toBe(false)
				expect(trap.isDisposed()).toBe(true)
				expect(lock.isDisposed()).toBe(true)
				expect(lock.isActive()).toBe(false)
				outside.focus()
				expect(document.activeElement).toBe(outside)
			} finally {
				panel.dispose()
				root.remove()
			}
		},
	)
	describe.each([false, true])('pending hide with fade: %s', (fade) => {
		it.each(['data API', 'show'])(
			'matches Bootstrap when %s reopens before hidden',
			async (via) => {
				const root = render(
					'<button id="opener" data-bs-toggle="offcanvas" data-bs-target="#panel">Open</button><div id="panel" class="offcanvas offcanvas-start" tabindex="-1"><button data-bs-dismiss="offcanvas">Close</button></div>',
				)
				const still = build('style', {
					text: '.offcanvas,.offcanvas-backdrop{transition:none!important}',
				})
				root.append(...(fade ? [] : [still]))
				const oracle = await createOracle({ plugin: 'Offcanvas', markup: root.innerHTML })
				const original = document.body.getAttribute('style')
				document.body.append(root)
				const scope = createVeneer(root, { plugins: [createBootstrapOffcanvasPlugin()] })
				const transcripts: Array<readonly TranscriptCheckpoint[]> = []
				try {
					for (const container of [oracle.root, root]) {
						const host = requireValue(container.querySelector<HTMLElement>('#panel'))
						const opener = requireValue(container.querySelector<HTMLElement>('#opener'))
						const events = createRecorder<readonly [Event]>()
						const checkpoints: TranscriptCheckpoint[] = []
						for (const name of [
							'show.bs.offcanvas',
							'shown.bs.offcanvas',
							'hide.bs.offcanvas',
							'hidden.bs.offcanvas',
						])
							host.addEventListener(name, events.handler)
						opener.click()
						await waitForCondition('initial show', () =>
							events.calls.some(([event]) => event.type === 'shown.bs.offcanvas'),
						)
						const component = container === root ? createBootstrapOffcanvas(host) : undefined
						const reopen =
							via === 'data API'
								? opener.click.bind(opener)
								: (component?.show.bind(component, opener) ??
									oracle.call.bind(oracle, host, 'show', [opener]))
						requireValue(host.querySelector<HTMLElement>('button')).click()
						reopen()
						for (const { label, keys } of [
							{ label: 'offcanvas:reopen', keys: [] },
							{ label: 'offcanvas:reopen-closed', keys: ['Escape'] },
						]) {
							for (const key of keys)
								host.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key }))
							// The window includes Bootstrap's 300 ms panel transition and its 5 ms fallback.
							await waitForDelay(400)
							checkpoints.push({
								label,
								results: [
									{
										path: '$',
										property: 'events',
										value: JSON.stringify(events.calls.map(([event]) => event.type)),
									},
									{ path: '$', property: 'class', value: host.className },
									{
										path: '$',
										property: 'aria-modal',
										value: String(host.getAttribute('aria-modal')),
									},
									{ path: '$', property: 'role', value: String(host.getAttribute('role')) },
									{
										path: '$',
										property: 'overflow',
										value: container.ownerDocument.body.style.overflow,
									},
									{
										path: '$',
										property: 'backdrops',
										value: String(container.querySelectorAll('.offcanvas-backdrop').length),
									},
								],
							})
						}
						transcripts.push(checkpoints)
						console.log(
							'F11b pending hide',
							JSON.stringify({
								fade,
								via,
								realm: container === oracle.root ? 'Bootstrap' : 'engine',
								checkpoints,
							}),
						)
					}
					const rows = ledger.rows.filter((row) => row.scenario === 'offcanvas:reopen')
					expect(
						ledger.compare(requireValue(transcripts[0]), requireValue(transcripts[1]), rows),
					).toEqual({ differences: [], unused: [] })
				} finally {
					scope.destroy()
					oracle.destroy()
					root.remove()
					document.body.setAttribute('style', original ?? '')
					document.body.toggleAttribute('style', original !== null)
				}
			},
		)
	})
	it('records a toggle beside an instance-less shown panel', async () => {
		const root = render(
			'<button id="opener" data-bs-toggle="offcanvas" data-bs-target="#target">Open</button><div id="target" class="offcanvas offcanvas-start" tabindex="-1">Target</div>',
		)
		const oracle = await createOracle({ plugin: 'Offcanvas', markup: root.innerHTML })
		const original = document.body.getAttribute('style')
		document.body.append(root)
		const scope = createVeneer(root, { plugins: [createBootstrapOffcanvasPlugin()] })
		const transcripts: Array<readonly TranscriptCheckpoint[]> = []
		try {
			for (const container of [oracle.root, root]) {
				const owner = container.ownerDocument
				const lifetime = new AbortController()
				const errors = createRecorder<readonly [string]>()
				const events = createRecorder<readonly [Event]>()
				const host = requireValue(container.querySelector<HTMLElement>('#target'))
				const panel = owner.createElement('div')
				panel.className = 'offcanvas show'
				container.prepend(panel)
				const stop = recordWindowErrors(requireValue(owner.defaultView), (event) =>
					errors.handler(event.message),
				)
				for (const name of [
					'show.bs.offcanvas',
					'shown.bs.offcanvas',
					'hide.bs.offcanvas',
					'hidden.bs.offcanvas',
				])
					host.addEventListener(name, events.handler, { signal: lifetime.signal })
				try {
					const click = new MouseEvent('click', { bubbles: true, cancelable: true })
					requireValue(container.querySelector('#opener')).dispatchEvent(click)
					await waitForDelay(400)
					transcripts.push([
						{
							label: 'offcanvas:instance-less',
							results: [
								{ path: '$', property: 'errors', value: String(errors.count) },
								{
									path: '$',
									property: 'events',
									value: JSON.stringify(events.calls.map(([event]) => event.type)),
								},
								{ path: '$', property: 'prevented', value: String(click.defaultPrevented) },
							],
						},
					])
					expect(container !== oracle.root || errors.calls[0]?.[0].includes('hide')).toBe(true)
				} finally {
					lifetime.abort()
					stop()
				}
			}
			const expected = requireValue(transcripts[0])
			const actual = requireValue(transcripts[1])
			const rows = ledger.rows.filter((row) => row.scenario === 'offcanvas:instance-less')
			expect(ledger.compare(expected, actual, rows)).toEqual({ differences: [], unused: [] })
			for (const row of rows) {
				expect(
					ledger.compare(
						expected,
						actual,
						rows.filter((candidate) => candidate !== row),
					).differences.length,
				).toBeGreaterThan(0)
				expect(
					ledger.compare(
						expected,
						actual,
						rows.map((candidate) =>
							candidate === row ? { ...candidate, engine: 'incorrect' } : candidate,
						),
					).differences.length,
				).toBeGreaterThan(0)
			}
		} finally {
			scope.destroy()
			oracle.destroy()
			root.remove()
			document.body.setAttribute('style', original ?? '')
			document.body.toggleAttribute('style', original !== null)
		}
	})
	it('keeps opener focus after a real reduced-motion backdrop press in both realms', async () => {
		const original = document.body.getAttribute('style')
		const root = render(
			'<main tabindex="-1"><button id="motion-opener" data-bs-toggle="offcanvas" data-bs-target="#motion-panel">Open</button><div id="motion-panel" class="offcanvas offcanvas-start" tabindex="-1">Panel</div></main>',
		)
		const oracle = await createOracle({ plugin: 'Offcanvas', markup: root.innerHTML })
		const scope = createVeneer(root, { plugins: [createBootstrapOffcanvasPlugin()] })
		try {
			await stagePane(800, 600)
			await sendProtocol('Emulation.setEmulatedMedia', {
				features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
			})
			oracle.frame.style.cssText = 'position:fixed;left:0;top:0;border:0'
			for (const container of [oracle.root, root]) {
				const owner = container.ownerDocument
				const opener = requireValue(container.querySelector<HTMLElement>('#motion-opener'))
				const host = requireValue(container.querySelector<HTMLElement>('#motion-panel'))
				const shown = createRecorder<readonly [Event]>()
				const hidden = createRecorder<readonly [Event]>()
				host.addEventListener('shown.bs.offcanvas', shown.handler)
				host.addEventListener('hidden.bs.offcanvas', hidden.handler)
				opener.focus()
				opener.click()
				await waitForCondition('reduced-motion panel shown', () => shown.count === 1)
				expect(owner.defaultView?.matchMedia('(prefers-reduced-motion: reduce)').matches).toBe(true)
				expect(getComputedStyle(host).transitionDuration).toBe('0s')
				expect(host.getAnimations()).toEqual([])
				const backdrop = requireValue(container.querySelector('.offcanvas-backdrop'))
				const pressed = createRecorder<readonly [Event]>()
				backdrop.addEventListener('mousedown', pressed.handler)
				expect(owner.elementFromPoint(700, 300)).toBe(backdrop)
				await sendProtocol('Input.dispatchMouseEvent', {
					type: 'mousePressed',
					x: 700,
					y: 300,
					button: 'left',
					clickCount: 1,
				})
				await sendProtocol('Input.dispatchMouseEvent', {
					type: 'mouseReleased',
					x: 700,
					y: 300,
					button: 'left',
					clickCount: 1,
				})
				await waitForCondition('reduced-motion panel hidden', () => hidden.count === 1)
				await waitForFrame()
				expect(pressed.calls.map(([event]) => event.isTrusted)).toEqual([true])
				expect(owner.activeElement).toBe(opener)
				oracle.destroy()
			}
		} finally {
			await sendProtocol('Input.dispatchMouseEvent', {
				type: 'mouseReleased',
				x: -1,
				y: -1,
				button: 'left',
				clickCount: 1,
			})
			await sendProtocol('Input.dispatchMouseEvent', { type: 'mouseMoved', x: -1, y: -1 })
			scope.destroy()
			oracle.destroy()
			root.remove()
			document.body.setAttribute('style', original ?? '')
			document.body.toggleAttribute('style', original !== null)
			await sendProtocol('Emulation.setEmulatedMedia', { features: [] })
			await releasePane()
		}
	})

	it.each([false, true])(
		'keeps the newer modal trap when the older offcanvas releases, modal first %s',
		async (reverse) => {
			const fixture = buildOverlayHolds()
			const oracle = await createOracle({ plugin: 'Offcanvas', markup: fixture.markup })
			document.body.append(fixture.element)
			const original = document.body.getAttribute('style')
			const originalClass = document.body.getAttribute('class')
			const offcanvas = createBootstrapOffcanvas(
				requireValue(fixture.element.querySelector<HTMLElement>('#hold-offcanvas')),
			)
			const modal = createBootstrapModal(
				requireValue(fixture.element.querySelector<HTMLElement>('#hold-modal')),
			)
			const expectedOffcanvas = oracle.construct(
				requireValue(oracle.root.querySelector('#hold-offcanvas')),
				'Offcanvas',
			)
			const expectedModal = oracle.construct(
				requireValue(oracle.root.querySelector('#hold-modal')),
				'Modal',
			)
			try {
				const expected = await readOverlayHolds(
					requireValue(oracle.root.querySelector<HTMLElement>('#hold-overlays')),
					(family, method) => (family === 'modal' ? expectedModal : expectedOffcanvas).call(method),
					reverse,
				)
				const actual = await readOverlayHolds(
					fixture.element,
					(family, method) => (family === 'modal' ? modal : offcanvas)[method](),
					reverse,
				)
				const rows = ledger.rows.filter(
					(row) =>
						row.scenario.startsWith('trap-owner') &&
						row.scenario.includes(reverse ? 'modal-first' : 'offcanvas-first'),
				)
				expect(ledger.compare(expected, actual, rows)).toEqual({ differences: [], unused: [] })
				expect(actual[2]?.results.find((reading) => reading.property === 'trap')?.value).toBe(
					reverse ? 'hold-opener' : 'hold-inside',
				)
				expect(actual[3]?.results.find((reading) => reading.property === 'trap')?.value).toBe(
					'hold-outside',
				)
			} finally {
				modal.dispose()
				offcanvas.dispose()
				oracle.destroy()
				fixture.element.remove()
				document.body.setAttribute('style', original ?? '')
				document.body.toggleAttribute('style', original !== null)
				document.body.setAttribute('class', originalClass ?? '')
				document.body.toggleAttribute('class', originalClass !== null)
			}
		},
	)
	it.each<
		readonly [
			name: string,
			execute: (scope: VeneerInterface, component: BootstrapOffcanvasInterface) => void,
		]
	>([
		['its own teardown', (_scope, component) => component.dispose()],
		['the end of its scope', (scope) => scope.destroy()],
	])(
		'leaves no listener of a panel its toggler opened on the host after %s',
		async (_name, execute) => {
			const names = ['show', 'shown', 'hide', 'hidden', 'hidePrevented'].map(
				(name) => `${name}.bs.offcanvas`,
			)
			const body = new VeneerHold()
			body.attributes.acquire(document.body, 'style')
			const root = render(
				'<button data-bs-toggle="offcanvas" data-bs-target="#listener-panel">Open</button><div id="listener-panel" class="offcanvas" tabindex="-1">Panel</div>',
			)
			const scope = createVeneer(root, { plugins: createBootstrapPlugins() })
			const host = requireValue(root.querySelector<HTMLElement>('#listener-panel'))
			try {
				requireValue(root.querySelector('button')).click()
				const component = createBootstrapOffcanvas(host)
				await waitForCondition('offcanvas open', () => component.phase === 'shown')
				expect(await readEventListeners(host, names)).toStrictEqual([0, 0, 0, 1, 0])
				execute(scope, component)
				expect(await readEventListeners(host, [...names, 'keydown'])).toStrictEqual([
					0, 0, 0, 0, 0, 0,
				])
			} finally {
				scope.destroy()
				root.remove()
				body.release()
			}
		},
	)

	it('focuses no opener on a completion event after the panel is disposed', async () => {
		const originalClass = document.body.getAttribute('class')
		const originalStyle = document.body.getAttribute('style')
		const root = render(
			'<section><button data-bs-toggle="offcanvas" data-bs-target="#focus-panel">Open</button><button id="outside">Outside</button><div id="focus-panel" class="offcanvas" tabindex="-1"><div class="modal-dialog"><div class="modal-content">Panel</div></div></div></section>',
		)
		document.body.append(root)
		const scope = createVeneer(root, { plugins: createBootstrapPlugins() })
		const opener = requireValue(root.querySelector<HTMLElement>('[data-bs-toggle]'))
		const outside = requireValue(root.querySelector<HTMLElement>('#outside'))
		const host = requireValue(root.querySelector<HTMLElement>('#focus-panel'))
		try {
			opener.click()
			const component = createBootstrapOffcanvas(host)
			await waitForCondition('offcanvas open', () => component.phase === 'shown')
			component.dispose()
			outside.focus()
			host.dispatchEvent(new Event('unrelated.bs.offcanvas'))
			expect(document.activeElement).toBe(outside)
			host.dispatchEvent(new Event('hidden.bs.offcanvas'))
			expect(document.activeElement).toBe(outside)
			host.dispatchEvent(new Event('hidden.bs.offcanvas'))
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

	const OPEN: OracleStep = {
		action: 'call',
		selector: '#offcanvas',
		method: 'open',
		until: 'shown.bs.offcanvas',
	}
	const HIDE: OracleStep = {
		action: 'call',
		selector: '#offcanvas',
		method: 'hide',
		until: 'hidden.bs.offcanvas',
	}
	const BOOT: OracleStep = { ...OPEN, method: 'boot' }
	const PRESS: OracleStep = { action: 'click', selector: '#opener', until: 'shown.bs.offcanvas' }
	const FOCUS: OracleStep = { action: 'focus', selector: '#opener' }
	const DISPOSE: OracleStep = { action: 'call', selector: '#offcanvas', method: 'dispose' }
	const ESCAPE: OracleStep = {
		action: 'key',
		selector: '#offcanvas',
		key: 'Escape',
		until: 'hidden.bs.offcanvas',
	}
	const BACKDROP: OracleStep = {
		action: 'click',
		selector: '.offcanvas-backdrop',
		until: 'hidden.bs.offcanvas',
	}
	it.each([
		{ name: 'data API', steps: [PRESS, { ...BACKDROP, selector: '.btn-close' }] },
		{ name: 'methods', steps: [OPEN, HIDE] },
		{
			name: 'scroll with backdrop',
			attributes: { 'data-bs-scroll': 'true' },
			steps: [OPEN, FOCUS, HIDE],
		},
		{
			name: 'scroll without backdrop',
			attributes: { 'data-bs-scroll': 'true', 'data-bs-backdrop': 'false' },
			steps: [OPEN, FOCUS, HIDE],
		},
		{
			name: 'lock without backdrop',
			attributes: { 'data-bs-backdrop': 'false' },
			steps: [OPEN, FOCUS, HIDE],
		},
		{
			name: 'static backdrop',
			attributes: { 'data-bs-backdrop': 'static' },
			steps: [OPEN, { ...BACKDROP, until: 'hidePrevented.bs.offcanvas' }, HIDE],
		},
		{
			name: 'static Escape',
			attributes: { 'data-bs-backdrop': 'static' },
			steps: [OPEN, ESCAPE],
		},
		{
			name: 'never shown',
			steps: [{ action: 'call' as const, selector: '#offcanvas', method: 'hide' }],
		},
		{ name: 'reopen focus', steps: [OPEN, HIDE, FOCUS, OPEN, FOCUS, HIDE] },
		{ name: 'checkbox trigger', steps: [PRESS, HIDE] },
		{
			name: 'Escape refused',
			attributes: { 'data-bs-keyboard': 'false' },
			steps: [OPEN, { ...ESCAPE, until: 'hidePrevented.bs.offcanvas' }, HIDE],
		},
		{ name: 'Escape', steps: [OPEN, ESCAPE] },
		{ name: 'backdrop', steps: [OPEN, BACKDROP] },
		{
			name: 'show veto',
			prevented: ['show.bs.offcanvas'],
			steps: [{ action: 'call' as const, selector: '#offcanvas', method: 'open' }],
		},
		{
			name: 'hide veto',
			prevented: ['hide.bs.offcanvas'],
			steps: [OPEN, { action: 'call' as const, selector: '#offcanvas', method: 'hide' }],
		},
		{ name: 'overlap', steps: [{ ...HIDE, method: 'overlap' }] },
		{
			name: 'responsive',
			steps: [
				OPEN,
				{ action: 'resize' as const, arguments: [1200, 896], until: 'hidden.bs.offcanvas' },
				FOCUS,
			],
		},
		// The boot step of a load scenario creates the scope, so no scope exists before it.
		{ name: 'load open', scopes: [], steps: [BOOT, HIDE] },
		{ name: 'load dialog', scopes: [], steps: [BOOT, HIDE] },
		{
			name: 'transition none',
			sheet: '.offcanvas,.offcanvas-backdrop{transition:none!important}',
			steps: [OPEN, HIDE],
		},
		{
			name: 'destroy closing',
			steps: [OPEN, { action: 'call' as const, selector: '#offcanvas', method: 'hide' }, DISPOSE],
		},
		// A settled panel is hidden through its own transition before the hidden scenario destroys it; the shown scenario destroys it open.
		{ name: 'destroy hidden', steps: [OPEN, HIDE, DISPOSE] },
		{ name: 'destroy shown', steps: [OPEN, DISPOSE] },
	])('matches Bootstrap for $name', async (variant) => {
		const { name: scenario, prevented = [], scopes = [document], steps } = variant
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
		const opener = build(scenario === 'checkbox trigger' ? 'input' : 'button', {
			attributes: {
				id: 'opener',
				'data-bs-toggle': 'offcanvas',
				'data-bs-target': '#offcanvas',
				...(scenario === 'checkbox trigger' ? { type: 'checkbox' } : {}),
			},
			text: 'Open',
		})
		for (const [name, value] of Object.entries(variant.attributes ?? {}))
			element.setAttribute(name, value)
		const style = build('style', { text: variant.sheet ?? '' })
		const oracle = await createOracle({
			plugin: 'Offcanvas',
			markup: opener.outerHTML + parent.outerHTML + style.outerHTML,
		})
		const viewport = { width: innerWidth, height: innerHeight }
		try {
			const target = requireValue(oracle.root.querySelector('#offcanvas'))
			for (const type of prevented)
				for (const host of [target, element])
					host.addEventListener(type, (event) => event.preventDefault())
			const expected = await runSteps(
				{
					...oracle,
					call(host, method) {
						if (method === 'boot') {
							host.classList.add('show')
							if (scenario === 'load dialog') {
								host.setAttribute('aria-modal', 'true')
								host.setAttribute('role', 'dialog')
							}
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
			for (const scope of scopes) createVeneer(scope, { plugins: createBootstrapPlugins() })
			try {
				const actual = await runSteps(
					{
						root: document.body,
						resize: (width, height) => page.viewport(width, height),
						call(host, method) {
							if (method === 'boot') {
								host.classList.add('show')
								if (scenario === 'load dialog') {
									host.setAttribute('aria-modal', 'true')
									host.setAttribute('role', 'dialog')
								}
								createVeneer(document, { plugins: createBootstrapPlugins() })
								return
							}
							const panel = createBootstrapOffcanvas(
								requireValue(host instanceof HTMLElement ? host : undefined),
							)
							if (method === 'open' || method === 'overlap') {
								panel.show(opener)
								if (method === 'overlap') panel.hide()
							} else if (method === 'dispose') panel.dispose()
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

				const departures = ledger.rows
					.filter((row) => row.scenario.startsWith('offcanvas'))
					.filter((row) => row.scenario.startsWith(`offcanvas:${scenario}:`))
				expect(ledger.compare(expected, actual, departures)).toEqual({
					differences: [],
					unused: [],
				})
				expect(
					ledger.compare(
						actual,
						expected,
						departures.map((row) => ({ ...row, bootstrap: row.engine, engine: row.bootstrap })),
					),
				).toEqual({ differences: [], unused: [] })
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
								candidate === row ? { ...candidate, bootstrap: 'incorrect' } : candidate,
							),
						).differences.length,
					).toBeGreaterThan(0)
				}
				const checkpoint = requireValue(actual[0])
				const reading = requireValue(
					checkpoint.results.find(
						(candidate) =>
							candidate.property === (scenario === 'never shown' ? 'class' : 'events[0].name'),
					),
				)
				expect(
					ledger.compare(
						expected,
						[
							{
								...checkpoint,
								results: checkpoint.results.map((candidate) =>
									candidate === reading ? { ...candidate, value: 'incorrect' } : candidate,
								),
							},
							...actual.slice(1),
						],
						departures,
					).differences.length,
				).toBeGreaterThan(0)
				expect(scenario !== 'data API' || document.activeElement === opener).toBe(true)
				expect(
					scenario === 'never shown' &&
						checkpoint.results.some((candidate) => candidate.property.startsWith('events[')),
				).toBe(false)
				expect(
					scenario !== 'checkbox trigger' ||
						checkpoint.results.some(
							(candidate) => candidate.property === 'checked' && candidate.value === 'true',
						),
				).toBe(true)
				expect(scenario !== 'responsive' || document.activeElement === opener).toBe(true)
				expect(scenario !== 'responsive' || getComputedStyle(element).position === 'static').toBe(
					true,
				)
			} finally {
				for (const host of parent.querySelectorAll<HTMLElement>('.offcanvas'))
					new VeneerRegistry(document).component(createBootstrapOffcanvasPlugin(), host)?.dispose()
				createVeneer(document, { plugins: createBootstrapPlugins() }).destroy()
				opener.remove()
				parent.remove()
				style.remove()
				document.body.append(contents)
				document.body.setAttribute('style', original ?? '')
				document.body.toggleAttribute('style', original !== null)
			}
		} finally {
			oracle.destroy()
			await page.viewport(viewport.width, viewport.height)
		}
	})

	it.each([false, true])(
		'aborts closing work and releases hooks, registry, backdrop, and the lock within a bounded no-hidden-event window, reduced motion: %s',
		async (reduced) => {
			const element = build('div', {
				classes: 'offcanvas offcanvas-start',
				attributes: { tabindex: '-1' },
			})
			document.body.append(element)
			const close = createRecorder<readonly [Event]>()
			element.addEventListener('hidden.bs.offcanvas', close.handler)
			const engine = createVeneer(document, { plugins: createBootstrapPlugins() })
			const panel = createBootstrapOffcanvas(element, { on: { hidden: close.handler } })
			try {
				await sendProtocol('Emulation.setEmulatedMedia', {
					features: [
						{ name: 'prefers-reduced-motion', value: reduced ? 'reduce' : 'no-preference' },
					],
				})
				const opened = waitForEvent<readonly [Event]>((listener) => {
					element.addEventListener('shown.bs.offcanvas', listener, { once: true })
					return () => element.removeEventListener('shown.bs.offcanvas', listener)
				}, 'panel opened')
				panel.show()
				await opened
				panel.hide()
				expect(panel.isShown()).toBe(false)
				expect(panel.phase).toBe('hiding')
				panel.dispose()
				await waitForCondition('panel animations settled', () =>
					element.getAnimations().every((animation) => animation.playState === 'finished'),
				)
				await waitForDelay(400)
				expect(close.count).toBe(0)
				expect(panel.isDisposed()).toBe(true)
				expect(panel.phase).toBe('hidden')
				expect(document.querySelector('.offcanvas-backdrop')).toBeNull()
				expect(document.body.style.overflow).not.toBe('hidden')
				expect(createBootstrapOffcanvas(element)).not.toBe(panel)
				new VeneerRegistry(document).component(createBootstrapOffcanvasPlugin(), element)?.dispose()
				panel.show()
				panel.hide()
				panel.toggle()
				panel.dispose()
				expect(element.hasAttribute('aria-modal')).toBe(false)
			} finally {
				engine.destroy()
				element.remove()
				await sendProtocol('Emulation.setEmulatedMedia', { features: [] })
			}
		},
	)

	it('leaves a shown modal its focus trap when a closing panel completes the show it superseded', async () => {
		const fixture = buildOverlayHolds()
		document.body.append(fixture.element)
		const original = document.body.getAttribute('style')
		const originalClass = document.body.getAttribute('class')
		const panel = createBootstrapOffcanvas(
			requireValue(fixture.element.querySelector<HTMLElement>('#hold-offcanvas')),
		)
		const modal = createBootstrapModal(
			requireValue(fixture.element.querySelector<HTMLElement>('#hold-modal')),
		)
		try {
			panel.show()
			panel.hide()
			modal.show()
			await waitForCondition('modal shown', () => modal.phase === 'shown')
			await waitForCondition('panel hidden', () => panel.phase === 'hidden')
			expect(panel.trap.isActive()).toBe(false)
			expect(modal.trap.isActive()).toBe(true)
			expect(modal.element.contains(document.activeElement)).toBe(true)
		} finally {
			modal.dispose()
			panel.dispose()
			fixture.element.remove()
			document.body.setAttribute('style', original ?? '')
			document.body.toggleAttribute('style', original !== null)
			document.body.setAttribute('class', originalClass ?? '')
			document.body.toggleAttribute('class', originalClass !== null)
		}
	})

	it('adds no show class and emits no shown event when a focusin listener destroys the panel as its trap activates', async () => {
		const host = build('div', {
			classes: 'offcanvas offcanvas-start',
			attributes: { tabindex: '-1' },
		})
		document.body.append(host)
		const original = document.body.getAttribute('style')
		const panel = createBootstrapOffcanvas(host)
		const opens = createRecorder<readonly [Event]>()
		host.addEventListener('shown.bs.offcanvas', opens.handler)
		host.addEventListener('focusin', () => panel.dispose(), { once: true })
		try {
			panel.show()
			await waitForCondition('the listener destroys the panel', () => panel.isDisposed())
			expect.soft(host.className).toBe('offcanvas offcanvas-start')
			expect.soft(opens.count).toBe(0)
		} finally {
			panel.dispose()
			host.remove()
			document.body.setAttribute('style', original ?? '')
			document.body.toggleAttribute('style', original !== null)
		}
	})

	it('leaves the page free when a focus listener hides the panel as its trap activates', async () => {
		const root = render(
			'<section><div class="offcanvas offcanvas-start" tabindex="-1"><button>Inside</button></div><button id="outside">Outside</button></section>',
		)
		const original = document.body.getAttribute('style')
		const host = requireValue(root.querySelector<HTMLElement>('.offcanvas'))
		const outside = requireValue(root.querySelector<HTMLElement>('#outside'))
		const oracle = await createOracle({ plugin: 'Offcanvas', markup: root.innerHTML })
		const panel = createBootstrapOffcanvas(host)
		const transcripts: Array<readonly string[]> = []
		try {
			for (const container of [oracle.root, root]) {
				const surface = requireValue(container.querySelector<HTMLElement>('.offcanvas'))
				const hide =
					container === root ? panel.hide.bind(panel) : oracle.call.bind(oracle, surface, 'hide')
				const show =
					container === root ? panel.show.bind(panel) : oracle.call.bind(oracle, surface, 'show')
				const events = createRecorder<readonly [string]>()
				for (const name of ['show', 'shown', 'hide', 'hidden'])
					surface.addEventListener(`${name}.bs.offcanvas`, () => events.handler(name))
				surface.addEventListener('focus', () => hide(), { once: true })
				show()
				await waitForCondition('the panel closes', () =>
					events.calls.some(([name]) => name === 'hidden'),
				)
				transcripts.push(events.calls.map(([name]) => name))
			}
			expect(transcripts[1]).toEqual(transcripts[0])
			expect(panel.trap.isActive()).toBe(false)
			outside.focus()
			expect(document.activeElement).toBe(outside)
			panel.show()
			await waitForCondition('panel shown again', () => panel.phase === 'shown')
			expect(document.activeElement).toBe(host)
			expect(panel.trap.isActive()).toBe(true)
		} finally {
			panel.dispose()
			oracle.destroy()
			root.remove()
			document.body.setAttribute('style', original ?? '')
			document.body.toggleAttribute('style', original !== null)
		}
	})

	it('hides a responsive panel that reopened before its hide completed when its window widens', async () => {
		const host = build('div', {
			classes: 'offcanvas-lg offcanvas-start',
			attributes: { tabindex: '-1' },
		})
		document.body.append(host)
		const original = document.body.getAttribute('style')
		const viewport = { width: innerWidth, height: innerHeight }
		const hidden = createRecorder<readonly [Event]>()
		host.addEventListener('hidden.bs.offcanvas', hidden.handler)
		await page.viewport(390, 800)
		await waitForCondition('viewport at 390', () => innerWidth === 390)
		const panel = createBootstrapOffcanvas(host)
		try {
			panel.show()
			await waitForCondition('panel shown', () => panel.phase === 'shown')
			panel.hide()
			panel.show()
			await waitForCondition(
				'the panel reopens after the hide it superseded',
				() => hidden.count === 1 && panel.phase === 'shown',
			)
			expect(host.getAttribute('aria-modal')).toBe('true')
			expect(host.getAttribute('role')).toBe('dialog')
			await page.viewport(1280, 800)
			await waitForCondition('widened panel hides', () => panel.phase === 'hidden')
			expect(panel.lock.isActive()).toBe(false)
			expect(host.hasAttribute('aria-modal')).toBe(false)
			expect(host.hasAttribute('role')).toBe(false)
		} finally {
			panel.dispose()
			host.remove()
			document.body.setAttribute('style', original ?? '')
			document.body.toggleAttribute('style', original !== null)
			await page.viewport(viewport.width, viewport.height)
		}
	})

	it('leaves no hiding class when a focusout listener destroys the panel as hide blurs it', async () => {
		const host = build('div', {
			classes: 'offcanvas offcanvas-start',
			attributes: { tabindex: '-1' },
		})
		document.body.append(host)
		const original = document.body.getAttribute('style')
		const panel = createBootstrapOffcanvas(host)
		try {
			panel.show()
			await waitForCondition('panel shown', () => panel.phase === 'shown')
			expect(document.activeElement).toBe(host)
			host.addEventListener('focusout', () => panel.dispose(), { once: true })
			panel.hide()
			expect(panel.isDisposed()).toBe(true)
			expect(host.className).toBe('offcanvas offcanvas-start')
		} finally {
			panel.dispose()
			host.remove()
			document.body.setAttribute('style', original ?? '')
			document.body.toggleAttribute('style', original !== null)
		}
	})

	it('reports hiding until the newest hide completes after a reopen in the same task', async () => {
		const host = build('div', {
			classes: 'offcanvas offcanvas-start',
			attributes: { tabindex: '-1' },
		})
		document.body.append(host)
		const original = document.body.getAttribute('style')
		const panel = createBootstrapOffcanvas(host)
		const phases = createRecorder<readonly [string]>()
		host.addEventListener('hidden.bs.offcanvas', () => phases.handler(panel.phase))
		try {
			panel.show()
			await waitForCondition('panel shown', () => panel.phase === 'shown')
			panel.hide()
			panel.show()
			panel.hide()
			await waitForCondition('both hides complete', () => phases.count === 2)
			expect(phases.calls).toEqual([['hiding'], ['hidden']])
			expect(panel.lock.isActive()).toBe(false)
			expect(host.className).toBe('offcanvas offcanvas-start')
		} finally {
			panel.dispose()
			host.remove()
			document.body.setAttribute('style', original ?? '')
			document.body.toggleAttribute('style', original !== null)
		}
	})

	it('keeps a responsive panel closed when its window widens before the panel finishes opening', async () => {
		const host = build('div', {
			classes: 'offcanvas-lg offcanvas-start',
			attributes: { tabindex: '-1', style: '--bs-offcanvas-transition:transform 1s linear' },
		})
		document.body.append(host)
		const original = document.body.getAttribute('style')
		const viewport = { width: innerWidth, height: innerHeight }
		const events = createRecorder<readonly [string]>()
		for (const name of ['show', 'shown', 'hide', 'hidden'])
			host.addEventListener(`${name}.bs.offcanvas`, () => events.handler(name))
		await page.viewport(390, 800)
		await waitForCondition('viewport at 390', () => innerWidth === 390)
		const panel = createBootstrapOffcanvas(host)
		try {
			panel.show()
			await waitForFrame()
			await page.viewport(1280, 800)
			await waitForCondition('widened panel hides', () =>
				events.calls.some(([name]) => name === 'hidden'),
			)
			expect(host.getAnimations().length).toBeGreaterThan(0)
			await waitForCondition('opening transition ends', () => host.getAnimations().length === 0)
			await waitForFrame()
			expect(panel.phase).toBe('hidden')
			expect(host.className).toBe('offcanvas-lg offcanvas-start')
			expect(events.calls).toEqual([['show'], ['hide'], ['hidden']])
			await page.viewport(390, 800)
			await waitForCondition('viewport at 390 again', () => innerWidth === 390)
			expect(getComputedStyle(host).visibility).toBe('hidden')
		} finally {
			panel.dispose()
			host.remove()
			document.body.setAttribute('style', original ?? '')
			document.body.toggleAttribute('style', original !== null)
			await page.viewport(viewport.width, viewport.height)
		}
	})

	it('keeps a reopened panel shown when the hide it superseded completes last', async () => {
		const root = render(
			'<div><div class="offcanvas offcanvas-start" tabindex="-1">Panel</div></div>',
		)
		document.body.append(root)
		const original = document.body.getAttribute('style')
		const host = requireValue(root.querySelector<HTMLElement>('.offcanvas'))
		const panel = createBootstrapOffcanvas(host)
		try {
			panel.show()
			await waitForCondition('panel shown', () => panel.phase === 'shown')
			root.style.display = 'none'
			panel.hide()
			host.style.transitionDuration = '0s'
			panel.show()
			root.style.display = ''
			await waitForCondition('panel shown again', () => panel.phase === 'shown')
			await waitForDelay(350)
			expect(panel.phase).toBe('shown')
			expect(host.className).toBe('offcanvas offcanvas-start show')
			expect(host.getAttribute('aria-modal')).toBe('true')
			expect(getComputedStyle(host).visibility).toBe('visible')
		} finally {
			panel.dispose()
			root.remove()
			document.body.setAttribute('style', original ?? '')
			document.body.toggleAttribute('style', original !== null)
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
		const engine = createVeneer(document, { plugins: createBootstrapPlugins() })
		const earlier = createBootstrapOffcanvas(first)
		const later = createBootstrapOffcanvas(second)
		try {
			earlier.show()
			await waitForCondition('earlier panel shown', () => earlier.phase === 'shown')
			trigger.click()
			await waitForCondition(
				'panel handoff',
				() => earlier.phase === 'hidden' && later.phase === 'shown',
			)
			expect(earlier.isShown()).toBe(false)
			expect(later.isShown()).toBe(true)
			expect(document.body.style.overflow).toBe('hidden')
			later.hide()
			await waitForCondition('final panel hidden', () => later.phase === 'hidden')
			expect(document.body.style.overflow).not.toBe('hidden')
		} finally {
			earlier.dispose()
			later.dispose()
			engine.destroy()
			first.remove()
			second.remove()
		}
	})
	it('replaces a markup-built lifetime with explicit hooks and keeps the configured lifetime', () => {
		const root = render(
			'<button data-bs-toggle="offcanvas" data-bs-target="#configured">Open</button><div id="configured" class="offcanvas offcanvas-start" tabindex="-1">Panel</div>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLElement>('#configured'))

		const scope = createVeneer(document, { plugins: createBootstrapPlugins() })
		const first = createRecorder<readonly [Event]>()
		const second = createRecorder<readonly [Event]>()
		try {
			requireValue(root.querySelector<HTMLElement>('button')).click()
			const automatic = createBootstrapOffcanvas(host)
			const configured = createBootstrapOffcanvas(host, { on: { shown: first.handler } })
			expect(automatic.isDisposed()).toBe(true)
			expect(configured).not.toBe(automatic)
			expect(createBootstrapOffcanvas(host, { on: { shown: second.handler } })).toBe(configured)
			host.dispatchEvent(new Event('shown.bs.offcanvas'))
			expect(first.count).toBe(1)
			expect(second.count).toBe(0)
		} finally {
			new VeneerRegistry(document).component(createBootstrapOffcanvasPlugin(), host)?.dispose()
			scope.destroy()
			root.remove()
		}
	})

	it('answers a close request of the browser from show to hide, and refuses it with a static backdrop as with keyboard off', () => {
		const root = render('<div class="offcanvas offcanvas-end" tabindex="-1">Panel</div>')
		const host = requireValue(root.querySelector<HTMLElement>('.offcanvas'))
		const refusals = createRecorder<readonly [Event]>()
		host.addEventListener('hidePrevented.bs.offcanvas', refusals.handler)
		try {
			for (const [options, closed] of [
				[{ keyboard: false }, false],
				[{ backdrop: 'static' }, false],
				[{ keyboard: true }, true],
			] as const) {
				const panel = createBootstrapOffcanvas(host, options)
				expect([panel.closer.isActive(), panel.closer.watcher]).toStrictEqual([false, undefined])
				panel.show()
				expect(panel.closer.isActive()).toBe(true)
				requireValue(panel.closer.watcher).requestClose()
				expect([panel.isShown(), panel.closer.isActive()]).toStrictEqual([!closed, !closed])
				panel.dispose()
				expect([panel.closer.isActive(), panel.closer.isDisposed()]).toStrictEqual([false, true])
			}
			expect(refusals.count).toBe(2)
		} finally {
			createBootstrapOffcanvas(host).dispose()
			root.remove()
		}
	})

	it('consumes every selected departure', () => {
		expect(ledger.unused).toEqual([])
		expect(ledger.unproven).toEqual([])
	})

	it('routes a class-selector target to only the first host', async () => {
		expect(await readTargetEvents('offcanvas')).toEqual({ bootstrap: 1, engine: 1 })
	})
})

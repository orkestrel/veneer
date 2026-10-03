import type { OracleStep, TranscriptCheckpoint } from '../../setupBrowser.js'
import {
	createBootstrapPlugins,
	createDropdownPlugin,
	Registry,
	createDropdown,
	createVeneer,
	createTooltip,
} from '@src/browser'
import { createRecorder, requireValue, waitForDelay } from '@orkestrel/test'
import { isVeneerError } from '@src/core'
import { createPointerEvent, waitForFrame, render } from '@orkestrel/test/browser'
import { describe, expect, it } from 'vitest'
import { cdp, page } from 'vitest/browser'
import { readDepartures } from '../../setup.js'
import {
	DepartureLedger,
	buildDropdown,
	createOracle,
	recordTranscript,
	runSteps,
} from '../../setupBrowser.js'
import guide from '../../../guides/veneer.md?raw'
import 'bootstrap/dist/css/bootstrap.css'

describe('Dropdown oracle', () => {
	it('opens under touch emulation in a fresh frame, as Bootstrap does', async () => {
		await cdp().send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 })
		const markup =
			'<section><div class="dropdown"><button data-bs-toggle="dropdown">Menu</button><div class="dropdown-menu">Menu</div></div></section>'
		const native = await createOracle({ plugin: 'Dropdown', markup })
		const oracle = await createOracle({ plugin: 'Dropdown', markup })
		const toggle = requireValue(native.root.querySelector<HTMLElement>('[data-bs-toggle]'))
		const dropdown = createDropdown(toggle)
		const expected = oracle.construct(
			requireValue(oracle.root.querySelector('[data-bs-toggle]')),
			'Dropdown',
		)
		try {
			expect('ontouchstart' in native.document.documentElement).toBe(true)
			expect('ontouchstart' in oracle.document.documentElement).toBe(true)
			expected.call('show')
			dropdown.show()
			expect([
				toggle.getAttribute('aria-expanded'),
				native.root.querySelector('.dropdown-menu')?.classList.contains('show'),
			]).toEqual([
				oracle.root.querySelector('[data-bs-toggle]')?.getAttribute('aria-expanded'),
				oracle.root.querySelector('.dropdown-menu')?.classList.contains('show'),
			])
			expect(toggle.getAttribute('aria-expanded')).toBe('true')
		} finally {
			dropdown.destroy()
			oracle.destroy()
			native.destroy()
			await cdp().send('Emulation.setTouchEmulationEnabled', { enabled: false })
		}
	})

	it('retains the tooltip anchor when a shared dropdown toggle closes', () => {
		const fixture = buildDropdown()
		fixture.toggle.setAttribute('title', 'Hint')
		document.body.append(fixture.element)
		const dropdown = createDropdown(fixture.toggle)
		const tooltip = createTooltip(fixture.toggle, { animation: false })
		try {
			dropdown.show()
			tooltip.show()
			const tooltipAnchor = requireValue(tooltip.panel).style.getPropertyValue('position-anchor')
			const menuAnchor = fixture.menu.style.getPropertyValue('position-anchor')
			expect(fixture.toggle.style.getPropertyValue('anchor-name').split(/,\s*/u)).toEqual([
				menuAnchor,
				tooltipAnchor,
			])
			dropdown.destroy()
			expect(fixture.toggle.style.getPropertyValue('anchor-name')).toBe(tooltipAnchor)
			expect(tooltip.visible).toBe(true)
			tooltip.destroy()
			expect(fixture.toggle.style.getPropertyValue('anchor-name')).toBe('')
		} finally {
			dropdown.destroy()
			tooltip.destroy()
			fixture.element.remove()
		}
	})
	it('records direction changes after module evaluation for dropdown placement', async () => {
		const viewport = { width: innerWidth, height: innerHeight }
		await page.viewport(1000, 800)
		const fixture = buildDropdown()
		fixture.element.className = 'dropstart'
		fixture.element.style.cssText = 'position:fixed;left:300px;top:300px;width:180px'
		const oracle = await createOracle({ plugin: 'Dropdown', markup: fixture.markup, frame: {} })
		const expectedRoot = requireValue(oracle.root.querySelector<HTMLElement>('.dropdown'))
		expectedRoot.className = 'dropstart'
		expectedRoot.style.cssText = fixture.element.style.cssText
		const direction = document.documentElement.getAttribute('dir')
		document.documentElement.dir = 'ltr'
		document.body.append(fixture.element)
		const dropdown = createDropdown(fixture.toggle)
		const handle = oracle.construct(requireValue(expectedRoot.querySelector('button')), 'Dropdown')
		try {
			oracle.document.documentElement.dir = 'rtl'
			document.documentElement.dir = 'rtl'
			handle.call('show')
			dropdown.show()
			await waitForDelay(30)
			expect(
				expectedRoot.querySelector('.dropdown-menu')?.getAttribute('data-popper-placement'),
			).toBe('left-start')
			expect(dropdown.placement).toBe('right-start')
			expect(
				ledger.compare(
					[
						{
							label: 'floating-direction:dropdown',
							readings: [
								{
									path: 'panel',
									property: 'placement',
									value:
										expectedRoot
											.querySelector('.dropdown-menu')
											?.getAttribute('data-popper-placement') ?? undefined,
								},
							],
						},
					],
					[
						{
							label: 'floating-direction:dropdown',
							readings: [{ path: 'panel', property: 'placement', value: dropdown.placement }],
						},
					],
					ledger.rows.filter((row) => row.scenario === 'floating-direction:dropdown'),
				),
			).toEqual({ differences: [], unused: [] })
		} finally {
			dropdown.destroy()
			oracle.destroy()
			fixture.element.remove()
			if (direction === null) document.documentElement.removeAttribute('dir')
			else document.documentElement.setAttribute('dir', direction)
			await page.viewport(viewport.width, viewport.height)
		}
	})
	it('dismisses an outside click and carries its clickEvent', () => {
		const fixture = buildDropdown()
		document.body.append(fixture.element)
		const events = createRecorder<readonly [Event]>()
		const component = createDropdown(fixture.toggle, {
			position: { display: 'static' },
			on: { hide: events.handler },
		})
		const listener = (event: Event) => component.dismiss(event)
		document.addEventListener('click', listener)
		try {
			component.show()
			const event = createPointerEvent('click')
			document.body.dispatchEvent(event)
			expect(component.visible).toBe(false)
			expect(events.calls[0]?.[0]).toHaveProperty('clickEvent', event)
		} finally {
			document.removeEventListener('click', listener)
			component.destroy()
			fixture.element.remove()
		}
	})
	it('keeps inside clicks when inside dismissal is disabled', () => {
		const fixture = buildDropdown()
		document.body.append(fixture.element)
		const component = createDropdown(fixture.toggle, {
			dismiss: { inside: false },
			position: { display: 'static' },
		})
		const controller = new AbortController()
		document.addEventListener('click', (event) => component.dismiss(event), {
			signal: controller.signal,
		})
		try {
			component.show()
			fixture.menu.click()
			expect(component.visible).toBe(true)
		} finally {
			controller.abort()
			component.destroy()
			fixture.element.remove()
		}
	})
	it('closes on an outside Tab keyup but ignores a secondary click, closed state, and disabled state', () => {
		const fixture = buildDropdown()
		document.body.append(fixture.element)
		const component = createDropdown(fixture.toggle, { position: { display: 'static' } })
		try {
			component.dismiss(new KeyboardEvent('keyup', { key: 'Tab' }))
			expect(component.visible).toBe(false)
			component.show()
			component.dismiss(new MouseEvent('click', { button: 2 }))
			expect(component.visible).toBe(true)
			component.dismiss(new KeyboardEvent('keyup', { key: 'Enter' }))
			expect(component.visible).toBe(true)
			fixture.toggle.classList.add('disabled')
			component.dismiss(new KeyboardEvent('keyup', { key: 'Tab' }))
			expect(component.visible).toBe(true)
			fixture.toggle.classList.remove('disabled')
			component.dismiss(new KeyboardEvent('keyup', { key: 'Tab' }))
			expect(component.visible).toBe(false)
		} finally {
			component.destroy()
			fixture.element.remove()
		}
	})
	it('measures destruction from focus against the Bootstrap oracle', async () => {
		const fixture = buildDropdown()
		fixture.toggle.setAttribute('data-bs-display', 'static')
		const oracle = await createOracle({ plugin: 'Dropdown', markup: fixture.element.outerHTML })
		document.body.append(fixture.element)
		const component = createDropdown(fixture.toggle)
		const errors = createRecorder<readonly [string]>()
		const engineErrors = createRecorder<readonly [string]>()
		const lifetime = new AbortController()
		oracle.window.addEventListener(
			'error',
			(event) => {
				errors.handler(event.message)
				event.preventDefault()
			},
			{ signal: lifetime.signal },
		)
		window.addEventListener(
			'error',
			(event) => {
				engineErrors.handler(event.message)
				event.preventDefault()
			},
			{ signal: lifetime.signal },
		)
		try {
			const toggle = requireValue(
				oracle.document.querySelector<HTMLElement>('[data-bs-toggle="dropdown"]'),
			)
			const menu = requireValue(oracle.document.querySelector('.dropdown-menu'))
			const oracleShown = createRecorder<readonly [Event]>()
			const engineShown = createRecorder<readonly [Event]>()
			toggle.addEventListener('shown.bs.dropdown', oracleShown.handler)
			fixture.toggle.addEventListener('shown.bs.dropdown', engineShown.handler)
			toggle.addEventListener('focus', () => oracle.call(toggle, 'dispose'), { once: true })
			fixture.toggle.addEventListener('focus', () => component.destroy(), { once: true })
			toggle.click()
			component.show()
			const readings = {
				bootstrap: {
					errors: errors.count,
					shown: oracleShown.count,
					expanded: toggle.getAttribute('aria-expanded'),
					visible: menu.classList.contains('show'),
				},
				engine: {
					errors: engineErrors.count,
					destroyed: component.destroyed,
					shown: engineShown.count,
					expanded: fixture.toggle.getAttribute('aria-expanded'),
					visible: fixture.menu.classList.contains('show'),
				},
			}
			expect(readings.bootstrap).toEqual({ errors: 1, shown: 0, expanded: null, visible: false })
			expect(errors.calls[0]?.[0]).toContain(
				"TypeError: Cannot read properties of null (reading 'setAttribute')",
			)
			expect(readings.engine).toEqual({
				errors: 0,
				destroyed: true,
				shown: 0,
				expanded: null,
				visible: false,
			})
			const rows = ledger.rows.filter((row) => row.scenario === 'dropdown:focus-destroy')
			const expected = [
				{
					label: 'dropdown:focus-destroy',
					readings: [
						{
							path: '$',
							property: 'errors',
							value:
								"a TypeError thrown from the disposed instance's nulled element, no event, no write",
						},
					],
				},
			]
			const actual = [
				{
					label: 'dropdown:focus-destroy',
					readings: [
						{ path: '$', property: 'errors', value: 'returns after destroy(), no event, no write' },
					],
				},
			]
			expect(ledger.compare(expected, actual, rows)).toEqual({ differences: [], unused: [] })
			expect(ledger.compare(expected, actual, []).differences).toHaveLength(1)
			expect(ledger.compare(actual, actual, rows).unused).toHaveLength(1)
		} finally {
			lifetime.abort()
			component.destroy()
			fixture.element.remove()
			oracle.destroy()
		}
	})
	it.each([false, true])(
		'clears a retained menu and routes the collapse click; removed: %s',
		(removed) => {
			const fixture = buildDropdown()
			fixture.toggle.setAttribute('data-bs-display', 'static')
			const root = render(
				'<section><button data-bs-toggle="collapse" data-bs-target="#following-panel">Expand</button><div id="following-panel" class="collapse"></div></section>',
			)
			root.append(fixture.element)
			document.body.append(root)
			const scope = createVeneer(root, { plugins: createBootstrapPlugins() })
			const errors = createRecorder<readonly [string]>()
			const shows = createRecorder<readonly [Event]>()
			const controller = new AbortController()
			window.addEventListener(
				'error',
				(event) => {
					errors.handler(event.message)
					event.preventDefault()
				},
				{ signal: controller.signal },
			)
			requireValue(root.querySelector('#following-panel')).addEventListener(
				'show.bs.collapse',
				shows.handler,
			)
			try {
				fixture.toggle.click()
				const component = createDropdown(fixture.toggle)
				expect(component.visible).toBe(true)
				if (removed) fixture.menu.remove()
				requireValue(root.querySelector<HTMLElement>('[data-bs-toggle="collapse"]')).click()
				expect(errors.calls).toEqual([])
				expect(shows.count).toBe(1)
				expect(component.menu).toBe(fixture.menu)
				expect(component.visible).toBe(false)
			} finally {
				controller.abort()
				scope.destroy()
				root.remove()
			}
		},
	)
	it('clears a scope rooted at the toggle on an outside click', () => {
		const fixture = buildDropdown()
		fixture.toggle.setAttribute('data-bs-display', 'static')
		document.body.append(fixture.element)
		const scope = createVeneer(fixture.toggle, { plugins: createBootstrapPlugins() })
		try {
			fixture.toggle.click()
			expect(fixture.menu.classList.contains('show')).toBe(true)
			document.body.click()
			expect(fixture.menu.classList.contains('show')).toBe(false)
		} finally {
			scope.destroy()
			fixture.element.remove()
		}
	})
	it('clears a factory-owned dropdown once with document and subtree scopes', () => {
		const fixture = buildDropdown()
		fixture.toggle.setAttribute('data-bs-display', 'static')
		document.body.append(fixture.element)
		const outer = createVeneer(document, { plugins: createBootstrapPlugins() })
		const inner = createVeneer(fixture.element, { plugins: createBootstrapPlugins() })
		const component = createDropdown(fixture.toggle)
		const hidden = createRecorder<readonly [Event]>()
		fixture.toggle.addEventListener('hide.bs.dropdown', hidden.handler)
		try {
			component.show()
			expect(component.visible).toBe(true)
			document.body.click()
			expect(component.visible).toBe(false)
			expect(hidden.count).toBe(1)
			inner.destroy()
			outer.destroy()
			expect(component.destroyed).toBe(false)
		} finally {
			component.destroy()
			inner.destroy()
			outer.destroy()
			fixture.element.remove()
		}
	})
	it('matches Bootstrap outside clearing for a factory-owned dropdown', async () => {
		const fixture = buildDropdown()
		fixture.toggle.setAttribute('data-bs-display', 'static')
		const oracle = await createOracle({ plugin: 'Dropdown', markup: fixture.element.outerHTML })
		document.body.append(fixture.element)
		const engine = createVeneer(document, { plugins: createBootstrapPlugins() })
		const component = createDropdown(fixture.toggle)
		try {
			const toggle = requireValue(
				oracle.document.querySelector<HTMLElement>('[data-bs-toggle="dropdown"]'),
			)
			const menu = requireValue(oracle.document.querySelector('.dropdown-menu'))
			oracle.call(toggle, 'show')
			component.show()
			expect(menu.classList.contains('show')).toBe(true)
			expect(component.visible).toBe(true)
			oracle.document.body.click()
			document.body.click()
			expect(menu.classList.contains('show')).toBe(false)
			expect(component.visible).toBe(menu.classList.contains('show'))
		} finally {
			component.destroy()
			engine.destroy()
			fixture.element.remove()
			oracle.destroy()
		}
	})
	it('reports DROPDOWN_MENU through the browser error contract', () => {
		const fixture = buildDropdown()
		fixture.menu.remove()
		const component = createDropdown(fixture.toggle)
		try {
			let failure: unknown
			try {
				component.show()
			} catch (error) {
				failure = error
			}
			expect(failure).toMatchObject({ name: 'VeneerError', code: 'DROPDOWN_MENU' })
			expect(isVeneerError(failure) && failure.code).toBe('DROPDOWN_MENU')
		} finally {
			component.destroy()
		}
	})
	it('projects typed options over markup after data API creation and keeps the configured lifetime', () => {
		const fixture = buildDropdown()
		fixture.toggle.setAttribute('data-bs-auto-close', 'false')
		fixture.toggle.setAttribute('data-bs-display', 'dynamic')
		document.body.append(fixture.element)
		const engine = createVeneer(document, { plugins: createBootstrapPlugins() })
		try {
			fixture.toggle.dispatchEvent(createPointerEvent('click'))
			const previous = createDropdown(fixture.toggle)
			previous.hide()
			const component = createDropdown(fixture.toggle, {
				position: { display: 'static' },
				dismiss: { outside: true },
			})
			expect(previous.destroyed).toBe(true)
			expect(createDropdown(fixture.toggle, { dismiss: { inside: true } })).toBe(component)
			component.show()
			expect(fixture.menu.getAttribute('data-bs-popper')).toBe('static')
			requireValue(fixture.menu.querySelector('.dropdown-item')).dispatchEvent(
				createPointerEvent('click'),
			)
			expect(component.visible).toBe(true)
			document.body.dispatchEvent(createPointerEvent('click'))
			expect(component.visible).toBe(false)
		} finally {
			new Registry(document).component(createDropdownPlugin(), fixture.toggle)?.destroy()
			engine.destroy()
			fixture.element.remove()
		}
	})
	it('proves placement and typed detail departures in both directions', async () => {
		const fixture = buildDropdown()
		fixture.element.style.cssText = 'position:fixed;left:100px;top:100px'
		fixture.menu.style.cssText = 'position:relative;top:11px'
		fixture.menu.setAttribute('data-popper-placement', 'original')
		const oracle = await createOracle({
			plugin: 'Dropdown',
			markup: fixture.element.outerHTML,
			frame: {},
		})
		document.body.append(fixture.element)
		const component = createDropdown(fixture.toggle)
		const transcripts: Array<readonly TranscriptCheckpoint[]> = []
		try {
			const expectedRoot = requireValue(oracle.document.getElementById('dropdown'))
			for (const root of [expectedRoot, fixture.element]) {
				const toggle = requireValue(root.querySelector('button'))
				const menu = requireValue(root.querySelector<HTMLElement>('.dropdown-menu'))
				const events = createRecorder<readonly [Event]>()
				toggle.addEventListener('shown.bs.dropdown', events.handler, { once: true })
				if (root === fixture.element) component.show()
				else oracle.call(toggle, 'show')
				await waitForFrame()
				await waitForFrame()
				await waitForFrame()
				const event = requireValue(events.calls[0]?.[0])
				const opened: TranscriptCheckpoint[] = [
					{
						label: 'dropdown:placement',
						readings: [
							{
								path: 'reference',
								property: 'anchor',
								value: String(Boolean(toggle.style.getPropertyValue('anchor-name'))),
							},
							{ path: 'floating', property: 'position', value: menu.style.position },
							{
								path: 'floating',
								property: 'transform',
								value: String(Boolean(menu.style.transform)),
							},
							{
								path: 'floating',
								property: 'area',
								value: String(Boolean(menu.style.getPropertyValue('position-area'))),
							},
						],
					},
					{
						label: 'dropdown:detail',
						readings: [
							{
								path: '$',
								property: 'typed-detail',
								value: String('detail' in event && event.detail !== null),
							},
						],
					},
				]
				if (root === fixture.element) component.destroy()
				else oracle.call(toggle, 'dispose')
				opened.push({
					label: 'dropdown:restore',
					readings: [
						{ path: 'floating', property: 'position', value: menu.style.position || undefined },
						{ path: 'floating', property: 'top', value: menu.style.top || undefined },
						{
							path: 'floating',
							property: 'placement',
							value: menu.getAttribute('data-popper-placement') ?? undefined,
						},
					],
				})
				transcripts.push(opened)
			}
			const expected = requireValue(transcripts[0])
			const actual = requireValue(transcripts[1])
			const rows = ledger.rows.filter(
				(row) => row.scenario.startsWith('dropdown') && row.scenario !== 'dropdown:focus-destroy',
			)
			expect(rows).toHaveLength(8)
			expect(ledger.compare(expected, actual, rows)).toEqual({ differences: [], unused: [] })
			for (const row of rows) {
				expect(
					ledger.compare(
						expected,
						actual,
						rows.filter((candidate) => candidate !== row),
					).differences,
				).toHaveLength(1)
				for (const property of ['bootstrap', 'engine'] as const)
					expect(
						ledger.compare(
							expected,
							actual,
							rows.map((candidate) =>
								candidate === row ? { ...row, [property]: 'wrong' } : candidate,
							),
						).differences.length,
					).toBeGreaterThan(0)
			}
			expect(
				ledger.compare(expected, actual, [
					...rows,
					{ ...requireValue(rows[0]), scenario: 'planted' },
				]).unused,
			).toHaveLength(1)
			expect(
				ledger.compare(
					expected,
					actual.map((checkpoint) => ({
						...checkpoint,
						readings: [
							...checkpoint.readings,
							{ path: '$', property: 'undeclared', value: 'mutation' },
						],
					})),
					rows,
				).differences,
			).toHaveLength(3)
		} finally {
			component.destroy()
			createVeneer(document, { plugins: createBootstrapPlugins() }).destroy()
			fixture.element.remove()
			oracle.destroy()
		}
	})
	it.each(['offset', 'boundary', 'parent', 'flip'])(
		'matches placement inputs through the data API: %s',
		async (scenario) => {
			const fixture = buildDropdown()
			fixture.element.style.cssText = 'position:fixed;left:300px;top:300px'
			if (scenario === 'offset') fixture.toggle.setAttribute('data-bs-offset', '10,20')
			if (scenario === 'parent') fixture.toggle.setAttribute('data-bs-reference', 'parent')
			if (scenario === 'boundary')
				fixture.toggle.setAttribute(
					'data-bs-popper-config',
					'{"modifiers":[{"name":"preventOverflow","options":{"boundary":"viewport","padding":12}}]}',
				)
			if (scenario === 'flip') {
				fixture.element.className = 'dropend'
				fixture.element.style.cssText = 'position:fixed;right:0;top:300px'
			}
			const oracle = await createOracle({
				plugin: 'Dropdown',
				markup: fixture.element.outerHTML,
				frame: {},
			})
			document.body.append(fixture.element)
			const engine = createVeneer(fixture.element, { plugins: createBootstrapPlugins() })
			try {
				const expectedRoot = requireValue(oracle.document.getElementById('dropdown'))
				const transcripts = []
				for (const root of [expectedRoot, fixture.element])
					transcripts.push(
						await recordTranscript(root, async (checkpoint) => {
							await runSteps({ root, call() {} }, [{ action: 'click', selector: 'button' }])
							await waitForFrame()
							await waitForFrame()
							await waitForFrame()
							checkpoint('dropdown-input')
						}),
					)
				const [expected, actual] = transcripts.map((transcript) =>
					transcript.map((checkpoint) => ({
						...checkpoint,
						readings: checkpoint.readings
							.filter(
								(reading) =>
									reading.property !== 'style' &&
									!/^writes\[\d+\]\.style\./u.test(reading.property),
							)
							.map((reading) => ({
								...reading,
								property: reading.property.replace(/^writes\[\d+\]\./u, ''),
							})),
					})),
				)
				expect(ledger.compare(requireValue(expected), requireValue(actual), [])).toEqual({
					differences: [],
					unused: [],
				})
				const [expectedWrites, actualWrites] = transcripts.map((transcript) =>
					requireValue(transcript[0])
						.readings.filter((reading) => /^writes\[\d+\]\.(?!style\.)/u.test(reading.property))
						.map((reading) => ({
							...reading,
							property: reading.property.replace(/^writes\[\d+\]\./u, ''),
						})),
				)
				expect(actualWrites).toEqual(expectedWrites)
			} finally {
				new Registry(document).component(createDropdownPlugin(), fixture.toggle)?.destroy()
				engine.destroy()
				fixture.element.remove()
				oracle.destroy()
			}
		},
	)
	it.each([
		'true',
		'false',
		'inside',
		'outside',
		'form',
		'Tab',
		'keys',
		'navbar',
		'disabled',
		'show veto',
		'hide veto',
		'destroy',
	])('matches static interactions: %s', async (scenario) => {
		const fixture = buildDropdown()
		fixture.toggle.id = 'toggle'
		fixture.toggle.setAttribute('data-bs-display', 'static')
		if (['true', 'false', 'inside', 'outside'].includes(scenario))
			fixture.toggle.setAttribute('data-bs-auto-close', scenario)
		if (scenario === 'navbar') {
			fixture.element.classList.add('navbar')
			fixture.toggle.removeAttribute('data-bs-display')
		}
		if (scenario === 'disabled') fixture.toggle.disabled = true
		fixture.menu.innerHTML =
			'<li><button class="dropdown-item" id="first">First</button></li><li><button class="dropdown-item" id="second">Second</button></li><li><input id="input"></li>'
		const outside = document.createElement('button')
		outside.id = 'outside'
		outside.textContent = 'Outside'
		fixture.element.append(outside)
		const steps: OracleStep[] = [{ action: 'click', selector: '#toggle' }]
		if (scenario === 'keys')
			steps.splice(
				0,
				1,
				{ action: 'key', selector: '#toggle', key: 'ArrowUp' },
				{ action: 'key', selector: '#second', key: 'ArrowDown' },
				{ action: 'key', selector: '#second', key: 'ArrowUp' },
				{ action: 'key', selector: '#first', key: 'ArrowUp' },
				{ action: 'key', selector: '#first', key: 'Escape' },
				{ action: 'key', selector: '#toggle', key: 'ArrowDown' },
				{ action: 'key', selector: '#input', key: 'ArrowDown' },
				{ action: 'key', selector: '#input', key: 'Escape' },
			)
		else if (scenario === 'Tab')
			steps.push(
				{ action: 'key', selector: '#first', key: 'Tab' },
				{ action: 'key', selector: '#outside', key: 'Tab' },
			)
		else if (scenario === 'destroy')
			steps.push({ action: 'call', selector: '#toggle', method: 'dispose' })
		else
			steps.push(
				{ action: 'click', selector: scenario === 'form' ? '#input' : '#first' },
				{ action: 'click', selector: '#outside' },
				{ action: 'click', selector: '#toggle' },
			)
		if (scenario === 'inside') steps.splice(2, 0, { action: 'click', selector: '#toggle' })
		const oracle = await createOracle({ plugin: 'Dropdown', markup: fixture.element.outerHTML })
		document.body.append(fixture.element)
		const engine = createVeneer(document, { plugins: createBootstrapPlugins() })
		const controller = new AbortController()
		try {
			if (scenario.endsWith(' veto')) {
				const name = `${scenario.startsWith('show') ? 'show' : 'hide'}.bs.dropdown`
				fixture.toggle.addEventListener(name, (event) => event.preventDefault(), {
					signal: controller.signal,
				})
				oracle.document
					.getElementById('toggle')
					?.addEventListener(name, (event) => event.preventDefault())
			}
			const expected = await runSteps(
				{ ...oracle, root: requireValue(oracle.document.getElementById('dropdown')) },
				steps,
			)
			oracle.destroy()
			const actual = await runSteps(
				{
					root: fixture.element,
					call(element, method) {
						if (element instanceof HTMLElement && method === 'dispose')
							createDropdown(element).destroy()
					},
				},
				steps,
			)
			expect(ledger.compare(expected, actual, [])).toEqual({ differences: [], unused: [] })
		} finally {
			controller.abort()
			engine.destroy()
			fixture.element.remove()
			oracle.destroy()
		}
	})

	it('clears a scoped dropdown on a document click outside its boot root', async () => {
		const fixture = buildDropdown()
		fixture.toggle.id = 'toggle'
		fixture.toggle.setAttribute('data-bs-display', 'static')
		const root = document.createElement('section')
		const outside = document.createElement('button')
		outside.id = 'outside'
		outside.textContent = 'Outside the boot scope'
		root.append(fixture.element, outside)
		const oracle = await createOracle({ plugin: 'Dropdown', markup: root.outerHTML })
		document.body.append(root)
		const engine = createVeneer(fixture.element, { plugins: createBootstrapPlugins() })
		const steps: readonly OracleStep[] = [
			{ action: 'click', selector: '#toggle' },
			{ action: 'click', selector: '#outside' },
		]
		try {
			const expected = await runSteps(
				{ ...oracle, root: requireValue(oracle.document.querySelector('section')) },
				steps,
			)
			oracle.destroy()
			const actual = await runSteps({ root, call() {} }, steps)
			expect(ledger.compare(expected, actual, [])).toEqual({ differences: [], unused: [] })
		} finally {
			new Registry(document).component(createDropdownPlugin(), fixture.toggle)?.destroy()
			engine.destroy()
			root.remove()
			oracle.destroy()
		}
	})

	it.each([false, true])(
		'resolves the enabled menu toggle for Escape with a preceding disabled toggle: %s',
		async (disabled) => {
			const fixture = buildDropdown()
			fixture.toggle.id = 'toggle'
			fixture.toggle.setAttribute('data-bs-display', 'static')
			const item = requireValue(fixture.menu.querySelector<HTMLElement>('.dropdown-item'))
			item.id = 'item'
			if (disabled) {
				const unavailable = fixture.toggle.cloneNode(true)
				if (!(unavailable instanceof HTMLButtonElement)) throw new Error('Missing button clone')
				unavailable.id = 'unavailable'
				unavailable.disabled = true
				fixture.toggle.before(unavailable)
			}
			const oracle = await createOracle({ plugin: 'Dropdown', markup: fixture.element.outerHTML })
			document.body.append(fixture.element)
			const engine = createVeneer(fixture.element, { plugins: createBootstrapPlugins() })
			const steps: readonly OracleStep[] = [
				{ action: 'click', selector: '#toggle' },
				{ action: 'key', selector: '#item', key: 'Escape' },
			]
			try {
				const expectedRoot = requireValue(oracle.document.getElementById('dropdown'))
				const expected = await runSteps({ ...oracle, root: expectedRoot }, steps)
				expect(expectedRoot.querySelector('.dropdown-menu.show')).toBeNull()
				expect(oracle.document.activeElement?.id).toBe('toggle')
				expect(
					requireValue(expected[1])
						.readings.filter((reading) => /^events\[\d+\]\.name$/u.test(reading.property))
						.map((reading) => reading.value),
				).toEqual(['hide.bs.dropdown', 'hidden.bs.dropdown'])
				oracle.destroy()
				const actual = await runSteps({ root: fixture.element, call() {} }, steps)
				expect(ledger.compare(expected, actual, [])).toEqual({ differences: [], unused: [] })
			} finally {
				new Registry(document).component(createDropdownPlugin(), fixture.toggle)?.destroy()
				engine.destroy()
				fixture.element.remove()
				oracle.destroy()
			}
		},
	)

	it('binds typed hooks, releases the registry, and refuses work after destruction', () => {
		const fixture = buildDropdown()
		document.body.append(fixture.element)
		const engine = createVeneer(document, { plugins: createBootstrapPlugins() })
		const hook = createRecorder<readonly [Event]>()
		const component = createDropdown(fixture.toggle, {
			position: { display: 'static' },
			on: { open: hook.handler },
		})
		try {
			expect(createDropdown(fixture.toggle)).toBe(component)
			component.show()
			expect(component.visible).toBe(true)
			expect(component.menu).toBe(fixture.menu)
			expect(component.placement).toBeUndefined()
			expect(hook.count).toBe(1)
			component.hide()
			component.destroy()
			component.destroy()
			component.show()
			expect(component.destroyed).toBe(true)
			expect(component.visible).toBe(false)
			fixture.toggle.dispatchEvent(new Event('shown.bs.dropdown'))
			expect(hook.count).toBe(1)
			expect(createDropdown(fixture.toggle)).not.toBe(component)
		} finally {
			new Registry(document).component(createDropdownPlugin(), fixture.toggle)?.destroy()
			engine.destroy()
			fixture.element.remove()
		}
	})
	it('matches static data API show and hide and rejects a planted attribute', async () => {
		const fixture = buildDropdown()
		fixture.toggle.setAttribute('data-bs-display', 'static')
		const oracle = await createOracle({ plugin: 'Dropdown', markup: fixture.element.outerHTML })
		document.body.append(fixture.element)
		const engine = createVeneer(fixture.element, { plugins: createBootstrapPlugins() })
		try {
			const expected = await runSteps(
				{ ...oracle, root: requireValue(oracle.root.querySelector<HTMLElement>('#dropdown')) },
				[
					{ action: 'click', selector: 'button' },
					{ action: 'click', selector: 'button' },
				],
			)
			const actual = await runSteps({ root: fixture.element, call() {} }, [
				{ action: 'click', selector: 'button' },
				{ action: 'click', selector: 'button' },
			])
			expect(ledger.compare(expected, actual, [])).toEqual({ differences: [], unused: [] })
			const planted = actual.map((checkpoint) => ({
				...checkpoint,
				readings: [...checkpoint.readings, { path: '$', property: 'data-planted', value: 'wrong' }],
			}))
			expect(ledger.compare(expected, planted, []).differences.length).toBeGreaterThan(0)
		} finally {
			new Registry(document).component(createDropdownPlugin(), fixture.toggle)?.destroy()
			engine.destroy()
			fixture.element.remove()
			oracle.destroy()
		}
	})

	it.each(
		['dropdown', 'dropup', 'dropend', 'dropstart', 'dropup-center', 'dropdown-center'].flatMap(
			(parent) =>
				['', 'dropdown-menu-end', 'dropdown-menu-lg-end'].flatMap((alignment) =>
					[800, 1100].map((width) => ({ parent, alignment, width })),
				),
		),
	)(
		'matches dynamic writes for $parent/$alignment at $width',
		async ({ parent, alignment, width }) => {
			await page.viewport(width, 896)
			const fixture = buildDropdown()
			fixture.element.className = parent
			if (alignment) fixture.menu.classList.add(alignment)
			fixture.element.style.cssText = 'position:fixed;left:300px;top:300px'
			const oracle = await createOracle({
				plugin: 'Dropdown',
				markup: fixture.element.outerHTML,
				frame: {},
			})
			document.body.append(fixture.element)
			const engine = createVeneer(fixture.element, { plugins: createBootstrapPlugins() })
			try {
				const expectedRoot = requireValue(oracle.root.querySelector<HTMLElement>('#dropdown'))
				const expected = await recordTranscript(expectedRoot, async (checkpoint) => {
					await runSteps({ ...oracle, root: expectedRoot }, [
						{ action: 'click', selector: 'button' },
					])
					await waitForFrame()
					await waitForFrame()
					await waitForFrame()
					checkpoint('dropdown-dynamic')
				})
				const actual = await recordTranscript(fixture.element, async (checkpoint) => {
					await runSteps({ root: fixture.element, call() {} }, [
						{ action: 'click', selector: 'button' },
					])
					await waitForFrame()
					await waitForFrame()
					await waitForFrame()
					checkpoint('dropdown-dynamic')
				})
				expect(fixture.menu.getAttribute('data-popper-placement')).toBe(
					expectedRoot.querySelector('.dropdown-menu')?.getAttribute('data-popper-placement'),
				)
				const before = requireValue(expected[0])
					.readings.filter((reading) =>
						/^writes\[\d+\]\.data-popper-placement\.(before|after)$/u.test(reading.property),
					)
					.map((reading) => ({
						path: reading.path,
						property: reading.property.replace(/^writes\[\d+\]\./u, ''),
						value: reading.value,
					}))
				const after = requireValue(actual[0])
					.readings.filter((reading) =>
						/^writes\[\d+\]\.data-popper-placement\.(before|after)$/u.test(reading.property),
					)
					.map((reading) => ({
						path: reading.path,
						property: reading.property.replace(/^writes\[\d+\]\./u, ''),
						value: reading.value,
					}))
				expect(after).toEqual(before)
				const [expectedWrites, actualWrites] = [expected, actual].map((transcript) =>
					requireValue(transcript[0])
						.readings.filter((reading) => /^writes\[\d+\]\.(?!style\.)/u.test(reading.property))
						.map((reading) => ({
							...reading,
							property: reading.property.replace(/^writes\[\d+\]\./u, ''),
						})),
				)
				expect(actualWrites).toEqual(expectedWrites)
				expect(() =>
					expect([...requireValue(actualWrites)].reverse()).toEqual(expectedWrites),
				).toThrow(/expected/u)
				expect(() =>
					expect(after.map((reading) => ({ ...reading, value: 'wrong-side' }))).toEqual(before),
				).toThrow(/expected/u)
				const [expectedState, actualState] = [expected, actual].map((transcript) =>
					requireValue(transcript[0]).readings.filter(
						(reading) => !reading.property.startsWith('writes[') && reading.property !== 'style',
					),
				)
				expect(actualState).toEqual(expectedState)
			} finally {
				new Registry(document).component(createDropdownPlugin(), fixture.toggle)?.destroy()
				engine.destroy()
				fixture.element.remove()
				oracle.destroy()
				await page.viewport(414, 896)
			}
		},
	)
	it('replaces a markup-built lifetime with explicit hooks and keeps the configured lifetime', () => {
		const root = render(
			'<div class="dropdown"><button id="configured" data-bs-toggle="dropdown">Menu</button><div class="dropdown-menu">Action</div></div>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLElement>('#configured'))

		const scope = createVeneer(document, { plugins: createBootstrapPlugins() })
		const first = createRecorder<readonly [Event]>()
		const second = createRecorder<readonly [Event]>()
		try {
			requireValue(root.querySelector<HTMLElement>('button')).click()
			const automatic = createDropdown(host)
			const configured = createDropdown(host, { on: { show: first.handler } })
			expect(automatic.destroyed).toBe(true)
			expect(configured).not.toBe(automatic)
			expect(createDropdown(host, { on: { show: second.handler } })).toBe(configured)
			host.dispatchEvent(new Event('show.bs.dropdown'))
			expect(first.count).toBe(1)
			expect(second.count).toBe(0)
		} finally {
			new Registry(document).component(createDropdownPlugin(), host)?.destroy()
			scope.destroy()
			root.remove()
		}
	})
})

const ledger = new DepartureLedger(readDepartures(guide, 'Engine departures'), 'Dropdown')
it('consumes every selected departure', () => {
	expect(ledger.unused).toEqual([])
	expect(ledger.unproven).toEqual([])
})

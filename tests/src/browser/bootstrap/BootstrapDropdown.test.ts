import type { OracleStep, TranscriptCheckpoint } from '../../../setupBrowser.js'
import type { BootstrapDropdownOptions } from '@src/browser'
import type { MatrixCase } from '@orkestrel/test'
import {
	BOOTSTRAP_DROPDOWN_HOVER_DELAY,
	createBootstrapPlugins,
	createBootstrapDropdownPlugin,
	VeneerRegistry,
	createBootstrapDropdown,
	createBootstrapModal,
	createVeneer,
	createBootstrapTooltip,
} from '@src/browser'
import {
	buildMatrixSubjects,
	captureError,
	createRecorder,
	filterMatrixRows,
	parseMatrix,
	requireValue,
	scanMatrix,
	scanMatrixCases,
	scanMatrixSilent,
	waitForDelay,
	waitForCondition,
} from '@orkestrel/test'
import { isObject } from '@orkestrel/contract'
import { isVeneerError } from '@src/core'
import {
	createKeyboardEvent,
	createPointerEvent,
	parkPointer,
	pressKeys,
	waitForFrame,
	render,
	sendProtocol,
} from '@orkestrel/test/browser'
import { describe, expect, expectTypeOf, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { readDepartures } from '../../../setup.js'
import {
	DepartureLedger,
	buildDropdown,
	buildVirtualReference,
	createOracle,
	recordTranscript,
	recordWindowErrors,
	runSteps,
	readPlacementGeometry,
	readPlacementPoint,
	readEventListeners,
	readTipTranscript,
	readTouchListeners,
	requestMenu,
} from '../../../setupBrowser.js'
import matrix from '../../../fixtures/matrices/dropdown.md?raw'
import guide from '../../../../guides/veneer.md?raw'
import 'bootstrap/dist/css/bootstrap.css'

const ledger = new DepartureLedger(readDepartures(guide, 'Engine departures'), 'BootstrapDropdown')

const SUBMENU_MARKUP =
	'<div class="dropdown d-inline-block"><button type="button" class="btn dropdown-toggle" data-bs-toggle="dropdown" id="root">Shipment</button><div class="dropdown-menu" id="first"><button type="button" class="dropdown-item" id="track">Track</button><div class="dropend"><button type="button" class="dropdown-item dropdown-toggle" data-bs-toggle="dropdown" id="carrier">Carrier</button><div class="dropdown-menu" id="second"><button type="button" class="dropdown-item" id="north">Northline</button><div class="dropend"><button type="button" class="dropdown-item dropdown-toggle" data-bs-toggle="dropdown" id="abroad">Abroad</button><div class="dropdown-menu" id="third"><button type="button" class="dropdown-item" id="oslo">Oslo</button></div></div></div></div><div class="dropend"><button type="button" class="dropdown-item dropdown-toggle" data-bs-toggle="dropdown" id="papers">Papers</button><div class="dropdown-menu" id="other"><button type="button" class="dropdown-item">Manifest</button></div></div></div></div><button type="button" class="btn" id="page">Page</button>'

describe('Dropdown oracle', () => {
	it('exposes the dropdown placement across replacement and cleanup', () => {
		const root = render(
			'<div class="dropdown" style="margin:100px"><button>Actions</button><div class="dropdown-menu"><button class="dropdown-item">Open</button></div></div>',
		)
		document.body.append(root)
		const trigger = requireValue(root.querySelector('button'))
		const menu = requireValue(root.querySelector<HTMLElement>('.dropdown-menu'))
		const dropdown = createBootstrapDropdown(trigger)
		try {
			expect(dropdown.position).toBeUndefined()
			dropdown.show()
			const first = requireValue(dropdown.position)
			expect(first.placement).toBe('bottom-start')
			expect(menu.getAttribute('data-popper-placement')).toBe(first.placement)
			dropdown.hide()
			expect(dropdown.position).toBeUndefined()
			expect(first.placement).toBeUndefined()
			expect(trigger.style.getPropertyValue('anchor-name')).toBe('')
			dropdown.show()
			const second = requireValue(dropdown.position)
			expect(second).not.toBe(first)
			expect(second.placement).toBe('bottom-start')
			dropdown.dispose()
			expect(dropdown.position).toBeUndefined()
			expect(second.placement).toBeUndefined()
			expect(menu.style.getPropertyValue('position-anchor')).toBe('')
		} finally {
			dropdown.dispose()
			root.remove()
		}
		for (const navbar of [false, true]) {
			const bypassRoot = render(
				'<div><button>Actions</button><div class="dropdown-menu">Menu</div></div>',
			)
			document.body.append(bypassRoot)
			bypassRoot.classList.toggle('navbar', navbar)
			const bypass = createBootstrapDropdown(
				requireValue(bypassRoot.querySelector('button')),
				navbar ? {} : { display: 'static' },
			)
			try {
				expect(bypass.position).toBeUndefined()
				bypass.show()
				expect(bypass.menu?.getAttribute('data-bs-popper')).toBe('static')
				expect(bypass.position).toBeUndefined()
				bypass.dispose()
				expect(bypass.position).toBeUndefined()
			} finally {
				bypass.dispose()
				bypassRoot.remove()
			}
		}
	})

	it('matches grouped collapse navigation and growth inside a scrollable modal body', async () => {
		const root = render(
			'<button data-bs-toggle="modal" data-bs-target="#overlay">Open</button><div id="overlay" class="modal" tabindex="-1"><div class="modal-dialog modal-dialog-scrollable"><div class="modal-content"><div class="modal-body" style="height:140px"><div class="dropdown"><button id="toggle" data-bs-toggle="dropdown" data-bs-auto-close="outside">Actions</button><div class="dropdown-menu"><button class="dropdown-item" id="group" data-bs-toggle="collapse" data-bs-target="#grouped" aria-expanded="false">Projects</button><div class="collapse" id="grouped"><button class="dropdown-item" id="nested">Archive project</button><button class="dropdown-item">Duplicate the archived project</button><button class="dropdown-item">Export project</button></div><button class="dropdown-item" id="tail">Settings</button></div></div></div></div></div></div>',
		)
		const oracle = await createOracle({ plugin: 'Dropdown', markup: root.innerHTML })
		document.body.append(root)
		const scope = createVeneer(root, { plugins: createBootstrapPlugins() })
		const readings: string[][] = []
		try {
			for (const container of [oracle.root, root]) {
				const host = requireValue(container.querySelector<HTMLElement>('#overlay'))
				const shown = createRecorder<readonly [Event]>()
				host.addEventListener('shown.bs.modal', shown.handler)
				requireValue(container.querySelector<HTMLElement>('[data-bs-toggle="modal"]')).click()
				await waitForCondition('modal shown', () => shown.count === 1)
				requireValue(container.querySelector<HTMLElement>('#toggle')).click()
				const menu = requireValue(container.querySelector<HTMLElement>('.dropdown-menu'))
				const group = requireValue(container.querySelector<HTMLElement>('#group'))
				const grouped = requireValue(container.querySelector<HTMLElement>('#grouped'))
				const height = menu.getBoundingClientRect().height
				const width = menu.getBoundingClientRect().width
				group.focus()
				group.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'ArrowDown' }))
				expect(host.ownerDocument.activeElement?.id).toBe('tail')
				group.click()
				expect(grouped.classList.contains('collapsing')).toBe(true)
				group.focus()
				group.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'ArrowDown' }))
				readings.push([
					host.ownerDocument.activeElement?.id ?? '',
					String(menu.classList.contains('show')),
				])
				await waitForCondition('group expanded', () => grouped.classList.contains('show'))
				await waitForFrame()
				await waitForFrame()
				expect(menu.getBoundingClientRect().height).toBeGreaterThan(height)
				expect(menu.getBoundingClientRect().width).toBeGreaterThan(width)
				expect(menu.classList.contains('show')).toBe(true)
				const target = requireValue(container.querySelector<HTMLElement>('#tail'))
				const box = target.getBoundingClientRect()
				expect(
					target.contains(
						host.ownerDocument.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2),
					),
				).toBe(container === root)
				group.click()
				expect(grouped.classList.contains('collapsing')).toBe(true)
				group.focus()
				group.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'ArrowDown' }))
				readings.push([
					host.ownerDocument.activeElement?.id ?? '',
					String(menu.classList.contains('show')),
				])
				await waitForCondition('group collapsed', () => !grouped.classList.contains('collapsing'))
				group.focus()
				group.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'ArrowDown' }))
				expect(host.ownerDocument.activeElement?.id).toBe('tail')
			}
			expect(readings.slice(2)).toEqual(readings.slice(0, 2))
		} finally {
			scope.destroy()
			oracle.destroy()
			root.remove()
		}
	})
	it('records opted-in item-click focus departure', async () => {
		const root = render(
			'<div class="dropdown"><button id="toggle" data-bs-toggle="dropdown">Actions</button><div class="dropdown-menu"><button class="dropdown-item" id="item">Archive</button></div></div>',
		)
		const oracle = await createOracle({ plugin: 'Dropdown', markup: root.innerHTML })
		document.body.append(root)
		const scope = createVeneer(root, { plugins: createBootstrapPlugins() })
		const dropdown = createBootstrapDropdown(
			requireValue(root.querySelector<HTMLElement>('#toggle')),
			{
				returnFocus: true,
			},
		)
		const transcripts: Array<readonly TranscriptCheckpoint[]> = []
		try {
			for (const container of [oracle.root, root]) {
				const toggle = requireValue(container.querySelector<HTMLElement>('#toggle'))
				const item = requireValue(container.querySelector<HTMLElement>('#item'))
				toggle.click()
				item.focus()
				item.click()
				expect(toggle.getAttribute('aria-expanded')).toBe('false')
				transcripts.push([
					{
						label: 'dropdown:return-focus',
						results: [
							{
								path: '$',
								property: 'returned',
								value: String(toggle.ownerDocument.activeElement === toggle),
							},
						],
					},
				])
			}
			const expected = requireValue(transcripts[0])
			const actual = requireValue(transcripts[1])
			const rows = ledger.rows.filter((row) => row.scenario === 'dropdown:return-focus')
			expect(rows).toHaveLength(1)
			expect(ledger.compare(expected, actual, rows)).toEqual({ differences: [], unused: [] })
			expect(ledger.compare(expected, actual, []).differences.length).toBeGreaterThan(0)
		} finally {
			dropdown.dispose()
			scope.destroy()
			oracle.destroy()
			root.remove()
		}
	})
	it.each(['modal', 'offcanvas'])('matches nested Escape inside a %s', async (family) => {
		const root = render(
			`<button data-bs-toggle="${family}" data-bs-target="#overlay">Open</button><div id="overlay" class="${family}${family === 'offcanvas' ? ' offcanvas-start' : ''}" tabindex="-1"><div class="modal-dialog"><div class="modal-content"><div class="dropdown"><button id="toggle" data-bs-toggle="dropdown">Actions</button><div class="dropdown-menu"><button id="item" class="dropdown-item">Archive</button></div></div></div></div></div>`,
		)
		const oracle = await createOracle({ plugin: 'Dropdown', markup: root.innerHTML })
		document.body.append(root)
		const scope = createVeneer(root, { plugins: createBootstrapPlugins() })
		const readings: string[][] = []
		try {
			for (const container of [oracle.root, root]) {
				const host = requireValue(container.querySelector<HTMLElement>('#overlay'))
				const toggle = requireValue(container.querySelector<HTMLElement>('#toggle'))
				const item = requireValue(container.querySelector<HTMLElement>('#item'))
				const shown = createRecorder<readonly [Event]>()
				const hidden = createRecorder<readonly [Event]>()
				host.addEventListener(`shown.bs.${family}`, shown.handler)
				host.addEventListener(`hidden.bs.${family}`, hidden.handler)
				requireValue(container.querySelector<HTMLElement>(`[data-bs-toggle="${family}"]`)).click()
				await waitForCondition('outer shown', () => shown.count === 1)
				toggle.click()
				item.focus()
				item.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'Escape' }))
				expect(host.classList.contains('show')).toBe(true)
				expect(hidden.count).toBe(0)
				expect(toggle.getAttribute('aria-expanded')).toBe('false')
				expect(host.ownerDocument.activeElement).toBe(toggle)
				readings.push([
					host.className,
					toggle.getAttribute('aria-expanded') ?? '',
					host.ownerDocument.activeElement?.id ?? '',
				])
				toggle.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'Escape' }))
				await waitForCondition('outer hidden', () => hidden.count === 1)
			}
			expect(readings[1]).toEqual(readings[0])
		} finally {
			scope.destroy()
			oracle.destroy()
			root.remove()
		}
	})
	it('returns item-click focus only when opted in', () => {
		const fixture = buildDropdown()
		document.body.append(fixture.element)
		const scope = createVeneer(fixture.element, { plugins: createBootstrapPlugins() })
		const item = requireValue(fixture.menu.querySelector<HTMLElement>('.dropdown-item'))
		try {
			for (const returned of [false, true]) {
				fixture.toggle.setAttribute('data-bs-return-focus', String(returned))
				const dropdown = createBootstrapDropdown(fixture.toggle)
				dropdown.show()
				item.focus()
				item.click()
				expect(dropdown.isShown()).toBe(false)
				expect(document.activeElement === fixture.toggle).toBe(returned)
				dropdown.dispose()
			}
		} finally {
			scope.destroy()
			fixture.element.remove()
		}
	})
	it('returns focus to the toggle on a press whose own click listener removes the item', () => {
		const fixture = buildDropdown()
		document.body.append(fixture.element)
		const scope = createVeneer(fixture.element, { plugins: createBootstrapPlugins() })
		const dropdown = createBootstrapDropdown(fixture.toggle, { returnFocus: true })
		try {
			dropdown.show()
			const item = requireValue(fixture.menu.querySelector<HTMLElement>('.dropdown-item'))
			item.addEventListener('click', () => item.remove())
			item.focus()
			item.click()
			expect(dropdown.isShown()).toBe(false)
			expect(document.activeElement).toBe(fixture.toggle)
		} finally {
			dropdown.dispose()
			scope.destroy()
			fixture.element.remove()
		}
	})
	it('returns focus to the toggle on a press of a nav-link inside the menu', () => {
		const root = render(
			'<div class="dropdown"><button id="toggle" type="button" data-bs-toggle="dropdown">Services</button><div class="dropdown-menu"><ul class="navbar-nav flex-column"><li><a class="nav-link" id="customs" href="#">Customs</a></li></ul></div></div>',
		)
		const toggle = requireValue(root.querySelector<HTMLElement>('#toggle'))
		const link = requireValue(root.querySelector<HTMLElement>('#customs'))
		link.addEventListener('click', (event) => event.preventDefault())
		const scope = createVeneer(root, { plugins: createBootstrapPlugins() })
		const dropdown = createBootstrapDropdown(toggle, { returnFocus: true })
		try {
			dropdown.show()
			link.focus()
			link.click()
			expect(dropdown.isShown()).toBe(false)
			expect(document.activeElement).toBe(toggle)
		} finally {
			dropdown.dispose()
			scope.destroy()
			root.remove()
		}
	})
	it('keeps focus on a form field inside a menu that stays open under autoClose outside', () => {
		const root = render(
			'<div class="dropdown"><button id="toggle" type="button" data-bs-toggle="dropdown">Filter</button><div class="dropdown-menu"><form><input id="field" type="text" aria-label="Search"></form></div></div>',
		)
		const toggle = requireValue(root.querySelector<HTMLElement>('#toggle'))
		const field = requireValue(root.querySelector<HTMLElement>('#field'))
		const scope = createVeneer(root, { plugins: createBootstrapPlugins() })
		const dropdown = createBootstrapDropdown(toggle, { autoClose: 'outside', returnFocus: true })
		try {
			dropdown.show()
			field.focus()
			field.click()
			expect(dropdown.isShown()).toBe(true)
			expect(document.activeElement).toBe(field)
		} finally {
			dropdown.dispose()
			scope.destroy()
			root.remove()
		}
	})
	it('returns focus to the outermost toggle on a press inside a nested menu', () => {
		const root = render(SUBMENU_MARKUP)
		const rootToggle = requireValue(root.querySelector<HTMLElement>('#root'))
		const carrier = requireValue(root.querySelector<HTMLElement>('#carrier'))
		const abroad = requireValue(root.querySelector<HTMLElement>('#abroad'))
		const oslo = requireValue(root.querySelector<HTMLElement>('#oslo'))
		const scope = createVeneer(root, { plugins: createBootstrapPlugins() })
		const outer = createBootstrapDropdown(rootToggle, { returnFocus: true })
		const middle = createBootstrapDropdown(carrier, { returnFocus: true })
		const inner = createBootstrapDropdown(abroad, { returnFocus: true })
		try {
			outer.show()
			middle.show()
			inner.show()
			oslo.focus()
			oslo.click()
			expect([outer.isShown(), middle.isShown(), inner.isShown()]).toStrictEqual([
				false,
				false,
				false,
			])
			expect(document.activeElement).toBe(rootToggle)
		} finally {
			inner.dispose()
			middle.dispose()
			outer.dispose()
			scope.destroy()
			root.remove()
		}
	})
	it('leaves focus on an outside control whose press closes the menu', () => {
		const root = render(
			'<div class="dropdown"><button id="toggle" type="button" data-bs-toggle="dropdown">Actions</button><div class="dropdown-menu"><button class="dropdown-item" type="button">Archive</button></div></div><button id="outside" type="button">Outside</button>',
		)
		const toggle = requireValue(root.querySelector<HTMLElement>('#toggle'))
		const outside = requireValue(root.querySelector<HTMLElement>('#outside'))
		const scope = createVeneer(root, { plugins: createBootstrapPlugins() })
		const dropdown = createBootstrapDropdown(toggle, { returnFocus: true })
		try {
			dropdown.show()
			outside.focus()
			outside.click()
			expect(dropdown.isShown()).toBe(false)
			expect(document.activeElement).toBe(outside)
		} finally {
			dropdown.dispose()
			scope.destroy()
			root.remove()
		}
	})
	it.each([
		{
			scenario: 'virtual-reference',
			attributes: {},
			children: ['toggle', 'menu'] as const,
			open(
				oracle: Awaited<ReturnType<typeof createOracle>>,
				expected: HTMLElement,
				actual: HTMLElement,
			) {
				const reference = buildVirtualReference(100, 100)
				oracle.construct(expected, 'Dropdown', { reference }).call('show')
				Reflect.apply(createBootstrapDropdown, undefined, [actual, { position: { reference } }])
				createBootstrapDropdown(actual).show()
			},
		},
		{
			scenario: 'static-config',
			attributes: {
				'data-bs-display': 'static',
				'data-bs-popper-config': '{"modifiers":[{"name":"offset","options":{"offset":[0,20]}}]}',
			},
			children: ['toggle', 'menu'] as const,
			open(
				_oracle: Awaited<ReturnType<typeof createOracle>>,
				expected: HTMLElement,
				actual: HTMLElement,
			) {
				expected.dispatchEvent(createPointerEvent('click'))
				actual.dispatchEvent(createPointerEvent('click'))
			},
		},
		{
			scenario: 'no-menu',
			attributes: {},
			children: ['toggle'] as const,
			open(
				_oracle: Awaited<ReturnType<typeof createOracle>>,
				expected: HTMLElement,
				actual: HTMLElement,
			) {
				expected.dispatchEvent(createPointerEvent('click'))
				actual.dispatchEvent(createPointerEvent('click'))
			},
		},
	])(
		'records the dropdown refusal $scenario in both directions',
		async ({ scenario, attributes, children, open }) => {
			await page.viewport(1000, 800)
			const fixture = buildDropdown()
			fixture.element.style.cssText = 'position:fixed;left:300px;top:200px'
			for (const [name, value] of Object.entries(attributes))
				fixture.toggle.setAttribute(name, value)
			fixture.element.replaceChildren(...children.map((child) => fixture[child]))
			const oracle = await createOracle({
				plugin: 'Dropdown',
				markup: fixture.element.outerHTML,
				frame: {},
			})
			document.body.append(fixture.element)
			const engine = createVeneer(document, { plugins: createBootstrapPlugins() })
			const failures = createRecorder<readonly [unknown]>()
			const expectedFailures = createRecorder<readonly [unknown]>()
			const stopEngine = recordWindowErrors(window, (event) => failures.handler(event.error))
			const stopOracle = recordWindowErrors(oracle.window, (event) =>
				expectedFailures.handler(event.error),
			)
			try {
				expectTypeOf<{ getBoundingClientRect(): DOMRect }>().not.toExtend<
					NonNullable<BootstrapDropdownOptions['reference']>
				>()
				const toggle = requireValue(oracle.root.querySelector<HTMLElement>('[data-bs-toggle]'))
				open(oracle, toggle, fixture.toggle)
				await waitForFrame()
				await waitForFrame()
				const expectedMenu = oracle.root.querySelector<HTMLElement>('.dropdown-menu')
				const expectedFailure = expectedFailures.calls[0]?.[0]
				const failure = failures.calls[0]?.[0]
				const expectedValue =
					scenario === 'virtual-reference'
						? readPlacementPoint(requireValue(expectedMenu))
						: scenario === 'static-config'
							? (expectedMenu?.getAttribute('data-popper-placement') ?? undefined)
							: isObject(expectedFailure)
								? String(Reflect.get(expectedFailure, 'name'))
								: 'unexpected error'
				const actualValue =
					scenario === 'virtual-reference'
						? readPlacementPoint(fixture.menu)
						: scenario === 'static-config'
							? (fixture.menu.getAttribute('data-popper-placement') ?? undefined)
							: isVeneerError(failure)
								? failure.code
								: 'unexpected error'
				const label = `dropdown:${scenario}`
				expect(expectedFailures.count).toBe(scenario === 'no-menu' ? 1 : 0)
				expect(failures.count).toBe(expectedFailures.count)
				const property =
					scenario === 'no-menu'
						? 'errors'
						: scenario === 'virtual-reference'
							? 'position'
							: 'placement'
				const expected = [{ label, results: [{ path: '$', property, value: expectedValue }] }]
				const actual = [{ label, results: [{ path: '$', property, value: actualValue }] }]
				const rows = ledger.rows.filter((row) => row.scenario === label)
				expect(ledger.compare(expected, actual, rows)).toEqual({ differences: [], unused: [] })
				for (const row of rows) {
					expect(
						ledger.compare(
							expected,
							actual,
							rows.filter((candidate) => candidate !== row),
						).differences,
					).toHaveLength(1)
					for (const side of ['bootstrap', 'engine'] as const)
						expect(
							ledger.compare(
								expected,
								actual,
								rows.map((candidate) =>
									candidate === row ? { ...row, [side]: 'wrong' } : candidate,
								),
							).differences.length,
						).toBeGreaterThan(0)
				}
			} finally {
				stopEngine()
				stopOracle()
				new VeneerRegistry(document)
					.component(createBootstrapDropdownPlugin(), fixture.toggle)
					?.dispose()
				engine.destroy()
				fixture.element.remove()
				oracle.destroy()
				await page.viewport(414, 896)
			}
		},
	)
	it.each([
		{ scenario: 'element', attributes: {} },
		{
			scenario: 'update',
			attributes: {},
			async move(scopes: readonly HTMLElement[], update: () => void) {
				for (const scope of scopes) {
					const parent = requireValue(scope.querySelector<HTMLElement>('#dropdown'))
					parent.style.marginTop = '60px'
					parent.style.marginLeft = '0px'
				}
				update()
				await waitForFrame()
				await waitForFrame()
			},
		},
		{ scenario: 'viewport', attributes: { 'data-bs-boundary': 'viewport' } },
		{
			scenario: '#placement-boundary',
			attributes: { 'data-bs-boundary': '#placement-boundary' },
		},
	])('matches factory placement geometry for $scenario', async ({ scenario, attributes, move }) => {
		await page.viewport(1000, 800)
		const root = render(
			'<section id="root"><div id="placement-boundary" style="position:fixed;left:600px;top:200px;width:200px;height:180px;overflow:auto"><div id="dropdown" class="dropdown" style="position:relative;margin-left:170px"><button id="toggle" data-bs-toggle="dropdown">Menu</button><div class="dropdown-menu" style="width:180px"><a class="dropdown-item" href="#">Item</a></div></div></div><div id="reference" style="position:fixed;left:400px;top:400px;width:100px;height:30px"></div></section>',
		)
		const toggle = requireValue(root.querySelector<HTMLElement>('#toggle'))
		for (const [name, value] of Object.entries(attributes)) toggle.setAttribute(name, value)
		const oracle = await createOracle({ plugin: 'Dropdown', markup: root.outerHTML, frame: {} })
		document.body.append(root)
		const component = createBootstrapDropdown(
			toggle,
			scenario === 'element'
				? { reference: requireValue(root.querySelector<HTMLElement>('#reference')) }
				: {},
		)
		const expectedRoot = requireValue(oracle.document.getElementById('root'))
		const handle = oracle.construct(
			requireValue(expectedRoot.querySelector('#toggle')),
			'Dropdown',
			scenario === 'element' ? { reference: expectedRoot.querySelector('#reference') } : {},
		)
		try {
			handle.call('show')
			component.show()
			await waitForFrame()
			await waitForFrame()
			const original = readPlacementGeometry(requireValue(component.menu))
			await move?.([root, expectedRoot], () => {
				handle.call('update')
				component.update()
			})
			const expected = readPlacementGeometry(
				requireValue(expectedRoot.querySelector<HTMLElement>('.dropdown-menu')),
			)
			const actual = readPlacementGeometry(requireValue(component.menu))
			console.info('F8 geometry', scenario, JSON.stringify({ expected, actual }))
			for (const key of ['x', 'y', 'width', 'height', 'right', 'bottom'] as const)
				expect(
					Math.abs(actual.box[key] - expected.box[key]),
					`${scenario}:${key}`,
				).toBeLessThanOrEqual(1)
			expect(actual.placement).toBe(expected.placement)
			expect(scenario !== 'update' || actual.box.y !== original.box.y).toBe(true)
		} finally {
			component.dispose()
			root.remove()
			oracle.destroy()
			await page.viewport(414, 896)
		}
	})
	it('skips touch workaround listeners inside navbar-nav', async () => {
		await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 })
		const markup =
			'<section id="sentinel"></section><ul class="navbar-nav"><li class="dropdown"><button id="toggle" data-bs-toggle="dropdown">Menu</button><div class="dropdown-menu">Item</div></li></ul>'
		const native = await createOracle({ plugin: 'Dropdown', markup })
		const oracle = await createOracle({ plugin: 'Dropdown', markup })
		const component = createBootstrapDropdown(
			requireValue(native.document.querySelector<HTMLElement>('#toggle')),
		)
		try {
			const readings = []
			const toggle = requireValue(oracle.document.getElementById('toggle'))
			for (const realm of [
				{ document: oracle.document, show: oracle.call.bind(oracle, toggle, 'show') },
				{ document: native.document, show: component.show.bind(component) },
			]) {
				expect('ontouchstart' in realm.document.documentElement).toBe(true)
				const sentinel = requireValue(realm.document.getElementById('sentinel'))
				const before = await readTouchListeners(sentinel)
				realm.show()
				readings.push((await readTouchListeners(sentinel)) - before)
			}
			expect(readings).toEqual([0, 0])
		} finally {
			component.dispose()
			native.destroy()
			oracle.destroy()
			await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: false })
		}
	})
	it.each(
		[
			{ method: 'toggle', operation: 'toggle', guarded: true, before: [] },
			{ method: 'show', operation: 'show', guarded: true, before: [] },
			{ method: 'hide', operation: 'hide', guarded: true, before: ['show'] as const },
			{ method: 'closed', operation: 'hide', guarded: false, before: [] },
		].flatMap((row) => ['attribute', 'class'].map((disabled) => ({ ...row, disabled }))),
	)('matches direct guards for $method with $disabled disability', async (row) => {
		const { method, disabled, guarded } = row
		const fixture = buildDropdown()
		fixture.toggle.id = 'toggle'
		fixture.toggle.setAttribute('data-bs-display', 'static')
		const oracle = await createOracle({ plugin: 'Dropdown', markup: fixture.element.outerHTML })
		document.body.append(fixture.element)
		const component = createBootstrapDropdown(fixture.toggle)
		try {
			const expectedRoot = requireValue(oracle.document.getElementById('dropdown'))
			const expectedToggle = requireValue(expectedRoot.querySelector<HTMLElement>('#toggle'))
			for (const operation of row.before) {
				oracle.call(expectedToggle, operation)
				component[operation]()
			}
			for (const toggle of [expectedToggle, fixture.toggle]) {
				toggle.toggleAttribute('disabled', guarded && disabled === 'attribute')
				toggle.classList.toggle('disabled', guarded && disabled === 'class')
			}
			expectedToggle.blur()
			fixture.toggle.blur()
			const steps: readonly OracleStep[] = [
				{ action: 'call', selector: '#toggle', method: row.operation },
			]
			const expected = await runSteps({ ...oracle, root: expectedRoot }, steps)
			const actual = await runSteps(
				{
					root: fixture.element,
					call(_element, operation) {
						if (operation === 'show') component.show()
						else if (operation === 'toggle') component.toggle()
						else component.hide()
					},
				},
				steps,
			)
			expect(ledger.compare(expected, actual, [])).toEqual({ differences: [], unused: [] })
			expect(
				requireValue(actual[0]).results.filter((reading) =>
					/^(events|writes)\[/u.test(reading.property),
				),
			).toEqual([])
			expect(component.isShown()).toBe(method === 'hide')
		} finally {
			component.dispose()
			fixture.element.remove()
			oracle.destroy()
		}
	})
	it('opens a menu used as its own host', async () => {
		const root = render(
			'<div class="dropdown" id="dropdown" style="position:fixed;left:100px;top:100px"><div class="dropdown-menu"><a class="dropdown-item" href="#">Link</a></div></div>',
		)
		const host = requireValue(root.querySelector<HTMLElement>('.dropdown-menu'))
		const oracle = await createOracle({ plugin: 'Dropdown', markup: root.outerHTML, frame: {} })
		document.body.append(root)
		const component = createBootstrapDropdown(host)
		try {
			const expectedRoot = requireValue(oracle.root.querySelector<HTMLElement>('body > div'))
			const steps: readonly OracleStep[] = [
				{ action: 'call', selector: '.dropdown-menu', method: 'show' },
			]
			const expected = await runSteps({ ...oracle, root: expectedRoot }, steps)
			const actual = await runSteps(
				{
					root,
					call() {
						component.show()
					},
				},
				steps,
			)
			expect(ledger.compare(readTipTranscript(expected), readTipTranscript(actual), [])).toEqual({
				differences: [],
				unused: [],
			})
			expect(component.isShown()).toBe(true)
		} finally {
			component.dispose()
			root.remove()
			oracle.destroy()
		}
	})
	it.each([
		{
			order: 'shared',
			markup:
				'<div id="dropdown" class="dropdown"><button id="dropdown1" data-bs-display="static" data-bs-toggle="dropdown">First</button><div id="menu1" class="dropdown-menu">First item</div><button id="dropdown2" data-bs-display="static" data-bs-toggle="dropdown">Second</button><div id="menu2" class="dropdown-menu">Second item</div></div>',
			clicks: ['#dropdown1', '#dropdown2'],
		},
		{
			order: 'previous',
			markup:
				'<div id="dropdown" class="dropdown"><div id="menu1" class="dropdown-menu">First item</div><div id="menu2" class="dropdown-menu">Second item</div><button id="dropdown2" data-bs-display="static" data-bs-toggle="dropdown">Second</button></div>',
			clicks: ['#dropdown2'],
		},
	])('resolves and opens the proper menu with $order markup', async ({ markup, clicks }) => {
		const root = render(markup)
		const oracle = await createOracle({ plugin: 'Dropdown', markup: root.outerHTML })
		document.body.append(root)
		const engine = createVeneer(document, { plugins: createBootstrapPlugins() })
		try {
			const steps = clicks.map((selector): OracleStep => ({ action: 'click', selector }))
			const expected = await runSteps(
				{ ...oracle, root: requireValue(oracle.root.querySelector<HTMLElement>('body > div')) },
				steps,
			)
			const actual = await runSteps({ root, call() {} }, steps)
			expect(ledger.compare(expected, actual, [])).toEqual({ differences: [], unused: [] })
			for (const toggle of root.querySelectorAll<HTMLElement>('[data-bs-toggle]'))
				expect(createBootstrapDropdown(toggle).menu?.id).toBe(toggle.id.replace('dropdown', 'menu'))
			expect(root.querySelector('.dropdown-menu.show')?.id).toBe('menu2')
		} finally {
			engine.destroy()
			root.remove()
			oracle.destroy()
		}
	})
	it('defers the placement attribute until after shown', async () => {
		const fixture = buildDropdown()
		fixture.element.style.cssText = 'position:fixed;left:100px;top:100px'
		const oracle = await createOracle({
			plugin: 'Dropdown',
			markup: fixture.element.outerHTML,
			frame: {},
		})
		document.body.append(fixture.element)
		const component = createBootstrapDropdown(fixture.toggle)
		const expected = createRecorder<readonly [string | null]>()
		const actual = createRecorder<readonly [string | null]>()
		try {
			const toggle = requireValue(oracle.root.querySelector<HTMLElement>('[data-bs-toggle]'))
			const menu = requireValue(oracle.root.querySelector<HTMLElement>('.dropdown-menu'))
			toggle.addEventListener('shown.bs.dropdown', () =>
				expected.handler(menu.getAttribute('data-popper-placement')),
			)
			fixture.toggle.addEventListener('shown.bs.dropdown', () =>
				actual.handler(fixture.menu.getAttribute('data-popper-placement')),
			)
			oracle.call(toggle, 'show')
			component.show()
			expect(expected.calls).toEqual([[null]])
			expect(actual.calls).toEqual(expected.calls)
			await waitForFrame()
			expect(fixture.menu.getAttribute('data-popper-placement')).toBe(
				menu.getAttribute('data-popper-placement'),
			)
		} finally {
			component.dispose()
			fixture.element.remove()
			oracle.destroy()
		}
	})
	it('refreshes construction-time navbar detection only on update', async () => {
		const fixture = buildDropdown()
		const oracle = await createOracle({
			plugin: 'Dropdown',
			markup: fixture.element.outerHTML,
			frame: {},
		})
		document.body.append(fixture.element)
		const component = createBootstrapDropdown(fixture.toggle)
		const expectedRoot = requireValue(oracle.document.getElementById('dropdown'))
		const toggle = requireValue(expectedRoot.querySelector<HTMLElement>('[data-bs-toggle]'))
		const menu = requireValue(expectedRoot.querySelector<HTMLElement>('.dropdown-menu'))
		const handle = oracle.construct(toggle, 'Dropdown')
		try {
			for (const root of [expectedRoot, fixture.element]) {
				const navbar = root.ownerDocument.createElement('nav')
				navbar.className = 'navbar'
				root.before(navbar)
				navbar.append(root)
			}
			for (const { methods, display } of [
				{ methods: ['show'] as const, display: null },
				{ methods: ['update', 'show'] as const, display: 'static' },
			]) {
				for (const method of methods) {
					handle.call(method)
					component[method]()
				}
				expect(menu.getAttribute('data-bs-popper')).toBe(display)
				expect(fixture.menu.getAttribute('data-bs-popper')).toBe(
					menu.getAttribute('data-bs-popper'),
				)
				handle.call('hide')
				component.hide()
			}
		} finally {
			component.dispose()
			fixture.element.parentElement?.remove()
			oracle.destroy()
		}
	})
	it.each(['anchor', 'fieldset'])(
		'matches outside clearing of an open disabled %s',
		async (host) => {
			const root = render(
				host === 'anchor'
					? '<section id="root"><div class="dropdown"><a id="toggle" href="#" data-bs-toggle="dropdown" data-bs-display="static">Menu</a><div class="dropdown-menu">Item</div></div><button id="outside">Outside</button></section>'
					: '<section id="root"><fieldset><div class="dropdown"><button id="toggle" data-bs-toggle="dropdown" data-bs-display="static">Menu</button><div class="dropdown-menu">Item</div></div></fieldset><button id="outside">Outside</button></section>',
			)
			const oracle = await createOracle({ plugin: 'Dropdown', markup: root.outerHTML })
			document.body.append(root)
			const engine = createVeneer(document, { plugins: createBootstrapPlugins() })
			const toggle = requireValue(root.querySelector<HTMLElement>('#toggle'))
			const component = createBootstrapDropdown(toggle)
			try {
				const expectedRoot = requireValue(oracle.root.querySelector<HTMLElement>('body > div'))
				oracle.call(requireValue(expectedRoot.querySelector('#toggle')), 'show')
				component.show()
				for (const scope of [expectedRoot, root])
					requireValue(
						scope.querySelector(host === 'anchor' ? '#toggle' : 'fieldset'),
					).setAttribute('disabled', '')
				const steps: readonly OracleStep[] = [{ action: 'click', selector: '#outside' }]
				const expected = await runSteps({ ...oracle, root: expectedRoot }, steps)
				const actual = await runSteps({ root, call() {} }, steps)
				expect(ledger.compare(expected, actual, [])).toEqual({ differences: [], unused: [] })
				expect(component.isShown()).toBe(host === 'fieldset')
			} finally {
				component.dispose()
				engine.destroy()
				root.remove()
				oracle.destroy()
			}
		},
	)
	it('removes every touch workaround listener after a show nested in the show event', async () => {
		await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 })
		const markup =
			'<section id="sentinel"></section><section><div class="dropdown"><button id="toggle" data-bs-toggle="dropdown">Menu</button><div class="dropdown-menu">Item</div></div></section>'
		const native = await createOracle({ plugin: 'Dropdown', markup })
		const oracle = await createOracle({ plugin: 'Dropdown', markup })
		const component = createBootstrapDropdown(
			requireValue(native.document.querySelector<HTMLElement>('#toggle')),
		)
		const toggle = requireValue(oracle.document.querySelector<HTMLElement>('#toggle'))
		try {
			const readings = []
			for (const realm of [
				{
					document: oracle.document,
					toggle,
					show: oracle.call.bind(oracle, toggle, 'show'),
					hide: oracle.call.bind(oracle, toggle, 'hide'),
				},
				{
					document: native.document,
					toggle: component.element,
					show: component.show.bind(component),
					hide: component.hide.bind(component),
				},
			]) {
				const sentinel = requireValue(realm.document.getElementById('sentinel'))
				const before = await readTouchListeners(sentinel)
				realm.toggle.addEventListener('show.bs.dropdown', () => void realm.show(), { once: true })
				realm.show()
				const shown = (await readTouchListeners(sentinel)) - before
				realm.hide()
				readings.push([shown, (await readTouchListeners(sentinel)) - before])
			}
			expect(readings).toEqual([
				[1, 0],
				[1, 0],
			])
		} finally {
			component.dispose()
			native.destroy()
			oracle.destroy()
			await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: false })
		}
	})

	it('opens under touch emulation in a fresh frame, as Bootstrap does', async () => {
		await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 })
		const markup =
			'<section><div class="dropdown"><button data-bs-toggle="dropdown">Menu</button><div class="dropdown-menu">Menu</div></div></section>'
		const native = await createOracle({ plugin: 'Dropdown', markup })
		const oracle = await createOracle({ plugin: 'Dropdown', markup })
		const toggle = requireValue(native.root.querySelector<HTMLElement>('[data-bs-toggle]'))
		const dropdown = createBootstrapDropdown(toggle)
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
			dropdown.dispose()
			oracle.destroy()
			native.destroy()
			await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: false })
		}
	})

	it('retains the tooltip anchor when a shared dropdown toggle closes', () => {
		const fixture = buildDropdown()
		fixture.toggle.setAttribute('title', 'Hint')
		document.body.append(fixture.element)
		const dropdown = createBootstrapDropdown(fixture.toggle)
		const tooltip = createBootstrapTooltip(fixture.toggle, { animation: false })
		try {
			dropdown.show()
			tooltip.show()
			const tooltipAnchor = requireValue(tooltip.tip).style.getPropertyValue('position-anchor')
			const menuAnchor = fixture.menu.style.getPropertyValue('position-anchor')
			expect(fixture.toggle.style.getPropertyValue('anchor-name').split(/,\s*/u)).toEqual([
				menuAnchor,
				tooltipAnchor,
			])
			dropdown.dispose()
			expect(fixture.toggle.style.getPropertyValue('anchor-name')).toBe(tooltipAnchor)
			expect(tooltip.isShown()).toBe(true)
			tooltip.dispose()
			expect(fixture.toggle.style.getPropertyValue('anchor-name')).toBe('')
		} finally {
			dropdown.dispose()
			tooltip.dispose()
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
		const dropdown = createBootstrapDropdown(fixture.toggle)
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
							results: [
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
							results: [{ path: 'panel', property: 'placement', value: dropdown.placement }],
						},
					],
					ledger.rows.filter((row) => row.scenario === 'floating-direction:dropdown'),
				),
			).toEqual({ differences: [], unused: [] })
		} finally {
			dropdown.dispose()
			oracle.destroy()
			fixture.element.remove()
			document.documentElement.setAttribute('dir', direction ?? '')
			document.documentElement.toggleAttribute('dir', direction !== null)
			await page.viewport(viewport.width, viewport.height)
		}
	})
	it('dismisses an outside click and carries its clickEvent', () => {
		const fixture = buildDropdown()
		document.body.append(fixture.element)
		const events = createRecorder<readonly [Event]>()
		const component = createBootstrapDropdown(fixture.toggle, {
			display: 'static',
			on: { hide: events.handler },
		})
		const controller = new AbortController()
		document.addEventListener('click', (event) => component.dismiss(event), {
			signal: controller.signal,
		})
		try {
			component.show()
			const event = createPointerEvent('click')
			document.body.dispatchEvent(event)
			expect(component.isShown()).toBe(false)
			expect(events.calls[0]?.[0]).toHaveProperty('clickEvent', event)
		} finally {
			controller.abort()
			component.dispose()
			fixture.element.remove()
		}
	})
	it('carries the clickEvent of an outside click to an open submenu too', () => {
		const root = render(SUBMENU_MARKUP)
		const scope = createVeneer(document, { plugins: [createBootstrapDropdownPlugin()] })
		const carrier = requireValue(root.querySelector<HTMLElement>('#carrier'))
		const recorder = createRecorder<readonly [string, unknown]>()
		for (const name of ['hide.bs.dropdown', 'hidden.bs.dropdown'])
			carrier.addEventListener(name, (event) =>
				recorder.handler(event.type, Reflect.get(event, 'clickEvent')),
			)
		try {
			requireValue(root.querySelector<HTMLElement>('#root')).click()
			carrier.click()
			expect(root.querySelector('#second')?.classList.contains('show')).toBe(true)
			const click = new MouseEvent('click', { bubbles: true })
			requireValue(root.querySelector('#page')).dispatchEvent(click)
			expect(recorder.calls).toEqual([
				['hide.bs.dropdown', click],
				['hidden.bs.dropdown', click],
			])
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	it('keeps inside clicks when inside dismissal is disabled', () => {
		const fixture = buildDropdown()
		document.body.append(fixture.element)
		const component = createBootstrapDropdown(fixture.toggle, {
			autoClose: 'outside',
			display: 'static',
		})
		const controller = new AbortController()
		document.addEventListener('click', (event) => component.dismiss(event), {
			signal: controller.signal,
		})
		try {
			component.show()
			fixture.menu.click()
			expect(component.isShown()).toBe(true)
		} finally {
			controller.abort()
			component.dispose()
			fixture.element.remove()
		}
	})
	it('dismisses on a context request as dropdown.md rules for every option', () => {
		const parsed = parseMatrix('dropdown', matrix)
		const rows = filterMatrixRows(parsed, (row) => row.section === 'Context dismissal')
		const closes: Readonly<Record<string, BootstrapDropdownOptions['autoClose']>> = {
			both: true,
			inner: 'inside',
			outer: 'outside',
			neither: false,
		}
		const targets: Readonly<Record<string, string>> = {
			toggle: '[data-bs-toggle]',
			item: '.dropdown-item',
			locked: '[aria-disabled="true"]',
			content: 'p',
			field: 'input',
			page: '[data-page]',
		}
		const subjects = buildMatrixSubjects({
			autoClose: Object.keys(closes),
			release: ['context'],
			target: Object.keys(targets),
		})
		const cases = ([2, -1] as const).flatMap((button) =>
			subjects.map((subject): MatrixCase => {
				const root = render(
					'<div><div class="dropdown"><button type="button" data-bs-toggle="dropdown">Actions</button><div class="dropdown-menu"><button type="button" class="dropdown-item">Archive</button><button type="button" class="dropdown-item" aria-disabled="true">Restore</button><p>Recent files</p><input></div></div><button type="button" data-page>Page</button></div>',
				)
				const component = createBootstrapDropdown(
					requireValue(root.querySelector<HTMLElement>('[data-bs-toggle]')),
					{ autoClose: requireValue(closes[String(subject.autoClose)]) },
				)
				const target = root.querySelector(requireValue(targets[String(subject.target)]))
				try {
					component.show()
					root.addEventListener('contextmenu', (event) => component.dismiss(event))
					requestMenu(requireValue(target), button)
					return { subject, observed: { menu: component.isShown() ? 'open' : 'closed' } }
				} finally {
					component.dispose()
					root.remove()
				}
			}),
		)
		expect(scanMatrix(parsed)).toStrictEqual([])
		expect(scanMatrixSilent(rows, subjects, 'menu')).toStrictEqual([])
		expect(scanMatrixCases(rows, cases)).toStrictEqual([])
	})
	it('closes on an outside Tab keyup and ignores a closed state', () => {
		const fixture = buildDropdown()
		document.body.append(fixture.element)
		const component = createBootstrapDropdown(fixture.toggle, { display: 'static' })
		try {
			component.dismiss(new KeyboardEvent('keyup', { key: 'Tab' }))
			expect(component.isShown()).toBe(false)
			component.show()
			fixture.toggle.classList.add('disabled')
			component.dismiss(new KeyboardEvent('keyup', { key: 'Tab' }))
			expect(component.isShown()).toBe(false)
			fixture.toggle.classList.remove('disabled')
			component.dismiss(new KeyboardEvent('keyup', { key: 'Tab' }))
			expect(component.isShown()).toBe(false)
		} finally {
			component.dispose()
			fixture.element.remove()
		}
	})
	it('matches the ignored secondary-button click and Enter release, then the outside Tab release', async () => {
		const fixture = buildDropdown()
		fixture.toggle.id = 'toggle'
		fixture.toggle.setAttribute('data-bs-display', 'static')
		const outside = document.createElement('button')
		outside.id = 'outside'
		outside.textContent = 'Outside'
		fixture.element.append(outside)
		const steps: readonly OracleStep[] = [
			{ action: 'click', selector: '#toggle' },
			{ action: 'call', selector: '#outside', method: 'secondary-click' },
			{ action: 'key', selector: '#outside', key: 'Enter' },
			{ action: 'key', selector: '#outside', key: 'Tab' },
		]
		const oracle = await createOracle({ plugin: 'Dropdown', markup: fixture.element.outerHTML })
		document.body.append(fixture.element)
		const engine = createVeneer(document, { plugins: createBootstrapPlugins() })
		try {
			const expected = await runSteps(
				{
					...oracle,
					root: requireValue(oracle.document.getElementById('dropdown')),
					call: (element) => {
						element.dispatchEvent(createPointerEvent('click', { button: 2 }))
					},
				},
				steps,
			)
			const actual = await runSteps(
				{
					root: fixture.element,
					call: (element) => {
						element.dispatchEvent(createPointerEvent('click', { button: 2 }))
					},
				},
				steps,
			)
			expect(ledger.compare(expected, actual, [])).toEqual({ differences: [], unused: [] })
			// Control: the menu stays open through the secondary click and the Enter release, and the Tab release closes it.
			for (const transcript of [expected, actual])
				for (const [index, expanded] of [
					[0, 'true'],
					[1, 'true'],
					[2, 'true'],
					[3, 'false'],
				] as const)
					expect(transcript[index]?.results).toContainEqual({
						path: '$/button[1]',
						property: 'aria-expanded',
						value: expanded,
					})
		} finally {
			engine.destroy()
			fixture.element.remove()
			oracle.destroy()
		}
	})
	it('measures destruction from focus against the Bootstrap oracle', async () => {
		const fixture = buildDropdown()
		fixture.toggle.setAttribute('data-bs-display', 'static')
		const oracle = await createOracle({ plugin: 'Dropdown', markup: fixture.element.outerHTML })
		document.body.append(fixture.element)
		const component = createBootstrapDropdown(fixture.toggle)
		const errors = createRecorder<readonly [string]>()
		const engineErrors = createRecorder<readonly [string]>()
		const stopOracle = recordWindowErrors(oracle.window, (event) => errors.handler(event.message))
		const stopEngine = recordWindowErrors(window, (event) => engineErrors.handler(event.message))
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
			fixture.toggle.addEventListener('focus', () => component.dispose(), { once: true })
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
					destroyed: component.isDisposed(),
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
					results: [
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
					results: [
						{ path: '$', property: 'errors', value: 'returns after destroy(), no event, no write' },
					],
				},
			]
			expect(ledger.compare(expected, actual, rows)).toEqual({ differences: [], unused: [] })
			expect(ledger.compare(expected, actual, []).differences).toHaveLength(1)
			expect(ledger.compare(actual, actual, rows).unused).toHaveLength(1)
		} finally {
			stopOracle()
			stopEngine()
			component.dispose()
			fixture.element.remove()
			oracle.destroy()
		}
	})
	it.each([{ removed: false }, { removed: true, detach: (menu: HTMLElement) => menu.remove() }])(
		'clears a retained menu and routes the collapse click; removed: $removed',
		({ detach }) => {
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
			const stop = recordWindowErrors(window, (event) => errors.handler(event.message))
			requireValue(root.querySelector('#following-panel')).addEventListener(
				'show.bs.collapse',
				shows.handler,
			)
			try {
				fixture.toggle.click()
				const component = createBootstrapDropdown(fixture.toggle)
				expect(component.isShown()).toBe(true)
				detach?.(fixture.menu)
				requireValue(root.querySelector<HTMLElement>('[data-bs-toggle="collapse"]')).click()
				expect(errors.calls).toEqual([])
				expect(shows.count).toBe(1)
				expect(component.menu).toBe(fixture.menu)
				expect(component.isShown()).toBe(false)
			} finally {
				stop()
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
		const component = createBootstrapDropdown(fixture.toggle)
		const hidden = createRecorder<readonly [Event]>()
		fixture.toggle.addEventListener('hide.bs.dropdown', hidden.handler)
		try {
			component.show()
			expect(component.isShown()).toBe(true)
			document.body.click()
			expect(component.isShown()).toBe(false)
			expect(hidden.count).toBe(1)
			inner.destroy()
			outer.destroy()
			expect(component.isDisposed()).toBe(false)
		} finally {
			component.dispose()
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
		const component = createBootstrapDropdown(fixture.toggle)
		try {
			const toggle = requireValue(
				oracle.document.querySelector<HTMLElement>('[data-bs-toggle="dropdown"]'),
			)
			const menu = requireValue(oracle.document.querySelector('.dropdown-menu'))
			oracle.call(toggle, 'show')
			component.show()
			expect(menu.classList.contains('show')).toBe(true)
			expect(component.isShown()).toBe(true)
			oracle.document.body.click()
			document.body.click()
			expect(menu.classList.contains('show')).toBe(false)
			expect(component.isShown()).toBe(menu.classList.contains('show'))
		} finally {
			component.dispose()
			engine.destroy()
			fixture.element.remove()
			oracle.destroy()
		}
	})
	it('leaves an open menu open at a dispose, and closed at a hide before it', () => {
		const readings = [false, true].map((hidden) => {
			const fixture = buildDropdown()
			document.body.append(fixture.element)
			const component = createBootstrapDropdown(fixture.toggle)
			try {
				component.show()
				component[hidden ? 'hide' : 'update']()
				component.dispose()
				return [fixture.menu.checkVisibility(), fixture.toggle.getAttribute('aria-expanded')]
			} finally {
				component.dispose()
				fixture.element.remove()
			}
		})
		expect(readings).toStrictEqual([
			[true, 'true'],
			[false, 'false'],
		])
	})
	it('reports DROPDOWN_MENU through the browser error contract', () => {
		const fixture = buildDropdown()
		fixture.menu.remove()
		const component = createBootstrapDropdown(fixture.toggle)
		try {
			const failure = captureError(() => component.show())
			expect(failure).toMatchObject({ name: 'VeneerError', code: 'DROPDOWN_MENU' })
			expect(isVeneerError(failure) && failure.code).toBe('DROPDOWN_MENU')
		} finally {
			component.dispose()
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
			const previous = createBootstrapDropdown(fixture.toggle)
			previous.hide()
			const component = createBootstrapDropdown(fixture.toggle, {
				display: 'static',
				autoClose: 'outside',
			})
			expect(previous.isDisposed()).toBe(true)
			expect(createBootstrapDropdown(fixture.toggle, { autoClose: 'inside' })).toBe(component)
			component.show()
			expect(fixture.menu.getAttribute('data-bs-popper')).toBe('static')
			requireValue(fixture.menu.querySelector('.dropdown-item')).dispatchEvent(
				createPointerEvent('click'),
			)
			expect(component.isShown()).toBe(true)
			document.body.dispatchEvent(createPointerEvent('click'))
			expect(component.isShown()).toBe(false)
		} finally {
			new VeneerRegistry(document)
				.component(createBootstrapDropdownPlugin(), fixture.toggle)
				?.dispose()
			engine.destroy()
			fixture.element.remove()
		}
	})
	it('proves placement departures in both directions', async () => {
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
		const component = createBootstrapDropdown(fixture.toggle)
		const transcripts: Array<readonly TranscriptCheckpoint[]> = []
		try {
			const expectedRoot = requireValue(oracle.document.getElementById('dropdown'))
			for (const root of [expectedRoot, fixture.element]) {
				const toggle = requireValue(root.querySelector('button'))
				const menu = requireValue(root.querySelector<HTMLElement>('.dropdown-menu'))
				const events = createRecorder<readonly [Event]>()
				toggle.addEventListener('shown.bs.dropdown', events.handler, { once: true })
				const show =
					root === fixture.element
						? component.show.bind(component)
						: oracle.call.bind(oracle, toggle, 'show')
				const destroy =
					root === fixture.element
						? component.dispose.bind(component)
						: oracle.call.bind(oracle, toggle, 'dispose')
				show()
				await waitForFrame()
				await waitForFrame()
				await waitForFrame()
				expect(events.count).toBe(1)
				const opened: TranscriptCheckpoint[] = [
					{
						label: 'dropdown:placement',
						results: [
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
				]
				destroy()
				opened.push({
					label: 'dropdown:restore',
					results: [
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
			const rows = ledger.rows.filter((row) =>
				['dropdown:placement', 'dropdown:restore'].includes(row.scenario),
			)
			expect(rows).toHaveLength(7)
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
						results: [
							...checkpoint.results,
							{ path: '$', property: 'undeclared', value: 'mutation' },
						],
					})),
					rows,
				).differences,
			).toHaveLength(2)
		} finally {
			component.dispose()
			createVeneer(document, { plugins: createBootstrapPlugins() }).destroy()
			fixture.element.remove()
			oracle.destroy()
		}
	})
	it.each([
		{
			scenario: 'offset',
			classes: 'dropdown',
			style: 'position:fixed;left:300px;top:300px',
			attributes: { 'data-bs-offset': '10,20' },
		},
		{
			scenario: 'boundary',
			classes: 'dropdown',
			style: 'position:fixed;left:300px;top:300px',
			attributes: {
				'data-bs-popper-config':
					'{"modifiers":[{"name":"preventOverflow","options":{"boundary":"viewport","padding":12}}]}',
			},
		},
		{
			scenario: 'parent',
			classes: 'dropdown',
			style: 'position:fixed;left:300px;top:300px',
			attributes: { 'data-bs-reference': 'parent' },
		},
		{
			scenario: 'flip',
			classes: 'dropend',
			style: 'position:fixed;right:0;top:300px',
			attributes: {},
		},
	])(
		'matches placement inputs through the data API: $scenario',
		async ({ scenario, classes, style, attributes }) => {
			const fixture = buildDropdown()
			fixture.element.className = classes
			fixture.element.style.cssText = style
			for (const [name, value] of Object.entries(attributes))
				fixture.toggle.setAttribute(name, value)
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
						results: checkpoint.results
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
						.results.filter((reading) => /^writes\[\d+\]\.(?!style\.)/u.test(reading.property))
						.map((reading) => ({
							...reading,
							property: reading.property.replace(/^writes\[\d+\]\./u, ''),
						})),
				)
				expect(actualWrites).toEqual(expectedWrites)
				const expectedGeometry = readPlacementGeometry(
					requireValue(expectedRoot.querySelector<HTMLElement>('.dropdown-menu')),
				)
				const actualGeometry = readPlacementGeometry(fixture.menu)
				for (const key of ['x', 'y', 'width', 'height', 'right', 'bottom'] as const)
					expect(
						Math.abs(actualGeometry.box[key] - expectedGeometry.box[key]),
						`${scenario}:${key}`,
					).toBeLessThanOrEqual(1)
			} finally {
				new VeneerRegistry(document)
					.component(createBootstrapDropdownPlugin(), fixture.toggle)
					?.dispose()
				engine.destroy()
				fixture.element.remove()
				oracle.destroy()
			}
		},
	)
	const TOGGLE: OracleStep = { action: 'click', selector: '#toggle' }
	const FIRST: OracleStep = { action: 'click', selector: '#first' }
	const OUTSIDE: OracleStep = { action: 'click', selector: '#outside' }
	const KEYS: readonly OracleStep[] = [
		{ action: 'key', selector: '#toggle', key: 'ArrowUp' },
		{ action: 'key', selector: '#second', key: 'ArrowDown' },
		{ action: 'key', selector: '#second', key: 'ArrowUp' },
		{ action: 'key', selector: '#first', key: 'ArrowUp' },
		{ action: 'key', selector: '#first', key: 'Escape' },
		{ action: 'key', selector: '#toggle', key: 'ArrowDown' },
		{ action: 'key', selector: '#input', key: 'ArrowDown' },
		{ action: 'key', selector: '#input', key: 'Escape' },
	]
	it.each([
		{ scenario: 'true', close: 'true', steps: [TOGGLE, FIRST, OUTSIDE, TOGGLE] },
		{
			// The docs: the dropdown can always be closed with Esc, data-bs-auto-close="false" included.
			scenario: 'false',
			close: 'false',
			steps: [
				TOGGLE,
				FIRST,
				OUTSIDE,
				{ action: 'key' as const, selector: '#first', key: 'Escape' },
				TOGGLE,
			],
		},
		{ scenario: 'inside', close: 'inside', steps: [TOGGLE, FIRST, TOGGLE, OUTSIDE, TOGGLE] },
		{ scenario: 'outside', close: 'outside', steps: [TOGGLE, FIRST, OUTSIDE, TOGGLE] },
		{
			scenario: 'form',
			steps: [TOGGLE, { action: 'click' as const, selector: '#input' }, OUTSIDE, TOGGLE],
		},
		{
			scenario: 'select',
			steps: [TOGGLE, { action: 'click' as const, selector: '#select' }, OUTSIDE, TOGGLE],
		},
		{
			scenario: 'option',
			steps: [TOGGLE, { action: 'click' as const, selector: '#option' }, OUTSIDE, TOGGLE],
		},
		{
			scenario: 'textarea',
			steps: [TOGGLE, { action: 'click' as const, selector: '#textarea' }, OUTSIDE, TOGGLE],
		},
		{
			scenario: 'Tab',
			steps: [
				TOGGLE,
				{ action: 'key' as const, selector: '#first', key: 'Tab' },
				{ action: 'key' as const, selector: '#outside', key: 'Tab' },
			],
		},
		{ scenario: 'keys', steps: KEYS },
		{
			scenario: 'hidden keys',
			leading:
				'<li><button class="dropdown-item d-none">Hidden button</button><a class="dropdown-item" href="#" style="display:none">Hidden link</a><a class="dropdown-item" href="#" style="visibility:hidden">Invisible link</a></li>',
			steps: KEYS,
		},
		{
			// The docs' Disabled example (.dropdown-item.disabled) beside a :disabled button, between the enabled items.
			scenario: 'disabled keys',
			between:
				'<li><a class="dropdown-item disabled" aria-disabled="true">Disabled link</a></li><li><button class="dropdown-item" disabled>Disabled button</button></li>',
			steps: KEYS,
		},
		{ scenario: 'navbar', navbar: true, steps: [TOGGLE, FIRST, OUTSIDE, TOGGLE] },
		{ scenario: 'disabled', disabled: true, steps: [TOGGLE, FIRST, OUTSIDE, TOGGLE] },
		{
			scenario: 'show veto',
			vetoes: ['show.bs.dropdown'],
			steps: [TOGGLE, FIRST, OUTSIDE, TOGGLE],
		},
		{
			scenario: 'hide veto',
			vetoes: ['hide.bs.dropdown'],
			steps: [TOGGLE, FIRST, OUTSIDE, TOGGLE],
		},
		{
			scenario: 'destroy',
			steps: [TOGGLE, { action: 'call' as const, selector: '#toggle', method: 'dispose' }],
		},
	])('matches static interactions: $scenario', async (row) => {
		const { navbar = false, disabled = false, vetoes = [], steps } = row
		const fixture = buildDropdown()
		fixture.toggle.id = 'toggle'
		fixture.element.classList.toggle('navbar', navbar)
		fixture.toggle.disabled = disabled
		for (const [name, value] of Object.entries({
			...(navbar ? {} : { 'data-bs-display': 'static' }),
			...(row.close === undefined ? {} : { 'data-bs-auto-close': row.close }),
		}))
			fixture.toggle.setAttribute(name, value)
		fixture.menu.innerHTML = `${row.leading ?? ''}<li><button class="dropdown-item" id="first">First</button></li>${row.between ?? ''}<li><button class="dropdown-item" id="second">Second</button></li><li><input id="input"><select id="select"><option id="option">Choice</option></select><textarea id="textarea"></textarea></li>`
		const outside = document.createElement('button')
		outside.id = 'outside'
		outside.textContent = 'Outside'
		fixture.element.append(outside)
		const oracle = await createOracle({ plugin: 'Dropdown', markup: fixture.element.outerHTML })
		document.body.append(fixture.element)
		const engine = createVeneer(document, { plugins: createBootstrapPlugins() })
		const controller = new AbortController()
		try {
			const propagation = createRecorder<readonly [string]>()
			for (const root of [
				requireValue(oracle.document.getElementById('dropdown')),
				fixture.element,
			]) {
				root.addEventListener('keydown', () => propagation.handler('parent'), {
					signal: controller.signal,
				})
				root.ownerDocument.body.addEventListener('keydown', () => propagation.handler('outer'), {
					signal: controller.signal,
				})
			}
			for (const name of vetoes) {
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
			const expectedPropagation = [...propagation.calls]
			propagation.clear()
			oracle.destroy()
			const actual = await runSteps(
				{
					root: fixture.element,
					call(element, method) {
						if (element instanceof HTMLElement && method === 'dispose')
							createBootstrapDropdown(element).dispose()
					},
				},
				steps,
			)
			expect(ledger.compare(expected, actual, [])).toEqual({ differences: [], unused: [] })
			expect(propagation.calls).toEqual(expectedPropagation)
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
			new VeneerRegistry(document)
				.component(createBootstrapDropdownPlugin(), fixture.toggle)
				?.dispose()
			engine.destroy()
			root.remove()
			oracle.destroy()
		}
	})

	it.each([
		{ disabled: false },
		{
			disabled: true,
			prepare(toggle: HTMLButtonElement) {
				const unavailable = toggle.cloneNode(true)
				if (!(unavailable instanceof HTMLButtonElement)) throw new Error('Missing button clone')
				unavailable.id = 'unavailable'
				unavailable.disabled = true
				toggle.before(unavailable)
			},
		},
	])(
		'resolves the enabled menu toggle for Escape with a preceding disabled toggle: $disabled',
		async ({ prepare }) => {
			const fixture = buildDropdown()
			fixture.toggle.id = 'toggle'
			fixture.toggle.setAttribute('data-bs-display', 'static')
			const item = requireValue(fixture.menu.querySelector<HTMLElement>('.dropdown-item'))
			item.id = 'item'
			prepare?.(fixture.toggle)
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
						.results.filter((reading) => /^events\[\d+\]\.name$/u.test(reading.property))
						.map((reading) => reading.value),
				).toEqual(['hide.bs.dropdown', 'hidden.bs.dropdown'])
				oracle.destroy()
				const actual = await runSteps({ root: fixture.element, call() {} }, steps)
				expect(ledger.compare(expected, actual, [])).toEqual({ differences: [], unused: [] })
			} finally {
				new VeneerRegistry(document)
					.component(createBootstrapDropdownPlugin(), fixture.toggle)
					?.dispose()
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
		const component = createBootstrapDropdown(fixture.toggle, {
			display: 'static',
			on: { shown: hook.handler },
		})
		try {
			expect(createBootstrapDropdown(fixture.toggle)).toBe(component)
			component.show()
			expect(component.isShown()).toBe(true)
			expect(component.menu).toBe(fixture.menu)
			expect(component.placement).toBeUndefined()
			expect(hook.count).toBe(1)
			component.hide()
			component.dispose()
			component.dispose()
			component.show()
			expect(component.isDisposed()).toBe(true)
			expect(component.isShown()).toBe(false)
			fixture.toggle.dispatchEvent(new Event('shown.bs.dropdown'))
			expect(hook.count).toBe(1)
			expect(createBootstrapDropdown(fixture.toggle)).not.toBe(component)
		} finally {
			new VeneerRegistry(document)
				.component(createBootstrapDropdownPlugin(), fixture.toggle)
				?.dispose()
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
				results: [...checkpoint.results, { path: '$', property: 'data-planted', value: 'wrong' }],
			}))
			expect(ledger.compare(expected, planted, []).differences.length).toBeGreaterThan(0)
		} finally {
			new VeneerRegistry(document)
				.component(createBootstrapDropdownPlugin(), fixture.toggle)
				?.dispose()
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
			fixture.menu.className = `dropdown-menu ${alignment}`.trimEnd()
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
					.results.filter((reading) =>
						/^writes\[\d+\]\.data-popper-placement\.(before|after)$/u.test(reading.property),
					)
					.map((reading) => ({
						path: reading.path,
						property: reading.property.replace(/^writes\[\d+\]\./u, ''),
						value: reading.value,
					}))
				const after = requireValue(actual[0])
					.results.filter((reading) =>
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
						.results.filter((reading) => /^writes\[\d+\]\.(?!style\.)/u.test(reading.property))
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
					requireValue(transcript[0]).results.filter(
						(reading) => !reading.property.startsWith('writes[') && reading.property !== 'style',
					),
				)
				expect(actualState).toEqual(expectedState)
			} finally {
				new VeneerRegistry(document)
					.component(createBootstrapDropdownPlugin(), fixture.toggle)
					?.dispose()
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
			const automatic = createBootstrapDropdown(host)
			const configured = createBootstrapDropdown(host, { on: { show: first.handler } })
			expect(automatic.isDisposed()).toBe(true)
			expect(configured).not.toBe(automatic)
			expect(createBootstrapDropdown(host, { on: { show: second.handler } })).toBe(configured)
			host.dispatchEvent(new Event('show.bs.dropdown'))
			expect(first.count).toBe(1)
			expect(second.count).toBe(0)
		} finally {
			new VeneerRegistry(document).component(createBootstrapDropdownPlugin(), host)?.dispose()
			scope.destroy()
			root.remove()
		}
	})

	it('records the submenu departures: a click, a mouse rest, Right, Down, Up, Left, and Escape', async () => {
		// Only a submenu at the side of its item closes under a rest beside it, so the page is wide.
		await page.viewport(1280, 844)
		const oracle = await createOracle({ plugin: 'Dropdown', markup: SUBMENU_MARKUP })
		const root = render(SUBMENU_MARKUP)
		const scope = createVeneer(root, { plugins: createBootstrapPlugins() })
		try {
			const transcripts: TranscriptCheckpoint[][] = []
			// Each side opens the submenu by its own key.
			for (const [container, key] of [
				[oracle.root, 'ArrowDown'],
				[root, 'ArrowRight'],
			] as const) {
				const [toggle, opener, beside, north, outside] = [
					'#root',
					'#carrier',
					'#track',
					'#north',
					'#page',
				].map((selector) => requireValue(container.querySelector<HTMLElement>(selector)))
				const click = [new MouseEvent('click', { bubbles: true, cancelable: true })]
				const hover = ['pointerover', 'mouseover', 'pointermove', 'mousemove'].map((name) =>
					createPointerEvent(name, { bubbles: true, pointerType: 'mouse' }),
				)
				const [right, down, up, left, inner, escape] = [
					'ArrowRight',
					'ArrowDown',
					'ArrowUp',
					'ArrowLeft',
					'Escape',
					'Escape',
				].map((name) => [createKeyboardEvent('keydown', { key: name })])
				const readings: Array<{ path: string; property: string; value: string }> = []
				// Each act: the keys that open the submenu first, the focus, then where its events land.
				for (const [property, keys, focus, target, events] of [
					['click', [], opener, opener, click],
					['ArrowRight', [], opener, opener, right],
					['ArrowDown', [], opener, opener, down],
					['ArrowUp', [], opener, opener, up],
					['rest', [], opener, opener, hover],
					['beside', [key], north, beside, hover],
					['ArrowLeft', [key], north, north, left],
					['Escape inside', [key], north, north, inner],
					['Escape', [key], opener, opener, escape],
				] as const) {
					toggle?.click()
					opener?.focus()
					for (const name of keys)
						opener?.dispatchEvent(createKeyboardEvent('keydown', { key: name }))
					focus?.focus()
					expect(container.ownerDocument.activeElement).toBe(focus)
					for (const event of requireValue(events)) target?.dispatchEvent(event)
					await waitForDelay(BOOTSTRAP_DROPDOWN_HOVER_DELAY + 30)
					const open = ['#first', '#second'].map(
						(menu) => container.querySelector(menu)?.classList.contains('show') === true,
					)
					readings.push({ path: '$', property, value: open.join(',') })
					outside?.click()
					expect(container.querySelector('.show')).toBeNull()
				}
				transcripts.push([{ label: 'dropdown:submenu', results: readings }])
			}
			const expected = requireValue(transcripts[0])
			const actual = requireValue(transcripts[1])
			const rows = ledger.rows.filter((row) => row.scenario === 'dropdown:submenu')
			expect(ledger.compare(expected, actual, rows)).toEqual({ differences: [], unused: [] })
			expect(rows).toHaveLength(8)
			expect(ledger.compare(expected, actual, []).differences).toHaveLength(8)
			// Inside the submenu, Escape is the key of Bootstrap that closes that level alone.
			expect(expected[0]?.results).toContainEqual({
				path: '$',
				property: 'Escape inside',
				value: 'true,false',
			})
		} finally {
			scope.destroy()
			root.remove()
			oracle.destroy()
			await page.viewport(414, 896)
		}
	})

	it.each([
		{
			close: 'outside',
			acts: [
				['item', '#north', 'touch'],
				['second press', '#carrier', 'mouse'],
				['tap beside', '#track', 'touch'],
				['field', '#fragile', 'mouse'],
			],
		},
		{
			close: 'false',
			acts: [
				['item', '#north', 'touch'],
				['page', '#page', 'touch'],
				['second press', '#carrier', 'mouse'],
				['tap beside', '#track', 'touch'],
				['field', '#fragile', 'mouse'],
			],
		},
		{
			close: 'inside',
			acts: [
				['page', '#page', 'touch'],
				['field', '#fragile', 'mouse'],
			],
		},
		{ close: 'true', acts: [['field', '#fragile', 'mouse']] },
	] as const)(
		'records the submenu departures under a root auto-close of $close: a press on an item, beside it, or on the page',
		async ({ close, acts }) => {
			const markup = SUBMENU_MARKUP.replace(
				'id="root"',
				`id="root" data-bs-auto-close="${close}"`,
			).replace(
				'id="first">',
				'id="first"><input type="checkbox" class="form-check-input" aria-label="Fragile" id="fragile">',
			)
			const oracle = await createOracle({ plugin: 'Dropdown', markup })
			const root = render(markup)
			const scope = createVeneer(root, { plugins: createBootstrapPlugins() })
			try {
				// Each side opens the submenu by its own key, because a click on its item closes the root in Bootstrap.
				const transcripts = (
					[
						[oracle.root, 'ArrowDown'],
						[root, 'ArrowRight'],
					] as const
				).map(([container, key]) => {
					const [toggle, opener] = ['#root', '#carrier'].map((selector) =>
						requireValue(container.querySelector<HTMLElement>(selector)),
					)
					const results = acts.map(([property, selector, pointerType]) => {
						requireValue(toggle).click()
						requireValue(opener).focus()
						requireValue(opener).dispatchEvent(createKeyboardEvent('keydown', { key }))
						expect(container.querySelector('#first.show #second.show')).not.toBeNull()
						requireValue(container.querySelector(selector)).dispatchEvent(
							createPointerEvent('click', { bubbles: true, cancelable: true, pointerType }),
						)
						const open = ['#first', '#second'].map(
							(menu) => container.querySelector(menu)?.classList.contains('show') === true,
						)
						// A press on the page closes no root menu here, so the root toggle ends each act.
						requireValue(toggle).click()
						expect(container.querySelector('.show')).toBeNull()
						return { path: '$', property, value: open.join(',') }
					})
					return [{ label: `dropdown:${close}`, results }]
				})
				const expected = requireValue(transcripts[0])
				const actual = requireValue(transcripts[1])
				const rows = ledger.rows.filter((row) => row.scenario === `dropdown:${close}`)
				expect(ledger.compare(expected, actual, rows)).toEqual({ differences: [], unused: [] })
				expect(rows).toHaveLength(acts.length)
				expect(ledger.compare(expected, actual, []).differences).toHaveLength(acts.length)
			} finally {
				scope.destroy()
				root.remove()
				oracle.destroy()
			}
		},
	)

	it('records the nested close departures: a root menu closes every submenu inside it, within its own close', async () => {
		const markup = SUBMENU_MARKUP.replace('id="papers"', 'id="papers" data-bs-auto-close="false"')
		const oracle = await createOracle({ plugin: 'Dropdown', markup })
		const root = render(markup)
		const scope = createVeneer(root, { plugins: createBootstrapPlugins() })
		try {
			const transcripts = (
				[
					[oracle.root, 'ArrowDown'],
					[root, 'ArrowRight'],
				] as const
			).map(([container, key]) => {
				const sent: string[] = []
				for (const [name, selector] of [
					['root', '#root'],
					['submenu', '#carrier'],
				] as const)
					for (const phase of ['hide', 'hidden'])
						container
							.querySelector(selector)
							?.addEventListener(`${phase}.bs.dropdown`, () => sent.push(`${name} ${phase}`))
				// Each act: the submenu it opens by its item, then where its event lands.
				const results = (
					[
						['page', '#carrier', '#second', '#page', new MouseEvent('click', { bubbles: true })],
						[
							'Escape',
							'#carrier',
							'#second',
							'#root',
							createKeyboardEvent('keydown', { key: 'Escape' }),
						],
						[
							'own auto-close',
							'#papers',
							'#other',
							'#page',
							new MouseEvent('click', { bubbles: true }),
						],
					] as const
				).map(([property, selector, submenu, target, event]) => {
					const opener = requireValue(container.querySelector<HTMLElement>(selector))
					requireValue(container.querySelector<HTMLElement>('#root')).click()
					opener.focus()
					opener.dispatchEvent(createKeyboardEvent('keydown', { key }))
					expect(container.querySelector(`#first.show ${submenu}.show`)).not.toBeNull()
					requireValue(container.querySelector(target)).dispatchEvent(event)
					const open = ['#first', submenu].map(
						(menu) => container.querySelector(menu)?.classList.contains('show') === true,
					)
					return { path: '$', property, value: open.join(',') }
				})
				const order = { path: '$', property: 'order', value: sent.slice(0, 4).join(', ') }
				return [{ label: 'dropdown:nested', results: [...results, order] }]
			})
			const expected = requireValue(transcripts[0])
			const actual = requireValue(transcripts[1])
			const rows = ledger.rows.filter((row) => row.scenario === 'dropdown:nested')
			expect(ledger.compare(expected, actual, rows)).toEqual({ differences: [], unused: [] })
			expect(rows).toHaveLength(3)
			expect(ledger.compare(expected, actual, []).differences).toHaveLength(3)
		} finally {
			scope.destroy()
			root.remove()
			oracle.destroy()
		}
	})

	it('records the submenu departures of real keys and of the focus: Enter, Space, a mouse rest, and Escape elsewhere', async () => {
		await page.viewport(1280, 844)
		const markup = SUBMENU_MARKUP.replace('id="root"', 'id="root" data-bs-auto-close="outside"')
		const oracle = await createOracle({ plugin: 'Dropdown', markup })
		const root = render(markup)
		const scope = createVeneer(root, { plugins: createBootstrapPlugins() })
		try {
			const transcripts: TranscriptCheckpoint[][] = []
			for (const [container, key] of [
				[oracle.root, 'ArrowDown'],
				[root, 'ArrowRight'],
			] as const) {
				const [toggle, opener, beside, north, outside] = [
					'#root',
					'#carrier',
					'#track',
					'#north',
					'#page',
				].map((selector) => requireValue(container.querySelector<HTMLElement>(selector)))
				const readings: Array<{ path: string; property: string; value: string | undefined }> = []
				for (const [property, press] of [
					['Enter', '{Enter}'],
					['Space', ' '],
				] as const) {
					toggle?.click()
					opener?.focus()
					await userEvent.keyboard(press)
					expect(container.querySelector('#first.show #second.show')).not.toBeNull()
					readings.push({
						path: '$',
						property,
						value: container.ownerDocument.activeElement?.id,
					})
					opener?.focus()
					await userEvent.keyboard(press)
					const open = ['#first', '#second'].map(
						(menu) => container.querySelector(menu)?.classList.contains('show') === true,
					)
					readings.push({ path: '$', property: `second ${property}`, value: open.join(',') })
					outside?.click()
					expect(container.querySelector('.show')).toBeNull()
				}
				toggle?.click()
				opener?.focus()
				opener?.dispatchEvent(createKeyboardEvent('keydown', { key }))
				north?.focus()
				beside?.dispatchEvent(
					createPointerEvent('pointermove', { bubbles: true, pointerType: 'mouse' }),
				)
				await waitForDelay(BOOTSTRAP_DROPDOWN_HOVER_DELAY + 30)
				readings.push({
					path: '$',
					property: 'rest',
					value: container.ownerDocument.activeElement?.id,
				})
				outside?.click()
				expect(container.querySelector('.show')).toBeNull()
				toggle?.click()
				outside?.focus()
				expect(container.querySelector('#first.show')).not.toBeNull()
				await userEvent.keyboard('{Escape}')
				readings.push({
					path: '$',
					property: 'Escape elsewhere',
					value: String(container.querySelector('#first')?.classList.contains('show')),
				})
				transcripts.push([{ label: 'dropdown:keys', results: readings }])
			}
			const expected = requireValue(transcripts[0])
			const actual = requireValue(transcripts[1])
			const rows = ledger.rows.filter((row) => row.scenario === 'dropdown:keys')
			expect(ledger.compare(expected, actual, rows)).toEqual({ differences: [], unused: [] })
			expect(rows).toHaveLength(6)
			expect(ledger.compare(expected, actual, []).differences).toHaveLength(6)
		} finally {
			scope.destroy()
			root.remove()
			oracle.destroy()
			await page.viewport(414, 896)
		}
	})

	it.each([
		{
			property: 'inline',
			width: 390,
			narrow: 390,
			left: 0,
			from: 'class="dropdown-menu"',
			to: 'class="dropdown-menu" style="min-width:15rem"',
		},
		{
			property: 'navbar',
			width: 1280,
			narrow: 1280,
			left: 500,
			from: 'class="dropdown d-inline-block"',
			to: 'class="navbar d-inline-block"',
		},
		{
			property: 'display',
			width: 1280,
			narrow: 1280,
			left: 500,
			from: 'id="carrier"',
			to: 'id="carrier" data-bs-display="static"',
		},
		{
			property: 'config',
			width: 1280,
			narrow: 1280,
			left: 500,
			from: 'id="carrier"',
			to: `id="carrier" data-bs-popper-config='{"placement":"left-start"}'`,
		},
		{
			// The narrow window has room for the submenu at the left side alone.
			property: 'resize',
			width: 1280,
			narrow: 760,
			left: 500,
			from: 'id="carrier"',
			to: 'id="carrier"',
		},
	])(
		'records the submenu placement departure: $property',
		async ({ property, width, narrow, left, from, to }) => {
			await page.viewport(width, 844)
			const markup = `<div style="position:absolute;top:0;left:${left}px">${SUBMENU_MARKUP.replaceAll(from, to)}</div>`
			const oracle = await createOracle({ plugin: 'Dropdown', markup, frame: {} })
			const root = render(markup)
			const scope = createVeneer(root, { plugins: createBootstrapPlugins() })
			try {
				const transcripts: TranscriptCheckpoint[][] = []
				for (const [container, key] of [
					[oracle.root, 'ArrowDown'],
					[root, 'ArrowRight'],
				] as const) {
					const opener = requireValue(container.querySelector<HTMLElement>('#carrier'))
					requireValue(container.querySelector<HTMLElement>('#root')).click()
					opener.focus()
					opener.dispatchEvent(createKeyboardEvent('keydown', { key }))
					await waitForFrame()
					await waitForFrame()
					await oracle.resize(narrow, 844)
					await page.viewport(narrow, 844)
					await waitForFrame()
					await waitForFrame()
					await waitForFrame()
					const submenu = requireValue(container.querySelector('#second.show'))
					const value = submenu.getAttribute('data-popper-placement') ?? undefined
					transcripts.push([{ label: 'dropdown:side', results: [{ path: '$', property, value }] }])
					await oracle.resize(width, 844)
					await page.viewport(width, 844)
				}
				const expected = requireValue(transcripts[0])
				const actual = requireValue(transcripts[1])
				const rows = ledger.rows.filter(
					(row) => row.scenario === 'dropdown:side' && row.path === `$::${property}`,
				)
				expect(ledger.compare(expected, actual, rows)).toEqual({ differences: [], unused: [] })
				expect(rows).toHaveLength(1)
				expect(ledger.compare(expected, actual, []).differences).toHaveLength(1)
			} finally {
				scope.destroy()
				root.remove()
				oracle.destroy()
				await page.viewport(414, 896)
			}
		},
	)

	it('records the locked item departure: a click keeps the menu open and runs no default action', async () => {
		const oracle = await createOracle({ plugin: 'Dropdown', markup: SUBMENU_MARKUP })
		const root = render(SUBMENU_MARKUP)
		const scope = createVeneer(root, { plugins: createBootstrapPlugins() })
		try {
			const transcripts = [oracle.root, root].map((container) => {
				const [toggle, menu, item, opener, submenu, outside] = [
					'#root',
					'#first',
					'#track',
					'#carrier',
					'#second',
					'#page',
				].map((selector) => requireValue(container.querySelector<HTMLElement>(selector)))
				const press = createPointerEvent('click', { bubbles: true, cancelable: true })
				requireValue(toggle).click()
				requireValue(item).setAttribute('aria-disabled', 'true')
				requireValue(item).dispatchEvent(press)
				const click = String(requireValue(menu).classList.contains('show'))
				requireValue(outside).click()
				requireValue(toggle).click()
				requireValue(opener).setAttribute('aria-disabled', 'true')
				requireValue(opener).click()
				const open = [menu, submenu].map((level) => level?.classList.contains('show') === true)
				return [
					{
						label: 'dropdown:locked',
						results: [
							{ path: '$', property: 'click', value: click },
							{ path: '$', property: 'prevented', value: String(press.defaultPrevented) },
							{ path: '$', property: 'opener', value: open.join(',') },
						],
					},
				]
			})
			const expected = requireValue(transcripts[0])
			const actual = requireValue(transcripts[1])
			const rows = ledger.rows.filter((row) => row.scenario === 'dropdown:locked')
			expect(ledger.compare(expected, actual, rows)).toEqual({ differences: [], unused: [] })
			expect(rows).toHaveLength(3)
			expect(ledger.compare(expected, actual, []).differences).toHaveLength(3)
		} finally {
			scope.destroy()
			root.remove()
			oracle.destroy()
		}
	})

	it.each([
		{ width: 1280, stands: 'side', placement: 'right-start' },
		{ width: 390, stands: 'inline', placement: undefined },
	] as const)(
		'opens three levels by the keys at $width px with every submenu $stands, and closes them one by one',
		async ({ width, stands, placement }) => {
			await page.viewport(width, 844)
			const root = render(SUBMENU_MARKUP)
			const scope = createVeneer(root, { plugins: createBootstrapPlugins() })
			const levels = ['root', 'carrier', 'abroad'].map((id) =>
				requireValue(root.querySelector<HTMLElement>(`#${id}`)),
			)
			const menus = ['first', 'second', 'third'].map((id) =>
				requireValue(root.querySelector<HTMLElement>(`#${id}`)),
			)
			const classes = menus.map((menu) => menu.className)
			for (const menu of menus) menu.style.minWidth = width === 390 ? '15rem' : ''
			// A scrolled page stands its document edge off the view the sides are measured against.
			root.style.paddingBlock = '1200px'
			levels[0]?.scrollIntoView({ behavior: 'instant', block: 'center' })
			try {
				levels[0]?.focus()
				await pressKeys('{ArrowDown}{ArrowDown}{ArrowRight}{ArrowDown}{Enter}')
				await waitForFrame()
				expect(document.activeElement?.id).toBe('oslo')
				expect(levels.map((level) => level.getAttribute('aria-expanded'))).toStrictEqual([
					'true',
					'true',
					'true',
				])
				const boxes = menus.map((menu) => menu.getBoundingClientRect())
				for (const [index, level] of levels.slice(1).entries()) {
					const item = level.getBoundingClientRect()
					const outer = requireValue(boxes[index])
					const inner = requireValue(boxes[index + 1])
					const dropdown = createBootstrapDropdown(level)
					expect(dropdown.placement).toBe(placement)
					expect(
						{
							side: [inner.left - item.right > 0, Math.abs(inner.top - item.top) < 12],
							inline: [inner.left - item.left === 16, inner.top === item.bottom],
						}[stands],
					).toStrictEqual([true, true])
					expect(inner.bottom <= outer.bottom).toBe(stands === 'inline')
					expect(inner.right).toBeLessThanOrEqual(width)
				}
				await pressKeys('{ArrowLeft}')
				expect(document.activeElement).toBe(levels[2])
				expect(menus.map((menu) => menu.classList.contains('show'))).toStrictEqual([
					true,
					true,
					false,
				])
				await pressKeys('{Escape}')
				expect(document.activeElement).toBe(levels[1])
				expect(menus.map((menu) => menu.classList.contains('show'))).toStrictEqual([
					true,
					false,
					false,
				])
				await pressKeys('{ArrowLeft}')
				expect(document.activeElement).toBe(levels[1])
				await pressKeys('{Escape}')
				expect(document.activeElement).toBe(levels[0])
				expect(menus.map((menu) => menu.className)).toStrictEqual(classes)
			} finally {
				scope.destroy()
				root.remove()
				await page.viewport(414, 896)
			}
		},
	)

	it('exchanges Right and Left in a right-to-left document and opens a submenu at the left', async () => {
		await page.viewport(1280, 844)
		document.documentElement.dir = 'rtl'
		const root = render(SUBMENU_MARKUP)
		const scope = createVeneer(root, { plugins: createBootstrapPlugins() })
		const opener = requireValue(root.querySelector<HTMLElement>('#carrier'))
		try {
			createBootstrapDropdown(requireValue(root.querySelector<HTMLElement>('#root'))).show()
			opener.focus()
			await pressKeys('{ArrowRight}')
			expect(createBootstrapDropdown(opener).isShown()).toBe(false)
			await pressKeys('{ArrowLeft}')
			await waitForFrame()
			expect(document.activeElement?.id).toBe('north')
			expect(createBootstrapDropdown(opener).placement).toBe('left-start')
			await pressKeys('{ArrowRight}')
			expect(document.activeElement).toBe(opener)
		} finally {
			scope.destroy()
			root.remove()
			document.documentElement.dir = 'ltr'
			await page.viewport(414, 896)
		}
	})

	it('opens on the rest of a real mouse, closes the submenu beside it, and brings focus out of the one it closes', async () => {
		await page.viewport(1280, 844)
		const root = render(SUBMENU_MARKUP)
		const scope = createVeneer(root, { plugins: createBootstrapPlugins() })
		const [toggle, carrier, papers, track, north] = [
			'#root',
			'#carrier',
			'#papers',
			'#track',
			'#north',
		].map((selector) => requireValue(root.querySelector<HTMLElement>(selector)))
		const shown = createRecorder<readonly [Event]>()
		try {
			await userEvent.click(requireValue(toggle))
			carrier?.addEventListener('shown.bs.dropdown', shown.handler)
			await userEvent.hover(requireValue(carrier))
			expect(shown.count).toBe(0)
			await waitForCondition('the rest opens Carrier', () => shown.count === 1)
			expect(document.activeElement).toBe(carrier)
			await userEvent.click(requireValue(carrier))
			expect(carrier?.getAttribute('aria-expanded')).toBe('true')
			await userEvent.hover(requireValue(papers))
			await waitForCondition(
				'the rest opens Papers',
				() => papers?.getAttribute('aria-expanded') === 'true',
			)
			expect(carrier?.getAttribute('aria-expanded')).toBe('false')
			await userEvent.hover(requireValue(carrier))
			await waitForCondition(
				'the rest opens Carrier again',
				() => carrier?.getAttribute('aria-expanded') === 'true',
			)
			north?.focus()
			await userEvent.hover(requireValue(track))
			await waitForCondition(
				'the rest closes Carrier',
				() => carrier?.getAttribute('aria-expanded') === 'false',
			)
			expect(document.activeElement).toBe(track)
			expect(toggle?.getAttribute('aria-expanded')).toBe('true')
		} finally {
			await parkPointer()
			scope.destroy()
			root.remove()
			await page.viewport(414, 896)
		}
	})

	it('closes a submenu when Tab leaves it, and leaves its key to a modifier and to an aria-disabled item', async () => {
		const root = render(SUBMENU_MARKUP)
		const scope = createVeneer(root, { plugins: createBootstrapPlugins() })
		const opener = requireValue(root.querySelector<HTMLElement>('#carrier'))
		const dropdown = createBootstrapDropdown(opener)
		try {
			createBootstrapDropdown(requireValue(root.querySelector<HTMLElement>('#root'))).show()
			opener.focus()
			for (const modifier of ['altKey', 'ctrlKey', 'metaKey', 'shiftKey']) {
				const event = createKeyboardEvent('keydown', { key: 'ArrowRight', [modifier]: true })
				opener.dispatchEvent(event)
				expect([dropdown.isShown(), event.defaultPrevented]).toStrictEqual([false, false])
			}
			opener.setAttribute('aria-disabled', 'true')
			await pressKeys('{ArrowRight}')
			opener.click()
			expect([dropdown.isShown(), document.activeElement]).toStrictEqual([false, opener])
			opener.removeAttribute('aria-disabled')
			await pressKeys('{ArrowRight}')
			expect(dropdown.isShown()).toBe(true)
			await pressKeys('{Tab}{Tab}')
			expect(document.activeElement?.id).toBe('papers')
			expect(dropdown.isShown()).toBe(false)
			expect(root.querySelector('#first')?.classList.contains('show')).toBe(true)
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	it('places one opening against the element show takes, on the static path too, and the next against its toggle', () => {
		const root = render(
			'<div class="dropdown"><button type="button" data-bs-toggle="dropdown" data-bs-display="static">Actions</button><div class="dropdown-menu"><button type="button" class="dropdown-item">Open</button></div></div><span style="position:fixed;left:120px;top:300px;width:40px;height:10px">Point</span>',
		)
		const toggle = requireValue(root.querySelector('button'))
		const menu = requireValue(root.querySelector<HTMLElement>('.dropdown-menu'))
		const dropdown = createBootstrapDropdown(toggle)
		try {
			dropdown.show(requireValue(root.querySelector('span')))
			const box = menu.getBoundingClientRect()
			expect([Math.round(box.left), Math.round(box.top)]).toStrictEqual([120, 312])
			expect(document.activeElement).toBe(toggle)
			dropdown.hide()
			dropdown.show()
			expect(dropdown.position).toBeUndefined()
			expect(menu.getAttribute('data-bs-popper')).toBe('static')
			dropdown.hide()
		} finally {
			dropdown.dispose()
			root.remove()
		}
	})

	it('listens for the pointer only while a menu with submenus is open, and opens nothing after it closes', async () => {
		const root = render(SUBMENU_MARKUP)
		const scope = createVeneer(root, { plugins: createBootstrapPlugins() })
		const menu = requireValue(root.querySelector<HTMLElement>('#first'))
		const opener = requireValue(root.querySelector<HTMLElement>('#carrier'))
		const dropdown = createBootstrapDropdown(requireValue(root.querySelector<HTMLElement>('#root')))
		const types = ['pointermove', 'pointerleave']
		const readings: Array<readonly number[]> = [await readEventListeners(menu, types)]
		try {
			dropdown.show()
			readings.push(await readEventListeners(menu, types))
			opener.dispatchEvent(
				createPointerEvent('pointermove', { bubbles: true, pointerType: 'mouse' }),
			)
			dropdown.hide()
			readings.push(await readEventListeners(menu, types))
			dropdown.show()
			opener.dispatchEvent(
				createPointerEvent('pointermove', { bubbles: true, pointerType: 'mouse' }),
			)
			dropdown.dispose()
			readings.push(await readEventListeners(menu, types))
			await waitForDelay(200)
			expect(opener.getAttribute('aria-expanded')).not.toBe('true')
			expect(readings).toStrictEqual([
				[0, 0],
				[1, 1],
				[0, 0],
				[0, 0],
			])
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	it('records the panel departures: a menu closes with the panel that holds it, whatever its auto-close', async () => {
		const markup =
			'<div class="offcanvas offcanvas-start" id="offcanvas" tabindex="-1"><button type="button" class="btn" data-bs-dismiss="offcanvas">Close</button>MENU</div><div class="modal" id="modal" tabindex="-1"><div class="modal-dialog"><div class="modal-content"><button type="button" class="btn" data-bs-dismiss="modal">Close</button>MENU</div></div></div><div class="collapse" id="collapse">MENU</div><div class="nav"><button type="button" class="nav-link active" id="account-tab" data-bs-toggle="tab" data-bs-target="#tab">Account</button><button type="button" class="nav-link" id="notes-tab" data-bs-toggle="tab" data-bs-target="#notes">Notes</button></div><div class="tab-content"><div class="tab-pane active" id="tab">MENU</div><div class="tab-pane" id="notes">Notes</div></div><div class="toast show" id="toast"><button type="button" class="btn" data-bs-dismiss="toast">Close</button>MENU</div>'.replaceAll(
				'MENU',
				'<div class="dropdown"><button type="button" class="btn" data-bs-toggle="dropdown" data-bs-auto-close="false">Account</button><div class="dropdown-menu"><button type="button" class="dropdown-item">Profile</button></div></div>',
			) +
			['offcanvas', 'modal', 'collapse']
				.map(
					(family) =>
						`<button type="button" class="btn" data-bs-toggle="${family}" data-bs-target="#${family}">Panel</button>`,
				)
				.join('')
		const oracle = await createOracle({ plugin: 'Dropdown', markup })
		const root = render(markup)
		const scope = createVeneer(root, { plugins: createBootstrapPlugins() })
		try {
			const transcripts: TranscriptCheckpoint[][] = []
			for (const container of [oracle.root, root]) {
				const readings: Array<{ path: string; property: string; value: string }> = []
				// The element that sends the events of each panel, and the control that closes it.
				for (const [family, sender, closer] of [
					['offcanvas', '#offcanvas', '#offcanvas [data-bs-dismiss]'],
					['modal', '#modal', '#modal [data-bs-dismiss]'],
					['collapse', '#collapse', '[data-bs-target="#collapse"]'],
					['tab', '#account-tab', '#notes-tab'],
					['toast', '#toast', '#toast [data-bs-dismiss]'],
				] as const) {
					const toggle = requireValue(
						container.querySelector<HTMLElement>(`#${family} [data-bs-toggle="dropdown"]`),
					)
					const shown = createRecorder<readonly [Event]>()
					const hidden = createRecorder<readonly [Event]>()
					const source = requireValue(container.querySelector<HTMLElement>(sender))
					source.addEventListener(`shown.bs.${family}`, shown.handler)
					source.addEventListener(`hidden.bs.${family}`, hidden.handler)
					// The tab pane and the toast stand open in the markup.
					for (const opener of container.querySelectorAll<HTMLElement>(
						`.btn[data-bs-target="#${family}"]`,
					)) {
						opener.click()
						await waitForCondition(`the ${family} is shown`, () => shown.count === 1)
					}
					toggle.click()
					expect(toggle.getAttribute('aria-expanded')).toBe('true')
					requireValue(container.querySelector<HTMLElement>(closer)).click()
					await waitForCondition(`the ${family} is hidden`, () => hidden.count === 1)
					readings.push({
						path: '$',
						property: family,
						value: requireValue(toggle.getAttribute('aria-expanded')),
					})
				}
				transcripts.push([{ label: 'dropdown:panel', results: readings }])
			}
			const expected = requireValue(transcripts[0])
			const actual = requireValue(transcripts[1])
			const rows = ledger.rows.filter((row) => row.scenario === 'dropdown:panel')
			expect(ledger.compare(expected, actual, rows)).toEqual({ differences: [], unused: [] })
			expect(rows).toHaveLength(5)
			expect(ledger.compare(expected, actual, []).differences).toHaveLength(5)
		} finally {
			scope.destroy()
			root.remove()
			oracle.destroy()
		}
	})

	it('records the resize departures: a menu closes when a narrower window hides its toggle', async () => {
		const menu =
			'<div class="dropdown"><button type="button" class="btn" data-bs-toggle="dropdown">Account</button><div class="dropdown-menu"><button type="button" class="dropdown-item">Profile</button></div></div>'
		const markup = `<div class="offcanvas-lg offcanvas-start" id="drawer" tabindex="-1">${menu}</div><nav class="navbar navbar-expand-lg"><div class="collapse navbar-collapse" id="navbar">${menu}</div></nav><div class="d-none d-lg-block" id="utility">${menu}</div>`
		await page.viewport(1200, 600)
		const oracle = await createOracle({
			plugin: 'Dropdown',
			markup,
			frame: { width: 1200, height: 600 },
		})
		const root = render(markup)
		const scope = createVeneer(root, { plugins: createBootstrapPlugins() })
		try {
			const transcripts: TranscriptCheckpoint[][] = []
			for (const container of [oracle.root, root]) {
				const realm = requireValue(container.ownerDocument.defaultView)
				const readings: Array<{ path: string; property: string; value: string }> = []
				for (const home of ['drawer', 'navbar', 'utility']) {
					const toggle = requireValue(
						container.querySelector<HTMLElement>(`#${home} [data-bs-toggle="dropdown"]`),
					)
					const sized = createRecorder<readonly [Event]>()
					toggle.click()
					expect(toggle.getAttribute('aria-expanded')).toBe('true')
					realm.addEventListener('resize', sized.handler)
					oracle.frame.width = '800'
					await page.viewport(800, 600)
					await waitForCondition(`the ${home} is narrow`, () => sized.count === 1)
					readings.push({
						path: '$',
						property: home,
						value: requireValue(toggle.getAttribute('aria-expanded')),
					})
					oracle.frame.width = '1200'
					await page.viewport(1200, 600)
					await waitForCondition(`the ${home} is wide`, () => sized.count === 2)
					realm.removeEventListener('resize', sized.handler)
				}
				transcripts.push([{ label: 'dropdown:resize', results: readings }])
			}
			const expected = requireValue(transcripts[0])
			const actual = requireValue(transcripts[1])
			const rows = ledger.rows.filter((row) => row.scenario === 'dropdown:resize')
			expect(rows).toHaveLength(3)
			expect(ledger.compare(expected, actual, rows)).toEqual({ differences: [], unused: [] })
			expect(ledger.compare(expected, actual, []).differences).toHaveLength(3)
		} finally {
			scope.destroy()
			root.remove()
			oracle.destroy()
			await page.viewport(414, 896)
		}
	})

	it('closes a menu with its panel under a disabled toggle, sends its events, and holds no close request after', async () => {
		const root = render(
			'<div class="modal"><div class="modal-dialog"><div class="modal-content"><div class="dropdown"><button type="button" class="btn">Account</button><div class="dropdown-menu"><button type="button" class="dropdown-item">Profile</button></div></div></div></div></div>',
		)
		const toggle = requireValue(root.querySelector<HTMLElement>('.dropdown > button'))
		const modal = createBootstrapModal(requireValue(root.querySelector<HTMLElement>('.modal')))
		const dropdown = createBootstrapDropdown(toggle)
		const sent: string[] = []
		const refused = new AbortController()
		for (const name of [
			'hide.bs.modal',
			'hidden.bs.modal',
			'hide.bs.dropdown',
			'hidden.bs.dropdown',
		])
			root.addEventListener(name, (event) => sent.push(event.type))
		try {
			modal.show()
			await waitForCondition('the modal is shown', () => modal.phase === 'shown')
			dropdown.show()
			toggle.classList.add('disabled')
			toggle.addEventListener('hide.bs.dropdown', (event) => event.preventDefault(), {
				signal: refused.signal,
			})
			modal.hide()
			await waitForCondition('the modal is hidden', () => modal.phase === 'hidden')
			expect([dropdown.isShown(), dropdown.closer.isActive()]).toStrictEqual([true, true])
			refused.abort()
			sent.length = 0
			modal.show()
			await waitForCondition('the modal is shown again', () => modal.phase === 'shown')
			modal.hide()
			await waitForCondition('the modal is hidden again', () => modal.phase === 'hidden')
			expect(sent).toStrictEqual([
				'hide.bs.modal',
				'hidden.bs.modal',
				'hide.bs.dropdown',
				'hidden.bs.dropdown',
			])
			expect([dropdown.isShown(), dropdown.closer.isActive()]).toStrictEqual([false, false])
		} finally {
			dropdown.dispose()
			modal.dispose()
			root.remove()
		}
	})

	it('closes the deepest open menu on each close request of the browser, and returns focus from inside it to its toggle', () => {
		const root = render(SUBMENU_MARKUP)
		const carrier = requireValue(root.querySelector<HTMLElement>('#carrier'))
		const link = requireValue(root.querySelector<HTMLElement>('#page'))
		const outer = createBootstrapDropdown(requireValue(root.querySelector<HTMLElement>('#root')))
		const inner = createBootstrapDropdown(carrier)
		try {
			expect(outer.closer.isActive()).toBe(false)
			outer.show()
			inner.show()
			requireValue(root.querySelector<HTMLElement>('#north')).focus()
			requireValue(outer.closer.watcher).requestClose()
			expect([outer.isShown(), inner.isShown()]).toStrictEqual([true, false])
			expect(document.activeElement).toBe(carrier)
			link.focus()
			requireValue(outer.closer.watcher).requestClose()
			expect([outer.isShown(), outer.closer.isActive()]).toStrictEqual([false, false])
			// Focus outside the menu stays where the person left it.
			expect(document.activeElement).toBe(link)
			outer.show()
			outer.dispose()
			expect([outer.closer.isActive(), outer.closer.isDisposed()]).toStrictEqual([false, true])
		} finally {
			inner.dispose()
			outer.dispose()
			root.remove()
		}
	})

	it('consumes every selected departure', () => {
		expect(ledger.unused).toEqual([])
		expect(ledger.unproven).toEqual([])
	})
})

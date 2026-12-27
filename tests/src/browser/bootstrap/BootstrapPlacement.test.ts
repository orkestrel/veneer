import type { PlacementScenario } from '../../../setupBrowser.js'
import { readDepartures } from '../../../setup.js'
import { readChromiumMajor } from '../../../setupStyles.js'
import {
	DepartureLedger,
	createOracle,
	createPlacementFixture,
	PlacementRecorder,
	readPlacementGeometry,
	readAnchorStylesheet,
	runSteps,
} from '../../../setupBrowser.js'
import { createRecorder, createTeardown, requireValue } from '@orkestrel/test'
import { build, waitForFrame } from '@orkestrel/test/browser'
import { page } from 'vitest/browser'
import { describe, expect, it } from 'vitest'
import {
	BootstrapPlacement,
	BOOTSTRAP_PLACEMENT_PROPERTIES,
	createBootstrapDropdown,
	parseTipInput,
	resolveTipOptions,
} from '@src/browser'
import guide from '../../../../guides/veneer.md?raw'
import sheet from 'bootstrap/dist/css/bootstrap.css?raw'
import 'bootstrap/dist/css/bootstrap.css'

const ledger = new DepartureLedger(readDepartures(guide, 'Engine departures'), 'BootstrapPlacement')

describe('Placement population', () => {
	it.each(['stylesheet', 'inline', 'important'])(
		'measures stylesheet anchor masking through placement release: %s',
		async (author) => {
			const markup = `<style>#author-anchor { position:fixed; left:120px; top:180px; width:100px; height:40px; anchor-name:--author-sheet${author === 'important' ? ' !important' : ''} } #author-follower { position:fixed; position-anchor:--author-sheet; left:anchor(left, 5px); top:anchor(bottom, 5px); width:10px; height:10px }</style><div class="dropdown"><button id="author-anchor" data-bs-toggle="dropdown"${author === 'inline' ? ' style="anchor-name:--author-sheet"' : ''}>Anchor</button><div class="dropdown-menu">Panel</div></div><div id="author-follower">Follower</div>`
			const native = await createOracle({ plugin: 'Dropdown', markup })
			const oracle = await createOracle({ plugin: 'Dropdown', markup })
			const reference = requireValue(native.root.querySelector<HTMLElement>('#author-anchor'))
			const follower = requireValue(native.root.querySelector<HTMLElement>('#author-follower'))
			const expectedReference = requireValue(
				oracle.root.querySelector<HTMLElement>('#author-anchor'),
			)
			const expectedFollower = requireValue(
				oracle.root.querySelector<HTMLElement>('#author-follower'),
			)
			const panel = requireValue(native.root.querySelector<HTMLElement>('.dropdown-menu'))
			const handle = oracle.construct(expectedReference, 'Dropdown')
			const teardown = createTeardown()
			try {
				expect(readAnchorStylesheet(reference, follower)).toEqual(
					readAnchorStylesheet(expectedReference, expectedFollower),
				)
				expect(readAnchorStylesheet(reference, follower)[1]?.value).toBe('120,220')
				const placement = new BootstrapPlacement({ reference, element: panel })
				teardown.add(() => placement.destroy())
				handle.call('show')
				const generated = panel.style.getPropertyValue('position-anchor')
				expect(
					ledger.compare(
						[
							{
								label: 'anchor-stylesheet',
								readings: readAnchorStylesheet(expectedReference, expectedFollower),
							},
						],
						[
							{
								label: 'anchor-stylesheet',
								readings: readAnchorStylesheet(reference, follower, generated),
							},
						],
						author === 'stylesheet'
							? ledger.rows.filter((row) => row.scenario === 'anchor-stylesheet')
							: [],
					),
				).toEqual({ differences: [], unused: [] })
				placement.destroy()
				handle.call('hide')
				expect(readAnchorStylesheet(reference, follower)).toEqual(
					readAnchorStylesheet(expectedReference, expectedFollower),
				)
				expect(readAnchorStylesheet(reference, follower)[1]?.value).toBe('120,220')
			} finally {
				await teardown.destroy()
				native.destroy()
				oracle.destroy()
			}
		},
	)
	it.each(['ANCHOR-NAME', 'anchor\\2d name'])(
		'reserves an inline anchor with CSS property spelling: %s',
		(property) => {
			const root = build('div')
			const reference = build('button')
			const panel = build('div')
			root.append(reference, panel)
			document.body.append(root)
			const first = new BootstrapPlacement({ reference, element: panel })
			const previous = panel.style.getPropertyValue('position-anchor')
			first.destroy()
			const next = `--vn-placement-${Number(previous.split('-').at(-1)) + 1}`
			const foreign = build('div')
			foreign.setAttribute('style', `${property}: ${next}`)
			root.append(foreign)
			expect(foreign.style.getPropertyValue('anchor-name')).toBe(next)
			const second = new BootstrapPlacement({ reference, element: panel })
			try {
				expect(panel.style.getPropertyValue('position-anchor')).not.toBe(next)
			} finally {
				second.destroy()
				root.remove()
			}
		},
	)
	it('reserves an inline anchor name supplied through a custom property', () => {
		const root = build('div')
		const reference = build('button')
		const panel = build('div')
		root.append(reference, panel)
		document.body.append(root)
		const first = new BootstrapPlacement({ reference, element: panel })
		const previous = panel.style.getPropertyValue('position-anchor')
		first.destroy()
		const next = `--vn-placement-${Number(previous.split('-').at(-1)) + 1}`
		const foreign = build('div')
		foreign.setAttribute('style', `--alias: ${next}; anchor-name: var(--alias)`)
		root.append(foreign)
		expect(foreign.style.getPropertyValue('anchor-name')).toBe('var(--alias)')
		expect(getComputedStyle(foreign).getPropertyValue('anchor-name')).toBe(next)
		const second = new BootstrapPlacement({ reference, element: panel })
		try {
			expect(panel.style.getPropertyValue('position-anchor')).not.toBe(next)
		} finally {
			second.destroy()
			root.remove()
		}
	})
	it('reserves inline anchor names without scanning stylesheet names', () => {
		const root = build('div')
		const reference = build('button')
		const panel = build('div')
		root.append(reference, panel)
		document.body.append(root)
		const first = new BootstrapPlacement({ reference, element: panel })
		const previous = panel.style.getPropertyValue('position-anchor')
		first.destroy()
		const next = `--vn-placement-${Number(previous.split('-').at(-1)) + 1}`
		const stylesheet = build('style', { text: `#foreign-sheet-anchor { anchor-name: ${next} }` })
		const foreign = build('div', { attributes: { id: 'foreign-sheet-anchor' } })
		root.append(stylesheet, foreign)
		expect(getComputedStyle(foreign).getPropertyValue('anchor-name')).toBe(next)
		const second = new BootstrapPlacement({ reference, element: panel })
		try {
			expect(panel.style.getPropertyValue('position-anchor')).toBe(next)
		} finally {
			second.destroy()
			root.remove()
		}
	})
	it('keeps only populated placement restoration groups', () => {
		expect(Object.keys(BOOTSTRAP_PLACEMENT_PROPERTIES)).toEqual(['element', 'arrow'])
		expect(BOOTSTRAP_PLACEMENT_PROPERTIES.element.length).toBeGreaterThan(0)
		expect(BOOTSTRAP_PLACEMENT_PROPERTIES.arrow.length).toBeGreaterThan(0)
	})
	it('hides a stylesheet anchor with the inline list and reveals it after release', () => {
		const root = build('div')
		root.innerHTML =
			'<style>#hold-sheet-anchor { anchor-name: --author-sheet }</style><button id="hold-sheet-anchor">Anchor</button><div>Panel</div>'
		document.body.append(root)
		const reference = requireValue(root.querySelector('button'))
		const panel = requireValue(root.querySelector('div'))
		expect(getComputedStyle(reference).getPropertyValue('anchor-name')).toBe('--author-sheet')
		const placement = new BootstrapPlacement({ reference, element: panel })
		try {
			expect(getComputedStyle(reference).getPropertyValue('anchor-name')).toBe(
				panel.style.getPropertyValue('position-anchor'),
			)
			placement.destroy()
			expect(getComputedStyle(reference).getPropertyValue('anchor-name')).toBe('--author-sheet')
		} finally {
			placement.destroy()
			root.remove()
		}
	})
	it('anchors a dropdown and tooltip through both comma-separated names', async () => {
		const root = build('div')
		root.innerHTML =
			'<button>Anchor</button><div class="dropdown-menu show">Menu</div><div class="tooltip show">Tip</div>'
		const reference = requireValue(root.querySelector('button'))
		const menu = requireValue(root.querySelector<HTMLElement>('.dropdown-menu'))
		const tip = requireValue(root.querySelector<HTMLElement>('.tooltip'))
		reference.style.cssText =
			'position:fixed;left:120px;top:180px;width:100px;height:40px;anchor-name:--hold-menu, --hold-tip'
		menu.style.cssText =
			'position:fixed;position-anchor:--hold-menu;left:anchor(left);top:anchor(bottom);width:80px;height:30px;min-width:0;margin:0;padding:0'
		tip.style.cssText =
			'position:fixed;position-anchor:--hold-tip;left:anchor(center);top:anchor(top);width:60px;height:20px;transform:translate(-50%,-100%);margin:0;padding:0'
		document.body.append(root)
		try {
			await waitForFrame()
			expect(menu.getBoundingClientRect().left).toBe(120)
			expect(menu.getBoundingClientRect().top).toBe(220)
			expect(tip.getBoundingClientRect().left).toBe(140)
			expect(tip.getBoundingClientRect().top).toBe(160)
			reference.style.setProperty('anchor-name', '--hold-menu')
			await waitForFrame()
			expect(menu.getBoundingClientRect().top).toBe(220)
			expect(tip.getBoundingClientRect().top).not.toBe(160)
			reference.style.setProperty('anchor-name', '--hold-tip')
			await waitForFrame()
			expect(tip.getBoundingClientRect().top).toBe(160)
			expect(menu.getBoundingClientRect().top).not.toBe(220)
		} finally {
			root.remove()
		}
	})
	it('avoids document anchor names allocated by another entry copy', () => {
		const root = build('div')
		const reference = build('button')
		const panel = build('div')
		root.append(reference, panel)
		document.body.append(root)
		const first = new BootstrapPlacement({ reference, element: panel })
		const previous = panel.style.getPropertyValue('position-anchor')
		first.destroy()
		const next = `--vn-placement-${Number(previous.split('-').at(-1)) + 1}`
		const foreign = build('div')
		foreign.style.setProperty('anchor-name', `${next}, --foreign`)
		root.append(foreign)
		const second = new BootstrapPlacement({ reference, element: panel })
		try {
			expect(panel.style.getPropertyValue('position-anchor')).not.toBe(next)
			expect(reference.style.getPropertyValue('anchor-name')).toBe(
				panel.style.getPropertyValue('position-anchor'),
			)
		} finally {
			second.destroy()
			root.remove()
		}
	})
	it.each<PlacementScenario>([
		{
			name: 'scaled',
			plugin: 'Dropdown',
			placement: 'bottom-start',
			transform: 'scale(1.5)',
		},
		{
			name: 'offset-nan',
			plugin: 'Dropdown',
			placement: 'bottom-start',
			attributes: { 'data-bs-offset': 'a,b' },
		},
		...(['ltr', 'rtl'] as const).flatMap((direction) =>
			(
				['dropdown', 'dropup', 'dropend', 'dropstart', 'dropup-center', 'dropdown-center'] as const
			).flatMap((parent) =>
				[
					{ alignment: '', width: 800, end: false },
					{ alignment: 'dropdown-menu-end', width: 800, end: true },
					{ alignment: 'dropdown-menu-lg-end', width: 800, end: false },
					{ alignment: 'dropdown-menu-lg-end', width: 1100, end: true },
				].map(({ alignment, width, end }): PlacementScenario => ({
					name: `${parent}-${alignment || 'start'}-${width}-${direction}`,
					plugin: 'Dropdown',
					parent,
					alignment,
					width,
					direction,
					placement:
						parent === 'dropend'
							? direction === 'rtl'
								? 'left-start'
								: 'right-start'
							: parent === 'dropstart'
								? direction === 'rtl'
									? 'right-start'
									: 'left-start'
								: parent === 'dropup-center'
									? 'top'
									: parent === 'dropdown-center'
										? 'bottom'
										: `${parent === 'dropup' ? 'top' : 'bottom'}-${end !== (direction === 'rtl') ? 'end' : 'start'}`,
				})),
			),
		),
		...(['Tooltip', 'Popover'] as const).flatMap((plugin) =>
			(['ltr', 'rtl'] as const).flatMap((direction) =>
				(['top', 'right', 'bottom', 'left', 'auto'] as const).flatMap((placement) =>
					([undefined, 'top', 'right', 'bottom', 'left'] as const).map(
						(edge): PlacementScenario => ({
							name: `${plugin}-${placement}-${edge ?? 'center'}-${direction}`,
							plugin,
							placement,
							direction,
							...(edge ? { edge } : {}),
						}),
					),
				),
			),
		),
		{
			name: 'dropdown-reference-parent',
			plugin: 'Dropdown',
			placement: 'bottom-start',
			reference: 'parent',
		},
		{
			name: 'dropdown-reference-element',
			plugin: 'Dropdown',
			placement: 'bottom-start',
			reference: 'element',
		},
		{
			name: 'dropdown-offset-10-20',
			plugin: 'Dropdown',
			placement: 'bottom-start',
			attributes: { 'data-bs-offset': '10,20' },
		},
		{
			name: 'dropdown-boundary',
			plugin: 'Dropdown',
			placement: 'bottom-start',
			boundary: true,
			edge: 'right',
		},
		{
			name: 'dropdown-edge-top',
			plugin: 'Dropdown',
			parent: 'dropup',
			placement: 'top-start',
			edge: 'top',
		},
		{ name: 'dropdown-edge-bottom', plugin: 'Dropdown', placement: 'bottom-start', edge: 'bottom' },
		{
			name: 'dropdown-edge-right',
			plugin: 'Dropdown',
			parent: 'dropend',
			placement: 'right-start',
			edge: 'right',
		},
		{
			name: 'dropdown-edge-left',
			plugin: 'Dropdown',
			parent: 'dropstart',
			placement: 'left-start',
			edge: 'left',
		},
		{
			name: 'tooltip-custom-fallback',
			plugin: 'Tooltip',
			placement: 'top',
			edge: 'top',
			attributes: { 'data-bs-fallback-placements': '["left","bottom","right"]' },
		},
		{
			name: 'popover-custom-fallback',
			plugin: 'Popover',
			placement: 'right',
			edge: 'right',
			attributes: { 'data-bs-fallback-placements': '["bottom","left"]' },
		},
		{
			name: 'tooltip-custom-offset',
			plugin: 'Tooltip',
			placement: 'top',
			attributes: { 'data-bs-offset': '10,20' },
		},
		{
			name: 'popover-custom-offset',
			plugin: 'Popover',
			placement: 'right',
			attributes: { 'data-bs-offset': '10,20' },
		},
		{
			name: 'tooltip-boundary',
			plugin: 'Tooltip',
			placement: 'top',
			boundary: true,
			edge: 'right',
		},
		{
			name: 'popover-boundary',
			plugin: 'Popover',
			placement: 'right',
			boundary: true,
			edge: 'right',
		},
		{
			name: 'config-placement',
			plugin: 'Dropdown',
			placement: 'bottom-start',
			attributes: { 'data-bs-popper-config': '{"placement":"bottom-end"}' },
		},
		{
			name: 'config-disabled-flip',
			plugin: 'Dropdown',
			placement: 'bottom-start',
			edge: 'bottom',
			attributes: { 'data-bs-popper-config': '{"modifiers":[{"name":"flip","enabled":false}]}' },
		},
		{
			name: 'config-offset',
			plugin: 'Dropdown',
			placement: 'bottom-start',
			attributes: {
				'data-bs-popper-config': '{"modifiers":[{"name":"offset","options":{"offset":[10,20]}}]}',
			},
		},
		{
			name: 'config-overflow-boundary',
			plugin: 'Dropdown',
			placement: 'bottom-start',
			edge: 'right',
			attributes: {
				'data-bs-popper-config':
					'{"modifiers":[{"name":"preventOverflow","options":{"boundary":"viewport","padding":12}}]}',
			},
		},
		{
			name: 'config-tip-placement',
			plugin: 'Tooltip',
			placement: 'top',
			attributes: { 'data-bs-popper-config': '{"placement":"bottom-end"}' },
		},
		{
			name: 'config-tip-offset',
			plugin: 'Tooltip',
			placement: 'top',
			attributes: {
				'data-bs-popper-config': '{"modifiers":[{"name":"offset","options":{"offset":[10,20]}}]}',
			},
		},
		{
			name: 'config-popover-flip',
			plugin: 'Popover',
			placement: 'right',
			edge: 'right',
			attributes: { 'data-bs-popper-config': '{"modifiers":[{"name":"flip","enabled":false}]}' },
		},
		{
			name: 'tooltip-scroll-ancestor',
			plugin: 'Tooltip',
			placement: 'bottom',
			scroll: true,
		},
		{
			name: 'tooltip-scroll-ancestor-flip',
			plugin: 'Tooltip',
			placement: 'bottom',
			scroll: true,
			attributes: { 'data-bs-offset': '0,300' },
		},
		{
			name: 'popover-scroll-ancestor',
			plugin: 'Popover',
			placement: 'right',
			scroll: true,
		},
	])('matches the Bootstrap panel geometry for $name', async (scenario) => {
		await page.viewport(scenario.width ?? 414, 896)
		const fixture = await createPlacementFixture(scenario)
		const placement = new BootstrapPlacement(fixture.options)
		try {
			await waitForFrame()
			await waitForFrame()
			const expected = readPlacementGeometry(fixture.expected, fixture.expectedArrow)
			const actual = readPlacementGeometry(fixture.panel, fixture.arrow)
			console.log(
				JSON.stringify({
					name: scenario.name,
					initial: fixture.initial,
					expected,
					actual,
					area: getComputedStyle(fixture.panel).getPropertyValue('position-area'),
					style: fixture.panel.style.cssText,
				}),
			)
			expect(actual.placement).toBe(expected.placement)
			expect(Boolean(actual.arrow)).toBe(Boolean(expected.arrow))
			const boxes = [
				[actual.box, expected.box],
				...(actual.arrow || expected.arrow
					? [[requireValue(actual.arrow), requireValue(expected.arrow)]]
					: []),
			]
			for (const [native, oracle] of boxes)
				for (const coordinate of ['x', 'y', 'width', 'height', 'right', 'bottom'] as const)
					expect(
						Math.abs(requireValue(native)[coordinate] - requireValue(oracle)[coordinate]),
					).toBeLessThanOrEqual(1)
		} finally {
			placement.destroy()
			fixture.destroy()
			await page.viewport(414, 896)
		}
	})
})

describe('Placement controls', () => {
	it('records the config-popover-flip transient departure and compares the settled box', async () => {
		const fixture = await createPlacementFixture({
			name: 'config-popover-flip',
			plugin: 'Popover',
			placement: 'right',
			edge: 'right',
			attributes: { 'data-bs-popper-config': '{"modifiers":[{"name":"flip","enabled":false}]}' },
		})
		const placement = new BootstrapPlacement(fixture.options)
		try {
			await waitForFrame()
			await waitForFrame()
			const settled = readPlacementGeometry(fixture.expected, fixture.expectedArrow)
			const actual = readPlacementGeometry(fixture.panel, fixture.arrow)
			expect(Math.abs(fixture.initial.box.y - settled.box.y)).toBeGreaterThan(1)
			expect(Math.abs(actual.box.y - settled.box.y)).toBeLessThanOrEqual(1)
			expect(Math.abs(actual.box.y - fixture.initial.box.y)).toBeGreaterThan(1)
			const settledWithinPixel = (['x', 'y', 'width', 'height', 'right', 'bottom'] as const).every(
				(coordinate) => Math.abs(actual.box[coordinate] - settled.box[coordinate]) <= 1,
			)
			expect(
				ledger.compare(
					[
						{
							label: 'config-popover-flip',
							readings: [
								{
									path: 'floating',
									property: 'box',
									value: `Initial y offset: ${fixture.initial.box.y - settled.box.y}px`,
								},
							],
						},
					],
					[
						{
							label: 'config-popover-flip',
							readings: [
								{
									path: 'floating',
									property: 'box',
									value: `Settled box within 1px: ${settledWithinPixel}`,
								},
							],
						},
					],
					ledger.rows.filter((row) => row.scenario === 'config-popover-flip'),
				),
			).toEqual({ differences: [], unused: [] })
		} finally {
			placement.destroy()
			fixture.destroy()
		}
	})

	it.each(['top', 'bottom', 'right', 'left'] as const)(
		'places a tooltip over the union box of a multi-line inline trigger like Bootstrap: %s',
		async (side) => {
			await page.viewport(414, 896)
			const markup = `<div id="inline-wrap" style="position:fixed;left:150px;top:300px;width:110px"><a id="inline-trigger" href="#" data-bs-toggle="tooltip" data-bs-title="Placement message" data-bs-placement="${side}" data-bs-animation="false" data-bs-trigger="manual">A link that wraps over several lines</a></div>`
			const oracle = await createOracle({ plugin: 'Tooltip', markup, frame: {} })
			// Keep the oracle frame out of native document overflow calculations.
			oracle.frame.style.cssText = 'position:fixed;left:0;top:0;visibility:hidden;border:0'
			const wrapper = document.createElement('div')
			wrapper.innerHTML = markup
			document.body.append(wrapper)
			const trigger = requireValue(wrapper.querySelector<HTMLElement>('#inline-trigger'))
			const expectedTrigger = requireValue(oracle.document.getElementById('inline-trigger'))
			const panel = document.createElement('div')
			panel.className = 'tooltip bs-tooltip-auto show'
			panel.innerHTML =
				'<div class="tooltip-arrow"></div><div class="tooltip-inner">Placement message</div>'
			document.body.append(panel)
			const position = resolveTipOptions(parseTipInput(trigger), {}, 'tooltip').position
			const placement = new BootstrapPlacement({
				reference: trigger,
				element: panel,
				placement: side,
				arrow: requireValue(panel.querySelector<HTMLElement>('.tooltip-arrow')),
				...(position?.fallback ? { fallback: position.fallback } : {}),
				...(position?.offset ? { offset: position.offset } : {}),
			})
			try {
				oracle.call(expectedTrigger, 'show')
				await waitForFrame()
				await waitForFrame()
				// Both triggers wrap onto several lines, and their union boxes agree before any tip is placed.
				expect(trigger.getClientRects().length).toBeGreaterThan(1)
				expect(expectedTrigger.getClientRects().length).toBe(trigger.getClientRects().length)
				for (const coordinate of ['x', 'y', 'width', 'height'] as const)
					expect(
						Math.abs(
							trigger.getBoundingClientRect()[coordinate] -
								expectedTrigger.getBoundingClientRect()[coordinate],
						),
					).toBeLessThanOrEqual(1)
				const expected = requireValue(oracle.document.querySelector<HTMLElement>('.tooltip'))
				const actual = readPlacementGeometry(
					panel,
					requireValue(panel.querySelector<HTMLElement>('.tooltip-arrow')),
				)
				const oracleBox = readPlacementGeometry(
					expected,
					requireValue(expected.querySelector<HTMLElement>('.tooltip-arrow')),
				)
				expect(actual.placement).toBe(oracleBox.placement)
				for (const pair of [
					{ native: actual.box, oracle: oracleBox.box },
					{ native: requireValue(actual.arrow), oracle: requireValue(oracleBox.arrow) },
				])
					for (const coordinate of ['x', 'y', 'width', 'height', 'right', 'bottom'] as const)
						expect(Math.abs(pair.native[coordinate] - pair.oracle[coordinate])).toBeLessThanOrEqual(
							1,
						)
			} finally {
				placement.destroy()
				panel.remove()
				wrapper.remove()
				oracle.destroy()
			}
		},
	)

	it('proves the anchor-placement and inline-arrow style departures in both implementations', async () => {
		const fixture = await createPlacementFixture({
			name: 'styles',
			plugin: 'Tooltip',
			placement: 'top',
		})
		const placement = new BootstrapPlacement(fixture.options)
		try {
			await waitForFrame()
			await waitForFrame()
			expect(fixture.expected.style.position).toBe('absolute')
			expect(fixture.expected.style.transform).toMatch(/^translate/u)
			expect(fixture.expected.style.getPropertyValue('position-anchor')).toBe('')
			expect(fixture.panel.style.position).toBe('fixed')
			expect(fixture.panel.style.getPropertyValue('position-anchor')).toMatch(/^--vn-placement-/u)
			expect(fixture.panel.style.getPropertyValue('position-area')).not.toBe('')
			expect(fixture.panel.style.translate).not.toBe('')
			expect(fixture.panel.style.transform).toBe('')
			const oracleArrow = requireValue(fixture.expectedArrow)
			const arrow = requireValue(fixture.arrow)
			expect(oracleArrow.style.transform).toMatch(/^translate/u)
			expect(oracleArrow.style.left).toBe('0px')
			expect(arrow.style.transform).toBe('')
			expect(Number.parseFloat(arrow.style.left)).toBeGreaterThan(0)
			expect(arrow.style.position).toBe('absolute')
		} finally {
			placement.destroy()
			fixture.destroy()
		}
		// The preceding assertions measure each declaration before teardown.

		expect(
			ledger.compare(
				[
					{
						label: 'anchor-placement',
						readings: [
							{
								path: 'floating',
								property: 'style',
								value: 'Popper position/inset/margin/transform writes',
							},
						],
					},
				],
				[
					{
						label: 'anchor-placement',
						readings: [
							{
								path: 'floating',
								property: 'style',
								value:
									'Fixed ordinary-layer anchor pair, logical position-area, fallbacks, margin, measured width, and translate correction',
							},
						],
					},
				],
				ledger.rows.filter((row) => row.scenario === 'anchor-placement'),
			),
		).toEqual({ differences: [], unused: [] })

		expect(
			ledger.compare(
				[
					{
						label: 'inline-arrow',
						readings: [
							{
								path: 'arrow',
								property: 'style',
								value: 'Absolute positioning with transform coordinates',
							},
						],
					},
				],
				[
					{
						label: 'inline-arrow',
						readings: [
							{
								path: 'arrow',
								property: 'style',
								value: 'Absolute positioning with physical left or top coordinates',
							},
						],
					},
				],
				ledger.rows.filter((row) => row.scenario === 'inline-arrow'),
			),
		).toEqual({ differences: [], unused: [] })
	})

	it('proves placement-restore preserves declarations that Popper clears', async () => {
		const oracle = await createOracle({
			plugin: 'Dropdown',
			markup:
				'<div class="dropdown"><button id="restore-toggle" data-bs-toggle="dropdown">Open</button><div class="dropdown-menu" style="position:relative;top:11px" data-popper-placement="original">Menu</div></div>',
		})
		const fixture = await createPlacementFixture({
			name: 'restore-departure',
			plugin: 'Dropdown',
			placement: 'bottom-start',
		})
		fixture.panel.style.position = 'relative'
		fixture.panel.style.top = '11px'
		fixture.panel.setAttribute('data-popper-placement', 'original')
		const placement = new BootstrapPlacement(fixture.options)
		try {
			const toggle = requireValue(oracle.document.getElementById('restore-toggle'))
			const menu = requireValue(oracle.document.querySelector<HTMLElement>('.dropdown-menu'))
			expect(menu.style.position).toBe('relative')
			expect(menu.style.top).toBe('11px')
			expect(menu.getAttribute('data-popper-placement')).toBe('original')
			oracle.call(toggle, 'show')
			await waitForFrame()
			await waitForFrame()
			oracle.call(toggle, 'dispose')
			placement.destroy()
			expect(menu.style.position).toBe('')
			expect(menu.style.top).toBe('')
			expect(menu.getAttribute('data-popper-placement')).toBeNull()
			expect(fixture.panel.style.position).toBe('relative')
			expect(fixture.panel.style.top).toBe('11px')
			expect(fixture.panel.getAttribute('data-popper-placement')).toBe('original')
		} finally {
			placement.destroy()
			fixture.destroy()
			oracle.destroy()
		}
		expect(
			ledger.compare(
				[
					{
						label: 'placement-restore',
						readings: [
							{
								path: 'floating',
								property: 'teardown',
								value: 'Popper clears owned properties and the placement attribute',
							},
						],
					},
				],
				[
					{
						label: 'placement-restore',
						readings: [
							{
								path: 'floating',
								property: 'teardown',
								value: 'Original inline values, priorities, and placement attribute restored',
							},
						],
					},
				],
				ledger.rows.filter((row) => row.scenario === 'placement-restore'),
			),
		).toEqual({ differences: [], unused: [] })
	})

	it('measures the perpendicular keyword dimension swap warrant for constructed rules', () => {
		const reference = document.createElement('button')
		const panel = document.createElement('div')
		reference.style.cssText =
			'position:fixed;left:180px;top:0;width:40px;height:30px;anchor-name:--dimension-control'
		panel.style.cssText =
			'position:fixed;position-anchor:--dimension-control;position-area:block-start;width:120px;height:80px;margin:0;inset:auto'
		document.body.append(reference, panel)
		try {
			expect(panel.getBoundingClientRect().width).toBe(120)
			expect(panel.getBoundingClientRect().height).toBe(80)
			panel.style.setProperty('position-try-fallbacks', 'flip-start')
			// Chromium 153 is the floor for the swap; Chromium 141 keeps the original dimensions.
			const swaps = readChromiumMajor() >= 153
			expect(panel.getBoundingClientRect().width).toBe(swaps ? 80 : 120)
			expect(panel.getBoundingClientRect().height).toBe(swaps ? 120 : 80)
			panel.style.setProperty('position-try-fallbacks', 'none')
			panel.style.setProperty('position-area', 'inline-start')
			expect(panel.getBoundingClientRect().width).toBe(120)
			expect(panel.getBoundingClientRect().height).toBe(80)
		} finally {
			reference.remove()
			panel.remove()
		}
	})
	it('rejects a planted 2 px offset with the population comparison', async () => {
		const fixture = await createPlacementFixture({
			name: 'offset-control',
			plugin: 'Dropdown',
			placement: 'bottom-start',
		})
		const placement = new BootstrapPlacement(fixture.options)
		try {
			await waitForFrame()
			await waitForFrame()
			const expected = readPlacementGeometry(fixture.expected)
			expect(
				Math.abs(fixture.panel.getBoundingClientRect().x - expected.box.x),
			).toBeLessThanOrEqual(1)
			fixture.panel.style.translate = '2px 0px'
			expect(() =>
				expect(
					Math.abs(fixture.panel.getBoundingClientRect().x - expected.box.x),
				).toBeLessThanOrEqual(1),
			).toThrow('less than or equal to 1')
		} finally {
			placement.destroy()
			fixture.destroy()
		}
	})

	it('allocates distinct anchor names and releases only its own fallback rules', async () => {
		const fixture = await createPlacementFixture({
			name: 'anchors',
			plugin: 'Tooltip',
			placement: 'top',
		})
		const reference = fixture.toggle.cloneNode(true)
		const panel = fixture.panel.cloneNode(true)
		if (!(reference instanceof HTMLElement) || !(panel instanceof HTMLElement))
			throw new Error('Missing cloned nodes')
		document.body.append(reference, panel)
		const sheets = document.adoptedStyleSheets.length
		const first = new BootstrapPlacement(fixture.options)
		const second = new BootstrapPlacement({
			reference,
			element: panel,
			placement: 'top',
			fallback: ['left', 'bottom', 'right'],
		})
		try {
			const name = fixture.toggle.style.getPropertyValue('anchor-name')
			const other = reference.style.getPropertyValue('anchor-name')
			expect(name).toMatch(/^--vn-placement-/u)
			expect(other).not.toBe(name)
			expect(fixture.panel.style.getPropertyValue('position-anchor')).toBe(name)
			expect(panel.style.getPropertyValue('position-anchor')).toBe(other)
			expect(document.adoptedStyleSheets.length).toBe(sheets + 1)
			first.destroy()
			expect(document.adoptedStyleSheets.length).toBe(sheets + 1)
			expect(
				document.adoptedStyleSheets
					.flatMap((entry) => [...entry.cssRules].map((rule) => rule.cssText))
					.join(''),
			).toContain(other)
			second.destroy()
			expect(document.adoptedStyleSheets.length).toBe(sheets)
		} finally {
			first.destroy()
			second.destroy()
			reference.remove()
			panel.remove()
			fixture.destroy()
		}
	})

	it.each([
		{ populated: false, values: [], placements: [] },
		{ populated: true, values: ['initial'], placements: ['original'] },
	])(
		'restores every owned property and placement attribute, populated=$populated',
		async ({ values, placements }) => {
			const fixture = await createPlacementFixture({
				name: 'restore',
				plugin: 'Tooltip',
				placement: 'top',
			})
			const arrow = requireValue(fixture.arrow)
			const groups = [
				[fixture.panel, BOOTSTRAP_PLACEMENT_PROPERTIES.element],
				[arrow, BOOTSTRAP_PLACEMENT_PROPERTIES.arrow],
			] as const
			for (const value of values)
				for (const [element, properties] of groups)
					for (const property of properties) element.style.setProperty(property, value, 'important')
			for (const value of placements) fixture.panel.setAttribute('data-popper-placement', value)
			const snapshots = groups.flatMap(([element, properties]) =>
				properties.map((property) => ({
					element,
					property,
					value: element.style.getPropertyValue(property),
					priority: element.style.getPropertyPriority(property),
				})),
			)
			const attribute = fixture.panel.getAttribute('data-popper-placement')
			const placement = new BootstrapPlacement(fixture.options)
			try {
				expect(fixture.panel.getAttribute('data-popper-placement')).not.toBe(attribute)
				placement.update()
				placement.destroy()
				placement.destroy()
				await waitForFrame()
				await waitForFrame()
				await waitForFrame()
				for (const snapshot of snapshots) {
					expect(snapshot.element.style.getPropertyValue(snapshot.property)).toBe(snapshot.value)
					expect(snapshot.element.style.getPropertyPriority(snapshot.property)).toBe(
						snapshot.priority,
					)
				}
				expect(fixture.panel.getAttribute('data-popper-placement')).toBe(attribute)
				expect(placement.placement).toBeUndefined()
			} finally {
				placement.destroy()
				fixture.destroy()
			}
		},
	)

	it('records every request of a scroll burst, rewrites no unchanged placement, and stays idle after destroy', async () => {
		const fixture = await createPlacementFixture({
			name: 'burst',
			plugin: 'Dropdown',
			placement: 'bottom-start',
		})
		const placement = new PlacementRecorder(fixture.options)
		const recorder = createRecorder<readonly [readonly MutationRecord[], MutationObserver]>()
		const observer = new MutationObserver(recorder.handler)
		try {
			await waitForFrame()
			await waitForFrame()
			await waitForFrame()
			observer.observe(fixture.panel, {
				attributes: true,
				attributeFilter: ['data-popper-placement'],
			})
			placement.requests.clear()
			for (const burst of Array.from({ length: 20 }, () => new Event('scroll', { bubbles: true })))
				fixture.toggle.dispatchEvent(burst)
			await waitForFrame()
			await waitForFrame()
			// Bootstrap writes the placement attribute once per open, so a correction rewrites it only when the side changes.
			expect(recorder.calls.flatMap(([records]) => records)).toHaveLength(0)
			expect(placement.requests.count).toBe(20)
			recorder.clear()
			await waitForFrame()
			await waitForFrame()
			expect(recorder.count).toBe(0)
			placement.requests.clear()
			fixture.toggle.style.width = '130px'
			await waitForFrame()
			await waitForFrame()
			await waitForFrame()
			expect(placement.requests.count).toBeGreaterThan(0)
			placement.update()
			placement.destroy()
			await waitForFrame()
			recorder.clear()
			placement.requests.clear()
			fixture.toggle.style.width = '150px'
			fixture.panel.style.height = '140px'
			fixture.toggle.dispatchEvent(new Event('scroll', { bubbles: true }))
			window.dispatchEvent(new Event('resize'))
			await waitForFrame()
			await waitForFrame()
			await waitForFrame()
			expect(recorder.count).toBe(0)
			expect(placement.requests.count).toBe(0)
		} finally {
			observer.disconnect()
			placement.destroy()
			fixture.destroy()
		}
	})

	it('keeps its fallback rules through a correction that moves the panel', async () => {
		const fixture = await createPlacementFixture({
			name: 'rules',
			plugin: 'Tooltip',
			placement: 'top',
		})
		const placement = new BootstrapPlacement(fixture.options)
		try {
			await waitForFrame()
			await waitForFrame()
			await waitForFrame()
			const name = fixture.panel.style.getPropertyValue('position-anchor')
			const adopted = requireValue(
				document.adoptedStyleSheets.find((entry) =>
					[...entry.cssRules].some((rule) => rule.cssText.includes(name)),
				),
			)
			const rules = [...adopted.cssRules]
			const { left } = fixture.panel.getBoundingClientRect()
			fixture.toggle.style.left = '180px'
			placement.update()
			await waitForFrame()
			await waitForFrame()
			await waitForFrame()
			expect(fixture.panel.getBoundingClientRect().left).not.toBe(left)
			// Replacing the text of a sheet gives it other rule objects.
			expect([...adopted.cssRules].every((rule, index) => rule === rules[index])).toBe(true)
		} finally {
			placement.destroy()
			fixture.destroy()
		}
	})

	it('requests a correction for a scroll that can move the pair alone', async () => {
		const fixture = await createPlacementFixture({
			name: 'scrollers',
			plugin: 'Dropdown',
			placement: 'bottom-start',
			scroll: true,
		})
		const boundary = build('div')
		const pane = build('div')
		const inner = build('div')
		pane.style.cssText = 'position:fixed;left:0;top:0;width:80px;height:40px;overflow:auto'
		inner.style.height = '400px'
		pane.append(inner)
		const bounds = build('div')
		bounds.append(boundary)
		document.body.append(pane, bounds)
		const placement = new PlacementRecorder({ ...fixture.options, boundary })
		const scrolls = createRecorder<readonly [Event]>()
		pane.addEventListener('scroll', scrolls.handler)
		try {
			await waitForFrame()
			await waitForFrame()
			await waitForFrame()
			placement.requests.clear()
			pane.scrollTop = 60
			await waitForFrame()
			await waitForFrame()
			expect([scrolls.count > 0, placement.requests.count]).toStrictEqual([true, 0])
			for (const [index, target] of [fixture.wrapper, fixture.panel, bounds, document].entries()) {
				target.dispatchEvent(new Event('scroll'))
				expect(placement.requests.count).toBe(index + 1)
			}
		} finally {
			placement.destroy()
			pane.remove()
			bounds.remove()
			fixture.destroy()
		}
	})

	it('requests a correction for each scroll of a page whose reference stands in a shadow root', async () => {
		const scroller = build('div')
		const host = build('div')
		const reference = build('button')
		const panel = build('div')
		host.attachShadow({ mode: 'open' }).append(reference, panel)
		scroller.append(host)
		document.body.append(scroller)
		const placement = new PlacementRecorder({ reference, element: panel })
		try {
			await waitForFrame()
			await waitForFrame()
			await waitForFrame()
			placement.requests.clear()
			scroller.dispatchEvent(new Event('scroll'))
			expect(placement.requests.count).toBe(1)
		} finally {
			placement.destroy()
			scroller.remove()
		}
	})

	it('writes the arrow before the last move of the panel, so no measure follows that write', async () => {
		const fixture = await createPlacementFixture({
			name: 'order',
			plugin: 'Tooltip',
			placement: 'top',
		})
		const recorder = createRecorder<readonly [readonly MutationRecord[], MutationObserver]>()
		const observer = new MutationObserver(recorder.handler)
		observer.observe(fixture.panel, { attributes: true, subtree: true, attributeFilter: ['style'] })
		const placement = new BootstrapPlacement(fixture.options)
		try {
			const targets = observer.takeRecords().map(({ target }) => target)
			expect(targets).toContain(fixture.arrow)
			expect(targets.at(-1)).toBe(fixture.panel)
		} finally {
			observer.disconnect()
			placement.destroy()
			fixture.destroy()
		}
	})

	it('cancels the correction task after its requested frame when destroyed', async () => {
		const fixture = await createPlacementFixture({
			name: 'task',
			plugin: 'Dropdown',
			placement: 'bottom-start',
		})
		const placement = new BootstrapPlacement(fixture.options)
		try {
			await waitForFrame()
			await waitForFrame()
			await waitForFrame()
			placement.update()
			await waitForFrame()
			placement.destroy()
			const style = fixture.panel.style.cssText
			await waitForFrame()
			await waitForFrame()
			expect(fixture.panel.style.cssText).toBe(style)
			expect(fixture.panel.getAttribute('data-popper-placement')).toBeNull()
		} finally {
			placement.destroy()
			fixture.destroy()
		}
	})

	it('proves Popper visibility metadata is absent from the Bootstrap sheet and engine', async () => {
		const fixture = await createPlacementFixture({
			name: 'visibility',
			plugin: 'Dropdown',
			placement: 'bottom-start',
			scroll: true,
		})
		const placement = new BootstrapPlacement(fixture.options)
		try {
			fixture.wrapper.scrollTop = 1000
			requireValue(fixture.oracle.document.getElementById('placement-boundary')).scrollTop = 1000
			fixture.oracle.call(fixture.oracleToggle, 'update')
			await waitForFrame()
			await waitForFrame()
			for (const name of ['data-popper-reference-hidden', 'data-popper-escaped']) {
				expect(sheet).not.toContain(name)
				expect(fixture.expected.hasAttribute(name)).toBe(true)
				expect(fixture.panel.hasAttribute(name)).toBe(false)
			}
		} finally {
			placement.destroy()
			fixture.destroy()
		}
		expect(
			ledger.compare(
				[
					{
						label: 'popper-visibility-attributes',
						readings: [
							{
								path: 'floating',
								property: 'data-popper-reference-hidden,data-popper-escaped',
								value:
									'Popper hide modifier attributes present for a clipped reference and escaped box',
							},
						],
					},
				],
				[
					{
						label: 'popper-visibility-attributes',
						readings: [
							{
								path: 'floating',
								property: 'data-popper-reference-hidden,data-popper-escaped',
								value: 'Absent',
							},
						],
					},
				],
				ledger.rows.filter((row) => row.scenario === 'popper-visibility-attributes'),
			),
		).toEqual({ differences: [], unused: [] })
	})

	it('measures the fixed dropdown menu escaping a plain scroller clip that clips the Bootstrap menu, with both clipped under a transformed ancestor', async () => {
		for (const transformed of [false, true]) {
			const markup = `<div id="clip-scroller" style="position:absolute;left:80px;top:180px;width:240px;height:70px;${transformed ? 'overflow:hidden;transform:translateZ(0)' : 'overflow:auto'}"><div class="dropdown"><button data-bs-toggle="dropdown">Menu</button><div class="dropdown-menu"><button class="dropdown-item">Item</button></div></div><div style="height:400px"></div></div>`
			const native = await createOracle({ plugin: 'Dropdown', markup })
			const oracle = await createOracle({ plugin: 'Dropdown', markup })
			const dropdown = createBootstrapDropdown(
				requireValue(native.root.querySelector<HTMLElement>('[data-bs-toggle]')),
			)
			try {
				dropdown.show()
				oracle.call(requireValue(oracle.root.querySelector('[data-bs-toggle]')), 'show')
				for (const realm of [native, oracle])
					requireValue(realm.document.getElementById('clip-scroller')).scrollTop = 80
				await waitForFrame()
				await waitForFrame()
				// The engine's realm is the first, Bootstrap's the second; each checkpoint carries the label the departure row names.
				const [actual, expected] = [native, oracle].map((realm) => {
					const scroller = requireValue(realm.document.getElementById('clip-scroller'))
					const menu = requireValue(realm.root.querySelector<HTMLElement>('.dropdown-menu'))
					const clip = scroller.getBoundingClientRect()
					const box = menu.getBoundingClientRect()
					const x = box.x + box.width / 2
					const y = box.y + box.height / 2
					const hit = realm.document.elementFromPoint(x, y)
					return [
						{
							label: 'dropdown:fixed-clip',
							readings: [
								{ path: '$', property: 'scroll', value: String(scroller.scrollTop) },
								{ path: '$', property: 'show', value: String(menu.classList.contains('show')) },
								{
									path: '$',
									property: 'center',
									value: String(
										x >= clip.left && x <= clip.right && y >= clip.top && y <= clip.bottom,
									),
								},
								{
									path: '$',
									property: 'hit',
									value:
										hit && menu.contains(hit) && hit.closest('.dropdown-item')
											? 'dropdown-item'
											: hit?.localName,
								},
							],
						},
					]
				})
				// The plain scroller clips only Bootstrap's menu; a transformed ancestor clips both, which records no departure.
				expect(
					ledger.compare(
						requireValue(expected),
						requireValue(actual),
						transformed ? [] : ledger.rows.filter((row) => row.scenario === 'dropdown:fixed-clip'),
					),
				).toEqual({ differences: [], unused: [] })
				for (const [transcript, hit] of [
					[actual, transformed ? 'html' : 'dropdown-item'],
					[expected, 'html'],
				] as const)
					expect(requireValue(transcript)[0]?.readings).toEqual([
						{ path: '$', property: 'scroll', value: '80' },
						{ path: '$', property: 'show', value: 'true' },
						{ path: '$', property: 'center', value: 'false' },
						{ path: '$', property: 'hit', value: hit },
					])
			} finally {
				dropdown.destroy()
				native.destroy()
				oracle.destroy()
			}
		}
	})
})

describe('Placement moving geometry', () => {
	it.each(
		(['Dropdown', 'Tooltip', 'Popover'] as const).flatMap((plugin) =>
			[
				{
					motion: 'scroll',
					steps: [
						{
							action: 'scroll' as const,
							selector: '#placement-boundary',
							arguments: [300, 0],
						},
					],
				},
				{ motion: 'resize', steps: [{ action: 'resize' as const, arguments: [300, 500] }] },
				{ motion: 'transform', steps: [] },
			].map((row) => ({ ...row, plugin })),
		),
	)(
		'tracks the Bootstrap panel geometry for $plugin-$motion',
		async ({ plugin, motion, steps }) => {
			const fixture = await createPlacementFixture({
				name: `${plugin}-${motion}`,
				plugin,
				placement: plugin === 'Dropdown' ? 'bottom-start' : 'bottom',
				scroll: motion === 'scroll',
				transformed: motion === 'transform',
			})
			const placement = new BootstrapPlacement(fixture.options)
			try {
				await runSteps(fixture.oracle, steps)
				await runSteps(
					{
						root: document.body,
						call() {},
						resize: (width, height) => page.viewport(width, height),
					},
					steps,
				)
				await waitForFrame()
				await waitForFrame()
				await waitForFrame()
				const expected = readPlacementGeometry(fixture.expected, fixture.expectedArrow)
				const actual = readPlacementGeometry(fixture.panel, fixture.arrow)
				console.log(JSON.stringify({ name: `${plugin}-${motion}`, expected, actual }))
				expect(actual.placement).toBe(expected.placement)
				for (const [native, oracle] of [
					[actual.box, expected.box],
					...(actual.arrow && expected.arrow ? [[actual.arrow, expected.arrow]] : []),
				])
					for (const coordinate of ['x', 'y', 'width', 'height', 'right', 'bottom'] as const)
						expect(
							Math.abs(requireValue(native)[coordinate] - requireValue(oracle)[coordinate]),
						).toBeLessThanOrEqual(1)
			} finally {
				placement.destroy()
				fixture.destroy()
				await page.viewport(414, 896)
			}
		},
	)
})

describe('Placement departures', () => {
	it('consumes every selected departure', () => {
		expect(ledger.unused).toEqual([])
		expect(ledger.unproven).toEqual([])
	})
})

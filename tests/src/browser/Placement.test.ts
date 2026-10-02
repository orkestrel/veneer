import type { PlacementScenario } from '../../setupBrowser.js'
import { requireValue } from '@orkestrel/test'
import { waitForFrame } from '@orkestrel/test/browser'
import { page } from 'vitest/browser'
import { describe, expect, it } from 'vitest'
import { Placement } from '../../../src/browser/Placement.js'
import { createPlacementFixture, readPlacementGeometry } from '../../setupBrowser.js'
import 'bootstrap/dist/css/bootstrap.css'

describe('Placement population', () => {
	it.each<PlacementScenario>([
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
	])('$name', async (scenario) => {
		await page.viewport(scenario.width ?? 414, 896)
		const fixture = await createPlacementFixture(scenario)
		const placement = new Placement(fixture.options)
		try {
			await waitForFrame()
			await waitForFrame()
			const expected = readPlacementGeometry(fixture.expected, fixture.expectedArrow)
			const actual = readPlacementGeometry(fixture.panel, fixture.arrow)
			console.log(
				JSON.stringify({
					name: scenario.name,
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

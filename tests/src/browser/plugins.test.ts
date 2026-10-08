import {
	Alert,
	Button,
	Registry,
	createAlertPlugin,
	createBootstrapPlugins,
	createButtonPlugin,
	createTooltipPlugin,
	createPopoverPlugin,
	createVeneer,
} from '@src/browser'
import { build, render } from '@orkestrel/test/browser'
import { describe, expect, it } from 'vitest'
import { createRecorder, requireValue } from '@orkestrel/test'
import {
	BOOTSTRAP_PLUGIN_SITES,
	createOracle,
	recordTranscript,
	DepartureLedger,
} from '../../setupBrowser.js'

describe('plugin factories', () => {
	it.each(['modal', 'offcanvas'])(
		'matches Bootstrap direct SVG %s opener events',
		async (family) => {
			const root = render(
				`<svg data-bs-toggle="${family}" data-bs-target="#svg-panel"><rect /></svg><div id="svg-panel" class="${family}"><div class="modal-dialog"></div></div>`,
			)
			root.tabIndex = -1
			const oracle = await createOracle({
				plugin: family === 'modal' ? 'Modal' : 'Offcanvas',
				markup: root.outerHTML,
			})
			const expectedRoot = requireValue(oracle.root.querySelector<HTMLElement>('div'))
			const scope = createVeneer(root, { plugins: createBootstrapPlugins() })
			const controller = new AbortController()
			try {
				const transcripts = []
				for (const container of [expectedRoot, root]) {
					container.focus()
					container.addEventListener(`show.bs.${family}`, (event) => event.preventDefault(), {
						signal: controller.signal,
					})
					transcripts.push(
						await recordTranscript(container, (checkpoint) => {
							requireValue(container.querySelector('rect')).dispatchEvent(
								new MouseEvent('click', { bubbles: true, cancelable: true }),
							)
							checkpoint('svg-overlay')
						}),
					)
				}
				expect(
					new DepartureLedger([], 'Veneer').compare(
						requireValue(transcripts[0]),
						requireValue(transcripts[1]),
						[],
					),
				).toEqual({ differences: [], unused: [] })
			} finally {
				controller.abort()
				scope.destroy()
				oracle.destroy()
				root.remove()
			}
		},
	)
	it('matches Bootstrap modal selector failure before click prevention', async () => {
		const root = render('<a href="./page.html" data-bs-toggle="modal">Open</a>')
		root.tabIndex = -1
		const oracle = await createOracle({ plugin: 'Modal', markup: root.outerHTML })
		const expectedRoot = requireValue(oracle.root.querySelector<HTMLElement>('div'))
		const scope = createVeneer(root, { plugins: createBootstrapPlugins() })
		const controller = new AbortController()
		try {
			const transcripts = []
			for (const container of [expectedRoot, root]) {
				container.focus()
				const errors = createRecorder<readonly [string]>()
				const prevention = createRecorder<readonly [boolean]>()
				container.addEventListener(
					'click',
					(event) => {
						prevention.handler(event.defaultPrevented)
						// Record routed cancellation before stopping the fixture's navigation.
						event.preventDefault()
					},
					{ signal: controller.signal },
				)
				requireValue(container.ownerDocument.defaultView).addEventListener(
					'error',
					(event) => {
						errors.handler(event.message)
						event.preventDefault()
						event.stopImmediatePropagation()
					},
					{ capture: true, signal: controller.signal },
				)
				transcripts.push(
					await recordTranscript(container, (checkpoint) => {
						const event = new MouseEvent('click', { bubbles: true, cancelable: true })
						requireValue(container.querySelector('a')).dispatchEvent(event)
						checkpoint('modal-selector', [
							{ path: '$', property: 'prevented', value: String(prevention.calls[0]?.[0]) },
							{ path: '$', property: 'errors', value: String(errors.count) },
						])
					}),
				)
			}
			expect(requireValue(transcripts[0])[0]?.readings).toEqual(
				expect.arrayContaining([
					{ path: '$', property: 'prevented', value: 'false' },
					{ path: '$', property: 'errors', value: '1' },
				]),
			)
			expect(
				new DepartureLedger([], 'Veneer').compare(
					requireValue(transcripts[0]),
					requireValue(transcripts[1]),
					[],
				),
			).toEqual({ differences: [], unused: [] })
		} finally {
			controller.abort()
			scope.destroy()
			oracle.destroy()
			root.remove()
		}
	})
	it('declares tip boot only with an explicit true option', () => {
		for (const factory of [createTooltipPlugin, createPopoverPlugin]) {
			expect(factory().boot).toBeUndefined()
			expect(factory({ boot: false }).boot).toBeUndefined()
			const plugin = factory({ boot: true })
			expect(plugin.boot?.selector).toBe(`[data-bs-toggle="${plugin.name}"]`)
		}
	})
	it('pins the restricted route list and prevents disabled dismisses before refusing them', () => {
		const restricted = createBootstrapPlugins().flatMap((plugin) =>
			plugin.routes
				.filter(
					(route) =>
						route.selector.includes('data-bs-dismiss') ||
						plugin.name === 'offcanvas' ||
						plugin.name === 'tab',
				)
				.map((route) => ({ plugin, route })),
		)
		expect(restricted.map(({ plugin, route }) => [plugin.name, route.selector])).toEqual([
			['alert', '[data-bs-dismiss="alert"]'],
			['modal', '[data-bs-dismiss="modal"]'],
			['offcanvas', '[data-bs-toggle="offcanvas"]'],
			['offcanvas', '[data-bs-dismiss="offcanvas"]'],
			['tab', '[data-bs-toggle="tab"], [data-bs-toggle="pill"], [data-bs-toggle="list"]'],
			['toast', '[data-bs-dismiss="toast"]'],
		])
		for (const { plugin, route } of restricted) {
			const root = render(
				'<div id="restricted-host" class="alert modal offcanvas toast"><div class="modal-dialog"></div></div><div class="nav"><a class="disabled" href="#restricted-host" data-bs-target="#restricted-host">Trigger</a></div>',
			)
			const trigger = requireValue(root.querySelector<HTMLElement>('a'))
			const host =
				plugin.name === 'tab'
					? trigger
					: requireValue(root.querySelector<HTMLElement>('#restricted-host'))
			const registry = new Registry(document)
			try {
				const refused = new MouseEvent('click', { cancelable: true })
				route.execute({ trigger, event: refused, registry })
				expect(refused.defaultPrevented).toBe(true)
				expect(registry.component(plugin, host)).toBeUndefined()
				expect(host.isConnected).toBe(true)
				trigger.classList.remove('disabled')
				route.execute({ trigger, event: new MouseEvent('click', { cancelable: true }), registry })
				expect(
					plugin.name === 'alert'
						? !host.isConnected
						: registry.component(plugin, host) !== undefined,
				).toBe(true)
			} finally {
				registry.component(plugin, host)?.destroy()
				root.remove()
			}
		}
	})
	it('matches every route and boot to the cited Bootstrap creation sites', () => {
		const plugins = createBootstrapPlugins()
		expect(plugins.map((plugin) => plugin.name)).toEqual(
			BOOTSTRAP_PLUGIN_SITES.map((site) => site.name),
		)
		for (const site of BOOTSTRAP_PLUGIN_SITES) {
			const plugin = requireValue(plugins.find((candidate) => candidate.name === site.name))
			expect(plugin.routes.map(({ event, selector }) => ({ event, selector }))).toEqual(site.routes)
			expect(plugin.boot?.selector).toBe(site.boot)
		}
	})
	it('returns named frozen plugins whose guards accept their class and refuse another', () => {
		const registry = new Registry(document)
		const other = new Button(build('button'), registry.context(createButtonPlugin()))
		const alert = new Alert(build('div'), registry.context(createAlertPlugin()))
		try {
			for (const plugin of createBootstrapPlugins()) {
				const host = build('div')
				const component = plugin.create(host, registry)
				try {
					expect(Object.isFrozen(plugin)).toBe(true)
					expect(Object.isFrozen(plugin.routes)).toBe(true)
					expect(plugin.is(component)).toBe(true)
					expect(plugin.is(undefined)).toBe(false)
					expect(plugin.is(other)).toBe(plugin.name === 'button')
					expect(registry.component(plugin, host)).toBe(component)
					expect(plugin.is(alert)).toBe(plugin.name === 'alert')
				} finally {
					component.destroy()
				}
			}
		} finally {
			other.destroy()
			alert.destroy()
		}
	})
	it('returns the collection in Bootstrap bundle order', () => {
		expect(createBootstrapPlugins().map((plugin) => plugin.name)).toEqual([
			'alert',
			'button',
			'carousel',
			'collapse',
			'dropdown',
			'modal',
			'offcanvas',
			'popover',
			'scrollspy',
			'tab',
			'toast',
			'tooltip',
		])
	})
	it('registers nothing and attaches nothing when every factory is called', () => {
		const toggle = build('button', { attributes: { 'data-bs-toggle': 'button' } })
		document.body.append(toggle)
		try {
			const plugins = createBootstrapPlugins()
			toggle.click()
			expect(toggle.classList.contains('active')).toBe(false)
			for (const plugin of plugins)
				expect(new Registry(document).component(plugin, toggle)).toBeUndefined()
		} finally {
			toggle.remove()
		}
	})
})

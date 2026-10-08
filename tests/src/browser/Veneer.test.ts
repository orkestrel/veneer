import type { ComponentContext, ComponentInterface, RegistryInterface } from '@src/browser'
import { attempt, isObject } from '@orkestrel/contract'
import {
	createRecorder,
	requireValue,
	waitForEvent,
	waitForCondition,
	waitForDelay,
} from '@orkestrel/test'
import { build, createPointerEvent, render } from '@orkestrel/test/browser'
import {
	Veneer,
	Button,
	buildPlugin,
	createButton,
	Registry,
	createVeneer,
	createButtonPlugin,
	createDropdown,
	createModalPlugin,
	createAlertPlugin,
	createToastPlugin,
	createCollapse,
	createCollapsePlugin,
	createTabPlugin,
	createTooltipPlugin,
	createPopoverPlugin,
	createBootstrapPlugins,
} from '@src/browser'
import { isVeneerError } from '@src/core'
import {
	DepartureLedger,
	buildComponentLifetime,
	buildConflict,
	buildAlert,
	buildButton,
	buildCarousel,
	buildCollapse,
	buildDropdown,
	buildModal,
	buildScrollspy,
	buildTabs,
	buildToast,
	buildTooltip,
	buildPopover,
	buildEnginePlugin,
	createKeyboardEvent,
	createOracle,
	recordTranscript,
	ELEMENT_ROUTE_SCENARIOS,
} from '../../setupBrowser.js'
import { readDepartures } from '../../setup.js'
import guide from '../../../guides/veneer.md?raw'
import { describe, expect, it } from 'vitest'
import 'bootstrap/dist/css/bootstrap.css'

describe('engine contexts and routing', () => {
	it.each([false, true])('stops clearing after a handler destroys its scope: %s', (destroyed) => {
		const host = build('button')
		document.body.append(host)
		const calls = createRecorder<readonly [string]>()
		const first = buildEnginePlugin({
			clear: {
				events: ['probe-clear'],
				execute: () => {
					calls.handler('first')
					if (destroyed) scope.destroy()
				},
			},
		})
		const next = buildEnginePlugin({
			name: 'next',
			clear: { events: ['probe-clear'], execute: () => calls.handler('next') },
		})
		const scope = createVeneer(host, { plugins: [first.plugin, next.plugin] })
		try {
			host.dispatchEvent(new Event('probe-clear', { bubbles: true }))
			expect(calls.calls).toEqual(destroyed ? [['first']] : [['first'], ['next']])
			expect(scope.destroyed).toBe(destroyed)
		} finally {
			scope.destroy()
			host.remove()
		}
	})
	it('contains a failed host boot and continues hosts, plugins, and later clicks', () => {
		const root = render('<button data-notice>Failed</button><button data-notice>Later</button>')
		document.body.append(root)
		const hosts = root.querySelectorAll<HTMLElement>('button')
		const failed = requireValue(hosts[0])
		const later = requireValue(hosts[1])
		const failure = new Error('Host boot refused')
		const clicks = createRecorder<readonly []>()
		const observed = createRecorder<readonly [unknown]>()
		const controller = new AbortController()
		window.addEventListener(
			'error',
			(event) => {
				observed.handler(event.error)
				event.preventDefault()
				event.stopImmediatePropagation()
			},
			{ capture: true, signal: controller.signal },
		)
		const first = buildEnginePlugin({
			boot: {
				selector: '[data-notice]',
				execute: (component) => {
					if (component.element === failed) throw failure
				},
			},
			routes: [{ event: 'click', selector: '[data-notice]', execute: () => clicks.handler() }],
		})
		const second = buildEnginePlugin({ name: 'second', boot: { selector: '[data-notice]' } })
		try {
			const scope = createVeneer(root, { plugins: [first.plugin, second.plugin] })
			const registry = new Registry(document)
			expect(scope.destroyed).toBe(false)
			expect(registry.component(first.plugin, later)?.destroyed).toBe(false)
			for (const host of hosts)
				expect(registry.component(second.plugin, host)?.destroyed).toBe(false)
			expect(observed.calls).toEqual([[failure]])
			later.click()
			expect(clicks.count).toBe(1)
			expect(first.creations.count).toBe(2)
			expect(registry.component(first.plugin, later)?.destroyed).toBe(false)
		} finally {
			createVeneer(root).destroy()
			controller.abort()
			root.remove()
		}
	})
	it.each(['[', '.never-matches'])(
		'isolates boot selector failures from later plugins: %s',
		(selector) => {
			const host = render('<button data-notice>Host</button>')
			document.body.append(host)
			const errors = createRecorder<readonly [unknown]>()
			const controller = new AbortController()
			window.addEventListener(
				'error',
				(event) => {
					errors.handler(event.error)
					event.preventDefault()
					event.stopImmediatePropagation()
				},
				{ capture: true, signal: controller.signal },
			)
			const first = buildEnginePlugin({ name: 'broken', boot: { selector } })
			const second = buildEnginePlugin({ name: 'notice', boot: { selector: '[data-notice]' } })
			try {
				const scope = createVeneer(host, { plugins: [first.plugin, second.plugin] })
				expect(second.creations.count).toBe(1)
				expect(errors.count).toBe(selector === '[' ? 1 : 0)
				expect(
					errors.calls.map(([error]) => (isObject(error) ? Reflect.get(error, 'name') : undefined)),
				).toEqual(selector === '[' ? ['SyntaxError'] : [])
				expect(scope.destroyed).toBe(false)
			} finally {
				createVeneer(host).destroy()
				controller.abort()
				host.remove()
			}
		},
	)
	it.each(['[', '.never-matches'])(
		'isolates selector failures from later routes: %s',
		(selector) => {
			const host = build('button', { attributes: { 'data-bs-toggle': 'button' } })
			document.body.append(host)
			const errors = createRecorder<readonly [unknown]>()
			const controller = new AbortController()
			window.addEventListener(
				'error',
				(event) => {
					errors.handler(event.error)
					event.preventDefault()
					event.stopImmediatePropagation()
				},
				{ capture: true, signal: controller.signal },
			)
			const first = buildEnginePlugin({ routes: [{ event: 'click', selector }] })
			const scope = createVeneer(host, { plugins: [first.plugin, createButtonPlugin()] })
			try {
				host.click()
				expect(errors.count).toBe(selector === '[' ? 1 : 0)
				expect(
					errors.calls.map(([error]) => (isObject(error) ? Reflect.get(error, 'name') : undefined)),
				).toEqual(selector === '[' ? ['SyntaxError'] : [])
				expect(host.getAttribute('aria-pressed')).toBe('true')
			} finally {
				scope.destroy()
				controller.abort()
				host.remove()
			}
		},
	)
	it.each(['route', 'clear'])(
		'owns settled components and refuses retained registries after destroy: %s',
		(source) => {
			const root = render('<button>Host</button><button>Later</button>')
			const host = requireValue(root.querySelector<HTMLElement>('button'))
			const later = requireValue(root.querySelectorAll<HTMLElement>('button')[1])
			const captured = createRecorder<readonly [RegistryInterface]>()
			const plugin = createButtonPlugin()
			const scope = new Veneer(root, [
				{
					...plugin,
					routes:
						source === 'route'
							? [
									{
										event: 'click',
										selector: 'button',
										execute: ({ registry }) => captured.handler(registry),
									},
								]
							: [],
					clear: {
						events: source === 'clear' ? ['click'] : [],
						execute: (_event, registry) => captured.handler(registry),
					},
				},
			])
			const plain = new Registry(document)
			try {
				host.click()
				const registry = requireValue(captured.calls[0]?.[0])
				const owned = registry.settle(plugin, host, {}, (context) => new Button(host, context))
				const independent = plain.settle(plugin, later, {}, (context) => new Button(later, context))
				expect(owned.destroyed).toBe(false)
				scope.destroy()
				expect(owned.destroyed).toBe(true)
				expect(plain.component(plugin, host)).toBeUndefined()
				expect(independent.destroyed).toBe(false)
				expect(() =>
					registry.settle(plugin, host, {}, (context) => new Button(host, context)),
				).toThrow(expect.objectContaining({ code: 'VENEER_DESTROYED' }))
				expect(() =>
					registry.settle(plugin, later, {}, (context) => new Button(later, context)),
				).toThrow(expect.objectContaining({ code: 'VENEER_DESTROYED' }))
				expect(plain.component(plugin, host)).toBeUndefined()
				independent.toggle()
				expect(later.getAttribute('aria-pressed')).toBe('true')
			} finally {
				scope.destroy()
				plain.component(plugin, host)?.destroy()
				plain.component(plugin, later)?.destroy()
				root.remove()
			}
		},
	)
	it.each([false, true])(
		'retains settled components and routes when every boot fails: deferred=%s',
		(deferred) => {
			const frame = build('iframe')
			document.body.append(frame)
			const root = requireValue(frame.contentDocument)
			if (deferred) root.open()
			if (!root.body) root.write('<html><body></body></html>')
			root.body.innerHTML = '<button>Host</button>'
			const host = requireValue(root.querySelector<HTMLElement>('button'))
			const realm = requireValue(root.defaultView)
			const plugin = createButtonPlugin()
			const created = createRecorder<readonly [Button]>()
			const observed = createRecorder<readonly [unknown]>()
			const failure = new Error('Settled boot failed')
			const controller = new AbortController()
			realm.addEventListener(
				'error',
				(event) => {
					observed.handler(event.error)
					event.preventDefault()
					event.stopImmediatePropagation()
				},
				{ capture: true, signal: controller.signal },
			)
			try {
				const result = attempt(
					() =>
						new Veneer(root, [
							{
								...plugin,
								boot: {
									selector: 'button',
									execute: ({ registry }) => {
										created.handler(
											registry.settle(plugin, host, {}, (context) => new Button(host, context)),
										)
										throw failure
									},
								},
							},
						]),
				)
				expect(result.success).toBe(true)
				if (deferred) realm.dispatchEvent(new Event('load'))
				expect(observed.calls).toEqual([[failure]])
				expect(created.count).toBe(1)
				expect(created.calls[0]?.[0].destroyed).toBe(false)
				expect(new Registry(root).component(plugin, host)).toBe(created.calls[0]?.[0])
				expect(result.success ? result.value.destroyed : undefined).toBe(false)
				host.setAttribute('data-bs-toggle', 'button')
				host.click()
				expect(host.getAttribute('aria-pressed')).toBe('true')
				createVeneer(root).destroy()
			} finally {
				for (const [component] of created.calls) component.destroy()
				controller.abort()
				frame.remove()
			}
		},
	)
	it.each([false, true])(
		'contains a failed boot and preserves its conflict, deferred=%s',
		async (deferred) => {
			const frame = build('iframe')
			document.body.append(frame)
			const frameDocument = requireValue(frame.contentDocument)
			if (deferred) frameDocument.open()
			if (!frameDocument.body) frameDocument.write('<html><body></body></html>')
			frameDocument.body.innerHTML =
				'<button data-notice>First</button><button data-notice>Second</button>'
			const root = frameDocument.body
			const realm = requireValue(frameDocument.defaultView)
			const hosts = root.querySelectorAll<HTMLElement>('button')
			const first = requireValue(hosts[0])
			const second = requireValue(hosts[1])
			const holder = buildEnginePlugin({ name: 'button' })
			const registry = new Registry(frameDocument)
			const incumbent = holder.plugin.create(second, registry)
			const failures = createRecorder<readonly [unknown]>()
			const observed = createRecorder<readonly [unknown]>()
			const scopes = createRecorder<readonly [ReturnType<typeof createVeneer>]>()
			const plugin = buildPlugin({
				name: 'button',
				is: createButtonPlugin().is,
				create: (element, context) => {
					scopes.handler(createVeneer(root, { plugins: createBootstrapPlugins() }))
					const result = attempt(() => new Button(element, context))
					if (result.success) return result.value
					failures.handler(result.error)
					throw result.error
				},
				boot: { selector: '[data-notice]' },
			})
			const controller = new AbortController()
			realm.addEventListener(
				'error',
				(event) => {
					observed.handler(event.error)
					event.preventDefault()
					event.stopImmediatePropagation()
				},
				{ capture: true, signal: controller.signal },
			)
			try {
				const result = attempt(() => createVeneer(root, { plugins: [plugin] }))
				expect(result.success).toBe(true)
				if (deferred) {
					realm.dispatchEvent(new Event('load'))
				} else {
					if (!result.success) observed.handler(result.error)
				}
				expect(failures.count).toBe(1)
				expect(observed.calls[0]?.[0]).toBe(failures.calls[0]?.[0])
				expect(observed.calls[0]?.[0]).toHaveProperty('code', 'REGISTRY_CONFLICT')
				const scope = requireValue(scopes.calls[0]?.[0])
				expect(scope.destroyed).toBe(false)
				expect(registry.component(plugin, first)?.destroyed).toBe(false)
				expect(incumbent.destroyed).toBe(false)
				const fresh = createVeneer(root, { plugins: [] })
				expect(fresh).toBe(scope)
				fresh.destroy()
			} finally {
				for (const [scope] of scopes.calls) scope.destroy()
				controller.abort()
				incumbent.destroy()
				frame.remove()
			}
		},
	)
	it('stops a two-target collapse when its first show destroys the scope', () => {
		const root = render(
			'<button data-bs-toggle="collapse" data-bs-target=".multi">Open</button><div class="collapse multi"></div><div class="collapse multi"></div>',
		)
		const scope = createVeneer(root, { plugins: [createCollapsePlugin()] })
		const panels = root.querySelectorAll<HTMLElement>('.multi')
		const second = requireValue(panels[1])
		const shows = createRecorder<readonly [Event]>()
		requireValue(panels[0]).addEventListener('show.bs.collapse', () => scope.destroy())
		second.addEventListener('show.bs.collapse', shows.handler)
		try {
			requireValue(root.querySelector<HTMLElement>('button')).click()
			expect(shows.count).toBe(0)
			expect(second.className).toBe('collapse multi')
			expect(new Registry(document).component(createCollapsePlugin(), second)).toBeUndefined()
		} finally {
			scope.destroy()
			root.remove()
		}
	})
	it('refuses a retained dead context before writes and leaves plain factories usable', () => {
		const root = render('<button data-notice>First</button><button>Second</button>')
		const rejected = createRecorder<readonly [Event]>()
		const contexts = createRecorder<readonly [ComponentContext<Button>]>()
		const plugin = buildPlugin({
			name: 'button',
			is: createButtonPlugin().is,
			create: (element, context) => {
				contexts.handler(context)
				return new Button(element, context)
			},
			boot: { selector: '[data-notice]' },
		})
		const scope = createVeneer(root, { plugins: [plugin] })
		const second = requireValue(root.querySelectorAll<HTMLElement>('button')[1])
		try {
			scope.destroy()
			const context = requireValue(contexts.calls[0]?.[0])
			expect(() => new Button(second, context, { on: { toggle: rejected.handler } })).toThrow(
				expect.objectContaining({ code: 'VENEER_DESTROYED' }),
			)
			expect(second.getAttribute('aria-pressed')).toBeNull()
			expect(context.component(second)).toBeUndefined()
			const independent = createButton(second)
			independent.toggle()
			expect(second.getAttribute('aria-pressed')).toBe('true')
			expect(rejected.count).toBe(0)
			independent.destroy()
		} finally {
			scope.destroy()
			root.remove()
		}
	})
	it('reports a throwing route and clear and continues to the next plugin', () => {
		const host = build('button', { attributes: { 'data-notice': '' } })
		document.body.append(host)
		const errors = createRecorder<readonly [unknown]>()
		const controller = new AbortController()
		window.addEventListener(
			'error',
			(event) => {
				errors.handler(event.error)
				event.preventDefault()
				event.stopImmediatePropagation()
			},
			{ capture: true, signal: controller.signal },
		)
		const failure = new Error('Dispatch refused')
		const first = buildEnginePlugin({
			routes: [
				{
					event: 'custom',
					selector: '[data-notice]',
					execute: () => {
						throw failure
					},
				},
			],
			clear: {
				events: ['custom'],
				execute: () => {
					throw failure
				},
			},
		})
		const next = buildEnginePlugin({
			name: 'next',
			routes: [{ event: 'custom', selector: '[data-notice]' }],
			clear: { events: ['custom'], execute: () => calls.handler('clear') },
		})
		const calls = createRecorder<readonly [string]>()
		const scope = createVeneer(host, { plugins: [first.plugin, next.plugin] })
		try {
			host.dispatchEvent(new Event('custom', { bubbles: true }))
			expect(next.creations.count).toBe(1)
			expect(calls.calls).toEqual([['clear']])
			expect(errors.calls).toEqual([[failure], [failure]])
		} finally {
			scope.destroy()
			controller.abort()
			host.remove()
		}
	})
	it.each(createBootstrapPlugins().map((plugin) => plugin.name))(
		'rejects a duplicate %s before hooks or host writes',
		async (name) => {
			const fixture =
				name === 'alert'
					? buildAlert()
					: name === 'button'
						? buildButton()
						: name === 'carousel'
							? buildCarousel(false)
							: name === 'collapse'
								? buildCollapse()
								: name === 'dropdown'
									? buildDropdown()
									: name === 'modal'
										? buildModal()
										: name === 'scrollspy'
											? buildScrollspy()
											: name === 'tab'
												? buildTabs()
												: name === 'toast'
													? buildToast()
													: name === 'tooltip'
														? buildTooltip()
														: name === 'popover'
															? buildPopover()
															: {
																	element: build('div', {
																		classes: 'offcanvas offcanvas-start',
																		attributes: { id: 'offcanvas', tabindex: '-1' },
																	}),
																}
			const root = render('')
			root.append(fixture.element)
			const selector =
				name === 'collapse'
					? '#panel'
					: name === 'dropdown'
						? '[data-bs-toggle="dropdown"]'
						: name === 'scrollspy'
							? '#spy'
							: name === 'tab'
								? '#last'
								: `#${name}`
			const host = requireValue(
				fixture.element.matches(selector)
					? fixture.element
					: fixture.element.querySelector<HTMLElement>(selector),
			)
			if (name === 'tooltip' || name === 'popover') host.setAttribute('data-bs-trigger', 'click')
			if (name === 'toast') host.classList.add('show')
			const scope = createVeneer(root, {
				plugins: createBootstrapPlugins().map((plugin) => ({
					name: plugin.name,
					is: plugin.is,
					create: plugin.create,
					routes: plugin.routes,
				})),
			})
			const first = createRecorder<readonly [Event]>()
			const rejected = createRecorder<readonly [Event]>()
			const component = buildConflict(name, host, first.handler)
			const attributes = host.outerHTML
			try {
				expect(() => buildConflict(name, host, rejected.handler)).toThrow(
					expect.objectContaining({ code: 'REGISTRY_CONFLICT' }),
				)
				expect(host.outerHTML).toBe(attributes)
				if (name === 'scrollspy')
					await waitForCondition('initial section activation', () => first.count === 1)
				const before = first.count
				if (name === 'scrollspy') host.scrollTo({ top: 400, behavior: 'instant' })
				else if (name === 'modal' || name === 'offcanvas') {
					const trigger = build('button', {
						attributes: { 'data-bs-toggle': name, 'data-bs-target': `#${name}` },
					})
					root.append(trigger)
					trigger.click()
				} else if (name === 'alert' || name === 'toast')
					requireValue(host.querySelector<HTMLElement>('[data-bs-dismiss]')).click()
				else if (name === 'carousel') requireValue(root.querySelector<HTMLElement>('#next')).click()
				else if (name === 'collapse')
					requireValue(root.querySelector<HTMLElement>('[data-bs-toggle="collapse"]')).click()
				else host.click()
				await waitForCondition('first component handles its trigger', () => first.count > before)
				await waitForDelay(30)
				expect(first.count).toBe(before + (name === 'toast' ? 2 : 1))
				expect(rejected.count).toBe(0)
			} finally {
				component.destroy()
				scope.destroy()
				root.remove()
			}
		},
	)
	it('routes and boots a consumer plugin through its context without an engine edit', () => {
		const host = build('button', { attributes: { 'data-notice': '' } })
		document.body.append(host)
		const fixture = buildEnginePlugin({ boot: { selector: '[data-notice]' } })
		const engine = new Veneer(host, [fixture.plugin])
		try {
			expect(fixture.creations.count).toBe(1)
			host.dispatchEvent(new Event('mechanics-route', { bubbles: true }))
			expect(fixture.creations.count).toBe(1)
			expect(fixture.dispatches.count).toBe(1)
			const component = requireValue(new Registry(document).component(fixture.plugin, host))
			expect(fixture.dispatches.calls[0]?.[1].context.component(host)).toBe(component)
			engine.destroy()
			expect(component.destroyed).toBe(true)
		} finally {
			engine.destroy()
			host.remove()
		}
	})
	it('returns the live scope despite other plugins and rejects another constructor', () => {
		const host = build('button', { attributes: { 'data-bs-toggle': 'button' } })
		document.body.append(host)
		const engine = createVeneer(host, { plugins: [] })
		try {
			expect(createVeneer(host, { plugins: [createButtonPlugin()] })).toBe(engine)
			expect(() => new Veneer(host)).toThrow(expect.objectContaining({ code: 'VENEER_ROOT' }))
			host.click()
			expect(host.classList.contains('active')).toBe(false)
		} finally {
			engine.destroy()
			host.remove()
		}
	})
	it('derives listeners from plugins and clears after all capture routes in list order', () => {
		const host = build('button', { attributes: { 'data-notice': '' } })
		document.body.append(host)
		const calls = createRecorder<readonly [string]>()
		const first = buildEnginePlugin({
			name: 'first',
			clear: { events: ['custom'], execute: () => calls.handler('first clear') },
			routes: [
				{ event: 'custom', selector: '[data-notice]', execute: () => calls.handler('first route') },
			],
		})
		const second = buildEnginePlugin({
			name: 'second',
			clear: { events: ['custom'], execute: () => calls.handler('second clear') },
			routes: [
				{
					event: 'custom',
					selector: '[data-notice]',
					execute: () => calls.handler('second route'),
				},
			],
		})
		const engine = new Veneer(host, [first.plugin, second.plugin])
		try {
			host.click()
			expect(calls.count).toBe(0)
			host.dispatchEvent(new Event('custom', { bubbles: true }))
			expect(calls.calls.map(([call]) => call)).toEqual([
				'first route',
				'second route',
				'first clear',
				'second clear',
			])
			engine.destroy()
			host.dispatchEvent(new Event('custom', { bubbles: true }))
			expect(calls.count).toBe(4)
		} finally {
			engine.destroy()
			host.remove()
		}
	})
	it('selects the nearest scope in capture phase and transfers routing after destruction', () => {
		const root = render(
			'<section><section><button data-notice><span>Toggle</span></button></section></section>',
		)
		document.body.append(root)
		const nested = requireValue(root.querySelector<HTMLElement>('section'))
		const button = requireValue(root.querySelector<HTMLElement>('button'))
		const child = requireValue(root.querySelector('span'))
		const fixture = buildEnginePlugin({
			routes: [
				{
					event: 'click',
					selector: '[data-notice]',
					execute: (component) => component.element.classList.toggle('active'),
				},
			],
		})
		const outer = new Veneer(root, [fixture.plugin])
		const inner = new Veneer(nested, [fixture.plugin])
		try {
			button.addEventListener('click', (event) => event.stopPropagation())
			child.dispatchEvent(createPointerEvent('click'))
			expect(button.classList.contains('active')).toBe(true)
			expect(fixture.creations.count).toBe(1)
			const component = requireValue(new Registry(document).component(fixture.plugin, button))
			inner.destroy()
			expect(component.destroyed).toBe(true)
			child.dispatchEvent(createPointerEvent('click'))
			expect(fixture.creations.count).toBe(2)
			expect(button.classList.contains('active')).toBe(false)
		} finally {
			inner.destroy()
			outer.destroy()
			root.remove()
		}
	})
	it('routes once when the owning handler synchronously removes its target', () => {
		const root = render('<section><button data-notice>Remove</button></section>')
		document.body.append(root)
		const button = requireValue(root.querySelector<HTMLElement>('button'))
		const calls = createRecorder<readonly []>()
		const fixture = buildEnginePlugin({
			routes: [
				{
					event: 'click',
					selector: '[data-notice]',
					execute: (component) => {
						calls.handler()
						component.element.remove()
					},
				},
			],
		})
		const inner = new Veneer(root, [fixture.plugin])
		const outer = new Veneer(document, [fixture.plugin])
		try {
			button.click()
			expect(calls.count).toBe(1)
			expect(button.isConnected).toBe(false)
		} finally {
			inner.destroy()
			outer.destroy()
			root.remove()
		}
	})
	it('clears every scope but each context resolves only the nearest scope', () => {
		const root = render('<section><section><button data-notice>Inside</button></section></section>')
		document.body.append(root)
		const nested = requireValue(root.querySelector<HTMLElement>('section'))
		const host = requireValue(root.querySelector<HTMLElement>('button'))
		const contexts = createRecorder<readonly [ComponentContext<ComponentInterface>]>()
		const fixture = buildEnginePlugin({
			boot: { selector: '[data-notice]' },
			clear: { events: ['click'], execute: (_event, context) => contexts.handler(context) },
		})
		const inner = new Veneer(nested, [fixture.plugin])
		const outer = new Veneer(root, [fixture.plugin])
		try {
			document.body.click()
			expect(contexts.count).toBe(2)
			const component = requireValue(new Registry(document).component(fixture.plugin, host))
			expect(
				contexts.calls.filter(([context]) => context.component(host) === component),
			).toHaveLength(1)
		} finally {
			inner.destroy()
			outer.destroy()
			root.remove()
		}
	})
	it('destroys the accordion sibling created through a scope component context', () => {
		const root = render(
			'<section id="context-accordion"><button data-bs-toggle="collapse" data-bs-target="#context-panel">Open</button><div id="context-panel" class="collapse" data-bs-parent="#context-accordion"></div><div class="collapse show" data-bs-parent="#context-accordion"></div></section>',
		)
		document.body.append(root)
		const engine = createVeneer(root, { plugins: [createCollapsePlugin()] })
		try {
			requireValue(root.querySelector<HTMLElement>('button')).click()
			const sibling = requireValue(root.querySelectorAll<HTMLElement>('.collapse, .collapsing')[1])
			const component = requireValue(
				new Registry(document).component(createCollapsePlugin(), sibling),
			)
			engine.destroy()
			expect(component.destroyed).toBe(true)
		} finally {
			engine.destroy()
			root.remove()
		}
	})
	it('destroys a tab keyboard target created through the boot component context', () => {
		const root = render(
			'<nav class="nav"><button class="active" data-bs-toggle="tab">First</button><button data-bs-toggle="tab">Next</button></nav>',
		)
		document.body.append(root)
		const engine = createVeneer(root, { plugins: [createTabPlugin()] })
		try {
			requireValue(root.querySelector('button')).dispatchEvent(
				createKeyboardEvent('keydown', { key: 'ArrowRight' }),
			)
			const target = requireValue(root.querySelectorAll<HTMLElement>('button')[1])
			const component = requireValue(new Registry(document).component(createTabPlugin(), target))
			engine.destroy()
			expect(component.destroyed).toBe(true)
		} finally {
			engine.destroy()
			root.remove()
		}
	})
	it('destroys a delegated tip child created through the boot component context', () => {
		const root = render(
			'<section data-bs-toggle="tooltip" data-bs-selector=".child" data-bs-trigger="click"><button class="child" title="Child">Child</button></section>',
		)
		document.body.append(root)
		const engine = createVeneer(root, { plugins: [createTooltipPlugin({ boot: true })] })
		try {
			const child = requireValue(root.querySelector<HTMLElement>('button'))
			child.click()
			const component = requireValue(new Registry(document).component(createTooltipPlugin(), child))
			engine.destroy()
			expect(component.destroyed).toBe(true)
		} finally {
			engine.destroy()
			root.remove()
		}
	})
	it('leaves a factory component and its constructed sibling alive after scope destruction', () => {
		const root = render(
			'<section id="factory-accordion"><div class="collapse" data-bs-parent="#factory-accordion"></div><div class="collapse show" data-bs-parent="#factory-accordion"></div></section>',
		)
		document.body.append(root)
		const panel = requireValue(root.querySelector<HTMLElement>('.collapse'))
		const sibling = requireValue(root.querySelectorAll<HTMLElement>('.collapse')[1])
		const component = createCollapse(panel, { toggle: false })
		const engine = createVeneer(root, { plugins: createBootstrapPlugins() })
		try {
			component.show()
			const other = requireValue(new Registry(document).component(createCollapsePlugin(), sibling))
			engine.destroy()
			expect(component.destroyed).toBe(false)
			expect(other.destroyed).toBe(false)
		} finally {
			component.destroy()
			new Registry(document).component(createCollapsePlugin(), sibling)?.destroy()
			engine.destroy()
			root.remove()
		}
	})
	it('defers boot until a loading document emits load', async () => {
		const frame = build('iframe')
		document.body.append(frame)
		const root = requireValue(frame.contentDocument)
		root.open()
		root.write('<!doctype html><html><body><button data-notice>Tip</button></body></html>')
		expect(root.readyState).toBe('loading')
		const fixture = buildEnginePlugin({ boot: { selector: '[data-notice]' } })
		const engine = new Veneer(root, [fixture.plugin])
		try {
			expect(fixture.creations.count).toBe(0)
			const loaded = waitForEvent<readonly [Event]>((listener) => {
				const realm = requireValue(root.defaultView)
				realm.addEventListener('load', listener)
				return () => realm.removeEventListener('load', listener)
			}, 'loading document boot')
			root.close()
			await loaded
			expect(fixture.creations.count).toBe(1)
		} finally {
			engine.destroy()
			frame.remove()
		}
	})
	it('collects teardown failures, releases entries, and survives reentrant destruction', () => {
		const host = build('button', { attributes: { 'data-notice': '' } })
		document.body.append(host)
		const lifetime = buildComponentLifetime(host)
		const fixture = buildEnginePlugin({
			create: (element) => ({
				element,
				get destroyed() {
					return lifetime.destroyed
				},
				destroy() {
					lifetime.destroy()
					engine.destroy()
					throw new Error('Teardown boundary failure')
				},
			}),
		})
		const engine = new Veneer(host, [fixture.plugin])
		try {
			host.dispatchEvent(new Event('mechanics-route', { bubbles: true }))
			let failure: unknown
			try {
				engine.destroy()
			} catch (error) {
				failure = error
			}
			expect(isVeneerError(failure) && failure.code).toBe('VENEER_DESTROY')
			expect(failure).toHaveProperty('context', {
				errors: [new Error('Teardown boundary failure')],
			})
			expect(engine.destroyed).toBe(true)
			expect(lifetime.destroyed).toBe(true)
			expect(new Registry(document).component(fixture.plugin, host)).toBeUndefined()
			expect(() => engine.destroy()).not.toThrow()
		} finally {
			engine.destroy()
			host.remove()
		}
	})
})

describe('engine oracle departures', () => {
	it.each(ELEMENT_ROUTE_SCENARIOS)('matches Bootstrap $name routing', async (scenario) => {
		const root = render(scenario.markup)
		root.tabIndex = -1
		const oracle = await createOracle({ plugin: scenario.plugin, markup: root.outerHTML })
		const expectedRoot = requireValue(oracle.root.querySelector<HTMLElement>('div'))
		const scope = createVeneer(root, { plugins: createBootstrapPlugins() })
		try {
			const transcripts = []
			for (const container of [expectedRoot, root]) {
				container.focus()
				transcripts.push(
					await recordTranscript(container, async (checkpoint) => {
						const host = requireValue(container.querySelector(scenario.host))
						const completed = waitForEvent<readonly [Event]>((listener) => {
							host.addEventListener(scenario.completion, listener)
							return () => host.removeEventListener(scenario.completion, listener)
						}, scenario.completion)
						const event = createPointerEvent('click', { bubbles: true, cancelable: true })
						requireValue(container.querySelector(scenario.target)).dispatchEvent(event)
						await completed
						checkpoint('element-route', [
							{ path: '$', property: 'prevented', value: String(event.defaultPrevented) },
						])
						const dismiss = container.querySelector('[data-bs-dismiss]')
						if (dismiss) {
							const name = `hidden.bs.${scenario.plugin.toLowerCase()}`
							const hidden = waitForEvent<readonly [Event]>((listener) => {
								host.addEventListener(name, listener)
								return () => host.removeEventListener(name, listener)
							}, name)
							dismiss.dispatchEvent(
								createPointerEvent('click', { bubbles: true, cancelable: true }),
							)
							await hidden
							checkpoint('element-dismiss')
						}
					}),
				)
			}
			expect(
				ledger.compare(requireValue(transcripts[0]), requireValue(transcripts[1]), []),
			).toEqual({ differences: [], unused: [] })
		} finally {
			scope.destroy()
			oracle.destroy()
			root.remove()
		}
	})
	it.each(['svg', 'rect'])(
		'matches Bootstrap dismissal from a non-HTML %s trigger target',
		async (target) => {
			const root = render(
				'<div class="toast show" data-bs-animation="false" data-bs-autohide="false"><svg data-bs-dismiss="toast"><rect width="20" height="20"></rect></svg></div>',
			)
			root.tabIndex = -1
			const oracle = await createOracle({ plugin: 'Toast', markup: root.outerHTML })
			const expectedRoot = requireValue(oracle.root.querySelector<HTMLElement>('div'))
			const scope = createVeneer(root, { plugins: [createToastPlugin()] })
			try {
				const transcripts = []
				for (const container of [expectedRoot, root]) {
					container.focus()
					transcripts.push(
						await recordTranscript(container, (checkpoint) => {
							const event = createPointerEvent('click', { bubbles: true, cancelable: true })
							requireValue(container.querySelector(target)).dispatchEvent(event)
							checkpoint('svg-dismiss', [
								{ path: '$', property: 'prevented', value: String(event.defaultPrevented) },
							])
						}),
					)
				}
				expect(oracle.root.querySelector('.toast')?.classList.contains('show')).toBe(false)
				expect(
					ledger.compare(requireValue(transcripts[0]), requireValue(transcripts[1]), []),
				).toEqual({ differences: [], unused: [] })
			} finally {
				scope.destroy()
				oracle.destroy()
				root.remove()
			}
		},
	)
	it.each(['open', 'closed', 'chosen'] as const)(
		'pins Escape from a %s dropdown inside a modal',
		async (state) => {
			const root = render(
				'<button id="opener" data-bs-toggle="modal" data-bs-target="#escape-dialog">Open</button><div id="escape-dialog" class="modal" tabindex="-1"><div class="modal-dialog"><div class="modal-content"><div class="dropdown"><button id="menu-toggle" data-bs-toggle="dropdown">Menu</button><div class="dropdown-menu"><button id="menu-item" class="dropdown-item">Choose</button></div></div></div></div></div>',
			)
			const oracle = await createOracle({ plugin: 'Modal', markup: root.innerHTML })
			const scope = createVeneer(root, { plugins: createBootstrapPlugins() })
			const readings: unknown[] = []
			try {
				for (const container of [oracle.root, root]) {
					const dialog = requireValue(container.querySelector<HTMLElement>('#escape-dialog'))
					const toggle = requireValue(container.querySelector<HTMLElement>('#menu-toggle'))
					const item = requireValue(container.querySelector<HTMLElement>('#menu-item'))
					requireValue(container.querySelector<HTMLElement>('#opener')).click()
					toggle.focus()
					if (state !== 'closed') toggle.click()
					if (state === 'chosen') {
						item.focus()
						item.click()
						await waitForDelay(30)
					}
					const target = requireValue(container.ownerDocument.activeElement)
					target.dispatchEvent(createKeyboardEvent('keydown', { key: 'Escape' }))
					const first = [
						dialog.classList.contains('show'),
						toggle.classList.contains('show'),
						target.id || target.tagName,
					]
					toggle.focus()
					toggle.dispatchEvent(createKeyboardEvent('keydown', { key: 'Escape' }))
					readings.push([first, dialog.classList.contains('show')])
				}
				expect(readings[1]).toEqual(readings[0])
				expect(readings[0]).toEqual([
					[state !== 'closed', false, state === 'chosen' ? 'BODY' : 'menu-toggle'],
					false,
				])
			} finally {
				scope.destroy()
				oracle.destroy()
				root.remove()
			}
		},
	)
	it('pins the nested plugin list as the whole subtree data API', () => {
		const root = render(
			'<section><div class="dropdown"><button id="limited-menu" data-bs-toggle="dropdown">Menu</button><div class="dropdown-menu"></div></div><button data-bs-toggle="modal" data-bs-target="#limited-dialog">Modal</button><button data-bs-toggle="button">Button</button></section><div id="limited-dialog" class="modal"><div class="modal-dialog"></div></div>',
		)
		const outer = createVeneer(root, { plugins: createBootstrapPlugins() })
		const inner = createVeneer(requireValue(root.querySelector<HTMLElement>('section')), {
			plugins: [createButtonPlugin()],
		})
		const menu = createDropdown(requireValue(root.querySelector<HTMLElement>('#limited-menu')))
		try {
			menu.show()
			document.body.click()
			expect(menu.visible).toBe(true)
			requireValue(root.querySelector<HTMLElement>('[data-bs-toggle="modal"]')).click()
			expect(
				new Registry(document).component(
					createModalPlugin(),
					requireValue(root.querySelector<HTMLElement>('#limited-dialog')),
				),
			).toBeUndefined()
			const button = requireValue(root.querySelector<HTMLElement>('[data-bs-toggle="button"]'))
			button.click()
			expect(button.classList.contains('active')).toBe(true)
		} finally {
			inner.destroy()
			outer.destroy()
			menu.destroy()
			root.remove()
		}
	})
	it('pins creator ownership for a body modal opened by a subtree', () => {
		const root = render(
			'<section><button data-bs-toggle="modal" data-bs-target="#owned-dialog">Open</button></section><div id="owned-dialog" class="modal" tabindex="-1"><div class="modal-dialog"></div></div>',
		)
		const subtree = requireValue(root.querySelector<HTMLElement>('section'))
		const host = requireValue(root.querySelector<HTMLElement>('#owned-dialog'))
		document.body.append(host)
		const outer = createVeneer(document, { plugins: createBootstrapPlugins() })
		const inner = createVeneer(subtree, { plugins: createBootstrapPlugins() })
		try {
			requireValue(subtree.querySelector<HTMLElement>('button')).click()
			const modal = requireValue(new Registry(document).component(createModalPlugin(), host))
			expect(modal.visible).toBe(true)
			outer.destroy()
			expect(modal.destroyed).toBe(false)
			inner.destroy()
			expect(modal.destroyed).toBe(true)
			expect(new Registry(document).component(createModalPlugin(), host)).toBeUndefined()
		} finally {
			inner.destroy()
			outer.destroy()
			host.remove()
			root.remove()
		}
	})
	it.each(['second', 'tab', 'modal', 'stop'] as const)(
		'matches Bootstrap clearing after a %s action inside an open menu',
		async (action) => {
			const root = render(
				'<section><div class="nav"><div class="dropdown"><button id="first" data-bs-toggle="dropdown">First</button><div class="dropdown-menu"><button id="tab" class="dropdown-item" data-bs-toggle="tab" data-bs-target="#pane">Tab</button><button id="modal" class="dropdown-item" data-bs-toggle="modal" data-bs-target="#dialog">Modal</button><button id="stop" class="dropdown-item">Stop</button></div></div></div><div class="dropdown"><button id="second" data-bs-toggle="dropdown">Second</button><div class="dropdown-menu"></div></div><div id="pane" class="tab-pane"></div><div id="dialog" class="modal" tabindex="-1"><div class="modal-dialog"><div class="modal-content">Dialog</div></div></div></section>',
			)
			const oracle = await createOracle({ plugin: 'Dropdown', markup: root.innerHTML })
			const scope = createVeneer(root, { plugins: createBootstrapPlugins() })
			const readings: string[][] = []
			try {
				for (const container of [oracle.root, root]) {
					const calls = createRecorder<readonly [string]>()
					const first = requireValue(container.querySelector<HTMLElement>('#first'))
					first.click()
					for (const name of [
						'hide.bs.dropdown',
						'show.bs.dropdown',
						'show.bs.tab',
						'show.bs.modal',
					])
						container.addEventListener(name, () => calls.handler(name))
					const target = requireValue(container.querySelector<HTMLElement>(`#${action}`))
					if (action === 'stop')
						target.addEventListener('click', (event) => event.stopPropagation())
					target.click()
					readings.push([
						...calls.calls.map(([name]) => name),
						String(first.classList.contains('show')),
					])
				}
				expect(readings[1]).toEqual(readings[0])
				expect(readings[0]?.at(-1)).toBe(String(action === 'stop'))
				expect(readings[0]).toEqual(
					action === 'stop'
						? ['true']
						: [
								action === 'second'
									? 'show.bs.dropdown'
									: action === 'modal'
										? 'show.bs.modal'
										: 'show.bs.tab',
								'hide.bs.dropdown',
								'false',
							],
				)
			} finally {
				scope.destroy()
				oracle.destroy()
				root.remove()
			}
		},
	)
	it('keys by host and plugin across scopes and destroys only owned instances', async () => {
		const outer = build('section')
		const inner = build('section')
		outer.append(inner)
		document.body.append(outer)
		const first = createVeneer(outer, { plugins: [createAlertPlugin()] })
		const second = createVeneer(inner, { plugins: [createToastPlugin()] })
		const alert = createAlertPlugin().create(inner, new Registry(document))
		const toast = createToastPlugin().create(inner, new Registry(document))
		try {
			expect(new Registry(document).component(createAlertPlugin(), inner)).toBe(alert)
			const oracle = await createOracle({
				plugin: 'Alert',
				markup: '<div id="registry-host" class="alert toast"></div>',
			})
			try {
				const host = requireValue(oracle.document.getElementById('registry-host'))
				oracle.call(host, '_getConfig')
				const registry: unknown = Reflect.get(oracle.window, 'bootstrap')
				if (!isObject(registry) || !('Toast' in registry) || typeof registry.Toast !== 'function')
					throw new Error('Missing Bootstrap Toast')
				Reflect.construct(registry.Toast, [host])
				const getter: unknown = Reflect.get(registry.Toast, 'getInstance')
				if (typeof getter !== 'function') throw new Error('Missing Bootstrap getInstance')
				const refused: unknown = Reflect.apply(getter, registry.Toast, [host])
				expect(
					ledger.compare(
						[
							{
								label: 'registry-plugins',
								readings: [
									{
										path: 'element',
										property: 'registered-plugins',
										value: refused === null ? 'One plugin' : 'Several plugins',
									},
								],
							},
						],
						[
							{
								label: 'registry-plugins',
								readings: [
									{
										path: 'element',
										property: 'registered-plugins',
										value:
											new Registry(document).component(createAlertPlugin(), inner) === alert &&
											new Registry(document).component(createToastPlugin(), inner) === toast
												? 'Several plugins'
												: 'One plugin',
									},
								],
							},
						],
						ledger.rows.filter((row) => row.scenario === 'registry-plugins'),
					),
				).toEqual({ differences: [], unused: [] })
			} finally {
				oracle.destroy()
			}
			first.destroy()
			expect(alert.destroyed).toBe(false)
			expect(toast.destroyed).toBe(false)
			expect(new Registry(document).component(createAlertPlugin(), inner)).toBe(alert)
			expect(new Registry(document).component(createToastPlugin(), inner)).toBe(toast)
		} finally {
			first.destroy()
			second.destroy()
			alert.destroy()
			toast.destroy()
			outer.remove()
		}
		expect(toast.destroyed).toBe(true)
	})
	it.each([false, true])(
		'matches Bootstrap page script tip initialization, boot=%s',
		async (boot) => {
			const root = render(
				'<button data-bs-toggle="tooltip" title="Hint">Hint</button><button data-bs-toggle="popover" title="Details" data-bs-content="Body">Details</button>',
			)
			const oracle = await createOracle({ plugin: 'Tooltip', markup: root.innerHTML })
			if (boot) {
				for (const host of oracle.root.querySelectorAll('[data-bs-toggle="tooltip"]'))
					oracle.construct(host, 'Tooltip')
				for (const host of oracle.root.querySelectorAll('[data-bs-toggle="popover"]'))
					oracle.construct(host, 'Popover')
			}
			const scope = createVeneer(root, {
				plugins: boot
					? [
							...createBootstrapPlugins(),
							createTooltipPlugin({ boot: true }),
							createPopoverPlugin({ boot: true }),
						]
					: createBootstrapPlugins(),
			})
			try {
				const [expected, actual] = [oracle.root, root].map((container) => [
					{
						label: 'tip-boot',
						readings: [...container.querySelectorAll('button')].flatMap((host) =>
							['title', 'data-bs-original-title'].map((property) => ({
								path: requireValue(host.getAttribute('data-bs-toggle')),
								property,
								value: host.getAttribute(property) ?? undefined,
							})),
						),
					},
				])
				expect(ledger.compare(requireValue(expected), requireValue(actual), [])).toEqual({
					differences: [],
					unused: [],
				})
				for (const plugin of createBootstrapPlugins().filter((candidate) =>
					['tooltip', 'popover'].includes(candidate.name),
				)) {
					const host = requireValue(
						root.querySelector<HTMLElement>('[data-bs-toggle="' + plugin.name + '"]'),
					)
					const original = new Registry(document).component(plugin, host)
					expect(original !== undefined).toBe(boot)
					original?.destroy()
					expect(new Registry(document).component(plugin, host)).toBeUndefined()
				}
			} finally {
				scope.destroy()
				oracle.destroy()
				root.remove()
			}
		},
	)
})

const ledger = new DepartureLedger(readDepartures(guide, 'Engine departures'), 'Veneer')
it('consumes every selected departure', () => {
	expect(ledger.unused).toEqual([])
	expect(ledger.unproven).toEqual([])
})

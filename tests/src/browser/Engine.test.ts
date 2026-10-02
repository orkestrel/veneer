import type { ComponentContext, ComponentInterface } from '@src/browser'
import { isObject } from '@orkestrel/contract'
import {
	createRecorder,
	requireValue,
	waitForEvent,
	waitForCondition,
	waitForDelay,
} from '@orkestrel/test'
import { build, createPointerEvent, render } from '@orkestrel/test/browser'
import {
	Engine,
	Registry,
	createEngine,
	createButtonPlugin,
	createAlertPlugin,
	createToastPlugin,
	createCollapse,
	createCollapsePlugin,
	createTabPlugin,
	createTooltipPlugin,
	createBootstrapPlugins,
} from '@src/browser'
import { isVeneerError } from '@src/core'
import {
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
	compareTranscripts,
} from '../../setupBrowser.js'
import { readDepartures } from '../../setup.js'
import guide from '../../../guides/veneer.md?raw'
import { describe, expect, it } from 'vitest'
import 'bootstrap/dist/css/bootstrap.css'

describe('engine contexts and routing', () => {
	it.each(createBootstrapPlugins().map((plugin) => plugin.name))(
		'S10 rejects a duplicate %s before hooks or host writes',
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
			const scope = createEngine(root, {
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
		const engine = new Engine(host, [fixture.plugin])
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
		const engine = createEngine(host, { plugins: [] })
		try {
			expect(createEngine(host, { plugins: [createButtonPlugin()] })).toBe(engine)
			expect(() => new Engine(host)).toThrow(expect.objectContaining({ code: 'ENGINE_ROOT' }))
			host.click()
			expect(host.classList.contains('active')).toBe(false)
		} finally {
			engine.destroy()
			host.remove()
		}
	})
	it('derives listeners from plugins and interleaves clearing before routes in list order', () => {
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
		const engine = new Engine(host, [first.plugin, second.plugin])
		try {
			host.click()
			expect(calls.count).toBe(0)
			host.dispatchEvent(new Event('custom', { bubbles: true }))
			expect(calls.calls.map(([call]) => call)).toEqual([
				'first clear',
				'first route',
				'second clear',
				'second route',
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
		const outer = new Engine(root, [fixture.plugin])
		const inner = new Engine(nested, [fixture.plugin])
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
		const inner = new Engine(root, [fixture.plugin])
		const outer = new Engine(document, [fixture.plugin])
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
		const inner = new Engine(nested, [fixture.plugin])
		const outer = new Engine(root, [fixture.plugin])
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
		const engine = createEngine(root, { plugins: [createCollapsePlugin()] })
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
		const engine = createEngine(root, { plugins: [createTabPlugin()] })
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
		const engine = createEngine(root, { plugins: [createTooltipPlugin()] })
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
		const engine = createEngine(root)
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
		const engine = new Engine(root, [fixture.plugin])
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
		const engine = new Engine(host, [fixture.plugin])
		try {
			host.dispatchEvent(new Event('mechanics-route', { bubbles: true }))
			let failure: unknown
			try {
				engine.destroy()
			} catch (error) {
				failure = error
			}
			expect(isVeneerError(failure) && failure.code).toBe('ENGINE_DESTROY')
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
	it('keys by host and plugin across scopes and destroys only owned instances', async () => {
		const outer = build('section')
		const inner = build('section')
		outer.append(inner)
		document.body.append(outer)
		const first = createEngine(outer, { plugins: [createAlertPlugin()] })
		const second = createEngine(inner, { plugins: [createToastPlugin()] })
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
					compareTranscripts(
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
						readDepartures(guide, 'Engine departures').filter(
							(row) => row.scenario === 'registry-plugins',
						),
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
	it('boots configured hosts and releases stale registrations safely', async () => {
		const root = build('section')
		const tooltip = build('button', { attributes: { 'data-bs-toggle': 'tooltip' } })
		root.append(tooltip)
		document.body.append(root)
		const fixture = buildEnginePlugin({
			name: 'tooltip',
			boot: { selector: '[data-bs-toggle="tooltip"]' },
		})
		const scope = createEngine(root, { plugins: [fixture.plugin] })
		try {
			expect(fixture.creations.count).toBe(1)
			const original = requireValue(new Registry(document).component(fixture.plugin, tooltip))
			const oracle = await createOracle({
				plugin: 'Tooltip',
				markup: '<button data-bs-toggle="tooltip" title="Boot">Boot</button>',
			})
			try {
				const host = requireValue(oracle.root.querySelector('button'))
				expect(
					compareTranscripts(
						[
							{
								label: 'tip-boot',
								readings: [
									{
										path: 'scope',
										property: 'tip-initialization',
										value:
											host.getAttribute('title') === 'Boot' ? 'Page script required' : 'Boot only',
									},
								],
							},
						],
						[
							{
								label: 'tip-boot',
								readings: [
									{
										path: 'scope',
										property: 'tip-initialization',
										value: original.element === tooltip ? 'Boot only' : 'Page script required',
									},
								],
							},
						],
						readDepartures(guide, 'Engine departures').filter((row) => row.scenario === 'tip-boot'),
					),
				).toEqual({ differences: [], unused: [] })
			} finally {
				oracle.destroy()
			}
			original.destroy()
			expect(new Registry(document).component(fixture.plugin, tooltip)).toBeUndefined()
		} finally {
			scope.destroy()
			root.remove()
		}
	})
})

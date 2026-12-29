import type {
	BootstrapButtonInterface,
	ComponentContext,
	VeneerComponentInterface,
	VeneerRegistryInterface,
} from '@src/browser'
import { attempt, isObject } from '@orkestrel/contract'
import {
	buildMatrixSubjects,
	captureError,
	createRecorder,
	dropMatrixRow,
	filterMatrixRows,
	parseMatrix,
	requireValue,
	scanMatrixCases,
	waitForEvent,
	waitForCondition,
	waitForDelay,
} from '@orkestrel/test'
import { build, createKeyboardEvent, createPointerEvent, render } from '@orkestrel/test/browser'
import {
	Veneer,
	BootstrapButton,
	buildPlugin,
	createBootstrapButton,
	VeneerRegistry,
	createVeneer,
	createBootstrapButtonPlugin,
	createBootstrapDropdown,
	createBootstrapModalPlugin,
	createBootstrapAlertPlugin,
	createBootstrapToastPlugin,
	createBootstrapCollapse,
	createBootstrapCollapsePlugin,
	createBootstrapTabPlugin,
	createBootstrapTooltipPlugin,
	createBootstrapPopoverPlugin,
	createBootstrapPlugins,
	destroyComponent,
} from '@src/browser'
import { isVeneerError } from '@src/core'
import {
	DepartureLedger,
	DRAG_POINTER_EVENTS,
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
	buildCaptureRoutes,
	buildEnginePlugin,
	createOracle,
	recordOwnerAct,
	recordTeardownCall,
	recordTranscript,
	recordWindowErrors,
	readDragListeners,
	ELEMENT_ROUTE_SCENARIOS,
} from '../../setupBrowser.js'
import { readDepartures, SCOPE_ACTS, SCOPE_CALLS } from '../../setup.js'
import guide from '../../../guides/veneer.md?raw'
import matrixSource from '../../fixtures/matrices/scope.md?raw'
import { describe, expect, it } from 'vitest'
import 'bootstrap/dist/css/bootstrap.css'

describe('engine contexts and routing', () => {
	it('routes an outer trigger when the target has an empty inner scope', () => {
		const root = render('<button data-notice><span>Notice</span></button>')
		const target = requireValue(root.querySelector('span'))
		const button = requireValue(root.querySelector('button'))
		const calls = createRecorder<readonly [Element]>()
		const fixture = buildEnginePlugin({
			routes: [
				{
					event: 'click',
					selector: '[data-notice]',
					execute: (_component, { trigger }) => calls.handler(trigger),
				},
			],
		})
		const inner = new Veneer(target)
		const outer = new Veneer(root, { plugins: [fixture.plugin] })
		try {
			target.click()
			expect(calls.calls).toEqual([[button]])
		} finally {
			inner.destroy()
			outer.destroy()
			root.remove()
		}
	})
	it('routes an element root with an own documentElement property', () => {
		const root = render('<button data-notice>Notice</button>')
		Object.defineProperty(root, 'documentElement', { value: document.documentElement })
		const calls = createRecorder<readonly []>()
		const fixture = buildEnginePlugin({
			routes: [{ event: 'click', selector: '[data-notice]', execute: calls.handler }],
		})
		const scope = new Veneer(root, { plugins: [fixture.plugin] })
		try {
			requireValue(root.querySelector('button')).click()
			expect(calls.count).toBe(1)
		} finally {
			scope.destroy()
			root.remove()
		}
	})
	it('routes every scope of a document whose form root holds a control named getRootNode', () => {
		const root = render(
			'<div data-outer><form><input name="getRootNode"><button type="button" data-inner>Save</button></form></div>',
		)
		const form = requireValue(root.querySelector('form'))
		const button = requireValue(root.querySelector('button'))
		const errors = createRecorder<readonly [unknown]>()
		const stop = recordWindowErrors(window, (event) => errors.handler(event.error))
		const routed = createRecorder<readonly [string]>()
		const inner = buildEnginePlugin({
			routes: [
				{ event: 'click', selector: '[data-inner]', execute: () => routed.handler('inner') },
			],
			boot: { selector: '[data-inner]' },
		})
		const outer = buildEnginePlugin({
			routes: [
				{ event: 'click', selector: '[data-outer]', execute: () => routed.handler('outer') },
			],
		})
		const scopes = [
			new Veneer(form, { plugins: [inner.plugin] }),
			new Veneer(root, { plugins: [outer.plugin] }),
		]
		try {
			expect(inner.creations.calls.map(([host]) => host)).toEqual([button])
			button.click()
			expect(routed.calls).toEqual([['inner'], ['outer']])
			expect(errors.calls).toEqual([])
		} finally {
			for (const scope of scopes) scope.destroy()
			stop()
			root.remove()
		}
	})
	it('keeps the nearest matching trigger in its inner scope', () => {
		const root = render('<div data-notice><button data-notice>Notice</button></div>')
		const button = requireValue(root.querySelector('button'))
		const calls = createRecorder<readonly [string]>()
		const outer = new Veneer(root, {
			plugins: [
				buildEnginePlugin({
					routes: [
						{ event: 'click', selector: '[data-notice]', execute: () => calls.handler('outer') },
					],
				}).plugin,
			],
		})
		const inner = new Veneer(button, {
			plugins: [
				buildEnginePlugin({
					routes: [
						{ event: 'click', selector: '[data-notice]', execute: () => calls.handler('inner') },
					],
				}).plugin,
			],
		})
		try {
			button.click()
			expect(calls.calls).toEqual([['inner']])
		} finally {
			inner.destroy()
			outer.destroy()
			root.remove()
		}
	})
	it('keeps a shared route admitted once when its callback removes the nearest marker', () => {
		const root = render(
			'<section><div data-notice><button data-notice>Notice</button></div></section>',
		)
		const section = requireValue(root.querySelector('section'))
		const notice = requireValue(section.querySelector('div'))
		const button = requireValue(section.querySelector('button'))
		const calls = createRecorder<readonly [Element]>()
		const fixture = buildEnginePlugin({
			routes: [
				{
					event: 'click',
					selector: '[data-notice]',
					execute: (_component, { trigger }) => {
						calls.handler(trigger)
						if (trigger === button) button.removeAttribute('data-notice')
					},
				},
			],
		})
		const outer = new Veneer(section, { plugins: [fixture.plugin] })
		const inner = new Veneer(button, { plugins: [fixture.plugin] })
		const event = new Event('click', { bubbles: true })
		try {
			button.dispatchEvent(event)
			expect(calls.calls).toEqual([[button]])
			button.dispatchEvent(event)
			expect(calls.calls).toEqual([[button], [notice]])
		} finally {
			inner.destroy()
			outer.destroy()
			root.remove()
		}
	})
	it('keeps matched and unmatched admissions fixed when an inner callback adds markers', () => {
		const root = render('<div data-notice><button data-detail>Notice</button></div>')
		const notice = requireValue(root.querySelector('div'))
		const button = requireValue(root.querySelector('button'))
		const calls = createRecorder<readonly [Element, string]>()
		const outer = new Veneer(root, {
			plugins: [
				buildEnginePlugin({
					routes: [
						{
							event: 'click',
							selector: '[data-notice]',
							execute: (_component, { trigger }) => calls.handler(trigger, 'notice'),
						},
						{
							event: 'click',
							selector: '[data-later]',
							execute: (_component, { trigger }) => calls.handler(trigger, 'later'),
						},
					],
				}).plugin,
			],
		})
		const inner = new Veneer(button, {
			plugins: [
				buildEnginePlugin({
					routes: [
						{
							event: 'click',
							selector: '[data-detail]',
							execute: () => {
								button.setAttribute('data-notice', '')
								notice.setAttribute('data-later', '')
							},
						},
					],
				}).plugin,
			],
		})
		try {
			button.click()
			expect(calls.calls).toEqual([[notice, 'notice']])
			button.click()
			expect(calls.calls).toEqual([
				[notice, 'notice'],
				[notice, 'later'],
			])
		} finally {
			inner.destroy()
			outer.destroy()
			root.remove()
		}
	})
	it('admits the leaf of a 20000-deep chain through its scope context', () => {
		const root = render('<button data-notice>Context</button>')
		const fixture = buildEnginePlugin()
		const scope = new Veneer(root, { plugins: [fixture.plugin] })
		try {
			requireValue(root.querySelector('button')).dispatchEvent(
				new Event('mechanics-route', { bubbles: true }),
			)
			const context = requireValue(fixture.creations.calls[0]?.[1])
			root.remove()
			const ancestors = Array.from({ length: 20000 }, () => build('div'))
			for (const [index, element] of ancestors.entries()) ancestors[index - 1]?.append(element)
			root.append(requireValue(ancestors[0]))
			expect(context.admits(requireValue(ancestors.at(-1)))).toBe(true)
			expect(context.admits(build('div'))).toBe(false)
		} finally {
			scope.destroy()
			root.remove()
		}
	})
	it('snapshots every serving scope before running inner then outer routes', () => {
		const root = render('<button data-notice><span data-detail>Notice</span></button>')
		const button = requireValue(root.querySelector('button'))
		const target = requireValue(root.querySelector('span'))
		const calls = createRecorder<readonly [string]>()
		const scopes = createRecorder<readonly [Veneer]>()
		const added = buildEnginePlugin({
			name: 'added',
			routes: [
				{ event: 'click', selector: '[data-notice]', execute: () => calls.handler('added') },
			],
		})
		const outer = new Veneer(root, {
			plugins: [
				buildEnginePlugin({
					routes: [
						{ event: 'click', selector: '[data-notice]', execute: () => calls.handler('outer') },
					],
				}).plugin,
			],
		})
		const inner = new Veneer(target, {
			plugins: [
				buildEnginePlugin({
					routes: [
						{
							event: 'click',
							selector: '[data-detail]',
							execute: () => {
								calls.handler('inner')
								scopes.handler(new Veneer(button, { plugins: [added.plugin] }))
								inner.destroy()
							},
						},
					],
				}).plugin,
			],
		})
		try {
			target.click()
			expect(calls.calls).toEqual([['inner'], ['outer']])
			target.click()
			expect(calls.calls).toEqual([['inner'], ['outer'], ['added']])
		} finally {
			for (const [scope] of scopes.calls) scope.destroy()
			inner.destroy()
			outer.destroy()
			root.remove()
		}
	})
	it('keeps one dispatch with its destroyed inner owner', () => {
		const root = render('<button data-notice>Destroy scope</button>')
		const button = requireValue(root.querySelector<HTMLElement>('button'))
		const calls = createRecorder<readonly [string]>()
		const fixture = buildEnginePlugin({
			routes: [
				{
					event: 'click',
					selector: '[data-notice]',
					execute: () => {
						calls.handler('route')
						inner.destroy()
					},
				},
				{ event: 'click', selector: '[data-notice]', execute: () => calls.handler('later') },
			],
		})
		const inner = new Veneer(root, { plugins: [fixture.plugin] })
		const outer = new Veneer(document, { plugins: [fixture.plugin] })
		try {
			button.click()
			expect(calls.calls).toEqual([['route']])
			expect(inner.destroyed).toBe(true)
		} finally {
			inner.destroy()
			outer.destroy()
			root.remove()
		}
	})
	it('keeps a scope created by a route out of that dispatch', () => {
		const root = render('<button data-notice>Create scope</button>')
		const button = requireValue(root.querySelector<HTMLElement>('button'))
		const calls = createRecorder<readonly [string]>()
		const scopes = createRecorder<readonly [Veneer]>()
		const nested = buildEnginePlugin({
			name: 'nested',
			routes: [
				{ event: 'click', selector: '[data-notice]', execute: () => calls.handler('inner') },
			],
		})
		const first = buildEnginePlugin({
			routes: [
				{
					event: 'click',
					selector: '[data-notice]',
					execute: () => {
						calls.handler('first')
						scopes.handler(new Veneer(root, { plugins: [nested.plugin] }))
					},
				},
				{ event: 'click', selector: '[data-notice]', execute: () => calls.handler('same plugin') },
			],
		})
		const next = buildEnginePlugin({
			name: 'next',
			routes: [{ event: 'click', selector: '[data-notice]', execute: () => calls.handler('next') }],
		})
		const outer = new Veneer(document, { plugins: [first.plugin, next.plugin] })
		try {
			button.click()
			expect(calls.calls).toEqual([['first'], ['same plugin'], ['next']])
			button.click()
			expect(calls.calls).toEqual([['first'], ['same plugin'], ['next'], ['inner']])
		} finally {
			for (const [scope] of scopes.calls) scope.destroy()
			outer.destroy()
			root.remove()
		}
	})
	it('selects an owner afresh when the same Event is redispatched', () => {
		const root = render('<button data-notice>Redispatch</button>')
		const button = requireValue(root.querySelector<HTMLElement>('button'))
		const calls = createRecorder<readonly [string]>()
		const first = buildEnginePlugin({
			routes: [
				{
					event: 'click',
					selector: '[data-notice]',
					execute: () => {
						calls.handler('inner')
						inner.destroy()
					},
				},
			],
		})
		const next = buildEnginePlugin({
			routes: [
				{ event: 'click', selector: '[data-notice]', execute: () => calls.handler('outer') },
			],
		})
		const inner = new Veneer(root, { plugins: [first.plugin] })
		const outer = new Veneer(document, { plugins: [next.plugin] })
		const event = new Event('click', { bubbles: true })
		try {
			button.dispatchEvent(event)
			button.dispatchEvent(event)
			expect(calls.calls).toEqual([['inner'], ['outer']])
		} finally {
			inner.destroy()
			outer.destroy()
			root.remove()
		}
	})
	it.each([false, true])(
		'stops clearing when a callback or its error report moves the root into shadow: report=%s',
		(report) => {
			const root = render('<section></section><div></div>')
			const host = requireValue(root.querySelector<HTMLElement>('section'))
			const shadow = requireValue(root.querySelector('div')).attachShadow({ mode: 'open' })
			const calls = createRecorder<readonly [string]>()
			const errors = createRecorder<readonly [unknown]>()
			const failure = new Error('Clear moved the root')
			const stop = recordWindowErrors(window, (event) => {
				errors.handler(event.error)
				shadow.append(host)
			})
			const first = buildEnginePlugin({
				dismiss: {
					events: ['probe-clear'],
					execute: () => {
						calls.handler('first')
						if (report) throw failure
						shadow.append(host)
					},
				},
			})
			const next = buildEnginePlugin({
				name: 'next',
				dismiss: { events: ['probe-clear'], execute: () => calls.handler('next') },
			})
			const scope = new Veneer(host, { plugins: [first.plugin, next.plugin] })
			try {
				document.body.dispatchEvent(new Event('probe-clear', { bubbles: true }))
				expect(host.getRootNode()).toBe(shadow)
				expect(calls.calls).toEqual([['first']])
				expect(errors.calls).toEqual(report ? [[failure]] : [])
			} finally {
				scope.destroy()
				stop()
				root.remove()
			}
		},
	)
	it('shares document route listeners and removes them after the last needing scope', async () => {
		const root = render('<button data-notice>Listeners</button>')
		const button = requireValue(root.querySelector<HTMLElement>('button'))
		const before = await readDragListeners(button)
		const fixture = buildEnginePlugin({
			routes: DRAG_POINTER_EVENTS.map((event) => ({ event, selector: '[data-notice]' })),
		})
		const blank = new Veneer(document)
		const first = new Veneer(root, { plugins: [fixture.plugin] })
		try {
			expect(await readDragListeners(button)).toEqual(before.map((count) => count + 1))
			const next = new Veneer(button, { plugins: [fixture.plugin] })
			try {
				expect(await readDragListeners(button)).toEqual(before.map((count) => count + 1))
				first.destroy()
				expect(await readDragListeners(button)).toEqual(before.map((count) => count + 1))
			} finally {
				next.destroy()
			}
			expect(await readDragListeners(button)).toEqual(before)
			const replacement = new Veneer(root, { plugins: [fixture.plugin] })
			try {
				expect(await readDragListeners(button)).toEqual(before.map((count) => count + 1))
			} finally {
				replacement.destroy()
			}
			expect(await readDragListeners(button)).toEqual(before)
		} finally {
			first.destroy()
			blank.destroy()
			root.remove()
		}
	})
	it('removes released live components from scope ownership and preserves their replacements', () => {
		const host = build('button', { attributes: { 'data-notice': '' } })
		document.body.append(host)
		const contexts = createRecorder<readonly [ComponentContext<BootstrapButtonInterface>]>()
		const plugin = buildPlugin({
			name: 'button',
			is: createBootstrapButtonPlugin().is,
			create: (element, context) => {
				contexts.handler(context)
				return new BootstrapButton(element, context)
			},
			boot: { selector: '[data-notice]' },
		})
		const scope = createVeneer(host, { plugins: [plugin] })
		const plain = new VeneerRegistry(document)
		const component = requireValue(plain.component(plugin, host))
		const context = requireValue(contexts.calls[0]?.[0])
		context.release(component)
		const replacement = createBootstrapButton(host)
		try {
			context.release(component)
			scope.destroy()
			expect(component.isDisposed()).toBe(false)
			expect(replacement.isDisposed()).toBe(false)
			expect(plain.component(plugin, host)).toBe(replacement)
			component.dispose()
			expect(plain.component(plugin, host)).toBe(replacement)
			replacement.toggle()
			expect(host.getAttribute('aria-pressed')).toBe('true')
		} finally {
			scope.destroy()
			component.dispose()
			replacement.dispose()
			host.remove()
		}
	})
	it.each([false, true])(
		'skips a composed child already destroyed and continues after a parent throws: child first=%s',
		(first) => {
			const host = build('button', { attributes: { 'data-notice': '' } })
			document.body.append(host)
			const calls = createRecorder<readonly [string]>()
			const captured = createRecorder<readonly [VeneerRegistryInterface]>()
			const child = buildEnginePlugin({
				name: 'child',
				create: (element) => {
					const lifetime = buildComponentLifetime(element)
					return {
						element,
						get destroyed() {
							return lifetime.destroyed
						},
						destroy() {
							calls.handler('child')
							lifetime.destroy()
						},
					}
				},
			})
			const parent = buildEnginePlugin({
				create: (element, _context, registry) => {
					captured.handler(registry)
					if (first) child.plugin.create(element, registry)
					const lifetime = buildComponentLifetime(element)
					return {
						element,
						get destroyed() {
							return lifetime.destroyed
						},
						destroy() {
							calls.handler('parent')
							lifetime.destroy()
							registry.component(child.plugin, element)?.destroy()
							throw new Error('Parent cleanup failed')
						},
					}
				},
			})
			const scope = createVeneer(host, { plugins: [parent.plugin] })
			const plain = new VeneerRegistry(document)
			try {
				host.dispatchEvent(new Event('mechanics-route', { bubbles: true }))
				const registry = requireValue(captured.calls[0]?.[0])
				for (const owner of first ? [] : [registry]) child.plugin.create(host, owner)
				const sibling = createBootstrapButtonPlugin().create(host, registry)
				expect(() => scope.destroy()).toThrow(expect.objectContaining({ code: 'VENEER_DESTROY' }))
				expect(calls.calls).toEqual(first ? [['child'], ['parent']] : [['parent'], ['child']])
				expect(sibling.isDisposed()).toBe(true)
				expect(plain.component(parent.plugin, host)).toBeUndefined()
				expect(plain.component(child.plugin, host)).toBeUndefined()
				expect(() => createBootstrapButtonPlugin().create(host, registry)).toThrow(
					expect.objectContaining({ code: 'VENEER_DESTROYED' }),
				)
				const independent = createBootstrapButton(host)
				expect(independent.isDisposed()).toBe(false)
				independent.dispose()
			} finally {
				scope.destroy()
				host.remove()
			}
		},
	)
	it('releases a parent registration when destroy throws before destroying its lifetime', () => {
		const host = build('button', { attributes: { 'data-notice': '' } })
		document.body.append(host)
		const lifetime = buildComponentLifetime(host)
		const parent = buildEnginePlugin({
			create: (element) => ({
				element,
				get destroyed() {
					return lifetime.destroyed
				},
				destroy() {
					throw new Error('Parent cleanup failed before lifetime destruction')
				},
			}),
		})
		const scope = createVeneer(host, { plugins: [parent.plugin] })
		const plain = new VeneerRegistry(document)
		try {
			host.dispatchEvent(new Event('mechanics-route', { bubbles: true }))
			const component = requireValue(plain.component(parent.plugin, host))
			expect(component.destroyed).toBe(false)
			expect(() => scope.destroy()).toThrow(expect.objectContaining({ code: 'VENEER_DESTROY' }))
			expect(component.destroyed).toBe(false)
			expect(plain.component(parent.plugin, host)).toBeUndefined()
		} finally {
			const retained = plain.component(parent.plugin, host)
			for (const kept of retained ? [retained] : []) plain.context(parent.plugin).release(kept)
			lifetime.destroy()
			scope.destroy()
			host.remove()
		}
	})
	it.each([false, true])('stops clearing after a handler destroys its scope: %s', (destroyed) => {
		const host = build('button')
		document.body.append(host)
		const calls = createRecorder<readonly [string]>()
		const first = buildEnginePlugin({
			dismiss: {
				events: ['probe-clear'],
				execute: () => {
					calls.handler('first')
					if (destroyed) scope.destroy()
				},
			},
		})
		const next = buildEnginePlugin({
			name: 'next',
			dismiss: { events: ['probe-clear'], execute: () => calls.handler('next') },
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
		const stop = recordWindowErrors(window, (event) => observed.handler(event.error))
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
			const registry = new VeneerRegistry(document)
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
			stop()
			root.remove()
		}
	})
	it.each(['[', '.never-matches'])(
		'isolates boot selector failures from later plugins: %s',
		(selector) => {
			const host = render('<button data-notice>Host</button>')
			document.body.append(host)
			const errors = createRecorder<readonly [unknown]>()
			const stop = recordWindowErrors(window, (event) => errors.handler(event.error))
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
				stop()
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
			const stop = recordWindowErrors(window, (event) => errors.handler(event.error))
			const first = buildEnginePlugin({ routes: [{ event: 'click', selector }] })
			const scope = createVeneer(host, { plugins: [first.plugin, createBootstrapButtonPlugin()] })
			try {
				host.click()
				expect(errors.count).toBe(selector === '[' ? 1 : 0)
				expect(
					errors.calls.map(([error]) => (isObject(error) ? Reflect.get(error, 'name') : undefined)),
				).toEqual(selector === '[' ? ['SyntaxError'] : [])
				expect(host.getAttribute('aria-pressed')).toBe('true')
			} finally {
				scope.destroy()
				stop()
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
			const captured = createRecorder<readonly [VeneerRegistryInterface]>()
			const plugin = createBootstrapButtonPlugin()
			const scope = new Veneer(root, {
				plugins: [
					{
						...plugin,
						routes: source === 'route' ? buildCaptureRoutes(captured) : [],
						dismiss: {
							events: source === 'clear' ? ['click'] : [],
							execute: (_event, registry) => captured.handler(registry),
						},
					},
				],
			})
			const plain = new VeneerRegistry(document)
			try {
				host.click()
				const registry = requireValue(captured.calls[0]?.[0])
				const owned = registry.settle(
					plugin,
					host,
					{},
					(context) => new BootstrapButton(host, context),
				)
				const independent = plain.settle(
					plugin,
					later,
					{},
					(context) => new BootstrapButton(later, context),
				)
				expect(owned.isDisposed()).toBe(false)
				scope.destroy()
				expect(owned.isDisposed()).toBe(true)
				expect(plain.component(plugin, host)).toBeUndefined()
				expect(independent.isDisposed()).toBe(false)
				expect(() =>
					registry.settle(plugin, host, {}, (context) => new BootstrapButton(host, context)),
				).toThrow(expect.objectContaining({ code: 'VENEER_DESTROYED' }))
				expect(() =>
					registry.settle(plugin, later, {}, (context) => new BootstrapButton(later, context)),
				).toThrow(expect.objectContaining({ code: 'VENEER_DESTROYED' }))
				expect(plain.component(plugin, host)).toBeUndefined()
				independent.toggle()
				expect(later.getAttribute('aria-pressed')).toBe('true')
			} finally {
				scope.destroy()
				plain.component(plugin, host)?.dispose()
				plain.component(plugin, later)?.dispose()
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
			// Opening the document drops its body until markup is written.
			for (const stream of deferred ? [root] : []) {
				stream.open()
				stream.write('<html><body></body></html>')
			}
			root.body.innerHTML = '<button>Host</button>'
			const host = requireValue(root.querySelector<HTMLElement>('button'))
			const realm = requireValue(root.defaultView)
			const plugin = createBootstrapButtonPlugin()
			const created = createRecorder<readonly [BootstrapButtonInterface]>()
			const observed = createRecorder<readonly [unknown]>()
			const failure = new Error('Settled boot failed')
			const stop = recordWindowErrors(realm, (event) => observed.handler(event.error))
			try {
				const result = attempt(
					() =>
						new Veneer(root, {
							plugins: [
								{
									...plugin,
									boot: {
										selector: 'button',
										execute: ({ registry }) => {
											created.handler(
												registry.settle(
													plugin,
													host,
													{},
													(context) => new BootstrapButton(host, context),
												),
											)
											throw failure
										},
									},
								},
							],
						}),
				)
				expect(result.success).toBe(true)
				for (const target of deferred ? [realm] : []) target.dispatchEvent(new Event('load'))
				expect(observed.calls).toEqual([[failure]])
				expect(created.count).toBe(1)
				expect(created.calls[0]?.[0].isDisposed()).toBe(false)
				expect(new VeneerRegistry(root).component(plugin, host)).toBe(created.calls[0]?.[0])
				expect(result.success ? result.value.destroyed : undefined).toBe(false)
				host.setAttribute('data-bs-toggle', 'button')
				host.click()
				expect(host.getAttribute('aria-pressed')).toBe('true')
				createVeneer(root).destroy()
			} finally {
				for (const [component] of created.calls) component.dispose()
				stop()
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
			// Opening the document drops its body until markup is written.
			for (const stream of deferred ? [frameDocument] : []) {
				stream.open()
				stream.write('<html><body></body></html>')
			}
			frameDocument.body.innerHTML =
				'<button data-notice>First</button><button data-notice>Second</button>'
			const root = frameDocument.body
			const realm = requireValue(frameDocument.defaultView)
			const hosts = root.querySelectorAll<HTMLElement>('button')
			const first = requireValue(hosts[0])
			const second = requireValue(hosts[1])
			const holder = buildEnginePlugin({ name: 'button' })
			const registry = new VeneerRegistry(frameDocument)
			const incumbent = holder.plugin.create(second, registry)
			const failures = createRecorder<readonly [unknown]>()
			const observed = createRecorder<readonly [unknown]>()
			const scopes = createRecorder<readonly [ReturnType<typeof createVeneer>]>()
			const plugin = buildPlugin({
				name: 'button',
				is: createBootstrapButtonPlugin().is,
				create: (element, context) => {
					scopes.handler(createVeneer(root, { plugins: createBootstrapPlugins() }))
					const result = attempt(() => new BootstrapButton(element, context))
					if (result.success) return result.value
					failures.handler(result.error)
					throw result.error
				},
				boot: { selector: '[data-notice]' },
			})
			const stop = recordWindowErrors(realm, (event) => observed.handler(event.error))
			try {
				const result = attempt(() => createVeneer(root, { plugins: [plugin] }))
				expect(result.success).toBe(true)
				for (const target of deferred ? [realm] : []) target.dispatchEvent(new Event('load'))
				expect(failures.count).toBe(1)
				expect(observed.calls[0]?.[0]).toBe(failures.calls[0]?.[0])
				expect(observed.calls[0]?.[0]).toHaveProperty('code', 'REGISTRY_CONFLICT')
				const scope = requireValue(scopes.calls[0]?.[0])
				expect(scope.destroyed).toBe(false)
				expect(registry.component(plugin, first)?.isDisposed()).toBe(false)
				expect(incumbent.destroyed).toBe(false)
				const fresh = createVeneer(root, { plugins: [] })
				expect(fresh).toBe(scope)
				fresh.destroy()
			} finally {
				for (const [scope] of scopes.calls) scope.destroy()
				stop()
				incumbent.destroy()
				frame.remove()
			}
		},
	)
	it('stops a two-target collapse when its first show destroys the scope', () => {
		const root = render(
			'<button data-bs-toggle="collapse" data-bs-target=".multi">Open</button><div class="collapse multi"></div><div class="collapse multi"></div>',
		)
		const scope = createVeneer(root, { plugins: [createBootstrapCollapsePlugin()] })
		const panels = root.querySelectorAll<HTMLElement>('.multi')
		const second = requireValue(panels[1])
		const shows = createRecorder<readonly [Event]>()
		requireValue(panels[0]).addEventListener('show.bs.collapse', () => scope.destroy())
		second.addEventListener('show.bs.collapse', shows.handler)
		try {
			requireValue(root.querySelector<HTMLElement>('button')).click()
			expect(shows.count).toBe(0)
			expect(second.className).toBe('collapse multi')
			expect(
				new VeneerRegistry(document).component(createBootstrapCollapsePlugin(), second),
			).toBeUndefined()
		} finally {
			scope.destroy()
			root.remove()
		}
	})
	it('refuses a retained dead context before writes and leaves plain factories usable', () => {
		const root = render('<button data-notice>First</button><button>Second</button>')
		const rejected = createRecorder<readonly [Event]>()
		const contexts = createRecorder<readonly [ComponentContext<BootstrapButtonInterface>]>()
		const plugin = buildPlugin({
			name: 'button',
			is: createBootstrapButtonPlugin().is,
			create: (element, context) => {
				contexts.handler(context)
				return new BootstrapButton(element, context)
			},
			boot: { selector: '[data-notice]' },
		})
		const scope = createVeneer(root, { plugins: [plugin] })
		const second = requireValue(root.querySelectorAll<HTMLElement>('button')[1])
		try {
			scope.destroy()
			const context = requireValue(contexts.calls[0]?.[0])
			expect(
				() => new BootstrapButton(second, context, { on: { toggle: rejected.handler } }),
			).toThrow(expect.objectContaining({ code: 'VENEER_DESTROYED' }))
			expect(() => scope.start(second)).toThrow(
				expect.objectContaining({ code: 'VENEER_DESTROYED' }),
			)
			expect(second.getAttribute('aria-pressed')).toBeNull()
			expect(context.component(second)).toBeUndefined()
			const independent = createBootstrapButton(second)
			independent.toggle()
			expect(second.getAttribute('aria-pressed')).toBe('true')
			expect(rejected.count).toBe(0)
			independent.dispose()
		} finally {
			scope.destroy()
			root.remove()
		}
	})
	it('reports a throwing route and clear and continues to the next plugin', () => {
		const host = build('button', { attributes: { 'data-notice': '' } })
		document.body.append(host)
		const errors = createRecorder<readonly [unknown]>()
		const stop = recordWindowErrors(window, (event) => errors.handler(event.error))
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
			dismiss: {
				events: ['custom'],
				execute: () => {
					throw failure
				},
			},
		})
		const next = buildEnginePlugin({
			name: 'next',
			routes: [{ event: 'custom', selector: '[data-notice]' }],
			dismiss: { events: ['custom'], execute: () => calls.handler('clear') },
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
			stop()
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
			for (const trigger of name === 'tooltip' || name === 'popover' ? ['click'] : [])
				host.setAttribute('data-bs-trigger', trigger)
			host.classList.add(...(name === 'toast' ? ['show'] : []))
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
				// The scrollspy activates on boot and answers a scroll; every other plugin answers a click.
				const spies = name === 'scrollspy' ? [host] : []
				for (const _ of spies)
					await waitForCondition('initial section activation', () => first.count === 1)
				const before = first.count
				const openers =
					name === 'modal' || name === 'offcanvas'
						? [
								build('button', {
									attributes: { 'data-bs-toggle': name, 'data-bs-target': `#${name}` },
								}),
							]
						: []
				root.append(...openers)
				const control =
					name === 'scrollspy'
						? undefined
						: name === 'modal' || name === 'offcanvas'
							? openers[0]
							: name === 'alert' || name === 'toast'
								? requireValue(host.querySelector<HTMLElement>('[data-bs-dismiss]'))
								: name === 'carousel'
									? requireValue(root.querySelector<HTMLElement>('#next'))
									: name === 'collapse'
										? requireValue(root.querySelector<HTMLElement>('[data-bs-toggle="collapse"]'))
										: host
				for (const spy of spies) spy.scrollTo({ top: 400, behavior: 'instant' })
				control?.click()
				await waitForCondition('first component handles its trigger', () => first.count > before)
				await waitForDelay(30)
				expect(first.count).toBe(before + (name === 'toast' ? 2 : 1))
				expect(rejected.count).toBe(0)
			} finally {
				destroyComponent(component)
				scope.destroy()
				root.remove()
			}
		},
	)
	it('routes and boots a consumer plugin through its context without an engine edit', () => {
		const host = build('button', { attributes: { 'data-notice': '' } })
		document.body.append(host)
		const fixture = buildEnginePlugin({ boot: { selector: '[data-notice]' } })
		const engine = new Veneer(host, { plugins: [fixture.plugin] })
		try {
			expect(fixture.creations.count).toBe(1)
			host.dispatchEvent(new Event('mechanics-route', { bubbles: true }))
			expect(fixture.creations.count).toBe(1)
			expect(fixture.dispatches.count).toBe(1)
			const component = requireValue(new VeneerRegistry(document).component(fixture.plugin, host))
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
			expect(createVeneer(host, { plugins: [createBootstrapButtonPlugin()] })).toBe(engine)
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
			dismiss: { events: ['custom'], execute: () => calls.handler('first clear') },
			routes: [
				{ event: 'custom', selector: '[data-notice]', execute: () => calls.handler('first route') },
			],
		})
		const second = buildEnginePlugin({
			name: 'second',
			dismiss: { events: ['custom'], execute: () => calls.handler('second clear') },
			routes: [
				{
					event: 'custom',
					selector: '[data-notice]',
					execute: () => calls.handler('second route'),
				},
			],
		})
		const engine = new Veneer(host, { plugins: [first.plugin, second.plugin] })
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
		const outer = new Veneer(root, { plugins: [fixture.plugin] })
		const inner = new Veneer(nested, { plugins: [fixture.plugin] })
		try {
			button.addEventListener('click', (event) => event.stopPropagation())
			child.dispatchEvent(createPointerEvent('click'))
			expect(button.classList.contains('active')).toBe(true)
			expect(fixture.creations.count).toBe(1)
			const component = requireValue(new VeneerRegistry(document).component(fixture.plugin, button))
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
		const inner = new Veneer(root, { plugins: [fixture.plugin] })
		const outer = new Veneer(document, { plugins: [fixture.plugin] })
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
		const contexts = createRecorder<readonly [ComponentContext<VeneerComponentInterface>]>()
		const fixture = buildEnginePlugin({
			boot: { selector: '[data-notice]' },
			dismiss: { events: ['click'], execute: (_event, context) => contexts.handler(context) },
		})
		const inner = new Veneer(nested, { plugins: [fixture.plugin] })
		const outer = new Veneer(root, { plugins: [fixture.plugin] })
		try {
			document.body.click()
			expect(contexts.count).toBe(2)
			const component = requireValue(new VeneerRegistry(document).component(fixture.plugin, host))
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
		const engine = createVeneer(root, { plugins: [createBootstrapCollapsePlugin()] })
		try {
			requireValue(root.querySelector<HTMLElement>('button')).click()
			const sibling = requireValue(root.querySelectorAll<HTMLElement>('.collapse, .collapsing')[1])
			const component = requireValue(
				new VeneerRegistry(document).component(createBootstrapCollapsePlugin(), sibling),
			)
			engine.destroy()
			expect(component.isDisposed()).toBe(true)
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
		const engine = createVeneer(root, { plugins: [createBootstrapTabPlugin()] })
		try {
			requireValue(root.querySelector('button')).dispatchEvent(
				createKeyboardEvent('keydown', { key: 'ArrowRight' }),
			)
			const target = requireValue(root.querySelectorAll<HTMLElement>('button')[1])
			const component = requireValue(
				new VeneerRegistry(document).component(createBootstrapTabPlugin(), target),
			)
			engine.destroy()
			expect(component.isDisposed()).toBe(true)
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
		const engine = createVeneer(root, { plugins: [createBootstrapTooltipPlugin({ boot: true })] })
		try {
			const child = requireValue(root.querySelector<HTMLElement>('button'))
			child.click()
			const component = requireValue(
				new VeneerRegistry(document).component(createBootstrapTooltipPlugin(), child),
			)
			engine.destroy()
			expect(component.isDisposed()).toBe(true)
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
		const component = createBootstrapCollapse(panel, { toggle: false })
		const engine = createVeneer(root, { plugins: createBootstrapPlugins() })
		try {
			component.show()
			const other = requireValue(
				new VeneerRegistry(document).component(createBootstrapCollapsePlugin(), sibling),
			)
			engine.destroy()
			expect(component.isDisposed()).toBe(false)
			expect(other.isDisposed()).toBe(false)
		} finally {
			component.dispose()
			new VeneerRegistry(document).component(createBootstrapCollapsePlugin(), sibling)?.dispose()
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
		const engine = new Veneer(root, { plugins: [fixture.plugin] })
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
	it('starts the hosts added on an element and inside it, and no host that stands outside its root', () => {
		const root = render('<div></div>')
		const fixture = buildEnginePlugin({ boot: { selector: '[data-notice]' } })
		const scope = createVeneer(root, { plugins: [fixture.plugin] })
		const added = build('section', { attributes: { 'data-notice': '' } })
		const inner = build('button', { attributes: { 'data-notice': '' } })
		const outside = build('button', { attributes: { 'data-notice': '' } })
		added.append(inner)
		document.body.append(outside)
		try {
			root.append(added)
			expect(fixture.creations.count).toBe(0)
			scope.start(added)
			expect(fixture.creations.calls.map(([host]) => host)).toEqual([added, inner])
			scope.start(added)
			scope.start(outside)
			expect(fixture.creations.count).toBe(2)
		} finally {
			scope.destroy()
			outside.remove()
			root.remove()
		}
	})
	it('stops the components it owns inside an element, keeps one made by hand, and serves the host again', () => {
		const root = render(
			'<section><button data-notice id="owned"></button><button data-notice id="manual"></button></section><button data-notice id="sibling"></button>',
		)
		const section = requireValue(root.querySelector('section'))
		const owned = requireValue(root.querySelector<HTMLElement>('#owned'))
		const manual = requireValue(root.querySelector<HTMLElement>('#manual'))
		const sibling = requireValue(root.querySelector<HTMLElement>('#sibling'))
		const fixture = buildEnginePlugin({ boot: { selector: '[data-notice]' } })
		const registry = new VeneerRegistry(document)
		const kept = fixture.plugin.create(manual, registry)
		const scope = createVeneer(root, { plugins: [fixture.plugin] })
		try {
			const component = requireValue(registry.component(fixture.plugin, owned))
			scope.stop(section)
			expect(component.destroyed).toBe(true)
			expect(registry.component(fixture.plugin, owned)).toBeUndefined()
			expect(registry.component(fixture.plugin, manual)).toBe(kept)
			expect(registry.component(fixture.plugin, sibling)?.destroyed).toBe(false)
			expect(scope.destroyed).toBe(false)
			owned.dispatchEvent(new Event('mechanics-route', { bubbles: true }))
			expect(registry.component(fixture.plugin, owned)?.destroyed).toBe(false)
		} finally {
			scope.destroy()
			expect(kept.destroyed).toBe(false)
			kept.destroy()
			root.remove()
		}
	})
	it('leaves the hosts of a nested scope to that scope in a start and in a stop', () => {
		const root = render('<section><div><button data-notice></button></div></section>')
		const section = requireValue(root.querySelector('section'))
		const button = requireValue(root.querySelector('button'))
		const outer = buildEnginePlugin({ boot: { selector: '[data-notice]' } })
		const inner = buildEnginePlugin({ boot: { selector: '[data-notice]' }, name: 'inner' })
		const nested = createVeneer(requireValue(root.querySelector<HTMLElement>('div')), {
			plugins: [inner.plugin],
		})
		const scope = createVeneer(root, { plugins: [outer.plugin] })
		try {
			scope.start(section)
			expect(outer.creations.count).toBe(0)
			scope.stop(section)
			expect(new VeneerRegistry(document).component(inner.plugin, button)?.destroyed).toBe(false)
			nested.stop(section)
			expect(new VeneerRegistry(document).component(inner.plugin, button)).toBeUndefined()
		} finally {
			scope.destroy()
			nested.destroy()
			root.remove()
		}
	})
	it('keeps the component of a host that left the element ahead of the stop, until destroy', () => {
		const root = render('<section><button data-notice></button></section>')
		const section = requireValue(root.querySelector('section'))
		const button = requireValue(root.querySelector('button'))
		const fixture = buildEnginePlugin({ boot: { selector: '[data-notice]' } })
		const scope = createVeneer(root, { plugins: [fixture.plugin] })
		const component = requireValue(new VeneerRegistry(document).component(fixture.plugin, button))
		try {
			root.append(button)
			scope.stop(section)
			expect(component.destroyed).toBe(false)
			scope.destroy()
			expect(component.destroyed).toBe(true)
		} finally {
			scope.destroy()
			root.remove()
		}
	})
	it('ends every component of a stop when one teardown throws, and stays live', () => {
		const root = render(
			'<section><button data-notice="throws"></button><button data-notice></button></section>',
		)
		const section = requireValue(root.querySelector('section'))
		const hosts = Array.from(root.querySelectorAll('button'))
		const fixture = buildEnginePlugin({
			boot: { selector: '[data-notice]' },
			create: (element) => {
				const lifetime = buildComponentLifetime(element)
				return {
					element,
					get destroyed() {
						return lifetime.destroyed
					},
					destroy() {
						lifetime.destroy()
						if (element.dataset.notice === 'throws') throw new Error('Stop boundary failure')
					},
				}
			},
		})
		const scope = createVeneer(root, { plugins: [fixture.plugin] })
		const registry = new VeneerRegistry(document)
		try {
			expect(fixture.creations.count).toBe(2)
			expect(captureError(() => scope.stop(section))).toMatchObject({
				code: 'VENEER_DESTROY',
				context: { errors: [new Error('Stop boundary failure')] },
			})
			expect(hosts.map((host) => registry.component(fixture.plugin, host))).toEqual([
				undefined,
				undefined,
			])
			expect(scope.destroyed).toBe(false)
			// A destroy reports each failure as a stop does.
			for (const host of hosts) host.dataset.notice = 'throws'
			scope.start(section)
			expect(captureError(() => scope.destroy())).toMatchObject({
				code: 'VENEER_DESTROY',
				context: {
					errors: [new Error('Stop boundary failure'), new Error('Stop boundary failure')],
				},
			})
			expect(scope.destroyed).toBe(true)
		} finally {
			scope.destroy()
			root.remove()
		}
	})
	it('refuses a start after destroy and does nothing for a stop', () => {
		const root = render('<button data-notice></button>')
		const fixture = buildEnginePlugin({ boot: { selector: '[data-notice]' } })
		const scope = createVeneer(root, { plugins: [fixture.plugin] })
		scope.destroy()
		try {
			expect(() => scope.start(root)).toThrow(expect.objectContaining({ code: 'VENEER_DESTROYED' }))
			expect(() => scope.stop(root)).not.toThrow()
			expect(fixture.creations.count).toBe(1)
		} finally {
			root.remove()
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
		const engine = new Veneer(host, { plugins: [fixture.plugin] })
		try {
			host.dispatchEvent(new Event('mechanics-route', { bubbles: true }))
			const failure = captureError(() => engine.destroy())
			expect(isVeneerError(failure) && failure.code).toBe('VENEER_DESTROY')
			expect(failure).toHaveProperty('context', {
				errors: [new Error('Teardown boundary failure')],
			})
			expect(engine.destroyed).toBe(true)
			expect(lifetime.destroyed).toBe(true)
			expect(new VeneerRegistry(document).component(fixture.plugin, host)).toBeUndefined()
			expect(() => engine.destroy()).not.toThrow()
		} finally {
			engine.destroy()
			host.remove()
		}
	})
	it('serves calls and events while its document loads, and boots the rest one time at the load', () => {
		const frame = build('iframe')
		document.body.append(frame)
		const root = requireValue(frame.contentDocument)
		root.open()
		root.write(
			'<!doctype html><html><body><button data-notice>First</button><button data-notice>Second</button>',
		)
		const [first, second] = Array.from(root.querySelectorAll('button'), (host) =>
			requireValue(host),
		)
		const fixture = buildEnginePlugin({ boot: { selector: '[data-notice]' } })
		const scope = new Veneer(root, { plugins: [fixture.plugin] })
		const registry = new VeneerRegistry(root)
		const realm = requireValue(root.defaultView)
		try {
			expect(root.readyState).toBe('loading')
			scope.start(requireValue(first))
			const started = requireValue(registry.component(fixture.plugin, requireValue(first)))
			scope.stop(requireValue(first))
			expect(started.destroyed).toBe(true)
			second?.dispatchEvent(new Event('mechanics-route', { bubbles: true }))
			const routed = requireValue(registry.component(fixture.plugin, requireValue(second)))
			root.body.dispatchEvent(new Event('mechanics-clear', { bubbles: true }))
			expect([fixture.dispatches.count, fixture.clears.count]).toEqual([1, 1])
			expect(createVeneer(root)).toBe(scope)
			expect(() => new Veneer(root)).toThrow(expect.objectContaining({ code: 'VENEER_ROOT' }))
			realm.dispatchEvent(new Event('load'))
			expect(fixture.creations.calls.map(([host]) => host)).toEqual([first, second, first])
			expect(registry.component(fixture.plugin, requireValue(second))).toBe(routed)
			realm.dispatchEvent(new Event('load'))
			expect(fixture.creations.count).toBe(3)
		} finally {
			scope.destroy()
			frame.remove()
		}
	})
	it('serves no load, press, or clear after its destroy, and leaves its root to a fresh scope', () => {
		const frame = build('iframe')
		document.body.append(frame)
		const root = requireValue(frame.contentDocument)
		root.open()
		root.write('<!doctype html><html><body><button data-notice>First</button>')
		const host = requireValue(root.querySelector('button'))
		const fixture = buildEnginePlugin({ boot: { selector: '[data-notice]' } })
		const scope = new Veneer(root, { plugins: [fixture.plugin] })
		try {
			scope.destroy()
			requireValue(root.defaultView).dispatchEvent(new Event('load'))
			host.dispatchEvent(new Event('mechanics-route', { bubbles: true }))
			host.dispatchEvent(new Event('mechanics-clear', { bubbles: true }))
			expect([fixture.creations.count, fixture.clears.count]).toEqual([0, 0])
			const resolved = createVeneer(root)
			expect(resolved).not.toBe(scope)
			expect(scope.destroyed).toBe(true)
			resolved.destroy()
			const constructed = new Veneer(root)
			expect(constructed.destroyed).toBe(false)
			constructed.destroy()
		} finally {
			frame.remove()
		}
	})
	it('serves nothing while its root stands in another document, leaves it to the scope there, and serves it after the return', () => {
		const root = render(
			'<section><button data-notice>First</button><button data-notice>Second</button></section>',
		)
		const section = requireValue(root.querySelector<HTMLElement>('section'))
		const [first, second] = Array.from(root.querySelectorAll('button'), (host) =>
			requireValue(host),
		)
		const other = document.implementation.createHTMLDocument()
		const fixture = buildEnginePlugin()
		const booted = buildEnginePlugin({ boot: { selector: '[data-notice]' }, name: 'booted' })
		const errors = createRecorder<readonly [unknown]>()
		const stop = recordWindowErrors(window, (event) => errors.handler(event.error))
		const scope = new Veneer(section, { plugins: [fixture.plugin, booted.plugin] })
		const guest = new Veneer(other, { plugins: [fixture.plugin] })
		try {
			first?.dispatchEvent(new Event('mechanics-route', { bubbles: true }))
			const owned = requireValue(fixture.dispatches.calls[0]?.[0])
			scope.stop(requireValue(second))
			other.body.append(section)
			scope.start(section)
			document.body.dispatchEvent(new Event('mechanics-clear', { bubbles: true }))
			expect([booted.creations.count, fixture.clears.count]).toEqual([2, 0])
			first?.dispatchEvent(new Event('mechanics-route', { bubbles: true }))
			second?.dispatchEvent(new Event('mechanics-route', { bubbles: true }))
			expect(errors.calls).toEqual([])
			expect(fixture.dispatches.calls.map(([component]) => component.element)).toEqual([
				first,
				first,
				second,
			])
			const lent = requireValue(fixture.dispatches.calls[2]?.[0])
			section.dispatchEvent(new Event('mechanics-clear', { bubbles: true }))
			expect(fixture.clears.count).toBe(1)
			guest.destroy()
			expect([owned.destroyed, lent.destroyed]).toEqual([false, true])
			root.append(section)
			scope.start(section)
			expect(booted.creations.count).toBe(3)
			scope.stop(section)
			expect(owned.destroyed).toBe(true)
		} finally {
			scope.destroy()
			guest.destroy()
			stop()
			root.remove()
		}
	})
	it('boots nothing at the load while its root stands in another document', () => {
		const frame = build('iframe')
		document.body.append(frame)
		const page = requireValue(frame.contentDocument)
		page.open()
		page.write('<!doctype html><html><body><section><button data-notice>First</button></section>')
		const root = requireValue(page.querySelector<HTMLElement>('section'))
		const fixture = buildEnginePlugin({ boot: { selector: '[data-notice]' } })
		const errors = createRecorder<readonly [unknown]>()
		const stop = recordWindowErrors(requireValue(page.defaultView), (event) =>
			errors.handler(event.error),
		)
		const scope = new Veneer(root, { plugins: [fixture.plugin] })
		try {
			document.implementation.createHTMLDocument().body.append(root)
			scope.start(root)
			root.querySelector('button')?.dispatchEvent(new Event('mechanics-route', { bubbles: true }))
			page.dispatchEvent(new Event('mechanics-clear'))
			expect([fixture.dispatches.count, fixture.clears.count]).toEqual([0, 0])
			requireValue(page.defaultView).dispatchEvent(new Event('load'))
			expect([fixture.creations.count, errors.count]).toEqual([0, 0])
			page.body.append(root)
			scope.start(root)
			expect(fixture.creations.count).toBe(1)
		} finally {
			scope.destroy()
			stop()
			frame.remove()
		}
	})
	it('lends its component to a scope of the document that its host moved to, and ends it alone', () => {
		const root = render('<button data-notice>First</button>')
		const host = requireValue(root.querySelector('button'))
		const other = document.implementation.createHTMLDocument()
		const fixture = buildEnginePlugin()
		const scope = new Veneer(root, { plugins: [fixture.plugin] })
		const guest = new Veneer(other, { plugins: [fixture.plugin] })
		try {
			host.dispatchEvent(new Event('mechanics-route', { bubbles: true }))
			const component = requireValue(fixture.dispatches.calls[0]?.[0])
			other.body.append(host)
			host.dispatchEvent(new Event('mechanics-route', { bubbles: true }))
			expect(fixture.dispatches.calls.map(([entry]) => entry)).toEqual([component, component])
			for (const page of [document, other])
				expect(new VeneerRegistry(page).component(fixture.plugin, host)).toBe(component)
			guest.stop(host)
			guest.destroy()
			expect(component.destroyed).toBe(false)
			scope.destroy()
			expect(component.destroyed).toBe(true)
			expect(fixture.creations.count).toBe(1)
		} finally {
			scope.destroy()
			guest.destroy()
			host.remove()
			root.remove()
		}
	})
	it('settles on the host that a teardown returns to its first document', () => {
		const root = render('<button>First</button>')
		const host = requireValue(root.querySelector('button'))
		const other = document.implementation.createHTMLDocument()
		other.body.innerHTML = '<button data-notice>Capture</button>'
		const captured = createRecorder<readonly [VeneerRegistryInterface]>()
		const capture = buildEnginePlugin({
			name: 'capture',
			create: (element, _context, registry) => {
				captured.handler(registry)
				return buildComponentLifetime(element)
			},
			boot: { selector: '[data-notice]' },
		})
		const card = buildPlugin<VeneerComponentInterface>({
			name: 'card',
			is: (value): value is VeneerComponentInterface => isObject(value),
			create: (element, context) => {
				const component = buildComponentLifetime(element, () => root.append(element))
				context.own(component)
				return component
			},
		})
		const guest = new Veneer(other, { plugins: [capture.plugin] })
		const incumbent = card.create(host, new VeneerRegistry(document))
		try {
			other.body.append(host)
			const registry = requireValue(captured.calls[0]?.[0])
			const replacement = registry.settle(card, host, { on: {} }, (context) => {
				const component = buildComponentLifetime(host)
				context.own(component)
				return component
			})
			expect(incumbent.destroyed).toBe(true)
			expect(host.ownerDocument).toBe(document)
			expect(new VeneerRegistry(document).component(card, host)).toBe(replacement)
			guest.destroy()
			expect(replacement.destroyed).toBe(true)
		} finally {
			guest.destroy()
			root.remove()
		}
	})
	it('moves a button between owners by every act as the scope matrix states', () => {
		const matrix = filterMatrixRows(
			parseMatrix('scope', matrixSource),
			({ section }) => section === 'Component owners',
		)
		const cases = buildMatrixSubjects({
			owner: ['nobody', 'own', 'other', 'manual'],
			act: SCOPE_ACTS,
			configured: [true, false],
		}).map((subject) => ({
			subject,
			observed: {
				...recordOwnerAct(String(subject.owner), String(subject.act), subject.configured === true),
				'owner-proof': 'moves a button between owners by every act as the scope matrix states',
			},
		}))
		expect(cases).toHaveLength(88)
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
		expect(
			scanMatrixCases(dropMatrixRow(matrix, requireValue(matrix.rows[0]).id), cases).length,
		).toBeGreaterThan(0)
	})
	it('answers every call inside the teardown of a stop and of a destroy as the scope matrix states', () => {
		const matrix = filterMatrixRows(
			parseMatrix('scope', matrixSource),
			({ section }) => section === 'Calls inside a teardown',
		)
		const cases = buildMatrixSubjects({ during: ['stop', 'destroy'], call: SCOPE_CALLS }).map(
			(subject) => ({
				subject,
				observed: {
					...recordTeardownCall(String(subject.during), String(subject.call)),
					'call-proof':
						'answers every call inside the teardown of a stop and of a destroy as the scope matrix states',
				},
			}),
		)
		expect(cases).toHaveLength(14)
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})
	it('forgets a component that ended itself, and ends the next one of its host', () => {
		const root = render('<button data-notice>First</button>')
		const host = requireValue(root.querySelector('button'))
		const ends = createRecorder<readonly []>()
		const fixture = buildEnginePlugin({
			create: (element) => buildComponentLifetime(element, ends.handler),
		})
		const scope = new Veneer(root, { plugins: [fixture.plugin] })
		try {
			host.dispatchEvent(new Event('mechanics-route', { bubbles: true }))
			requireValue(fixture.dispatches.calls[0]?.[0]).destroy()
			scope.stop(root)
			expect(ends.count).toBe(1)
			host.dispatchEvent(new Event('mechanics-route', { bubbles: true }))
			expect(fixture.creations.count).toBe(2)
			scope.destroy()
			expect(ends.count).toBe(2)
		} finally {
			scope.destroy()
			root.remove()
		}
	})
})

const ledger = new DepartureLedger(readDepartures(guide, 'Engine departures'), 'Veneer')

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
			const scope = createVeneer(root, { plugins: [createBootstrapToastPlugin()] })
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
					for (const opener of state === 'closed' ? [] : [toggle]) opener.click()
					for (const chosen of state === 'chosen' ? [item] : []) {
						chosen.focus()
						chosen.click()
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
	it('pins the nested plugin list as the data API for the triggers it owns', () => {
		const root = render(
			'<section><div class="dropdown"><button id="limited-menu" data-bs-toggle="dropdown">Menu</button><div class="dropdown-menu"></div></div><button data-bs-toggle="modal" data-bs-target="#limited-dialog">Modal</button><button data-bs-toggle="button">Button</button></section><div id="limited-dialog" class="modal"><div class="modal-dialog"></div></div>',
		)
		const outer = createVeneer(root, { plugins: createBootstrapPlugins() })
		const inner = createVeneer(requireValue(root.querySelector<HTMLElement>('section')), {
			plugins: [createBootstrapButtonPlugin()],
		})
		const menu = createBootstrapDropdown(
			requireValue(root.querySelector<HTMLElement>('#limited-menu')),
		)
		try {
			menu.show()
			document.body.click()
			expect(menu.isShown()).toBe(true)
			requireValue(root.querySelector<HTMLElement>('[data-bs-toggle="modal"]')).click()
			expect(
				new VeneerRegistry(document).component(
					createBootstrapModalPlugin(),
					requireValue(root.querySelector<HTMLElement>('#limited-dialog')),
				),
			).toBeUndefined()
			const button = requireValue(root.querySelector<HTMLElement>('[data-bs-toggle="button"]'))
			button.click()
			expect(button.classList.contains('active')).toBe(true)
		} finally {
			inner.destroy()
			outer.destroy()
			menu.dispose()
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
			const modal = requireValue(
				new VeneerRegistry(document).component(createBootstrapModalPlugin(), host),
			)
			expect(modal.isShown()).toBe(true)
			outer.destroy()
			expect(modal.isDisposed()).toBe(false)
			inner.destroy()
			expect(modal.isDisposed()).toBe(true)
			expect(
				new VeneerRegistry(document).component(createBootstrapModalPlugin(), host),
			).toBeUndefined()
		} finally {
			inner.destroy()
			outer.destroy()
			host.remove()
			root.remove()
		}
	})
	it('creates an inner-subtree host from an outer trigger and leaves it with the outer scope', () => {
		const root = render(
			'<button data-notice>Open</button><section><div data-panel></div></section>',
		)
		const nested = requireValue(root.querySelector<HTMLElement>('section'))
		const panel = requireValue(root.querySelector<HTMLElement>('[data-panel]'))
		const trigger = requireValue(root.querySelector<HTMLElement>('[data-notice]'))
		const fixture = buildEnginePlugin({
			routes: [{ event: 'click', selector: '[data-notice]', hosts: () => [panel] }],
		})
		const outer = new Veneer(root, { plugins: [fixture.plugin] })
		const inner = new Veneer(nested, { plugins: [fixture.plugin] })
		try {
			trigger.click()
			trigger.click()
			expect(fixture.creations.calls.map(([element]) => element === panel)).toEqual([true])
			const component = requireValue(new VeneerRegistry(document).component(fixture.plugin, panel))
			inner.destroy()
			expect(component.destroyed).toBe(false)
			outer.destroy()
			expect(component.destroyed).toBe(true)
		} finally {
			inner.destroy()
			outer.destroy()
			root.remove()
		}
	})
	it('replaces a markup-built incumbent of another scope through explicit settlement and owns the replacement', () => {
		const root = render(
			'<section data-capture></section><section data-markup><button data-bs-toggle="button">Toggle</button></section>',
		)
		const host = requireValue(root.querySelector<HTMLElement>('button'))
		const registries = createRecorder<readonly [VeneerRegistryInterface]>()
		const capture = buildEnginePlugin({
			name: 'capture',
			create: (element, _context, registry) => {
				registries.handler(registry)
				return buildComponentLifetime(element)
			},
			boot: { selector: '[data-capture]' },
		})
		const settling = new Veneer(requireValue(root.querySelector<HTMLElement>('[data-capture]')), {
			plugins: [capture.plugin],
		})
		const building = new Veneer(requireValue(root.querySelector<HTMLElement>('[data-markup]')), {
			plugins: [createBootstrapButtonPlugin()],
		})
		try {
			host.click()
			const plugin = createBootstrapButtonPlugin()
			const incumbent = requireValue(new VeneerRegistry(document).component(plugin, host))
			const replacement = requireValue(registries.calls[0]?.[0]).settle(
				plugin,
				host,
				{ on: {} },
				(context) => new BootstrapButton(host, context),
			)
			expect(incumbent.isDisposed()).toBe(true)
			expect(new VeneerRegistry(document).component(plugin, host)).toBe(replacement)
			building.destroy()
			expect(replacement.isDisposed()).toBe(false)
			settling.destroy()
			expect(replacement.isDisposed()).toBe(true)
		} finally {
			building.destroy()
			settling.destroy()
			root.remove()
		}
	})
	it('serves nothing from a scope root inside a shadow tree and routes a slotted trigger to the light-DOM scope', () => {
		const root = render('<section><div><button data-notice>Slotted</button></div></section>')
		const light = requireValue(root.querySelector<HTMLElement>('section'))
		const shadow = requireValue(light.querySelector<HTMLElement>('div')).attachShadow({
			mode: 'open',
		})
		shadow.innerHTML = '<div><button data-boot>Shadowed</button><slot></slot></div>'
		const button = requireValue(light.querySelector<HTMLElement>('[data-notice]'))
		const fixture = buildEnginePlugin({
			routes: [{ event: 'click', selector: '[data-notice]' }],
			boot: { selector: '[data-boot]' },
		})
		const clears = createRecorder<readonly [string, VeneerRegistryInterface]>()
		const outer = new Veneer(light, {
			plugins: [
				{
					...fixture.plugin,
					dismiss: {
						events: ['mechanics-clear'],
						execute: (_event, registry) => clears.handler('outer', registry),
					},
				},
			],
		})
		const inner = new Veneer(requireValue(shadow.querySelector<HTMLElement>('div')), {
			plugins: [
				{
					...fixture.plugin,
					dismiss: {
						events: ['mechanics-clear'],
						execute: (_event, registry) => clears.handler('inner', registry),
					},
				},
			],
		})
		try {
			button.click()
			document.body.dispatchEvent(new Event('mechanics-clear', { bubbles: true }))
			const component = requireValue(new VeneerRegistry(document).component(fixture.plugin, button))
			expect({
				creations: fixture.creations.calls.map(([element, context]) => [
					element === button ? 'slotted' : 'shadowed',
					context.admits(element),
				]),
				clears: clears.calls.map(([scope, registry]) => [
					scope,
					registry.component(fixture.plugin, button) === component,
					registry.context(fixture.plugin).admits(button),
				]),
			}).toEqual({ creations: [['slotted', true]], clears: [['outer', true, true]] })
			inner.destroy()
			expect(component.destroyed).toBe(false)
			outer.destroy()
			expect(component.destroyed).toBe(true)
		} finally {
			inner.destroy()
			outer.destroy()
			root.remove()
		}
	})
	it('serves same-named plugins of two scopes on different hosts', () => {
		const root = render(
			'<section><button data-notice>First</button></section><section><button data-notice>Second</button></section>',
		)
		const sections = root.querySelectorAll<HTMLElement>('section')
		const buttons = root.querySelectorAll<HTMLElement>('button')
		const first = buildEnginePlugin({ routes: [{ event: 'click', selector: '[data-notice]' }] })
		const second = buildEnginePlugin({ routes: [{ event: 'click', selector: '[data-notice]' }] })
		const left = new Veneer(requireValue(sections[0]), { plugins: [first.plugin] })
		const right = new Veneer(requireValue(sections[1]), { plugins: [second.plugin] })
		try {
			for (const button of buttons) button.click()
			expect(first.plugin.name).toBe(second.plugin.name)
			expect(first.creations.calls.map(([element]) => element === buttons[0])).toEqual([true])
			expect(second.creations.calls.map(([element]) => element === buttons[1])).toEqual([true])
			const registry = new VeneerRegistry(document)
			const component = requireValue(registry.component(first.plugin, requireValue(buttons[0])))
			const peer = requireValue(registry.component(second.plugin, requireValue(buttons[1])))
			expect(registry.component(second.plugin, requireValue(buttons[0]))).toBeUndefined()
			left.destroy()
			expect(component.destroyed).toBe(true)
			expect(peer.destroyed).toBe(false)
		} finally {
			left.destroy()
			right.destroy()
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
					for (const stopper of action === 'stop' ? [target] : [])
						stopper.addEventListener('click', (event) => event.stopPropagation())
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
		const first = createVeneer(outer, { plugins: [createBootstrapAlertPlugin()] })
		const second = createVeneer(inner, { plugins: [createBootstrapToastPlugin()] })
		const alert = createBootstrapAlertPlugin().create(inner, new VeneerRegistry(document))
		const toast = createBootstrapToastPlugin().create(inner, new VeneerRegistry(document))
		try {
			expect(new VeneerRegistry(document).component(createBootstrapAlertPlugin(), inner)).toBe(
				alert,
			)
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
								results: [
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
								results: [
									{
										path: 'element',
										property: 'registered-plugins',
										value:
											new VeneerRegistry(document).component(
												createBootstrapAlertPlugin(),
												inner,
											) === alert &&
											new VeneerRegistry(document).component(
												createBootstrapToastPlugin(),
												inner,
											) === toast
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
			expect(alert.isDisposed()).toBe(false)
			expect(toast.isDisposed()).toBe(false)
			expect(new VeneerRegistry(document).component(createBootstrapAlertPlugin(), inner)).toBe(
				alert,
			)
			expect(new VeneerRegistry(document).component(createBootstrapToastPlugin(), inner)).toBe(
				toast,
			)
		} finally {
			first.destroy()
			second.destroy()
			alert.dispose()
			toast.dispose()
			outer.remove()
		}
		expect(toast.isDisposed()).toBe(true)
	})
	it.each([false, true])(
		'matches Bootstrap page script tip initialization, boot=%s',
		async (boot) => {
			const root = render(
				'<button data-bs-toggle="tooltip" title="Hint">Hint</button><button data-bs-toggle="popover" title="Details" data-bs-content="Body">Details</button>',
			)
			const oracle = await createOracle({ plugin: 'Tooltip', markup: root.innerHTML })
			for (const host of boot ? oracle.root.querySelectorAll('[data-bs-toggle="tooltip"]') : [])
				oracle.construct(host, 'Tooltip')
			for (const host of boot ? oracle.root.querySelectorAll('[data-bs-toggle="popover"]') : [])
				oracle.construct(host, 'Popover')
			const scope = createVeneer(root, {
				plugins: boot
					? [
							...createBootstrapPlugins(),
							createBootstrapTooltipPlugin({ boot: true }),
							createBootstrapPopoverPlugin({ boot: true }),
						]
					: createBootstrapPlugins(),
			})
			try {
				const [expected, actual] = [oracle.root, root].map((container) => [
					{
						label: 'tip-boot',
						results: [...container.querySelectorAll('button')].flatMap((host) =>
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
					const original = new VeneerRegistry(document).component(plugin, host)
					expect(original !== undefined).toBe(boot)
					for (const component of original ? [original] : []) destroyComponent(component)
					expect(new VeneerRegistry(document).component(plugin, host)).toBeUndefined()
				}
			} finally {
				scope.destroy()
				oracle.destroy()
				root.remove()
			}
		},
	)
	it('consumes every selected departure', () => {
		expect(ledger.unused).toEqual([])
		expect(ledger.unproven).toEqual([])
	})
})

describe('Veneer constructor rollback', () => {
	it('releases the scope, document listeners, and booted components when boot throws into the constructor, and rethrows the original error', async () => {
		const root = render('<button data-notice>Boot</button>')
		const button = requireValue(root.querySelector<HTMLElement>('button'))
		const before = await readDragListeners(button)
		const failure = new Error('Boot getter failed')
		const first = buildEnginePlugin({
			boot: { selector: '[data-notice]' },
			routes: DRAG_POINTER_EVENTS.map((event) => ({ event, selector: '[data-notice]' })),
		})
		const faulty = { ...buildEnginePlugin({ name: 'faulty' }).plugin }
		Object.defineProperty(faulty, 'boot', {
			configurable: true,
			enumerable: true,
			get: () => {
				throw failure
			},
		})
		const registry = new VeneerRegistry(document)
		try {
			expect(() => new Veneer(root, { plugins: [first.plugin, faulty] })).toThrow(failure)
			expect(await readDragListeners(button)).toEqual(before)
			expect(registry.component(first.plugin, button)).toBeUndefined()
			const retry = new Veneer(root, { plugins: [first.plugin] })
			try {
				expect(retry.destroyed).toBe(false)
				expect(registry.component(first.plugin, button)).toBeDefined()
			} finally {
				retry.destroy()
			}
			expect(await readDragListeners(button)).toEqual(before)
		} finally {
			createVeneer(root).destroy()
			root.remove()
		}
	})
	it('removes the first capture listener when the document refuses the second listener, and routes one time for a later scope', () => {
		const subdocument = document.implementation.createHTMLDocument('rollback')
		const button = subdocument.body.appendChild(subdocument.createElement('button'))
		button.setAttribute('data-notice', '')
		const failure = new Error('Second listener refused')
		const added = createRecorder<readonly [string, EventListenerOrEventListenerObject, unknown]>()
		const removed = createRecorder<readonly [string, EventListenerOrEventListenerObject, unknown]>()
		Object.defineProperty(subdocument, 'addEventListener', {
			configurable: true,
			value: (
				type: string,
				listener: EventListenerOrEventListenerObject,
				options?: boolean | AddEventListenerOptions,
			) => {
				if (type === 'keydown') throw failure
				added.handler(type, listener, options)
				Document.prototype.addEventListener.call(subdocument, type, listener, options)
			},
		})
		Object.defineProperty(subdocument, 'removeEventListener', {
			configurable: true,
			value: (
				type: string,
				listener: EventListenerOrEventListenerObject,
				options?: boolean | EventListenerOptions,
			) => {
				removed.handler(type, listener, options)
				Document.prototype.removeEventListener.call(subdocument, type, listener, options)
			},
		})
		const first = buildEnginePlugin({
			routes: [
				{ event: 'click', selector: '[data-notice]' },
				{ event: 'keydown', selector: '[data-notice]' },
			],
		})
		const routed = createRecorder<readonly [Element]>()
		const second = buildEnginePlugin({
			routes: [
				{
					event: 'click',
					selector: '[data-notice]',
					execute: (_component, { trigger }) => routed.handler(trigger),
				},
			],
		})
		try {
			expect(() => new Veneer(subdocument, { plugins: [first.plugin] })).toThrow(failure)
			expect(added.count).toBe(1)
			expect(removed.calls).toStrictEqual(added.calls)
			Reflect.deleteProperty(subdocument, 'addEventListener')
			Reflect.deleteProperty(subdocument, 'removeEventListener')
			const later = new Veneer(subdocument, { plugins: [second.plugin] })
			try {
				button.click()
				expect(routed.calls).toStrictEqual([[button]])
			} finally {
				later.destroy()
			}
		} finally {
			Reflect.deleteProperty(subdocument, 'addEventListener')
			Reflect.deleteProperty(subdocument, 'removeEventListener')
		}
	})
})

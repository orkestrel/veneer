import type { BootstrapButtonInterface, ComponentContext } from '@src/browser'
import { isObject } from '@orkestrel/contract'
import * as browser from '@src/browser'
import {
	BootstrapAlert,
	BootstrapButton,
	BootstrapCarousel,
	BootstrapCollapse,
	BootstrapDropdown,
	BootstrapModal,
	BootstrapOffcanvas,
	BootstrapPopover,
	BootstrapScrollspy,
	BootstrapTab,
	BootstrapToast,
	BootstrapTooltip,
	VeneerRegistry,
	buildPlugin,
	createBootstrapAlert,
	createBootstrapButton,
	createBootstrapButtonPlugin,
	createBootstrapCarousel,
	createBootstrapCollapse,
	createBootstrapDropdown,
	createBootstrapModal,
	createBootstrapOffcanvas,
	createBootstrapPlugins,
	createBootstrapPopover,
	createBootstrapScrollspy,
	createBootstrapTab,
	createBootstrapToast,
	createBootstrapToastPlugin,
	createBootstrapTooltip,
	createBootstrapTooltipPlugin,
} from '@src/browser'
import { createRecorder, requireValue } from '@orkestrel/test'
import { build, render, sendProtocol } from '@orkestrel/test/browser'
import { createOracle, readInstanceAnswer, readInstanceCalls } from '../../setupBrowser.js'
import { describe, expect, it } from 'vitest'

const INSTANCE_CASES = [
	{ name: 'Alert', create: createBootstrapAlert, plugin: BootstrapAlert },
	{ name: 'Button', create: createBootstrapButton, plugin: BootstrapButton },
	{ name: 'Carousel', create: createBootstrapCarousel, plugin: BootstrapCarousel },
	{ name: 'Collapse', create: createBootstrapCollapse, plugin: BootstrapCollapse },
	{ name: 'Dropdown', create: createBootstrapDropdown, plugin: BootstrapDropdown },
	{ name: 'Modal', create: createBootstrapModal, plugin: BootstrapModal },
	{ name: 'Offcanvas', create: createBootstrapOffcanvas, plugin: BootstrapOffcanvas },
	{ name: 'Popover', create: createBootstrapPopover, plugin: BootstrapPopover },
	{ name: 'Scrollspy', create: createBootstrapScrollspy, plugin: BootstrapScrollspy },
	{ name: 'Tab', create: createBootstrapTab, plugin: BootstrapTab },
	{ name: 'Toast', create: createBootstrapToast, plugin: BootstrapToast },
	{ name: 'Tooltip', create: createBootstrapTooltip, plugin: BootstrapTooltip },
] as const

const INSTANCE_MARKUP =
	'<ul class="nav" role="tablist"><li><button id="berth" type="button" class="nav-link" data-bs-toggle="dropdown">Berth</button><div class="dropdown-menu"></div></li></ul>'

describe('instance lookups', () => {
	it.each(INSTANCE_CASES)('finds and creates the live $name of a host', ({ create, plugin }) => {
		const root = render(INSTANCE_MARKUP)
		const host = requireValue(root.querySelector('button'))
		try {
			expect(plugin.getInstance(host)).toBeNull()
			expect(plugin.getInstance('#berth')).toBeNull()
			const created = plugin.getOrCreateInstance('#berth')
			expect(created.element).toBe(host)
			expect(plugin.getInstance(host)).toBe(created)
			expect(plugin.getOrCreateInstance(host, {})).toBe(created)
			expect(create(host)).toBe(created)
			created.dispose()
			expect(plugin.getInstance('#berth')).toBeNull()
			const factory = create(host)
			expect(plugin.getInstance('#berth')).toBe(factory)
			factory.dispose()
		} finally {
			root.remove()
		}
	})
	it('gives getInstance and getOrCreateInstance to each Bootstrap class alone', () => {
		const classes = Object.entries(browser).filter(([name]) =>
			/^(?:Bootstrap|Veneer)[A-Z]\w+$/u.test(name),
		)
		const holders = classes.flatMap(([name, value]) =>
			typeof value === 'function' && ('getInstance' in value || 'getOrCreateInstance' in value)
				? [name]
				: [],
		)
		expect(classes.length).toBeGreaterThan(holders.length)
		expect(holders.toSorted()).toStrictEqual(
			createBootstrapPlugins()
				.map(({ name }) => `Bootstrap${name.charAt(0).toUpperCase()}${name.slice(1)}`)
				.toSorted(),
		)
	})
	it('answers null or refuses where no HTML element matches', () => {
		const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
		for (const element of ['#absent', icon]) {
			expect(BootstrapButton.getInstance(element)).toBeNull()
			expect(() => BootstrapButton.getOrCreateInstance(element)).toThrow(
				expect.objectContaining({ code: 'COMPONENT_ELEMENT' }),
			)
		}
		expect(() => BootstrapButton.getInstance('#')).toThrow(DOMException)
	})
	it.each([
		{ input: '#berth', id: 'berth' },
		{ input: '.berth', id: 'berth' },
		{ input: '#7/berth', id: '7/berth' },
	])('answers for the selector $input as Bootstrap does', async ({ input, id }) => {
		const root = render(`<button id="${id}" class="berth">Berth</button>`)
		const oracle = await createOracle({ plugin: 'Button', markup: root.innerHTML })
		const bootstrap: unknown = Reflect.get(oracle.window, 'bootstrap')
		try {
			const expected = readInstanceCalls(
				isObject(bootstrap) ? Reflect.get(bootstrap, 'Button') : undefined,
				requireValue(oracle.root.querySelector('button')),
				input,
			)
			const actual = readInstanceCalls(
				BootstrapButton,
				requireValue(root.querySelector('button')),
				input,
			)
			expect(actual).toEqual(expected)
			expect(Object.values(expected)).not.toContain(false)
		} finally {
			oracle.destroy()
			root.remove()
		}
	})
	it('throws where Bootstrap creates without an HTML host, and answers as it does otherwise', async () => {
		const root = render('<button>Berth</button><svg></svg>')
		const oracle = await createOracle({ plugin: 'Button', markup: root.innerHTML })
		const bootstrap: unknown = Reflect.get(oracle.window, 'bootstrap')
		const other = document.implementation.createHTMLDocument()
		try {
			const [expected, actual] = [
				{
					plugin: isObject(bootstrap) ? Reflect.get(bootstrap, 'Button') : undefined,
					container: oracle.root,
				},
				{ plugin: BootstrapButton, container: root },
			].map(({ plugin, container }) =>
				[
					'',
					null,
					'#absent',
					'#',
					container.querySelector('svg'),
					other.body.appendChild(other.createElement('button')),
				].map((input) => [
					readInstanceAnswer(plugin, 'getInstance', input),
					readInstanceAnswer(plugin, 'getOrCreateInstance', input),
				]),
			)
			expect(expected).toEqual([
				['null', 'hollow'],
				['null', 'hollow'],
				['null', 'hollow'],
				['error', 'error'],
				['null', 'component'],
				['null', 'component'],
			])
			expect(actual).toEqual([
				['null', 'error'],
				['null', 'error'],
				['null', 'error'],
				['error', 'error'],
				['null', 'error'],
				['null', 'component'],
			])
		} finally {
			oracle.destroy()
			root.remove()
		}
	})
	it('keeps the options of a live component and marks explicit ones as configured', () => {
		const host = build('button')
		const toggles = createRecorder<readonly [Event]>()
		const ignored = createRecorder<readonly [Event]>()
		const button = BootstrapButton.getOrCreateInstance(host, { on: { toggle: toggles.handler } })
		try {
			expect(BootstrapButton.getOrCreateInstance(host, { on: { toggle: ignored.handler } })).toBe(
				button,
			)
			expect(createBootstrapButton(host, { on: { toggle: ignored.handler } })).toBe(button)
			button.toggle()
			expect([toggles.count, ignored.count]).toStrictEqual([1, 0])
		} finally {
			button.dispose()
		}
	})
	it('answers for a host that moved to another document, and refuses a second component there', () => {
		const host = build('button')
		const plugin = createBootstrapButtonPlugin()
		const other = document.implementation.createHTMLDocument()
		const button = createBootstrapButton(host)
		try {
			other.body.append(host)
			expect(new VeneerRegistry(document).component(plugin, host)).toBe(button)
			expect(new VeneerRegistry(other).component(plugin, host)).toBe(button)
			expect(BootstrapButton.getInstance(host)).toBe(button)
			expect(createBootstrapButton(host)).toBe(button)
			expect(() => new BootstrapButton(host, new VeneerRegistry(other).context(plugin))).toThrow(
				expect.objectContaining({ code: 'REGISTRY_CONFLICT' }),
			)
		} finally {
			button.dispose()
		}
		expect(new VeneerRegistry(other).component(plugin, host)).toBeUndefined()
	})
})

describe('document component contexts', () => {
	it('refuses cross-document registration before changing either document registry', () => {
		const foreign = document.implementation.createHTMLDocument()
		const host = foreign.createElement('button')
		const plugin = createBootstrapButtonPlugin()
		const registry = new VeneerRegistry(document)
		const owner = new VeneerRegistry(foreign)
		const button = new BootstrapButton(host, owner.context(plugin))
		try {
			expect(() => registry.context(plugin).own(button)).toThrow(
				expect.objectContaining({ code: 'REGISTRY_COMPONENT' }),
			)
			expect(registry.component(plugin, host)).toBeUndefined()
			expect(owner.component(plugin, host)).toBe(button)
			expect(button.isDisposed()).toBe(false)
		} finally {
			registry.context(plugin).release(button)
			button.dispose()
		}
	})
	it('admits peers only from the registry document', () => {
		const context = new VeneerRegistry(document).context(createBootstrapButtonPlugin())
		expect(context.admits(document.createElement('div'))).toBe(true)
		expect(context.admits(document.implementation.createHTMLDocument().createElement('div'))).toBe(
			false,
		)
	})
	it('refuses foreign components and null before reading them', () => {
		const host = build('button')
		const alert = createBootstrapAlert(host)
		const context = new VeneerRegistry(document).context(createBootstrapButtonPlugin())
		try {
			expect(() => Reflect.apply(context.own, context, [alert])).toThrow(
				expect.objectContaining({ code: 'REGISTRY_COMPONENT' }),
			)
			expect(() => Reflect.apply(context.own, context, [null])).toThrow(
				expect.objectContaining({ code: 'REGISTRY_COMPONENT' }),
			)
			// The host of another document is as foreign as the engine of another family.
			const outside = document.implementation.createHTMLDocument().createElement('button')
			expect(() => new BootstrapButton(outside, context)).toThrow(
				expect.objectContaining({ code: 'REGISTRY_COMPONENT' }),
			)
			expect(context.component(host)).toBeUndefined()
			expect(alert.isDisposed()).toBe(false)
			const button = createBootstrapButton(host)
			expect(context.component(host)).toBe(button)
			button.dispose()
		} finally {
			alert.dispose()
		}
	})
	it('refuses a popover in a tooltip context', () => {
		const host = build('button')
		const popover = createBootstrapPopover(host)
		const context = new VeneerRegistry(document).context(createBootstrapTooltipPlugin())
		try {
			expect(() => Reflect.apply(context.own, context, [popover])).toThrow(
				expect.objectContaining({ code: 'REGISTRY_COMPONENT' }),
			)
			expect(context.component(host)).toBeUndefined()
		} finally {
			popover.dispose()
		}
	})
	it('shares lookup by name and host and narrows it through the guard', () => {
		const host = build('button')
		const plugin = createBootstrapButtonPlugin()
		const context = new VeneerRegistry(document).context(plugin)
		const button = new BootstrapButton(host, context)
		try {
			expect(Object.isFrozen(context)).toBe(true)
			expect(new VeneerRegistry(document).component(createBootstrapButtonPlugin(), host)).toBe(
				button,
			)
			const other = buildPlugin({
				name: 'button',
				is: createBootstrapToastPlugin().is,
				create: (element, supplied) => new BootstrapToast(element, supplied),
			})
			expect(new VeneerRegistry(document).component(other, host)).toBeUndefined()
		} finally {
			button.dispose()
		}
	})
	it('refuses another live component on a held host', () => {
		const host = build('button')
		const plugin = createBootstrapButtonPlugin()
		const registry = new VeneerRegistry(document)
		const context = registry.context(plugin)
		const button = new BootstrapButton(host, context)
		try {
			expect(() => new BootstrapButton(host, context)).toThrow(
				expect.objectContaining({ code: 'REGISTRY_CONFLICT' }),
			)
			expect(() => plugin.create(host, registry)).toThrow(
				expect.objectContaining({ code: 'REGISTRY_CONFLICT' }),
			)
			expect(context.component(host)).toBe(button)
		} finally {
			button.dispose()
		}
	})
	it('leaves a replacement entry alone when releasing the earlier component', () => {
		const host = build('button')
		const context = new VeneerRegistry(document).context(createBootstrapButtonPlugin())
		const first = new BootstrapButton(host, context)
		first.dispose()
		const second = new BootstrapButton(host, context)
		try {
			context.release(first)
			expect(context.component(host)).toBe(second)
		} finally {
			second.dispose()
		}
		expect(context.component(host)).toBeUndefined()
	})
	it('lets the host of a live component be collected after the page drops it', async () => {
		const kept = build('button')
		const component = createBootstrapButton(kept)
		const dropped = Array.from({ length: 3 }, () => {
			const host = build('button')
			document.body.append(host)
			createBootstrapButton(host, { on: { toggle: () => host.remove() } })
			host.remove()
			return new WeakRef(host)
		})
		const held = new WeakRef(kept)
		try {
			await sendProtocol('HeapProfiler.collectGarbage')
			expect(dropped.map((host) => host.deref())).toEqual([undefined, undefined, undefined])
			expect(held.deref()).toBe(kept)
			expect(createBootstrapButton(kept)).toBe(component)
		} finally {
			component.dispose()
		}
	})
	it.each([
		{
			door: 'resolve',
			open: (
				host: HTMLElement,
				create: (context: ComponentContext<BootstrapButtonInterface>) => BootstrapButton,
			) =>
				VeneerRegistry.resolve(createBootstrapButtonPlugin(), host, {}, (_host, context) =>
					create(context),
				),
		},
		{
			door: 'settle',
			open: (
				host: HTMLElement,
				create: (context: ComponentContext<BootstrapButtonInterface>) => BootstrapButton,
			) => new VeneerRegistry(document).settle(createBootstrapButtonPlugin(), host, {}, create),
		},
	])('leaves no component of a build that fails in $door, and builds afterward', ({ open }) => {
		const host = build('button')
		const plugin = createBootstrapButtonPlugin()
		const registry = new VeneerRegistry(document)
		const failure = new Error('Build refused')
		const built = createRecorder<readonly [BootstrapButton]>()
		expect(() =>
			open(host, (context) => {
				built.handler(new BootstrapButton(host, context))
				throw failure
			}),
		).toThrow(failure)
		expect(built.calls.map(([component]) => component.isDisposed())).toEqual([true])
		expect(registry.component(plugin, host)).toBeUndefined()
		const component = open(host, (context) => new BootstrapButton(host, context))
		expect(registry.component(plugin, host)).toBe(component)
		component.dispose()
	})
	it('answers null after a constructor that throws past its registration', () => {
		const host = build('div')
		expect(() =>
			BootstrapScrollspy.getOrCreateInstance(host, { rootMargin: 'a wide margin' }),
		).toThrow('rootMargin')
		expect(BootstrapScrollspy.getInstance(host)).toBeNull()
		const spy = createBootstrapScrollspy(host, { rootMargin: '0px' })
		expect(BootstrapScrollspy.getInstance(host)).toBe(spy)
		spy.dispose()
	})
	it('leaves the component that a refused build meets on the host', () => {
		const host = build('button')
		const plugin = createBootstrapButtonPlugin()
		const registry = new VeneerRegistry(document)
		const met = createRecorder<readonly [BootstrapButtonInterface]>()
		expect(() =>
			registry.settle(plugin, host, {}, (context) => {
				met.handler(createBootstrapButton(host))
				return new BootstrapButton(host, context)
			}),
		).toThrow(expect.objectContaining({ code: 'REGISTRY_CONFLICT' }))
		const incumbent = requireValue(met.calls[0]?.[0])
		expect(incumbent.isDisposed()).toBe(false)
		expect(registry.component(plugin, host)).toBe(incumbent)
		incumbent.dispose()
	})
	it('settles retained, configured, replaced, and destroyed lifetimes', () => {
		const host = build('button')
		const registry = new VeneerRegistry(document)
		const plugin = createBootstrapButtonPlugin()
		const first = registry.settle(plugin, host, {}, (context) => new BootstrapButton(host, context))
		try {
			expect(
				registry.settle(plugin, host, {}, () => {
					throw new Error('retained')
				}),
			).toBe(first)
			const configured = registry.settle(
				plugin,
				host,
				{ on: {} },
				(context) => new BootstrapButton(host, context),
			)
			expect(first.isDisposed()).toBe(true)
			expect(configured).not.toBe(first)
			expect(
				registry.settle(plugin, host, { on: {} }, () => {
					throw new Error('configured')
				}),
			).toBe(configured)
			configured.dispose()
			const replacement = registry.settle(
				plugin,
				host,
				{},
				(context) => new BootstrapButton(host, context),
			)
			expect(replacement).not.toBe(configured)
			expect(replacement.isDisposed()).toBe(false)
		} finally {
			registry.component(plugin, host)?.dispose()
		}
	})
})

import {
	BootstrapAlert,
	BootstrapButton,
	BootstrapCarousel,
	BootstrapCollapse,
	BootstrapDropdown,
	BootstrapModal,
	BootstrapOffcanvas,
	BootstrapScrollspy,
	BootstrapTab,
	BootstrapToast,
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
	createBootstrapPopover,
	createBootstrapScrollspy,
	createBootstrapTab,
	createBootstrapToast,
	createBootstrapToastPlugin,
	createBootstrapTooltipPlugin,
} from '@src/browser'
import { createRecorder, requireValue } from '@orkestrel/test'
import { build, render, sendProtocol } from '@orkestrel/test/browser'
import { describe, expect, it } from 'vitest'

const INSTANCE_CASES = [
	{ name: 'Alert', create: createBootstrapAlert, plugin: BootstrapAlert },
	{ name: 'Button', create: createBootstrapButton, plugin: BootstrapButton },
	{ name: 'Carousel', create: createBootstrapCarousel, plugin: BootstrapCarousel },
	{ name: 'Collapse', create: createBootstrapCollapse, plugin: BootstrapCollapse },
	{ name: 'Dropdown', create: createBootstrapDropdown, plugin: BootstrapDropdown },
	{ name: 'Modal', create: createBootstrapModal, plugin: BootstrapModal },
	{ name: 'Offcanvas', create: createBootstrapOffcanvas, plugin: BootstrapOffcanvas },
	{ name: 'Scrollspy', create: createBootstrapScrollspy, plugin: BootstrapScrollspy },
	{ name: 'Tab', create: createBootstrapTab, plugin: BootstrapTab },
	{ name: 'Toast', create: createBootstrapToast, plugin: BootstrapToast },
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
		const context = new VeneerRegistry(document).context(createBootstrapButtonPlugin())
		const button = new BootstrapButton(host, context)
		try {
			expect(() => new BootstrapButton(host, context)).toThrow(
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

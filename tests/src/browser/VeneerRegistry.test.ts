import {
	BootstrapButton,
	createBootstrapAlert,
	createBootstrapButton,
	createBootstrapPopover,
	createBootstrapTooltipPlugin,
	BootstrapToast,
	VeneerRegistry,
	buildPlugin,
	createBootstrapButtonPlugin,
	createBootstrapToastPlugin,
} from '@src/browser'
import { build, sendProtocol } from '@orkestrel/test/browser'
import { describe, expect, it } from 'vitest'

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
			expect(button.destroyed).toBe(false)
		} finally {
			registry.context(plugin).release(button)
			button.destroy()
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
			expect(alert.destroyed).toBe(false)
			const button = createBootstrapButton(host)
			expect(context.component(host)).toBe(button)
			button.destroy()
		} finally {
			alert.destroy()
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
			popover.destroy()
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
			button.destroy()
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
			button.destroy()
		}
	})
	it('leaves a replacement entry alone when releasing the earlier component', () => {
		const host = build('button')
		const context = new VeneerRegistry(document).context(createBootstrapButtonPlugin())
		const first = new BootstrapButton(host, context)
		first.destroy()
		const second = new BootstrapButton(host, context)
		try {
			context.release(first)
			expect(context.component(host)).toBe(second)
		} finally {
			second.destroy()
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
			component.destroy()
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
			expect(first.destroyed).toBe(true)
			expect(configured).not.toBe(first)
			expect(
				registry.settle(plugin, host, { on: {} }, () => {
					throw new Error('configured')
				}),
			).toBe(configured)
			configured.destroy()
			const replacement = registry.settle(
				plugin,
				host,
				{},
				(context) => new BootstrapButton(host, context),
			)
			expect(replacement).not.toBe(configured)
			expect(replacement.destroyed).toBe(false)
		} finally {
			registry.component(plugin, host)?.destroy()
		}
	})
})

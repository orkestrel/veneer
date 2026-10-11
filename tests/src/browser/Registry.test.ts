import {
	Button,
	createAlert,
	createButton,
	createPopover,
	createTooltipPlugin,
	Toast,
	Registry,
	buildPlugin,
	createButtonPlugin,
	createToastPlugin,
} from '@src/browser'
import { build } from '@orkestrel/test/browser'
import { describe, expect, it } from 'vitest'

describe('document component contexts', () => {
	it('admits peers only from the registry document', () => {
		const context = new Registry(document).context(createButtonPlugin())
		expect(context.admits(document.createElement('div'))).toBe(true)
		expect(context.admits(document.implementation.createHTMLDocument().createElement('div'))).toBe(
			false,
		)
	})
	it('refuses foreign components and null before reading them', () => {
		const host = build('button')
		const alert = createAlert(host)
		const context = new Registry(document).context(createButtonPlugin())
		try {
			expect(() => Reflect.apply(context.own, context, [alert])).toThrow(
				expect.objectContaining({ code: 'REGISTRY_COMPONENT' }),
			)
			expect(() => Reflect.apply(context.own, context, [null])).toThrow(
				expect.objectContaining({ code: 'REGISTRY_COMPONENT' }),
			)
			expect(context.component(host)).toBeUndefined()
			expect(alert.destroyed).toBe(false)
			const button = createButton(host)
			expect(context.component(host)).toBe(button)
			button.destroy()
		} finally {
			alert.destroy()
		}
	})
	it('refuses a popover in a tooltip context', () => {
		const host = build('button')
		const popover = createPopover(host)
		const context = new Registry(document).context(createTooltipPlugin())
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
		const plugin = createButtonPlugin()
		const context = new Registry(document).context(plugin)
		const button = new Button(host, context)
		try {
			expect(Object.isFrozen(context)).toBe(true)
			expect(new Registry(document).component(createButtonPlugin(), host)).toBe(button)
			const other = buildPlugin({
				name: 'button',
				is: createToastPlugin().is,
				create: (element, supplied) => new Toast(element, supplied),
			})
			expect(new Registry(document).component(other, host)).toBeUndefined()
		} finally {
			button.destroy()
		}
	})
	it('refuses another live component on a held host', () => {
		const host = build('button')
		const context = new Registry(document).context(createButtonPlugin())
		const button = new Button(host, context)
		try {
			expect(() => new Button(host, context)).toThrow(
				expect.objectContaining({ code: 'REGISTRY_CONFLICT' }),
			)
			expect(context.component(host)).toBe(button)
		} finally {
			button.destroy()
		}
	})
	it('leaves a replacement entry alone when releasing the earlier component', () => {
		const host = build('button')
		const context = new Registry(document).context(createButtonPlugin())
		const first = new Button(host, context)
		first.destroy()
		const second = new Button(host, context)
		try {
			context.release(first)
			expect(context.component(host)).toBe(second)
		} finally {
			second.destroy()
		}
		expect(context.component(host)).toBeUndefined()
	})
	it('settles retained, configured, replaced, and destroyed lifetimes', () => {
		const host = build('button')
		const registry = new Registry(document)
		const plugin = createButtonPlugin()
		const first = registry.settle(plugin, host, {}, (context) => new Button(host, context))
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
				(context) => new Button(host, context),
			)
			expect(first.destroyed).toBe(true)
			expect(configured).not.toBe(first)
			expect(
				registry.settle(plugin, host, { on: {} }, () => {
					throw new Error('configured')
				}),
			).toBe(configured)
			configured.destroy()
			const replacement = registry.settle(plugin, host, {}, (context) => new Button(host, context))
			expect(replacement).not.toBe(configured)
			expect(replacement.destroyed).toBe(false)
		} finally {
			registry.component(plugin, host)?.destroy()
		}
	})
})

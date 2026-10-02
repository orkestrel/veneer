import {
	Alert,
	Button,
	Registry,
	createAlertPlugin,
	createBootstrapPlugins,
	createButtonPlugin,
} from '@src/browser'
import { build } from '@orkestrel/test/browser'
import { describe, expect, it } from 'vitest'

describe('plugin factories', () => {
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

import { requireValue, waitForDelay } from '@orkestrel/test'
import { render } from '@orkestrel/test/browser'
import { createBootstrapPlugins, createSentinelPlugin, createVeneer, Registry } from '@src/browser'
import { userEvent } from 'vitest/browser'
import { expect, it } from 'vitest'

it('boots marked forms only and discovers inserted hosts on interaction', async () => {
	const root = render(
		'<form data-vn-sentinel><input name="title" value="Dispatch"></form><form><input name="other"></form>',
	)
	document.body.append(root)
	const plugin = createSentinelPlugin()
	const registry = new Registry(document)
	const host = requireValue(root.querySelector('form'))
	const plain = requireValue(root.querySelector<HTMLFormElement>('form:not([data-vn-sentinel])'))
	const scope = createVeneer(root, { plugins: [plugin] })
	try {
		expect(registry.component(plugin, host)?.dirty).toBe(false)
		expect(registry.component(plugin, plain)).toBeUndefined()
		const added = document.createElement('form')
		added.setAttribute('data-vn-sentinel', '')
		const input = document.createElement('input')
		input.name = 'destination'
		added.append(input)
		root.append(added)
		await waitForDelay()
		expect(registry.component(plugin, added)).toBeUndefined()
		await userEvent.type(input, 'Oslo')
		expect(registry.component(plugin, added)?.dirty).toBe(true)
		scope.destroy()
		expect(registry.component(plugin, host)).toBeUndefined()
		expect(registry.component(plugin, added)).toBeUndefined()
		const event = new Event('beforeunload', { cancelable: true })
		window.dispatchEvent(event)
		expect(event.defaultPrevented).toBe(false)
	} finally {
		scope.destroy()
		root.remove()
	}
})

it('keeps bootstrap-only and nested blank scopes unguarded', async () => {
	const root = render('<div><form data-vn-sentinel><input name="title"></form></div>')
	document.body.append(root)
	const host = requireValue(root.querySelector('form'))
	const registry = new Registry(document)
	const plugin = createSentinelPlugin()
	const blank = createVeneer(root, { plugins: createBootstrapPlugins() })
	try {
		await userEvent.type(requireValue(host.querySelector('input')), 'Dispatch')
		expect(registry.component(plugin, host)).toBeUndefined()
		const event = new Event('beforeunload', { cancelable: true })
		window.dispatchEvent(event)
		expect(event.defaultPrevented).toBe(false)
		blank.destroy()
		const nested = createVeneer(requireValue(root.querySelector('div')))
		const scope = createVeneer(root, { plugins: [plugin] })
		try {
			await userEvent.type(requireValue(host.querySelector('input')), ' revised')
			expect(registry.component(plugin, host)).toBeUndefined()
		} finally {
			scope.destroy()
			nested.destroy()
		}
	} finally {
		blank.destroy()
		root.remove()
	}
})

it('skips a refused schema at boot and on interaction while binding other hosts', async () => {
	const root = render(
		'<form data-vn-sentinel></form><form data-vn-sentinel><input name="title" value="Dispatch"></form>',
	)
	document.body.append(root)
	const refused = requireValue(root.querySelector('form'))
	for (let index = 0; index < 513; index += 1) {
		const control = document.createElement('input')
		control.name = `field${index}`
		refused.append(control)
	}
	const accepted = requireValue(root.querySelector<HTMLFormElement>('form:last-child'))
	const plugin = createSentinelPlugin()
	const registry = new Registry(document)
	const scope = createVeneer(root, { plugins: [plugin] })
	try {
		expect(registry.component(plugin, refused)).toBeUndefined()
		expect(registry.component(plugin, accepted)?.dirty).toBe(false)
		await userEvent.type(requireValue(refused.querySelector('input')), 'ignored')
		expect(registry.component(plugin, refused)).toBeUndefined()
		await userEvent.type(requireValue(accepted.querySelector('input')), 'tracked')
		expect(registry.component(plugin, accepted)?.dirty).toBe(true)
	} finally {
		scope.destroy()
		root.remove()
	}
})

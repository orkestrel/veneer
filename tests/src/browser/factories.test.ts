import {
	createButtonPlugin,
	createPopoverPlugin,
	createTooltipPlugin,
	createEngine,
	createModal,
	createOffcanvas,
	Button,
	Engine,
	Registry,
	buildPlugin,
	createBootstrapPlugins,
	createModalPlugin,
} from '@src/browser'
import { build } from '@orkestrel/test/browser'
import { createRecorder, waitForCondition } from '@orkestrel/test'
import { describe, expect, it } from 'vitest'

describe('engine boot factory', () => {
	it('executes the guide composition with individual plugins and a default-list replacement', () => {
		const root = document.createElement('section')
		const selected = createEngine(root, { plugins: [createButtonPlugin(), createModalPlugin()] })
		selected.destroy()
		const replacement = buildPlugin({
			name: 'button',
			is: createButtonPlugin().is,
			create: (element, context) => new Button(element, context),
			routes: [
				{
					event: 'click',
					selector: '[data-bs-toggle="button"]',
					prevent: () => true,
					execute: (component) => {
						component.toggle()
						component.element.dispatchEvent(new Event('selection-change'))
					},
				},
			],
		})
		const engine = createEngine(root, { plugins: [...createBootstrapPlugins(), replacement] })
		const button = build('button', { attributes: { 'data-bs-toggle': 'button' } })
		const events = createRecorder<readonly [Event]>()
		button.addEventListener('selection-change', events.handler)
		root.append(button)
		document.body.append(root)
		try {
			button.click()
			expect(events.count).toBe(1)
			expect(button.classList.contains('active')).toBe(true)
		} finally {
			engine.destroy()
			root.remove()
		}
	})
	it('creates a modal without booting markup or attaching document data API listeners', () => {
		const root = document.createElement('section')
		root.innerHTML =
			'<div class="modal"><div class="modal-dialog"></div></div><button data-bs-toggle="button">Toggle</button><button data-bs-toggle="tooltip" title="Hint">Hint</button>'
		document.body.append(root)
		const host = root.querySelector<HTMLElement>('.modal')
		const toggle = root.querySelector<HTMLElement>('[data-bs-toggle="button"]')
		const tip = root.querySelector<HTMLElement>('[data-bs-toggle="tooltip"]')
		if (!host || !toggle || !tip) throw new Error('Missing factory fixture')
		const modal = createModal(host)
		try {
			toggle.click()
			expect(toggle.classList.contains('active')).toBe(false)
			expect(tip.getAttribute('title')).toBe('Hint')
			expect(new Registry(document).component(createTooltipPlugin(), tip)).toBeUndefined()
		} finally {
			modal.destroy()
			root.remove()
		}
	})
	it('returns the default plugins in Bootstrap bundle order', () => {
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
	it('boots tips only when the explicit list includes their records', () => {
		const root = build('section')
		const tooltip = build('button', { attributes: { 'data-bs-toggle': 'tooltip', title: 'Hint' } })
		const popover = build('button', { attributes: { 'data-bs-toggle': 'popover', title: 'Help' } })
		root.append(tooltip, popover)
		document.body.append(root)
		const registry = new Registry(document)
		const without = createEngine(root, { plugins: [createButtonPlugin()] })
		try {
			expect(registry.component(createTooltipPlugin(), tooltip)).toBeUndefined()
			expect(registry.component(createPopoverPlugin(), popover)).toBeUndefined()
		} finally {
			without.destroy()
		}
		const withTips = createEngine(root, {
			plugins: [createButtonPlugin(), createTooltipPlugin(), createPopoverPlugin()],
		})
		try {
			expect(registry.component(createTooltipPlugin(), tooltip)).toBeDefined()
			expect(registry.component(createPopoverPlugin(), popover)).toBeDefined()
		} finally {
			withTips.destroy()
			root.remove()
		}
	})
	it('replaces a same-named plugin before a direct engine routes a click', () => {
		const host = build('button', { attributes: { 'data-bs-toggle': 'button' } })
		document.body.append(host)
		const clicks = createRecorder<readonly []>()
		const replacement = buildPlugin({
			name: 'button',
			is: createButtonPlugin().is,
			create: (element, context) => new Button(element, context),
			routes: [
				{ event: 'click', selector: '[data-bs-toggle="button"]', execute: () => clicks.handler() },
			],
		})
		const engine = new Engine(host, [...createBootstrapPlugins(), replacement])
		try {
			host.click()
			expect(clicks.count).toBe(1)
			expect(host.classList.contains('active')).toBe(false)
		} finally {
			engine.destroy()
			host.remove()
		}
	})
	it.each(['modal', 'offcanvas'] as const)(
		'owns the %s lifetime, merges typed leaves, and binds cancellable hooks',
		async (plugin) => {
			const element = build('div', {
				classes: plugin === 'modal' ? 'modal' : 'offcanvas offcanvas-start',
				attributes: { tabindex: '-1', 'data-bs-backdrop': 'true', 'data-bs-keyboard': 'false' },
			})
			element.innerHTML =
				plugin === 'modal'
					? '<div class="modal-dialog"><div class="modal-content"></div></div>'
					: ''
			const opener = build('button', { text: 'Open' })
			document.body.append(opener, element)
			const engine = createEngine(document)
			const factory = plugin === 'modal' ? createModal : createOffcanvas
			const open = createRecorder<readonly [Event]>()
			let veto = true
			const component = factory(element, {
				dismiss: { backdrop: false, escape: true },
				on: {
					show: (event) => {
						expect(event.relatedTarget).toBe(opener)
						expect(event.detail.related).toBe(opener)
					},
					open: open.handler,
					hide: (event) => {
						if (veto) event.preventDefault()
					},
				},
			})
			try {
				expect(factory(element)).toBe(component)
				expect(component.element).toBe(element)
				component.show(opener)
				component.show(opener)
				await waitForCondition('overlay shown', () => component.phase === 'shown')
				expect(component.visible).toBe(true)
				expect(open.count).toBe(1)
				expect(document.querySelector(`.${plugin}-backdrop`)).toBeNull()
				component.hide()
				expect(component.phase).toBe('shown')
				veto = false
				component.toggle()
				await waitForCondition('overlay hidden', () => component.phase === 'hidden')
				expect(component.visible).toBe(false)
				engine.destroy()
				expect(component.destroyed).toBe(false)
				component.destroy()
				expect(component.destroyed).toBe(true)
				component.show(opener)
				expect(open.count).toBe(1)
			} finally {
				component.destroy()
				engine.destroy()
				element.remove()
				opener.remove()
				document.body.classList.remove('modal-open')
			}
		},
	)

	it('returns one scope per root and replaces a destroyed scope', () => {
		const root = build('section')
		const first = createEngine(root)
		const outside = createEngine(build('section'))
		try {
			expect(createEngine(root)).toBe(first)
			expect(outside).not.toBe(first)
			expect(first.root).toBe(root)
		} finally {
			first.destroy()
			outside.destroy()
		}
		expect(first.destroyed).toBe(true)
		const second = createEngine(root)
		try {
			expect(second).not.toBe(first)
		} finally {
			second.destroy()
		}
	})
})

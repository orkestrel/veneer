import { requireValue, waitForEvent } from '@orkestrel/test'
import { build, createPointerEvent } from '@orkestrel/test/browser'
import { Engine } from '../../../src/browser/Engine.js'
import { ENGINE_ROUTES } from '../../../src/browser/constants.js'
import {
	buildAlert,
	buildComponentLifetime,
	buildEngineAdapter,
	createKeyboardEvent,
} from '../../setupBrowser.js'
import { describe, expect, it } from 'vitest'

describe('engine registry and routing', () => {
	it('keys by host and plugin across scopes and destroys only owned instances', () => {
		const outer = build('section')
		const inner = build('section')
		outer.append(inner)
		document.body.append(outer)
		const first = Engine.resolve(outer)
		const second = Engine.resolve(inner)
		const alert = buildComponentLifetime(inner)
		const toast = buildComponentLifetime(inner)
		try {
			expect(first.own('alert', alert)).toBe(alert)
			expect(second.own('toast', toast)).toBe(toast)
			expect(second.component(inner, 'alert')).toBe(alert)
			expect(second.own('alert', toast)).toBe(alert)
			first.destroy()
			expect(alert.destroyed).toBe(true)
			expect(toast.destroyed).toBe(false)
			expect(second.component(inner, 'alert')).toBeUndefined()
			expect(second.component(inner, 'toast')).toBe(toast)
		} finally {
			first.destroy()
			second.destroy()
			outer.remove()
		}
		expect(toast.destroyed).toBe(true)
	})
	it('selects the nearest scope in capture phase and ignores absent factories and outside routes', () => {
		const root = build('section')
		const inner = build('section')
		const button = build('button', { attributes: { 'data-bs-toggle': 'button' } })
		const child = build('span')
		button.append(child)
		inner.append(button)
		root.append(inner)
		document.body.append(root)
		const outer = Engine.resolve(root)
		const nested = Engine.resolve(inner)
		const fixture = buildEngineAdapter()
		const remove = Engine.install('button', fixture.adapter)
		try {
			button.addEventListener('click', (event) => event.stopPropagation())
			child.dispatchEvent(createPointerEvent('click'))
			child.dispatchEvent(createPointerEvent('click'))
			expect(fixture.creations.count).toBe(1)
			expect(fixture.creations.calls[0]?.[1]).toBe(nested)
			expect(fixture.dispatches.count).toBe(2)
			root.dispatchEvent(createPointerEvent('click'))
			expect(fixture.dispatches.count).toBe(2)
			button.dataset.bsToggle = 'modal'
			button.dispatchEvent(createPointerEvent('click'))
			expect(fixture.dispatches.count).toBe(2)
			nested.destroy()
			button.dataset.bsToggle = 'button'
			button.dispatchEvent(createPointerEvent('click'))
			expect(fixture.creations.calls.at(-1)?.[1]).toBe(outer)
		} finally {
			remove()
			nested.destroy()
			outer.destroy()
			root.remove()
		}
	})
	it('routes a click once when the owning dispatch removes the target synchronously', () => {
		const root = build('section')
		const fixture = buildAlert()
		root.append(fixture.element)
		document.body.append(root)
		const inner = Engine.resolve(root)
		const outer = Engine.resolve(document)
		const recorder = buildEngineAdapter()
		const remove = Engine.install('alert', {
			...recorder.adapter,
			dispatch(component, interaction) {
				recorder.adapter.dispatch(component, interaction)
				component.element.remove()
			},
		})
		try {
			const button = requireValue(fixture.element.querySelector('button'))
			button.dispatchEvent(createPointerEvent('click'))
			expect(recorder.dispatches.count).toBe(1)
			expect(recorder.creations.calls[0]?.[1]).toBe(inner)
			expect(fixture.element.isConnected).toBe(false)
		} finally {
			remove()
			inner.destroy()
			outer.destroy()
			root.remove()
		}
	})

	it('resolves a menu key to the enabled toggle by sibling order, never a disabled one', () => {
		const root = build('section')
		const parent = build('div', { classes: 'dropdown' })
		const disabled = build('button', {
			classes: 'disabled',
			attributes: { 'data-bs-toggle': 'dropdown', id: 'off' },
		})
		const menu = build('div', { classes: 'dropdown-menu' })
		const toggle = build('button', { attributes: { 'data-bs-toggle': 'dropdown', id: 'on' } })
		parent.append(disabled, menu, toggle)
		root.append(parent)
		document.body.append(root)
		const scope = Engine.resolve(root)
		const recorder = buildEngineAdapter()
		const remove = Engine.install('dropdown', recorder.adapter)
		try {
			menu.dispatchEvent(createKeyboardEvent('keydown', { key: 'Escape' }))
			expect(recorder.creations.calls.map(([element]) => element)).toEqual([toggle])
			toggle.remove()
			menu.dispatchEvent(createKeyboardEvent('keydown', { key: 'Escape' }))
			expect(recorder.creations.count).toBe(1)
		} finally {
			remove()
			scope.destroy()
			root.remove()
		}
	})

	it('clears every scope on a document click and resolves only the clearing scope', () => {
		const root = build('section')
		const inner = build('section')
		const toggle = build('button', { attributes: { 'data-bs-toggle': 'dropdown' } })
		const outside = build('button', { text: 'Elsewhere' })
		inner.append(toggle)
		root.append(inner)
		document.body.append(root, outside)
		const outer = Engine.resolve(root)
		const nested = Engine.resolve(inner)
		const recorder = buildEngineAdapter()
		const remove = Engine.install('dropdown', recorder.adapter)
		try {
			const component = nested.own('dropdown', buildComponentLifetime(toggle))
			outside.dispatchEvent(createPointerEvent('click'))
			const owners = recorder.clears.calls.map(([, owner]) => owner)
			expect(owners.map((owner) => owner.root)).toEqual(expect.arrayContaining([root, inner]))
			expect(owners).toHaveLength(2)
			const resolved = owners.map((owner) => owner.component(toggle, 'dropdown'))
			expect(resolved.filter((entry) => entry === component)).toHaveLength(1)
			expect(recorder.dispatches.count).toBe(0)
		} finally {
			remove()
			nested.destroy()
			outer.destroy()
			root.remove()
			outside.remove()
		}
	})

	it('routes a disabled trigger only where Bootstrap routes one', () => {
		const root = build('section')
		const panel = build('div', { classes: 'collapse', attributes: { id: 'panel' } })
		const alert = build('div', { classes: 'alert' })
		const opener = build('button', {
			classes: 'disabled',
			attributes: { 'data-bs-toggle': 'collapse', 'data-bs-target': '#panel' },
		})
		const closer = build('button', {
			classes: 'disabled',
			attributes: { 'data-bs-dismiss': 'alert' },
		})
		alert.append(closer)
		root.append(panel, alert, opener)
		document.body.append(root)
		const scope = Engine.resolve(root)
		const disclosure = buildEngineAdapter()
		const dismissal = buildEngineAdapter()
		const removals = [
			Engine.install('collapse', disclosure.adapter),
			Engine.install('alert', dismissal.adapter),
		]
		try {
			opener.dispatchEvent(createPointerEvent('click'))
			expect(disclosure.dispatches.count).toBe(1)
			closer.dispatchEvent(createPointerEvent('click'))
			expect(dismissal.dispatches.count).toBe(0)
		} finally {
			for (const remove of removals) remove()
			scope.destroy()
			root.remove()
		}
	})

	it('leaves a carousel control alone when its target lacks the carousel class', () => {
		const root = build('section')
		const plain = build('div', { attributes: { id: 'plain' } })
		const carousel = build('div', { classes: 'carousel', attributes: { id: 'deck' } })
		const stray = build('button', {
			attributes: { 'data-bs-slide': 'next', 'data-bs-target': '#plain' },
		})
		const control = build('button', {
			attributes: { 'data-bs-slide': 'next', 'data-bs-target': '#deck' },
		})
		root.append(plain, carousel, stray, control)
		document.body.append(root)
		const scope = Engine.resolve(root)
		const recorder = buildEngineAdapter()
		const remove = Engine.install('carousel', recorder.adapter)
		try {
			expect(stray.dispatchEvent(createPointerEvent('click'))).toBe(true)
			expect(recorder.dispatches.count).toBe(0)
			expect(control.dispatchEvent(createPointerEvent('click'))).toBe(false)
			expect(recorder.dispatches.count).toBe(1)
		} finally {
			remove()
			scope.destroy()
			root.remove()
		}
	})

	it('routes targets, dismiss ancestors, keys, and dropdown clear before toggling', () => {
		const root = build('section')
		const modal = build('div', { classes: 'modal', attributes: { id: 'engine-modal' } })
		const dismiss = build('a', { attributes: { 'data-bs-dismiss': 'modal', href: '#' } })
		modal.append(dismiss)
		const toggle = build('a', { attributes: { 'data-bs-toggle': 'modal', href: '#engine-modal' } })
		const dropdown = build('button', { attributes: { 'data-bs-toggle': 'dropdown' } })
		root.append(modal, toggle, dropdown)
		document.body.append(root)
		const scope = Engine.resolve(root)
		const fixture = buildEngineAdapter()
		const menus = buildEngineAdapter()
		const remove = Engine.install('modal', fixture.adapter)
		const removeMenu = Engine.install('dropdown', menus.adapter)
		try {
			const click = createPointerEvent('click')
			toggle.dispatchEvent(click)
			expect(click.defaultPrevented).toBe(true)
			dismiss.dispatchEvent(createPointerEvent('click'))
			expect(fixture.creations.calls[0]?.[0]).toBe(modal)
			expect(fixture.dispatches.calls.map(([, interaction]) => interaction.route.action)).toEqual([
				'toggle',
				'dismiss',
			])
			dropdown.dispatchEvent(createKeyboardEvent('keydown', { key: 'ArrowDown' }))
			dropdown.dispatchEvent(createKeyboardEvent('keyup', { key: 'Tab' }))
			expect(menus.dispatches.calls[0]?.[1].route.action).toBe('key')
			expect(menus.clears.count).toBe(3)
			dismiss.classList.add('disabled')
			dismiss.dispatchEvent(createPointerEvent('click'))
			expect(fixture.dispatches.count).toBe(2)
		} finally {
			remove()
			removeMenu()
			scope.destroy()
			root.remove()
		}
	})
	it('boots configured hosts and releases stale registrations safely', () => {
		const root = build('section')
		const tooltip = build('button', { attributes: { 'data-bs-toggle': 'tooltip' } })
		root.append(tooltip)
		document.body.append(root)
		const fixture = buildEngineAdapter()
		const remove = Engine.install('tooltip', fixture.adapter)
		const scope = Engine.resolve(root)
		try {
			expect(fixture.dispatches.calls[0]?.[1].route.action).toBe('load')
			const original = requireValue(scope.component(tooltip, 'tooltip'))
			original.destroy()
			expect(scope.component(tooltip, 'tooltip')).toBeUndefined()
			const replacement = buildComponentLifetime(tooltip)
			scope.own('tooltip', replacement)
			scope.release('tooltip', original)
			expect(scope.component(tooltip, 'tooltip')).toBe(replacement)
			expect(
				ENGINE_ROUTES.filter((route) => route.event === 'load').map((route) => route.plugin),
			).toEqual(['carousel', 'scrollspy', 'offcanvas', 'tab', 'tooltip', 'popover'])
		} finally {
			scope.destroy()
			remove()
			root.remove()
		}
	})
	it('defers initialization until a loading document emits load', async () => {
		const frame = build('iframe')
		document.body.append(frame)
		const root = requireValue(frame.contentDocument)
		root.open()
		root.write(
			'<!doctype html><html><body><button data-bs-toggle="tooltip">Tip</button></body></html>',
		)
		expect(root.readyState).toBe('loading')
		const fixture = buildEngineAdapter()
		const remove = Engine.install('tooltip', fixture.adapter)
		const scope = Engine.resolve(root)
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
			expect(fixture.creations.calls[0]?.[0].ownerDocument).toBe(root)
		} finally {
			scope.destroy()
			remove()
			frame.remove()
		}
	})
	it('aborts routing when teardown fails and survives reentrant scope destruction', () => {
		const root = build('div')
		const scope = Engine.resolve(root)
		const lifetime = buildComponentLifetime(root)
		scope.own('alert', {
			element: root,
			get destroyed() {
				return lifetime.destroyed
			},
			destroy() {
				lifetime.destroy()
				scope.destroy()
				throw new Error('Teardown boundary failure')
			},
		})
		expect(() => scope.destroy()).toThrow('Component teardown failed')
		expect(scope.destroyed).toBe(true)
		expect(lifetime.destroyed).toBe(true)
		expect(scope.component(root, 'alert')).toBeUndefined()
		expect(() => scope.destroy()).not.toThrow()
	})
})

import { createRecorder, requireValue, waitForDelay } from '@orkestrel/test'
import { createPointerEvent, waitForFrame } from '@orkestrel/test/browser'
import { describe, expect, it } from 'vitest'
import { Engine } from '../../../src/browser/Engine.js'
import { Tip } from '../../../src/browser/Tip.js'
import { createEngine, createTooltip } from '../../../src/browser/factories.js'
import { buildTooltip } from '../../setupBrowser.js'
import 'bootstrap/dist/css/bootstrap.css'

describe('Tip initialization', () => {
	it('replaces a markup lifetime at boot and keeps a configured factory lifetime', () => {
		const fixture = buildTooltip()
		document.body.append(fixture.element)
		const engine = createEngine(document)
		const owner = Engine.resolve(document)
		const boot = requireValue(owner.component(fixture.element, 'tooltip'))
		try {
			expect(createTooltip(fixture.element)).toBe(boot)
			const tip = createTooltip(fixture.element, { content: { title: 'Configured' } })
			expect(boot.destroyed).toBe(true)
			expect(tip).not.toBe(boot)
			expect(createTooltip(fixture.element)).toBe(tip)
			expect(createTooltip(fixture.element, { animation: true })).toBe(tip)
			tip.show()
			expect(tip.panel?.textContent).toBe('Configured')
		} finally {
			engine.destroy()
			fixture.element.remove()
		}
	})
	it('projects markup leaves and refuses the tooltip config and sanitizer attributes', () => {
		const fixture = buildTooltip()
		fixture.element.setAttribute('data-bs-config', '{"title":"Wrong","html":false}')
		fixture.element.setAttribute('data-bs-title', '<b>Safe</b><img onerror="unsafe()">')
		fixture.element.setAttribute('data-bs-html', 'true')
		fixture.element.setAttribute('data-bs-sanitize', 'false')
		fixture.element.setAttribute('data-bs-allow-list', '{"img":["onerror"]}')
		fixture.element.setAttribute('data-bs-placement', 'bottom')
		fixture.element.setAttribute('data-bs-custom-class', 'message')
		fixture.element.style.cssText = 'position:fixed;left:150px;top:150px'
		document.body.append(fixture.element)
		const tip = createTooltip(fixture.element, { position: { side: 'right' } })
		try {
			tip.show()
			expect(tip.panel?.querySelector('b')?.textContent).toBe('Safe')
			expect(tip.panel?.querySelector('[onerror]')).toBeNull()
			expect(tip.panel?.classList.contains('message')).toBe(true)
			expect(tip.placement).toBe('right')
			expect(tip.phase).toBe('shown')
		} finally {
			createEngine(document).destroy()
			fixture.element.remove()
		}
	})
	it('binds veto and lifecycle hooks, supports enable and write, and tears listeners down', async () => {
		const fixture = buildTooltip()
		document.body.append(fixture.element)
		const events = createRecorder<readonly [string]>()
		const tip = createTooltip(fixture.element, {
			on: {
				show: (event) => {
					events.handler(event.type)
					if (fixture.element.hasAttribute('data-veto')) event.preventDefault()
				},
				insert: (event) => events.handler(event.type),
				open: (event) => events.handler(event.type),
				hide: (event) => events.handler(event.type),
				close: (event) => events.handler(event.type),
			},
		})
		try {
			tip.disable()
			tip.show()
			tip.toggle()
			expect(tip.enabled).toBe(false)
			expect(events.count).toBe(0)
			tip.enable()
			fixture.element.setAttribute('data-veto', '')
			tip.show()
			expect(tip.panel).toBeUndefined()
			fixture.element.removeAttribute('data-veto')
			tip.show()
			const previous = requireValue(tip.panel)
			tip.write({ title: 'Updated' })
			expect(previous.isConnected).toBe(false)
			expect(tip.panel?.textContent).toBe('Updated')
			tip.update()
			await waitForFrame()
			tip.hide()
			expect(tip.phase).toBe('hidden')
			expect(fixture.element.hasAttribute('aria-describedby')).toBe(false)
			expect(events.calls.flat()).toEqual([
				'show.bs.tooltip',
				'show.bs.tooltip',
				'inserted.bs.tooltip',
				'shown.bs.tooltip',
				'show.bs.tooltip',
				'inserted.bs.tooltip',
				'shown.bs.tooltip',
				'hide.bs.tooltip',
				'hidden.bs.tooltip',
			])
			events.clear()
			tip.destroy()
			tip.enable()
			tip.disable()
			tip.toggle()
			tip.show()
			tip.hide()
			tip.update()
			tip.write({ title: 'After destruction' })
			fixture.element.dispatchEvent(new Event('show.bs.tooltip'))
			expect(events.count).toBe(0)
			expect(tip.destroyed).toBe(true)
			expect(tip.panel).toBeUndefined()
			expect(tip.placement).toBeUndefined()
		} finally {
			createEngine(document).destroy()
			fixture.element.remove()
		}
	})
	it.each(['delay', 'transition'])(
		'aborts pending %s and releases its generated panel',
		async (pending) => {
			const fixture = buildTooltip()
			document.body.append(fixture.element)
			const opened = createRecorder<readonly [Event]>()
			const tip = createTooltip(fixture.element, {
				animation: pending === 'transition',
				trigger: { hover: true },
				delay: { show: 30 },
				on: { open: opened.handler },
			})
			try {
				if (pending === 'delay') fixture.element.dispatchEvent(createPointerEvent('mouseover'))
				else tip.show()
				expect(tip.phase).toBe(pending === 'transition' ? 'showing' : 'hidden')
				expect(tip.panel?.isConnected).toBe(pending === 'transition' ? true : undefined)
				tip.destroy()
				fixture.element.dispatchEvent(createPointerEvent('mouseover'))
				await waitForDelay(200)
				expect(opened.count).toBe(0)
				expect(tip.panel).toBeUndefined()
				expect(Engine.resolve(document).component(fixture.element, 'tooltip')).toBeUndefined()
			} finally {
				createEngine(document).destroy()
				fixture.element.remove()
			}
		},
	)
	it('preserves a sanitizer replacement when the owner exists before construction', () => {
		const owner = Engine.resolve(document)
		const fixture = buildTooltip()
		document.body.append(fixture.element)
		const component = new Tip(
			fixture.element,
			owner,
			{
				content: { html: true },
				sanitize: {
					transform: (html) => (html.includes('tooltip-arrow') ? html : '<em>Replacement</em>'),
				},
			},
			'tooltip',
		)
		try {
			component.show()
			expect(requireValue(component.panel).querySelector('em')?.textContent).toBe('Replacement')
			expect(component.enabled).toBe(true)
			expect(component.visible).toBe(true)
			component.destroy()
			expect(component.destroyed).toBe(true)
			expect(component.panel).toBeUndefined()
			expect(owner.component(fixture.element, 'tooltip')).toBeUndefined()
		} finally {
			component.destroy()
			owner.destroy()
			fixture.element.remove()
		}
	})
	it.each([false, true])('applies factory options with an already booted owner: %s', (booted) => {
		if (booted) createEngine(document)
		const fixture = buildTooltip()
		document.body.append(fixture.element)
		const component = createTooltip(fixture.element, { content: { title: 'Explicit title' } })
		try {
			component.show()
			expect(requireValue(component.panel).querySelector('.tooltip-inner')?.textContent).toBe(
				'Explicit title',
			)
			expect(createTooltip(fixture.element, { content: { title: 'Ignored after creation' } })).toBe(
				component,
			)
			expect(requireValue(component.panel).textContent).toBe('Explicit title')
		} finally {
			component.destroy()
			createEngine(document).destroy()
			fixture.element.remove()
		}
	})
})

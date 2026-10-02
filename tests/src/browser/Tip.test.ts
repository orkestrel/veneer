import { requireValue } from '@orkestrel/test'
import { describe, expect, it } from 'vitest'
import { Engine } from '../../../src/browser/Engine.js'
import { Tip } from '../../../src/browser/Tip.js'
import { createEngine, createTooltip } from '../../../src/browser/factories.js'
import { buildTooltip } from '../../setupBrowser.js'
import 'bootstrap/dist/css/bootstrap.css'

describe('Tip initialization', () => {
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

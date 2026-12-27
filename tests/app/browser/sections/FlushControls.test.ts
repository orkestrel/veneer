import { requireValue } from '@orkestrel/test'
import { render } from '@orkestrel/test/browser'
import { FlushControls } from '@app/browser'
import { describe, expect, it } from 'vitest'
import markup from '../../../../app/browser/sections/flush-controls.html?raw'

describe('FlushControls', () => {
	it('marks a changed field, clears the mark when the form sends, and marks nothing after its end', () => {
		const host = render(markup)
		const form = requireValue(host.querySelector<HTMLFormElement>('form[data-vn-form]'))
		const field = requireValue(form.querySelector('input'))
		const controls = new FlushControls(host)
		expect(field.hasAttribute('data-vn-changed')).toBe(false)
		field.value = 'NP-15'
		field.dispatchEvent(new InputEvent('input', { bubbles: true }))
		expect(field.hasAttribute('data-vn-changed')).toBe(true)
		form.requestSubmit()
		expect(field.hasAttribute('data-vn-changed')).toBe(false)
		controls.destroy()
		field.value = 'NP-16'
		field.dispatchEvent(new InputEvent('input', { bubbles: true }))
		expect([
			field.hasAttribute('data-vn-changed'),
			controls.destroyed,
			controls.element,
		]).toStrictEqual([false, true, host])
	})
})

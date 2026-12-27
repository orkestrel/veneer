import { requireValue } from '@orkestrel/test'
import { createKeyboardEvent, render } from '@orkestrel/test/browser'
import { Splitter } from '@app/browser'
import { VENEER_SPLITTER_EVENTS } from '@src/browser'
import { describe, expect, it } from 'vitest'
import markup from '../../../../app/browser/sections/splitter.html?raw'

describe('Splitter', () => {
	it('writes the name and the detail of each splitter event with one decimal until its end', () => {
		const host = render(markup)
		const pane = requireValue(host.querySelector('#splitter-horizontal-host'))
		const output = requireValue(
			pane.parentElement?.querySelector<HTMLOutputElement>(':scope > output'),
		)
		const rest = output.value
		const splitter = new Splitter(host)
		expect(output.value).toBe(rest)
		for (const name of Object.values(VENEER_SPLITTER_EVENTS)) {
			pane.dispatchEvent(new CustomEvent(name, { detail: { value: 41.26 } }))
			expect(output.value).toBe(`${name} {"value":41.3}`)
		}
		splitter.destroy()
		const last = output.value
		pane.dispatchEvent(new CustomEvent(VENEER_SPLITTER_EVENTS.start, { detail: { value: 7 } }))
		expect([output.value, splitter.destroyed, splitter.element]).toStrictEqual([last, true, host])
		host.remove()
	})

	it('says the share of the list in its own words, and hands the separator back at destroy', () => {
		const host = render(markup)
		const separator = requireValue(
			host.querySelector('#splitter-horizontal-host [data-vn-separator]'),
		)
		const splitter = new Splitter(host)
		expect(separator.getAttribute('aria-valuetext')).toBe('List takes 50 percent')
		separator.dispatchEvent(createKeyboardEvent('keydown', { key: 'Enter' }))
		expect(separator.getAttribute('aria-valuetext')).toBe('List hidden')
		splitter.destroy()
		expect(separator.hasAttribute('aria-valuetext')).toBe(false)
		host.remove()
	})
})

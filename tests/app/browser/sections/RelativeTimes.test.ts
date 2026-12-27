import { requireValue } from '@orkestrel/test'
import { render } from '@orkestrel/test/browser'
import { RelativeTimes } from '@app/browser'
import { VENEER_TIME_EVENTS } from '@src/browser'
import { describe, expect, it } from 'vitest'
import markup from '../../../../app/browser/sections/relative-time.html?raw'

describe('RelativeTimes', () => {
	it('counts each change of a time in the line of the table until its end', () => {
		const host = render(markup)
		const time = requireValue(host.querySelector('td > [data-vn-time]'))
		const output = requireValue(host.querySelector('output[aria-label="Relative time changes"]'))
		const times = new RelativeTimes(host)
		for (const expected of ['1 changes', '2 changes']) {
			time.dispatchEvent(new CustomEvent(VENEER_TIME_EVENTS.change, { bubbles: true }))
			expect(output.textContent).toBe(expected)
		}
		times.destroy()
		time.dispatchEvent(new CustomEvent(VENEER_TIME_EVENTS.change, { bubbles: true }))
		expect([output.textContent, times.destroyed, times.element]).toStrictEqual([
			'2 changes',
			true,
			host,
		])
	})
})

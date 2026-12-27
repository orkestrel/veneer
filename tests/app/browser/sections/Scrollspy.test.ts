import { requireValue } from '@orkestrel/test'
import { render } from '@orkestrel/test/browser'
import { Scrollspy } from '@app/browser'
import { BOOTSTRAP_SCROLLSPY_EVENTS, createBootstrapScrollspy } from '@src/browser'
import { describe, expect, it } from 'vitest'
import markup from '../../../../app/browser/sections/scrollspy.html?raw'

describe('Scrollspy', () => {
	it('names the stage that the mark reaches, and releases the voyage log at its end', () => {
		const host = render(markup)
		const log = requireValue(host.querySelector<HTMLElement>('#scrollspy-voyage'))
		const output = requireValue(log.closest('figure')?.querySelector('output'))
		const scrollspy = new Scrollspy(host)
		const spy = createBootstrapScrollspy(log)
		const link = requireValue(host.querySelector('#scrollspy-list-nav > a:last-child'))
		log.dispatchEvent(
			Object.assign(new Event(BOOTSTRAP_SCROLLSPY_EVENTS.activate, { bubbles: true }), {
				relatedTarget: link,
			}),
		)
		expect(output.textContent).toBe('Berthed')
		expect(spy.isDisposed()).toBe(false)
		scrollspy.destroy()
		expect([spy.isDisposed(), scrollspy.destroyed, scrollspy.element]).toStrictEqual([
			true,
			true,
			host,
		])
	})
})

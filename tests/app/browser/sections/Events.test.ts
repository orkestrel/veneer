import { requireValue } from '@orkestrel/test'
import { render } from '@orkestrel/test/browser'
import { EVENT_ROWS, Events } from '@app/browser'
import { BOOTSTRAP_MODAL_EVENTS, BOOTSTRAP_TAB_EVENTS } from '@src/browser'
import { describe, expect, it } from 'vitest'
import markup from '../../../../app/browser/sections/events.html?raw'

describe('Events', () => {
	it('lists every event of the table, one row each', () => {
		const host = render(markup)
		const events = new Events(host)
		expect(host.querySelectorAll('#events-table > tbody > tr')).toHaveLength(
			EVENT_ROWS.reduce((sum, row) => sum + Object.keys(row.events).length, 0),
		)
		events.destroy()
	})

	it('logs the events it hears, cancels an opening while the box is checked, clears the log, and hears nothing after its end', () => {
		const host = render(markup)
		const entries = requireValue(host.querySelector('#events-entries'))
		const empty = requireValue(host.querySelector<HTMLElement>('[data-events-empty]'))
		const box = requireValue(host.querySelector<HTMLInputElement>('#events-cancel'))
		const events = new Events(host)
		entries.dispatchEvent(new CustomEvent(BOOTSTRAP_TAB_EVENTS.shown, { bubbles: true }))
		expect([entries.textContent, empty.hidden]).toStrictEqual([BOOTSTRAP_TAB_EVENTS.shown, true])
		requireValue(host.querySelector<HTMLElement>('[data-events-clear]')).click()
		expect([entries.textContent, empty.hidden]).toStrictEqual(['', false])
		box.checked = true
		const show = new CustomEvent(BOOTSTRAP_MODAL_EVENTS.show, { bubbles: true, cancelable: true })
		entries.dispatchEvent(show)
		expect([show.defaultPrevented, entries.textContent]).toStrictEqual([
			true,
			`${BOOTSTRAP_MODAL_EVENTS.show} canceled`,
		])
		events.destroy()
		entries.dispatchEvent(new CustomEvent(BOOTSTRAP_TAB_EVENTS.shown, { bubbles: true }))
		expect([entries.children.length, events.destroyed, events.element]).toStrictEqual([
			1,
			true,
			host,
		])
	})
})

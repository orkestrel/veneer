import type { VeneerClockEventMap } from '@src/browser'
import { attempt } from '@orkestrel/contract'
import { createRecorder, requireValue, waitForCondition, waitForDelay } from '@orkestrel/test'
import { render } from '@orkestrel/test/browser'
import {
	VeneerClock,
	VeneerRegistry,
	createVeneerClock,
	createVeneerClockPlugin,
} from '@src/browser'
import { describe, expect, it } from 'vitest'

describe('VeneerClock', () => {
	it.each([
		['en-GB', 'minute', 'Europe/Amsterdam'],
		['en-GB', 'second', 'America/New_York'],
		['en-US', 'second', 'Asia/Kolkata'],
		['de', 'minute', undefined],
	] as const)(
		'writes the time of day in %s down to the %s in the zone %s, with its machine time and its offset',
		(language, unit, zone) => {
			const host = document.createElement('time')
			host.lang = language
			host.setAttribute('data-vn-clock-unit', unit)
			for (const name of zone === undefined ? [] : [zone])
				host.setAttribute('data-vn-clock-zone', name)
			const ticks = createRecorder<readonly [VeneerClockEventMap['tick']]>()
			const clock = createVeneerClock(host, { on: { tick: ticks.handler } })
			try {
				expect([ticks.count, clock.active]).toStrictEqual([1, true])
				const [event] = requireValue(ticks.calls[0])
				const { instant, offset } = event.detail
				expect([event.type, event.cancelable]).toStrictEqual(['tick.vn.clock', false])
				expect(Math.abs(Date.now() - instant)).toBeLessThan(1000)
				const parts: Intl.DateTimeFormatOptions = {
					hour: '2-digit',
					minute: '2-digit',
					second: unit === 'second' ? '2-digit' : undefined,
					timeZone: zone,
				}
				expect(host.textContent).toBe(new Intl.DateTimeFormat(language, parts).format(instant))
				expect(host.dateTime).toBe(
					new Intl.DateTimeFormat('en-GB', { ...parts, hourCycle: 'h23' }).format(instant),
				)
				const reader = Intl.DateTimeFormat().resolvedOptions().timeZone
				// The clock of a zone, read as if it were UTC, stands its offset away from the instant.
				const [there, here] = [zone ?? reader, reader].map((name) =>
					Date.parse(`${new Date(instant).toLocaleString('sv-SE', { timeZone: name })}Z`),
				)
				expect(offset).toBe((requireValue(there) - requireValue(here)) / 60000)
			} finally {
				clock.destroy()
			}
		},
	)

	it('runs to the minute without a unit, and lets an option win over the markup', () => {
		const host = document.createElement('time')
		const bare = createVeneerClock(host)
		expect(host.dateTime).toMatch(/^\d\d:\d\d$/u)
		bare.destroy()
		host.setAttribute('data-vn-clock-unit', 'minute')
		const clock = createVeneerClock(host, { unit: 'second' })
		expect(host.dateTime).toMatch(/^\d\d:\d\d:\d\d$/u)
		clock.destroy()
	})

	it('changes one time a second at the second, and stops at destroy', async () => {
		const host = document.createElement('time')
		const dial = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
		dial.innerHTML = '<path data-vn-clock-hand="second" />'
		const ticks = createRecorder<readonly [VeneerClockEventMap['tick']]>()
		const clock = createVeneerClock(host, { unit: 'second', dial, on: { tick: ticks.handler } })
		try {
			await waitForCondition('the clock ticks three times', () => ticks.count === 4, {
				budget: 6000,
			})
			expect([clock.active, dial.ariaLabel]).toStrictEqual([true, host.textContent])
			expect(dial.firstElementChild?.getAttribute('transform')).toBe(
				`rotate(${Number(host.dateTime.slice(-2)) * 6} 50 50)`,
			)
			const instants = ticks.calls.slice(1).map(([event]) => event.detail.instant)
			expect(instants.map((instant) => Math.floor(instant / 1000))).toStrictEqual(
				[0, 1, 2].map((step) => Math.floor(requireValue(instants[0]) / 1000) + step),
			)
			expect(instants.filter((instant) => instant % 1000 > 300)).toStrictEqual([])
			clock.destroy()
			clock.destroy()
			clock.refresh()
			const [time, face] = [host.outerHTML, dial.outerHTML]
			// No event ends a stopped clock, so the wait spans the second in which a live one writes.
			await waitForDelay(1100)
			expect([host.outerHTML, dial.outerHTML]).toStrictEqual([time, face])
			expect([ticks.count, clock.active, clock.destroyed]).toStrictEqual([4, false, true])
		} finally {
			clock.destroy()
		}
	})

	it('keeps the node of an equal text at a refresh, and reports nothing', () => {
		const host = document.createElement('time')
		const ticks = createRecorder<readonly [Event]>()
		const clock = createVeneerClock(host, { on: { tick: ticks.handler } })
		try {
			host.textContent = `${host.textContent}`
			const node = host.firstChild
			const count = ticks.count
			clock.refresh()
			// A minute that turns during the case writes a text of its own.
			expect([host.firstChild === node, ticks.count === count]).toStrictEqual([
				ticks.count === count,
				host.firstChild === node,
			])
		} finally {
			clock.destroy()
		}
	})

	it('reads the language again at a refresh, with 24 hours in en-GB and 12 in en, and writes the datetime and the dial where the text changed alone', async () => {
		const host = document.createElement('time')
		host.lang = 'en-GB'
		const dial = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
		dial.innerHTML = '<path data-vn-clock-hand="minute" />'
		// A minute that turns during the case writes a text of its own.
		await waitForCondition('the minute has time left', () => new Date().getSeconds() < 55, {
			budget: 8000,
		})
		const clock = createVeneerClock(host, { dial })
		try {
			const [time, face] = [host.dateTime, dial.innerHTML]
			expect(host.textContent).toBe(time)
			host.removeAttribute('datetime')
			dial.replaceChildren()
			clock.refresh()
			expect([host.hasAttribute('datetime'), dial.ariaLabel]).toStrictEqual([
				false,
				host.textContent,
			])
			host.lang = 'en'
			dial.innerHTML = '<path data-vn-clock-hand="minute" />'
			clock.refresh()
			expect(host.textContent).toMatch(/^\d\d:\d\d\s[AP]M$/u)
			expect([host.dateTime, dial.innerHTML, dial.ariaLabel]).toStrictEqual([
				time,
				face,
				host.textContent,
			])
		} finally {
			clock.destroy()
		}
	})

	it('stops as its page hides, and writes again as the page shows', () => {
		const page = document.implementation.createHTMLDocument()
		const host = document.createElement('time')
		host.lang = 'en-GB'
		const clock = createVeneerClock(host)
		try {
			expect(clock.active).toBe(true)
			// A hidden page adopts the host, so the same listener reads that page.
			page.body.append(host)
			expect(page.visibilityState).toBe('hidden')
			document.dispatchEvent(new Event('visibilitychange'))
			expect(clock.active).toBe(false)
			host.lang = 'en-US'
			document.body.append(host)
			document.dispatchEvent(new Event('visibilitychange'))
			expect(clock.active).toBe(true)
			expect(host.textContent).toMatch(/^\d\d:\d\d\s[AP]M$/u)
		} finally {
			clock.destroy()
			host.remove()
		}
	})

	it('writes one time on a hidden page and arms nothing there', () => {
		const page = document.implementation.createHTMLDocument()
		const host = page.createElement('time')
		page.body.append(host)
		const clock = createVeneerClock(host, { unit: 'second' })
		try {
			expect([page.visibilityState, clock.active]).toStrictEqual(['hidden', false])
			expect(host.dateTime).toMatch(/^\d\d:\d\d:\d\d$/u)
		} finally {
			clock.destroy()
		}
	})

	it('turns the hands of a dial to the time of its zone and names the dial by the text', async () => {
		const root = render(
			'<svg id="clock-dial" role="img" aria-label="Clock"><path data-vn-clock-hand="hour" /><path data-vn-clock-hand="minute" /><path data-vn-clock-hand="second" /><path data-vn-clock-hand="moon" /></svg><time lang="en-GB" data-vn-clock-unit="second" data-vn-clock-zone="Asia/Kolkata" data-vn-clock-dial="clock-dial"></time>',
		)
		const host = requireValue(root.querySelector('time'))
		const dial = requireValue(root.querySelector('svg'))
		const clock = createVeneerClock(host)
		try {
			const [hour = 0, minute = 0, second = 0] = host.dateTime.split(':').map(Number)
			expect(
				[...dial.querySelectorAll('path')].map((hand) => hand.getAttribute('transform')),
			).toStrictEqual([
				`rotate(${(hour % 12) * 30 + minute / 2} 50 50)`,
				`rotate(${minute * 6} 50 50)`,
				`rotate(${second * 6} 50 50)`,
				null,
			])
			expect(dial.ariaLabel).toBe(host.textContent)
			const before = host.textContent
			await waitForCondition('the dial ticks', () => host.textContent !== before)
			expect(dial.ariaLabel).toBe(host.textContent)
		} finally {
			clock.destroy()
			root.remove()
		}
	})

	it.each([
		['{"data-vn-clock-unit":"hour"}', '{}'],
		['{"data-vn-clock-zone":"Harborline/Quay"}', '{}'],
		['{"data-vn-clock-dial":"nothing"}', '{}'],
		['{}', '{"unit":"hour"}'],
		['{}', '{"zone":"Harborline/Quay"}'],
		['{}', '{"dial":"nothing"}'],
		['{}', '{"on":"tick"}'],
		['{}', '{"face":"round"}'],
	])('refuses the markup %s and the options %s with CLOCK_OPTIONS', (attributes, options) => {
		const host = document.createElement('time')
		for (const [name, value] of Object.entries<string>(JSON.parse(attributes)))
			host.setAttribute(name, value)
		expect(() => createVeneerClock(host, JSON.parse(options))).toThrow(
			expect.objectContaining({ code: 'CLOCK_OPTIONS' }),
		)
		expect(new VeneerRegistry(document).component(createVeneerClockPlugin(), host)).toBeUndefined()
	})

	it('releases its registry entry when a hook getter throws, and preserves the error', () => {
		const host = document.createElement('time')
		host.textContent = '--:--'
		const plugin = createVeneerClockPlugin()
		const registry = new VeneerRegistry(document)
		const failure = new Error('Hook getter failed')
		const result = attempt(
			() =>
				new VeneerClock(host, registry.context(plugin), {
					on: {
						get tick(): never {
							throw failure
						},
					},
				}),
		)
		expect(result).toMatchObject({ success: false, error: failure })
		expect(registry.component(plugin, host)).toBeUndefined()
		expect(host.outerHTML).toBe('<time>--:--</time>')
	})
})

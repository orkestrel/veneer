import type { VeneerTimeEventMap, VeneerTimeInterface } from '@src/browser'
import { attempt } from '@orkestrel/contract'
import { VeneerTime, VeneerRegistry, createVeneerTimePlugin } from '@src/browser'
import { createRecorder, waitForDelay, requireValue, waitForCondition } from '@orkestrel/test'
import { VENEER_TIME_EVENTS, createVeneerTime } from '@src/browser'
import { describe, expect, it } from 'vitest'
import { render, sendProtocol } from '@orkestrel/test/browser'

// Each unit offsets exactly one calendar field or the millisecond clock.
const MAGNITUDES = [
	{ unit: 'second', years: 0, months: 0, span: 15000 },
	{ unit: 'minute', years: 0, months: 0, span: 210000 },
	{ unit: 'hour', years: 0, months: 0, span: 12600000 },
	{ unit: 'day', years: 0, months: 0, span: 302400000 },
	{ unit: 'week', years: 0, months: 0, span: 2116800000 },
	{ unit: 'month', years: 0, months: 3, span: 0 },
	{ unit: 'year', years: 3, months: 0, span: 0 },
] as const

describe('VeneerTime', () => {
	it.each([-1, 1].flatMap((direction) => MAGNITUDES.map((row) => ({ ...row, direction }))))(
		'writes the $unit magnitude with direction $direction and preserves attributes',
		({ unit, years, months: offset, span, direction }) => {
			const clock = new Date()
			const instant = new Date(clock)
			instant.setFullYear(instant.getFullYear() + direction * years)
			instant.setMonth(instant.getMonth() + direction * offset)
			instant.setTime(instant.getTime() + direction * span)
			const host = document.createElement('time')
			host.lang = 'en'
			host.dateTime = instant.toISOString()
			host.title = 'Dispatch instant'
			const attributes = [...host.attributes].map(({ name, value }) => [name, value])
			const changes = createRecorder<readonly [VeneerTimeEventMap['change']]>()
			const time = createVeneerTime(host, { on: { change: changes.handler } })
			try {
				const read = new Date()
				const earlier = instant < read ? instant : read
				const later = instant < read ? read : instant
				const months =
					(later.getFullYear() - earlier.getFullYear()) * 12 +
					later.getMonth() -
					earlier.getMonth() -
					Number(later.getDate() < earlier.getDate())
				const difference = instant.getTime() - read.getTime()
				const value =
					unit === 'second'
						? 0
						: unit === 'year'
							? direction * Math.floor(months / 12)
							: unit === 'month'
								? direction * months
								: unit === 'day'
									? Math.round(
											(new Date(instant).setHours(0, 0, 0, 0) -
												new Date(read).setHours(0, 0, 0, 0)) /
												86400000,
										)
									: Math.trunc(difference / { minute: 60000, hour: 3600000, week: 604800000 }[unit])
				const expected = new Intl.RelativeTimeFormat('en', {
					numeric: unit === 'day' || unit === 'second' ? 'auto' : 'always',
					style: 'long',
				}).format(value, unit)
				expect(host.textContent).toBe(expected)
				expect(changes.count).toBe(1)
				expect(changes.calls[0]?.[0].detail).toEqual({ value, unit })
				expect(time.active).toBe(true)
				time.refresh()
				expect(changes.count).toBe(1)
				expect([...host.attributes].map((attribute) => [attribute.name, attribute.value])).toEqual(
					attributes,
				)
				console.log(
					'time-magnitude',
					JSON.stringify({
						browser: navigator.userAgent,
						direction,
						unit,
						value,
						text: host.textContent,
						changes: changes.count,
						active: time.active,
					}),
				)
			} finally {
				time.destroy()
			}
		},
	)

	it('names the local day, and counts the units whose words would name another week, month, or year', () => {
		const clock = new Date()
		const [before = 0, tomorrow = 0, later = 0] = [-1, 1, 2].map((offset) =>
			new Date(clock.getFullYear(), clock.getMonth(), clock.getDate() + offset).getTime(),
		)
		const rows = [
			// Each instant is 24 to 48 hours away, and two local days away.
			{ instant: later, text: 'in 2 days' },
			{ instant: before - 1, text: '2 days ago' },
			{ instant: tomorrow + 86_400_000 - 1, text: 'tomorrow' },
			{ instant: clock.getTime() + 13 * 86_400_000, text: 'in 1 week' },
			{ instant: clock.getTime() - 13 * 86_400_000, text: '1 week ago' },
			{ instant: new Date(clock).setMonth(clock.getMonth() - 13), text: '1 year ago' },
		]
		for (const { instant, text } of rows) {
			const host = document.createElement('time')
			host.lang = 'en'
			host.dateTime = new Date(instant).toISOString()
			const time = createVeneerTime(host)
			expect(host.textContent).toBe(text)
			time.destroy()
		}
	})

	it('follows the closest language attribute including the host itself', () => {
		const root = document.createElement('section')
		root.lang = 'fr'
		root.innerHTML = '<div lang="de"><time></time><time lang="en"></time></div>'
		const instant = new Date(Date.now() - 210000)
		for (const host of root.querySelectorAll('time')) {
			host.dateTime = instant.toISOString()
			const time = createVeneerTime(host)
			try {
				const language =
					requireValue(host.closest('[lang]')).getAttribute('lang') ?? navigator.language
				const expected = new Intl.RelativeTimeFormat(language, {
					numeric: 'auto',
					style: 'long',
				}).format(Math.trunc((instant.getTime() - Date.now()) / 60000), 'minute')
				expect(host.textContent).toBe(expected)
				console.log('time-language', JSON.stringify({ language, text: host.textContent }))
			} finally {
				time.destroy()
			}
		}
	})

	it('rewrites at the next minute boundary and releases its timeout on destruction', async () => {
		const host = document.createElement('time')
		host.dateTime = new Date(Date.now() - 119200).toISOString()
		const changes = createRecorder<readonly [VeneerTimeEventMap['change']]>()
		const time = createVeneerTime(host, { on: { change: changes.handler } })
		const started = performance.now()
		try {
			await waitForCondition('minute text changes', () => changes.count === 2)
			const instant = new Date(host.dateTime).getTime()
			expect(host.textContent).toBe(
				new Intl.RelativeTimeFormat(navigator.language, { numeric: 'auto', style: 'long' }).format(
					Math.trunc((instant - Date.now()) / 60000),
					'minute',
				),
			)
			expect(time.active).toBe(true)
			console.log(
				'time-boundary',
				JSON.stringify({
					elapsed: performance.now() - started,
					changes: changes.count,
					text: host.textContent,
				}),
			)
			host.dateTime = new Date(Date.now() - 119200).toISOString()
			time.refresh()
			const count = changes.count
			const text = host.textContent
			time.destroy()
			time.destroy()
			time.refresh()
			await waitForDelay(1000)
			expect(time.active).toBe(false)
			expect(time.destroyed).toBe(true)
			expect(changes.count).toBe(count)
			expect(host.textContent).toBe(text)
			console.log(
				'time-teardown',
				JSON.stringify({ active: time.active, unchanged: changes.count === count }),
			)
		} finally {
			time.destroy()
		}
	})

	it.each([undefined, 'not-an-instant'])(
		'refuses datetime %s and writes after its repair',
		(attribute) => {
			const host = document.createElement('time')
			for (const value of attribute === undefined ? [] : [attribute]) host.dateTime = value
			host.textContent = 'Author text'
			const errors = createRecorder<readonly [VeneerTimeEventMap['error']]>()
			const changes = createRecorder<readonly [VeneerTimeEventMap['change']]>()
			const time = createVeneerTime(host, {
				on: { error: errors.handler, change: changes.handler },
			})
			try {
				expect(host.textContent).toBe('Author text')
				expect(time.active).toBe(false)
				expect(errors.count).toBe(1)
				expect(errors.calls[0]?.[0].detail.error).toBeInstanceOf(RangeError)
				expect(errors.calls[0]?.[0].detail.error.message).toContain('datetime')
				expect(changes.count).toBe(0)
				host.dateTime = new Date().toISOString()
				time.refresh()
				expect(host.textContent).toBe(
					new Intl.RelativeTimeFormat(navigator.language, {
						numeric: 'auto',
						style: 'long',
					}).format(0, 'second'),
				)
				expect(time.active).toBe(true)
				expect(errors.count).toBe(1)
				expect(changes.count).toBe(1)
				console.log(
					'time-refusal',
					JSON.stringify({
						attribute,
						errors: errors.count,
						changes: changes.count,
						active: time.active,
					}),
				)
			} finally {
				time.destroy()
			}
		},
	)

	it('reads visibility support and proves release and re-arm through public lifecycle', async () => {
		const host = document.createElement('time')
		host.dateTime = new Date().toISOString()
		const time = createVeneerTime(host)
		try {
			await sendProtocol('Emulation.setFocusEmulationEnabled', { enabled: false })
			const before = document.visibilityState
			document.dispatchEvent(new Event('visibilitychange'))
			expect(document.visibilityState).toBe(before)
			expect(time.active).toBe(before === 'visible')
			time.refresh()
			expect(time.active).toBe(before === 'visible')
			time.destroy()
			expect(time.active).toBe(false)
			console.log(
				'time-visibility',
				JSON.stringify({
					browser: navigator.userAgent,
					state: before,
					synthetic: document.visibilityState,
					release: 'destroy',
					rearm: 'write',
					active: time.active,
				}),
			)
		} finally {
			time.destroy()
		}
	})

	it.each([
		['en-GB', 'minute', 'Europe/Amsterdam'],
		['en-GB', 'second', 'America/New_York'],
		['en-US', 'second', 'Asia/Kolkata'],
		['de', 'minute', undefined],
	] as const)(
		'writes the time of day in %s down to the %s in the zone %s, with its machine time and its offset',
		(language, clock, zone) => {
			const host = document.createElement('time')
			host.lang = language
			host.setAttribute('data-vn-time-clock', clock)
			for (const name of zone === undefined ? [] : [zone])
				host.setAttribute('data-vn-time-zone', name)
			const ticks = createRecorder<readonly [VeneerTimeEventMap['tick']]>()
			const errors = createRecorder<readonly [Event]>()
			const changes = createRecorder<readonly [Event]>()
			const time = createVeneerTime(host, {
				on: { tick: ticks.handler, error: errors.handler, change: changes.handler },
			})
			try {
				expect([ticks.count, errors.count, changes.count, time.active]).toStrictEqual([
					1,
					0,
					0,
					true,
				])
				const { instant, offset } = requireValue(ticks.calls[0])[0].detail
				expect(Math.abs(Date.now() - instant)).toBeLessThan(1000)
				const parts: Intl.DateTimeFormatOptions = {
					hour: '2-digit',
					minute: '2-digit',
					second: clock === 'second' ? '2-digit' : undefined,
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
				time.destroy()
			}
		},
	)

	it('changes a running clock one time a second at the second, and stops at destroy', async () => {
		const host = document.createElement('time')
		const ticks = createRecorder<readonly [VeneerTimeEventMap['tick']]>()
		const time = createVeneerTime(host, { clock: 'second', on: { tick: ticks.handler } })
		try {
			await waitForCondition('the clock ticks three times', () => ticks.count === 4, {
				budget: 6000,
			})
			const instants = ticks.calls.slice(1).map(([event]) => event.detail.instant)
			expect(instants.map((instant) => Math.floor(instant / 1000))).toStrictEqual(
				[0, 1, 2].map((step) => Math.floor(requireValue(instants[0]) / 1000) + step),
			)
			expect(instants.filter((instant) => instant % 1000 > 300)).toStrictEqual([])
			time.destroy()
			const text = host.textContent
			await waitForDelay(1100)
			expect([ticks.count, host.textContent, time.active]).toStrictEqual([4, text, false])
		} finally {
			time.destroy()
		}
	})

	it('writes a clock one time on a hidden page and arms nothing there', () => {
		const page = document.implementation.createHTMLDocument()
		const host = page.createElement('time')
		page.body.append(host)
		const time = createVeneerTime(host, { clock: 'second' })
		try {
			expect([page.visibilityState, time.active]).toStrictEqual(['hidden', false])
			expect(host.dateTime).toMatch(/^\d\d:\d\d:\d\d$/u)
		} finally {
			time.destroy()
		}
	})

	it('turns the hands of a dial to the time of its zone and names the dial by the text', async () => {
		const root = render(
			'<svg id="time-dial" role="img" aria-label="Clock"><path data-vn-time-hand="hour" /><path data-vn-time-hand="minute" /><path data-vn-time-hand="second" /><path data-vn-time-hand="moon" /></svg><time lang="en-GB" data-vn-time-clock="second" data-vn-time-zone="Asia/Kolkata" data-vn-time-dial="time-dial"></time>',
		)
		const host = requireValue(root.querySelector('time'))
		const dial = requireValue(root.querySelector('svg'))
		const time = createVeneerTime(host)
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
			time.destroy()
			root.remove()
		}
	})

	it.each([
		{ 'data-vn-time-clock': 'hour' },
		{ 'data-vn-time-clock': 'minute', 'data-vn-time-zone': 'Harborline/Quay' },
		{ 'data-vn-time-clock': 'minute', 'data-vn-time-dial': 'nothing' },
	])('refuses the clock markup %o and retains no ownership', (attributes) => {
		const host = document.createElement('time')
		for (const [name, value] of Object.entries(attributes)) host.setAttribute(name, value)
		expect(() => createVeneerTime(host)).toThrow(expect.objectContaining({ code: 'TIME_OPTIONS' }))
		expect(new VeneerRegistry(document).component(createVeneerTimePlugin(), host)).toBeUndefined()
	})

	it('dispatches change and error as not cancelable', () => {
		const valid = document.createElement('time')
		valid.dateTime = new Date(Date.now() - 210000).toISOString()
		const invalid = document.createElement('time')
		invalid.dateTime = 'not a date'
		const seen = createRecorder<readonly [Event]>()
		for (const host of [valid, invalid])
			for (const name of Object.values(VENEER_TIME_EVENTS))
				host.addEventListener(name, seen.handler)
		const first = createVeneerTime(valid)
		const second = createVeneerTime(invalid)
		try {
			const declared = [
				['change', false],
				['error', false],
			] as const
			for (const [key, cancelable] of declared) {
				const events = seen.calls.filter(([event]) => event.type === VENEER_TIME_EVENTS[key])
				expect(events.length).toBeGreaterThan(0)
				expect(events.map(([event]) => event.cancelable)).toEqual(events.map(() => cancelable))
			}
		} finally {
			first.destroy()
			second.destroy()
		}
	})

	it('suppresses re-arming when a change listener destroys the controller', () => {
		const host = document.createElement('time')
		host.dateTime = new Date().toISOString()
		const time = createVeneerTime(host)
		host.addEventListener(VENEER_TIME_EVENTS.change, () => time.destroy(), { once: true })
		host.dateTime = new Date(Date.now() - 210000).toISOString()
		time.refresh()
		expect(time.destroyed).toBe(true)
		expect(time.active).toBe(false)
	})

	it.each([false, true])(
		'rolls back time hook getters and preserves the error when cleanup throws: %s',
		(throwing) => {
			const host = document.createElement('time')
			host.dateTime = new Date().toISOString()
			host.textContent = 'Authored time'
			const registry = new VeneerRegistry(document)
			const plugin = createVeneerTimePlugin()
			const context = registry.context(plugin)
			const owned = createRecorder<readonly [VeneerTimeInterface]>()
			const released = createRecorder<readonly [boolean]>()
			const failure = new Error('Hook getter failed')
			const cleanup = new Error('Release failed')
			const markup = host.outerHTML
			try {
				const result = attempt(
					() =>
						new VeneerTime(
							host,
							{
								...context,
								own: (component) => {
									context.own(component)
									owned.handler(component)
								},
								release: (component) => {
									context.release(component)
									released.handler(component.destroyed)
									if (throwing) throw cleanup
								},
							},
							{
								on: {
									get change(): never {
										throw failure
									},
								},
							},
						),
				)
				expect(result.success).toBe(false)
				if (result.success) throw new Error('Expected construction refusal')
				expect.soft(result.error).toBe(failure)
				expect.soft(requireValue(owned.calls[0]?.[0]).destroyed).toBe(true)
				expect.soft(released.calls).toEqual([[true]])
				expect.soft(registry.component(plugin, host)).toBeUndefined()
				expect(host.outerHTML).toBe(markup)
			} finally {
				for (const [component] of owned.calls) {
					attempt(() => component.destroy())
					context.release(component)
				}
				host.remove()
			}
		},
	)

	it('rolls back an invalid language without retaining ownership or a visibility listener', () => {
		const host = document.createElement('time')
		host.dateTime = new Date().toISOString()
		host.lang = 'not_a_locale'
		host.textContent = 'Authored time'
		document.body.append(host)
		const changes = createRecorder<readonly [Event]>()
		const registry = new VeneerRegistry(document)
		const plugin = createVeneerTimePlugin()
		try {
			const result = attempt(() => createVeneerTime(host, { on: { change: changes.handler } }))
			expect(result.success).toBe(false)
			if (result.success) throw new Error('Expected formatter refusal')
			expect(result.error).toBeInstanceOf(RangeError)
			expect.soft(registry.component(plugin, host)).toBeUndefined()
			host.lang = 'en'
			document.dispatchEvent(new Event('visibilitychange'))
			host.dispatchEvent(new Event(VENEER_TIME_EVENTS.change))
			expect.soft(changes.count).toBe(0)
			expect.soft(host.textContent).toBe('Authored time')
			const replacement = createVeneerTime(host)
			try {
				expect(replacement.destroyed).toBe(false)
				expect(host.textContent).not.toBe('Authored time')
			} finally {
				replacement.destroy()
			}
		} finally {
			registry.component(plugin, host)?.destroy()
			host.remove()
		}
	})
})

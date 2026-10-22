import type { VeneerTimeEventMap } from '@src/browser'
import { createRecorder, waitForDelay, requireValue, waitForCondition } from '@orkestrel/test'
import { VENEER_TIME_EVENTS, createVeneerTime } from '@src/browser'
import { expect, it } from 'vitest'
import { sendProtocol } from '@orkestrel/test/browser'

it.each([-1, 1])(
	'writes each magnitude with direction %s and preserves attributes',
	(direction) => {
		for (const unit of ['second', 'minute', 'hour', 'day', 'week', 'month', 'year'] as const) {
			const clock = new Date()
			const instant = new Date(clock)
			if (unit === 'year') instant.setFullYear(instant.getFullYear() + direction * 3)
			else if (unit === 'month') instant.setMonth(instant.getMonth() + direction * 3)
			else
				instant.setTime(
					clock.getTime() +
						direction *
							{ second: 15000, minute: 210000, hour: 12600000, day: 302400000, week: 2116800000 }[
								unit
							],
				)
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
								: Math.trunc(
										difference /
											{ minute: 60000, hour: 3600000, day: 86400000, week: 604800000 }[unit],
									)
				const expected = new Intl.RelativeTimeFormat('en', {
					numeric: 'auto',
					style: 'long',
				}).format(value, unit)
				expect(host.textContent).toBe(expected)
				expect(changes.count).toBe(1)
				expect(changes.calls[0]?.[0].detail).toEqual({ value, unit })
				expect(time.active).toBe(true)
				time.write()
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
		}
	},
)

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
		time.write()
		const count = changes.count
		const text = host.textContent
		time.destroy()
		time.destroy()
		time.write()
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
		if (attribute !== undefined) host.dateTime = attribute
		host.textContent = 'Author text'
		const errors = createRecorder<readonly [VeneerTimeEventMap['error']]>()
		const changes = createRecorder<readonly [VeneerTimeEventMap['change']]>()
		const time = createVeneerTime(host, { on: { error: errors.handler, change: changes.handler } })
		try {
			expect(host.textContent).toBe('Author text')
			expect(time.active).toBe(false)
			expect(errors.count).toBe(1)
			expect(errors.calls[0]?.[0].detail.error).toBeInstanceOf(RangeError)
			expect(errors.calls[0]?.[0].detail.error.message).toContain('datetime')
			expect(changes.count).toBe(0)
			host.dateTime = new Date().toISOString()
			time.write()
			expect(host.textContent).toBe(
				new Intl.RelativeTimeFormat(navigator.language, { numeric: 'auto', style: 'long' }).format(
					0,
					'second',
				),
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
		time.write()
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

it('dispatches change and error as not cancelable', () => {
	const valid = document.createElement('time')
	valid.dateTime = new Date(Date.now() - 210000).toISOString()
	const invalid = document.createElement('time')
	invalid.dateTime = 'not a date'
	const seen = createRecorder<readonly [Event]>()
	for (const host of [valid, invalid])
		for (const name of Object.values(VENEER_TIME_EVENTS)) host.addEventListener(name, seen.handler)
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
	time.write()
	expect(time.destroyed).toBe(true)
	expect(time.active).toBe(false)
})

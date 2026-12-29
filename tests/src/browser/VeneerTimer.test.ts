import type { VeneerTimerEventMap, VeneerTimerInterface } from '@src/browser'
import { attempt } from '@orkestrel/contract'
import {
	VENEER_TIMER_EVENTS,
	VeneerRegistry,
	VeneerTimer,
	createVeneerTimer,
	createVeneerTimerPlugin,
	renderTimerDuration,
} from '@src/browser'
import { createRecorder, requireValue, waitForCondition, waitForDelay } from '@orkestrel/test'
import { render } from '@orkestrel/test/browser'
import { describe, expect, it } from 'vitest'

// Every part a timer writes, with what follows it outside the host.
const FIXTURE = `
	<div lang="en" data-vn-timer data-vn-timer-next="timer-next">
		<span data-vn-timer-text>Author text</span>
		<span data-vn-timer-value="day"></span> <span data-vn-timer-word="day"></span>
		<span data-vn-timer-value="hour"></span> <span data-vn-timer-word="hour"></span>
		<span data-vn-timer-value="minute"></span> <span data-vn-timer-word="minute"></span>
		<span data-vn-timer-value="second"></span> <span data-vn-timer-word="second"></span>
		<progress data-vn-timer-progress></progress>
	</div>
	<p id="timer-next">What follows</p>
`
const DAY = 86_400_000
const HOUR = 3_600_000
const MINUTE = 60_000

describe('VeneerTimer', () => {
	it('exposes the hold that teardown releases, and keeps it after destruction', () => {
		const root = render(FIXTURE)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-timer]'))
		const timer = createVeneerTimer(host)
		const { hold } = timer
		try {
			hold.attributes.acquire(host, 'data-export-proof')
			host.setAttribute('data-export-proof', 'held')
			timer.destroy()
			expect(timer.hold).toBe(hold)
			expect(host.hasAttribute('data-export-proof')).toBe(false)
			// A release alone returns the element that follows, and leaves the parts as they read.
			const next = requireValue(root.querySelector<HTMLElement>('#timer-next'))
			const other = createVeneerTimer(host, { duration: 5000 })
			const parts = host.innerHTML
			expect([next.hidden, host.querySelector('progress')?.max]).toStrictEqual([true, 5000])
			other.hold.release()
			expect([next.hidden, host.innerHTML]).toStrictEqual([false, parts])
			other.destroy()
		} finally {
			timer.destroy()
			root.remove()
		}
	})

	it('counts up from the clock one time a second without a tenth, and adds the tenth when it pauses', async () => {
		const root = render(FIXTURE)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-timer]'))
		const text = requireValue(host.querySelector('[data-vn-timer-text]'))
		const writes = createRecorder<readonly [number]>()
		const timer = createVeneerTimer(host)
		const observer = new MutationObserver(() => writes.handler(performance.now()))
		try {
			expect([timer.element, timer.phase, timer.time, timer.laps]).toStrictEqual([
				host,
				'idle',
				0,
				[],
			])
			expect(text.textContent).toBe('00:00:00.0')
			const started = Date.now()
			timer.start()
			expect([timer.phase, text.textContent]).toStrictEqual(['active', '00:00:00'])
			observer.observe(text, { childList: true, characterData: true, subtree: true })
			await waitForCondition('three seconds are written', () => writes.count === 3, {
				budget: 5000,
			})
			expect(text.textContent).toBe('00:00:03')
			const gaps = writes.calls
				.slice(1)
				.map(([time], index) => time - requireValue(writes.calls[index])[0])
			expect(gaps.filter((gap) => gap < 700)).toStrictEqual([])
			await waitForDelay(350)
			timer.lap()
			expect([text.textContent, writes.count]).toStrictEqual(['00:00:03', 3])
			expect(requireValue(timer.laps[0]).total % 1000).toBeGreaterThan(0)
			timer.pause()
			expect(timer.phase).toBe('paused')
			expect(Math.abs(timer.time - (Date.now() - started))).toBeLessThan(50)
			expect(text.textContent).toBe(renderTimerDuration(timer.time, 1))
			expect(text.textContent).not.toMatch(/\.0$/u)
			const held = timer.time
			// No event marks a timer that rests, so the wait outlasts one tick.
			await waitForDelay(1100)
			expect([timer.time, text.textContent]).toStrictEqual([held, renderTimerDuration(held, 1)])
			timer.resume()
			expect(text.textContent).toBe(renderTimerDuration(held))
			timer.clear()
			expect(text.textContent).toBe('00:00:00.0')
		} finally {
			observer.disconnect()
			timer.destroy()
			root.remove()
		}
	}, 20_000)

	it('runs on from a pause, records laps that add up to their totals, and drops them at a start or a clear', async () => {
		const host = document.createElement('div')
		const laps = createRecorder<readonly [VeneerTimerEventMap['lap']]>()
		const timer = createVeneerTimer(host, { on: { lap: laps.handler } })
		try {
			timer.lap()
			expect(timer.laps).toStrictEqual([])
			timer.start()
			for (const wait of [130, 230, 60]) {
				await waitForDelay(wait)
				timer.lap()
			}
			expect(timer.laps).toHaveLength(3)
			expect(timer.laps.map(({ total }) => total % 100)).toStrictEqual([0, 0, 0])
			expect(
				timer.laps.map((_, index) =>
					timer.laps.slice(0, index + 1).reduce((sum, { time }) => sum + time, 0),
				),
			).toStrictEqual(timer.laps.map(({ total }) => total))
			expect(timer.laps[0]?.time).toBeGreaterThanOrEqual(100)
			expect(timer.laps[2]?.total).toBeGreaterThanOrEqual(400)
			expect(laps.calls.map(([event]) => event.detail)).toStrictEqual(timer.laps)
			timer.pause()
			const held = timer.time
			timer.lap()
			expect(timer.laps).toHaveLength(3)
			await waitForDelay(200)
			timer.resume()
			expect(timer.time - held).toBeLessThan(50)
			expect([timer.phase, timer.laps.length]).toStrictEqual(['active', 3])
			timer.start()
			expect(timer.time).toBeGreaterThanOrEqual(held)
			timer.pause()
			timer.start()
			expect(timer.time).toBeLessThan(50)
			expect(timer.laps).toStrictEqual([])
			await waitForDelay(120)
			timer.lap()
			timer.clear()
			expect([timer.phase, timer.time, timer.laps]).toStrictEqual(['idle', 0, []])
		} finally {
			timer.destroy()
		}
	})

	it('counts a length down in every part, reports its mark, ends one time, and shows what follows', async () => {
		const root = render(FIXTURE)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-timer]'))
		const next = requireValue(root.querySelector<HTMLElement>('#timer-next'))
		const progress = requireValue(host.querySelector('progress'))
		const second = requireValue(host.querySelector('[data-vn-timer-value="second"]'))
		host.setAttribute('data-vn-timer-duration', '2500')
		host.setAttribute('data-vn-timer-marks', '1000 2500')
		const marks = createRecorder<readonly [VeneerTimerEventMap['mark']]>()
		const ends = createRecorder<readonly [Event]>()
		const timer = createVeneerTimer(host, { on: { mark: marks.handler, end: ends.handler } })
		try {
			expect([timer.time, second.textContent, next.hidden]).toStrictEqual([2500, '03', true])
			expect(host.querySelector('[data-vn-timer-text]')?.textContent).toBe('00:00:03')
			expect([progress.max, progress.value]).toStrictEqual([2500, 2500])
			const started = performance.now()
			timer.start()
			timer.lap()
			expect([timer.laps, next.hidden]).toStrictEqual([[], true])
			await waitForCondition('the timer ends', () => ends.count > 0, { budget: 5000 })
			expect(Math.abs(performance.now() - started - 2500)).toBeLessThan(300)
			expect(marks.calls.map(([event]) => event.detail)).toStrictEqual([{ mark: 1000 }])
			expect([
				timer.phase,
				timer.time,
				second.textContent,
				next.hidden,
				progress.value,
			]).toStrictEqual(['ended', 0, '00', false, 0])
			await waitForDelay(1100)
			expect(ends.count).toBe(1)
			timer.pause()
			timer.resume()
			expect(timer.phase).toBe('ended')
			timer.clear()
			expect([timer.phase, timer.time, next.hidden]).toStrictEqual(['idle', 2500, true])
			timer.start()
			timer.pause()
			expect([timer.phase, next.hidden]).toStrictEqual(['paused', true])
		} finally {
			timer.destroy()
			root.remove()
		}
	}, 20_000)

	it.each([
		{ parts: ['minute', 'second'], duration: 5_400_000, shown: ['90', '00'] },
		{ parts: ['hour', 'minute', 'second'], duration: 129_600_000, shown: ['36', '00', '00'] },
		{ parts: ['day', 'hour'], duration: 129_600_000, shown: ['01', '12'] },
		{ parts: ['second'], duration: 90_000, shown: ['90'] },
	])('gives the whole count to the largest of $parts', ({ parts, duration, shown }) => {
		const host = render(parts.map((unit) => `<b data-vn-timer-value="${unit}"></b>`).join(''))
		const timer = createVeneerTimer(host, { duration })
		try {
			expect([...host.children].map(({ textContent }) => textContent)).toStrictEqual(shown)
		} finally {
			timer.destroy()
			host.remove()
		}
	})

	it('counts down to a deadline from construction on, and answers no start, pause, resume, lap, or clear', () => {
		const root = render(FIXTURE)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-timer]'))
		const span = 2 * DAY + 3 * HOUR + 4 * MINUTE + 5500
		host.setAttribute('data-vn-timer-deadline', new Date(Date.now() + span).toISOString())
		host.setAttribute('data-vn-timer-duration', String(4 * DAY))
		const events = createRecorder<readonly [Event]>()
		for (const name of Object.values(VENEER_TIMER_EVENTS))
			host.addEventListener(name, events.handler)
		const timer = createVeneerTimer(host)
		try {
			expect(timer.phase).toBe('active')
			expect(Math.abs(timer.time - span)).toBeLessThan(100)
			expect(
				[...host.querySelectorAll('[data-vn-timer-value]')].map((part) => part.textContent),
			).toStrictEqual(['02', '03', '04', '06'])
			expect(
				[...host.querySelectorAll('[data-vn-timer-word]')].map((part) => part.textContent),
			).toStrictEqual(['days', 'hours', 'minutes', 'seconds'])
			expect(host.querySelector('[data-vn-timer-text]')?.textContent).toBe('51:04:06')
			const progress = requireValue(host.querySelector('progress'))
			expect(progress.max).toBe(4 * DAY)
			expect(Math.abs(progress.value - span)).toBeLessThan(100)
			timer.start()
			timer.pause()
			timer.resume()
			timer.lap()
			timer.clear()
			expect([timer.phase, timer.laps, events.count]).toStrictEqual(['active', [], 0])
			expect(requireValue(root.querySelector<HTMLElement>('#timer-next')).hidden).toBe(true)
		} finally {
			timer.destroy()
			root.remove()
		}
	})

	it('takes the deadline as a date and what follows as an element from its options', async () => {
		const host = document.createElement('div')
		const next = document.createElement('p')
		const deadline = new Date(Date.now() + 400)
		const timer = createVeneerTimer(host, { deadline, next })
		try {
			expect([timer.phase, next.hidden]).toStrictEqual(['active', true])
			expect(timer.time).toBeLessThanOrEqual(400)
			await waitForCondition('the deadline passes', () => timer.phase === 'ended')
			expect(Date.now()).toBeGreaterThanOrEqual(deadline.getTime())
			expect(next.hidden).toBe(false)
		} finally {
			timer.destroy()
		}
	})

	it('shows what follows at once and reports the end when the deadline has passed', () => {
		const root = render(FIXTURE)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-timer]'))
		host.setAttribute('data-vn-timer-deadline', '2026-10-07T17:00:00Z')
		host.setAttribute('data-vn-timer-marks', '60000')
		const ends = createRecorder<readonly [Event]>()
		const marks = createRecorder<readonly [Event]>()
		const timer = createVeneerTimer(host, { on: { end: ends.handler, mark: marks.handler } })
		try {
			expect([timer.phase, timer.time, ends.count, marks.count]).toStrictEqual(['ended', 0, 1, 0])
			expect(requireValue(root.querySelector<HTMLElement>('#timer-next')).hidden).toBe(false)
			expect(
				[...host.querySelectorAll('[data-vn-timer-value]')].map((part) => part.textContent),
			).toStrictEqual(['00', '00', '00', '00'])
			// A deadline names no span, so a bar without a duration stays as the page wrote it.
			expect(host.querySelector('progress')?.hasAttribute('value')).toBe(false)
		} finally {
			timer.destroy()
			root.remove()
		}
	})

	it.each([
		['en', DAY + HOUR, ['day', 'hour', 'minutes', 'seconds']],
		['en', 2 * DAY + MINUTE, ['days', 'hours', 'minute', 'seconds']],
		['de', DAY + 2 * HOUR, ['Tag', 'Stunden', 'Minuten', 'Sekunden']],
	] as const)('writes the unit words of the language %s for %d ms', (language, duration, words) => {
		const root = render(FIXTURE)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-timer]'))
		host.lang = language
		const timer = createVeneerTimer(host, { duration })
		try {
			expect(
				[...host.querySelectorAll('[data-vn-timer-word]')].map((part) => part.textContent),
			).toStrictEqual(words)
		} finally {
			timer.destroy()
			root.remove()
		}
	})

	it('shows the right time after a sleep, and reports the last mark it slept past alone', async () => {
		const root = render(FIXTURE)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-timer]'))
		const marks = createRecorder<readonly [VeneerTimerEventMap['mark']]>()
		const timer = createVeneerTimer(host, {
			duration: 4000,
			marks: [3000, 2000],
			on: { mark: marks.handler },
		})
		try {
			timer.start()
			const wake = performance.now() + 2300
			// A blocked thread runs no timer, as a page that sleeps does.
			while (performance.now() < wake);
			await waitForCondition('the page wakes', () => marks.count > 0)
			expect(marks.calls.map(([event]) => event.detail.mark)).toStrictEqual([2000])
			expect(host.querySelector('[data-vn-timer-value="second"]')?.textContent).toBe('02')
		} finally {
			timer.destroy()
			root.remove()
		}
	})

	it('writes no running text while its page is hidden, reports its mark and ends there on time, and writes at the return', async () => {
		const page = document.implementation.createHTMLDocument('Hidden')
		expect(page.visibilityState).toBe('hidden')
		page.body.innerHTML = FIXTURE
		const host = requireValue(page.querySelector<HTMLElement>('[data-vn-timer]'))
		const text = requireValue(host.querySelector('[data-vn-timer-text]'))
		const watch = createVeneerTimer(host)
		const other = page.createElement('div')
		const ends = createRecorder<readonly [Event]>()
		const marks = createRecorder<readonly [VeneerTimerEventMap['mark']]>()
		const timer = createVeneerTimer(other, {
			duration: 1200,
			marks: [600],
			on: { end: ends.handler, mark: marks.handler },
		})
		try {
			watch.start()
			timer.start()
			await waitForCondition('the hidden timer reaches its mark', () => marks.count === 1)
			expect(marks.calls[0]?.[0].detail).toStrictEqual({ mark: 600 })
			expect([ends.count, timer.time <= 600]).toStrictEqual([0, true])
			await waitForCondition('the hidden timer ends', () => ends.count === 1, { budget: 4000 })
			expect([marks.count, timer.time]).toStrictEqual([1, 0])
			expect(watch.time).toBeGreaterThan(1000)
			expect(text.textContent).toBe('00:00:00')
			// The live page adopts the host, so the same listener reads a visible page.
			document.body.append(host)
			page.dispatchEvent(new Event('visibilitychange'))
			expect(text.textContent).toBe('00:00:01')
			await waitForCondition('the text runs on', () => text.textContent.startsWith('00:00:02'))
		} finally {
			watch.destroy()
			timer.destroy()
			host.remove()
		}
	})

	it.each([
		{ 'data-vn-timer-duration': '0' },
		{ 'data-vn-timer-duration': '5m' },
		{ 'data-vn-timer-deadline': 'soon' },
		{ 'data-vn-timer-marks': '60000 x' },
		{ 'data-vn-timer-marks': '-1' },
		{ 'data-vn-timer-next': 'nothing' },
	])('refuses the markup %o and retains no ownership', (attributes) => {
		const host = document.createElement('div')
		for (const [name, value] of Object.entries(attributes)) host.setAttribute(name, value)
		expect(() => createVeneerTimer(host)).toThrow(
			expect.objectContaining({ code: 'TIMER_OPTIONS' }),
		)
		expect(new VeneerRegistry(document).component(createVeneerTimerPlugin(), host)).toBeUndefined()
	})

	it('refuses an option of another name or form with TIMER_OPTIONS', () => {
		const host = document.createElement('div')
		for (const options of [
			{ duration: 0 },
			{ duration: '5000' },
			{ duration: 5000, marks: [0] },
			{ duration: 5000, marks: 1000 },
			{ deadline: '2026-10-07T17:00:00Z' },
			{ deadline: new Date('soon') },
			{ next: 'timer-next' },
			{ on: 'start' },
			{ length: 5000 },
		])
			expect(
				attempt(() => Reflect.apply(createVeneerTimer, undefined, [host, options])),
			).toMatchObject({ success: false, error: { code: 'TIMER_OPTIONS' } })
		host.setAttribute('data-vn-timer-next', 'nothing')
		expect(() => createVeneerTimer(host)).toThrow(
			expect.objectContaining({ code: 'TIMER_OPTIONS' }),
		)
	})

	it('calls each listener of on for its own event alone', () => {
		const host = document.createElement('div')
		const calls = createRecorder<readonly [string, string]>()
		const timer = createVeneerTimer(host, {
			on: {
				start: ({ type }) => calls.handler('start', type),
				pause: ({ type }) => calls.handler('pause', type),
				resume: ({ type }) => calls.handler('resume', type),
				lap: ({ type }) => calls.handler('lap', type),
				mark: ({ type }) => calls.handler('mark', type),
				end: ({ type }) => calls.handler('end', type),
				clear: ({ type }) => calls.handler('clear', type),
			},
		})
		try {
			for (const name of Object.values(VENEER_TIMER_EVENTS)) host.dispatchEvent(new Event(name))
			expect(calls.calls.map(([name, type]) => `${name} ${type}`).toSorted()).toStrictEqual(
				['clear', 'end', 'lap', 'mark', 'pause', 'resume', 'start'].map(
					(name) => `${name} ${name}.vn.timer`,
				),
			)
		} finally {
			timer.destroy()
		}
	})

	it('reports every transition one time through events that cannot be canceled', async () => {
		const host = document.createElement('div')
		const events = createRecorder<readonly [Event]>()
		for (const name of Object.values(VENEER_TIMER_EVENTS))
			host.addEventListener(name, events.handler)
		const watch = createVeneerTimer(host)
		const steps = ['start', 'lap', 'pause', 'resume', 'clear'] as const
		try {
			for (const step of steps) watch[step]()
		} finally {
			watch.destroy()
		}
		const timer = createVeneerTimer(host, { duration: 1100, marks: [900] })
		try {
			timer.start()
			await waitForCondition('the timer ends', () => timer.phase === 'ended', { budget: 4000 })
		} finally {
			timer.destroy()
		}
		expect(events.calls.map(([event]) => event.type)).toStrictEqual(
			[...steps, 'start', 'mark', 'end'].map((name) => `${name}.vn.timer`),
		)
		expect(events.calls.filter(([event]) => event.cancelable || !event.bubbles)).toStrictEqual([])
	})

	it.each(['start', 'mark', 'end'] as const)(
		'writes nothing after a %s listener destroys the timer',
		async (name) => {
			const host = document.createElement('div')
			host.innerHTML = '<span data-vn-timer-text></span>'
			const timer = createVeneerTimer(host, { duration: 1100, marks: [900] })
			host.addEventListener(VENEER_TIMER_EVENTS[name], () => timer.destroy(), { once: true })
			timer.start()
			await waitForCondition('the listener destroys the timer', () => timer.destroyed, {
				budget: 4000,
			})
			const text = host.textContent
			await waitForDelay(1200)
			expect(host.textContent).toBe(text)
		},
	)

	it('restores what follows, holds its time, and answers nothing after destroy', async () => {
		const root = render(FIXTURE)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-timer]'))
		const next = requireValue(root.querySelector<HTMLElement>('#timer-next'))
		const timer = createVeneerTimer(host, { duration: 5000 })
		try {
			expect(next.hidden).toBe(true)
			timer.start()
			await waitForDelay(120)
			const parts = host.innerHTML
			timer.destroy()
			timer.destroy()
			expect(host.innerHTML).toBe(parts)
			expect([
				host.querySelector('[data-vn-timer-text]')?.textContent,
				host.querySelector('progress')?.max,
			]).toStrictEqual(['00:00:05', 5000])
			const markup = root.innerHTML
			const held = timer.time
			expect([timer.destroyed, timer.phase, next.hidden]).toStrictEqual([true, 'paused', false])
			timer.resume()
			timer.start()
			timer.lap()
			timer.clear()
			timer.pause()
			await waitForDelay(1100)
			expect([timer.time, timer.laps, root.innerHTML]).toStrictEqual([held, [], markup])
		} finally {
			timer.destroy()
			root.remove()
		}
	})

	it('rolls back a throwing hook getter and preserves its error', () => {
		const root = render(FIXTURE)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-timer]'))
		const markup = root.innerHTML
		const failure = new Error('Hook getter failed')
		const registry = new VeneerRegistry(document)
		const plugin = createVeneerTimerPlugin()
		const context = registry.context(plugin)
		const owned = createRecorder<readonly [VeneerTimerInterface]>()
		try {
			const result = attempt(
				() =>
					new VeneerTimer(
						host,
						{
							...context,
							own: (component) => {
								context.own(component)
								owned.handler(component)
							},
						},
						{
							on: {
								get end(): never {
									throw failure
								},
							},
						},
					),
			)
			expect(result.success ? undefined : result.error).toBe(failure)
			expect(requireValue(owned.calls[0])[0].destroyed).toBe(true)
			expect(registry.component(plugin, host)).toBeUndefined()
			expect(root.innerHTML).toBe(markup)
		} finally {
			root.remove()
		}
	})
})

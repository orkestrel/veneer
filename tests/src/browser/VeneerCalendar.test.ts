import type { VeneerCalendarEventMap, VeneerCalendarRange } from '@src/browser'
import { attempt } from '@orkestrel/contract'
import { createForm } from '@orkestrel/form'
import {
	VENEER_CALENDAR_EVENTS,
	VeneerCalendar,
	VeneerRegistry,
	createVeneerCalendar,
	createVeneerCalendarPlugin,
	createVeneerForm,
} from '@src/browser'
import { createRecorder, requireValue, waitForDelay } from '@orkestrel/test'
import { pressKeys, readAccessibilityNode, render, sendProtocol } from '@orkestrel/test/browser'
import { describe, expect, it } from 'vitest'
import { userEvent } from 'vitest/browser'
import { findCalendarDay, readCalendarDays } from '../../setupBrowser.js'

const FIXTURE = `
	<div lang="en-GB">
		<button type="button" commandfor="calendar-host" command="--previous">Previous</button>
		<button type="button" commandfor="calendar-host" command="--today">Today</button>
		<button type="button" commandfor="calendar-host" command="--next">Next</button>
		<div id="calendar-host" data-vn-calendar data-vn-calendar-month="2027-03"></div>
		<ul id="calendar-entries">
			<li><time datetime="2027-03-03">2027-03-03</time> Load NL-4116</li>
			<li><time datetime="2027-03-03T14:00">14:00</time> Carrier call</li>
			<li><time datetime="2027-03-05">2027-03-05</time> Rate review</li>
			<li><time datetime="08:00">08:00</time> Every day</li>
		</ul>
	</div>
`

describe('VeneerCalendar', () => {
	it('draws six weeks of a month as a named grid of day buttons in the language of the host', async () => {
		const root = render(FIXTURE)
		const host = requireValue(root.querySelector<HTMLElement>('#calendar-host'))
		const calendar = createVeneerCalendar(host)
		try {
			expect([calendar.element, calendar.month, calendar.value, calendar.destroyed]).toStrictEqual([
				host,
				'2027-03',
				undefined,
				false,
			])
			const table = requireValue(host.querySelector('table'))
			expect([table.getAttribute('role'), table.caption?.textContent]).toStrictEqual([
				'grid',
				'March 2027',
			])
			const grid = await readAccessibilityNode(table)
			expect([grid.role, grid.name]).toStrictEqual(['grid', 'March 2027'])
			expect([...table.querySelectorAll('th')].map((cell) => cell.textContent)).toStrictEqual([
				'Mon',
				'Tue',
				'Wed',
				'Thu',
				'Fri',
				'Sat',
				'Sun',
			])
			expect(
				[...table.querySelectorAll('th')].map((cell) => cell.getAttribute('aria-label')).at(2),
			).toBe('Wednesday')
			expect([...table.querySelectorAll('tbody tr')].map((row) => row.childElementCount)).toEqual(
				Array.from({ length: 6 }, () => 7),
			)
			const days = readCalendarDays(host)
			expect([days[0], days.at(-1), days.length]).toStrictEqual(['2027-03-01', '2027-04-11', 42])
			expect(readCalendarDays(host, '.calendar-day-outside')).toStrictEqual(days.slice(31))
			const day = await readAccessibilityNode(findCalendarDay(host, '2027-03-03'))
			expect([day.role, day.name]).toStrictEqual(['button', 'Wednesday, 3 March 2027'])
			expect(readCalendarDays(host, '[tabindex="0"]')).toStrictEqual(['2027-03-01'])
		} finally {
			calendar.destroy()
			root.remove()
		}
	})

	it.each([
		['de', 'März 2027', 'Mo', 'Mittwoch, 3. März 2027', '2027-03-01', '3'],
		['en-US', 'March 2027', 'Sun', 'Wednesday, March 3, 2027', '2027-02-28', '3'],
		['ar-EG', 'مارس ٢٠٢٧', 'السبت', 'الأربعاء، ٣ مارس ٢٠٢٧', '2027-02-27', '٣'],
	])(
		'names the month, the weekdays, and the days, and starts the week, as %s writes them',
		(lang, caption, weekday, name, first, numeral) => {
			const root = render(FIXTURE)
			const host = requireValue(root.querySelector<HTMLElement>('#calendar-host'))
			const calendar = createVeneerCalendar(host)
			try {
				// The parent of the host writes British English, until the host names its own language.
				expect(findCalendarDay(host, '2027-03-03').getAttribute('aria-label')).toBe(
					'Wednesday, 3 March 2027',
				)
				host.lang = lang
				calendar.refresh()
				expect(host.querySelector('caption')?.textContent).toBe(caption)
				expect(host.querySelector('th')?.textContent).toBe(weekday)
				expect(findCalendarDay(host, '2027-03-03').getAttribute('aria-label')).toBe(name)
				expect(findCalendarDay(host, '2027-03-03').textContent).toBe(numeral)
				expect(readCalendarDays(host)[0]).toBe(first)
			} finally {
				calendar.destroy()
				root.remove()
			}
		},
	)

	it('opens on the present month, and marks the present day alone as the current date', async () => {
		const root = render('<div id="calendar-host"></div>')
		const host = requireValue(root.querySelector<HTMLElement>('#calendar-host'))
		const presents = createRecorder<readonly [string]>()
		try {
			// The two zones stand 26 hours apart, so they never share a day.
			for (const timezoneId of ['Pacific/Kiritimati', 'Etc/GMT+12']) {
				await sendProtocol('Emulation.setTimezoneOverride', { timezoneId })
				// Swedish writes a day as the engine does.
				const today = new Date().toLocaleDateString('sv-SE')
				const calendar = createVeneerCalendar(host)
				presents.handler(today)
				expect(calendar.month).toBe(today.slice(0, 7))
				expect(readCalendarDays(root, '[aria-current="date"]')).toStrictEqual([today])
				expect(readCalendarDays(root, '[tabindex="0"]')).toStrictEqual([today])
				calendar.destroy()
			}
			expect(new Set(presents.calls.map(([today]) => today)).size).toBe(2)
		} finally {
			await sendProtocol('Emulation.setTimezoneOverride', { timezoneId: '' })
			root.remove()
		}
	})

	it('reads the marks, the language, and the present day, and asks the refuse function, again at refresh', async () => {
		const root = render('<div id="calendar-host" data-vn-calendar-refuse="2027-03-10"></div>')
		const host = requireValue(root.querySelector<HTMLElement>('#calendar-host'))
		const refused = new Set(['2027-03-02'])
		const marks = new Map<string, number>()
		const booted = createVeneerCalendar(host, { month: '2027-03' })
		try {
			// The attribute is read one time, so its later value refuses no other day.
			host.setAttribute('data-vn-calendar-refuse', '2027-03-11')
			booted.refresh()
			expect(readCalendarDays(host, '[aria-disabled="true"]')).toStrictEqual(['2027-03-10'])
		} finally {
			booted.destroy()
		}
		const calendar = createVeneerCalendar(host, {
			month: '2027-03',
			marks,
			refuse: (day) => refused.has(day),
		})
		try {
			refused.add('2027-03-04')
			marks.set('2027-03-05', 1)
			host.lang = 'de'
			calendar.refresh()
			expect(readCalendarDays(host, '[aria-disabled="true"]')).toStrictEqual([
				'2027-03-02',
				'2027-03-04',
			])
			expect(readCalendarDays(host, '.calendar-day-marked')).toStrictEqual(['2027-03-05'])
			expect(host.querySelector('caption')?.textContent).toBe('März 2027')
			const presents = createRecorder<readonly [string]>()
			for (const timezoneId of ['Pacific/Kiritimati', 'Etc/GMT+12']) {
				await sendProtocol('Emulation.setTimezoneOverride', { timezoneId })
				const today = new Date().toLocaleDateString('sv-SE')
				presents.handler(today)
				calendar.select(today)
				calendar.refresh()
				expect(readCalendarDays(host, '[aria-current="date"]')).toStrictEqual([today])
			}
			expect(new Set(presents.calls.map(([today]) => today)).size).toBe(2)
		} finally {
			await sendProtocol('Emulation.setTimezoneOverride', { timezoneId: '' })
			calendar.destroy()
			root.remove()
		}
	})

	it.each([
		['{ArrowRight}', '2027-03-31', '2027-04-01'],
		['{ArrowLeft}', '2027-03-01', '2027-02-28'],
		['{ArrowDown}', '2027-03-29', '2027-04-05'],
		['{ArrowUp}', '2027-03-10', '2027-03-03'],
		['{Home}', '2027-03-10', '2027-03-08'],
		['{End}', '2027-03-10', '2027-03-14'],
		['{PageUp}', '2027-03-31', '2027-02-28'],
		['{PageDown}', '2027-03-31', '2027-04-30'],
		['{Shift>}{PageUp}{/Shift}', '2027-03-10', '2026-03-10'],
		['{Shift>}{PageDown}{/Shift}', '2027-03-10', '2028-03-10'],
	])(
		'moves the focus with %s from %s to %s, with one Tab stop, and the view follows it',
		async (key, from, to) => {
			const root = render(FIXTURE)
			const host = requireValue(root.querySelector<HTMLElement>('#calendar-host'))
			const views = createRecorder<readonly [VeneerCalendarEventMap['view']]>()
			const calendar = createVeneerCalendar(host, { on: { view: views.handler } })
			try {
				calendar.select(from)
				findCalendarDay(host, from).focus()
				await pressKeys(key)
				expect(document.activeElement).toBe(findCalendarDay(host, to))
				expect(readCalendarDays(host, '[tabindex="0"]')).toStrictEqual([to])
				expect(calendar.month).toBe(to.slice(0, 7))
				expect(views.calls.map(([{ detail }]) => detail.month)).toStrictEqual(
					[to.slice(0, 7)].filter((month) => month !== '2027-03'),
				)
				expect(calendar.value?.start).toBe(from)
			} finally {
				calendar.destroy()
				root.remove()
			}
		},
	)

	it('turns the horizontal arrow keys around in a right-to-left host, and leaves a key with Control to the browser', async () => {
		const root = render(FIXTURE)
		const host = requireValue(root.querySelector<HTMLElement>('#calendar-host'))
		host.dir = 'rtl'
		const calendar = createVeneerCalendar(host)
		try {
			calendar.select('2027-03-10')
			findCalendarDay(host, '2027-03-10').focus()
			await pressKeys('{ArrowLeft}')
			expect(document.activeElement).toBe(findCalendarDay(host, '2027-03-11'))
			await pressKeys('{ArrowRight}{ArrowRight}')
			expect(document.activeElement).toBe(findCalendarDay(host, '2027-03-09'))
			const press = new KeyboardEvent('keydown', {
				key: 'ArrowDown',
				ctrlKey: true,
				bubbles: true,
				cancelable: true,
			})
			findCalendarDay(host, '2027-03-09').dispatchEvent(press)
			expect(press.defaultPrevented).toBe(false)
			expect(document.activeElement).toBe(findCalendarDay(host, '2027-03-09'))
		} finally {
			calendar.destroy()
			root.remove()
		}
	})

	it('changes the month from the Previous, Next, and Today buttons a page writes, and leaves the focus on them', async () => {
		const root = render(FIXTURE)
		const host = requireValue(root.querySelector<HTMLElement>('#calendar-host'))
		const present = new Date().toLocaleDateString('sv-SE')
		const [previous, today, next] = root.querySelectorAll('button')
		const views = createRecorder<readonly [string, string | null]>()
		const calendar = createVeneerCalendar(host, {
			on: { view: ({ detail }) => views.handler(detail.month, caption.textContent) },
		})
		const caption = requireValue(host.querySelector('caption'))
		try {
			for (const button of [next, next, previous, today, today])
				await userEvent.click(requireValue(button))
			expect(document.activeElement).toBe(today)
			expect(views.calls).toStrictEqual([
				['2027-04', 'April 2027'],
				['2027-05', 'May 2027'],
				['2027-04', 'April 2027'],
				[
					present.slice(0, 7),
					new Date().toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }),
				],
			])
			expect([host.contains(caption), caption.getAttribute('aria-live')]).toStrictEqual([
				true,
				'polite',
			])
			expect(readCalendarDays(host, '[tabindex="0"]')).toStrictEqual([present])
			expect(calendar.value).toBeUndefined()
		} finally {
			calendar.destroy()
			root.remove()
		}
	})

	it('chooses one day from a press, Enter, and Space, and reports each through select and change', async () => {
		const root = render(FIXTURE)
		const host = requireValue(root.querySelector<HTMLElement>('#calendar-host'))
		const events = createRecorder<readonly [string, VeneerCalendarRange | undefined]>()
		const calendar = createVeneerCalendar(host, {
			on: {
				select: ({ detail }) => events.handler('select', detail.value),
				change: ({ detail }) => events.handler('change', detail.value),
			},
		})
		try {
			await userEvent.click(findCalendarDay(host, '2027-03-03'))
			await pressKeys('{ArrowRight}{Enter}')
			await pressKeys('{ArrowRight} ')
			const days = ['2027-03-03', '2027-03-04', '2027-03-05']
			expect(events.calls).toStrictEqual(
				days.flatMap((day) =>
					['select', 'change'].map((name) => [name, { start: day, end: day }] as const),
				),
			)
			expect(readCalendarDays(host, '.active')).toStrictEqual(['2027-03-05'])
			// The cell alone says the state, as calendar-34 and calendar-35 of calendar.md rule.
			expect(readCalendarDays(host, 'td[aria-selected="true"] > *')).toStrictEqual(['2027-03-05'])
			expect(readCalendarDays(host, 'td[aria-selected="false"] > *')).toHaveLength(41)
			expect(host.querySelectorAll('[aria-pressed]')).toHaveLength(0)
			// A day that is chosen already changes nothing.
			events.clear()
			expect(calendar.select('2027-03-05')).toBe(true)
			expect(events.calls.map(([name]) => name)).toStrictEqual(['select'])
			// A call chooses another day as a press does.
			events.clear()
			expect(calendar.select('2027-03-08')).toBe(true)
			expect(events.calls).toStrictEqual([
				['select', { start: '2027-03-08', end: '2027-03-08' }],
				['change', { start: '2027-03-08', end: '2027-03-08' }],
			])
			expect(readCalendarDays(host, '.active')).toStrictEqual(['2027-03-08'])
			await userEvent.click(findCalendarDay(host, '2027-04-02'))
			expect([calendar.month, calendar.value?.start]).toStrictEqual(['2027-04', '2027-04-02'])
			expect(document.activeElement).toBe(findCalendarDay(host, '2027-04-02'))
		} finally {
			calendar.destroy()
			root.remove()
		}
	})

	it('keeps the choice when a select handler prevents it, and drops it in clear', () => {
		const root = render(FIXTURE)
		const host = requireValue(root.querySelector<HTMLElement>('#calendar-host'))
		const changes = createRecorder<readonly [VeneerCalendarEventMap['change']]>()
		const former = createRecorder<readonly [string | undefined]>()
		const calendar = createVeneerCalendar(host, {
			on: { change: changes.handler, select: () => former.handler(calendar.value?.start) },
		})
		try {
			expect(calendar.select('2027-03-03')).toBe(true)
			host.addEventListener(VENEER_CALENDAR_EVENTS.select, (event) => event.preventDefault(), {
				once: true,
			})
			expect(calendar.select('2027-03-04')).toBe(false)
			expect(calendar.value).toStrictEqual({ start: '2027-03-03', end: '2027-03-03' })
			expect(former.calls).toStrictEqual([[undefined], ['2027-03-03']])
			calendar.clear()
			calendar.clear()
			expect(calendar.value).toBeUndefined()
			expect(readCalendarDays(host, '.active')).toStrictEqual([])
			expect(changes.calls.map(([{ detail }]) => detail.value)).toStrictEqual([
				{ start: '2027-03-03', end: '2027-03-03' },
				undefined,
			])
		} finally {
			calendar.destroy()
			root.remove()
		}
	})

	it('chooses a range in two presses in either order, paints the days between, and starts again at the third', async () => {
		const root = render(FIXTURE)
		const host = requireValue(root.querySelector<HTMLElement>('#calendar-host'))
		host.setAttribute('data-vn-calendar-ranged', '')
		const calendar = createVeneerCalendar(host)
		try {
			expect(host.querySelector('table')?.getAttribute('aria-multiselectable')).toBe('true')
			await userEvent.click(findCalendarDay(host, '2027-03-11'))
			expect(calendar.value).toStrictEqual({ start: '2027-03-11', end: '2027-03-11' })
			await userEvent.click(findCalendarDay(host, '2027-03-08'))
			expect(calendar.value).toStrictEqual({ start: '2027-03-08', end: '2027-03-11' })
			expect(readCalendarDays(host, '.active')).toStrictEqual(['2027-03-08', '2027-03-11'])
			expect(readCalendarDays(host, '.calendar-day-between')).toStrictEqual([
				'2027-03-09',
				'2027-03-10',
			])
			expect(readCalendarDays(host, 'td[aria-selected="true"] > *')).toStrictEqual([
				'2027-03-08',
				'2027-03-09',
				'2027-03-10',
				'2027-03-11',
			])
			expect(readCalendarDays(host, 'td[aria-selected="false"] > *')).toHaveLength(38)
			expect(host.querySelectorAll('[aria-pressed]')).toHaveLength(0)
			await userEvent.click(findCalendarDay(host, '2027-03-15'))
			expect(calendar.value).toStrictEqual({ start: '2027-03-15', end: '2027-03-15' })
			expect(readCalendarDays(host, '.calendar-day-between')).toStrictEqual([])
			// The second press on the same day closes a range of one day.
			expect(calendar.select('2027-03-15')).toBe(true)
			expect(calendar.select('2027-03-17')).toBe(true)
			expect(calendar.value).toStrictEqual({ start: '2027-03-17', end: '2027-03-17' })
		} finally {
			calendar.destroy()
			root.remove()
		}
	})

	it('refuses the days outside its limits and the days a page names, keeps them in the arrow order, and takes no range across one', async () => {
		const root = render(FIXTURE)
		const host = requireValue(root.querySelector<HTMLElement>('#calendar-host'))
		for (const [name, value] of [
			['ranged', ''],
			['min', '2027-03-03'],
			['max', '2027-03-20'],
			['refuse', '2027-03-10  2027-03-11'],
		])
			host.setAttribute(`data-vn-calendar-${name}`, requireValue(value))
		const selects = createRecorder<readonly [Event]>()
		const calendar = createVeneerCalendar(host, { on: { select: selects.handler } })
		try {
			expect(readCalendarDays(host, ':not([aria-disabled="true"])')).toStrictEqual(
				readCalendarDays(host).filter(
					(day) =>
						day >= '2027-03-03' &&
						day <= '2027-03-20' &&
						!['2027-03-10', '2027-03-11'].includes(day),
				),
			)
			expect(host.querySelectorAll('button:disabled')).toHaveLength(0)
			for (const day of ['2027-03-02', '2027-03-10', '2027-03-21', '2027-02-30', 'Wednesday'])
				expect(calendar.select(day)).toBe(false)
			await userEvent.click(findCalendarDay(host, '2027-03-09'))
			await pressKeys('{ArrowRight}{Enter}')
			expect(document.activeElement).toBe(findCalendarDay(host, '2027-03-10'))
			expect(calendar.value).toStrictEqual({ start: '2027-03-09', end: '2027-03-09' })
			expect(calendar.select('2027-03-12')).toBe(false)
			expect(selects.count).toBe(1)
			// The refused second press leaves the range open.
			expect(calendar.select('2027-03-05')).toBe(true)
			expect(calendar.value).toStrictEqual({ start: '2027-03-05', end: '2027-03-09' })
		} finally {
			calendar.destroy()
			root.remove()
		}
	})

	it('refuses the days a function of the page refuses', () => {
		const root = render(FIXTURE)
		const host = requireValue(root.querySelector<HTMLElement>('#calendar-host'))
		const calendar = createVeneerCalendar(host, { refuse: (day) => day.endsWith('7') })
		try {
			expect(readCalendarDays(host, '[aria-disabled="true"]')).toStrictEqual([
				'2027-03-07',
				'2027-03-17',
				'2027-03-27',
				'2027-04-07',
			])
		} finally {
			calendar.destroy()
			root.remove()
		}
	})

	it('marks each day that holds entries, says their count in its name, and counts them again at refresh', async () => {
		const root = render(FIXTURE)
		const host = requireValue(root.querySelector<HTMLElement>('#calendar-host'))
		host.setAttribute('data-vn-calendar-marks', 'calendar-entries')
		const list = requireValue(root.querySelector('#calendar-entries'))
		const plugin = createVeneerCalendarPlugin({ marks: new Map([['2027-03-20', 9]]) })
		const calendar = plugin.create(host, new VeneerRegistry(document))
		try {
			expect(readCalendarDays(host, '.calendar-day-marked')).toStrictEqual([
				'2027-03-03',
				'2027-03-05',
			])
			expect((await readAccessibilityNode(findCalendarDay(host, '2027-03-03'))).name).toBe(
				'Wednesday, 3 March 2027, 2 entries',
			)
			expect((await readAccessibilityNode(findCalendarDay(host, '2027-03-05'))).name).toBe(
				'Friday, 5 March 2027, 1 entry',
			)
			findCalendarDay(host, '2027-03-03').focus()
			list.firstElementChild?.remove()
			list.insertAdjacentHTML('beforeend', '<li><time datetime="2027-03-09"></time></li>')
			calendar.refresh()
			expect(readCalendarDays(host, '.calendar-day-marked')).toStrictEqual([
				'2027-03-03',
				'2027-03-05',
				'2027-03-09',
			])
			expect(findCalendarDay(host, '2027-03-03').getAttribute('aria-label')).toBe(
				'Wednesday, 3 March 2027, 1 entry',
			)
			expect(document.activeElement).toBe(
				findCalendarDay(host, readCalendarDays(host, '[tabindex="0"]')[0] ?? ''),
			)
		} finally {
			calendar.destroy()
			root.remove()
		}
	})

	it('draws the next month and reports its events after the page removes the list of marks', async () => {
		const root = render(FIXTURE)
		const host = requireValue(root.querySelector<HTMLElement>('#calendar-host'))
		host.setAttribute('data-vn-calendar-marks', 'calendar-entries')
		const events = createRecorder<readonly [string]>()
		const calendar = createVeneerCalendar(host, {
			on: {
				view: ({ detail }) => events.handler(detail.month),
				change: ({ detail }) => events.handler(detail.value?.start ?? ''),
			},
		})
		try {
			requireValue(root.querySelector('#calendar-entries')).remove()
			await userEvent.click(requireValue(root.querySelector('[command="--next"]')))
			expect(host.querySelector('caption')?.textContent).toBe('April 2027')
			expect(readCalendarDays(host).at(-1)).toBe('2027-05-09')
			expect(calendar.select('2027-05-03')).toBe(true)
			expect(events.calls).toStrictEqual([['2027-04'], ['2027-05'], ['2027-05-03']])
			calendar.refresh()
			expect(readCalendarDays(host, '.calendar-day-marked')).toStrictEqual([])
		} finally {
			calendar.destroy()
			root.remove()
		}
	})

	it('takes the marks of an option over its attribute, and the words a page gives for a count', () => {
		const root = render(FIXTURE)
		const host = requireValue(root.querySelector<HTMLElement>('#calendar-host'))
		host.setAttribute('data-vn-calendar-marks', 'calendar-entries')
		const marks = new Map([['2027-03-08', 3]])
		const calendar = createVeneerCalendar(host, { marks, describe: (count) => `${count} loads` })
		try {
			expect(readCalendarDays(host, '.calendar-day-marked')).toStrictEqual(['2027-03-08'])
			marks.set('2027-03-09', 1).set('2027-03-08', 0)
			calendar.refresh()
			expect(readCalendarDays(host, '.calendar-day-marked')).toStrictEqual(['2027-03-09'])
			expect(findCalendarDay(host, '2027-03-09').getAttribute('aria-label')).toBe(
				'Tuesday, 9 March 2027, 1 loads',
			)
		} finally {
			calendar.destroy()
			root.remove()
		}
	})

	it.each([
		['month', '2027-13'],
		['month', 'March'],
		['min', '2027-02-30'],
		['max', '2027-3-1'],
		['refuse', '2027-03-10 Monday'],
		['marks', 'calendar-nowhere'],
	])(
		'refuses a data-vn-calendar-%s of %s with CALENDAR_OPTIONS and leaves the host as it was',
		(name, value) => {
			const root = render(FIXTURE)
			const host = requireValue(root.querySelector<HTMLElement>('#calendar-host'))
			host.setAttribute(`data-vn-calendar-${name}`, value)
			const before = host.outerHTML
			try {
				expect(attempt(() => createVeneerCalendar(host))).toMatchObject({
					success: false,
					error: { code: 'CALENDAR_OPTIONS' },
				})
				expect(host.outerHTML).toBe(before)
			} finally {
				root.remove()
			}
		},
	)

	it('refuses an earliest day after the latest one with CALENDAR_OPTIONS', () => {
		expect(
			attempt(() =>
				createVeneerCalendar(document.createElement('div'), {
					min: '2027-03-02',
					max: '2027-03-01',
				}),
			),
		).toMatchObject({ success: false, error: { code: 'CALENDAR_OPTIONS' } })
	})

	it.each([
		['a key that no option has', { depth: 2 }],
		['a month that is no text', { month: 3 }],
		['a day of another form', { min: '3 March 2027' }],
		['a switch that is no boolean', { ranged: 'true' }],
		['refused days in a list', { refuse: ['2027-03-10'] }],
		['marks that are no map', { marks: { '2027-03-10': 1 } }],
		['a sentence that is no function', { describe: 'entries' }],
		['hooks that are no record', { on: 'change' }],
	])('refuses %s with CALENDAR_OPTIONS before it takes the host', (_, options) => {
		const host = document.createElement('div')
		expect(
			attempt(() => Reflect.apply(createVeneerCalendar, undefined, [host, options])),
		).toMatchObject({ success: false, error: { code: 'CALENDAR_OPTIONS' } })
		expect(host.outerHTML).toBe('<div></div>')
	})

	it('takes a mark of no day and a hook of no event where it refuses an option of no name, marks no day, and calls no hook', () => {
		const host = document.createElement('div')
		const strays = createRecorder<readonly [Event]>()
		const options = {
			month: '2027-03',
			marks: new Map([['3 March', 'two']]),
			on: { select: 'chosen', chosen: strays.handler },
		}
		expect(
			attempt(() =>
				Reflect.apply(createVeneerCalendar, undefined, [host, { ...options, chosen: 'two' }]),
			),
		).toMatchObject({ success: false, error: { code: 'CALENDAR_OPTIONS' } })
		expect(
			attempt(() => Reflect.apply(createVeneerCalendar, undefined, [host, options])),
		).toMatchObject({ success: true })
		try {
			expect(readCalendarDays(host, '.calendar-day-marked')).toStrictEqual([])
			findCalendarDay(host, '2027-03-04').click()
			expect(readCalendarDays(host, '.active')).toStrictEqual(['2027-03-04'])
			expect(strays.count).toBe(0)
		} finally {
			new VeneerRegistry(document).component(createVeneerCalendarPlugin(), host)?.destroy()
		}
	})

	it('calls the hook of each event that a choice and a refusal report', () => {
		const events = createRecorder<readonly [Event]>()
		const calendar = createVeneerCalendar(document.createElement('div'), {
			month: '2027-03',
			max: '2027-04-10',
			on: {
				select: events.handler,
				change: events.handler,
				refuse: events.handler,
				view: events.handler,
			},
		})
		calendar.select('2027-04-02')
		calendar.select('2027-04-11')
		calendar.destroy()
		expect(events.calls.map(([{ type }]) => type)).toStrictEqual([
			'select.vn.calendar',
			'view.vn.calendar',
			'change.vn.calendar',
			'refuse.vn.calendar',
		])
	})

	it.each([
		['0000-01', '0000-01-01', 'Saturday', '0000-01-02', ['ArrowLeft', 'PageUp'], 'ArrowRight'],
		['9999-12', '9999-12-31', 'Friday', '9999-12-30', ['ArrowRight', 'PageDown'], 'ArrowLeft'],
	] as const)(
		'draws %s with no day past %s, which the date form cannot write, and stops there',
		(month, last, weekday, inner, outward, inward) => {
			const host = document.createElement('div')
			host.lang = 'en-GB'
			const calendar = createVeneerCalendar(host, { month })
			document.body.append(host)
			try {
				const days = readCalendarDays(host)
				expect(new Set(days).size).toBe(days.length)
				expect([days[0], days.at(-1)]).toContain(last)
				expect(host.querySelectorAll('td')).toHaveLength(42)
				calendar.select(last)
				const day = findCalendarDay(host, last)
				// Each day stands under its own weekday.
				const place = [...host.querySelectorAll('tr')]
					.map((row) => [...row.cells].findIndex((cell) => cell.contains(day)))
					.find((index) => index >= 0)
				expect(host.querySelectorAll('th')[place ?? -1]?.getAttribute('aria-label')).toBe(weekday)
				day.focus()
				for (const key of outward) {
					const press = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
					day.dispatchEvent(press)
					expect(press.defaultPrevented).toBe(true)
				}
				expect([calendar.month, document.activeElement]).toStrictEqual([month, day])
				day.dispatchEvent(new KeyboardEvent('keydown', { key: inward, bubbles: true }))
				expect(document.activeElement).toBe(findCalendarDay(host, inner))
			} finally {
				calendar.destroy()
				host.remove()
			}
		},
	)

	it('removes its table and answers nothing after destroy', async () => {
		const root = render(FIXTURE)
		const host = requireValue(root.querySelector<HTMLElement>('#calendar-host'))
		host.innerHTML = '<p>Pick a day.</p>'
		const before = host.outerHTML
		const events = createRecorder<readonly [Event]>()
		for (const name of Object.values(VENEER_CALENDAR_EVENTS))
			host.addEventListener(name, events.handler)
		const calendar = createVeneerCalendar(host)
		try {
			expect(calendar).toBeInstanceOf(VeneerCalendar)
			expect(host.querySelector('p + table[role="grid"]:last-child')).not.toBeNull()
			calendar.destroy()
			calendar.destroy()
			expect([calendar.destroyed, host.isConnected, host.outerHTML]).toStrictEqual([
				true,
				true,
				before,
			])
			await userEvent.click(requireValue(root.querySelector('button')))
			expect(calendar.select('2027-03-03')).toBe(false)
			calendar.clear()
			calendar.refresh()
			expect([events.count, host.outerHTML]).toStrictEqual([0, before])
		} finally {
			root.remove()
		}
	})

	it.each([
		['select', '2027-03-03'],
		['view', '2027-04-03'],
	] as const)(
		'reports no change of a choice whose %s handler destroys the calendar',
		(name, day) => {
			const root = render(FIXTURE)
			const changes = createRecorder<readonly [Event]>()
			const host = requireValue(root.querySelector<HTMLElement>('#calendar-host'))
			const calendar = createVeneerCalendar(host, { on: { change: changes.handler } })
			host.addEventListener(VENEER_CALENDAR_EVENTS[name], () => calendar.destroy())
			try {
				expect(calendar.select(day)).toBe(false)
				expect([calendar.destroyed, changes.count]).toStrictEqual([true, 0])
			} finally {
				calendar.destroy()
				root.remove()
			}
		},
	)

	it('answers a choice with what its select handler left: a clear chooses nothing, a choice of the same day stands, and each change reports one time', () => {
		const root = render(FIXTURE)
		const calendar = createVeneerCalendar(
			requireValue(root.querySelector<HTMLElement>('#calendar-host')),
		)
		const changes = createRecorder<readonly [Event]>()
		calendar.element.addEventListener('change.vn.calendar', changes.handler)
		try {
			calendar.element.addEventListener('select.vn.calendar', () => calendar.clear(), {
				once: true,
			})
			expect([calendar.select('2027-03-03'), calendar.value, changes.count]).toStrictEqual([
				false,
				undefined,
				0,
			])
			calendar.element.addEventListener('select.vn.calendar', () => calendar.select('2027-03-05'), {
				once: true,
			})
			expect([calendar.select('2027-03-05'), calendar.value?.start, changes.count]).toStrictEqual([
				true,
				'2027-03-05',
				1,
			])
			calendar.element.addEventListener('select.vn.calendar', () => calendar.select('2027-03-08'), {
				once: true,
			})
			expect([calendar.select('2027-03-09'), calendar.value?.start]).toStrictEqual([
				false,
				'2027-03-08',
			])
			// A view handler chooses the same day, and then clears and chooses it, with one report each.
			for (const [day, clears] of [
				['2027-04-02', 0],
				['2027-05-02', 1],
			] as const) {
				const count = changes.count
				calendar.element.addEventListener(
					'view.vn.calendar',
					() => {
						for (let index = 0; index < clears; index += 1) calendar.clear()
						calendar.select(day)
					},
					{ once: true },
				)
				expect([calendar.select(day), calendar.value?.start]).toStrictEqual([true, day])
				expect(changes.count - count).toBe(1 + clears)
			}
		} finally {
			calendar.destroy()
			root.remove()
		}
	})

	it('returns a single-day calendar in a form to no choice and its opening month on reset, reporting each changed aspect once', async () => {
		const root = render(
			'<form><div id="cal-day" data-vn-calendar data-vn-calendar-month="2027-03"></div><button type="reset">Reset</button></form>',
		)
		const form = requireValue(root.querySelector('form'))
		const host = requireValue(root.querySelector<HTMLElement>('#cal-day'))
		const events = createRecorder<readonly [string, string | undefined]>()
		const calendar = createVeneerCalendar(host, {
			on: {
				change: ({ detail }) => events.handler('change', detail.value?.start),
				view: ({ detail }) => events.handler('view', detail.month),
			},
		})
		try {
			// Same month: reports change once and no view.
			expect(calendar.select('2027-03-14')).toBe(true)
			events.clear()
			form.reset()
			await waitForDelay(5)
			expect([calendar.value, calendar.month]).toStrictEqual([undefined, '2027-03'])
			expect(readCalendarDays(host, '.active')).toStrictEqual([])
			expect(readCalendarDays(host, '[tabindex="0"]')).toStrictEqual(['2027-03-01'])
			expect(events.calls).toStrictEqual([['change', undefined]])

			// Another month: reports view once and change once.
			expect(calendar.select('2027-05-09')).toBe(true)
			events.clear()
			form.reset()
			await waitForDelay(5)
			expect([calendar.value, calendar.month]).toStrictEqual([undefined, '2027-03'])
			expect(readCalendarDays(host, '.active')).toStrictEqual([])
			expect(readCalendarDays(host, '[tabindex="0"]')).toStrictEqual(['2027-03-01'])
			expect(events.calls).toStrictEqual([
				['view', '2027-03'],
				['change', undefined],
			])

			// A call of clear reports the empty choice, and keeps the month in view.
			expect(calendar.select('2027-05-09')).toBe(true)
			events.clear()
			calendar.clear()
			expect([calendar.value, calendar.month]).toStrictEqual([undefined, '2027-05'])
			expect(events.calls).toStrictEqual([['change', undefined]])
		} finally {
			calendar.destroy()
			root.remove()
		}
	})

	it('returns a closed range and an open range after its first press to no choice and its opening month on form reset', async () => {
		const root = render(
			'<form><div id="cal-range" data-vn-calendar data-vn-calendar-month="2027-03" data-vn-calendar-ranged></div></form>',
		)
		const form = requireValue(root.querySelector('form'))
		const host = requireValue(root.querySelector<HTMLElement>('#cal-range'))
		const events = createRecorder<readonly [string, VeneerCalendarRange | string | undefined]>()
		const calendar = createVeneerCalendar(host, {
			on: {
				change: ({ detail }) => events.handler('change', detail.value),
				view: ({ detail }) => events.handler('view', detail.month),
			},
		})
		try {
			// Closed range in another month.
			expect(calendar.select('2027-04-08')).toBe(true)
			expect(calendar.select('2027-04-12')).toBe(true)
			events.clear()
			form.reset()
			await waitForDelay(5)
			expect([calendar.value, calendar.month]).toStrictEqual([undefined, '2027-03'])
			expect(readCalendarDays(host, '.active, .calendar-day-between')).toStrictEqual([])
			expect(events.calls).toStrictEqual([
				['view', '2027-03'],
				['change', undefined],
			])

			// Open range after its first press: reset clears it and closes the open state.
			expect(calendar.select('2027-03-10')).toBe(true)
			events.clear()
			form.reset()
			await waitForDelay(5)
			expect([calendar.value, calendar.month]).toStrictEqual([undefined, '2027-03'])
			expect(events.calls).toStrictEqual([['change', undefined]])
			// A press after reset opens a fresh range instead of closing from 2027-03-10.
			expect(calendar.select('2027-03-15')).toBe(true)
			expect(calendar.value).toStrictEqual({ start: '2027-03-15', end: '2027-03-15' })
		} finally {
			calendar.destroy()
			root.remove()
		}
	})

	it('returns a calendar whose month turned with no choice to its opening month on reset, reporting view alone', async () => {
		const root = render(`
			<form>
				<button type="button" commandfor="cal-view" command="--next">Next</button>
				<div id="cal-view" data-vn-calendar data-vn-calendar-month="2027-03"></div>
			</form>
		`)
		const form = requireValue(root.querySelector('form'))
		const host = requireValue(root.querySelector<HTMLElement>('#cal-view'))
		const events = createRecorder<readonly [string, unknown]>()
		const calendar = createVeneerCalendar(host, {
			on: {
				change: ({ detail }) => events.handler('change', detail.value),
				view: ({ detail }) => events.handler('view', detail.month),
			},
		})
		try {
			await userEvent.click(requireValue(form.querySelector('button')))
			expect([calendar.month, calendar.value]).toStrictEqual(['2027-04', undefined])
			events.clear()
			form.reset()
			await waitForDelay(5)
			expect([calendar.month, calendar.value]).toStrictEqual(['2027-03', undefined])
			expect(events.calls).toStrictEqual([['view', '2027-03']])
		} finally {
			calendar.destroy()
			root.remove()
		}
	})

	it('hears nothing outside a form and resolves the closest form at the time of the reset event', async () => {
		const root = render(
			'<form id="a"></form><form id="b"></form><div id="cal-outside" data-vn-calendar data-vn-calendar-month="2027-03"></div>',
		)
		const first = requireValue(root.querySelector<HTMLFormElement>('#a'))
		const second = requireValue(root.querySelector<HTMLFormElement>('#b'))
		const host = requireValue(root.querySelector<HTMLElement>('#cal-outside'))
		const events = createRecorder<readonly [string]>()
		const calendar = createVeneerCalendar(host, {
			on: {
				change: () => events.handler('change'),
				view: () => events.handler('view'),
			},
		})
		try {
			calendar.select('2027-04-04')
			events.clear()
			first.reset()
			second.reset()
			await waitForDelay(5)
			expect([calendar.month, calendar.value?.start, events.count]).toStrictEqual([
				'2027-04',
				'2027-04-04',
				0,
			])

			// Moving into form #b makes it answer #b alone, not #a.
			second.append(host)
			first.reset()
			await waitForDelay(5)
			expect([calendar.month, calendar.value?.start, events.count]).toStrictEqual([
				'2027-04',
				'2027-04-04',
				0,
			])
			second.reset()
			await waitForDelay(5)
			expect([calendar.month, calendar.value, events.calls]).toStrictEqual([
				'2027-03',
				undefined,
				[['view'], ['change']],
			])

			// Moving back out of the form stops it from hearing #b.
			root.append(host)
			calendar.select('2027-04-04')
			events.clear()
			second.reset()
			await waitForDelay(5)
			expect([calendar.month, calendar.value?.start, events.count]).toStrictEqual([
				'2027-04',
				'2027-04-04',
				0,
			])
		} finally {
			calendar.destroy()
			root.remove()
		}
	})

	it('answers a reset that a live VeneerForm prevents to write its defaults and ignores a reset that the page cancels', async () => {
		const root = render(
			'<form><input name="note" value="Initial"><div id="cal-bound" data-vn-calendar data-vn-calendar-month="2027-03"></div></form>',
		)
		const form = requireValue(root.querySelector('form'))
		const host = requireValue(root.querySelector<HTMLElement>('#cal-bound'))
		const model = createForm({
			fields: [{ name: 'note', control: 'text', default: 'Initial' }],
		})
		const events = createRecorder<readonly [string]>()
		const calendar = createVeneerCalendar(host, {
			on: {
				change: () => events.handler('change'),
				view: () => events.handler('view'),
			},
		})
		const adapter = createVeneerForm(form, { document: model, guarded: false })
		try {
			// Live VeneerForm prevents the native reset and writes its defaults: calendar resets.
			calendar.select('2027-04-05')
			events.clear()
			form.reset()
			await waitForDelay(5)
			expect([calendar.month, calendar.value, events.calls]).toStrictEqual([
				'2027-03',
				undefined,
				[['view'], ['change']],
			])

			// A page listener canceling the reset ahead of VeneerForm changes nothing.
			calendar.select('2027-04-05')
			events.clear()
			document.addEventListener('reset', (event) => event.preventDefault(), {
				capture: true,
				once: true,
			})
			form.reset()
			await waitForDelay(5)
			expect([calendar.month, calendar.value?.start, events.count]).toStrictEqual([
				'2027-04',
				'2027-04-05',
				0,
			])

			// Without VeneerForm, a page listener canceling the reset changes nothing.
			adapter.destroy()
			form.addEventListener('reset', (event) => event.preventDefault(), { once: true })
			form.reset()
			await waitForDelay(5)
			expect([calendar.month, calendar.value?.start, events.count]).toStrictEqual([
				'2027-04',
				'2027-04-05',
				0,
			])
		} finally {
			calendar.destroy()
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('reports partial on the calendar and in change events across single-day and ranged transitions', async () => {
		const root = render(FIXTURE)
		const host = requireValue(root.querySelector<HTMLElement>('#calendar-host'))
		const singleEvents = createRecorder<readonly [VeneerCalendarRange | undefined, boolean]>()
		const single = createVeneerCalendar(host, {
			on: { change: ({ detail }) => singleEvents.handler(detail.value, detail.partial) },
		})
		try {
			expect(single.partial).toBe(false)
			await userEvent.click(findCalendarDay(host, '2027-03-05'))
			expect(single.partial).toBe(false)
			// Repeating the chosen day on a single-day calendar changes neither value nor partial.
			await userEvent.click(findCalendarDay(host, '2027-03-05'))
			expect(single.partial).toBe(false)
			single.clear()
			expect(single.partial).toBe(false)
			expect(singleEvents.calls).toStrictEqual([
				[{ start: '2027-03-05', end: '2027-03-05' }, false],
				[undefined, false],
			])
		} finally {
			single.destroy()
		}

		host.setAttribute('data-vn-calendar-ranged', '')
		const rangeEvents = createRecorder<readonly [VeneerCalendarRange | undefined, boolean]>()
		const ranged = createVeneerCalendar(host, {
			on: { change: ({ detail }) => rangeEvents.handler(detail.value, detail.partial) },
		})
		try {
			expect(ranged.partial).toBe(false)
			// First press opens a range.
			await userEvent.click(findCalendarDay(host, '2027-03-10'))
			expect([ranged.value, ranged.partial]).toStrictEqual([
				{ start: '2027-03-10', end: '2027-03-10' },
				true,
			])
			// Second press on the same day closes a one-day range and fires change with partial false.
			await userEvent.click(findCalendarDay(host, '2027-03-10'))
			expect([ranged.value, ranged.partial]).toStrictEqual([
				{ start: '2027-03-10', end: '2027-03-10' },
				false,
			])
			// Third press on the same day opens a new range and fires change with partial true.
			await userEvent.click(findCalendarDay(host, '2027-03-10'))
			expect([ranged.value, ranged.partial]).toStrictEqual([
				{ start: '2027-03-10', end: '2027-03-10' },
				true,
			])
			// Closing onto a later day sets partial false.
			await userEvent.click(findCalendarDay(host, '2027-03-12'))
			expect([ranged.value, ranged.partial]).toStrictEqual([
				{ start: '2027-03-10', end: '2027-03-12' },
				false,
			])
			// Opening and clearing returns partial to false.
			await userEvent.click(findCalendarDay(host, '2027-03-15'))
			expect(ranged.partial).toBe(true)
			ranged.clear()
			expect(ranged.partial).toBe(false)
			expect(rangeEvents.calls).toStrictEqual([
				[{ start: '2027-03-10', end: '2027-03-10' }, true],
				[{ start: '2027-03-10', end: '2027-03-10' }, false],
				[{ start: '2027-03-10', end: '2027-03-10' }, true],
				[{ start: '2027-03-10', end: '2027-03-12' }, false],
				[{ start: '2027-03-15', end: '2027-03-15' }, true],
				[undefined, false],
			])
		} finally {
			ranged.destroy()
			root.remove()
		}
	})

	it('emits non-cancelable refuse events once per press, key, and select call with the first refused day in order of time', async () => {
		const root = render(FIXTURE)
		const host = requireValue(root.querySelector<HTMLElement>('#calendar-host'))
		for (const [name, value] of [
			['ranged', ''],
			['min', '2027-03-03'],
			['max', '2027-03-20'],
			['refuse', '2027-03-10 2027-03-12'],
		])
			host.setAttribute(`data-vn-calendar-${name}`, requireValue(value))
		const refusals = createRecorder<readonly [VeneerCalendarRange, string, boolean]>()
		const calendar = createVeneerCalendar(host, {
			on: {
				refuse: (event) => refusals.handler(event.detail.value, event.detail.day, event.cancelable),
			},
		})
		try {
			// Press on a refused day.
			await userEvent.click(findCalendarDay(host, '2027-03-10'), { force: true })
			expect([document.activeElement, calendar.value]).toStrictEqual([
				findCalendarDay(host, '2027-03-10'),
				undefined,
			])
			// Key on a refused day.
			findCalendarDay(host, '2027-03-12').focus()
			await pressKeys('{Enter}')
			// API call on a day outside min/max.
			expect(calendar.select('2027-03-02')).toBe(false)
			// Range across two refused days forward reports the earliest refused day (2027-03-10).
			expect(calendar.select('2027-03-09')).toBe(true)
			expect(calendar.select('2027-03-15')).toBe(false)
			// Range across two refused days backward also reports the earliest refused day (2027-03-10).
			calendar.clear()
			expect(calendar.select('2027-03-15')).toBe(true)
			await userEvent.click(findCalendarDay(host, '2027-03-09'))
			// Range across a refused day by keyboard reports once.
			findCalendarDay(host, '2027-03-08').focus()
			await pressKeys(' ')
			// Non-day text returns false and fires nothing.
			expect(calendar.select('not-a-day')).toBe(false)
			expect(calendar.select('2027-02-30')).toBe(false)
			// A prevented select event is no refusal and fires nothing more.
			host.addEventListener(VENEER_CALENDAR_EVENTS.select, (event) => event.preventDefault(), {
				once: true,
			})
			expect(calendar.select('2027-03-16')).toBe(false)
			expect(refusals.calls).toStrictEqual([
				[{ start: '2027-03-10', end: '2027-03-10' }, '2027-03-10', false],
				[{ start: '2027-03-12', end: '2027-03-12' }, '2027-03-12', false],
				[{ start: '2027-03-02', end: '2027-03-02' }, '2027-03-02', false],
				[{ start: '2027-03-09', end: '2027-03-15' }, '2027-03-10', false],
				[{ start: '2027-03-09', end: '2027-03-15' }, '2027-03-10', false],
				[{ start: '2027-03-08', end: '2027-03-15' }, '2027-03-10', false],
			])
		} finally {
			calendar.destroy()
			root.remove()
		}
	})
})

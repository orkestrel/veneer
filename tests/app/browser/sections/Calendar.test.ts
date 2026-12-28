import { requireValue, waitForCondition } from '@orkestrel/test'
import {
	pressKeys,
	readAccessibilityNode,
	readClasses,
	readColorContrast,
	readRing,
	readStyle,
	render,
	sendTouch,
} from '@orkestrel/test/browser'
import { VENEER_CALENDAR_EVENTS } from '@src/browser'
import { ATTRIBUTE_NAMES, CLASS_NAMES } from '@src/core'
import { Calendar, collectNames } from '@app/browser'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { PACK_STORAGE } from '../../../../app/browser/constants.js'
import calendar from '../../../../app/browser/sections/calendar.html?raw'
import {
	applyPack,
	applyTheme,
	buildShowcase,
	enterShowcaseRegion,
	readPaintedContrast,
	findCalendarDay,
	readCalendarDays,
	readLabelFindings,
	readLineBoxes,
	readOffsetBoxes,
	resetShowcase,
	resolveSpecimen,
	waitForPaint,
} from '../../../setupBrowser.js'

const VIEWPORT = Object.freeze({ width: innerWidth, height: innerHeight })
const LOOKS = [
	['default', 'light', false],
	['default', 'dark', false],
	['One Half', 'light', true],
	['One Half', 'dark', true],
] as const
const MONTHS = ['One day', 'Range of days', 'Marked days', 'Month in German'] as const
const SLOTS = 'Day and time slots'
const TIMES = [
	'08:00',
	'08:30',
	'09:00',
	'09:30',
	'10:00',
	'10:30',
	'13:00',
	'13:30',
	'14:00',
	'14:30',
	'15:00',
	'15:30',
] as const
// Each day of the strip: its label, its date, and its free times.
const DAYS = [
	['Mon 1', '2027-03-01', ['09:30', '10:30', '13:30', '14:00', '14:30', '15:00']],
	['Tue 2', '2027-03-02', ['08:00', '08:30', '09:00', '13:00', '13:30', '14:30', '15:00', '15:30']],
	['Wed 3', '2027-03-03', ['08:00', '09:30', '10:00', '10:30', '13:00', '14:00', '14:30', '15:30']],
	['Thu 4', '2027-03-04', ['08:30', '09:00', '09:30', '13:30', '14:00', '15:00', '15:30']],
	[
		'Fri 5',
		'2027-03-05',
		['08:00', '08:30', '09:30', '10:30', '13:00', '13:30', '14:00', '14:30', '15:00', '15:30'],
	],
	['Sat 6', '2027-03-06', ['08:00', '08:30', '09:00', '09:30']],
	['Sun 7', '2027-03-07', []],
] as const

describe('Calendar specimens', () => {
	// One mount serves the behavior and every look, because a look changes the paint alone. Each case
	// of the slots starts from the third day with no time.
	beforeAll(async () => {
		await page.viewport(1280, 844)
		await buildShowcase()
		await enterShowcaseRegion('Calendar')
	}, 120_000)

	beforeEach(async () => {
		await page.viewport(390, 844)
		await waitForPaint()
		const [days, times] = resolveSpecimen(SLOTS).querySelectorAll('fieldset')
		for (const time of requireValue(times).querySelectorAll('input')) time.checked = false
		requireValue(days?.querySelectorAll('label')[1]).click()
		requireValue(days?.querySelectorAll('label')[2]).click()
	})

	afterAll(async () => {
		localStorage.removeItem(PACK_STORAGE)
		await resetShowcase(VIEWPORT)
	})

	// A look changes no box and no answer, so the states of a control run in one look.
	describe('behavior', () => {
		beforeAll(async () => {
			await page.viewport(1280, 844)
			await applyPack(false)
			await applyTheme('light')
		}, 60_000)

		it('shows the free and the taken times of each day the arrow keys reach, disables each taken time and says so, and holds every box and the focus', async () => {
			const figure = resolveSpecimen(SLOTS)
			const [strip, grid] = figure.querySelectorAll('fieldset')
			const days = [...requireValue(strip).querySelectorAll('input')]
			const times = [...requireValue(grid).querySelectorAll('input')]
			const line = requireValue(figure.querySelector('[role="status"]'))
			const held = [...figure.querySelectorAll('.card-body, fieldset, legend, label, figcaption')]
			const rest = readOffsetBoxes(held, figure)
			expect(times.map((time) => time.value)).toStrictEqual([...TIMES])
			requireValue(days[2]).focus()
			for (const step of DAYS.keys()) {
				await pressKeys('{ArrowRight}')
				const index = (step + 3) % DAYS.length
				const [label, date, free] = requireValue(DAYS[index])
				const day = requireValue(days[index])
				const mark = requireValue(day.nextElementSibling)
				expect([day.value, day.checked, document.activeElement]).toStrictEqual([date, true, day])
				expect(mark.textContent.replace(/\s+/gu, ' ').trim()).toBe(label)
				expect(readRing(day, mark)).toBeDefined()
				expect(times.filter((time) => !time.disabled).map((time) => time.value)).toStrictEqual([
					...free,
				])
				expect(
					times.map((time) => time.nextElementSibling?.textContent.replace(/\s+/gu, ' ').trim()),
				).toStrictEqual(
					TIMES.map((time) => `${time} ${free.some((slot) => slot === time) ? 'Free' : 'Taken'}`),
				)
				expect(line.textContent).toBe(
					free.length === 0
						? `${date} is full. Choose another day.`
						: `Choose a time on ${date}. ${free.length} are free.`,
				)
				expect(readOffsetBoxes(held, figure)).toStrictEqual(rest)
			}
			const node = await readAccessibilityNode(requireValue(times[1]))
			expect([node.role, node.name]).toStrictEqual(['radio', '08:30 Taken'])
			expect(
				[...figure.querySelectorAll('legend')].map((legend) => legend.textContent.trim()),
			).toStrictEqual(['Pickup day, week from 2027-03-01', 'Pickup time'])
		}, 60_000)

		it('names the chosen day and time as numerals from the keys, a mouse, and a touch, one time each, and holds every box and the focus', async () => {
			const figure = resolveSpecimen(SLOTS)
			const [strip, grid] = figure.querySelectorAll('fieldset')
			const days = [...requireValue(strip).querySelectorAll('input')]
			const times = [...requireValue(grid).querySelectorAll('input')]
			const line = requireValue(figure.querySelector('[role="status"]'))
			const held = [...figure.querySelectorAll('.card-body, fieldset, legend, label, figcaption')]
			const rest = readOffsetBoxes(held, figure)
			const spoken: string[] = []
			const observer = new MutationObserver(() => spoken.push(line.textContent))
			observer.observe(line, { childList: true, characterData: true, subtree: true })
			try {
				requireValue(days[2]).focus()
				await pressKeys('{Tab}')
				expect(document.activeElement).toBe(times[0])
				await pressKeys(' ')
				// 08:30 and 09:00 are taken, so the arrow key passes both.
				await pressKeys('{ArrowRight}')
				expect([times[3]?.checked, document.activeElement]).toStrictEqual([true, times[3]])
				await userEvent.click(requireValue(times[5]?.nextElementSibling))
				await sendTouch('touchStart', requireValue(times[6]?.nextElementSibling), {
					x: 12,
					y: 12,
				})
				await sendTouch('touchEnd')
				await waitForCondition('the touch chooses 13:00', () => times[6]?.checked === true)
				await waitForPaint()
				expect(spoken).toStrictEqual(
					['08:00', '09:30', '10:30', '13:00'].map((time) => `Pickup on 2027-03-03 at ${time}.`),
				)
				expect(times.filter((time) => time.checked)).toStrictEqual([times[6]])
				expect(readOffsetBoxes(held, figure)).toStrictEqual(rest)
			} finally {
				observer.disconnect()
			}
		}, 60_000)

		it('keeps a chosen time on a day that has it free, drops it on a day that has it taken and says so, and leaves the focus on the day', async () => {
			const figure = resolveSpecimen(SLOTS)
			const [strip, grid] = figure.querySelectorAll('fieldset')
			const days = [...requireValue(strip).querySelectorAll('input')]
			const times = [...requireValue(grid).querySelectorAll('input')]
			const line = requireValue(figure.querySelector('[role="status"]'))
			const readings: unknown[] = []
			// Each step chooses 10:30 on the third day, and then moves to another day with a press.
			for (const index of [4, 0, 3, 6]) {
				days[2]?.click()
				times[5]?.click()
				expect(line.textContent).toBe('Pickup on 2027-03-03 at 10:30.')
				await userEvent.click(requireValue(days[index]?.nextElementSibling))
				readings.push([
					line.textContent,
					line.closest<HTMLElement>('[data-vn-tone]')?.dataset.vnTone,
					times.find((time) => time.checked)?.value,
					document.activeElement === days[index],
				])
			}
			expect(readings).toStrictEqual([
				['Pickup on 2027-03-05 at 10:30.', 'success', '10:30', true],
				['Pickup on 2027-03-01 at 10:30.', 'success', '10:30', true],
				['10:30 is taken on 2027-03-04. 7 are free.', 'warning', undefined, true],
				['2027-03-07 is full. Choose another day.', 'warning', undefined, true],
			])
			// A press on a taken time chooses nothing.
			requireValue(times[0]?.nextElementSibling?.closest('label')).click()
			expect(times.filter((time) => time.checked)).toStrictEqual([])
		}, 60_000)

		it('draws the month buttons of each English specimen as named chevrons, and keeps the words of the German one', async () => {
			const readings = MONTHS.map((title) =>
				[
					...resolveSpecimen(title).querySelectorAll('[command="--previous"], [command="--next"]'),
				].map((button) => [
					button.textContent.trim(),
					button.getAttribute('aria-label'),
					button.getAttribute('title'),
					[...(button.querySelector('svg')?.classList ?? [])].join(' '),
				]),
			)
			const chevrons = [
				['', 'Previous month', 'Previous month', 'bi bi-chevron-left'],
				['', 'Next month', 'Next month', 'bi bi-chevron-right'],
			]
			expect(readings).toStrictEqual([
				chevrons,
				chevrons,
				chevrons,
				[
					['Zurück', null, null, ''],
					['Weiter', null, null, ''],
				],
			])
			expect(
				MONTHS.flatMap((title) =>
					[...resolveSpecimen(title).querySelectorAll('.btn use')].map((use) =>
						document.querySelector(use.getAttribute('href') ?? '')?.tagName.toLowerCase(),
					),
				),
			).toStrictEqual(Array.from({ length: 6 }, () => 'symbol'))
			// The label rule reads each command of the page, and a day of the month names no command.
			for (const title of MONTHS)
				expect(
					readLabelFindings(requireValue(resolveSpecimen(title).querySelector('.card-body > div'))),
				).toStrictEqual([])
		})

		it('opens on the present month, moves by its three buttons, and names the day the keys choose, with every control in its place', async () => {
			const figure = resolveSpecimen('One day')
			const host = requireValue(figure.querySelector('[data-vn-calendar]'))
			const line = requireValue(figure.querySelector('[role="status"]'))
			const [previous, today, next] = figure.querySelectorAll('button')
			const present = new Date().toLocaleDateString('sv-SE')
			const held = [
				...figure.querySelectorAll('.card-body, .btn, table, [data-vn-tone], figcaption'),
			]
			const rest = readOffsetBoxes(held, figure)
			expect(line.textContent).toBe('Choose a pickup day.')
			expect(readCalendarDays(host, '[aria-current="date"]')).toStrictEqual([present])
			const first = host.querySelector('caption')?.textContent
			for (const button of [next, next, previous, today]) {
				await userEvent.click(requireValue(button))
				expect(document.activeElement).toBe(button)
				expect(readOffsetBoxes(held, figure)).toStrictEqual(rest)
			}
			expect(host.querySelector('caption')?.textContent).toBe(first)
			await pressKeys('{Tab}{Tab}')
			expect(document.activeElement).toBe(findCalendarDay(host, present))
			await pressKeys('{PageDown}{PageUp}{Home}{Enter}')
			const [chosen] = readCalendarDays(host, '.active')
			expect(document.activeElement).toBe(findCalendarDay(host, requireValue(chosen)))
			expect(line.textContent).toBe(`Pickup on ${chosen}.`)
			expect(line.closest<HTMLElement>('[data-vn-tone]')?.dataset.vnTone).toBe('success')
			expect(readOffsetBoxes(held, figure)).toStrictEqual(rest)
		}, 60_000)

		it('counts the days of a range, says why a day or a span is refused and keeps the choice, and drops it at Clear', async () => {
			const figure = resolveSpecimen('Range of days')
			const host = requireValue(figure.querySelector('[data-vn-calendar]'))
			const line = requireValue(figure.querySelector('[role="status"]'))
			const clear = requireValue(figure.querySelector<HTMLElement>('[data-calendar-clear]'))
			const held = [
				...figure.querySelectorAll('.card-body, .btn, table, [data-vn-tone], figcaption'),
			]
			const rest = readOffsetBoxes(held, figure)
			expect([line.textContent, clear.ariaDisabled]).toStrictEqual([
				'Choose the first day.',
				'true',
			])
			clear.click()
			expect(line.textContent).toBe('Choose the first day.')
			const readings: unknown[] = []
			for (const day of [
				'2027-03-02',
				'2027-03-08',
				'2027-03-17',
				'2027-03-19',
				'2027-03-12',
				'2027-03-17',
				'2027-03-22',
				'2027-03-22',
			]) {
				findCalendarDay(host, day).click()
				readings.push([
					line.textContent,
					line.closest<HTMLElement>('[data-vn-tone]')?.dataset.vnTone,
					readCalendarDays(host, '.active').join(' '),
				])
				expect(readOffsetBoxes(held, figure)).toStrictEqual(rest)
			}
			expect(readings).toStrictEqual([
				['2027-03-02 is not free.', 'warning', ''],
				['From 2027-03-08. Choose the last day.', 'secondary', '2027-03-08'],
				['2027-03-17 is not free.', 'warning', '2027-03-08'],
				['A day before 2027-03-19 is not free.', 'warning', '2027-03-08'],
				['2027-03-08 to 2027-03-12, 5 days.', 'success', '2027-03-08 2027-03-12'],
				['2027-03-17 is not free.', 'warning', '2027-03-08 2027-03-12'],
				['From 2027-03-22. Choose the last day.', 'secondary', '2027-03-22'],
				['2027-03-22, 1 day.', 'success', '2027-03-22'],
			])
			expect(clear.ariaDisabled).toBe('false')
			clear.focus()
			await pressKeys('{Enter}')
			expect([line.textContent, clear.ariaDisabled, document.activeElement]).toStrictEqual([
				'Choose the first day.',
				'true',
				clear,
			])
			expect(readCalendarDays(host, '.active')).toStrictEqual([])
		}, 60_000)

		it('marks each day that has loads, lists the loads of the chosen day in one place, and says a day without any', async () => {
			const figure = resolveSpecimen('Marked days')
			const host = requireValue(figure.querySelector('[data-vn-calendar]'))
			const line = requireValue(figure.querySelector('[role="status"]'))
			const list = requireValue(figure.querySelector('.level'))
			const held = [
				...figure.querySelectorAll('.card-body, .btn, table, [data-vn-tone], .level, figcaption'),
			]
			const rest = readOffsetBoxes(held, figure)
			const marked = readCalendarDays(host, '.calendar-day-marked')
			expect(marked).toStrictEqual(['2027-03-03', '2027-03-09', '2027-03-17'])
			const day = await readAccessibilityNode(findCalendarDay(host, '2027-03-03'))
			expect(day.name).toBe('Wednesday, 3 March 2027, 2 loads')
			const readings: unknown[] = []
			for (const step of [...marked, '2027-03-10']) {
				findCalendarDay(host, step).click()
				const shown = [...list.children].filter((pane) =>
					pane.checkVisibility({ visibilityProperty: true }),
				)
				readings.push([
					line.textContent,
					shown.length,
					...shown.flatMap((pane) =>
						[...pane.querySelectorAll('time')].map((time) => time.dateTime.slice(0, 10)),
					),
				])
				expect(readOffsetBoxes(held, figure)).toStrictEqual(rest)
			}
			expect(readings).toStrictEqual([
				['2 loads on 2027-03-03.', 1, '2027-03-03', '2027-03-03'],
				['1 load on 2027-03-09.', 1, '2027-03-09'],
				['3 loads on 2027-03-17.', 1, '2027-03-17', '2027-03-17', '2027-03-17'],
				['No loads on 2027-03-10.', 1],
			])
		}, 60_000)

		it('writes the month, the weekdays, and each day in German, from Monday, with German buttons', async () => {
			const figure = resolveSpecimen('Month in German')
			const host = requireValue(figure.querySelector('[data-vn-calendar]'))
			expect(host.querySelector('caption')?.textContent).toBe('März 2027')
			expect(
				[...host.querySelectorAll('th')].map((cell) => cell.textContent.replace('.', '')),
			).toStrictEqual(['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'])
			const day = await readAccessibilityNode(findCalendarDay(host, '2027-03-03'))
			expect(day.name).toBe('Mittwoch, 3. März 2027')
			const buttons = [...figure.querySelectorAll<HTMLElement>('.card-body .btn')]
			expect(buttons.map((button) => button.innerText.trim())).toStrictEqual([
				'Zurück',
				'Heute',
				'Weiter',
			])
			requireValue(buttons[2]).click()
			await waitForCondition(
				'the next month shows',
				() => host.querySelector('caption')?.textContent === 'April 2027',
			)
		})
	})

	describe.each(LOOKS)('in the %s pack and %s mode', (_pack, mode, packed) => {
		beforeAll(async () => {
			await page.viewport(1280, 844)
			await applyPack(packed)
			await applyTheme(mode)
		}, 60_000)

		it('keeps the slots inside their frame with a gap between every two times at 390 px, 768 px, and 1280 px, and every text over 4.5:1, a taken time included', async () => {
			const root = document.documentElement
			const figure = resolveSpecimen(SLOTS)
			const body = requireValue(figure.querySelector('.card-body'))
			requireValue(figure.querySelector<HTMLElement>('label[for$="-0930"]')).click()
			for (const width of [390, 768, 1280]) {
				await page.viewport(width, 844)
				await waitForPaint()
				expect(root.scrollWidth).toBe(root.clientWidth)
				const frame = body.getBoundingClientRect()
				expect(
					readLineBoxes(body).filter((box) => box.right > frame.right || box.left < frame.left),
				).toStrictEqual([])
				const blocks = [...body.children].map((block) => block.getBoundingClientRect())
				expect(blocks).toHaveLength(3)
				expect(
					blocks
						.slice(1)
						.map((box, index) => box.top - requireValue(blocks[index]).bottom)
						.filter((space) => space < 8),
				).toStrictEqual([])
				const [strip = [], grid = []] = [...body.querySelectorAll('fieldset')].map((group) =>
					[...group.querySelectorAll('label')].map((label) => label.getBoundingClientRect()),
				)
				expect(grid).toHaveLength(TIMES.length)
				expect(
					grid.flatMap((one, index) =>
						grid
							.slice(index + 1)
							.map((other) =>
								Math.max(
									other.top - one.bottom,
									one.top - other.bottom,
									other.left - one.right,
									one.left - other.right,
								),
							)
							.filter((space) => space < 3.5),
					),
				).toStrictEqual([])
				// The strip stands on one line at every width.
				expect(strip).toHaveLength(DAYS.length)
				expect(new Set(strip.map(({ top }) => top)).size).toBe(1)
			}
			const texts = [...figure.querySelectorAll('*')].filter((element) =>
				[...element.childNodes].some((node) => node instanceof Text && node.data.trim() !== ''),
			)
			// A disabled label dims by default, so each taken label shows its ink in full on purpose.
			const taken = texts.filter((element) => element.textContent === 'Taken')
			expect(
				taken.map((element) => readStyle(requireValue(element.closest('label')), 'opacity')),
			).toStrictEqual(['1', '1', '1', '1'])
			expect(
				texts
					.filter((element) => readPaintedContrast(element) < 4.5)
					.map((element) => element.outerHTML),
			).toStrictEqual([])
		}, 60_000)

		it('gives every day and every time a target of 44 px on a phone', () => {
			const boxes = [...resolveSpecimen(SLOTS).querySelectorAll('label')].map((label) =>
				label.getBoundingClientRect(),
			)
			expect(boxes).toHaveLength(DAYS.length + TIMES.length)
			expect(boxes.filter((box) => Math.min(box.width, box.height) < 44)).toStrictEqual([])
		})

		it('reads the line of the slots over 4.5:1 for a chosen time, a kept one, a dropped one, and a full day', async () => {
			const figure = resolveSpecimen(SLOTS)
			const [days, times] = [...figure.querySelectorAll('fieldset')].map((group) => [
				...group.querySelectorAll('input'),
			])
			const line = requireValue(figure.querySelector('[role="status"]'))
			const tones: unknown[] = []
			for (const index of [2, 4, 0, 3, 6]) {
				days?.[2]?.click()
				times?.[5]?.click()
				days?.[index]?.click()
				await waitForPaint()
				tones.push(line.closest<HTMLElement>('[data-vn-tone]')?.dataset.vnTone)
				expect(readPaintedContrast(line)).toBeGreaterThanOrEqual(4.5)
			}
			expect(tones).toStrictEqual(['success', 'success', 'success', 'warning', 'warning'])
		})

		it('keeps the looks of a day in their frame at 390 px and 1280 px, with every number over 4.5:1 and the dot over 3:1', async () => {
			const root = document.documentElement
			const figure = resolveSpecimen('Looks of a day')
			const table = requireValue(figure.querySelector('table'))
			for (const width of [390, 1280]) {
				await page.viewport(width, 844)
				await waitForPaint()
				expect(root.scrollWidth).toBe(root.clientWidth)
				expect(table.offsetWidth).toBe(308)
				expect(
					[...table.querySelectorAll('caption, th, td > *')].filter(
						(element) => readPaintedContrast(element) < 4.5,
					),
				).toStrictEqual([])
			}
			const day = requireValue(table.querySelector('.calendar-day-marked'))
			expect(
				readColorContrast(day, readStyle(day, 'background-color', '::after')),
			).toBeGreaterThanOrEqual(3)
		}, 60_000)

		it.each(MONTHS)(
			'keeps the specimen %s inside its frame at 390 px and 1280 px, with targets of 44 px on the phone, and every text over 4.5:1 after a choice',
			async (title) => {
				const root = document.documentElement
				const figure = resolveSpecimen(title)
				const body = requireValue(figure.querySelector('.card-body'))
				const host = requireValue(figure.querySelector('[data-vn-calendar]'))
				for (const width of [390, 1280]) {
					await page.viewport(width, 844)
					await waitForPaint()
					expect(root.scrollWidth).toBe(root.clientWidth)
					const frame = body.getBoundingClientRect()
					expect(
						readLineBoxes(body).filter((box) => box.right > frame.right || box.left < frame.left),
					).toStrictEqual([])
				}
				await page.viewport(390, 844)
				await waitForPaint()
				const targets = [...host.querySelectorAll('td'), ...body.querySelectorAll('.btn')].map(
					(target) => target.getBoundingClientRect(),
				)
				expect(targets.length).toBeGreaterThanOrEqual(44)
				expect(targets.filter((box) => Math.min(box.width, box.height) < 44)).toStrictEqual([])
				expect(figure.querySelectorAll('.btn-primary').length).toBeLessThan(2)
				host
					.querySelectorAll<HTMLElement>('td > :not(.calendar-day-outside, [aria-disabled="true"])')
					.forEach((day, index) => index < 2 && day.click())
				expect(readCalendarDays(host, '.active').length).toBeGreaterThan(0)
				const texts = [...figure.querySelectorAll('*')].filter(
					(element) =>
						element.checkVisibility({ visibilityProperty: true }) &&
						[...element.childNodes].some((node) => node instanceof Text && node.data.trim() !== ''),
				)
				expect(texts.some((element) => element.closest('td') !== null)).toBe(true)
				expect(
					texts
						.filter((element) => readPaintedContrast(element) < 4.5)
						.map((element) => element.outerHTML),
				).toStrictEqual([])
			},
			60_000,
		)
	})
})

describe('Calendar', () => {
	it('shows one week with each class of a day beside its plain day', () => {
		const host = document.createElement('div')
		host.innerHTML = calendar
		const week = requireValue(host.querySelector('[aria-labelledby="calendar-week-title"] table'))
		const { base, day } = CLASS_NAMES.veneer.components.calendar
		expect(week.classList.contains(base)).toBe(true)
		expect([...week.querySelectorAll('td > *')].map((cell) => cell.className)).toStrictEqual([
			`${day.base} ${day.outside}`,
			day.base,
			`${day.base} ${day.marked}`,
			day.base,
			`${day.base} active`,
			`${day.base} ${day.between}`,
			`${day.base} active`,
		])
		expect(week.querySelector('[aria-current="date"]')?.textContent).toBe('3')
		// 2027-02-28 is a Sunday.
		expect(week.querySelector('th')?.textContent).toBe('Sun')
		expect(new Date(Date.UTC(2027, 1, 28)).getUTCDay()).toBe(0)
		expect(week.querySelectorAll('button')).toHaveLength(0)
	})

	it('lists every attribute, class, command, event, and option of the engine by its name', () => {
		const host = document.createElement('div')
		host.innerHTML = calendar
		const names = [...host.querySelectorAll('dt')].map((name) => name.textContent)
		expect(
			[
				...Object.values(ATTRIBUTE_NAMES.veneer.calendar),
				...collectNames(CLASS_NAMES.veneer.components.calendar),
				...Object.values(VENEER_CALENDAR_EVENTS),
				'--previous',
				'--today',
				'--next',
				'createVeneerCalendar',
				'select(day)',
				'clear()',
				'refresh()',
				'destroy()',
				'value',
				'month',
			].filter((name) => !names.includes(name)),
		).toStrictEqual([])
		expect(new Set(names).size).toBe(names.length)
	})

	it('carries no style attribute and only registry classes in the section', () => {
		const host = document.createElement('div')
		host.innerHTML = calendar
		const registry = new Set<string>(collectNames(CLASS_NAMES))
		// A `bi-NAME` class names a Bootstrap Icons glyph and carries no rule.
		for (const glyph of host.querySelectorAll('svg.bi'))
			glyph.classList.remove(...[...glyph.classList].filter((name) => name.startsWith('bi-')))
		expect(host.querySelectorAll('fieldset')).toHaveLength(2)
		expect(host.querySelectorAll('[style]')).toHaveLength(0)
		expect([...readClasses(host)].filter((name) => !registry.has(name))).toStrictEqual([])
	})

	it('changes nothing until a person chooses, and answers no choice after destroy', () => {
		const fixture = render(calendar)
		try {
			const host = requireValue(fixture.querySelector<HTMLElement>('[data-calendar]'))
			const before = host.innerHTML
			const specimen = new Calendar(host)
			expect([specimen.element, specimen.destroyed]).toStrictEqual([host, false])
			// The engine draws a month for each specimen the section drives, and nothing else changes.
			expect(host.querySelectorAll('[data-vn-calendar] > table')).toHaveLength(3)
			const drawn = host.cloneNode(true)
			const rest = requireValue(drawn instanceof HTMLElement ? drawn : undefined)
			for (const table of rest.querySelectorAll('[data-vn-calendar] > table')) table.remove()
			expect(rest.innerHTML).toBe(before)
			const labels = [...host.querySelectorAll('label')]
			const line = requireValue(host.querySelector('[data-calendar-slots] [role="status"]'))
			requireValue(labels[0]).click()
			expect(line.textContent).toBe('Choose a time on 2027-03-01. 6 are free.')
			specimen.destroy()
			specimen.destroy()
			expect(specimen.destroyed).toBe(true)
			expect(host.querySelectorAll('[data-vn-calendar] > table')).toHaveLength(0)
			const after = host.innerHTML
			for (const label of [...labels, ...host.querySelectorAll('button')]) label.click()
			expect(host.innerHTML).toBe(after)
		} finally {
			fixture.remove()
		}
	})
})

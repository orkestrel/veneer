import { requireValue, waitForCondition } from '@orkestrel/test'
import {
	pressKeys,
	readAccessibilityNode,
	readClasses,
	readContrast,
	readRing,
	readStyle,
	render,
	sendTouch,
} from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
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

describe('Calendar', () => {
	describe.each(LOOKS)('specimen in the %s pack and %s mode', (_pack, mode, packed) => {
		// One mount serves every case of a look, and each case starts from the third day with no time.
		beforeAll(async () => {
			await page.viewport(1280, 844)
			await buildShowcase()
			await applyPack(packed)
			await applyTheme(mode)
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
			// The contrast reading takes no account of opacity, so each taken label shows its ink in full.
			const taken = texts.filter((element) => element.textContent === 'Taken')
			expect(
				taken.map((element) => readStyle(requireValue(element.closest('label')), 'opacity')),
			).toStrictEqual(['1', '1', '1', '1'])
			expect(
				texts.filter((element) => readContrast(element) < 4.5).map((element) => element.outerHTML),
			).toStrictEqual([])
		}, 60_000)

		it('gives every day and every time a target of 44 px on a phone', () => {
			const boxes = [...resolveSpecimen(SLOTS).querySelectorAll('label')].map((label) =>
				label.getBoundingClientRect(),
			)
			expect(boxes).toHaveLength(DAYS.length + TIMES.length)
			expect(boxes.filter((box) => Math.min(box.width, box.height) < 44)).toStrictEqual([])
		})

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
				await sendTouch('touchStart', requireValue(times[6]?.nextElementSibling), { x: 12, y: 12 })
				await sendTouch('touchEnd')
				await waitForCondition('the touch chooses 13:00', () => times[6]?.checked === true)
				await waitForPaint()
				expect(spoken).toStrictEqual(
					['08:00', '09:30', '10:30', '13:00'].map((time) => `Pickup on 2027-03-03 at ${time}.`),
				)
				expect(times.filter((time) => time.checked)).toStrictEqual([times[6]])
				expect(readOffsetBoxes(held, figure)).toStrictEqual(rest)
				expect(readContrast(line)).toBeGreaterThanOrEqual(4.5)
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
					line.closest<HTMLElement>('[data-tone]')?.dataset.tone,
					times.find((time) => time.checked)?.value,
					document.activeElement === days[index],
				])
				expect(readContrast(line)).toBeGreaterThanOrEqual(4.5)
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
	})

	it('carries no style attribute and only registry classes in the section', () => {
		const host = document.createElement('div')
		host.innerHTML = calendar
		const registry = new Set<string>(collectNames(CLASS_NAMES))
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
			expect(host.innerHTML).toBe(before)
			const labels = [...host.querySelectorAll('label')]
			const line = requireValue(host.querySelector('[role="status"]'))
			requireValue(labels[0]).click()
			expect(line.textContent).toBe('Choose a time on 2027-03-01. 6 are free.')
			specimen.destroy()
			specimen.destroy()
			expect(specimen.destroyed).toBe(true)
			const after = host.innerHTML
			for (const label of labels) label.click()
			expect(host.innerHTML).toBe(after)
		} finally {
			fixture.remove()
		}
	})
})

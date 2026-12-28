import { requireValue, waitForCondition, waitForDelay } from '@orkestrel/test'
import {
	pressKeys,
	readAccessibilityNode,
	readClasses,
	readRing,
	readStyle,
	render,
	sendProtocol,
} from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { VeneerRegistry, createVeneerTimerPlugin } from '@src/browser'
import { Clock, collectNames } from '@app/browser'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { PACK_STORAGE } from '../../../../app/browser/constants.js'
import clock from '../../../../app/browser/sections/clock.html?raw'
import {
	readPaintedContrast,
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
const SPECIMENS = [
	'Time of day',
	'Clock face',
	'Time in three cities',
	'Stopwatch with laps',
	'Five-minute timer',
	'Weekly deadline',
	'Past deadline',
] as const
const DAY = 86_400_000

describe('Clock', () => {
	describe.each(LOOKS)('specimens in the %s pack and %s mode', (_pack, mode, packed) => {
		// One mount serves every case of a look: each case drives its own figure.
		beforeAll(async () => {
			await page.viewport(1280, 844)
			await buildShowcase()
			await applyPack(packed)
			await applyTheme(mode)
			await enterShowcaseRegion('Clock and timers')
		}, 120_000)

		beforeEach(async () => {
			await page.viewport(390, 844)
			await waitForPaint()
		})

		afterAll(async () => {
			localStorage.removeItem(PACK_STORAGE)
			await resetShowcase(VIEWPORT)
		})

		it.each(SPECIMENS)(
			'keeps the specimen %s inside its frame at 390 px and 1280 px, with targets of 44 px on the phone, and its text over 4.5:1',
			async (title) => {
				const root = document.documentElement
				const figure = resolveSpecimen(title)
				const body = requireValue(figure.querySelector('.card-body'))
				for (const width of [390, 1280]) {
					await page.viewport(width, 844)
					await waitForPaint()
					expect(root.scrollWidth).toBe(root.clientWidth)
					const edge = body.getBoundingClientRect().right
					expect(readLineBoxes(body).filter((box) => box.right > edge)).toStrictEqual([])
				}
				await page.viewport(390, 844)
				await waitForPaint()
				expect(
					[...figure.querySelectorAll<HTMLElement>('button:not(figcaption *)')].filter(
						({ offsetHeight, offsetWidth }) => Math.min(offsetHeight, offsetWidth) < 44,
					),
				).toStrictEqual([])
				expect(figure.querySelectorAll('.btn-primary').length).toBeLessThan(2)
				const texts = [...figure.querySelectorAll('*')].filter(
					(element) =>
						element.checkVisibility() &&
						[...element.childNodes].some((node) => node instanceof Text && node.data.trim() !== ''),
				)
				expect(texts.some((element) => element.closest('.card-body') !== null)).toBe(true)
				expect(
					texts
						.filter((element) => readPaintedContrast(element) < 4.5)
						.map((element) => element.outerHTML),
				).toStrictEqual([])
				expect(
					[...figure.querySelectorAll('svg, svg line, svg circle')].filter(
						(mark) => mark.checkVisibility() && readPaintedContrast(mark) < 3,
					),
				).toStrictEqual([])
			},
			60_000,
		)

		it('runs, laps, stops, and resets the stopwatch in one place, holds its controls and the focus, and asks before it drops laps', async () => {
			const figure = resolveSpecimen('Stopwatch with laps')
			const [toggle, lap, reset] = [...figure.querySelectorAll('button')].map((button) => button)
			const text = requireValue(figure.querySelector<HTMLElement>('[data-vn-timer-text]'))
			const line = requireValue(figure.querySelector<HTMLElement>('[role="status"]'))
			const laps = figure.getElementsByTagName('li')
			const held = [text, requireValue(toggle), requireValue(lap), requireValue(reset), line]
			const rest = readOffsetBoxes(held, figure)
			expect([toggle?.innerText.trim(), text.textContent, line.textContent]).toStrictEqual([
				'Start',
				'00:00:00.0',
				'Ready to start.',
			])
			expect([lap?.ariaDisabled, reset?.ariaDisabled, figure.querySelector('ol')]).toStrictEqual([
				'true',
				'true',
				null,
			])
			toggle?.focus()
			await pressKeys('{Enter}')
			expect([toggle?.innerText.trim(), document.activeElement]).toStrictEqual(['Stop', toggle])
			expect(readRing(requireValue(toggle))).toBeDefined()
			expect(text.textContent).toMatch(/^\d\d:\d\d:\d\d$/u)
			expect(readOffsetBoxes(held, figure)).toStrictEqual(rest)
			await waitForDelay(250)
			await userEvent.click(requireValue(lap))
			await waitForDelay(150)
			await userEvent.click(requireValue(lap))
			expect(line.textContent).toMatch(/^Lap 2: 00:00:0\d\.\d\.$/u)
			expect(figure.querySelector('ol.list-group-numbered')?.ariaLabel).toBe('Laps')
			expect([...laps].map((item) => item.textContent.trim())).toStrictEqual([
				expect.stringMatching(/^Lap\s+00:00:0\d\.\d\s+Total\s+00:00:0\d\.\d$/u),
				expect.stringMatching(/^Lap\s+00:00:0\d\.\d\s+Total\s+00:00:0\d\.\d$/u),
			])
			expect(text.textContent).toMatch(/^\d\d:\d\d:\d\d$/u)
			expect(readOffsetBoxes(held, figure)).toStrictEqual(rest)
			await userEvent.click(requireValue(toggle))
			expect(text.textContent).toMatch(/^\d\d:\d\d:\d\d\.\d$/u)
			expect(readOffsetBoxes(held, figure)).toStrictEqual(rest)
			expect(line.textContent).toBe(`Stopped at ${text.textContent}.`)
			const stopped = text.textContent
			await userEvent.click(requireValue(reset))
			expect(line.textContent).toBe('Press Reset again to drop 2 laps.')
			expect(reset?.classList.contains('btn-danger')).toBe(true)
			expect([text.textContent, laps.length]).toStrictEqual([stopped, 2])
			expect([
				document.activeElement,
				readPaintedContrast(requireValue(reset)) >= 4.5,
				readPaintedContrast(line) >= 4.5,
			]).toStrictEqual([reset, true, true])
			expect(readOffsetBoxes(held, figure)).toStrictEqual(rest)
			await pressKeys('{Escape}')
			expect([line.textContent, laps.length]).toStrictEqual([`Stopped at ${stopped}.`, 2])
			await pressKeys('{Enter}{Enter}')
			expect([line.textContent, text.textContent, laps.length]).toStrictEqual([
				'Ready to start.',
				'00:00:00.0',
				0,
			])
			expect([toggle?.innerText.trim(), reset?.ariaDisabled, document.activeElement]).toStrictEqual(
				['Start', 'true', reset],
			)
			expect(figure.querySelector('ol')).toBeNull()
			expect(readOffsetBoxes(held, figure)).toStrictEqual(rest)
		}, 60_000)

		it('holds every box of the timer while it runs, pauses, and resets, and shows what follows a past deadline at once', async () => {
			const figure = resolveSpecimen('Five-minute timer')
			const [toggle, reset] = figure.querySelectorAll('button')
			const line = requireValue(figure.querySelector<HTMLElement>('[role="status"]'))
			const bar = requireValue(figure.querySelector('progress'))
			const held = [...figure.querySelectorAll('.card-body, .card-body *, figcaption')].filter(
				(element) => element.checkVisibility() && element.closest('.tab-content') === null,
			)
			const rest = readOffsetBoxes(held, figure)
			expect([bar.value, bar.max]).toStrictEqual([300_000, 300_000])
			await userEvent.click(requireValue(toggle))
			expect([toggle?.innerText.trim(), line.textContent]).toStrictEqual(['Pause', 'Running.'])
			await waitForCondition(
				'the first second passes',
				() =>
					figure.querySelector('[data-vn-timer-value="second"]')?.textContent === '59' &&
					bar.value < 300_000,
				{ budget: 5000 },
			)
			expect(readOffsetBoxes(held, figure)).toStrictEqual(rest)
			await userEvent.click(requireValue(toggle))
			expect([toggle?.innerText.trim(), line.textContent]).toStrictEqual([
				'Start',
				'Paused with 00:04:59 left.',
			])
			await userEvent.click(requireValue(reset))
			expect([bar.value, line.textContent, document.activeElement]).toStrictEqual([
				300_000,
				'Ready to start.',
				reset,
			])
			expect(readOffsetBoxes(held, figure)).toStrictEqual(rest)

			const past = resolveSpecimen('Past deadline')
			expect(
				[...past.querySelectorAll('[data-vn-timer-value]')].map(({ textContent }) => textContent),
			).toStrictEqual(['00', '00', '00', '00'])
			expect(past.querySelector('progress')?.value).toBe(0)
			expect(requireValue(past.querySelector('#clock-past-next')).checkVisibility()).toBe(true)
		}, 60_000)
	})

	it('writes the time of day with and without seconds, and names the clock face by the time its hands show', async () => {
		const root = render(clock)
		await sendProtocol('Emulation.setEmulatedMedia', {
			features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
		})
		const section = new Clock(root)
		try {
			const [short, long] = root.querySelectorAll<HTMLTimeElement>('[data-vn-clock]')
			expect(short?.textContent).toMatch(/^\d\d:\d\d$/u)
			expect(long?.textContent).toMatch(/^\d\d:\d\d:\d\d$/u)
			expect(long?.dateTime).toBe(long?.textContent)
			const face = requireValue(root.querySelector('svg'))
			const shown = face.getAttribute('aria-label')
			const node = await readAccessibilityNode(face)
			expect(node.role).toBe('image')
			// A second can pass during the read, so the name is the time before it or after it.
			expect([shown, face.getAttribute('aria-label')]).toContain(node.name)
			const hands = [...face.querySelectorAll('[data-vn-clock-hand]')]
			const before = hands.at(-1)?.getAttribute('transform')
			await waitForCondition(
				'the second hand turns',
				() => hands.at(-1)?.getAttribute('transform') !== before,
				{ budget: 5000 },
			)
			const [hour = 0, minute = 0, second = 0] = requireValue(face.getAttribute('aria-label'))
				.split(':')
				.map(Number)
			expect(hands.map((hand) => hand.getAttribute('transform'))).toStrictEqual([
				`rotate(${(hour % 12) * 30 + minute / 2} 50 50)`,
				`rotate(${minute * 6} 50 50)`,
				`rotate(${second * 6} 50 50)`,
			])
			expect(face.getAnimations({ subtree: true })).toStrictEqual([])
			expect(hands.map((hand) => readStyle(hand, 'transition-duration'))).toStrictEqual([
				'0s',
				'0s',
				'0s',
			])
		} finally {
			section.destroy()
			root.remove()
			await sendProtocol('Emulation.setEmulatedMedia', { features: [] })
		}
	})

	it.each([
		[
			'Europe/Amsterdam',
			/^Same time as you$/u,
			/^[56] hours behind you$/u,
			/^[67] hours ahead of you$/u,
		],
		[
			'Asia/Kolkata',
			/^[34] hours 30 minutes behind you$/u,
			/^(?:9|10) hours 30 minutes behind you$/u,
			/^2 hours 30 minutes ahead of you$/u,
		],
		['Asia/Tokyo', /^[78] hours behind you$/u, /^1[34] hours behind you$/u, /^1 hour behind you$/u],
	] as const)(
		'writes each city one moment in its own zone, with its offset in words from a reader in %s',
		async (zone, rotterdam, york, singapore) => {
			await sendProtocol('Emulation.setTimezoneOverride', { timezoneId: zone })
			const root = render(clock)
			const section = new Clock(root)
			try {
				const cells = [...root.querySelectorAll('tbody tr')].map((row) =>
					[...row.children].map((cell) => cell.textContent.trim()),
				)
				expect(cells.map(([city]) => city)).toStrictEqual(['Rotterdam', 'New York', 'Singapore'])
				for (const [index, name] of [
					'Europe/Amsterdam',
					'America/New_York',
					'Asia/Singapore',
				].entries())
					expect(cells[index]?.[1]).toBe(
						new Intl.DateTimeFormat('en-GB', {
							timeZone: name,
							hour: '2-digit',
							minute: '2-digit',
						}).format(),
					)
				expect(cells[0]?.[2]).toMatch(rotterdam)
				expect(cells[1]?.[2]).toMatch(york)
				expect(cells[2]?.[2]).toMatch(singapore)
			} finally {
				section.destroy()
				root.remove()
				await sendProtocol('Emulation.setTimezoneOverride', { timezoneId: '' })
			}
		},
	)

	it('says each mark and the end of a timer one time, shows what follows, and starts again', async () => {
		const root = render(clock)
		const figure = requireValue(root.querySelector('[aria-labelledby="clock-timer-title"]'))
		const host = requireValue(figure.querySelector('[data-vn-timer]'))
		host.setAttribute('data-vn-timer-duration', '2600')
		host.setAttribute('data-vn-timer-marks', '2000 1000')
		const section = new Clock(root)
		const next = requireValue(figure.querySelector<HTMLElement>('#clock-timer-next'))
		const line = requireValue(figure.querySelector('[role="status"]'))
		const [toggle, reset] = figure.querySelectorAll('button')
		const spoken: string[] = []
		const observer = new MutationObserver(() => spoken.push(line.textContent))
		observer.observe(line, { childList: true, characterData: true, subtree: true })
		try {
			expect([next.hidden, reset?.ariaDisabled]).toStrictEqual([true, 'true'])
			toggle?.click()
			await waitForCondition('the timer ends', () => !next.hidden, { budget: 6000 })
			await waitForCondition('the end is spoken', () => spoken.includes('Time is up.'))
			expect(spoken).toStrictEqual(['Running.', '2 seconds left.', '1 second left.', 'Time is up.'])
			expect(toggle?.querySelector('.active')?.textContent).toBe('Start')
			toggle?.click()
			expect([next.hidden, line.textContent]).toStrictEqual([true, 'Running.'])
			reset?.click()
			expect([next.hidden, line.textContent]).toStrictEqual([true, 'Ready to start.'])
		} finally {
			observer.disconnect()
			section.destroy()
			root.remove()
		}
	}, 20_000)

	it('counts to the next Friday at 17:00 of the reader, with the share of the week that is left', () => {
		const root = render(clock)
		const figure = requireValue(root.querySelector('[aria-labelledby="clock-deadline-title"]'))
		const section = new Clock(root)
		try {
			const time = requireValue(figure.querySelector('time'))
			expect(time.dateTime).toBe(time.textContent.trim().replace(' ', 'T'))
			const deadline = new Date(time.dateTime)
			const left = deadline.getTime() - Date.now()
			expect([deadline.getDay(), deadline.getHours(), deadline.getMinutes()]).toStrictEqual([
				5, 17, 0,
			])
			expect([left > 0, left <= 7 * DAY + 3_600_000]).toStrictEqual([true, true])
			const [day = 0, hour = 0, minute = 0, second = 0] = [
				...figure.querySelectorAll('[data-vn-timer-value]'),
			].map((part) => Number(part.textContent))
			const shown = (((day * 24 + hour) * 60 + minute) * 60 + second) * 1000
			expect(Math.abs(shown - left)).toBeLessThan(2000)
			const bar = requireValue(figure.querySelector('progress'))
			expect(bar.max).toBe(7 * DAY)
			expect(Math.abs(bar.value - Math.min(left, 7 * DAY))).toBeLessThan(2000)
			expect(requireValue(figure.querySelector<HTMLElement>('#clock-deadline-next')).hidden).toBe(
				true,
			)
		} finally {
			section.destroy()
			root.remove()
		}
	})

	it('keeps what follows out of the layout before its engine starts, but for a deadline that has passed', () => {
		const root = render(clock)
		const lines = [...root.querySelectorAll('[data-vn-timer-next]')].map((host) =>
			requireValue(root.querySelector(`#${host.getAttribute('data-vn-timer-next')}`)),
		)
		try {
			expect(
				lines.map((line) => [line.id, line.checkVisibility(), line.getClientRects().length]),
			).toStrictEqual([
				['clock-timer-next', false, 0],
				['clock-deadline-next', false, 0],
				['clock-past-next', true, 1],
			])
		} finally {
			root.remove()
		}
	})

	it('carries no style attribute and only registry classes', () => {
		const root = render(clock)
		try {
			expect(root.querySelectorAll('[style]')).toHaveLength(0)
			const registry = new Set<string>(collectNames(CLASS_NAMES))
			expect([...readClasses(root)].filter((name) => !registry.has(name))).toStrictEqual([])
		} finally {
			root.remove()
		}
	})

	it('starts no stopwatch and no timer on load, and stops every engine and answers no control after destroy', async () => {
		const root = render(clock)
		const section = new Clock(root)
		const buttons = [...root.querySelectorAll('button')]
		const resting = [...root.querySelectorAll('[data-clock-timer]:has(button)')]
		try {
			expect([section.element, resting.length]).toStrictEqual([root, 2])
			const loaded = resting.map(({ innerHTML }) => innerHTML)
			// No event marks a timer that rests, so the wait outlasts one tick.
			await waitForDelay(1100)
			expect(resting.map(({ innerHTML }) => innerHTML)).toStrictEqual(loaded)
			buttons[0]?.click()
			section.destroy()
			section.destroy()
			expect(section.destroyed).toBe(true)
			const ended = root.innerHTML
			for (const button of buttons) button.click()
			await waitForDelay(1100)
			expect(root.innerHTML).toBe(ended)
		} finally {
			section.destroy()
			root.remove()
		}
	})

	it('keeps a later lap status on Escape as a lap records while Reset is armed', async () => {
		const root = render(clock)
		const figure = requireValue(root.querySelector('[aria-labelledby="clock-stopwatch-title"]'))
		const host = requireValue(figure.querySelector<HTMLElement>('[data-vn-timer]'))
		const section = new Clock(root)
		try {
			const timer = requireValue(
				new VeneerRegistry(document).component(createVeneerTimerPlugin(), host),
			)
			const [toggle, lap, reset] = [...figure.querySelectorAll('button')]
			const line = requireValue(figure.querySelector<HTMLElement>('[data-vn-tone]'))
			const status = requireValue(figure.querySelector('[role="status"]'))
			requireValue(toggle).click()
			requireValue(lap).click()
			requireValue(reset).click()
			expect(requireValue(reset).classList.contains('btn-danger')).toBe(true)
			expect(status.textContent).toBe('Press Reset again to drop 1 lap.')
			expect(line.dataset.vnTone).toBe('warning')
			timer.lap()
			const later = status.textContent
			expect(requireValue(reset).classList.contains('btn-danger')).toBe(true)
			expect(later).toMatch(/^Lap 2: 00:00:0\d\.\d\.$/u)
			expect(line.dataset.vnTone).toBe('secondary')
			await pressKeys('{Escape}')
			expect(requireValue(reset).classList.contains('btn-danger')).toBe(false)
			expect(status.textContent).toBe(later)
			expect(line.dataset.vnTone).toBe('secondary')
		} finally {
			section.destroy()
			root.remove()
		}
	})
})

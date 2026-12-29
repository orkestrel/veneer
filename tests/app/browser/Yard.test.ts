import pagesMatrix from '../../fixtures/matrices/pages.md?raw'
import type { MatrixCase } from '@orkestrel/test'
import {
	filterMatrixRows,
	parseMatrix,
	requireValue,
	scanMatrix,
	scanMatrixCases,
	scanMatrixIdle,
	waitForCondition,
} from '@orkestrel/test'
import { pressKeys, readName, readPerception, readStyle, readText } from '@orkestrel/test/browser'
import { afterEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import {
	buildShowcase,
	collectShownToasts,
	denyWakePermission,
	enterPage,
	formatYardSlot,
	grantWakePermission,
	mountYardStage,
	readPageFit,
	readYardFreeFit,
	readYardFreeRows,
	readYardLateRows,
	readYardRowFit,
	releaseWakeSentinels,
	resetShowcase,
	resetWakePermission,
	waitForPaint,
} from '../../setupBrowser.js'

const VIEWPORT = Object.freeze({ width: innerWidth, height: innerHeight })

describe('Yard', () => {
	afterEach(async () => {
		await resetWakePermission()
		await resetShowcase(VIEWPORT)
	})

	it('registers after Dispatch with resting sentences, matching slot locale, and fits 320 px, 390 px, and 1280 px without sideways scroll', async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
		await enterPage('Yard')
		const links = [
			...page
				.getByRole('navigation', { name: 'Pages', exact: true })
				.element()
				.querySelectorAll('a'),
		].map((link) => link.textContent?.trim())
		expect(links.slice(0, 2)).toStrictEqual(['Dispatch', 'Yard'])
		const stage = requireValue(document.querySelector<HTMLElement>('#yard'))
		expect(stage.querySelector('h1')?.textContent).toBe('Call trucks to their docks')
		expect(stage.querySelector('[data-yard-bar] h2')?.textContent).toBe('Helsinki')
		expect(stage.querySelector('[data-vn-clock]')?.getAttribute('datetime')).toMatch(/^\d\d:\d\d$/u)
		expect(readText(requireValue(stage.querySelector('[data-yard-offset]')))).toMatch(
			/ahead of you|behind you|the same time as you/u,
		)
		expect(readPerception('Screen wake status')).toBe('The screen can turn off.')
		expect(readPerception('Yard status')).toBe('3 trucks wait. Dock 4 is free.')
		expect(stage.querySelector('[data-yard-bar] .min-lh-2')).toBeNull()
		expect(readYardFreeRows(stage)).toStrictEqual(['Dock 4'])
		expect(stage.querySelectorAll('[data-yard-late] .status-dot')).toHaveLength(0)

		// Slot times follow the clock's locale and zone, and running countdowns carry "left".
		const firstDock = requireValue(stage.querySelector('[data-yard-dock="1"]'))
		const freeDock = requireValue(stage.querySelector('[data-yard-dock="4"]'))
		const deadline = requireValue(
			firstDock.querySelector('[data-yard-timer]')?.getAttribute('data-vn-timer-deadline'),
		)
		expect(readText(requireValue(firstDock.querySelector('[data-yard-slot]')))).toBe(
			formatYardSlot(stage, Date.parse(deadline)),
		)
		expect(readText(requireValue(firstDock.querySelector('[data-yard-countdown]')))).toMatch(
			/^\d\d:\d\d:\d\d left$/u,
		)
		expect(readYardFreeFit(firstDock, freeDock)).toStrictEqual({
			sameLabelSize: true,
			freeBesideLabel: true,
		})

		// Status line stands in the Queue section between its heading and list.
		const queueSection = requireValue(stage.querySelector('[data-yard-queue]')?.closest('section'))
		const queueTitle = requireValue(queueSection.querySelector('[data-yard-queue]'))
		const statusLine = requireValue(queueSection.querySelector('[data-yard-status-line]'))
		const queueList = requireValue(queueSection.querySelector('[data-yard-queue-list]'))
		expect(statusLine.previousElementSibling).toBe(queueTitle)
		expect(statusLine.nextElementSibling).toBe(queueList)

		// At 1280 px (>= md), wake sentence stands beside Awake and Queue stands beside Docks.
		const awake = requireValue(stage.querySelector('[data-yard-awake]'))
		const wakeLine = requireValue(stage.querySelector('[data-yard-wake-line]'))
		expect(
			Math.abs(wakeLine.getBoundingClientRect().top - awake.getBoundingClientRect().top),
		).toBeLessThan(12)
		const docksSection = requireValue(stage.querySelector('[data-yard-docks]')?.closest('section'))
		expect(queueSection.getBoundingClientRect().left).toBeGreaterThanOrEqual(
			docksSection.getBoundingClientRect().right - 1,
		)
		expect(readPageFit()).toStrictEqual({
			repeated: 'nothing',
			sideways: 'fits',
			spill: 'nothing',
			region: 'nothing',
		})

		// At 390 px (phone), Queue stacks under Docks, wake sentence sits under clock, dock row holds two groups.
		await page.viewport(390, 844)
		await waitForPaint()
		expect(queueSection.getBoundingClientRect().top).toBeGreaterThanOrEqual(
			docksSection.getBoundingClientRect().bottom - 1,
		)
		const clock = requireValue(stage.querySelector('[data-vn-clock]'))
		expect(wakeLine.getBoundingClientRect().top).toBeGreaterThanOrEqual(
			clock.getBoundingClientRect().bottom - 1,
		)
		expect(
			Math.abs(wakeLine.getBoundingClientRect().top - awake.getBoundingClientRect().top),
		).toBeLessThan(12)
		expect(readYardRowFit(firstDock)).toStrictEqual({
			plateBelow: true,
			slotBelow: true,
			buttonTop: true,
			apart: true,
			fits: true,
		})
		expect(readPageFit()).toStrictEqual({
			repeated: 'nothing',
			sideways: 'fits',
			spill: 'nothing',
			region: 'nothing',
		})

		// At 320 px, plate stays with its dock and nothing scrolls sideways.
		await page.viewport(320, 844)
		await waitForPaint()
		expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(320)
		expect(readYardRowFit(firstDock)).toStrictEqual({
			plateBelow: true,
			slotBelow: true,
			buttonTop: true,
			apart: true,
			fits: true,
		})
		expect(readPageFit()).toStrictEqual({
			repeated: 'nothing',
			sideways: 'fits',
			spill: 'nothing',
			region: 'nothing',
		})
	})

	it('sets font-monospace on the timer digits and leaves the countdown label in the body font', async () => {
		await page.viewport(1280, 900)
		const harness = await mountYardStage()
		try {
			const countdown = requireValue(
				harness.stage.querySelector<HTMLElement>('[data-yard-dock="1"] [data-yard-countdown]'),
			)
			const digits = requireValue(countdown.querySelector<HTMLElement>('[data-vn-timer-text]'))
			expect([
				countdown.classList.contains('font-tabular'),
				countdown.classList.contains('font-monospace'),
				digits.classList.contains('font-monospace'),
				readStyle(digits, 'font-family') !== readStyle(countdown, 'font-family'),
			]).toStrictEqual([false, false, true, true])
		} finally {
			harness.destroy()
		}
	})

	it('clears Awake and writes the browser refusal sentence when screen wake permission is denied', async () => {
		await page.viewport(390, 844)
		await denyWakePermission()
		const harness = await mountYardStage()
		try {
			const awake = page.getByRole('button', { name: 'Awake', exact: true })
			await awake.click()
			await waitForCondition(
				'the wake refusal sentence appears',
				() => readPerception('Screen wake status') === 'This browser did not keep the screen on.',
			)
			await expect.element(awake).toHaveAttribute('aria-pressed', 'false')
		} finally {
			harness.destroy()
		}
	})

	it('fires end.vn.timer for a deadline already past at build, shows Late, hides its countdown, and announces it', async () => {
		await page.viewport(390, 844)
		const harness = await mountYardStage({
			docks: [
				{ number: 1, truck: { plate: 'KLM-418', carrier: 'Baltic Cargo', minutes: -1 } },
				{ number: 2 },
				{ number: 3 },
				{ number: 4 },
			],
			queue: [],
		})
		try {
			expect(readYardLateRows(harness.stage)).toStrictEqual(['Dock 1'])
			const countdown = requireValue(
				harness.stage.querySelector<HTMLElement>('[data-yard-dock="1"] [data-yard-countdown]'),
			)
			expect(countdown.hidden).toBe(true)
			expect(readPerception('Yard status')).toBe('KLM-418 is late at dock 1.')
		} finally {
			harness.destroy()
		}
	})

	it('restores a departed late truck with Late shown and keeps the back-at-dock status sentence', async () => {
		await page.viewport(390, 844)
		const harness = await mountYardStage({
			docks: [
				{ number: 1, truck: { plate: 'KLM-418', carrier: 'Baltic Cargo', minutes: -1 } },
				{ number: 2 },
				{ number: 3 },
				{ number: 4 },
			],
			queue: [],
		})
		try {
			const toaster = requireValue(
				harness.stage.querySelector<HTMLElement>('[data-yard-notifications]'),
			)
			expect(readYardLateRows(harness.stage)).toStrictEqual(['Dock 1'])
			await page.getByRole('button', { name: 'Depart KLM-418', exact: true }).click()
			await waitForCondition(
				'the departure toast shows',
				() => collectShownToasts(toaster).length === 1,
			)
			expect(readText(requireValue(collectShownToasts(toaster)[0]))).toContain(
				'KLM-418 left dock 1.',
			)
			expect(readPerception('Yard status')).toBe('No truck waits. 4 docks are free.')
			await page.getByRole('button', { name: 'Undo', exact: true }).click()
			expect(readYardLateRows(harness.stage)).toStrictEqual(['Dock 1'])
			expect(
				requireValue(
					harness.stage.querySelector<HTMLElement>('[data-yard-dock="1"] [data-yard-dot]'),
				).classList.contains('status-dot-danger'),
			).toBe(true)
			expect(
				requireValue(
					harness.stage.querySelector<HTMLElement>('[data-yard-dock="1"] [data-yard-countdown]'),
				).hidden,
			).toBe(true)
			expect(readPerception('Yard status')).toBe('KLM-418 is back at dock 1.')
			expect(readName(requireValue(document.activeElement))).toBe('Depart KLM-418')
		} finally {
			harness.destroy()
		}
	})

	it('shows every dock Free, shows No truck waits, writes the resting status, and focuses the Docks heading when the last truck departs an empty queue', async () => {
		await page.viewport(390, 844)
		const harness = await mountYardStage({
			docks: [
				{ number: 1, truck: { plate: 'KLM-418', carrier: 'Baltic Cargo', minutes: 15 } },
				{ number: 2 },
				{ number: 3 },
				{ number: 4 },
			],
			queue: [],
		})
		try {
			const toaster = requireValue(
				harness.stage.querySelector<HTMLElement>('[data-yard-notifications]'),
			)
			await expect.element(page.getByText('No truck waits.', { exact: true })).toBeVisible()
			await page.getByRole('button', { name: 'Depart KLM-418', exact: true }).click()
			await waitForCondition(
				'the departure toast opens',
				() => collectShownToasts(toaster).length === 1,
			)
			expect(readYardFreeRows(harness.stage)).toStrictEqual([
				'Dock 1',
				'Dock 2',
				'Dock 3',
				'Dock 4',
			])
			expect(readText(requireValue(collectShownToasts(toaster)[0]))).toContain(
				'KLM-418 left dock 1.',
			)
			expect(readPerception('Yard status')).toBe('No truck waits. 4 docks are free.')
			expect(document.activeElement).toBe(harness.stage.querySelector('[data-yard-docks]'))
			expect(readName(requireValue(document.activeElement))).toBe('Docks')
		} finally {
			harness.destroy()
		}
	})

	it('moves focus to the first Call button and writes the resting status when the last taken dock departs while trucks wait', async () => {
		await page.viewport(390, 844)
		const harness = await mountYardStage({
			docks: [
				{ number: 1, truck: { plate: 'KLM-418', carrier: 'Baltic Cargo', minutes: 15 } },
				{ number: 2 },
				{ number: 3 },
				{ number: 4 },
			],
			queue: [{ plate: 'KLM-502', carrier: 'Baltic Cargo', minutes: 35 }],
		})
		try {
			expect(readPerception('Yard status')).toBe('1 truck waits. 3 docks are free.')
			await page.getByRole('button', { name: 'Depart KLM-418', exact: true }).click()
			expect(readYardFreeRows(harness.stage)).toStrictEqual([
				'Dock 1',
				'Dock 2',
				'Dock 3',
				'Dock 4',
			])
			expect(readPerception('Yard status')).toBe('1 truck waits. 4 docks are free.')
			expect(readName(requireValue(document.activeElement))).toBe('Call KLM-502')
		} finally {
			harness.destroy()
		}
	})

	it.each([390, 1280])(
		'completes the gate marshal journey with real timers at %i px',
		async (width) => {
			await page.viewport(width, 844)
			await grantWakePermission()
			const harness = await mountYardStage({
				docks: [
					{ number: 1, truck: { plate: 'TRK-104', carrier: 'North Sea Lines', minutes: 1 / 60 } },
					{ number: 2, truck: { plate: 'FIN-209', carrier: 'Harbor Express', minutes: 1 / 60 } },
					{ number: 3, truck: { plate: 'KLM-418', carrier: 'Baltic Cargo', minutes: 25 } },
					{ number: 4 },
				],
				queue: [
					{ plate: 'KLM-502', carrier: 'Baltic Cargo', minutes: 35 },
					{ plate: 'HKA-219', carrier: 'North Sea Lines', minutes: 45 },
				],
			})
			try {
				const { stage } = harness
				const board = requireValue(stage.querySelector<HTMLElement>('#yard-board'))
				const toaster = requireValue(stage.querySelector<HTMLElement>('[data-yard-notifications]'))

				// Resting sentences stand from the first render.
				expect(readPerception('Screen wake status')).toBe('The screen can turn off.')
				expect(readPerception('Yard status')).toBe('2 trucks wait. Dock 4 is free.')

				// 1. Wait for two real timers to end; both rows show Late, hide their countdown, and status names both.
				await waitForCondition(
					'both short slots expire in real time',
					() => readYardLateRows(stage).join(',') === 'Dock 1,Dock 2',
					{ budget: 4000 },
				)
				expect(stage.querySelectorAll('[data-yard-late] .status-dot')).toHaveLength(0)
				expect(
					requireValue(
						stage.querySelector<HTMLElement>('[data-yard-dock="1"] [data-yard-countdown]'),
					).hidden,
				).toBe(true)
				expect(
					requireValue(
						stage.querySelector<HTMLElement>('[data-yard-dock="2"] [data-yard-countdown]'),
					).hidden,
				).toBe(true)
				expect(readPerception('Yard status')).toBe('Docks 1 and 2 are late.')

				// 2. Press Awake and read the pressed state and sentence.
				const awake = page.getByRole('button', { name: 'Awake', exact: true })
				await awake.click()
				await waitForCondition(
					'the screen wake lock activates',
					() => readPerception('Screen wake status') === 'The screen stays on.',
				)
				await expect.element(awake).toHaveAttribute('aria-pressed', 'true')

				// 3. Hide (platform release) and show the page, reading the sentence each time.
				expect(await releaseWakeSentinels(board)).toBeGreaterThanOrEqual(1)
				await waitForCondition(
					'platform release updates the wake status',
					() => readPerception('Screen wake status') === 'The screen can turn off.',
				)
				await expect.element(awake).toHaveAttribute('aria-pressed', 'true')
				document.dispatchEvent(new Event('visibilitychange'))
				await waitForCondition(
					'returning to the visible page reacquires the lock',
					() => readPerception('Screen wake status') === 'The screen stays on.',
				)

				// 4. Call until no dock is free and read the refusal with focus kept on Call.
				await page.getByRole('button', { name: 'Call KLM-502', exact: true }).click()
				expect(readPerception('Yard status')).toBe('KLM-502 called to dock 4.')
				expect(readYardFreeRows(stage)).toStrictEqual([])
				const callSecond = page.getByRole('button', { name: 'Call HKA-219', exact: true })
				await callSecond.click()
				expect(readPerception('Yard status')).toBe('No dock is free. Send a truck off first.')
				expect(document.activeElement).toBe(callSecond.element())

				// 5. Depart Dock 3 with Enter; toast says it once, status rests, focus moves to following Depart.
				const departThird = page.getByRole('button', { name: 'Depart KLM-418', exact: true })
				departThird.element().focus()
				await pressKeys('{Enter}')
				expect(readYardFreeRows(stage)).toStrictEqual(['Dock 3'])
				expect(readPerception('Yard status')).toBe('1 truck waits. Dock 3 is free.')
				await waitForCondition(
					'the departure toast shows',
					() => collectShownToasts(toaster).length === 1,
				)
				expect(readText(requireValue(collectShownToasts(toaster)[0]))).toContain(
					'KLM-418 left dock 3.',
				)
				expect(readName(requireValue(document.activeElement))).toBe('Depart KLM-502')

				// 6. Press Undo and read focus on the restored Depart button.
				await page.getByRole('button', { name: 'Undo', exact: true }).click()
				expect(readYardFreeRows(stage)).toStrictEqual([])
				expect(readPerception('Yard status')).toBe('KLM-418 is back at dock 3.')
				expect(readName(requireValue(document.activeElement))).toBe('Depart KLM-418')

				// 7. Depart again, call another truck to Dock 3, then press Undo and read the refusal.
				await page.getByRole('button', { name: 'Depart KLM-418', exact: true }).click()
				await waitForCondition(
					'the second departure toast shows',
					() => collectShownToasts(toaster).length === 1,
				)
				await page.getByRole('button', { name: 'Call HKA-219', exact: true }).click()
				expect(readPerception('Yard status')).toBe('HKA-219 called to dock 3.')
				await page.getByRole('button', { name: 'Undo', exact: true }).click()
				expect(readPerception('Yard status')).toBe('Dock 3 is taken. KLM-418 waits again.')
				await expect
					.element(page.getByRole('button', { name: 'Call KLM-418', exact: true }))
					.toBeVisible()
				await expect
					.element(page.getByRole('button', { name: 'Depart HKA-219', exact: true }))
					.toBeVisible()
				expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(width)
			} finally {
				harness.destroy()
			}
		},
	)

	it('proves every Yard row of pages.md without silent or idle rows', async () => {
		await page.viewport(390, 844)
		const matrix = parseMatrix('pages', pagesMatrix)
		expect(scanMatrix(matrix)).toStrictEqual([])
		const table = filterMatrixRows(matrix, (row) => row.section === 'Yard')
		const cases: MatrixCase[] = []

		await grantWakePermission()
		const main = await mountYardStage({
			docks: [
				{ number: 1, truck: { plate: 'TRK-104', carrier: 'North Sea Lines', minutes: 15 } },
				{ number: 2, truck: { plate: 'FIN-209', carrier: 'Harbor Express', minutes: 20 } },
				{ number: 3, truck: { plate: 'KLM-418', carrier: 'Baltic Cargo', minutes: 25 } },
				{ number: 4 },
			],
			queue: [
				{ plate: 'KLM-502', carrier: 'Baltic Cargo', minutes: 35 },
				{ plate: 'HKA-219', carrier: 'North Sea Lines', minutes: 45 },
			],
		})
		try {
			const board = requireValue(main.stage.querySelector<HTMLElement>('#yard-board'))
			const toaster = requireValue(
				main.stage.querySelector<HTMLElement>('[data-yard-notifications]'),
			)

			await page.getByRole('button', { name: 'Awake', exact: true }).click()
			await waitForCondition(
				'wake activates for matrix',
				() => readPerception('Screen wake status') === 'The screen stays on.',
			)
			cases.push({
				subject: { page: 'yard', act: 'wake-on' },
				observed: { outcome: 'awake-on' },
			})

			await releaseWakeSentinels(board)
			await waitForCondition(
				'wake releases for matrix',
				() => readPerception('Screen wake status') === 'The screen can turn off.',
			)
			cases.push({
				subject: { page: 'yard', act: 'wake-release' },
				observed: { outcome: 'awake-off' },
			})

			document.dispatchEvent(new Event('visibilitychange'))
			await waitForCondition(
				'wake reacquires for matrix',
				() => readPerception('Screen wake status') === 'The screen stays on.',
			)
			cases.push({
				subject: { page: 'yard', act: 'wake-return' },
				observed: { outcome: 'awake-on' },
			})

			await page.getByRole('button', { name: 'Call KLM-502', exact: true }).click()
			cases.push({
				subject: { page: 'yard', act: 'call', board: 'free' },
				observed: {
					outcome:
						readPerception('Yard status') === 'KLM-502 called to dock 4.' ? 'called' : 'other',
					focus:
						readName(requireValue(document.activeElement)) === 'Call HKA-219' ? 'moved' : 'other',
				},
			})

			const callRefused = page.getByRole('button', { name: 'Call HKA-219', exact: true })
			await callRefused.click()
			cases.push({
				subject: { page: 'yard', act: 'call', board: 'full' },
				observed: {
					outcome:
						readPerception('Yard status') === 'No dock is free. Send a truck off first.'
							? 'refused-call'
							: 'other',
					focus: document.activeElement === callRefused.element() ? 'kept' : 'other',
				},
			})

			await page.getByRole('button', { name: 'Depart KLM-418', exact: true }).click()
			await waitForCondition(
				'toast shows for matrix',
				() => collectShownToasts(toaster).length === 1,
			)
			cases.push({
				subject: { page: 'yard', act: 'depart', board: 'free', next: 'depart' },
				observed: {
					outcome:
						readYardFreeRows(main.stage).join(',') === 'Dock 3' &&
						readPerception('Yard status') === '1 truck waits. Dock 3 is free.' &&
						readText(requireValue(collectShownToasts(toaster)[0])).includes('KLM-418 left dock 3.')
							? 'departed'
							: 'other',
					focus:
						readName(requireValue(document.activeElement)) === 'Depart KLM-502'
							? 'next-depart'
							: 'other',
				},
			})

			await page.getByRole('button', { name: 'Undo', exact: true }).click()
			cases.push({
				subject: { page: 'yard', act: 'undo', board: 'free' },
				observed: {
					outcome:
						readPerception('Yard status') === 'KLM-418 is back at dock 3.' ? 'restored' : 'other',
					focus:
						readName(requireValue(document.activeElement)) === 'Depart KLM-418'
							? 'restored-depart'
							: 'other',
				},
			})

			await page.getByRole('button', { name: 'Depart KLM-418', exact: true }).click()
			await waitForCondition(
				'second toast shows for matrix',
				() => collectShownToasts(toaster).length === 1,
			)
			await page.getByRole('button', { name: 'Call HKA-219', exact: true }).click()
			await page.getByRole('button', { name: 'Undo', exact: true }).click()
			cases.push({
				subject: { page: 'yard', act: 'undo', board: 'taken' },
				observed: {
					outcome:
						readPerception('Yard status') === 'Dock 3 is taken. KLM-418 waits again.'
							? 'refused-undo'
							: 'other',
				},
			})
		} finally {
			main.destroy()
		}

		// No press stands between the mount and the two endings, so a slow machine reads the same status.
		const short = await mountYardStage({
			docks: [
				{ number: 1, truck: { plate: 'TRK-104', carrier: 'North Sea Lines', minutes: 1 / 60 } },
				{ number: 2, truck: { plate: 'FIN-209', carrier: 'Harbor Express', minutes: 1 / 60 } },
				{ number: 3, truck: { plate: 'KLM-418', carrier: 'Baltic Cargo', minutes: 25 } },
				{ number: 4, truck: { plate: 'KLM-502', carrier: 'Baltic Cargo', minutes: 35 } },
			],
			queue: [],
		})
		try {
			await waitForCondition(
				'both short slots expire for matrix',
				() => readYardLateRows(short.stage).join(',') === 'Dock 1,Dock 2',
				{ budget: 4000 },
			)
			cases.push({
				subject: { page: 'yard', act: 'expire-two', board: 'full' },
				observed: {
					outcome:
						readPerception('Yard status') === 'Docks 1 and 2 are late.'
							? 'both-late-one-status'
							: 'other',
				},
			})
		} finally {
			short.destroy()
		}

		await denyWakePermission()
		const denied = await mountYardStage()
		try {
			await page.getByRole('button', { name: 'Awake', exact: true }).click()
			await waitForCondition(
				'wake failure arrives for matrix',
				() => readPerception('Screen wake status') === 'This browser did not keep the screen on.',
			)
			cases.push({
				subject: { page: 'yard', act: 'wake-error' },
				observed: { outcome: 'awake-error' },
			})
		} finally {
			denied.destroy()
		}

		const withCall = await mountYardStage({
			docks: [
				{ number: 1, truck: { plate: 'KLM-418', carrier: 'Baltic Cargo', minutes: 15 } },
				{ number: 2 },
				{ number: 3 },
				{ number: 4 },
			],
			queue: [{ plate: 'KLM-502', carrier: 'Baltic Cargo', minutes: 35 }],
		})
		try {
			await page.getByRole('button', { name: 'Depart KLM-418', exact: true }).click()
			cases.push({
				subject: { page: 'yard', act: 'depart', board: 'free', next: 'call' },
				observed: {
					outcome:
						readPerception('Yard status') === '1 truck waits. 4 docks are free.'
							? 'departed'
							: 'other',
					focus:
						readName(requireValue(document.activeElement)) === 'Call KLM-502'
							? 'first-call'
							: 'other',
				},
			})
		} finally {
			withCall.destroy()
		}

		const empty = await mountYardStage({
			docks: [
				{ number: 1, truck: { plate: 'KLM-418', carrier: 'Baltic Cargo', minutes: 15 } },
				{ number: 2 },
				{ number: 3 },
				{ number: 4 },
			],
			queue: [],
		})
		try {
			await page.getByRole('button', { name: 'Depart KLM-418', exact: true }).click()
			cases.push({
				subject: { page: 'yard', act: 'depart', board: 'empty', next: 'nothing' },
				observed: {
					outcome:
						readPerception('Yard status') === 'No truck waits. 4 docks are free.'
							? 'departed'
							: 'other',
					focus:
						readName(requireValue(document.activeElement)) === 'Docks' ? 'docks-heading' : 'other',
				},
			})
		} finally {
			empty.destroy()
		}

		const lateUndo = await mountYardStage({
			docks: [
				{ number: 1, truck: { plate: 'KLM-418', carrier: 'Baltic Cargo', minutes: -1 } },
				{ number: 2 },
				{ number: 3 },
				{ number: 4 },
			],
			queue: [],
		})
		try {
			const toaster = requireValue(
				lateUndo.stage.querySelector<HTMLElement>('[data-yard-notifications]'),
			)
			cases.push({
				subject: { page: 'yard', act: 'past-deadline', board: 'free' },
				observed: {
					outcome:
						readYardLateRows(lateUndo.stage).join(',') === 'Dock 1' &&
						readPerception('Yard status') === 'KLM-418 is late at dock 1.'
							? 'late-on-build'
							: 'other',
				},
			})
			await page.getByRole('button', { name: 'Depart KLM-418', exact: true }).click()
			await waitForCondition(
				'late departure toast shows for matrix',
				() => collectShownToasts(toaster).length === 1,
			)
			await page.getByRole('button', { name: 'Undo', exact: true }).click()
			cases.push({
				subject: { page: 'yard', act: 'undo-late', board: 'free' },
				observed: {
					outcome:
						readYardLateRows(lateUndo.stage).join(',') === 'Dock 1' &&
						readPerception('Yard status') === 'KLM-418 is back at dock 1.'
							? 'restored-late'
							: 'other',
					focus:
						readName(requireValue(document.activeElement)) === 'Depart KLM-418'
							? 'restored-depart'
							: 'other',
				},
			})
		} finally {
			lateUndo.destroy()
		}

		expect(scanMatrixCases(table, cases)).toStrictEqual([])
		expect(
			scanMatrixIdle(
				table,
				cases.map(({ subject }) => subject),
			),
		).toStrictEqual([])
	})
})

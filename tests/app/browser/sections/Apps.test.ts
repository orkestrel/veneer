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
import { CLASS_NAMES } from '@src/core'
import { Apps, collectNames } from '@app/browser'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { PACK_STORAGE } from '../../../../app/browser/constants.js'
import notificationCenter from '../../../../app/browser/sections/notification-center.html?raw'
import todoList from '../../../../app/browser/sections/todo-list.html?raw'
import {
	COMPONENT_WAIT,
	applyPack,
	applyTheme,
	buildShowcase,
	enterShowcaseRegion,
	readPaintedContrast,
	readLabelledButton,
	readLineBoxes,
	readMarkContrast,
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
	['Notification center', 'Bell with a panel'],
	['Notification center', 'Answers in place'],
	['Notification center', 'Page of notifications'],
	['Task list', 'Tasks for a shift'],
] as const
// The caption holds the page's own code buttons, which no specimen owns.
const CONTROLS =
	':is(button, input:not([type="checkbox"], [type="radio"]), label.btn, .form-check-label):not(figcaption *)'
// A visually-hidden run is clipped to one pixel, so its text box says nothing about the frame.
const DRAWN = ':not(.visually-hidden, :has(.visually-hidden))'

describe('Apps specimens', () => {
	// One mount serves every look and the behavior: a look changes the paint alone, and each case
	// enters its section and drives its own figure.
	beforeAll(async () => {
		await page.viewport(1280, 844)
		await buildShowcase()
	}, 120_000)

	beforeEach(async () => {
		await page.viewport(390, 844)
		await waitForPaint()
	})

	afterAll(async () => {
		localStorage.removeItem(PACK_STORAGE)
		await resetShowcase(VIEWPORT)
	})

	describe.each(LOOKS)('in the %s pack and %s mode', (_pack, mode, packed) => {
		beforeAll(async () => {
			await page.viewport(1280, 844)
			await applyPack(packed)
			await applyTheme(mode)
		}, 60_000)

		it.each(SPECIMENS)(
			'keeps, in the section %s, the specimen %s inside its frame at 390 px and 1280 px with a gap between its blocks, targets of 44 px on the phone, its text over 4.5:1, and its marks over 3:1',
			async (section, title) => {
				await enterShowcaseRegion(section)
				const root = document.documentElement
				const figure = resolveSpecimen(title)
				const body = requireValue(figure.querySelector('.card-body'))
				for (const width of [390, 1280]) {
					await page.viewport(width, 844)
					await waitForPaint()
					expect(root.scrollWidth).toBe(root.clientWidth)
					const edge = body.getBoundingClientRect().right
					expect(
						[...body.querySelectorAll(DRAWN)]
							.filter((part) => part.checkVisibility({ visibilityProperty: true }))
							.flatMap((part) => [part.getBoundingClientRect(), ...readLineBoxes(part)])
							.filter((box) => box.right > edge),
					).toStrictEqual([])
					const gaps = [body, ...body.querySelectorAll('.d-flex, .d-sm-flex, .vstack')]
						.map((block) =>
							[...block.children]
								.filter(
									(child) =>
										child.checkVisibility({ visibilityProperty: true }) &&
										!child.matches('.offcanvas, .form-check-label'),
								)
								.map((child) => child.getBoundingClientRect()),
						)
						.flatMap((boxes) =>
							boxes.slice(1).map((box, index) => {
								const last = requireValue(boxes[index])
								return Math.max(box.top - last.bottom, box.left - last.right)
							}),
						)
					expect(gaps.filter((space) => space < 4)).toStrictEqual([])
				}
				await page.viewport(390, 844)
				await waitForPaint()
				expect(
					[...figure.querySelectorAll<HTMLElement>(CONTROLS)]
						.filter(
							(control) =>
								control.checkVisibility() &&
								Math.min(control.offsetHeight, control.offsetWidth) < 44,
						)
						.map((control) => control.outerHTML),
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
				const marks = [...figure.querySelectorAll('svg, .status-dot')].filter((mark) =>
					mark.checkVisibility({ visibilityProperty: true }),
				)
				expect(marks.length).toBeGreaterThan(0)
				expect(
					marks.filter(
						(mark) =>
							(mark.matches('svg')
								? readColorContrast(requireValue(mark.parentElement), readStyle(mark, 'color'))
								: readMarkContrast(mark)) < 3,
					),
				).toStrictEqual([])
			},
			60_000,
		)

		it('reserves two lines of text at most for the state of the tasks at 390 px, with Undo at the end of that line', async () => {
			await enterShowcaseRegion('Task list')
			const figure = resolveSpecimen('Tasks for a shift')
			const line = requireValue(figure.querySelector('[role="status"]'))
			const undo = requireValue(figure.querySelector('[data-apps-undo]'))
			const [text, button] = [line, undo].map((part) => part.getBoundingClientRect())
			if (!text || !button) throw new Error('Missing line')
			const height = Number.parseFloat(readStyle(line, 'line-height'))
			expect(text.height / height).toBeLessThanOrEqual(2.05)
			expect(button.left).toBeGreaterThanOrEqual(text.right)
			expect(
				Math.abs((button.top + button.bottom) / 2 - (text.top + text.bottom) / 2),
			).toBeLessThan(1)
		})
	})

	// A look changes no box and no answer, so the states of a control run in one look.
	describe('behavior', () => {
		beforeAll(async () => {
			await page.viewport(1280, 844)
			await applyPack(false)
			await applyTheme('light')
		}, 60_000)

		it('opens the bell as a sheet under 768 px, reads one notification, marks the rest read, brings them back from Undo, says each step one time, and returns the focus to the bell', async () => {
			await enterShowcaseRegion('Notification center')
			const figure = resolveSpecimen('Bell with a panel')
			const bell = requireValue(figure.querySelector<HTMLElement>('[data-bs-toggle="dropdown"]'))
			const sheet = requireValue(figure.querySelector<HTMLElement>('.offcanvas'))
			const menu = requireValue(figure.querySelector<HTMLElement>('.dropdown-menu'))
			const badge = requireValue(bell.querySelector<HTMLElement>('.badge'))
			const line = requireValue(figure.querySelector<HTMLElement>('[role="status"]'))
			const held = [bell, badge, ...figure.querySelectorAll('.card-body, figcaption')]
			const rest = readOffsetBoxes(held, figure)
			const spoken: string[] = []
			const observer = new MutationObserver(() => spoken.push(line.textContent))
			observer.observe(line, { childList: true })
			expect((await readAccessibilityNode(bell)).name).toBe('Notifications 3 unread')
			expect([
				sheet.checkVisibility({ visibilityProperty: true }),
				menu.checkVisibility(),
			]).toStrictEqual([false, false])
			try {
				bell.focus()
				await pressKeys('{Enter}')
				await waitForCondition(
					'the sheet opens',
					() => sheet.matches('.show') && sheet.contains(document.activeElement),
					COMPONENT_WAIT,
				)
				await waitForPaint()
				expect([menu.checkVisibility(), sheet.ariaModal]).toStrictEqual([false, 'true'])
				expect((await readAccessibilityNode(sheet)).name).toBe('Notifications')
				const frame = sheet.getBoundingClientRect()
				expect([frame.left, frame.right, Math.round(frame.bottom)]).toStrictEqual([
					0,
					document.documentElement.clientWidth,
					innerHeight,
				])
				expect(frame.top).toBeGreaterThan(0)
				expect(
					[...sheet.querySelectorAll(DRAWN)]
						.flatMap((part) => [part.getBoundingClientRect(), ...readLineBoxes(part)])
						.filter((run) => run.right > frame.right),
				).toStrictEqual([])
				const body = requireValue(sheet.querySelector('.offcanvas-body'))
				expect(body.scrollHeight).toBeLessThanOrEqual(body.clientHeight)
				const entries = [...sheet.querySelectorAll<HTMLElement>('.list-group-item')]
				const [read, undo, close] = ['Mark read', 'Undo', 'Close'].map((word) =>
					requireValue(
						[...sheet.querySelectorAll<HTMLElement>('.btn')].find((button) =>
							button.textContent.trim().startsWith(word),
						),
					),
				)
				expect(
					[...entries, requireValue(read), requireValue(undo), requireValue(close)].filter(
						({ offsetHeight, offsetWidth }) => Math.min(offsetHeight, offsetWidth) < 44,
					),
				).toStrictEqual([])
				// A time that ticks over a minute changes its own width, so the row stands for its parts.
				const parts = [
					...sheet.querySelectorAll('.offcanvas-body *:not(.list-group-item *, .status-dot)'),
				]
				const boxes = readOffsetBoxes(parts, sheet)
				expect(
					entries.map((entry) => [
						entry.innerText.startsWith('Unread'),
						entry.querySelector('time')?.textContent,
					]),
				).toStrictEqual([
					[true, expect.stringMatching(/^\d+ minutes ago$/u)],
					[true, expect.stringMatching(/^\d+ minutes ago$/u)],
					[true, 'yesterday'],
					[false, '3 days ago'],
				])
				const first = requireValue(entries[0])
				first.focus()
				await pressKeys('{Enter}')
				expect([document.activeElement, badge.textContent.trim()]).toStrictEqual([
					first,
					'2 unread',
				])
				expect(readRing(first)).toBeDefined()
				expect((await readAccessibilityNode(first)).name).toMatch(/^Customs hold/u)
				await userEvent.click(requireValue(read))
				expect([
					document.activeElement,
					read?.ariaDisabled,
					readStyle(badge, 'visibility'),
				]).toStrictEqual([read, 'true', 'hidden'])
				expect(entries.filter((entry) => entry.innerText.startsWith('Unread'))).toStrictEqual([])
				await userEvent.click(requireValue(read), { force: true })
				await sendTouch('touchStart', requireValue(undo), { x: 12, y: 12 })
				await sendTouch('touchEnd')
				await waitForCondition('Undo brings the marks back', () => read?.ariaDisabled === 'false')
				expect([document.activeElement, badge.textContent.trim()]).toStrictEqual([read, '2 unread'])
				expect(spoken).toStrictEqual([
					'Customs hold is read. 2 notifications are unread.',
					'All notifications are read.',
					'2 notifications are unread.',
				])
				expect(readOffsetBoxes(parts, sheet)).toStrictEqual(boxes)
				await userEvent.click(requireValue(close))
				await waitForCondition(
					'the bell takes the focus back',
					() =>
						document.activeElement === bell && !sheet.checkVisibility({ visibilityProperty: true }),
					COMPONENT_WAIT,
				)
				expect((await readAccessibilityNode(bell)).name).toBe('Notifications 2 unread')
				expect(readOffsetBoxes(held, figure)).toStrictEqual(rest)
			} finally {
				observer.disconnect()
			}
		}, 60_000)

		it.each([768, 1280])(
			'opens the same panel as a menu under the bell at %i px, keeps it open through a press, and closes it on Escape with the focus on the bell',
			async (width) => {
				await enterShowcaseRegion('Notification center')
				await page.viewport(width, 844)
				await waitForPaint()
				const figure = resolveSpecimen('Bell with a panel')
				const bell = requireValue(figure.querySelector<HTMLElement>('[data-bs-toggle="dropdown"]'))
				const sheet = requireValue(figure.querySelector<HTMLElement>('.offcanvas'))
				const menu = requireValue(figure.querySelector<HTMLElement>('.dropdown-menu'))
				await userEvent.click(bell)
				await waitForPaint()
				expect([
					bell.ariaExpanded,
					sheet.checkVisibility({ visibilityProperty: true }),
				]).toStrictEqual(['true', false])
				expect((await readAccessibilityNode(menu)).name).toBe('Notifications')
				const box = menu.getBoundingClientRect()
				expect(Math.abs(box.right - bell.getBoundingClientRect().right)).toBeLessThanOrEqual(1)
				expect(box.width).toBeGreaterThanOrEqual(280)
				expect([box.left >= 0, box.bottom <= innerHeight]).toStrictEqual([true, true])
				expect(document.documentElement.scrollWidth).toBe(document.documentElement.clientWidth)
				const entries = [...menu.querySelectorAll<HTMLElement>('.list-group-item')]
				expect(entries).toHaveLength(4)
				expect(
					[...menu.querySelectorAll(DRAWN)]
						.flatMap((part) => [part.getBoundingClientRect(), ...readLineBoxes(part)])
						.filter((run) => run.right > box.right),
				).toStrictEqual([])
				await userEvent.click(requireValue(entries[3]))
				await waitForPaint()
				expect([menu.checkVisibility(), document.activeElement]).toStrictEqual([true, entries[3]])
				await pressKeys('{Escape}')
				expect([menu.checkVisibility(), bell.ariaExpanded, document.activeElement]).toStrictEqual([
					false,
					'false',
					bell,
				])
			},
			60_000,
		)

		it('takes an answer in place by a pointer and by a key, reads as answered, hands the focus to Undo and back, says each step one time, and holds every box', async () => {
			await enterShowcaseRegion('Notification center')
			const figure = resolveSpecimen('Answers in place')
			const [first, second] = figure.querySelectorAll<HTMLElement>('li')
			const line = requireValue(figure.querySelector<HTMLElement>('[role="status"]'))
			const held = [...figure.querySelectorAll('.card-body, .card-body *, figcaption')].filter(
				(element) => element.closest('.tab-pane, time') === null,
			)
			const rest = readOffsetBoxes(held, figure)
			const spoken: string[] = []
			const observer = new MutationObserver(() => spoken.push(line.textContent))
			observer.observe(line, { childList: true })
			expect(line.textContent.trim()).toBe('2 requests wait for an answer.')
			const [accept] = requireValue(first).querySelectorAll('button')
			const [, decline] = requireValue(second).querySelectorAll('button')
			const pane = requireValue(first?.querySelectorAll<HTMLElement>('.tab-pane')[1])
			const other = requireValue(second?.querySelectorAll<HTMLElement>('.tab-pane')[1])
			try {
				await userEvent.click(requireValue(accept))
				expect(document.activeElement).toBe(pane.querySelector('button'))
				expect(pane.innerText.split(/\s+/u)).toStrictEqual(['Accepted', 'Undo'])
				expect(accept?.checkVisibility({ visibilityProperty: true })).toBe(false)
				decline?.focus()
				await pressKeys('{Enter}')
				expect(document.activeElement).toBe(other.querySelector('button'))
				expect(readRing(requireValue(other.querySelector('button')))).toBeDefined()
				expect(other.innerText.split(/\s+/u)).toStrictEqual(['Declined', 'Undo'])
				expect(readOffsetBoxes(held, figure)).toStrictEqual(rest)
				await pressKeys('{Enter}')
				expect(document.activeElement).toBe(decline)
				await userEvent.click(requireValue(pane.querySelector('button')))
				expect(document.activeElement).toBe(accept)
				expect(spoken).toStrictEqual([
					'Lisbon run is accepted. 1 request waits for an answer.',
					'Dock change is declined. No request waits for an answer.',
					'Dock change waits again. 1 request waits for an answer.',
					'Lisbon run waits again. 2 requests wait for an answer.',
				])
				expect(readOffsetBoxes(held, figure)).toStrictEqual(rest)
			} finally {
				observer.disconnect()
			}
		}, 60_000)

		it('unfolds a notification of the page and takes its mark, leaves out the read ones under Unread, says so where none is left, and holds the controls and the focus', async () => {
			await enterShowcaseRegion('Notification center')
			const figure = resolveSpecimen('Page of notifications')
			const line = requireValue(figure.querySelector<HTMLElement>('[role="status"]'))
			const [all, unread] = figure.querySelectorAll<HTMLInputElement>('input[type="radio"]')
			const [read, undo] = ['Mark read', 'Undo'].map((word) =>
				requireValue(
					[...figure.querySelectorAll<HTMLElement>('.btn')].find((button) =>
						button.textContent.trim().startsWith(word),
					),
				),
			)
			const held = [
				...figure.querySelectorAll('[role="radiogroup"], [role="radiogroup"] *, [role="status"]'),
				requireValue(read),
				requireValue(undo),
			]
			const entries = [...figure.querySelectorAll<HTMLElement>('.accordion-item')]
			const titles = [...figure.querySelectorAll('[data-apps-title]')]
			const texts = [...figure.querySelectorAll('.card-body p')]
			const rest = readOffsetBoxes(held, figure)
			const spoken: string[] = []
			const observer = new MutationObserver(() => spoken.push(line.textContent))
			observer.observe(line, { childList: true })
			try {
				expect(
					titles.filter((title) => title.checkVisibility()).map((title) => title.textContent),
				).toStrictEqual([
					'Customs hold',
					'Invoice paid',
					'Driver assigned',
					'Rate change',
					'Dock closed',
				])
				unread?.focus()
				await pressKeys('{ArrowLeft}{ArrowRight}')
				expect([unread?.checked, document.activeElement]).toStrictEqual([true, unread])
				expect(
					titles.filter((title) => title.checkVisibility()).map((title) => title.textContent),
				).toStrictEqual(['Customs hold', 'Invoice paid', 'Rate change'])
				const toggle = requireValue(entries[0]?.querySelector<HTMLElement>('.accordion-button'))
				expect((await readAccessibilityNode(toggle)).name).toMatch(/^Unread: Customs hold/u)
				await userEvent.click(toggle)
				await waitForCondition(
					'the notification unfolds',
					() => entries[0]?.querySelector('.collapse.show') !== null,
					COMPONENT_WAIT,
				)
				await waitForPaint()
				expect([toggle.ariaExpanded, document.activeElement]).toStrictEqual(['true', toggle])
				expect((await readAccessibilityNode(toggle)).name).toMatch(/^Customs hold/u)
				// An opened notification stays, so the focus has a place to stand.
				expect(
					titles.filter((title) => title.checkVisibility()).map((title) => title.textContent),
				).toHaveLength(3)
				await userEvent.click(requireValue(read))
				expect([
					titles.filter((title) => title.checkVisibility()).map((title) => title.textContent),
					document.activeElement,
					read?.ariaDisabled,
				]).toStrictEqual([[], read, 'true'])
				expect(
					texts.filter((text) => text.checkVisibility()).map((text) => text.textContent.trim()),
				).toStrictEqual(['Notifications', 'No unread notifications.'])
				expect(readOffsetBoxes(held, figure)).toStrictEqual(rest)
				await userEvent.click(requireValue(undo))
				expect([
					titles.filter((title) => title.checkVisibility()).map((title) => title.textContent),
					document.activeElement,
				]).toStrictEqual([['Invoice paid', 'Rate change'], read])
				await userEvent.click(requireValue(all?.labels?.[0]))
				expect(
					titles.filter((title) => title.checkVisibility()).map((title) => title.textContent),
				).toHaveLength(5)
				expect(spoken).toStrictEqual([
					'The list shows 3 unread notifications.',
					'Customs hold is read. 2 notifications are unread.',
					'All notifications are read.',
					'2 notifications are unread.',
					'The list shows 5 notifications.',
				])
				expect(readOffsetBoxes(held, figure)).toStrictEqual(rest)
				toggle.click()
				await waitForCondition(
					'the notification folds again',
					() => toggle.ariaExpanded === 'false',
					COMPONENT_WAIT,
				)
			} finally {
				observer.disconnect()
			}
		}, 60_000)

		it('adds a task from the keys, checks it by a touch, counts it in the filter and the line, refuses an empty name, and holds the controls', async () => {
			await enterShowcaseRegion('Task list')
			const figure = resolveSpecimen('Tasks for a shift')
			const field = requireValue(figure.querySelector<HTMLInputElement>('form input'))
			const line = requireValue(figure.querySelector<HTMLElement>('[role="status"]'))
			const tasks = figure.getElementsByTagName('li')
			const filters = [...figure.querySelectorAll<HTMLElement>('label.btn')]
			const held = [
				field,
				...figure.querySelectorAll('form button[type="submit"].btn-primary, label.btn'),
				requireValue(line.closest('.align-items-center')),
			]
			const rest = readOffsetBoxes(held, figure)
			const spoken: string[] = []
			const observer = new MutationObserver(() => spoken.push(line.textContent))
			observer.observe(line, { childList: true })
			try {
				expect([
					filters.map((filter) => filter.textContent),
					line.textContent.trim(),
				]).toStrictEqual([['All 4', 'Open 3', 'Done 1'], '3 tasks are open.'])
				expect((await readAccessibilityNode(field)).name).toBe('Task')
				field.focus()
				await pressKeys('{Enter}')
				expect([tasks.length, document.activeElement]).toStrictEqual([4, field])
				await pressKeys('Seal trailer 7{Enter}')
				expect([
					tasks.length,
					field.value,
					document.activeElement,
					filters.map((filter) => filter.textContent),
				]).toStrictEqual([5, '', field, ['All 5', 'Open 4', 'Done 1']])
				const added = requireValue(tasks[4])
				const box = requireValue(added.querySelector<HTMLInputElement>('input[type="checkbox"]'))
				const label = requireValue(box.labels?.[0])
				const row = readOffsetBoxes([added], added)
				expect([label.textContent, readStyle(label, 'text-decoration-line')]).toStrictEqual([
					'Seal trailer 7',
					'none',
				])
				expect(
					[...added.querySelectorAll('button')]
						.slice(0, 2)
						.map((button) => [button.ariaLabel, button.title]),
				).toStrictEqual([
					['Rename Seal trailer 7', 'Rename Seal trailer 7'],
					['Delete Seal trailer 7', 'Delete Seal trailer 7'],
				])
				label.scrollIntoView({ behavior: 'instant', block: 'center' })
				await sendTouch('touchStart', label, { x: 20, y: 20 })
				await sendTouch('touchEnd')
				await waitForCondition('the touch checks the task', () => box.checked)
				await waitForCondition(
					'the text is struck through',
					() => readStyle(label, 'text-decoration-line') === 'line-through',
				)
				expect([
					filters.map((filter) => filter.textContent),
					readOffsetBoxes([added], added),
				]).toStrictEqual([['All 5', 'Open 3', 'Done 2'], row])
				box.focus()
				await pressKeys(' ')
				expect([
					box.checked,
					document.activeElement,
					filters.map((filter) => filter.textContent),
				]).toStrictEqual([false, box, ['All 5', 'Open 4', 'Done 1']])
				expect(readRing(box)).toBeDefined()
				expect(spoken).toStrictEqual([
					'Write a task first. 3 tasks are open.',
					'Seal trailer 7 is added. 4 tasks are open.',
					'Seal trailer 7 is done. 3 tasks are open.',
					'Seal trailer 7 is open again. 4 tasks are open.',
				])
				expect(readOffsetBoxes(held, figure)).toStrictEqual(rest)
			} finally {
				observer.disconnect()
			}
		}, 60_000)

		it('renames a task in its own box, saves on Enter and on Save, returns on Escape and on Cancel, and refuses an empty name', async () => {
			await enterShowcaseRegion('Task list')
			const figure = resolveSpecimen('Tasks for a shift')
			const line = requireValue(figure.querySelector<HTMLElement>('[role="status"]'))
			const task = requireValue(figure.querySelector('li'))
			const label = requireValue(task.querySelector<HTMLElement>('.form-check-label'))
			const [rename, remove, save, cancel] = task.querySelectorAll('button')
			const name = requireValue(task.querySelector<HTMLInputElement>('form input'))
			const held = [task, ...figure.querySelectorAll('.card-body, form, figcaption')]
			const rest = readOffsetBoxes(held, figure)
			expect(label.textContent).toBe('Confirm dock 4')
			await userEvent.click(requireValue(rename))
			expect([
				document.activeElement,
				name.value,
				name.selectionEnd,
				label.checkVisibility({ visibilityProperty: true }),
				remove?.checkVisibility({ visibilityProperty: true }),
			]).toStrictEqual([name, 'Confirm dock 4', 14, false, false])
			expect((await readAccessibilityNode(name)).name).toBe('Task name')
			expect(
				[save, cancel].map(
					(button) => Math.min(button?.offsetHeight ?? 0, button?.offsetWidth ?? 0) >= 44,
				),
			).toStrictEqual([true, true])
			expect(name.offsetWidth).toBeGreaterThanOrEqual(140)
			expect(readOffsetBoxes(held, figure)).toStrictEqual(rest)
			await pressKeys('Confirm dock 5{Enter}')
			expect([
				label.textContent,
				document.activeElement,
				rename?.ariaLabel,
				remove?.title,
			]).toStrictEqual(['Confirm dock 5', rename, 'Rename Confirm dock 5', 'Delete Confirm dock 5'])
			expect(line.textContent).toMatch(/^Renamed to Confirm dock 5\. \d tasks are open\.$/u)
			await pressKeys('{Enter}')
			await pressKeys('Lost{Escape}')
			expect([label.textContent, document.activeElement]).toStrictEqual(['Confirm dock 5', rename])
			await pressKeys('{Enter}{Delete}{Enter}')
			expect([document.activeElement, line.textContent]).toStrictEqual([
				name,
				expect.stringMatching(/^A task needs a name\./u),
			])
			await userEvent.click(requireValue(cancel))
			expect([label.textContent, document.activeElement]).toStrictEqual(['Confirm dock 5', rename])
			await userEvent.click(requireValue(rename))
			await pressKeys('Confirm dock 4')
			await userEvent.click(requireValue(save))
			expect([label.textContent, document.activeElement]).toStrictEqual(['Confirm dock 4', rename])
			expect(readOffsetBoxes(held, figure)).toStrictEqual(rest)
		}, 60_000)

		it('deletes a task with the focus on the next one or on the field, brings it back in its place from Undo, filters open and done tasks, and says where none is left', async () => {
			await enterShowcaseRegion('Task list')
			const figure = resolveSpecimen('Tasks for a shift')
			const field = requireValue(figure.querySelector<HTMLInputElement>('form input'))
			const line = requireValue(figure.querySelector<HTMLElement>('[role="status"]'))
			const undo = requireValue(figure.querySelector<HTMLElement>('[data-apps-undo]'))
			const [all, open, done] = figure.querySelectorAll<HTMLInputElement>('input[type="radio"]')
			const list = requireValue(figure.querySelector('ul'))
			const empty = requireValue(figure.querySelector<HTMLElement>('ul + p'))
			const before = list.innerText.trim().split(/\s*\n\s*/u)
			const [first = '', second = ''] = before
			const last = before.at(-1) ?? ''
			const held = [
				field,
				requireValue(line.closest('.align-items-center')),
				undo,
				...figure.querySelectorAll('label.btn'),
			]
			const rest = readOffsetBoxes(held, figure)
			expect(undo.checkVisibility({ visibilityProperty: true })).toBe(false)
			// The words of each state fit the room of the line, so no state moves a box.
			for (const name of before) {
				readLabelledButton(figure, `Delete ${name}`).click()
				expect(line.textContent).toContain(`${name} is deleted.`)
				expect(readOffsetBoxes(held, figure)).toStrictEqual(rest)
				undo.click()
			}
			readLabelledButton(figure, `Delete ${first}`).focus()
			await pressKeys('{Enter}')
			expect(list.innerText.trim().split(/\s*\n\s*/u)).toStrictEqual(before.slice(1))
			expect(document.activeElement?.closest('li')?.textContent).toContain(second)
			expect(line.textContent).toMatch(
				new RegExp(`^${first} is deleted\\. \\d tasks are open\\.$`, 'u'),
			)
			expect(undo.checkVisibility({ visibilityProperty: true })).toBe(true)
			await userEvent.click(undo)
			expect(list.innerText.trim().split(/\s*\n\s*/u)).toStrictEqual(before)
			expect(document.activeElement?.closest('li')?.textContent).toContain(first)
			expect(undo.checkVisibility({ visibilityProperty: true })).toBe(false)
			await userEvent.click(readLabelledButton(figure, `Delete ${last}`))
			expect([document.activeElement, list.innerText.trim().split(/\s*\n\s*/u)]).toStrictEqual([
				field,
				before.slice(0, -1),
			])
			await userEvent.click(undo)
			expect(list.innerText.trim().split(/\s*\n\s*/u)).toStrictEqual(before)
			await userEvent.click(requireValue(done?.labels?.[0]))
			expect(list.innerText.trim().split(/\s*\n\s*/u)).toStrictEqual(['Weigh parcel HB-2071'])
			const box = requireValue(
				[...figure.querySelectorAll<HTMLInputElement>('li input[type="checkbox"]')].find(
					(input) => input.checked,
				),
			)
			box.focus()
			await pressKeys(' ')
			// The task leaves the Done list, so the focus moves to the field.
			expect([list.innerText.trim().split(/\s*\n\s*/u), document.activeElement]).toStrictEqual([
				[''],
				field,
			])
			expect([empty.checkVisibility(), empty.innerText]).toStrictEqual([
				true,
				'No task is done yet.',
			])
			await pressKeys('Load pallets{Enter}')
			expect([all?.checked, list.innerText.trim().split(/\s*\n\s*/u)]).toStrictEqual([
				true,
				[...before, 'Load pallets'],
			])
			await userEvent.click(readLabelledButton(figure, 'Delete Load pallets'))
			box.click()
			open?.focus()
			await pressKeys('{ArrowRight}{ArrowLeft}')
			expect([open?.checked, list.innerText.trim().split(/\s*\n\s*/u)]).toStrictEqual([
				true,
				before.filter((name) => name !== 'Weigh parcel HB-2071'),
			])
			await userEvent.click(requireValue(all?.labels?.[0]))
			expect(list.innerText.trim().split(/\s*\n\s*/u)).toStrictEqual(before)
			expect(readOffsetBoxes(held, figure)).toStrictEqual(rest)
			for (const name of before) await userEvent.click(readLabelledButton(figure, `Delete ${name}`))
			expect([list.innerText.trim().split(/\s*\n\s*/u), document.activeElement]).toStrictEqual([
				[''],
				field,
			])
			expect(line.textContent).toMatch(/^.+ is deleted\. No task is open\.$/u)
			expect([empty.checkVisibility(), empty.innerText]).toStrictEqual([
				true,
				'No tasks yet. Add the first one.',
			])
			undo.click()
			expect(list.innerText.trim().split(/\s*\n\s*/u)).toStrictEqual([last])
		}, 60_000)
	})

	describe.each(LOOKS)('states in the %s pack and %s mode', (_pack, mode, packed) => {
		beforeAll(async () => {
			await page.viewport(1280, 844)
			await applyPack(packed)
			await applyTheme(mode)
		}, 60_000)

		it('reads every text of the open sheet, and its line after Mark read, over 4.5:1', async () => {
			await enterShowcaseRegion('Notification center')
			const figure = resolveSpecimen('Bell with a panel')
			const sheet = requireValue(figure.querySelector<HTMLElement>('.offcanvas'))
			const line = requireValue(figure.querySelector('[role="status"]'))
			requireValue(figure.querySelector<HTMLElement>('[data-bs-toggle="dropdown"]')).click()
			await waitForCondition(
				'the sheet opens',
				() => sheet.matches('.show') && sheet.contains(document.activeElement),
				COMPONENT_WAIT,
			)
			await waitForPaint()
			const [read, undo, close] = ['Mark read', 'Undo', 'Close'].map((word) =>
				requireValue(
					[...sheet.querySelectorAll<HTMLElement>('.btn')].find((button) =>
						button.textContent.trim().startsWith(word),
					),
				),
			)
			const texts = [...sheet.querySelectorAll('*')].filter((element) =>
				[...element.childNodes].some((node) => node instanceof Text && node.data.trim() !== ''),
			)
			expect(texts.length).toBeGreaterThan(4)
			expect(texts.filter((element) => readPaintedContrast(element) < 4.5)).toStrictEqual([])
			read?.click()
			await waitForPaint()
			expect(read?.ariaDisabled).toBe('true')
			expect(readPaintedContrast(line)).toBeGreaterThanOrEqual(4.5)
			undo?.click()
			close?.click()
			await waitForCondition(
				'the sheet closes',
				() => !sheet.checkVisibility({ visibilityProperty: true }),
				COMPONENT_WAIT,
			)
		}, 60_000)

		it('reads an answer that is taken, an unfolded notification, and a task that is done over 4.5:1', async () => {
			await enterShowcaseRegion('Notification center')
			const answers = resolveSpecimen('Answers in place')
			for (const [index, row] of [...answers.querySelectorAll('li')].entries())
				row.querySelectorAll('button')[index]?.click()
			const shown = [...answers.querySelectorAll<HTMLElement>('.tab-pane.active')]
			expect(shown.map((pane) => pane.innerText.split(/\s+/u)[0])).toStrictEqual([
				'Accepted',
				'Declined',
			])
			const entry = requireValue(
				resolveSpecimen('Page of notifications').querySelector('.accordion-item'),
			)
			const toggle = requireValue(entry.querySelector<HTMLElement>('.accordion-button'))
			toggle.click()
			await waitForCondition(
				'the notification unfolds',
				() => entry.querySelector('.collapse.show') !== null,
				COMPONENT_WAIT,
			)
			await waitForPaint()
			const words = [
				...shown.flatMap((pane) => [...pane.querySelectorAll(':not(.status-dot)')]),
				...[...entry.querySelectorAll('*')].filter((element) =>
					[...element.childNodes].some((node) => node instanceof Text && node.data.trim() !== ''),
				),
			]
			expect(words.filter((word) => readPaintedContrast(word) < 4.5)).toStrictEqual([])
			for (const pane of shown) pane.querySelector('button')?.click()
			toggle.click()
			await enterShowcaseRegion('Task list')
			const box = requireValue(
				resolveSpecimen('Tasks for a shift').querySelector<HTMLInputElement>(
					'li input[type="checkbox"]',
				),
			)
			const label = requireValue(box.labels?.[0])
			box.checked = false
			box.click()
			await waitForCondition(
				'the text is struck through',
				() => readStyle(label, 'text-decoration-line') === 'line-through',
			)
			await waitForPaint()
			expect(readPaintedContrast(label)).toBeGreaterThanOrEqual(4.5)
		}, 60_000)
	})
})

describe('Apps', () => {
	it.each([
		['notification-center', notificationCenter, 3],
		['todo-list', todoList, 1],
	] as const)(
		'carries no style attribute and only registry classes in %s',
		(_id, markup, count) => {
			const host = document.createElement('div')
			host.innerHTML = markup
			const registry = new Set<string>(collectNames(CLASS_NAMES))
			expect(host.querySelectorAll('figure')).toHaveLength(count)
			expect(host.querySelectorAll('[style]')).toHaveLength(0)
			expect([...readClasses(host)].filter((name) => !registry.has(name))).toStrictEqual([])
		},
	)

	it('writes the times alone on load, and answers no control after destroy', () => {
		const fixture = render(`${notificationCenter}${todoList}`)
		const hosts = [...fixture.querySelectorAll<HTMLElement>('[data-apps]')]
		const times = [...fixture.querySelectorAll('time')]
		const dated = /<time[\s\S]*?<\/time>/gu
		const before = hosts.map((host) => host.innerHTML.replaceAll(dated, ''))
		const apps = hosts.map((host) => new Apps(host))
		try {
			expect(apps.map((app) => app.element)).toStrictEqual(hosts)
			expect(hosts).toHaveLength(2)
			expect(times.length).toBeGreaterThan(0)
			for (const time of times) {
				const minutes = (Date.now() - new Date(time.dateTime).getTime()) / 60_000
				expect(minutes).toBeCloseTo(Number(time.dataset.appsAge), 0)
			}
			expect(hosts.map((host) => host.innerHTML.replaceAll(dated, ''))).toStrictEqual(before)
			const answer = requireValue(fixture.querySelector<HTMLElement>('[data-apps-answer]'))
			answer.click()
			expect(answer.closest('.tab-pane.active')).toBeNull()
			expect(apps.map((app) => app.destroyed)).toStrictEqual([false, false])
			for (const app of apps) {
				app.destroy()
				app.destroy()
			}
			expect(apps.map((app) => app.destroyed)).toStrictEqual([true, true])
			const after = hosts.map((host) => host.innerHTML)
			for (const control of fixture.querySelectorAll<HTMLElement>('button[type="button"]'))
				control.click()
			expect(hosts.map((host) => host.innerHTML)).toStrictEqual(after)
		} finally {
			for (const app of apps) app.destroy()
			fixture.remove()
		}
	})
})

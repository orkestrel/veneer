import type { MatrixCase } from '@orkestrel/test'
import bootstrapSheet from '../../../dist/src/bootstrap/index.css?raw'
import stylesSheet from '../../../dist/src/styles/index.css?raw'
import pagesMatrix from '../../fixtures/matrices/pages.md?raw'
import { promisifyTransaction } from '@orkestrel/indexeddb'
import {
	createRecorder,
	filterMatrixRows,
	parseMatrix,
	requireValue,
	scanMatrix,
	scanMatrixCases,
	scanMatrixIdle,
	waitForCondition,
} from '@orkestrel/test'
import {
	pressKeys,
	readClasses,
	readName,
	readStyle,
	readText,
	removeDatabase,
	waitForFrame,
	walkFocus,
} from '@orkestrel/test/browser'
import { createBootstrapModal } from '@src/browser'
import { CLASS_NAMES } from '@src/core'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { collectNames } from '../../../app/browser/helpers.js'
import { Settings } from '../../../app/browser/Settings.js'
import { Preferences } from '../../../app/browser/Preferences.js'
import { ICONS } from '../../../app/browser/templates.js'
import { PACK_STORAGE, PREFERENCES_DATABASE } from '../../../app/browser/constants.js'
import {
	COMPONENT_WAIT,
	applyPack,
	applyTheme,
	buildShowcase,
	createImageFile,
	dispatchFileDrop,
	dispatchFilePaste,
	dispatchIntakeSelection,
	enterExample,
	readKeyRowFit,
	readPaintedContrast,
	openPreferenceFixture,
	readLabelFindings,
	readMarkContrast,
	readSettingsSlot,
	resetShowcase,
	settleShowcaseScroll,
	waitForPaint,
	writePreferenceFixture,
} from '../../setupBrowser.js'

const VIEWPORT = Object.freeze({ width: innerWidth, height: innerHeight })
// The registry's classes, and the tokens each icon's own markup carries.
const ADMITTED: ReadonlySet<string> = new Set([
	...collectNames(CLASS_NAMES),
	...Object.values(ICONS).flatMap((markup) => {
		const template = document.createElement('template')
		template.innerHTML = markup
		return [...readClasses(template.content)]
	}),
])

// These cases leave the page as they found it, so one mount serves them all.
describe('Settings looks', () => {
	beforeAll(async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
		await enterExample('Settings')
	}, 60_000)

	afterAll(() => {
		localStorage.removeItem(PACK_STORAGE)
		return resetShowcase(VIEWPORT)
	})

	it('names its sections and field group with one structural label, sets its counts in monospace, and says what a change made during a save does', () => {
		const stage = requireValue(document.querySelector<HTMLElement>('#settings'))
		const labels = Array.from(stage.querySelectorAll<HTMLElement>('.card .text-uppercase'))
		expect(labels.map((label) => label.textContent.trim())).toStrictEqual([
			'Workspace',
			'Updates',
			'Notifications',
			'Messages',
			'Picture',
			'API keys',
		])
		for (const label of labels)
			expect(
				['small', 'fw-semibold', 'font-monospace', 'text-body-secondary'].filter(
					(name) => !label.classList.contains(name),
				),
			).toStrictEqual([])
		expect(page.getByRole('region', { name: 'Updates', exact: true }).elements()).toHaveLength(1)
		expect(page.getByRole('group', { name: 'Notifications', exact: true }).elements()).toHaveLength(
			1,
		)
		// A figure inside a sentence keeps the body face.
		expect(stage.querySelectorAll('.form-text .font-monospace')).toHaveLength(0)
		expect(readSettingsSlot(stage)).toContain(
			'You can keep editing while a save runs; a change you make during the save stays unsaved. Discard returns to your last saved preferences.',
		)
	})

	it.each([
		['default', 'light', false],
		['default', 'dark', false],
		['One Half', 'light', true],
		['One Half', 'dark', true],
	] as const)(
		'fits a switch for each message and channel at 390 px with no sideways scroll, over its contrast bars, and moves nothing as a column changes, in the %s pack and %s mode',
		async (_pack, mode, packed) => {
			await page.viewport(1280, 900)
			await applyPack(packed)
			await applyTheme(mode)
			const table = requireValue(document.querySelector<HTMLTableElement>('#settings table'))
			const status = requireValue(document.querySelector('[data-settings-status]'))
			await waitForCondition('the fields take input', () => !table.matches(':disabled *'))
			const root = document.documentElement
			for (const width of [1280, 320, 390]) {
				await page.viewport(width, 844)
				await waitForPaint()
				expect(root.scrollWidth).toBe(root.clientWidth)
				const frame = requireValue(table.parentElement)
				expect(table.getBoundingClientRect().right).toBeLessThanOrEqual(
					frame.getBoundingClientRect().right,
				)
			}
			const switches = [...table.querySelectorAll('input')]
			expect(switches).toHaveLength(15)
			expect(
				switches
					.map((input) => requireValue(input.closest('label')).getBoundingClientRect())
					.filter((box) => Math.min(box.width, box.height) < 44),
			).toStrictEqual([])
			const texts = [...table.querySelectorAll('th, thead span, tbody p')].filter(
				(element) => element.checkVisibility() && element.textContent.trim() !== '',
			)
			expect(texts.length).toBeGreaterThan(6)
			expect(texts.filter((element) => readPaintedContrast(element) < 4.5)).toStrictEqual([])
			expect(
				switches
					.filter((input) => !input.disabled)
					.filter((input) => readMarkContrast(input) < 3)
					.map(readName),
			).toStrictEqual([])
			const rest = [table.offsetTop, table.offsetWidth, table.offsetHeight]
			const word = requireValue(table.querySelectorAll('[data-settings-word]')[1])
			// The last change brings the switches back to the ones the page rests at, and the readings are
			// judged after it, so a failed look leaves the page to the next one.
			const readings = [
				'Every message by push',
				'Security by push',
				'Every message by push',
				'Every message by push',
				'Delays by push',
			].map((name) => {
				requireValue(switches.find((input) => readName(input) === name)).click()
				return [word.textContent, table.offsetTop, table.offsetWidth, table.offsetHeight]
			})
			expect(readings).toStrictEqual(
				['On', 'Mixed', 'On', 'Off', 'Mixed'].map((reading) => [reading, ...rest]),
			)
			expect(status.textContent).toBe('No saved preferences on this device yet.')
		},
		60_000,
	)
})

describe('Settings', () => {
	afterEach(() => {
		localStorage.removeItem(PACK_STORAGE)
		return resetShowcase(VIEWPORT)
	})

	it.each([1280, 390])(
		'sizes the message slot to its shown note at %i px, leaving no empty strip',
		async (width) => {
			await page.viewport(width, 844)
			await buildShowcase()
			await enterExample('Settings')
			const stage = requireValue(document.querySelector<HTMLElement>('#settings'))
			const slot = requireValue(stage.querySelector<HTMLElement>('[data-settings-slot]'))
			const note = requireValue(stage.querySelector<HTMLElement>('[data-settings-pane=rest] p'))
			const sections = Array.from(
				stage.querySelectorAll<HTMLElement>('[data-settings-fields] > section'),
			)
			const workspaceTitle = requireValue(
				stage.querySelector<HTMLElement>('#settings-workspace-title'),
			)
			const updatesTitle = requireValue(stage.querySelector<HTMLElement>('#settings-updates-title'))
			const messagesTitle = requireValue(
				stage.querySelector<HTMLElement>('#settings-messages-title'),
			)
			const workspaceSection = requireValue(sections[0])
			const updatesSection = requireValue(sections[1])
			const summaryFeedback = requireValue(
				stage.querySelector<HTMLElement>('[data-vn-feedback=summary]'),
			)
			const slotHeight = Math.round(slot.getBoundingClientRect().height)
			const noteHeight = Math.round(note.getBoundingClientRect().height)
			const noteToWorkspace = Math.round(
				workspaceTitle.getBoundingClientRect().top - note.getBoundingClientRect().bottom,
			)
			const borderToUpdates = Math.round(
				updatesTitle.getBoundingClientRect().top - workspaceSection.getBoundingClientRect().bottom,
			)
			const borderToMessages = Math.round(
				messagesTitle.getBoundingClientRect().top - updatesSection.getBoundingClientRect().bottom,
			)
			const summaryToUpdates = Math.round(
				updatesTitle.getBoundingClientRect().top - summaryFeedback.getBoundingClientRect().bottom,
			)
			expect(Math.abs(slotHeight - noteHeight)).toBeLessThanOrEqual(1)
			expect([noteToWorkspace, borderToUpdates, borderToMessages, summaryToUpdates]).toStrictEqual([
				24, 24, 24, 41,
			])
		},
		30_000,
	)

	it.each([390, 1280])(
		'brings the summary into view and focuses the refused field on a refused submit at %i px',
		async (width) => {
			await page.viewport(width, 844)
			await buildShowcase()
			await enterExample('Settings')
			const stage = requireValue(document.querySelector<HTMLElement>('#settings'))
			const email = page.getByRole('textbox', { name: 'Contact email (required)', exact: true })
			const save = page.getByRole('button', { name: 'Save', exact: true })
			const summary = requireValue(stage.querySelector<HTMLElement>('[data-vn-summary]'))
			await email.fill('invalid')
			await save.click()
			await waitForCondition(
				'the summary lists the refusal',
				() => stage.querySelector('[data-form-summary] li') !== null,
			)
			await settleShowcaseScroll()
			const box = summary.getBoundingClientRect()
			expect(readSettingsSlot(stage)).toContain('Contact email: Enter a valid email address.')
			expect(box.top).toBeGreaterThanOrEqual(0)
			expect(box.bottom).toBeLessThanOrEqual(innerHeight)
			expect(document.activeElement).toBe(email.element())
		},
		30_000,
	)

	it.each([1280, 390, 320])(
		'keeps Save stationary through invalid email blur at %s',
		async (width) => {
			await page.viewport(width, 844)
			await buildShowcase()
			await enterExample('Settings')
			const stage = requireValue(document.querySelector<HTMLElement>('#settings'))
			const fields = requireValue(stage.querySelector('[data-settings-fields]'))
			const email = page.getByRole('textbox', { name: 'Contact email (required)', exact: true })
			const save = page.getByRole('button', { name: 'Save', exact: true })
			const feedback = requireValue(
				stage.querySelector<HTMLElement>('[data-vn-feedback=email] [data-form-feedback]'),
			)
			const tops: number[] = []
			expect(save.element().getBoundingClientRect().top).toBeGreaterThanOrEqual(
				fields.getBoundingClientRect().bottom,
			)
			await email.fill('invalid')
			expect(feedback.hidden).toBe(true)
			tops.push(save.element().getBoundingClientRect().top + scrollY)
			// A keyboard blur shows its feedback at once, in the line the field already holds.
			await pressKeys('{Tab}')
			expect(feedback.hidden).toBe(false)
			expect(feedback.textContent).toBe('Enter a valid email address.')
			tops.push(save.element().getBoundingClientRect().top + scrollY)
			await email.fill('team@example.com')
			expect(feedback.hidden).toBe(true)
			tops.push(save.element().getBoundingClientRect().top + scrollY)
			expect(Math.max(...tops) - Math.min(...tops), `tops ${tops.join()}`).toBeLessThan(1)
			// A pointer press on Save from the invalid field lands on it, and the refusal lists the field.
			await email.fill('invalid')
			await save.click()
			expect(document.activeElement).toBe(email.element())
			expect(readSettingsSlot(stage)).toContain('Contact email: Enter a valid email address.')
			const refused = save.element().getBoundingClientRect().top + scrollY
			expect(refused).toBeGreaterThan(Math.max(...tops))
			expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(width)
		},
		30_000,
	)

	it('stands each message line 16 px over the next label at 390 px, at rest and invalid, and moves nothing as a message shows', async () => {
		await page.viewport(390, 844)
		await buildShowcase()
		await enterExample('Settings')
		const stage = requireValue(document.querySelector<HTMLElement>('#settings'))
		const email = page.getByRole('textbox', { name: 'Contact email (required)', exact: true })
		const message = requireValue(
			stage.querySelector<HTMLElement>('[data-vn-feedback=email] [data-form-feedback]'),
		)
		const pairs = [
			['[data-vn-feedback=name]', '[for=settings-email]'],
			['[data-vn-feedback=email]', '[for=settings-summary]'],
			['[data-vn-feedback=cadence]', '[aria-label=Notifications] > legend'],
		].map((pair) => pair.map((selector) => requireValue(stage.querySelector(selector))))
		const tops: number[][] = []
		for (const [text, hidden] of [
			['team@example.com', true],
			['invalid', false],
		] as const) {
			await email.fill(text)
			await pressKeys('{Tab}')
			expect(message.hidden).toBe(hidden)
			expect(
				pairs.map(([line, next]) =>
					Math.round(
						requireValue(next).getBoundingClientRect().top -
							requireValue(line).getBoundingClientRect().bottom,
					),
				),
			).toStrictEqual([16, 16, 16])
			tops.push(pairs.map(([, next]) => requireValue(next).getBoundingClientRect().top + scrollY))
		}
		expect(tops[1]).toStrictEqual(tops[0])
	})

	it('sets a column of message switches from its head, dashes a mixed one, and holds the locked switch on', async () => {
		await page.viewport(390, 844)
		await buildShowcase()
		await enterExample('Settings')
		const table = requireValue(document.querySelector<HTMLTableElement>('#settings table'))
		const status = requireValue(document.querySelector('[data-settings-status]'))
		await waitForCondition('the fields take input', () => !table.matches(':disabled *'))
		expect(table.closest('.table-responsive')).toBe(null)
		const switches = [...table.querySelectorAll('input')]
		expect(switches.map(readName)).toStrictEqual([
			'Every message by email',
			'Every message by push',
			'Every message by text',
			...['Arrivals', 'Delays', 'Invoices', 'Security'].flatMap((message) =>
				['email', 'push', 'text'].map((channel) => `${message} by ${channel}`),
			),
		])
		const locked = switches.filter((input) => input.disabled)
		expect(locked.map((input) => [readName(input), input.checked])).toStrictEqual([
			['Security by email', true],
		])
		expect(
			document.getElementById(requireValue(locked[0]?.getAttribute('aria-describedby')))
				?.textContent,
		).toBe('Security by email stays on, so a warning always reaches you.')
		const words = [...table.querySelectorAll('[data-settings-word]')]
		expect(words.map((word) => word.textContent)).toStrictEqual(['Mixed', 'Mixed', 'Off'])
		const column = page.getByRole('checkbox', { name: 'Every message by push', exact: true })
		const push = switches.filter((input) => readName(input).endsWith('by push'))
		const rest = [table.offsetTop, table.offsetWidth, table.offsetHeight]
		for (const { control, on, mixed, word } of [
			{ control: 'Every message by push', on: 5, mixed: false, word: 'On' },
			{ control: 'Every message by push', on: 0, mixed: false, word: 'Off' },
			{ control: 'Delays by push', on: 1, mixed: true, word: 'Mixed' },
			{ control: 'Every message by push', on: 5, mixed: false, word: 'On' },
			{ control: 'Security by push', on: 3, mixed: true, word: 'Mixed' },
		]) {
			const input = requireValue(push.find((candidate) => readName(candidate) === control))
			await userEvent.click(input)
			expect(document.activeElement).toBe(input)
			expect(push.filter((candidate) => candidate.checked)).toHaveLength(on)
			expect(column.element()).toHaveProperty('indeterminate', mixed)
			expect(words[1]?.textContent).toBe(word)
			// The third change brings the switches back to the ones the page rests at.
			expect(status.textContent).toBe(
				control === 'Delays by push'
					? 'No saved preferences on this device yet.'
					: 'Unsaved changes',
			)
			expect([table.offsetTop, table.offsetWidth, table.offsetHeight]).toStrictEqual(rest)
		}
		// The locked switch stays on, so the email column rests mixed when the others are off.
		const email = requireValue(switches[0])
		await userEvent.click(email)
		expect([email.checked, words[0]?.textContent]).toStrictEqual([true, 'On'])
		await userEvent.click(email)
		expect([email.indeterminate, words[0]?.textContent]).toStrictEqual([true, 'Mixed'])
		expect(locked[0]?.checked).toBe(true)
		expect(table.querySelectorAll('[style]')).toHaveLength(0)
		expect([...readClasses(table)].filter((token) => !ADMITTED.has(token))).toStrictEqual([])
	})

	it('saves the message switches, returns them to the saved ones on Discard, and reads them back', async () => {
		const database = `settings-${crypto.randomUUID()}`
		const host = document.createElement('section')
		document.body.append(host)
		const settings = new Settings(host, { database })
		try {
			await settings.ready
			await userEvent.fill(
				requireValue(host.querySelector<HTMLInputElement>('[name=email]')),
				'team@example.com',
			)
			const [, push] = host.querySelectorAll<HTMLInputElement>('[data-settings-column]')
			const column = requireValue(push)
			await userEvent.click(column)
			await userEvent.click(
				requireValue(host.querySelector<HTMLButtonElement>('[data-settings-save]')),
			)
			await waitForCondition(
				'the switches are saved',
				() => host.querySelector('[data-settings-status]')?.textContent === 'Saved on this device',
			)
			await userEvent.click(column)
			expect(column.checked).toBe(false)
			const discard = requireValue(host.querySelector<HTMLButtonElement>('[data-settings-discard]'))
			await userEvent.click(discard)
			await userEvent.click(discard)
			await waitForCondition('the saved switches return', () => column.checked)
			settings.destroy()
			const reloaded = new Settings(host, { database })
			try {
				await reloaded.ready
				expect(reloaded.document?.values.messages).toStrictEqual([
					'arrivals-push',
					'delays-email',
					'delays-push',
					'invoices-email',
					'invoices-push',
					'security-push',
				])
				expect(host.querySelectorAll<HTMLInputElement>('[data-settings-column]')[1]?.checked).toBe(
					true,
				)
			} finally {
				reloaded.destroy()
			}
		} finally {
			settings.destroy()
			host.remove()
			await removeDatabase(database)
		}
	})

	it('reads the message switches of a record stored without them from their defaults, and leaves them off where the record says so', async () => {
		const values = { name: 'Harbor workspace', email: 'team@example.com', cadence: 'daily' }
		const readings: unknown[] = []
		for (const answers of [values, { ...values, messages: [] }]) {
			const database = `settings-${crypto.randomUUID()}`
			await writePreferenceFixture(database, {
				id: 'workspace',
				version: 1,
				revision: 1,
				values: answers,
			})
			const host = document.createElement('section')
			document.body.append(host)
			const settings = new Settings(host, { database })
			try {
				await settings.ready
				readings.push([
					settings.document?.values.name,
					settings.document?.dirty,
					Array.from(
						host.querySelectorAll<HTMLInputElement>('input[name="messages"]:checked'),
						(box) => box.value,
					),
				])
			} finally {
				settings.destroy()
				host.remove()
				await removeDatabase(database)
			}
		}
		expect(readings).toStrictEqual([
			['Harbor workspace', false, ['delays-email', 'delays-push', 'invoices-email']],
			['Harbor workspace', false, []],
		])
	})

	it('stands Reload under the conflict sentence at 390 px, start-aligned, and beside it from sm', async () => {
		const database = `settings-${crypto.randomUUID()}`
		await page.viewport(390, 844)
		await buildShowcase()
		const host = document.createElement('section')
		host.className = 'p-3'
		document.body.append(host)
		const settings = new Settings(host, { database })
		const other = new Preferences(database)
		try {
			await settings.ready
			await other.save({
				id: 'workspace',
				revision: undefined,
				values: {
					name: 'Another tab',
					email: 'other@example.test',
					cadence: 'daily',
					notifications: ['assignments'],
				},
			})
			await userEvent.fill(
				requireValue(host.querySelector<HTMLInputElement>('[name=email]')),
				'draft@example.test',
			)
			await userEvent.click(
				requireValue(host.querySelector<HTMLButtonElement>('[data-settings-save]')),
			)
			await waitForCondition('the conflict shows', () =>
				readSettingsSlot(host).startsWith('Saved preferences changed while you were editing.'),
			)
			const alert = requireValue(
				host.querySelector<HTMLElement>('[data-settings-pane=conflict] [role=alert]'),
			)
			const reload = requireValue(alert.querySelector('button'))
			const sentence = requireValue(reload.previousElementSibling)
			const edge = Number.parseFloat(readStyle(alert, 'padding-right')) + 1
			const text = document.createRange()
			text.selectNodeContents(sentence)
			const button = reload.getBoundingClientRect()
			expect(button.top).toBeGreaterThanOrEqual(text.getBoundingClientRect().bottom)
			expect(button.left).toBeCloseTo(text.getBoundingClientRect().left, 0)
			// The sentence's column runs from the glyph to the alert's far edge.
			expect(
				alert.getBoundingClientRect().right -
					requireValue(sentence.parentElement).getBoundingClientRect().right,
			).toBeCloseTo(edge, 0)
			await page.viewport(576, 844)
			const beside = [text, reload].map((part) => part.getBoundingClientRect())
			expect(requireValue(beside[1]).left).toBeGreaterThanOrEqual(requireValue(beside[0]).right)
			expect(requireValue(beside[1]).top).toBeLessThan(requireValue(beside[0]).bottom)
		} finally {
			settings.destroy()
			other.destroy()
			host.remove()
			await removeDatabase(database)
		}
	})

	it('holds the deferred blur while the gated Discard press arms, discards it on the confirming reset, and keeps keyboard blur immediate', async () => {
		const database = `settings-${crypto.randomUUID()}`
		const host = document.createElement('section')
		document.body.append(host)
		const settings = new Settings(host, { database })
		const touches = createRecorder<readonly [boolean]>()
		try {
			await settings.ready
			const email = requireValue(host.querySelector<HTMLInputElement>('[name=email]'))
			const discard = requireValue(host.querySelector<HTMLButtonElement>('[data-settings-discard]'))
			discard.addEventListener('click', () =>
				touches.handler(settings.document?.touched.has('email') === true),
			)
			await userEvent.fill(email, 'invalid')
			await userEvent.click(discard)
			expect(touches.calls).toStrictEqual([])
			expect(discard.hasAttribute('data-vn-armed')).toBe(true)
			// The binding settles a press in a task after its release, and two frames pass that task.
			await waitForFrame()
			await waitForFrame()
			expect(settings.document?.touched.has('email')).toBe(false)
			expect(email.getAttribute('aria-invalid')).not.toBe('true')
			await userEvent.click(discard)
			expect(touches.calls).toStrictEqual([[false]])
			expect(email.value).toBe('')
			expect(email.getAttribute('aria-invalid')).not.toBe('true')
			expect(settings.document?.dirty).toBe(false)
			await userEvent.fill(email, 'invalid')
			await pressKeys('{Tab}')
			expect(settings.document?.touched.has('email')).toBe(true)
			expect(email.getAttribute('aria-invalid')).toBe('true')
		} finally {
			settings.destroy()
			host.remove()
			await removeDatabase(database)
		}
	})

	it.each([
		[390, 1],
		[1280, 4],
	])(
		'closes one card with Save as its only primary at %i px, %i actions to a row, primary first',
		async (width, columns) => {
			await page.viewport(width, 844)
			await buildShowcase()
			await enterExample('Settings')
			const card = requireValue(document.querySelector<HTMLElement>('#settings .card'))
			expect(card.classList.contains('shadow-sm')).toBe(true)
			expect(document.querySelectorAll('#settings .card .card')).toHaveLength(0)
			const footer = requireValue(card.querySelector<HTMLElement>('.card-footer'))
			const buttons = Array.from(footer.querySelectorAll<HTMLButtonElement>('button'))
			for (const button of buttons) button.hidden = false
			expect(buttons.map((button) => readName(button))).toStrictEqual([
				'Save',
				'Discard',
				'Reload',
				'Cancel',
			])
			expect(
				buttons.map((button) =>
					['btn-primary', 'btn-body'].filter((name) => button.classList.contains(name)),
				),
			).toStrictEqual([['btn-primary'], ['btn-body'], ['btn-body'], ['btn-body']])
			const boxes = buttons.map((button) => button.getBoundingClientRect())
			expect(new Set(boxes.map((box) => Math.round(box.left))).size).toBe(columns)
			expect(new Set(boxes.map((box) => Math.round(box.top))).size).toBe(4 / columns)
			expect(card.querySelectorAll('.btn-primary')).toHaveLength(1)
			expect(card.querySelectorAll('.btn-outline-secondary')).toHaveLength(0)
		},
	)

	it('reads its status in a tint, a glyph, and words, and turns an armed Discard red', async () => {
		const database = `settings-${crypto.randomUUID()}`
		await buildShowcase()
		const host = document.createElement('section')
		document.body.append(host)
		const settings = new Settings(host, { database })
		try {
			await settings.ready
			const strip = requireValue(host.querySelector<HTMLElement>('[data-settings-strip]'))
			const status = requireValue(host.querySelector('[data-settings-status]'))
			const name = requireValue(host.querySelector<HTMLInputElement>('[name=name]'))
			const email = requireValue(host.querySelector<HTMLInputElement>('[name=email]'))
			const save = requireValue(host.querySelector<HTMLButtonElement>('[data-settings-save]'))
			const discard = requireValue(host.querySelector<HTMLButtonElement>('[data-settings-discard]'))
			const dot = requireValue(strip.querySelector('.status-dot'))
			expect(dot.getAttribute('aria-hidden')).toBe('true')
			for (const { text, presses, tone, sentence, armed } of [
				{
					text: '',
					presses: [],
					tone: 'secondary',
					sentence: 'No saved preferences on this device yet.',
					armed: false,
				},
				{
					text: 'team@example.com',
					presses: [name],
					tone: 'warning',
					sentence: 'Unsaved changes',
					armed: false,
				},
				{
					text: 'team@example.com',
					presses: [discard],
					tone: 'warning',
					sentence: 'Press Discard again to drop your changes.',
					armed: true,
				},
				{
					text: 'team@example.com',
					presses: [save],
					tone: 'success',
					sentence: 'Saved on this device',
					armed: false,
				},
			]) {
				await userEvent.fill(email, text)
				for (const element of presses) await userEvent.click(element)
				await waitForCondition(sentence, () => status.textContent === sentence)
				expect(strip.dataset.vnTone).toBe(tone)
				expect(dot.classList.contains('status-dot')).toBe(true)
				expect(readStyle(strip, 'background-color') === 'rgba(0, 0, 0, 0)').toBe(
					tone === 'secondary',
				)
				expect([
					discard.classList.contains('btn-danger'),
					discard.classList.contains('btn-body'),
				]).toStrictEqual([armed, !armed])
			}
		} finally {
			settings.destroy()
			host.remove()
			await removeDatabase(database)
		}
	})

	it('keeps the saved status when a save runs and finishes while Discard is armed', async () => {
		const database = `settings-${crypto.randomUUID()}`
		await buildShowcase()
		const host = document.createElement('section')
		document.body.append(host)
		const settings = new Settings(host, { database })
		try {
			await settings.ready
			const strip = requireValue(host.querySelector<HTMLElement>('[data-settings-strip]'))
			const status = requireValue(host.querySelector('[data-settings-status]'))
			const email = requireValue(host.querySelector<HTMLInputElement>('[name=email]'))
			const save = requireValue(host.querySelector<HTMLButtonElement>('[data-settings-save]'))
			const discard = requireValue(host.querySelector<HTMLButtonElement>('[data-settings-discard]'))
			await userEvent.fill(email, 'team@example.com')
			await userEvent.click(discard)
			expect(status.textContent).toBe('Press Discard again to drop your changes.')
			expect(discard.hasAttribute('data-vn-armed')).toBe(true)
			save.click()
			await waitForCondition(
				'the save settles',
				() => status.textContent === 'Saved on this device',
			)
			await pressKeys('{Escape}')
			expect([
				discard.hasAttribute('data-vn-armed'),
				status.textContent,
				strip.dataset.vnTone,
			]).toStrictEqual([false, 'Saved on this device', 'success'])
		} finally {
			settings.destroy()
			host.remove()
			await removeDatabase(database)
		}
	})

	it('keeps Reload in place while Discard is armed, so a press on Reload arms Reload and a second one reloads', async () => {
		const database = `settings-${crypto.randomUUID()}`
		await page.viewport(1280, 900)
		await buildShowcase()
		const host = document.createElement('section')
		host.className = 'p-3'
		document.body.append(host)
		const settings = new Settings(host, { database })
		try {
			await settings.ready
			const status = requireValue(host.querySelector('[data-settings-status]'))
			const name = requireValue(host.querySelector<HTMLInputElement>('[name=name]'))
			const discard = requireValue(host.querySelector<HTMLButtonElement>('[data-settings-discard]'))
			const reload = requireValue(
				host.querySelector<HTMLButtonElement>('.card-footer [data-settings-reload]'),
			)
			await userEvent.fill(
				requireValue(host.querySelector<HTMLInputElement>('[name=email]')),
				'team@example.com',
			)
			await userEvent.click(
				requireValue(host.querySelector<HTMLButtonElement>('[data-settings-save]')),
			)
			await waitForCondition(
				'the save settles',
				() => status.textContent === 'Saved on this device',
			)
			// The field is in view before the fill, so no smooth scroll runs on through the reading.
			name.scrollIntoView({ block: 'center', behavior: 'instant' })
			await userEvent.fill(name, 'Unsaved name')
			reload.scrollIntoView({ block: 'center', behavior: 'instant' })
			const rest = reload.getBoundingClientRect().toJSON()
			await userEvent.click(discard)
			expect(discard.hasAttribute('data-vn-armed')).toBe(true)
			expect(reload.getBoundingClientRect().toJSON()).toStrictEqual(rest)
			await expect.element(discard).toHaveAccessibleName('Discard')
			await userEvent.click(reload)
			expect([discard, reload].map((button) => button.hasAttribute('data-vn-armed'))).toStrictEqual(
				[false, true],
			)
			expect([...discard.classList]).toStrictEqual(['btn', 'btn-body'])
			expect(status.textContent).toBe('Press Reload again to replace your draft.')
			expect(name.value).toBe('Unsaved name')
			await expect.element(reload).toHaveAccessibleName('Reload')
			// The engine holds back a press inside a click run, so the confirming press is a key.
			await pressKeys('{Enter}')
			await waitForCondition('the reload lands', () => name.value === 'My workspace')
		} finally {
			settings.destroy()
			host.remove()
			await removeDatabase(database)
		}
	})

	it('takes no input while Reload reads the device storage, says it is checking, moves nothing, and returns focus to the field with the stored value', async () => {
		const database = `settings-${crypto.randomUUID()}`
		await page.viewport(1280, 900)
		await buildShowcase()
		const host = document.createElement('section')
		host.className = 'p-3'
		document.body.append(host)
		const other = new Preferences(database)
		await other.save({
			id: 'workspace',
			revision: undefined,
			values: {
				name: 'Stored workspace',
				email: 'stored@example.test',
				cadence: 'daily',
				notifications: ['assignments'],
			},
		})
		const settings = new Settings(host, { database })
		const holder = await openPreferenceFixture(database)
		const released = new AbortController()
		await settings.ready
		// A second connection's readwrite transaction keeps every later read waiting while each of its
		// requests asks for one more.
		const transaction = holder.transaction('preferences', 'readwrite')
		const settled = promisifyTransaction(transaction)
		const store = transaction.objectStore('preferences')
		store.count().addEventListener('success', function next() {
			if (!released.signal.aborted) store.count().addEventListener('success', next)
		})
		try {
			const status = requireValue(host.querySelector('[data-settings-status]'))
			const name = requireValue(host.querySelector<HTMLInputElement>('[name=name]'))
			const reload = requireValue(
				host.querySelector<HTMLButtonElement>('.card-footer [data-settings-reload]'),
			)
			await userEvent.click(name)
			expect(document.activeElement).toBe(name)
			const rest = reload.getBoundingClientRect().top - name.getBoundingClientRect().top
			await userEvent.click(reload)
			await waitForCondition(
				'the read starts',
				() => status.textContent?.startsWith('Checking device storage…') === true,
			)
			expect(reload.getBoundingClientRect().top - name.getBoundingClientRect().top).toBe(rest)
			name.focus()
			// `pressKeys` refuses a page with nothing focused, which is what the read leaves.
			await userEvent.keyboard('x')
			expect(name.value).toBe('Stored workspace')
			expect(status.textContent).toBe('Checking device storage…')
			released.abort()
			await waitForCondition('the read lands', () => status.textContent === 'No unsaved changes')
			expect(name.value).toBe('Stored workspace')
			expect(document.activeElement).toBe(name)
			// Control: the same key reaches the field after the read.
			await pressKeys('x')
			expect(name.value).not.toBe('Stored workspace')
			expect(status.textContent).toBe('Unsaved changes')
		} finally {
			released.abort()
			await settled
			holder.close()
			settings.destroy()
			other.destroy()
			host.remove()
			await removeDatabase(database)
		}
	})

	it('states what the recovery Reset removes while it is armed, at its resting width, and recovers on its second press', async () => {
		const database = `settings-${crypto.randomUUID()}`
		await writePreferenceFixture(database, { id: 'workspace', revision: 'unreadable' })
		await buildShowcase()
		const host = document.createElement('section')
		document.body.append(host)
		const settings = new Settings(host, { database })
		try {
			await settings.ready
			const status = requireValue(host.querySelector('[data-settings-status]'))
			const reset = requireValue(host.querySelector<HTMLButtonElement>('[data-settings-recover]'))
			const width = reset.getBoundingClientRect().width
			await userEvent.click(reset)
			expect(status.textContent).toBe('Press Reset again to remove the unreadable preferences.')
			expect(reset.getBoundingClientRect().width).toBe(width)
			expect([...reset.classList]).toStrictEqual(['btn', 'btn-sm', 'btn-danger'])
			await userEvent.click(reset)
			await waitForCondition(
				'the recovery lands',
				() => status.textContent === 'No saved preferences on this device yet.',
			)
			expect([...reset.classList]).toStrictEqual(['btn', 'btn-sm', 'btn-body'])
		} finally {
			settings.destroy()
			host.remove()
			await removeDatabase(database)
		}
	})

	it('keeps Save in place and in view through a save, while focus returns to the field, at 390 px', async () => {
		const database = `settings-${crypto.randomUUID()}`
		await page.viewport(390, 844)
		await buildShowcase()
		const host = document.createElement('section')
		host.className = 'p-3'
		document.body.append(host)
		const settings = new Settings(host, { database })
		try {
			await settings.ready
			const status = requireValue(host.querySelector('[data-settings-status]'))
			const name = requireValue(host.querySelector<HTMLInputElement>('[name=name]'))
			const save = requireValue(host.querySelector<HTMLButtonElement>('[data-settings-save]'))
			await userEvent.fill(
				requireValue(host.querySelector<HTMLInputElement>('[name=email]')),
				'team@example.com',
			)
			await userEvent.fill(name, 'Delivery workspace')
			const rest = save.getBoundingClientRect().top + scrollY
			await userEvent.click(save)
			await waitForCondition(
				'the save settles',
				() => status.textContent === 'Saved on this device',
			)
			await settleShowcaseScroll()
			// Save has nothing left to do, so focus returns to the field and the page stays where it was.
			expect(document.activeElement).toBe(name)
			expect(save.getBoundingClientRect().top + scrollY).toBe(rest)
			const box = save.getBoundingClientRect()
			expect(box.top).toBeGreaterThanOrEqual(0)
			expect(box.bottom).toBeLessThanOrEqual(innerHeight)
			// Discard disabling returns focus to the edited field without scrolling past the actions.
			const discard = requireValue(host.querySelector<HTMLButtonElement>('[data-settings-discard]'))
			await userEvent.fill(name, 'Temporary workspace')
			await userEvent.click(discard)
			await userEvent.click(discard)
			expect([discard.disabled, document.activeElement === name]).toStrictEqual([true, true])
			const after = save.getBoundingClientRect()
			expect(after.top).toBeGreaterThanOrEqual(0)
			expect(after.bottom).toBeLessThanOrEqual(innerHeight)
		} finally {
			settings.destroy()
			host.remove()
			await removeDatabase(database)
		}
	})

	it('carries only registry and icon class tokens, short command labels, and no style attribute at rest, on a refusal, with Discard armed, and through a save', async () => {
		await buildShowcase()
		await enterExample('Settings')
		const stage = requireValue(document.querySelector<HTMLElement>('#settings'))
		const email = page.getByRole('textbox', { name: 'Contact email (required)', exact: true })
		const save = requireValue(stage.querySelector<HTMLButtonElement>('[data-settings-save]'))
		const cancel = requireValue(stage.querySelector<HTMLButtonElement>('[data-settings-cancel]'))
		const tokens = new Set(readClasses(stage))
		const labels = new Set(readLabelFindings(stage))
		await email.fill('invalid')
		await page.getByRole('button', { name: 'Save', exact: true }).click()
		for (const token of readClasses(stage)) tokens.add(token)
		for (const finding of readLabelFindings(stage)) labels.add(finding)
		await page.getByRole('button', { name: 'Discard', exact: true }).click()
		for (const token of readClasses(stage)) tokens.add(token)
		for (const finding of readLabelFindings(stage)) labels.add(finding)
		expect(tokens.has('is-invalid')).toBe(true)
		expect(tokens.has('btn-danger')).toBe(true)
		await pressKeys('{Escape}')
		await email.fill('team@example.com')
		// A press from script returns while the save still runs, and Cancel then stores nothing.
		save.click()
		expect([save.getAttribute('aria-busy'), cancel.hidden]).toStrictEqual(['true', false])
		for (const finding of readLabelFindings(stage)) labels.add(finding)
		cancel.click()
		await waitForCondition(
			'the save is canceled',
			() =>
				stage.querySelector('[data-settings-status]')?.textContent ===
				'Saving canceled. Your changes are still here.',
		)
		for (const finding of readLabelFindings(stage)) labels.add(finding)
		expect([...labels]).toStrictEqual([])
		expect([...tokens].filter((token) => !ADMITTED.has(token))).toStrictEqual([])
		expect(stage.querySelectorAll('[style]')).toHaveLength(0)
		// Control: a planted class outside the registry and a planted style attribute are both read.
		const planted = stage.appendChild(document.createElement('span'))
		planted.className = 'veneer-planted'
		planted.setAttribute('style', 'color: red')
		expect([...readClasses(stage)].filter((token) => !ADMITTED.has(token))).toStrictEqual([
			'veneer-planted',
		])
		expect(stage.querySelectorAll('[style]')).toHaveLength(1)
	})

	it('keeps keyboard validation and native choices reachable in both modes at narrow and wide widths', async () => {
		const database = `settings-${crypto.randomUUID()}`
		const host = document.createElement('section')
		const style = document.createElement('style')
		style.textContent = bootstrapSheet + stylesSheet
		document.head.append(style)
		host.className = 'container p-3'
		document.body.append(host)
		const original = {
			width: innerWidth,
			height: innerHeight,
			theme: document.documentElement.getAttribute('data-bs-theme'),
		}
		const settings = new Settings(host, { database })
		try {
			await settings.ready
			expect(settings.document?.dirty).toBe(false)
			for (const width of [390, 1280]) {
				await page.viewport(width, 900)
				for (const theme of ['light', 'dark']) {
					document.documentElement.setAttribute('data-bs-theme', theme)
					const name = requireValue(host.querySelector<HTMLInputElement>('[name=name]'))
					const email = requireValue(host.querySelector<HTMLInputElement>('[name=email]'))
					const cadence = requireValue(
						host.querySelector<HTMLInputElement>('input[name=cadence][value=daily]'),
					)
					const cadenceLabel = requireValue(
						host.querySelector<HTMLLabelElement>('label[for=settings-cadence-daily]'),
					)
					const dirty = settings.document?.dirty
					await userEvent.click(name)
					await userEvent.keyboard('{Tab}')
					expect(document.activeElement).toBe(email)
					expect(settings.document?.dirty).toBe(dirty)
					await userEvent.fill(email, 'invalid')
					const save = requireValue(host.querySelector<HTMLButtonElement>('[data-settings-save]'))
					const positions = {
						name: name.getBoundingClientRect().top + scrollY,
						email: email.getBoundingClientRect().top + scrollY,
					}
					await userEvent.click(
						requireValue(host.querySelector<HTMLButtonElement>('[data-settings-save]')),
					)
					expect(settings.document?.errors, `${theme}/${width}`).not.toEqual([])
					const nameShift = name.getBoundingClientRect().top + scrollY - positions.name
					const emailShift = email.getBoundingClientRect().top + scrollY - positions.email
					expect(Math.abs(nameShift - emailShift)).toBeLessThan(1)
					expect(name.value).toBe('My workspace')
					expect(document.activeElement).toBe(email)
					expect(email.classList.contains('is-invalid')).toBe(true)
					const feedback = requireValue(
						host.querySelector<HTMLElement>('[data-vn-feedback=email] [data-form-feedback]'),
					)
					expect(feedback.hidden).toBe(false)
					expect(feedback.scrollHeight).toBeLessThanOrEqual(feedback.clientHeight)
					expect(save.getBoundingClientRect().top).toBeGreaterThan(
						cadenceLabel.getBoundingClientRect().bottom,
					)
					expect(getComputedStyle(feedback.parentElement ?? feedback).display).not.toBe('none')
					expect(email.getAttribute('aria-describedby')).toContain(feedback.id)
					await userEvent.click(
						requireValue(host.querySelector<HTMLAnchorElement>('[data-form-summary] a')),
					)
					expect(document.activeElement).toBe(email)
					await userEvent.click(cadenceLabel)
					await userEvent.keyboard('{ArrowRight}{ArrowLeft}')
					expect(cadence.checked).toBe(true)
					expect(settings.document?.values.cadence).toBe('daily')
					expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(innerWidth)
				}
			}
		} finally {
			settings.destroy()
			host.remove()
			style.remove()
			document.documentElement.removeAttribute('data-bs-theme')
			for (const theme of original.theme === null ? [] : [original.theme])
				document.documentElement.setAttribute('data-bs-theme', theme)
			await page.viewport(original.width, original.height)
			await removeDatabase(database)
		}
	})

	it('validates native submission, saves, reloads and resets to the newest acknowledged baseline', async () => {
		const database = `settings-${crypto.randomUUID()}`
		const host = document.createElement('section')
		document.body.append(host)
		const settings = new Settings(host, { database })
		const reader = new Preferences(database)
		try {
			await settings.ready
			const email = requireValue(host.querySelector<HTMLInputElement>('[name=email]'))
			const name = requireValue(host.querySelector<HTMLInputElement>('[name=name]'))
			const save = requireValue(host.querySelector<HTMLButtonElement>('[data-settings-save]'))
			await userEvent.click(save)
			expect(host.querySelector('[name=email]')?.getAttribute('aria-invalid')).toBe('true')
			expect(host.querySelector('[data-form-summary]')).not.toBeNull()
			expect(await reader.read()).toBeUndefined()
			await userEvent.fill(email, 'team@example.com')
			await userEvent.fill(name, 'Delivery workspace')
			await userEvent.click(save)
			await waitForCondition(
				'Settings outcome',
				() =>
					host
						.querySelector('[data-settings-status]')
						?.textContent?.includes('Saved on this device') === true,
			)
			expect((await reader.read())?.values.name).toBe('Delivery workspace')
			expect(settings.document?.dirty).toBe(false)
			await userEvent.fill(name, 'Second workspace')
			await userEvent.click(save)
			await waitForCondition(
				'Settings outcome',
				() => settings.document?.baseline.name === 'Second workspace',
			)
			await userEvent.fill(name, 'Unsaved workspace')
			const discard = requireValue(host.querySelector<HTMLButtonElement>('[data-settings-discard]'))
			await userEvent.click(discard)
			await userEvent.click(discard)
			expect(name.value).toBe('Second workspace')
			expect(settings.document?.dirty).toBe(false)
			await userEvent.fill(name, 'Temporary draft')
			const reload = requireValue(host.querySelector<HTMLButtonElement>('[data-settings-reload]'))
			await userEvent.click(reload)
			await userEvent.click(reload)
			await waitForCondition('Settings outcome', () => name.value === 'Second workspace')
			expect((await reader.read())?.revision).toBe(2)
			settings.destroy()
			const reloaded = new Settings(host, { database })
			try {
				await reloaded.ready
				expect(reloaded.document?.values.name).toBe('Second workspace')
			} finally {
				reloaded.destroy()
			}
		} finally {
			settings.destroy()
			reader.destroy()
			host.remove()
			await removeDatabase(database)
		}
	})

	it('shows the form summary ahead of the fields and the actions after them, with the alerts out of sight', async () => {
		const database = `settings-${crypto.randomUUID()}`
		const host = document.createElement('section')
		host.classList.add('contrast-outline')
		const style = document.createElement('style')
		style.textContent = bootstrapSheet + stylesSheet
		document.head.append(style)
		host.className = 'container p-3'
		document.body.append(host)
		const settings = new Settings(host, { database })
		try {
			await settings.ready
			await userEvent.fill(
				requireValue(host.querySelector<HTMLInputElement>('[name=email]')),
				'invalid',
			)
			await userEvent.click(
				requireValue(host.querySelector<HTMLButtonElement>('[data-settings-save]')),
			)
			await waitForCondition(
				'the summary lists the refusal',
				() => host.querySelector('[data-form-summary] li') !== null,
			)
			const bar = requireValue(host.querySelector('[data-settings-bar]'))
			const slot = requireValue(host.querySelector('[data-settings-slot]'))
			const summary = requireValue(host.querySelector<HTMLElement>('[data-vn-summary]'))
			const name = requireValue(host.querySelector('[name=name]'))
			const fields = requireValue(host.querySelector('[data-settings-fields]'))
			expect(slot.compareDocumentPosition(fields) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
			expect(fields.compareDocumentPosition(bar) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
			expect(summary.parentElement).toBe(slot)
			expect(summary.compareDocumentPosition(name) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
			expect(summary.classList.contains('active')).toBe(true)
			expect(summary.classList.contains('alert-danger')).toBe(true)
			expect(readStyle(summary, 'display')).toBe('block')
			expect(readSettingsSlot(host)).toContain('Contact email: Enter a valid email address.')
			const others = Array.from(slot.children).filter((pane) => pane !== summary)
			expect(others).toHaveLength(5)
			expect(others.map((pane) => readStyle(pane, 'display'))).toStrictEqual(
				others.map(() => 'none'),
			)
		} finally {
			settings.destroy()
			host.remove()
			style.remove()
			await removeDatabase(database)
		}
	})

	it('skips the hidden picture file input during a keyboard Tab walk through the workspace card', async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
		await enterExample('Settings')
		const workspaceCard = requireValue(
			document.querySelector<HTMLElement>('#settings [data-settings-workspace]'),
		)
		const browse = requireValue(
			workspaceCard.querySelector<HTMLButtonElement>('[data-portrait-browse]'),
		)
		const remove = requireValue(
			workspaceCard.querySelector<HTMLButtonElement>('[data-portrait-remove]'),
		)
		const fileInput = requireValue(
			workspaceCard.querySelector<HTMLInputElement>('[data-portrait-input]'),
		)
		const createButton = requireValue(
			workspaceCard.querySelector<HTMLButtonElement>('[data-keychain-create]'),
		)
		const revokes = [...workspaceCard.querySelectorAll<HTMLButtonElement>('[data-key-revoke]')]
		browse.focus()
		const restStops = await walkFocus((focused) => focused === createButton)
		expect(restStops).not.toContain(fileInput)
		expect(restStops).toStrictEqual([browse, ...revokes, createButton])

		const png = await createImageFile('image/png', 'tab-check.png')
		dispatchIntakeSelection(fileInput, [png])
		await waitForCondition(
			'Remove enables after adding a picture for Tab walk',
			() => !remove.disabled,
			COMPONENT_WAIT,
		)
		browse.focus()
		const activeStops = await walkFocus((focused) => focused === createButton)
		expect(activeStops).not.toContain(fileInput)
		expect(activeStops).toStrictEqual([browse, remove, ...revokes, createButton])
	})

	it('updates the avatar initials after saving a new display name and leaves picture and keys intact across Save, Discard, Reload, and route changes', async () => {
		await removeDatabase(PREFERENCES_DATABASE)
		await page.viewport(1280, 900)
		await buildShowcase()
		await enterExample('Settings')
		try {
			const stage = requireValue(document.querySelector<HTMLElement>('#settings'))
			const nameInput = requireValue(stage.querySelector<HTMLInputElement>('[name="name"]'))
			const emailInput = requireValue(stage.querySelector<HTMLInputElement>('[name="email"]'))
			const saveButton = requireValue(
				stage.querySelector<HTMLButtonElement>('[data-settings-save]'),
			)
			const discardButton = requireValue(
				stage.querySelector<HTMLButtonElement>('[data-settings-discard]'),
			)
			const status = requireValue(stage.querySelector<HTMLElement>('[data-settings-status]'))
			const initials = requireValue(stage.querySelector<HTMLElement>('[data-portrait-initials]'))
			const pictureImage = requireValue(
				stage.querySelector<HTMLImageElement>('[data-portrait-image]'),
			)
			const pictureInput = requireValue(
				stage.querySelector<HTMLInputElement>('[data-portrait-input]'),
			)
			const keyModal = requireValue(stage.querySelector<HTMLElement>('[data-key-modal]'))

			// Unsaved edit leaves initials unchanged; saving updates initials and alt.
			await userEvent.fill(nameInput, 'Harborline Freight')
			await userEvent.fill(emailInput, 'ops@harborline.test')
			expect(readText(initials)).toBe('MW')
			await userEvent.click(saveButton)
			await waitForCondition(
				'saved name reaches initials',
				() => status.textContent === 'Saved on this device',
				COMPONENT_WAIT,
			)
			expect([
				readText(initials),
				initials.getAttribute('aria-label'),
				pictureImage.alt,
			]).toStrictEqual(['HF', 'Harborline Freight', 'Harborline Freight'])

			// Add a picture and create a key, then Discard preferences and route away and back.
			const png = await createImageFile('image/png', 'workspace.png')
			dispatchIntakeSelection(pictureInput, [png])
			await waitForCondition(
				'workspace picture shows before Discard',
				() => !pictureImage.classList.contains('d-none'),
				COMPONENT_WAIT,
			)
			const pictureSrc = pictureImage.src
			await userEvent.click(
				requireValue(stage.querySelector<HTMLButtonElement>('[data-keychain-create]')),
			)
			await waitForCondition(
				'Create modal opens in Settings',
				() => createBootstrapModal(keyModal).phase === 'shown',
				COMPONENT_WAIT,
			)
			await userEvent.fill(
				requireValue(stage.querySelector<HTMLInputElement>('#settings-key-name')),
				'Route check',
			)
			await userEvent.click(
				requireValue(stage.querySelector<HTMLButtonElement>('[data-key-submit]')),
			)
			await userEvent.click(requireValue(stage.querySelector<HTMLButtonElement>('[data-key-done]')))
			await waitForCondition(
				'Create modal closes in Settings',
				() => createBootstrapModal(keyModal).phase === 'hidden',
				COMPONENT_WAIT,
			)

			await userEvent.fill(nameInput, 'Draft name')
			await userEvent.click(discardButton)
			await userEvent.click(discardButton)
			expect([
				nameInput.value,
				pictureImage.src,
				stage.querySelectorAll('[data-key-row]').length,
			]).toStrictEqual(['Harborline Freight', pictureSrc, 3])

			// Route away and return keeps both Picture and API keys in memory.
			await enterExample('Board')
			await enterExample('Settings')
			expect([
				pictureImage.classList.contains('d-none'),
				pictureImage.src,
				stage.querySelectorAll('[data-key-row]').length,
			]).toStrictEqual([false, pictureSrc, 3])
		} finally {
			await resetShowcase(VIEWPORT)
			await removeDatabase(PREFERENCES_DATABASE)
		}
	})

	it('fits every key row beside its Revoke button in the Settings page at 320 px, 390 px, and 1280 px', async () => {
		await buildShowcase()
		await enterExample('Settings')
		const stage = requireValue(document.querySelector<HTMLElement>('#settings'))
		const rows = [...stage.querySelectorAll<HTMLLIElement>('[data-key-row]')]
		expect(rows).toHaveLength(2)
		for (const width of [320, 390, 1280]) {
			await page.viewport(width, 844)
			await waitForPaint()
			expect(document.documentElement.scrollWidth, `${width} px`).toBeLessThanOrEqual(width)
			for (const row of rows)
				expect(readKeyRowFit(row), `${width} px`).toStrictEqual({
					buttonInside: true,
					apart: true,
					fits: true,
					horizontal: true,
				})
		}
	})

	it('proves every Settings act of pages.md with real presses, drops, pastes, and files', async () => {
		const parsed = parseMatrix('pages', pagesMatrix)
		expect(scanMatrix(parsed)).toStrictEqual([])
		const table = filterMatrixRows(parsed, (row) => row.section === 'Settings')
		const cases: MatrixCase[] = []

		await removeDatabase(PREFERENCES_DATABASE)
		await page.viewport(1280, 900)
		await buildShowcase()
		await enterExample('Settings')
		try {
			const stage = requireValue(document.querySelector<HTMLElement>('#settings'))
			const pictureHost = requireValue(stage.querySelector<HTMLElement>('[data-portrait]'))
			const pictureInput = requireValue(
				stage.querySelector<HTMLInputElement>('[data-portrait-input]'),
			)
			const pictureImage = requireValue(
				stage.querySelector<HTMLImageElement>('[data-portrait-image]'),
			)
			const pictureInitials = requireValue(
				stage.querySelector<HTMLElement>('[data-portrait-initials]'),
			)
			const browseButton = requireValue(
				stage.querySelector<HTMLButtonElement>('[data-portrait-browse]'),
			)
			const removeButton = requireValue(
				stage.querySelector<HTMLButtonElement>('[data-portrait-remove]'),
			)
			const pictureStatus = requireValue(
				stage.querySelector<HTMLOutputElement>('[data-portrait-status]'),
			)

			// pages-70: picture-browse
			const png = await createImageFile('image/png', 'logo.png')
			dispatchIntakeSelection(pictureInput, [png])
			await waitForCondition(
				'PNG loads for pages-70',
				() => !pictureImage.classList.contains('d-none'),
				COMPONENT_WAIT,
			)
			const firstSrc = pictureImage.src
			cases.push({
				subject: { page: 'settings', act: 'picture-browse' },
				observed: {
					outcome:
						!pictureImage.classList.contains('d-none') && !removeButton.disabled
							? 'picture-shown'
							: 'other',
					sentence: readText(pictureStatus),
				},
			})

			// pages-71: picture-drop
			const jpeg = await createImageFile('image/jpeg', 'badge.jpg')
			dispatchFileDrop(pictureHost, [jpeg])
			await waitForCondition(
				'dropped JPEG replaces picture for pages-71',
				() => pictureImage.src !== firstSrc,
				COMPONENT_WAIT,
			)
			const secondSrc = pictureImage.src
			cases.push({
				subject: { page: 'settings', act: 'picture-drop' },
				observed: {
					outcome: !pictureImage.classList.contains('d-none') ? 'picture-shown' : 'other',
					sentence: readText(pictureStatus),
				},
			})

			// pages-72: picture-paste
			const webp = await createImageFile('image/webp', 'mark.webp')
			dispatchFilePaste(pictureHost, [webp])
			await waitForCondition(
				'pasted WebP replaces picture for pages-72',
				() => pictureImage.src !== secondSrc,
				COMPONENT_WAIT,
			)
			const thirdSrc = pictureImage.src
			cases.push({
				subject: { page: 'settings', act: 'picture-paste' },
				observed: {
					outcome: !pictureImage.classList.contains('d-none') ? 'picture-shown' : 'other',
					sentence: readText(pictureStatus),
				},
			})

			// pages-73: picture-size
			dispatchIntakeSelection(pictureInput, [
				new File([new Uint8Array(1024 * 1024 + 1)], 'huge.png', { type: 'image/png' }),
			])
			cases.push({
				subject: { page: 'settings', act: 'picture-size' },
				observed: {
					outcome: pictureImage.src === thirdSrc ? 'picture-kept' : 'other',
					sentence: readText(pictureStatus),
				},
			})

			// pages-74: picture-format
			dispatchIntakeSelection(pictureInput, [
				new File(['plain'], 'notes.txt', { type: 'text/plain' }),
			])
			cases.push({
				subject: { page: 'settings', act: 'picture-format' },
				observed: {
					outcome: pictureImage.src === thirdSrc ? 'picture-kept' : 'other',
					sentence: readText(pictureStatus),
				},
			})

			// pages-75: picture-corrupt
			dispatchIntakeSelection(pictureInput, [
				new File([new Uint8Array([0, 1, 2, 3])], 'broken.png', { type: 'image/png' }),
			])
			await waitForCondition(
				'corrupt decode refusal lands for pages-75',
				() => readText(pictureStatus) === 'broken.png did not open as an image.',
				COMPONENT_WAIT,
			)
			cases.push({
				subject: { page: 'settings', act: 'picture-corrupt' },
				observed: {
					outcome: pictureImage.src === thirdSrc ? 'picture-kept' : 'other',
					sentence: readText(pictureStatus),
				},
			})

			// pages-76: picture-remove
			await userEvent.click(removeButton)
			cases.push({
				subject: { page: 'settings', act: 'picture-remove' },
				observed: {
					outcome:
						!pictureInitials.classList.contains('d-none') && removeButton.disabled
							? 'initials-shown'
							: 'other',
					focus: document.activeElement === browseButton ? 'browse' : 'other',
					sentence: readText(pictureStatus),
				},
			})

			// pages-77: name-save
			const nameField = requireValue(stage.querySelector<HTMLInputElement>('[name="name"]'))
			const emailField = requireValue(stage.querySelector<HTMLInputElement>('[name="email"]'))
			const saveButton = requireValue(
				stage.querySelector<HTMLButtonElement>('[data-settings-save]'),
			)
			const preferencesStatus = requireValue(
				stage.querySelector<HTMLElement>('[data-settings-status]'),
			)
			await userEvent.fill(emailField, 'ops@harborline.test')
			await userEvent.fill(nameField, 'Harborline Freight')
			await userEvent.click(saveButton)
			await waitForCondition(
				'preferences save completes for pages-77',
				() => preferencesStatus.textContent === 'Saved on this device',
				COMPONENT_WAIT,
			)
			cases.push({
				subject: { page: 'settings', act: 'name-save' },
				observed: {
					outcome:
						readText(pictureInitials) === 'HF' && pictureImage.alt === 'Harborline Freight'
							? 'initials-updated'
							: 'other',
					focus: document.activeElement === nameField ? 'name' : 'other',
					sentence: readText(preferencesStatus),
				},
			})

			const keysHost = requireValue(stage.querySelector<HTMLElement>('[data-keychain]'))
			const keyModal = requireValue(stage.querySelector<HTMLElement>('[data-key-modal]'))
			const createButton = requireValue(
				keysHost.querySelector<HTMLButtonElement>('[data-keychain-create]'),
			)
			const keyNameInput = requireValue(
				keyModal.querySelector<HTMLInputElement>('#settings-key-name'),
			)
			const keySubmit = requireValue(keyModal.querySelector<HTMLButtonElement>('[data-key-submit]'))
			const keyFeedback = requireValue(
				keyModal.querySelector<HTMLElement>('[data-vn-feedback="name"]'),
			)
			const keyDone = requireValue(keyModal.querySelector<HTMLButtonElement>('[data-key-done]'))
			const keyClose = requireValue(keyModal.querySelector<HTMLButtonElement>('[data-key-close]'))
			const keyNotice = requireValue(
				keyModal.querySelector<HTMLOutputElement>('output[for="settings-key-close"]'),
			)
			const keysStatus = requireValue(
				keysHost.querySelector<HTMLOutputElement>('[data-keychain-status]'),
			)
			const keysEmpty = requireValue(keysHost.querySelector<HTMLElement>('[data-keychain-empty]'))

			await userEvent.click(createButton)
			await waitForCondition(
				'Create modal opens for pages-78',
				() => createBootstrapModal(keyModal).phase === 'shown',
				COMPONENT_WAIT,
			)

			// pages-78: key-empty
			await userEvent.click(keySubmit)
			cases.push({
				subject: { page: 'settings', act: 'key-empty' },
				observed: {
					outcome: !requireValue(keyModal.querySelector<HTMLElement>('[data-key-pane="form"]'))
						.hidden
						? 'stays-form'
						: 'other',
					focus: document.activeElement === keyNameInput ? 'key-name' : 'other',
					sentence: readText(keyFeedback),
				},
			})

			// pages-79: key-long
			await userEvent.fill(keyNameInput, 'X'.repeat(41))
			await userEvent.click(keySubmit)
			cases.push({
				subject: { page: 'settings', act: 'key-long' },
				observed: {
					outcome: !requireValue(keyModal.querySelector<HTMLElement>('[data-key-pane="form"]'))
						.hidden
						? 'stays-form'
						: 'other',
					focus: document.activeElement === keyNameInput ? 'key-name' : 'other',
					sentence: readText(keyFeedback),
				},
			})

			// pages-80: key-duplicate
			await userEvent.fill(keyNameInput, 'Warehouse scanner')
			await userEvent.click(keySubmit)
			cases.push({
				subject: { page: 'settings', act: 'key-duplicate' },
				observed: {
					outcome: !requireValue(keyModal.querySelector<HTMLElement>('[data-key-pane="form"]'))
						.hidden
						? 'stays-form'
						: 'other',
					focus: document.activeElement === keyNameInput ? 'key-name' : 'other',
					sentence: readText(keyFeedback),
				},
			})

			// pages-81: key-create-done
			await userEvent.fill(keyNameInput, 'Billing sync')
			await userEvent.click(keySubmit)
			await userEvent.click(keyDone)
			await waitForCondition(
				'Create modal closes for pages-81',
				() => createBootstrapModal(keyModal).phase === 'hidden',
				COMPONENT_WAIT,
			)
			cases.push({
				subject: { page: 'settings', act: 'key-create-done' },
				observed: {
					outcome: keysHost.querySelectorAll('[data-key-row]').length === 3 ? 'key-added' : 'other',
					focus: document.activeElement === createButton ? 'create' : 'other',
					sentence: readText(keysStatus),
				},
			})

			// pages-82: key-close-guard
			await userEvent.click(createButton)
			await waitForCondition(
				'Create modal reopens for pages-82',
				() => createBootstrapModal(keyModal).phase === 'shown',
				COMPONENT_WAIT,
			)
			await userEvent.fill(keyNameInput, 'Staging hook')
			await userEvent.click(keySubmit)
			await userEvent.click(keyClose)
			cases.push({
				subject: { page: 'settings', act: 'key-close-guard' },
				observed: {
					outcome:
						keyModal.classList.contains('show') && keyClose.classList.contains('btn-danger')
							? 'close-armed'
							: 'other',
					focus: document.activeElement === keyClose ? 'key-close' : 'other',
					sentence: readText(keyNotice),
				},
			})

			// pages-83: key-close-confirm
			await userEvent.click(keyClose)
			await waitForCondition(
				'Create modal closes on second Close for pages-83',
				() => createBootstrapModal(keyModal).phase === 'hidden',
				COMPONENT_WAIT,
			)
			cases.push({
				subject: { page: 'settings', act: 'key-close-confirm' },
				observed: {
					outcome: keysHost.querySelectorAll('[data-key-row]').length === 4 ? 'key-added' : 'other',
					focus: document.activeElement === createButton ? 'create' : 'other',
					sentence: readText(keysStatus),
				},
			})

			// pages-84: key-revoke-arm
			const warehouseRevoke = requireValue(
				keysHost.querySelector<HTMLButtonElement>('button[aria-label="Revoke Warehouse scanner"]'),
			)
			const nightlyRevoke = requireValue(
				keysHost.querySelector<HTMLButtonElement>('button[aria-label="Revoke Nightly export"]'),
			)
			await userEvent.click(warehouseRevoke)
			cases.push({
				subject: { page: 'settings', act: 'key-revoke-arm' },
				observed: {
					outcome:
						warehouseRevoke.classList.contains('btn-danger') &&
						warehouseRevoke.textContent.trim() === 'Revoke'
							? 'revoke-armed'
							: 'other',
					focus: document.activeElement === warehouseRevoke ? 'revoke' : 'other',
					sentence: readText(keysStatus),
				},
			})

			// pages-85: key-revoke-next
			await userEvent.click(warehouseRevoke)
			cases.push({
				subject: { page: 'settings', act: 'key-revoke-next' },
				observed: {
					outcome:
						keysHost.querySelectorAll('[data-key-row]').length === 3 ? 'key-removed' : 'other',
					focus: document.activeElement === nightlyRevoke ? 'next-revoke' : 'other',
					sentence: readText(keysStatus),
				},
			})

			// pages-86: key-revoke-prev (revoke last row Staging hook -> focus moves to Billing sync)
			const billingRevoke = requireValue(
				keysHost.querySelector<HTMLButtonElement>('button[aria-label="Revoke Billing sync"]'),
			)
			const stagingRevoke = requireValue(
				keysHost.querySelector<HTMLButtonElement>('button[aria-label="Revoke Staging hook"]'),
			)
			await userEvent.click(stagingRevoke)
			await userEvent.click(stagingRevoke)
			cases.push({
				subject: { page: 'settings', act: 'key-revoke-prev' },
				observed: {
					outcome:
						keysHost.querySelectorAll('[data-key-row]').length === 2 ? 'key-removed' : 'other',
					focus: document.activeElement === billingRevoke ? 'prev-revoke' : 'other',
					sentence: readText(keysStatus),
				},
			})

			// Revoke Billing sync, then revoke Nightly export for pages-87: key-revoke-last
			await userEvent.click(billingRevoke)
			await userEvent.click(billingRevoke)
			await userEvent.click(nightlyRevoke)
			await userEvent.click(nightlyRevoke)
			cases.push({
				subject: { page: 'settings', act: 'key-revoke-last' },
				observed: {
					outcome:
						keysHost.querySelectorAll('[data-key-row]').length === 0 &&
						!keysEmpty.hidden &&
						readText(keysEmpty) === 'No keys yet.'
							? 'keys-empty'
							: 'other',
					focus: document.activeElement === createButton ? 'create' : 'other',
					sentence: readText(keysStatus),
				},
			})

			expect(scanMatrixCases(table, cases)).toStrictEqual([])
			expect(
				scanMatrixIdle(
					table,
					cases.map(({ subject }) => subject),
				),
			).toStrictEqual([])
		} finally {
			await resetShowcase(VIEWPORT)
			await removeDatabase(PREFERENCES_DATABASE)
		}
	})
})

import { requireValue, waitForCondition } from '@orkestrel/test'
import {
	sendProtocol,
	isReachable,
	pressKeys,
	readClasses,
	readPerception,
	readStyle,
	readText,
	waitForAnimations,
} from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { PACK_STORAGE } from '../../../app/browser/constants.js'
import { collectNames } from '../../../app/browser/helpers.js'
import { ICONS } from '../../../app/browser/templates.js'
import {
	readCDPField,
	readAccessPasswords,
	readFieldDescription,
	readPasswordRoom,
	applyPack,
	applyTheme,
	buildShowcase,
	enterPage,
	readPaintedContrast,
	readLabelFindings,
	resetShowcase,
	waitForPaint,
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
describe('Access looks', () => {
	beforeAll(async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
		await enterPage('Sign in')
	}, 60_000)

	afterAll(() => {
		localStorage.removeItem(PACK_STORAGE)
		return resetShowcase(VIEWPORT)
	})

	it.each([390, 1280])(
		'draws the testimonial initials in an avatar whose font-size class makes a 50 px circle at %i px',
		async (width) => {
			await page.viewport(width, 844)
			const avatars = Array.from(document.querySelectorAll<HTMLElement>('#sign-in .avatar'))
			expect(avatars.map((avatar) => avatar.textContent)).toStrictEqual(['LC'])
			const avatar = requireValue(avatars[0])
			const box = avatar.getBoundingClientRect()
			expect([box.width, box.height]).toStrictEqual([50, 50])
			expect(readStyle(avatar, 'border-radius')).toBe('50%')
			expect(avatar.classList.contains('fs-5')).toBe(true)
			expect(
				[...avatar.classList].filter((name) => /^(?:p[xy]?-\d|rounded-circle)$/u.test(name)),
			).toStrictEqual([])
			// Control: without the font-size class the avatar follows the text around it.
			avatar.classList.remove('fs-5')
			expect(avatar.getBoundingClientRect().width).toBe(40)
			avatar.classList.add('fs-5')
		},
	)

	it('holds each form in one card on the page color, closes it with its action, and labels the card', async () => {
		await page.viewport(390, 844)
		const stage = requireValue(document.querySelector<HTMLElement>('#sign-in'))
		const cards = Array.from(stage.querySelectorAll<HTMLElement>('.card'))
		expect(cards).toHaveLength(1)
		const card = requireValue(cards[0])
		expect(card.classList.contains('shadow-sm')).toBe(true)
		expect(card.closest('.bg-page')).not.toBeNull()
		for (const [name, actions] of [
			['data-sign-in-form', ['Sign in', 'Steps', 'Phone', 'Link', 'Passkey', 'Company', 'Partner']],
			['data-sign-in-create', ['Register', 'Company', 'Partner']],
			['data-sign-in-view="phone"', ['Sign in', 'Back']],
			['data-sign-in-view="link"', ['Send', 'Back']],
			['data-sign-in-view="reset"', ['Send', 'Back']],
			['data-sign-in-view="locked"', ['Unlock', 'Sign out']],
		] as const) {
			const form = requireValue(card.querySelector<HTMLFormElement>(`form[${name}]`))
			const footer = requireValue(form.lastElementChild)
			expect(footer.classList.contains('card-footer')).toBe(true)
			expect(
				Array.from(footer.querySelectorAll('button'), (element) => readText(element)),
			).toStrictEqual(actions)
		}
		const wizard = requireValue(
			card.querySelector<HTMLFormElement>('form[data-sign-in-view="steps"][data-vn-wizard]'),
		)
		const steps = Array.from(
			wizard.querySelectorAll<HTMLFieldSetElement>('fieldset[data-vn-wizard-step]'),
		)
		expect(
			steps.map((step) => {
				const footer = requireValue(step.lastElementChild)
				expect(footer.classList.contains('card-footer')).toBe(true)
				return Array.from(footer.querySelectorAll('button'), (element) => readText(element))
			}),
		).toStrictEqual([
			['Continue', 'Back'],
			['Sign in', 'Back'],
		])
		const label = page.getByRole('heading', { name: 'Account access', exact: true }).element()
		expect(
			['small', 'text-uppercase', 'fw-semibold', 'font-monospace', 'text-body-secondary'].filter(
				(name) => !label.classList.contains(name),
			),
		).toStrictEqual([])
	})

	it.each([
		['default', 'light', false],
		['default', 'dark', false],
		['One Half', 'light', true],
		['One Half', 'dark', true],
	] as const)(
		'draws each other way to sign in with 44 px targets, text over 4.5:1, and no sideways scroll at 390 px, in the %s pack and %s mode',
		async (_pack, mode, packed) => {
			await page.viewport(1280, 900)
			await applyPack(packed)
			await applyTheme(mode)
			await page.viewport(390, 844)
			await waitForPaint()
			const stage = requireValue(document.querySelector<HTMLElement>('#sign-in'))
			const root = document.documentElement
			const ways = requireValue(stage.querySelector('[data-sign-in-form] [data-sign-in-ways]'))
			expect(
				[...ways.querySelectorAll('button')].filter(
					(button) => Math.min(button.offsetHeight, button.offsetWidth) < 44,
				),
			).toStrictEqual([])
			// Each footer stands its own action at the height of the ways under it.
			for (const [action, tab] of [
				['[data-sign-in-create-submit]', '#sign-in-create-tab'],
				['[data-sign-in-submit]', '#sign-in-tab'],
			] as const) {
				const submit = requireValue(stage.querySelector<HTMLElement>(action))
				const pane = requireValue(submit.closest('.tab-pane'))
				await page.elementLocator(requireValue(stage.querySelector(tab))).click()
				// The pane fades in after the other one faded out, so its own fade is waited for.
				await waitForCondition(`${tab} shows its pane`, () => pane.classList.contains('show'))
				await waitForAnimations(stage)
				const footer = requireValue(submit.closest('.card-footer'))
				const heights = Array.from(
					footer.querySelectorAll('button'),
					({ offsetHeight }) => offsetHeight,
				)
				expect(new Set(heights).size, `${action}: ${heights.join()}`).toBe(1)
			}
			// Read first and judged after the last Back, so a failed look leaves the page to the next one.
			const readings: unknown[] = []
			const opened = ['steps', 'phone', 'link', 'reset']
			for (const way of opened) {
				const view = requireValue(
					stage.querySelector<HTMLElement>(`form[data-sign-in-view="${way}"]`),
				)
				requireValue(
					stage.querySelector<HTMLElement>(`[data-sign-in-form] button[data-sign-in-way="${way}"]`),
				).click()
				await waitForPaint()
				const controls = [...view.querySelectorAll<HTMLElement>('input, button')].filter(
					(control) => control.checkVisibility(),
				)
				const texts = [...view.querySelectorAll('*')].filter(
					(part) =>
						part.checkVisibility() &&
						[...part.childNodes].some((node) => node instanceof Text && node.data.trim() !== ''),
				)
				readings.push({
					way,
					overflow: root.scrollWidth - root.clientWidth,
					read: [controls.length > 2, texts.length > 3],
					small: controls
						.filter((control) => Math.min(control.offsetHeight, control.offsetWidth) < 44)
						.map((control) => control.outerHTML),
					faint: texts
						.filter((part) => readPaintedContrast(part) < 4.5)
						.map((part) => part.outerHTML),
				})
				requireValue(view.querySelector<HTMLElement>('button[data-sign-in-way="back"]')).click()
				await waitForPaint()
			}
			expect(readings).toStrictEqual(
				opened.map((way) => ({ way, overflow: 0, read: [true, true], small: [], faint: [] })),
			)
			expect(ways.checkVisibility()).toBe(true)
		},
		60_000,
	)
})

describe('Access', () => {
	afterEach(() => {
		localStorage.removeItem(PACK_STORAGE)
		return resetShowcase(VIEWPORT)
	})

	it.each([1280, 390, 320])(
		'keeps Sign in and Register stationary through an invalid email blur at %s',
		async (width) => {
			await page.viewport(width, 844)
			await buildShowcase()
			await enterPage('Sign in')
			for (const { action, field, summary } of [
				{ action: 'Sign in', field: 'Email (required)', summary: 'Check your sign-in' },
				{ action: 'Register', field: 'Work email (required)', summary: 'Check your new account' },
			]) {
				const button = page.getByRole('button', { name: action, exact: true })
				const email = page.getByRole('textbox', { name: field, exact: true })
				const region = page.getByRole('region', { name: summary, exact: true })
				const tops: number[] = []
				await email.fill('not-an-email')
				tops.push(button.element().getBoundingClientRect().top + scrollY)
				// A keyboard blur shows its feedback at once, in the line the field already holds.
				await pressKeys('{Tab}')
				expect(email.element().getAttribute('aria-invalid')).toBe('true')
				expect(region.elements()).toHaveLength(0)
				tops.push(button.element().getBoundingClientRect().top + scrollY)
				await email.fill('rui@harborline.test')
				expect(email.element().getAttribute('aria-invalid')).not.toBe('true')
				tops.push(button.element().getBoundingClientRect().top + scrollY)
				expect(Math.max(...tops) - Math.min(...tops), `${action}: ${tops.join()}`).toBeLessThan(1)
				// A pointer press from the invalid field lands on the action, whose refusal lists the field.
				await email.fill('not-an-email')
				await button.click()
				expect(
					region
						.getByRole('link')
						.elements()
						.map((element) => readText(element)),
				).toContain(`${field.replace(' (required)', '')}: Enter a valid email address.`)
				await page.getByRole('tab', { name: 'Register', exact: true }).click()
				await waitForAnimations(document.body)
				await waitForCondition('Register is reachable after the tab transition', () =>
					page.getByRole('button', { name: 'Register', exact: true }).elements().some(isReachable),
				)
			}
			expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(width)
		},
		30_000,
	)

	it('keeps Register stationary through a mismatched confirmation at 320 px', async () => {
		await page.viewport(320, 844)
		await buildShowcase()
		await enterPage('Sign in')
		await page.getByRole('tab', { name: 'Register', exact: true }).click()
		const create = page.getByRole('button', { name: 'Register', exact: true })
		await waitForCondition('Register is reachable after the tab transition', () =>
			create.elements().some(isReachable),
		)
		await waitForAnimations(document.body)
		const form = page.getByRole('form', { name: 'Register', exact: true })
		const confirm = form.getByLabelText('Confirm password (required)', { exact: true })
		await form.getByLabelText('Password (required)', { exact: true }).fill(crypto.randomUUID())
		await confirm.fill('another password')
		const rest = create.element().getBoundingClientRect().top + scrollY
		await pressKeys('{Tab}')
		expect(
			readText(requireValue(form.element().querySelector('[data-vn-feedback="confirm"]'))),
		).toBe('Enter the same password again.')
		expect(Math.abs(create.element().getBoundingClientRect().top + scrollY - rest)).toBeLessThan(1)
	})

	it('stands each message line 16 px over the next label or control at 390 px, at rest and on a refusal', async () => {
		await page.viewport(390, 844)
		await buildShowcase()
		await enterPage('Sign in')
		const stage = requireValue(document.querySelector<HTMLElement>('#sign-in'))
		for (const { action, pairs, messages } of [
			{
				action: 'Sign in',
				pairs: [
					['[data-sign-in-form] [data-vn-feedback="email"]', '[for="sign-in-password"]'],
					['[data-sign-in-form] [data-vn-feedback="password"]', '[data-sign-in-way="reset"]'],
				],
				messages: ['Enter a value for this field.', 'Enter a value for this field.'],
			},
			{
				action: 'Register',
				pairs: [
					['[data-sign-in-create] [data-vn-feedback="name"]', '[for="sign-in-create-email"]'],
					['[data-sign-in-create] [data-vn-feedback="email"]', '[for="sign-in-create-password"]'],
					['[data-sign-in-create] [data-vn-feedback="password"]', '[for="sign-in-create-confirm"]'],
				],
				messages: [
					'Enter a value for this field.',
					'Enter a value for this field.',
					'Enter a value for this field.',
				],
			},
		]) {
			await page.getByRole('tab', { name: action, exact: true }).click()
			const button = page.getByRole('button', { name: action, exact: true })
			await waitForCondition(`${action} is reachable after the tab transition`, () =>
				button.elements().some(isReachable),
			)
			await waitForAnimations(document.body)
			const lines = pairs.map((pair) =>
				pair.map((selector) => requireValue(stage.querySelector(selector))),
			)
			const readings = [lines.map((pair) => pair.map((part) => part.getBoundingClientRect()))]
			expect(lines.map(([line]) => readText(requireValue(line)))).toStrictEqual(
				messages.map(() => ''),
			)
			await button.click()
			expect(lines.map(([line]) => readText(requireValue(line)))).toStrictEqual(messages)
			readings.push(lines.map((pair) => pair.map((part) => part.getBoundingClientRect())))
			expect(
				readings.map((reading) =>
					reading.map(([line, next]) =>
						Math.round(requireValue(next).top - requireValue(line).bottom),
					),
				),
			).toStrictEqual([pairs.map(() => 16), pairs.map(() => 16)])
			// A shown message takes the line its field already holds.
			expect(
				readings.map((reading) => reading.map(([line]) => requireValue(line).height)),
			).toStrictEqual(readings.map(() => pairs.map(() => 21)))
		}
	})

	it.each([992, 1280])(
		'holds the frame and the action at one height through each outcome at %i px, with one refusal on screen at a time',
		async (width) => {
			await page.viewport(width, 844)
			await buildShowcase()
			await enterPage('Sign in')
			const frame = requireValue(document.querySelector('#sign-in [data-workbench-frame]'))
			const submit = page.getByRole('button', { name: 'Sign in', exact: true })
			const summary = page.getByRole('region', { name: 'Check your sign-in', exact: true })
			const refused = page.getByRole('alert')
			const fill = page.getByRole('button', { name: 'Fill', exact: true })
			const password = page
				.getByRole('form', { name: 'Sign in', exact: true })
				.getByLabelText('Password (required)', { exact: true })
			const heights = [frame.getBoundingClientRect().height]
			const tops = [submit.element().getBoundingClientRect().top + scrollY]
			await submit.click()
			expect([summary.elements().length, refused.elements().length]).toStrictEqual([1, 0])
			await fill.click()
			await password.fill('incorrect-password')
			await submit.click()
			await expect.element(refused).toBeVisible()
			expect(summary.elements()).toHaveLength(0)
			// An empty submission after the refused check puts the summary in the refusal's place.
			await password.fill('')
			await submit.click()
			expect([summary.elements().length, refused.elements().length]).toStrictEqual([1, 0])
			await fill.click()
			await submit.click()
			await expect
				.element(page.getByRole('button', { name: 'Sign out', exact: true }))
				.toBeVisible()
			await page.getByRole('button', { name: 'Sign out', exact: true }).click()
			heights.push(frame.getBoundingClientRect().height)
			tops.push(submit.element().getBoundingClientRect().top + scrollY)
			await page.getByRole('tab', { name: 'Register', exact: true }).click()
			await waitForAnimations(document.body)
			heights.push(frame.getBoundingClientRect().height)
			const enrollment = page.getByRole('form', { name: 'Register', exact: true })
			const credential = crypto.randomUUID()
			for (const [name, value] of [
				['Name (required)', 'Rui Costa'],
				['Work email (required)', 'rui@harborline.test'],
				['Password (required)', credential],
				['Confirm password (required)', credential],
			] as const)
				await enrollment.getByLabelText(name, { exact: true }).fill(value)
			await page.getByRole('button', { name: 'Register', exact: true }).click()
			await waitForCondition(
				'the account is created',
				() =>
					readPerception('Sign in status') ===
					'Account created for this session. Sign in to continue.',
			)
			await waitForAnimations(document.body)
			heights.push(frame.getBoundingClientRect().height)
			tops.push(submit.element().getBoundingClientRect().top + scrollY)
			expect(new Set(heights).size, `heights ${heights.join()}`).toBe(1)
			expect(new Set(tops).size, `tops ${tops.join()}`).toBe(1)
		},
		60_000,
	)

	it('reads its status in a tint, a glyph, and words from arrival to sign-out', async () => {
		await buildShowcase()
		await enterPage('Sign in')
		const strip = requireValue(document.querySelector<HTMLElement>('[data-sign-in-strip]'))
		const mark = requireValue(strip.firstElementChild)
		expect(strip.querySelectorAll('[data-sign-in-tone]')).toHaveLength(0)
		expect(mark.getAttribute('aria-hidden')).toBe('true')
		const restBackground = readStyle(strip, 'background-color')
		const restColor = readStyle(strip, 'color')
		for (const { presses, tone, sentence, tinted } of [
			{ presses: [], tone: 'secondary', sentence: 'Not signed in.', tinted: false },
			{
				presses: ['Fill', 'Sign in'],
				tone: 'success',
				sentence: 'Signed in.',
				tinted: true,
			},
			{
				presses: ['Sign out'],
				tone: 'secondary',
				sentence: 'Signed out. Sign in again to continue.',
				tinted: false,
			},
		]) {
			for (const name of presses) await page.getByRole('button', { name, exact: true }).click()
			await waitForCondition(sentence, () => readPerception('Sign in status') === sentence)
			expect(strip.getAttribute('data-vn-tone')).toBe(tone)
			expect(mark.classList.contains('status-dot')).toBe(true)
			expect(mark.checkVisibility()).toBe(true)
			expect(readStyle(strip, 'background-color') !== restBackground).toBe(tinted)
			expect(readStyle(strip, 'color') !== restColor).toBe(tinted)
		}
	})

	it('paints the busy submit button through aria-busy, refuses a repeat press, and clears the mark when the check settles', async () => {
		await buildShowcase()
		await enterPage('Sign in')
		const strip = requireValue(document.querySelector<HTMLElement>('[data-sign-in-strip]'))
		const mark = requireValue(strip.firstElementChild)
		const submit = requireValue(document.querySelector<HTMLButtonElement>('[data-sign-in-submit]'))
		expect(submit.querySelector('[data-sign-in-spinner]')).toBeNull()
		expect(submit.getAttribute('aria-busy')).toBe('false')
		const restBackground = readStyle(submit, 'background-color')
		const restColor = readStyle(submit, 'color')
		await page.getByRole('button', { name: 'Fill', exact: true }).click()
		submit.click()
		expect(submit.getAttribute('aria-busy')).toBe('true')
		expect(submit.getAttribute('aria-disabled')).toBeNull()
		expect(
			readStyle(submit, 'background-color') !== restBackground ||
				submit
					.getAnimations()
					.some(
						(animation) =>
							animation instanceof CSSTransition &&
							animation.transitionProperty === 'background-color',
					),
		).toBe(true)
		expect(
			readStyle(submit, 'color') !== restColor ||
				submit
					.getAnimations()
					.some(
						(animation) =>
							animation instanceof CSSTransition && animation.transitionProperty === 'color',
					),
		).toBe(true)
		expect(mark.classList.contains('spinner-border')).toBe(true)
		expect(document.activeElement).toBe(submit)
		const repeat = new MouseEvent('click', { bubbles: true, cancelable: true })
		submit.dispatchEvent(repeat)
		expect(repeat.defaultPrevented).toBe(true)
		await expect.element(page.getByRole('button', { name: 'Sign out', exact: true })).toBeVisible()
		expect(mark.classList.contains('status-dot')).toBe(true)
		await page.getByRole('button', { name: 'Sign out', exact: true }).click()
		expect(submit.getAttribute('aria-busy')).toBe('false')
		expect(readStyle(submit, 'background-color')).toBe(restBackground)
		expect(readStyle(submit, 'color')).toBe(restColor)
	})

	it('moves focus to the refused field after an outside invalidation unless focus moved elsewhere', async () => {
		await buildShowcase()
		await enterPage('Sign in')
		await page.getByRole('tab', { name: 'Register', exact: true }).click()
		const register = page.getByRole('button', { name: 'Register', exact: true })
		await waitForCondition('Register is reachable after the tab transition', () =>
			register.elements().some(isReachable),
		)
		await waitForAnimations(document.body)
		const enrollment = page.getByRole('form', { name: 'Register', exact: true })
		const credential = 'harbor-valid-2026'
		for (const [name, value] of [
			['Name (required)', 'Dana Ortiz'],
			['Work email (required)', 'dana@harborline.test'],
			['Password (required)', credential],
			['Confirm password (required)', credential],
		] as const)
			await enrollment.getByLabelText(name, { exact: true }).fill(value)
		await register.click()
		await waitForCondition(
			'Register focuses the duplicate email field',
			() => document.activeElement === document.querySelector('#sign-in-create-email'),
		)
		expect(readText(enrollment.element())).toContain(
			'An account with this email already exists on this page. Sign in with it instead.',
		)
		await page.getByRole('tab', { name: 'Sign in', exact: true }).click()
		await waitForCondition('Sign in is reachable after the tab transition', () =>
			page.getByRole('button', { name: 'Sign in', exact: true }).elements().some(isReachable),
		)
		await waitForAnimations(document.body)
		await page.getByRole('button', { name: 'Steps', exact: true }).click()
		const steps = page.getByRole('form', { name: 'Sign in by steps', exact: true })
		await steps
			.getByRole('textbox', { name: 'Email (required)', exact: true })
			.fill('dana@harborline.test')
		await page.getByRole('button', { name: 'Continue', exact: true }).click()
		const password = steps.getByLabelText('Password (required)', { exact: true })
		const change = page.getByRole('button', { name: 'Change', exact: true })
		const signIn = requireValue(
			steps.element().querySelector<HTMLButtonElement>('button[type="submit"]'),
		)
		await password.fill('incorrect-password')
		// Moving focus to another control while the check runs leaves focus where the person placed it.
		signIn.click()
		change.element().focus()
		await waitForCondition(
			'the refusal shows while focus stays on Change',
			() => readPerception('Sign in status') === 'Not signed in.',
		)
		expect(document.activeElement).toBe(change.element())
		// Focus on body yields to the refused password field.
		await password.fill('incorrect-password')
		signIn.click()
		signIn.blur()
		await waitForCondition(
			'the refusal moves focus from body to password',
			() => document.activeElement === password.element(),
		)
	})

	it('carries only registry and icon class tokens, short command labels, and no style attribute at rest, refused, busy, and signed in', async () => {
		await buildShowcase()
		await enterPage('Sign in')
		const stage = requireValue(document.querySelector<HTMLElement>('#sign-in'))
		const submit = page.getByRole('button', { name: 'Sign in', exact: true })
		const tokens = new Set(readClasses(stage))
		const labels = new Set(readLabelFindings(stage))
		await submit.click()
		for (const token of readClasses(stage)) tokens.add(token)
		for (const finding of readLabelFindings(stage)) labels.add(finding)
		await page.getByRole('button', { name: 'Fill', exact: true }).click()
		// A press from script returns while the check still runs, so the readings see the busy button.
		const pressed = submit.element()
		if (!(pressed instanceof HTMLButtonElement)) throw new Error('Sign in is no native button')
		pressed.click()
		expect(pressed.getAttribute('aria-busy')).toBe('true')
		for (const finding of readLabelFindings(stage)) labels.add(finding)
		await expect.element(page.getByRole('button', { name: 'Sign out', exact: true })).toBeVisible()
		for (const token of readClasses(stage)) tokens.add(token)
		for (const finding of readLabelFindings(stage)) labels.add(finding)
		expect([...labels]).toStrictEqual([])
		expect(tokens.has('is-invalid')).toBe(true)
		expect(tokens.has('avatar')).toBe(true)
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

	it('binds native required fields and the revealed password with one message per constraint', async () => {
		await page.viewport(390, 844)
		await buildShowcase()
		await enterPage('Sign in')
		const form = page.getByRole('form', { name: 'Sign in', exact: true })
		const email = form.getByLabelText('Email (required)', { exact: true })
		const password = form.getByLabelText('Password (required)', { exact: true })
		expect(email.element()).toHaveProperty('type', 'email')
		expect(email.element()).toHaveProperty('required', true)
		expect(password.element()).toHaveProperty('name', 'password')
		expect(password.element()).toHaveProperty('required', true)
		await page.getByRole('button', { name: 'Show password', exact: true }).click()
		expect(password.element()).toHaveProperty('type', 'text')
		await email.fill('not-an-email')
		await page.getByRole('button', { name: 'Sign in', exact: true }).click()
		expect(password.element()).toHaveProperty('type', 'password')
		const summary = page.getByRole('region', { name: 'Check your sign-in', exact: true })
		expect(
			summary
				.getByRole('link')
				.elements()
				.map((element) => readText(element)),
		).toEqual(['Email: Enter a valid email address.', 'Password: Enter a value for this field.'])
		await summary
			.getByRole('link', { name: 'Password: Enter a value for this field.', exact: true })
			.click()
		expect(document.activeElement).toBe(password.element())
		expect(password.element()).toHaveAttribute('aria-invalid', 'true')
		await page.getByRole('button', { name: 'Fill', exact: true }).click()
		await expect.element(password).toHaveValue('harbor-sample-2026')
		await password.fill('incorrect-password')
		await page.getByRole('button', { name: 'Sign in', exact: true }).click()
		await expect
			.element(page.getByRole('alert'))
			.toHaveTextContent("That email and password don't match an account on this page.")
		await password.fill('harbor-sample-2026')
		await page.getByRole('button', { name: 'Show password', exact: true }).click()
		expect(password.element()).toHaveProperty('type', 'text')
		await page.getByRole('button', { name: 'Show password', exact: true }).click()
		expect(password.element()).toHaveProperty('type', 'password')
		await page.getByRole('button', { name: 'Sign in', exact: true }).click()
		await expect.element(page.getByRole('button', { name: 'Sign out', exact: true })).toBeVisible()
	})

	it('opens each other way to sign in at its heading and says it, in one primary, and gives the focus back at 390 px', async () => {
		await page.viewport(390, 844)
		await buildShowcase()
		await enterPage('Sign in')
		const stage = requireValue(document.querySelector<HTMLElement>('#sign-in'))
		const tokens = new Set<string>()
		expect(readText(requireValue(stage.querySelector('button[data-sign-in-way="reset"]')))).toBe(
			'Forgot?',
		)
		for (const { way, heading, sentence, fields } of [
			{
				way: 'Steps',
				heading: 'Your email',
				sentence: 'Step 1 of 2. Enter your email.',
				fields: [
					['email', 'username'],
					['password', 'current-password'],
				],
			},
			{
				way: 'Phone',
				heading: 'Your phone number',
				sentence: 'Enter your phone number and password.',
				fields: [
					['tel', 'tel'],
					['password', 'current-password'],
				],
			},
			{
				way: 'Link',
				heading: 'A link by email',
				sentence: 'Enter your email to ask for a sign-in link.',
				fields: [['email', 'username']],
			},
			{
				way: 'Forgot password?',
				heading: 'Reset your password',
				sentence: 'Enter your email to ask for a reset link.',
				fields: [['email', 'username']],
			},
		]) {
			const opener = page.getByRole('button', { name: way, exact: true })
			const element = opener.element()
			await opener.click()
			const view = requireValue(
				[...stage.querySelectorAll<HTMLElement>('[data-sign-in-view]')].find(
					(part) => !part.hidden,
				),
			)
			const title = requireValue(
				view.querySelector<HTMLElement>('h3, [data-vn-wizard-step]:not([hidden]) > legend'),
			)
			expect(readText(title)).toBe(heading)
			expect(document.activeElement).toBe(title)
			expect(readPerception('Sign in status')).toBe(sentence)
			await waitForPaint()
			expect(
				[...view.querySelectorAll('input')].map((input) => [input.type, input.autocomplete]),
			).toStrictEqual(fields)
			expect([...stage.querySelectorAll('.btn-primary')].filter(isReachable)).toHaveLength(1)
			for (const token of readClasses(view)) tokens.add(token)
			expect(view.querySelectorAll('[style]')).toHaveLength(0)
			await page.getByRole('button', { name: 'Back', exact: true }).click()
			expect(document.activeElement).toBe(element)
			expect(readPerception('Sign in status')).toBe('Not signed in.')
		}
		expect([...tokens].filter((token) => !ADMITTED.has(token))).toStrictEqual([])
	})

	it('signs in by steps under floating labels, shows the address with a way to change it, and refuses a wrong password at its field', async () => {
		await page.viewport(390, 844)
		await buildShowcase()
		await enterPage('Sign in')
		await page.getByRole('button', { name: 'Steps', exact: true }).click()
		const form = page.getByRole('form', { name: 'Sign in by steps', exact: true })
		const wizard = form.element()
		expect(wizard.hasAttribute('data-vn-wizard')).toBe(true)
		await page.getByRole('button', { name: 'Continue', exact: true }).click()
		const email = form.getByRole('textbox', { name: 'Email (required)', exact: true })
		expect(document.activeElement).toBe(email.element())
		expect(email.element().getAttribute('aria-invalid')).toBe('true')
		expect(email.element().closest('.form-floating')).not.toBe(null)
		await email.fill('rui@harborline.test')
		await pressKeys('{Enter}')
		const secondLegend = requireValue(
			wizard.querySelector<HTMLElement>('fieldset[name="step-password"] > legend'),
		)
		expect(document.activeElement).toBe(secondLegend)
		expect(readPerception('Sign in status')).toBe(
			'Step 2 of 2. Enter the password of rui@harborline.test.',
		)
		expect(readText(requireValue(wizard.querySelector('[data-sign-in-address]')))).toBe(
			'rui@harborline.test',
		)
		const change = page.getByRole('button', { name: 'Change', exact: true })
		expect(change.element().getAttribute('command')).toBe('--previous')
		await change.click()
		await expect.element(email).toHaveValue('rui@harborline.test')
		const firstLegend = requireValue(
			wizard.querySelector<HTMLElement>('fieldset[name="step-email"] > legend'),
		)
		expect(document.activeElement).toBe(firstLegend)
		await email.fill('dana@harborline.test')
		await page.getByRole('button', { name: 'Continue', exact: true }).click()
		const password = form.getByLabelText('Password (required)', { exact: true })
		expect(password.element().closest('.form-floating')).not.toBe(null)
		await password.fill('incorrect-password')
		await page.getByRole('button', { name: 'Sign in', exact: true }).click()
		await waitForCondition(
			'the refusal shows',
			() => readPerception('Sign in status') === 'Not signed in.',
		)
		expect(readText(wizard)).toContain(
			"That email and password don't match an account on this page.",
		)
		expect(document.activeElement).toBe(password.element())
		await password.fill('harbor-sample-2026')
		await page.getByRole('button', { name: 'Sign in', exact: true }).click()
		await expect
			.element(page.getByText('Signed in as Dana Ortiz for this page session.'))
			.toBeVisible()
		expect(password.elements()).toHaveLength(0)
	})

	it('focuses the second step legend rather than its password field when VeneerWizard advances in Steps', async () => {
		await page.viewport(390, 844)
		await buildShowcase()
		await enterPage('Sign in')
		await page.getByRole('button', { name: 'Steps', exact: true }).click()
		const form = requireValue(document.querySelector<HTMLFormElement>('#sign-in-steps'))
		const email = page.getByRole('textbox', { name: 'Email (required)', exact: true })
		await email.fill('dana@harborline.test')
		await page.getByRole('button', { name: 'Continue', exact: true }).click()
		const legend = requireValue(
			form.querySelector<HTMLElement>('fieldset[name="step-password"] > legend'),
		)
		const password = requireValue(form.querySelector<HTMLInputElement>('#sign-in-word-password'))
		expect(document.activeElement).toBe(legend)
		expect(document.activeElement).not.toBe(password)
	})

	it('advances from email to password in Steps when Enter is pressed in the email field', async () => {
		await page.viewport(390, 844)
		await buildShowcase()
		await enterPage('Sign in')
		await page.getByRole('button', { name: 'Steps', exact: true }).click()
		const form = requireValue(document.querySelector<HTMLFormElement>('#sign-in-steps'))
		const stepEmail = requireValue(
			form.querySelector<HTMLFieldSetElement>('fieldset[name="step-email"]'),
		)
		const stepPassword = requireValue(
			form.querySelector<HTMLFieldSetElement>('fieldset[name="step-password"]'),
		)
		const email = page.getByRole('textbox', { name: 'Email (required)', exact: true })
		await email.fill('dana@harborline.test')
		expect([stepEmail.hidden, stepPassword.hidden]).toStrictEqual([false, true])
		await pressKeys('{Enter}')
		expect([stepEmail.hidden, stepPassword.hidden]).toStrictEqual([true, false])
		expect(readText(requireValue(form.querySelector('[data-sign-in-address]')))).toBe(
			'dana@harborline.test',
		)
	})

	it('signs in by phone number in any spacing, and refuses one that is too short or unknown', async () => {
		await page.viewport(390, 844)
		await buildShowcase()
		await enterPage('Sign in')
		await page.getByRole('button', { name: 'Phone', exact: true }).click()
		const form = page.getByRole('form', { name: 'Your phone number', exact: true })
		const phone = form.getByRole('textbox', { name: 'Phone (required)', exact: true })
		await form.getByLabelText('Password (required)', { exact: true }).fill('harbor-sample-2026')
		await phone.fill('555')
		await pressKeys('{Enter}')
		expect(readText(form.element())).toContain('Enter a phone number with its country code.')
		await phone.fill('+1 555 0199 000')
		await pressKeys('{Enter}')
		await waitForCondition('the refusal shows', () =>
			readText(form.element()).includes(
				"That phone number and password don't match an account on this page.",
			),
		)
		await phone.fill('+15550142')
		await form.getByLabelText('Password (required)', { exact: true }).fill('harbor-sample-2026')
		await pressKeys('{Enter}')
		await expect.element(page.getByRole('button', { name: 'Sign out', exact: true })).toBeVisible()
	})

	it('says how long a kept session lasts on this device, and that the sample ends it sooner', async () => {
		await page.viewport(390, 844)
		await buildShowcase()
		await enterPage('Sign in')
		const keep = page.getByRole('checkbox', {
			name: 'Keep me signed in for 30 days on this device',
			exact: true,
		})
		expect(
			requireValue(keep.element().closest('label')).getBoundingClientRect().height,
		).toBeGreaterThanOrEqual(44)
		await keep.click()
		await page.getByRole('button', { name: 'Fill', exact: true }).click()
		await page.getByRole('button', { name: 'Sign in', exact: true }).click()
		const leave = page.getByRole('button', { name: 'Sign out', exact: true })
		await expect.element(leave).toBeVisible()
		const day = new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10)
		expect(readText(requireValue(leave.element().previousElementSibling))).toBe(
			`Signed in as Dana Ortiz until ${day}. This sample ends the session sooner, when the page closes.`,
		)
		await leave.click()
		await expect.element(keep).not.toBeChecked()
	})

	it('says that the sample has no provider on both forms, and that a device with no passkey offers none', async () => {
		await page.viewport(390, 844)
		await buildShowcase()
		await enterPage('Sign in')
		for (const name of ['Company', 'Partner']) {
			const button = page.getByRole('button', { name, exact: true })
			await button.click()
			expect(readPerception('Sign in status')).toBe(
				`This sample has no provider, so ${name} stops here. Use the sample account.`,
			)
			expect(document.activeElement).toBe(button.element())
		}
		const passkey = page.getByRole('button', { name: 'Passkey', exact: true })
		await passkey.click()
		await waitForCondition(
			'the passkey answer shows',
			() =>
				readPerception('Sign in status') ===
				'This device offers no passkey here. Use the sample account.',
		)
		expect(document.activeElement).toBe(passkey.element())
		await page.getByRole('tab', { name: 'Register', exact: true }).click()
		await waitForAnimations(document.body)
		await page.getByRole('button', { name: 'Partner', exact: true }).click()
		expect(readPerception('Sign in status')).toBe(
			'This sample has no provider, so Partner stops here. Use the sample account.',
		)
	})

	it('calls the platform for a passkey where a device offers one, says what came back, and keeps the focus', async () => {
		await page.viewport(390, 844)
		await buildShowcase()
		await enterPage('Sign in')
		await sendProtocol('WebAuthn.enable')
		const authenticatorId = readCDPField(
			await sendProtocol('WebAuthn.addVirtualAuthenticator', {
				options: {
					protocol: 'ctap2',
					transport: 'internal',
					hasResidentKey: true,
					hasUserVerification: true,
					isUserVerified: true,
					automaticPresenceSimulation: true,
				},
			}),
			['authenticatorId'],
		)
		try {
			const passkey = page.getByRole('button', { name: 'Passkey', exact: true })
			await passkey.click()
			await waitForCondition(
				'the platform answers with no passkey',
				() => readPerception('Sign in status') === 'No passkey was used, so nothing changed.',
			)
			expect(document.activeElement).toBe(passkey.element())
			await navigator.credentials.create({
				publicKey: {
					challenge: crypto.getRandomValues(new Uint8Array(32)),
					rp: { name: 'Harborline' },
					user: {
						id: crypto.getRandomValues(new Uint8Array(16)),
						name: 'dana@harborline.test',
						displayName: 'Dana Ortiz',
					},
					pubKeyCredParams: [{ type: 'public-key', alg: -7 }],
					authenticatorSelection: { residentKey: 'required' },
				},
			})
			await passkey.click()
			await waitForCondition(
				'the platform answers with a passkey',
				() =>
					readPerception('Sign in status') ===
					'Your passkey answered. This sample holds no passkey to check it against, so you are not signed in.',
			)
			expect(document.activeElement).toBe(passkey.element())
			expect(passkey.element().getAttribute('aria-disabled')).toBe(null)
		} finally {
			await sendProtocol('WebAuthn.removeVirtualAuthenticator', { authenticatorId })
			await sendProtocol('WebAuthn.disable')
		}
	})

	it('drops a running passkey request and an ended session with the page a person leaves', async () => {
		await page.viewport(390, 844)
		await buildShowcase()
		await enterPage('Sign in')
		await sendProtocol('WebAuthn.enable')
		const authenticatorId = readCDPField(
			await sendProtocol('WebAuthn.addVirtualAuthenticator', {
				options: {
					protocol: 'ctap2',
					transport: 'internal',
					hasResidentKey: true,
					hasUserVerification: true,
					isUserVerified: true,
					automaticPresenceSimulation: true,
				},
			}),
			['authenticatorId'],
		)
		try {
			await navigator.credentials.create({
				publicKey: {
					challenge: crypto.getRandomValues(new Uint8Array(32)),
					rp: { name: 'Harborline' },
					user: {
						id: crypto.getRandomValues(new Uint8Array(16)),
						name: 'dana@harborline.test',
						displayName: 'Dana Ortiz',
					},
					pubKeyCredParams: [{ type: 'public-key', alg: -7 }],
					authenticatorSelection: { residentKey: 'required' },
				},
			})
			await sendProtocol('WebAuthn.setAutomaticPresenceSimulation', {
				authenticatorId,
				enabled: false,
			})
			const passkey = page.getByRole('button', { name: 'Passkey', exact: true })
			await passkey.click()
			expect(readPerception('Sign in status')).toBe('Asking this device for a passkey…')
			expect(passkey.element().getAttribute('aria-disabled')).toBe('true')
			await enterPage('Article')
			await enterPage('Sign in')
			expect(readPerception('Sign in status')).toBe('Not signed in.')
			expect(passkey.element().getAttribute('aria-disabled')).toBe(null)
		} finally {
			await sendProtocol('WebAuthn.removeVirtualAuthenticator', { authenticatorId })
			await sendProtocol('WebAuthn.disable')
		}
		await page.getByRole('button', { name: 'Fill', exact: true }).click()
		await page.getByRole('button', { name: 'Sign in', exact: true }).click()
		await page.getByRole('button', { name: 'Expire', exact: true }).click()
		const dialog = page.getByRole('dialog', { name: 'Session ended', exact: true })
		await expect.element(dialog).toBeVisible()
		await waitForAnimations(document.body)
		location.hash = '#article'
		await waitForCondition(
			'the dialog closes with its page',
			() => document.querySelector('body > .modal-backdrop') === null,
		)
		expect(dialog.elements()).toHaveLength(0)
		await enterPage('Sign in')
		expect(readPerception('Sign in status')).toBe('Signed out. Sign in again to continue.')
		await expect.element(page.getByRole('form', { name: 'Sign in', exact: true })).toBeVisible()
	})

	it('answers a reset request with one sentence for a known and an unknown address', async () => {
		await page.viewport(390, 844)
		await buildShowcase()
		await enterPage('Sign in')
		await page.getByRole('button', { name: 'Forgot password?', exact: true }).click()
		const email = page.getByRole('textbox', { name: 'Email (required)', exact: true })
		const send = page.getByRole('button', { name: 'Send', exact: true })
		for (const address of ['dana@harborline.test', 'nobody@harborline.test']) {
			await email.fill(address)
			expect(readPerception('Sign in status')).toBe('Enter your email to ask for a reset link.')
			await send.click()
			expect(readPerception('Sign in status')).toBe(
				'If an account uses that address, a reset link goes to it.',
			)
			expect(document.activeElement).toBe(send.element())
			await page.getByRole('button', { name: 'Back', exact: true }).click()
			await page.getByRole('button', { name: 'Forgot password?', exact: true }).click()
		}
	})

	it('states where the link went, holds Resend for 30 s with its focus and its reason, and sends again after them', async () => {
		await page.viewport(390, 844)
		await buildShowcase()
		await enterPage('Sign in')
		await page.getByRole('button', { name: 'Link', exact: true }).click()
		await page
			.getByRole('textbox', { name: 'Email (required)', exact: true })
			.fill('rui@harborline.test')
		await page.getByRole('button', { name: 'Send', exact: true }).click()
		expect(document.activeElement).toBe(
			page.getByRole('heading', { name: 'Check your email', exact: true }).element(),
		)
		expect(readPerception('Sign in status')).toBe('The link went to rui@harborline.test.')
		const resend = page.getByRole('button', { name: 'Resend', exact: true })
		const view = requireValue(resend.element().closest<HTMLElement>('[data-sign-in-view]'))
		const initial = resend.element().getBoundingClientRect()
		const rest = {
			left: Math.round(initial.left + scrollX),
			top: Math.round(initial.top + scrollY),
			width: Math.round(initial.width),
			height: Math.round(initial.height),
		}
		expect(readText(view)).toContain('The link went to rui@harborline.test.')
		expect(resend.element().getAttribute('aria-disabled')).toBe('true')
		const started = performance.now()
		await resend.click({ force: true })
		expect(document.activeElement).toBe(resend.element())
		expect(readPerception('Sign in status')).toMatch(/^Resend opens in \d+ s\.$/u)
		await waitForCondition(
			'Resend opens',
			() => resend.element().getAttribute('aria-disabled') === null,
			{ budget: 40_000 },
		)
		expect(performance.now() - started).toBeGreaterThan(27_000)
		expect(readPerception('Sign in status')).toBe('You can send the link again.')
		expect(document.activeElement).toBe(resend.element())
		const after = resend.element().getBoundingClientRect()
		expect({
			left: Math.round(after.left + scrollX),
			top: Math.round(after.top + scrollY),
			width: Math.round(after.width),
			height: Math.round(after.height),
		}).toStrictEqual(rest)
		await resend.click()
		expect(readPerception('Sign in status')).toBe('The link went to rui@harborline.test again.')
		expect(resend.element().getAttribute('aria-disabled')).toBe('true')
		await page.getByRole('button', { name: 'Change', exact: true }).click()
		await expect
			.element(page.getByRole('textbox', { name: 'Email (required)', exact: true }))
			.toHaveValue('rui@harborline.test')
	}, 60_000)

	it('locks a session to its password alone, refuses a wrong one, and opens it again', async () => {
		await page.viewport(390, 844)
		await buildShowcase()
		await enterPage('Sign in')
		await page.getByRole('button', { name: 'Fill', exact: true }).click()
		await page.getByRole('button', { name: 'Sign in', exact: true }).click()
		await page.getByRole('button', { name: 'Lock', exact: true }).click()
		const heading = page.getByRole('heading', { name: 'Session locked', exact: true })
		expect(document.activeElement).toBe(heading.element())
		expect(readPerception('Sign in status')).toBe('Session locked. Enter your password to go on.')
		const form = page.getByRole('form', { name: 'Session locked', exact: true })
		expect(readText(form.element())).toContain('Dana Ortiz')
		await expect
			.element(form.getByRole('textbox', { name: 'Email', exact: true }))
			.toHaveValue('dana@harborline.test')
		expect(
			page.getByRole('tablist', { name: 'Account access', exact: true }).elements(),
		).toHaveLength(0)
		const password = form.getByLabelText('Password (required)', { exact: true })
		await password.fill('incorrect-password')
		await pressKeys('{Enter}')
		await waitForCondition('the refusal shows', () =>
			readText(form.element()).includes("That password doesn't match this account."),
		)
		expect(document.activeElement).toBe(password.element())
		expect(readPerception('Sign in status')).toBe('Still locked.')
		await password.fill('harbor-sample-2026')
		await pressKeys('{Enter}')
		await expect.element(page.getByRole('button', { name: 'Lock', exact: true })).toBeVisible()
		expect(readPerception('Sign in status')).toBe('Unlocked.')
		await page.getByRole('button', { name: 'Lock', exact: true }).click()
		await page.getByRole('button', { name: 'Sign out', exact: true }).click()
		expect(readPerception('Sign in status')).toBe('Signed out. Sign in again to continue.')
		expect(
			page.getByRole('tablist', { name: 'Account access', exact: true }).elements(),
		).toHaveLength(1)
	})

	it.each([390, 1280])(
		'asks for the password over the page after a session ends, and gives the page and its focus back, at %i px',
		async (width) => {
			await page.viewport(width, 844)
			await buildShowcase()
			await enterPage('Sign in')
			const root = document.documentElement
			await page.getByRole('button', { name: 'Fill', exact: true }).click()
			await page.getByRole('button', { name: 'Sign in', exact: true }).click()
			const end = page.getByRole('button', { name: 'Expire', exact: true })
			await end.click()
			const opener = document.querySelector('[data-sign-in-way="expired"]')
			const dialog = page.getByRole('dialog', { name: 'Session ended', exact: true })
			await waitForCondition(
				'the dialog takes the focus at its heading',
				() =>
					document.activeElement ===
					page.getByRole('heading', { name: 'Session ended', exact: true }).elements()[0],
			)
			await waitForAnimations(document.body)
			expect(readPerception('Sign in status')).toBe(
				'Your session ended. Enter your password to go on.',
			)
			expect(document.querySelector('[data-sign-in-welcome]')?.textContent).toBe(
				'Signed in as Dana Ortiz for this page session.',
			)
			await pressKeys('{Escape}')
			await expect.element(dialog).toBeVisible()
			const password = dialog.getByLabelText('Password (required)', { exact: true })
			await password.fill('incorrect-password')
			await pressKeys('{Enter}')
			await waitForCondition('the refusal shows', () =>
				readText(dialog.element()).includes("That password doesn't match this account."),
			)
			expect(document.activeElement).toBe(password.element())
			const controls = [...dialog.element().querySelectorAll<HTMLElement>('input, button')]
			expect(
				controls.filter(
					(control) => Math.min(control.offsetHeight, control.offsetWidth) < 44 && width < 768,
				),
			).toStrictEqual([])
			expect(root.scrollWidth).toBeLessThanOrEqual(width)
			await password.fill('harbor-sample-2026')
			await pressKeys('{Enter}')
			await waitForCondition(
				'the page takes the focus back',
				() => document.activeElement === opener,
			)
			await waitForAnimations(document.body)
			expect(dialog.elements()).toHaveLength(0)
			expect(readPerception('Sign in status')).toBe('Signed in again. The page is as you left it.')
			await end.click()
			await expect.element(dialog).toBeVisible()
			await waitForAnimations(document.body)
			await dialog.getByRole('button', { name: 'Sign out', exact: true }).click()
			await waitForCondition(
				'the Sign in form takes the focus',
				() => document.activeElement === document.querySelector('#sign-in-email'),
			)
			expect(document.querySelectorAll('body > .modal-backdrop.show')).toHaveLength(0)
			expect(readPerception('Sign in status')).toBe('Signed out. Sign in again to continue.')
		},
		60_000,
	)

	it('keeps one filled primary in each access action view and neutral secondary actions', async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
		await enterPage('Sign in')
		const stage = requireValue(document.getElementById('sign-in'))
		expect([...stage.querySelectorAll('.btn-primary')].filter(isReachable)).toHaveLength(1)
		const frame = requireValue(stage.querySelector('[data-workbench-frame]'))
		expect(
			Array.from(
				frame.querySelectorAll<HTMLElement>('button.btn, a.btn'),
				(button) =>
					['btn-primary', 'btn-body'].filter((name) => button.classList.contains(name)).length,
			).filter((count) => count !== 1),
		).toStrictEqual([])
		await page.getByRole('tab', { name: 'Register', exact: true }).click()
		await waitForAnimations(stage)
		await waitForCondition('Register is reachable after the tab transition', () =>
			page.getByRole('button', { name: 'Register', exact: true }).elements().some(isReachable),
		)
		expect([...stage.querySelectorAll('.btn-primary')].filter(isReachable)).toHaveLength(1)
	})

	it('fills the sample through the Form, focuses Sign in, accepts the check, and signs out', async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
		await enterPage('Sign in')
		await page.getByRole('button', { name: 'Fill', exact: true }).click()
		expect(
			page
				.getByRole('tab', { name: 'Register', exact: true })
				.element()
				.getAttribute('aria-selected'),
		).toBe('false')
		expect(
			document.activeElement ===
				page.getByRole('button', { name: 'Sign in', exact: true }).element(),
		).toBe(true)
		await expect
			.element(page.getByRole('textbox', { name: 'Email (required)', exact: true }))
			.toHaveValue('dana@harborline.test')
		expect(
			page
				.getByRole('form', { name: 'Sign in', exact: true })
				.getByLabelText('Password (required)', { exact: true })
				.element()
				.getAttribute('type'),
		).toBe('password')
		expect(page.getByRole('button', { name: 'Sign out', exact: true }).elements().length).toBe(0)
		await page.getByRole('button', { name: 'Sign in', exact: true }).click()
		await waitForCondition(
			'the sample account is accepted',
			() => page.getByRole('button', { name: 'Sign out', exact: true }).elements().length === 1,
		)
		const welcome = requireValue(
			page.getByRole('button', { name: 'Sign out', exact: true }).element().previousElementSibling,
		)
		expect(readText(welcome)).toBe('Signed in as Dana Ortiz for this page session.')
		expect(
			page.getByRole('tablist', { name: 'Account access', exact: true }).elements(),
		).toHaveLength(0)
		expect(page.getByRole('form', { name: 'Sign in', exact: true }).elements().length).toBe(0)
		await page.getByRole('button', { name: 'Sign out', exact: true }).click()
		expect(
			page.getByRole('tablist', { name: 'Account access', exact: true }).elements(),
		).toHaveLength(1)
		expect(readPerception('Sign in status')).toBe('Signed out. Sign in again to continue.')
		expect(
			document.activeElement ===
				page.getByRole('textbox', { name: 'Email (required)', exact: true }).element(),
		).toBe(true)
	})

	it.each([390, 1280])(
		'separates the submit button from the other routes with an or rule in every copy and reads each pane height at %i px',
		async (width) => {
			await page.viewport(width, 844)
			await buildShowcase()
			await enterPage('Sign in')
			const stage = requireValue(document.querySelector<HTMLElement>('#sign-in'))
			const frame = requireValue(stage.querySelector<HTMLElement>('[data-workbench-frame]'))
			const content = requireValue(stage.querySelector<HTMLElement>('[data-sign-in-content]'))
			expect(stage.querySelector('[data-sign-in-sizer]')).toBeNull()
			for (const selector of ['[data-sign-in-form]', '[data-sign-in-create]']) {
				const footer = requireValue(stage.querySelector(`${selector} .card-footer`))
				const rule = requireValue(footer.children[1])
				const ways = requireValue(footer.children[2])
				expect([...rule.classList]).toStrictEqual(['d-flex', 'align-items-center', 'gap-3', 'my-3'])
				expect(rule.children).toHaveLength(3)
				expect(rule.children[0]?.localName).toBe('hr')
				expect(rule.children[0]?.hasAttribute('aria-hidden')).toBe(false)
				expect(rule.children[1]?.textContent).toBe('or')
				expect(rule.children[2]?.localName).toBe('hr')
				expect(rule.children[2]?.getAttribute('aria-hidden')).toBe('true')
				expect(ways.classList.contains('mt-2')).toBe(false)
			}
			expect(content.classList.contains('level')).toBe(true)
			const frames = [Math.round(frame.getBoundingClientRect().height)]
			const panes = [
				Math.round(
					requireValue(stage.querySelector('#sign-in-pane')).getBoundingClientRect().height,
				),
			]
			for (const way of ['Steps', 'Phone', 'Link', 'Forgot password?']) {
				await page.getByRole('button', { name: way, exact: true }).click()
				await waitForPaint()
				expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(width)
				await page.getByRole('button', { name: 'Back', exact: true }).click()
				await waitForPaint()
				frames.push(Math.round(frame.getBoundingClientRect().height))
				panes.push(
					Math.round(
						requireValue(stage.querySelector('#sign-in-pane')).getBoundingClientRect().height,
					),
				)
			}
			await page.getByRole('tab', { name: 'Register', exact: true }).click()
			await waitForAnimations(stage)
			await waitForCondition('Register is reachable after the tab transition', () =>
				page.getByRole('button', { name: 'Register', exact: true }).elements().some(isReachable),
			)
			frames.push(Math.round(frame.getBoundingClientRect().height))
			panes.push(
				Math.round(
					requireValue(stage.querySelector('#sign-in-create')).getBoundingClientRect().height,
				),
			)
			expect(new Set(frames).size, `frames ${frames.join()}`).toBe(1)
			expect(new Set(panes).size, `panes ${panes.join()}`).toBe(1)
			expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(width)
		},
		60_000,
	)

	it('keeps the caret and selection when revealing and hiding a Sign in password', async () => {
		await page.viewport(390, 844)
		await buildShowcase()
		await enterPage('Sign in')
		const input = requireValue(document.querySelector<HTMLInputElement>('#sign-in-password'))
		const reveal = page.getByRole('button', { name: 'Show password', exact: true })
		await page.elementLocator(input).fill('harbor-sample-2026')
		input.focus()
		input.setSelectionRange(3, 9, 'backward')
		await reveal.click()
		// The reveal shows the text and keeps the caret (pages-14).
		expect([
			input.type,
			input.selectionStart,
			input.selectionEnd,
			input.selectionDirection,
		]).toStrictEqual(['text', 3, 9, 'backward'])
		expect([input.spellcheck, input.autocapitalize]).toStrictEqual([false, 'none'])
		await reveal.click()
		expect([
			input.type,
			input.selectionStart,
			input.selectionEnd,
			input.selectionDirection,
		]).toStrictEqual(['password', 3, 9, 'backward'])
	})

	it('hides a revealed password after focus leaves and before a refused submission reads the form', async () => {
		await page.viewport(390, 844)
		await buildShowcase()
		await enterPage('Sign in')
		const input = requireValue(document.querySelector<HTMLInputElement>('#sign-in-password'))
		const reveal = page.getByRole('button', { name: 'Show password', exact: true })
		await page.elementLocator(input).fill('incorrect-password')
		await reveal.click()
		expect(input.type).toBe('text')
		// Submitting even a refused password hides the text immediately before form listeners read it (pages-16).
		await page.getByRole('button', { name: 'Sign in', exact: true }).click()
		expect(input.type).toBe('password')
		// Revealing and leaving focus hides the text after VeneerPassword's 5 s duration (pages-15).
		await reveal.click()
		expect(input.type).toBe('text')
		await page.getByRole('textbox', { name: 'Email (required)', exact: true }).click()
		await waitForCondition(
			'revealed password hides after blur duration',
			() => input.type === 'password',
			{
				budget: 8000,
			},
		)
		expect(reveal.element().getAttribute('aria-pressed')).toBe('false')
	}, 20_000)

	it('wraps every Sign in and Register password field in a password host with a reveal button and Caps Lock hint', async () => {
		await page.viewport(390, 844)
		await buildShowcase()
		await enterPage('Sign in')
		const stage = requireValue(document.querySelector<HTMLElement>('#sign-in'))
		const entries = readAccessPasswords(stage)
		expect(entries.map(({ id }) => id)).toStrictEqual([
			'sign-in-password',
			'sign-in-word-password',
			'sign-in-phone-password',
			'sign-in-locked-password',
			'sign-in-create-password',
			'sign-in-create-confirm',
			'sign-in-expired-password',
		])
		expect(entries).toStrictEqual(
			entries.map(({ id }) => ({
				id,
				type: 'password',
				host: true,
				reveal: true,
				caps: true,
			})),
		)
		const input = requireValue(stage.querySelector<HTMLInputElement>('#sign-in-password'))
		const hint = requireValue(
			input.closest('[data-vn-password]')?.querySelector<HTMLElement>('[data-vn-password-caps]'),
		)
		expect(hint.hidden).toBe(true)
		input.focus()
		input.dispatchEvent(
			new KeyboardEvent('keydown', { key: 'A', bubbles: true, modifierCapsLock: true }),
		)
		expect(hint.hidden).toBe(false)
		expect(readFieldDescription(input).ids).toContain(hint.id)
		input.dispatchEvent(
			new KeyboardEvent('keyup', { key: 'A', bubbles: true, modifierCapsLock: false }),
		)
		expect(hint.hidden).toBe(true)
	})

	it('updates Register length and match rules live while typing and speaks one refusal description per field', async () => {
		await page.viewport(390, 844)
		await buildShowcase()
		await enterPage('Sign in')
		await page.getByRole('tab', { name: 'Register', exact: true }).click()
		const submit = page.getByRole('button', { name: 'Register', exact: true })
		await waitForCondition('Register is reachable after the tab transition', () =>
			submit.elements().some(isReachable),
		)
		await waitForAnimations(document.body)
		const form = requireValue(document.querySelector<HTMLFormElement>('[data-sign-in-create]'))
		const password = requireValue(form.querySelector<HTMLInputElement>('#sign-in-create-password'))
		const confirm = requireValue(form.querySelector<HTMLInputElement>('#sign-in-create-confirm'))
		const lengthRule = requireValue(
			form.querySelector<HTMLElement>('[data-vn-password-rule="length"]'),
		)
		const matchRule = requireValue(
			form.querySelector<HTMLElement>('[data-vn-password-rule="match"]'),
		)
		expect(form.querySelector('#sign-in-create-password-help')).toBeNull()
		expect([password.minLength, lengthRule.classList.contains('is-valid')]).toStrictEqual([
			12,
			false,
		])
		expect(matchRule.getAttribute('data-vn-password-field')).toBe('sign-in-create-password')
		expect(matchRule.classList.contains('is-valid')).toBe(false)
		await page.elementLocator(password).fill('short-pass')
		expect(lengthRule.classList.contains('is-valid')).toBe(false)
		await submit.click()
		expect(readFieldDescription(password).texts).toStrictEqual(['Use at least 12 characters.'])
		expect(readFieldDescription(confirm).texts).toStrictEqual(['Enter a value for this field.'])
		await page.elementLocator(password).fill('harbor-valid-2026')
		expect(lengthRule.classList.contains('is-valid')).toBe(true)
		await page.elementLocator(confirm).fill('different-value-26')
		expect(matchRule.classList.contains('is-valid')).toBe(false)
		await submit.click()
		expect(readFieldDescription(confirm).texts).toStrictEqual(['Enter the same password again.'])
		await page.elementLocator(confirm).fill('harbor-valid-2026')
		expect(matchRule.classList.contains('is-valid')).toBe(true)
	})

	it('leaves room for a 24-character revealed password beside its reveal button at 320 px in each view', async () => {
		await page.viewport(320, 844)
		await buildShowcase()
		await enterPage('Sign in')
		const sample = 'harbor-line-24-chars-pwd'
		const stage = requireValue(document.querySelector<HTMLElement>('#sign-in'))
		const readings: Array<
			Readonly<{
				view: string
				fits: boolean
				clientWidth: number
				scrollWidth: number
				buttonWidth: number
				overflow: number
			}>
		> = []
		// Sign in view
		const signInInput = requireValue(stage.querySelector<HTMLInputElement>('#sign-in-password'))
		await page.elementLocator(signInInput).fill(sample)
		await page.getByRole('button', { name: 'Show password', exact: true }).click()
		const signInRoom = readPasswordRoom(signInInput)
		readings.push({
			view: 'sign-in',
			fits: signInRoom.fits,
			clientWidth: signInRoom.clientWidth,
			scrollWidth: signInRoom.scrollWidth,
			buttonWidth: signInRoom.buttonWidth,
			overflow: signInRoom.pageOverflow,
		})
		// Steps step 2 view
		await page.getByRole('button', { name: 'Steps', exact: true }).click()
		await page
			.getByRole('textbox', { name: 'Email (required)', exact: true })
			.fill('dana@harborline.test')
		await page.getByRole('button', { name: 'Continue', exact: true }).click()
		const wordInput = requireValue(stage.querySelector<HTMLInputElement>('#sign-in-word-password'))
		await page.elementLocator(wordInput).fill(sample)
		await page.getByRole('button', { name: 'Show password', exact: true }).click()
		const wordRoom = readPasswordRoom(wordInput)
		readings.push({
			view: 'steps',
			fits: wordRoom.fits,
			clientWidth: wordRoom.clientWidth,
			scrollWidth: wordRoom.scrollWidth,
			buttonWidth: wordRoom.buttonWidth,
			overflow: wordRoom.pageOverflow,
		})
		await page.getByRole('button', { name: 'Back', exact: true }).click()
		// Phone view
		await page.getByRole('button', { name: 'Phone', exact: true }).click()
		const phoneInput = requireValue(
			stage.querySelector<HTMLInputElement>('#sign-in-phone-password'),
		)
		await page.elementLocator(phoneInput).fill(sample)
		await page.getByRole('button', { name: 'Show password', exact: true }).click()
		const phoneRoom = readPasswordRoom(phoneInput)
		readings.push({
			view: 'phone',
			fits: phoneRoom.fits,
			clientWidth: phoneRoom.clientWidth,
			scrollWidth: phoneRoom.scrollWidth,
			buttonWidth: phoneRoom.buttonWidth,
			overflow: phoneRoom.pageOverflow,
		})
		await page.getByRole('button', { name: 'Back', exact: true }).click()
		// Register view
		await page.getByRole('tab', { name: 'Register', exact: true }).click()
		await waitForCondition('Register is reachable', () =>
			page.getByRole('button', { name: 'Register', exact: true }).elements().some(isReachable),
		)
		await waitForAnimations(stage)
		const createInput = requireValue(
			stage.querySelector<HTMLInputElement>('#sign-in-create-password'),
		)
		const confirmInput = requireValue(
			stage.querySelector<HTMLInputElement>('#sign-in-create-confirm'),
		)
		await page.elementLocator(createInput).fill(sample)
		await page.getByRole('button', { name: 'Show password', exact: true }).click()
		const createRoom = readPasswordRoom(createInput)
		readings.push({
			view: 'register-password',
			fits: createRoom.fits,
			clientWidth: createRoom.clientWidth,
			scrollWidth: createRoom.scrollWidth,
			buttonWidth: createRoom.buttonWidth,
			overflow: createRoom.pageOverflow,
		})
		await page.elementLocator(confirmInput).fill(sample)
		await page.getByRole('button', { name: 'Show confirmation', exact: true }).click()
		const confirmRoom = readPasswordRoom(confirmInput)
		readings.push({
			view: 'register-confirm',
			fits: confirmRoom.fits,
			clientWidth: confirmRoom.clientWidth,
			scrollWidth: confirmRoom.scrollWidth,
			buttonWidth: confirmRoom.buttonWidth,
			overflow: confirmRoom.pageOverflow,
		})
		await page.getByRole('tab', { name: 'Sign in', exact: true }).click()
		await waitForCondition('Sign in is reachable', () =>
			page.getByRole('button', { name: 'Sign in', exact: true }).elements().some(isReachable),
		)
		await waitForAnimations(stage)
		// Locked and Expired views
		await page.getByRole('button', { name: 'Fill', exact: true }).click()
		await page.getByRole('button', { name: 'Sign in', exact: true }).click()
		await expect.element(page.getByRole('button', { name: 'Lock', exact: true })).toBeVisible()
		await page.getByRole('button', { name: 'Lock', exact: true }).click()
		const lockedInput = requireValue(
			stage.querySelector<HTMLInputElement>('#sign-in-locked-password'),
		)
		await page.elementLocator(lockedInput).fill(sample)
		await page.getByRole('button', { name: 'Show password', exact: true }).click()
		const lockedRoom = readPasswordRoom(lockedInput)
		readings.push({
			view: 'locked',
			fits: lockedRoom.fits,
			clientWidth: lockedRoom.clientWidth,
			scrollWidth: lockedRoom.scrollWidth,
			buttonWidth: lockedRoom.buttonWidth,
			overflow: lockedRoom.pageOverflow,
		})
		await page.elementLocator(lockedInput).fill('harbor-sample-2026')
		await page.getByRole('button', { name: 'Unlock', exact: true }).click()
		await expect.element(page.getByRole('button', { name: 'Expire', exact: true })).toBeVisible()
		await page.getByRole('button', { name: 'Expire', exact: true }).click()
		const dialog = page.getByRole('dialog', { name: 'Session ended', exact: true })
		await expect.element(dialog).toBeVisible()
		await waitForAnimations(document.body)
		const expiredInput = requireValue(
			stage.querySelector<HTMLInputElement>('#sign-in-expired-password'),
		)
		await page.elementLocator(expiredInput).fill(sample)
		await dialog.getByRole('button', { name: 'Show password', exact: true }).click()
		const expiredRoom = readPasswordRoom(expiredInput)
		readings.push({
			view: 'expired',
			fits: expiredRoom.fits,
			clientWidth: expiredRoom.clientWidth,
			scrollWidth: expiredRoom.scrollWidth,
			buttonWidth: expiredRoom.buttonWidth,
			overflow: expiredRoom.pageOverflow,
		})
		expect(
			readings.map(({ view, fits, overflow, clientWidth, scrollWidth, buttonWidth }) => ({
				view,
				fits,
				overflow,
				usable: clientWidth >= 130 && scrollWidth > clientWidth && buttonWidth >= 40,
			})),
		).toStrictEqual([
			{ view: 'sign-in', fits: false, overflow: 0, usable: true },
			{ view: 'steps', fits: false, overflow: 0, usable: true },
			{ view: 'phone', fits: false, overflow: 0, usable: true },
			{ view: 'register-password', fits: false, overflow: 0, usable: true },
			{ view: 'register-confirm', fits: false, overflow: 0, usable: true },
			{ view: 'locked', fits: false, overflow: 0, usable: true },
			{ view: 'expired', fits: false, overflow: 0, usable: true },
		])
	}, 60_000)

	it('returns every password to hidden text across locked, ended, sign-out, link, change, and tab transitions', async () => {
		await page.viewport(390, 844)
		await buildShowcase()
		await enterPage('Sign in')
		const stage = requireValue(document.querySelector<HTMLElement>('#sign-in'))
		const signInInput = requireValue(stage.querySelector<HTMLInputElement>('#sign-in-password'))
		// Each way out of a view hides its password (pages-17).
		// Link from another view (leaving to Article and returning)
		await page.elementLocator(signInInput).fill('harbor-sample-2026')
		await page.getByRole('button', { name: 'Show password', exact: true }).click()
		expect(signInInput.type).toBe('text')
		await enterPage('Article')
		await enterPage('Sign in')
		expect(signInInput.type).toBe('password')
		// Steps -> reveal -> Change (--previous)
		await page.getByRole('button', { name: 'Steps', exact: true }).click()
		await page
			.getByRole('textbox', { name: 'Email (required)', exact: true })
			.fill('dana@harborline.test')
		await page.getByRole('button', { name: 'Continue', exact: true }).click()
		const wordInput = requireValue(stage.querySelector<HTMLInputElement>('#sign-in-word-password'))
		await page.elementLocator(wordInput).fill('harbor-sample-2026')
		await page.getByRole('button', { name: 'Show password', exact: true }).click()
		expect(wordInput.type).toBe('text')
		await page.getByRole('button', { name: 'Change', exact: true }).click()
		expect(wordInput.type).toBe('password')
		// Steps -> reveal -> Back
		await page.getByRole('button', { name: 'Continue', exact: true }).click()
		await page.getByRole('button', { name: 'Show password', exact: true }).click()
		expect(wordInput.type).toBe('text')
		await page.getByRole('button', { name: 'Back', exact: true }).click()
		expect(wordInput.type).toBe('password')
		// Register -> reveal -> switch to Sign in tab
		await page.getByRole('tab', { name: 'Register', exact: true }).click()
		await waitForCondition('Register is reachable', () =>
			page.getByRole('button', { name: 'Register', exact: true }).elements().some(isReachable),
		)
		await waitForAnimations(stage)
		const createInput = requireValue(
			stage.querySelector<HTMLInputElement>('#sign-in-create-password'),
		)
		await page.elementLocator(createInput).fill('harbor-valid-2026')
		await page.getByRole('button', { name: 'Show password', exact: true }).click()
		expect(createInput.type).toBe('text')
		await page.getByRole('tab', { name: 'Sign in', exact: true }).click()
		await waitForCondition('Sign in is reachable', () =>
			page.getByRole('button', { name: 'Sign in', exact: true }).elements().some(isReachable),
		)
		await waitForAnimations(stage)
		expect(createInput.type).toBe('password')
		// Locked account -> reveal -> Sign out
		await page.getByRole('button', { name: 'Fill', exact: true }).click()
		await page.getByRole('button', { name: 'Sign in', exact: true }).click()
		await expect.element(page.getByRole('button', { name: 'Lock', exact: true })).toBeVisible()
		await page.getByRole('button', { name: 'Lock', exact: true }).click()
		const lockedInput = requireValue(
			stage.querySelector<HTMLInputElement>('#sign-in-locked-password'),
		)
		await page.elementLocator(lockedInput).fill('harbor-sample-2026')
		await page.getByRole('button', { name: 'Show password', exact: true }).click()
		expect(lockedInput.type).toBe('text')
		await page.getByRole('button', { name: 'Sign out', exact: true }).click()
		expect(lockedInput.type).toBe('password')
		// Ended session -> reveal -> Sign out
		await page.getByRole('button', { name: 'Fill', exact: true }).click()
		await page.getByRole('button', { name: 'Sign in', exact: true }).click()
		await expect.element(page.getByRole('button', { name: 'Expire', exact: true })).toBeVisible()
		await page.getByRole('button', { name: 'Expire', exact: true }).click()
		const dialog = page.getByRole('dialog', { name: 'Session ended', exact: true })
		await expect.element(dialog).toBeVisible()
		await waitForAnimations(document.body)
		const expiredInput = requireValue(
			stage.querySelector<HTMLInputElement>('#sign-in-expired-password'),
		)
		await page.elementLocator(expiredInput).fill('harbor-sample-2026')
		await dialog.getByRole('button', { name: 'Show password', exact: true }).click()
		expect(expiredInput.type).toBe('text')
		await dialog.getByRole('button', { name: 'Sign out', exact: true }).click()
		await waitForCondition('expired dialog closes', () => dialog.elements().length === 0)
		expect(expiredInput.type).toBe('password')
	}, 60_000)
})

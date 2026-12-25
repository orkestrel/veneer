import { requireValue, waitForCondition } from '@orkestrel/test'
import {
	isReachable,
	pressKeys,
	readClasses,
	readPerception,
	readStyle,
	readText,
	waitForAnimations,
} from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { collectNames } from '../../../app/browser/helpers.js'
import { ICONS } from '../../../app/browser/templates.js'
import { buildShowcase, enterPage, readLabelFindings, resetShowcase } from '../../setupBrowser.js'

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

describe('Access', () => {
	afterEach(() => resetShowcase(VIEWPORT))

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
				expect(region.getByRole('link').elements().map(readText)).toContain(
					`${field.replace(' (required)', '')}: Enter a valid email address.`,
				)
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
			readText(
				requireValue(form.element().querySelector('[data-sign-in-create-feedback="confirm"]')),
			),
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
					['[data-sign-in-feedback="email"]', '[for="sign-in-password"]'],
					['[data-sign-in-feedback="password"]', '[data-bs-target="#sign-in-forgot"]'],
				],
				messages: ['Enter a value for this field.', 'Enter a value for this field.'],
			},
			{
				action: 'Register',
				pairs: [
					['[data-sign-in-create-feedback="name"]', '[for="sign-in-create-email"]'],
					['[data-sign-in-create-feedback="email"]', '[for="sign-in-create-password"]'],
					['[data-sign-in-create-feedback="password"]', '[for="sign-in-create-confirm"]'],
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

	it.each([390, 1280])(
		'draws the testimonial initials in an avatar whose font-size class makes a 50 px circle at %i px',
		async (width) => {
			await page.viewport(width, 844)
			await buildShowcase()
			await enterPage('Sign in')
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
		await buildShowcase()
		await enterPage('Sign in')
		const stage = requireValue(document.querySelector<HTMLElement>('#sign-in'))
		const cards = Array.from(stage.querySelectorAll<HTMLElement>('.card'))
		expect(cards).toHaveLength(1)
		const card = requireValue(cards[0])
		expect(card.classList.contains('shadow-sm')).toBe(true)
		expect(card.closest('.bg-page')).not.toBeNull()
		for (const [name, action] of [
			['data-sign-in-form', 'Sign in'],
			['data-sign-in-create', 'Register'],
		] as const) {
			const form = requireValue(card.querySelector<HTMLFormElement>(`form[${name}]`))
			const footer = requireValue(form.lastElementChild)
			expect(footer.classList.contains('card-footer')).toBe(true)
			expect(Array.from(footer.querySelectorAll('button'), readText)).toStrictEqual([action])
		}
		const label = page.getByRole('heading', { name: 'Account access', exact: true }).element()
		expect(
			['small', 'text-uppercase', 'fw-semibold', 'font-monospace', 'text-body-secondary'].filter(
				(name) => !label.classList.contains(name),
			),
		).toStrictEqual([])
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
			heights.push(frame.getBoundingClientRect().height)
			tops.push(submit.element().getBoundingClientRect().top + scrollY)
			await fill.click()
			await password.fill('incorrect-password')
			await submit.click()
			await expect.element(refused).toBeVisible()
			expect(summary.elements()).toHaveLength(0)
			heights.push(frame.getBoundingClientRect().height)
			tops.push(submit.element().getBoundingClientRect().top + scrollY)
			// An empty submission after the refused check puts the summary in the refusal's place.
			await password.fill('')
			await submit.click()
			expect([summary.elements().length, refused.elements().length]).toStrictEqual([1, 0])
			await fill.click()
			await submit.click()
			await expect
				.element(page.getByRole('button', { name: 'Sign out', exact: true }))
				.toBeVisible()
			heights.push(frame.getBoundingClientRect().height)
			await page.getByRole('button', { name: 'Sign out', exact: true }).click()
			heights.push(frame.getBoundingClientRect().height)
			tops.push(submit.element().getBoundingClientRect().top + scrollY)
			await page.getByRole('tab', { name: 'Register', exact: true }).click()
			await waitForAnimations(document.body)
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
		const glyphs = Array.from(strip.querySelectorAll<HTMLElement>('[data-sign-in-tone]'))
		expect(glyphs.every((glyph) => glyph.getAttribute('aria-hidden') === 'true')).toBe(true)
		for (const { presses, tone, sentence } of [
			{ presses: [], tone: 'secondary', sentence: 'Not signed in.' },
			{
				presses: ['Fill', 'Sign in'],
				tone: 'success',
				sentence: 'Signed in.',
			},
			{
				presses: ['Sign out'],
				tone: 'secondary',
				sentence: 'Signed out. Sign in again to continue.',
			},
		]) {
			for (const name of presses) await page.getByRole('button', { name, exact: true }).click()
			await waitForCondition(sentence, () => readPerception('Sign in status') === sentence)
			expect(
				glyphs.filter((glyph) => glyph.checkVisibility()).map((glyph) => glyph.dataset.signInTone),
			).toStrictEqual([tone])
			expect(strip.className.match(/\b(?:bg|text)-\w+-(?:subtle|emphasis)\b/gu)).toStrictEqual([
				`bg-${tone}-subtle`,
				`text-${tone}-emphasis`,
			])
		}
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
		expect(pressed.getAttribute('aria-disabled')).toBe('true')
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
		await email.fill('not-an-email')
		await page.getByRole('button', { name: 'Sign in', exact: true }).click()
		const summary = page.getByRole('region', { name: 'Check your sign-in', exact: true })
		expect(summary.getByRole('link').elements().map(readText)).toEqual([
			'Email: Enter a valid email address.',
			'Password: Enter a value for this field.',
		])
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
		expect(password.element()).toHaveProperty('type', 'password')
		await page.getByRole('button', { name: 'Sign in', exact: true }).click()
		await expect.element(page.getByRole('button', { name: 'Sign out', exact: true })).toBeVisible()
	})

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
})

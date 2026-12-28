import { requireValue, waitForCondition } from '@orkestrel/test'
import {
	pressKeys,
	readAccessibilityNode,
	readClasses,
	readColorContrast,
	readRing,
	readStyle,
	render,
} from '@orkestrel/test/browser'
import { VENEER_PASSWORD_EVENTS } from '@src/browser'
import { CLASS_NAMES } from '@src/core'
import { Passwords, collectNames } from '@app/browser'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { PACK_STORAGE } from '../../../../app/browser/constants.js'
import passwordFields from '../../../../app/browser/sections/password-fields.html?raw'
import {
	readPaintedContrast,
	applyPack,
	applyTheme,
	buildShowcase,
	enterShowcaseRegion,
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
	'New password with rules',
	'Password with a confirm field',
	'Sign-in password',
	'Password beside a passkey',
	'Password attributes',
	'Options and members',
	'Classes and states',
	'Command and event',
] as const
const SECRET = 'Freight-Lane-42'
// The hint has no box while it hides, and a spoken word changes its own width alone.
const HELD =
	'.card-body, .card-body :not([data-vn-password-caps], [data-vn-password-caps] *, [data-form-feedback], .visually-hidden, use), figcaption'

describe('Passwords', () => {
	describe.each(LOOKS)('specimens in the %s pack and %s mode', (_pack, mode, packed) => {
		// One mount serves every case of a look, so each case drives its own figure.
		beforeAll(async () => {
			await page.viewport(1280, 844)
			await buildShowcase()
			await applyPack(packed)
			await applyTheme(mode)
			await enterShowcaseRegion('Password fields')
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
			'keeps %s inside its frame with a gap between its blocks at 390 px and 1280 px, and its text over 4.5:1',
			async (title) => {
				const root = document.documentElement
				const figure = resolveSpecimen(title)
				const body = requireValue(figure.querySelector('.card-body'))
				for (const width of [390, 1280]) {
					await page.viewport(width, 844)
					await waitForPaint()
					expect(root.scrollWidth).toBe(root.clientWidth)
					const edge = body.getBoundingClientRect().right
					// A spoken word is clipped to one pixel, and its line box runs past the clip.
					const spoken = [...body.querySelectorAll('.visually-hidden')]
						.flatMap(readLineBoxes)
						.map(({ x, y }) => `${x} ${y}`)
					expect(
						readLineBoxes(body).filter(
							({ right, x, y }) => right > edge && !spoken.includes(`${x} ${y}`),
						),
					).toStrictEqual([])
					// The gutters of a row stand inside its columns, and the parts of an input group meet.
					const blocks = [...body.querySelectorAll('*')].filter(
						(block) => block.checkVisibility() && !block.matches('.row, .input-group'),
					)
					expect(blocks.length).toBeGreaterThan(0)
					expect(
						blocks
							.map((block) =>
								[...block.children]
									.filter(
										(child) =>
											child.checkVisibility({ visibilityProperty: true }) &&
											!child.matches('.visually-hidden'),
									)
									.map((child) => child.getBoundingClientRect()),
							)
							.flatMap((boxes) =>
								boxes.slice(1).map((box, index) => {
									const last = requireValue(boxes[index])
									return Math.max(box.top - last.bottom, box.left - last.right)
								}),
							)
							.filter((space) => space < 4),
					).toStrictEqual([])
				}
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
			},
			60_000,
		)

		it('paints a met rule apart from an unmet one in its glyph, its tint, and its word, reads both and the hint, and holds every box at 390 px and 1280 px', async () => {
			const figure = resolveSpecimen('New password with rules')
			const input = requireValue(figure.querySelector<HTMLInputElement>('[name="password"]'))
			const button = requireValue(figure.querySelector('button'))
			const hint = requireValue(figure.querySelector<HTMLElement>('[data-vn-password-caps]'))
			const rules = [...figure.querySelectorAll<HTMLElement>('.form-rule')]
			const held = [...figure.querySelectorAll(HELD)]
			expect(held.length).toBeGreaterThan(20)
			for (const width of [390, 1280]) {
				await page.viewport(width, 844)
				await waitForPaint()
				input.focus()
				input.select()
				await pressKeys('{Backspace}')
				const rest = readOffsetBoxes(held, figure)
				const looks = [rules.map((rule) => readStyle(rule, 'background-color'))]
				const glyphs = [rules.map((rule) => readStyle(rule, 'mask-image', '::before'))]
				await pressKeys(SECRET)
				button.click()
				input.dispatchEvent(new KeyboardEvent('keydown', { key: 'F', modifierCapsLock: true }))
				await waitForPaint()
				expect([input.type, hint.checkVisibility()]).toStrictEqual(['text', true])
				looks.push(rules.map((rule) => readStyle(rule, 'background-color')))
				glyphs.push(rules.map((rule) => readStyle(rule, 'mask-image', '::before')))
				for (const readings of [looks, glyphs]) expect(new Set(readings.flat()).size).toBe(2)
				expect(readOffsetBoxes(held, figure)).toStrictEqual(rest)
				for (const text of [...rules, hint]) {
					expect(readPaintedContrast(text)).toBeGreaterThanOrEqual(4.5)
					expect(readColorContrast(text, readStyle(text, 'color'))).toBeGreaterThanOrEqual(4.5)
				}
				expect(
					rules.map((rule) => rule.querySelector('[data-vn-password-word]')?.textContent),
				).toStrictEqual(Array.from({ length: 6 }, () => 'Met'))
				button.click()
				input.dispatchEvent(new KeyboardEvent('keyup', { key: 'F', modifierCapsLock: false }))
				await waitForPaint()
				expect(readOffsetBoxes(held, figure)).toStrictEqual(rest)
			}
		}, 60_000)

		it('gives every field and button a target of 44 px or more on a phone, and rings the one in focus', () => {
			const controls = SPECIMENS.slice(0, 4).flatMap((title) => [
				...resolveSpecimen(title).querySelectorAll<HTMLElement>('.card-body :is(input, button)'),
			])
			expect(controls).toHaveLength(15)
			for (const control of controls) {
				const box = control.getBoundingClientRect()
				expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44)
				control.focus({ focusVisible: true })
				expect(readRing(control)).toBeDefined()
			}
		})

		it('paints the refused, the answered, and the resting line of a form apart, reads each, and holds every box', async () => {
			for (const title of ['Password with a confirm field', 'Sign-in password'] as const) {
				const figure = resolveSpecimen(title)
				const form = requireValue(figure.querySelector('form'))
				const line = requireValue(figure.querySelector<HTMLElement>('[data-vn-tone]'))
				const inputs = [...figure.querySelectorAll<HTMLInputElement>('[data-vn-password] input')]
				const held = [...figure.querySelectorAll(HELD)]
				const rest = readOffsetBoxes(held, figure)
				const tints = [readStyle(line, 'background-color')]
				for (const value of ['', SECRET]) {
					for (const input of inputs) {
						input.value = value
						input.dispatchEvent(new InputEvent('input', { bubbles: true }))
					}
					form.requestSubmit()
					await waitForPaint()
					tints.push(readStyle(line, 'background-color'))
					expect(readPaintedContrast(requireValue(line.children[1]))).toBeGreaterThanOrEqual(4.5)
					expect(readMarkContrast(requireValue(line.children[0]))).toBeGreaterThanOrEqual(3)
					expect(readOffsetBoxes(held, figure)).toStrictEqual(rest)
				}
				expect(new Set(tints).size).toBe(3)
			}
		}, 60_000)
	})

	// A case that reads behavior alone runs in one look.
	describe('behavior', () => {
		beforeAll(async () => {
			await page.viewport(1280, 844)
			await buildShowcase()
			await enterShowcaseRegion('Password fields')
		}, 120_000)

		afterAll(async () => {
			await resetShowcase(VIEWPORT)
		})

		it('ticks the rules while a person types, says each count one time, and names the rules, their states, and the count to a screen reader', async () => {
			const figure = resolveSpecimen('New password with rules')
			const input = requireValue(figure.querySelector<HTMLInputElement>('[name="password"]'))
			const meter = requireValue(figure.querySelector('meter'))
			const level = requireValue(figure.querySelector('[role="status"]'))
			const spoken: string[] = []
			const observer = new MutationObserver(() => spoken.push(level.textContent))
			observer.observe(level, { childList: true, characterData: true, subtree: true })
			try {
				expect(level.textContent).toBe('0 of 6 rules met')
				await userEvent.click(input)
				await pressKeys(SECRET)
				expect(spoken).toStrictEqual([
					'2 of 6 rules met',
					'3 of 6 rules met',
					'4 of 6 rules met',
					'5 of 6 rules met',
					'6 of 6 rules met',
				])
				expect([meter.value, meter.max, meter.ariaValueText]).toStrictEqual([
					6,
					6,
					'6 of 6 rules met',
				])
				await expect
					.element(input)
					.toHaveAccessibleDescription(
						[
							'12 characters or more',
							'A lower-case letter',
							'An upper-case letter',
							'A digit',
							'A symbol',
							'Not the account name',
						]
							.map((rule) => `${rule} Met`)
							.join(' '),
					)
				await pressKeys('{Backspace}{Backspace}')
				expect(level.textContent).toBe('5 of 6 rules met')
			} finally {
				observer.disconnect()
			}
		}, 60_000)

		it('compares with the account name while a person changes it', async () => {
			const figure = resolveSpecimen('New password with rules')
			const [account, input] = figure.querySelectorAll('input')
			const rule = requireValue(figure.querySelector('[data-vn-password-rule="differ"]'))
			requireValue(input).focus()
			requireValue(input).select()
			await pressKeys('Dana.Keller')
			expect(rule.classList.contains('is-valid')).toBe(false)
			requireValue(account).focus()
			await pressKeys('{End}{Backspace}')
			expect(rule.classList.contains('is-valid')).toBe(true)
			await pressKeys('r')
			expect(rule.classList.contains('is-valid')).toBe(false)
		})

		it('shows and hides the text from its button, keeps its name and the caret, turns the eye, and hides the text 5 s after the focus leaves', async () => {
			const figure = resolveSpecimen('Sign-in password')
			const input = requireValue(figure.querySelector<HTMLInputElement>('[name="password"]'))
			const button = requireValue(figure.querySelector<HTMLElement>('[command]'))
			const panes = [...button.querySelectorAll('.tab-pane')]
			expect(panes.map((pane) => readStyle(pane, 'visibility'))).toStrictEqual([
				'visible',
				'hidden',
			])
			input.focus()
			await pressKeys(SECRET)
			input.setSelectionRange(4, 4)
			for (const [type, glyph, states] of [
				['text', 'eye-slash', ['hidden', 'visible']],
				['password', 'eye', ['visible', 'hidden']],
				['text', 'eye-slash', ['hidden', 'visible']],
			] as const) {
				button.click()
				expect([input.type, input.selectionStart, button.ariaPressed]).toStrictEqual([
					type,
					4,
					String(type === 'text'),
				])
				expect(panes.map((pane) => readStyle(pane, 'visibility'))).toStrictEqual([...states])
				expect(
					panes
						.find((pane) => readStyle(pane, 'visibility') === 'visible')
						?.querySelector('use')
						?.getAttribute('href'),
				).toBe(`#password-fields-glyph-${glyph}`)
				expect((await readAccessibilityNode(button)).name).toBe('Show password')
			}
			const start = performance.now()
			button.focus()
			await waitForCondition('the text hides', () => input.type === 'password', { budget: 8000 })
			expect(performance.now() - start).toBeGreaterThan(4900)
			expect(panes.map((pane) => readStyle(pane, 'visibility'))).toStrictEqual([
				'visible',
				'hidden',
			])
		}, 60_000)

		it('refuses an empty field, names the first unmet rule and moves the focus to its field, and answers a complete form with its text hidden', async () => {
			for (const [title, steps] of [
				[
					'Sign-in password',
					[
						[[''], 0, 'Enter your password.', '1 field needs attention.', 'danger'],
						[['freight'], undefined, '', 'This sample sends nothing.', 'success'],
					],
				],
				[
					'Password with a confirm field',
					[
						[['', ''], 0, 'Enter 12 characters or more.', '2 fields need attention.', 'danger'],
						[
							[SECRET, 'freight'],
							1,
							'Enter the new password again.',
							'1 field needs attention.',
							'danger',
						],
						[[SECRET, SECRET], undefined, '', 'Rules met. This sample saves nothing.', 'success'],
					],
				],
			] as const) {
				const figure = resolveSpecimen(title)
				const line = requireValue(figure.querySelector<HTMLElement>('[data-vn-tone]'))
				const save = requireValue(figure.querySelector<HTMLElement>('[type="submit"]'))
				const inputs = [...figure.querySelectorAll<HTMLInputElement>('[data-vn-password] input')]
				for (const [values, target, feedback, text, tone] of steps) {
					for (const [index, input] of inputs.entries()) {
						input.value = values[index] ?? ''
						input.dispatchEvent(new InputEvent('input', { bubbles: true }))
					}
					figure.querySelector<HTMLElement>('[command]')?.click()
					save.focus()
					await pressKeys('{Enter}')
					expect([line.innerText.trim(), line.dataset.vnTone]).toStrictEqual([text, tone])
					expect(inputs.map((input) => input.type)).toStrictEqual(inputs.map(() => 'password'))
					expect(document.activeElement).toBe(target === undefined ? save : inputs[target])
					const host =
						target === undefined
							? undefined
							: figure.querySelector<HTMLElement>(
									`[data-vn-feedback="${requireValue(inputs[target]).name}"]`,
								)
					expect(host?.innerText.trim() ?? '').toBe(feedback)
					expect(
						target === undefined ? null : requireValue(inputs[target]).getAttribute('aria-invalid'),
					).toBe(target === undefined ? null : 'true')
				}
				requireValue(inputs[0]).focus()
				await pressKeys('h')
				expect(line.dataset.vnTone).toBe('secondary')
			}
		}, 60_000)

		it('offers the passkey beside the field as stock markup, and says that the sample holds none', async () => {
			const figure = resolveSpecimen('Password beside a passkey')
			const input = requireValue(figure.querySelector('input'))
			const button = requireValue(figure.querySelector<HTMLElement>('[data-passwords-passkey]'))
			expect(input.autocomplete).toBe('current-password webauthn')
			expect(button.offsetTop).toBe(input.closest<HTMLElement>('.input-group')?.offsetTop)
			expect((await readAccessibilityNode(button)).name).toBe('Passkey')
			await userEvent.click(button)
			expect(figure.querySelector('[role="status"]')?.textContent).toBe(
				'This sample holds no passkey.',
			)
		})

		it('holds the typed text in no attribute, status, or event detail of the section while each specimen runs', async () => {
			const host = requireValue(document.querySelector<HTMLElement>('[data-passwords]'))
			const details: string[] = []
			host.addEventListener(VENEER_PASSWORD_EVENTS.state, (event) =>
				details.push(JSON.stringify(event instanceof CustomEvent ? event.detail : {})),
			)
			const inputs = [...host.querySelectorAll<HTMLInputElement>('[data-vn-password] input')]
			expect(inputs).toHaveLength(5)
			for (const input of inputs) {
				input.focus()
				input.select()
				await pressKeys(SECRET)
				input.closest('[data-vn-password]')?.querySelector<HTMLElement>('[command]')?.click()
				await pressKeys('{Enter}')
			}
			expect(details.length).toBeGreaterThan(5)
			for (const text of [host.outerHTML, host.innerText, ...details])
				expect(text).not.toContain(SECRET)
			expect(inputs.every((input) => input.value === SECRET)).toBe(true)
		}, 60_000)
	})

	it('carries no style attribute and only registry classes', () => {
		const host = document.createElement('div')
		host.innerHTML = passwordFields
		const registry = new Set<string>(collectNames(CLASS_NAMES))
		expect(host.querySelectorAll('.form-rule')).toHaveLength(8)
		expect(host.querySelectorAll('[style]')).toHaveLength(0)
		expect([...readClasses(host)].filter((name) => !registry.has(name))).toStrictEqual([])
	})

	it('restores its markup on destroy and answers no press or submission after it', () => {
		const fixture = render(passwordFields)
		const host = requireValue(fixture.querySelector<HTMLElement>('[data-passwords]'))
		const before = host.innerHTML
		const passwords = new Passwords(host)
		try {
			expect([passwords.element, passwords.destroyed]).toStrictEqual([host, false])
			const passkey = requireValue(host.querySelector<HTMLElement>('[data-passwords-passkey]'))
			const line = requireValue(passkey.closest('form')?.querySelector('[role="status"]'))
			passkey.click()
			expect(line.textContent).toBe('This sample holds no passkey.')
			passwords.destroy()
			passwords.destroy()
			expect(passwords.destroyed).toBe(true)
			expect(host.querySelectorAll('[data-form-feedback]')).toHaveLength(0)
			expect(
				[...host.querySelectorAll('[data-vn-feedback="password"]')].map((node) =>
					node.textContent.trim(),
				),
			).toStrictEqual(['', 'Enter your password.', 'Enter your password.'])
			line.textContent = 'Session locked.'
			line.closest<HTMLElement>('[data-vn-tone]')?.setAttribute('data-vn-tone', 'secondary')
			expect(host.innerHTML).toBe(before)
			passkey.click()
			expect(line.textContent).toBe('Session locked.')
		} finally {
			passwords.destroy()
			fixture.remove()
		}
	})
})

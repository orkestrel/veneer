import type { VeneerPasswordEventMap } from '@src/browser'
import { attempt } from '@orkestrel/contract'
import {
	VENEER_PASSWORD_EVENTS,
	VeneerPassword,
	VeneerRegistry,
	createBootstrapModal,
	createVeneerForm,
	createVeneerPassword,
	createVeneerPasswordPlugin,
} from '@src/browser'
import { createRecorder, requireValue, waitForCondition, waitForDelay } from '@orkestrel/test'
import { pressKeys, readAccessibilityNode, render } from '@orkestrel/test/browser'
import { describe, expect, it } from 'vitest'
import { userEvent } from 'vitest/browser'

// Every part the engine writes, with the account name that one rule compares.
const FIXTURE = `
	<form id="password-form">
		<label for="password-account">Account name</label>
		<input id="password-account" name="account" value="dana.keller">
		<div id="password-host" data-vn-password>
			<label for="password-new">New password</label>
			<span id="password-caps" data-vn-password-caps hidden>Caps Lock is on</span>
			<input id="password-new" name="password" type="password" minlength="12" aria-describedby="password-rules">
			<button type="button" commandfor="password-host" command="--reveal" aria-controls="password-new" aria-label="Show password">Show</button>
			<meter min="0" max="1" value="1" aria-label="Rules met" data-vn-password-meter></meter>
			<span role="status" data-vn-password-level>Author text</span>
			<ul id="password-rules">
				<li class="form-rule" data-vn-password-rule="length" data-vn-password-required>12 characters or more <span class="visually-hidden" data-vn-password-word></span></li>
				<li class="form-rule" data-vn-password-rule="lower">A lower-case letter <span class="visually-hidden" data-vn-password-word></span></li>
				<li class="form-rule" data-vn-password-rule="upper">An upper-case letter <span class="visually-hidden" data-vn-password-word></span></li>
				<li class="form-rule" data-vn-password-rule="digit">A digit <span class="visually-hidden" data-vn-password-word></span></li>
				<li class="form-rule" data-vn-password-rule="symbol">A symbol <span class="visually-hidden" data-vn-password-word></span></li>
				<li class="form-rule" data-vn-password-rule="differ" data-vn-password-field="password-account" data-vn-password-required>Not the account name <span class="visually-hidden" data-vn-password-word></span></li>
			</ul>
		</div>
		<button type="submit">Save</button>
	</form>
`
const SECRET = 'Freight-Lane-42'

describe('VeneerPassword', () => {
	it('exposes the hold that teardown releases, and keeps it after destruction', () => {
		const root = render(FIXTURE)
		const host = requireValue(root.querySelector<HTMLElement>('#password-host'))
		const password = createVeneerPassword(host)
		const { hold } = password
		const meter = requireValue(root.querySelector('meter'))
		const rule = requireValue(root.querySelector('[data-vn-password-rule="lower"]'))
		try {
			password.input.value = 'freight'
			password.input.dispatchEvent(new InputEvent('input', { bubbles: true }))
			expect([meter.max, rule.className]).toStrictEqual([6, 'form-rule is-valid'])
			hold.attributes.acquire(host, 'data-export-proof')
			host.setAttribute('data-export-proof', 'held')
			password.destroy()
			expect(password.hold).toBe(hold)
			expect(host.hasAttribute('data-export-proof')).toBe(false)
			expect([meter.max, rule.className]).toStrictEqual([1, 'form-rule'])
		} finally {
			password.destroy()
			root.remove()
		}
	})

	it('ticks each rule while a person types, counts the met rules in the meter and the level, and reports each change of the count one time', async () => {
		const root = render(FIXTURE)
		const host = requireValue(root.querySelector<HTMLElement>('#password-host'))
		const input = requireValue(root.querySelector<HTMLInputElement>('#password-new'))
		const meter = requireValue(root.querySelector('meter'))
		const level = requireValue(root.querySelector('[data-vn-password-level]'))
		const rules = [...root.querySelectorAll<HTMLElement>('[data-vn-password-rule]')]
		const states = createRecorder<readonly [VeneerPasswordEventMap['state']]>()
		const password = createVeneerPassword(host, { on: { state: states.handler } })
		try {
			expect([password.element, password.input, password.destroyed]).toStrictEqual([
				host,
				input,
				false,
			])
			expect(password.state).toStrictEqual({
				revealed: false,
				caps: false,
				level: 0,
				total: 6,
				valid: false,
			})
			expect(states.count).toBe(0)
			input.focus()
			for (const [keys, met] of [
				['f', ['lower', 'differ']],
				['r', ['lower', 'differ']],
				['L', ['lower', 'upper', 'differ']],
				['-', ['lower', 'upper', 'symbol', 'differ']],
				['4', ['lower', 'upper', 'digit', 'symbol', 'differ']],
				['2030405', ['length', 'lower', 'upper', 'digit', 'symbol', 'differ']],
				['{Backspace}', ['lower', 'upper', 'digit', 'symbol', 'differ']],
			] as const) {
				await pressKeys(keys)
				const ticked = rules.filter((rule) => rule.classList.contains('is-valid'))
				expect(ticked.map((rule) => rule.getAttribute('data-vn-password-rule'))).toStrictEqual(met)
				expect(
					rules.map((rule) => rule.querySelector('[data-vn-password-word]')?.textContent),
				).toStrictEqual(rules.map((rule) => (ticked.includes(rule) ? 'Met' : 'Not met')))
				expect([meter.max, meter.value, level.textContent]).toStrictEqual([
					6,
					met.length,
					`${met.length} of 6 rules met`,
				])
				expect(password.state.level).toBe(met.length)
			}
			expect(states.calls.map(([{ detail }]) => detail.level)).toStrictEqual([2, 3, 4, 5, 6, 5])
			expect(states.calls.map(([{ cancelable, bubbles }]) => [cancelable, bubbles])).toStrictEqual(
				Array.from({ length: 6 }, () => [false, true]),
			)
			const node = await readAccessibilityNode(meter)
			expect([node.role, node.name, meter.ariaValueText]).toStrictEqual([
				'meter',
				'Rules met',
				'5 of 6 rules met',
			])
		} finally {
			password.destroy()
			root.remove()
		}
	})

	it('reports the text in view, Caps Lock, the count, and the validity, each at its change alone', () => {
		const root = render(FIXTURE)
		const host = requireValue(root.querySelector<HTMLElement>('#password-host'))
		// The state holds Caps Lock on a host that has no part for it.
		requireValue(root.querySelector('[data-vn-password-caps]')).remove()
		const states = createRecorder<readonly [VeneerPasswordEventMap['state']]>()
		const password = createVeneerPassword(host, { on: { state: states.handler } })
		const { input } = password
		const rest = { revealed: false, caps: false, level: 0, total: 6, valid: false }
		try {
			password.reveal()
			input.dispatchEvent(new KeyboardEvent('keydown', { key: 'F', modifierCapsLock: true }))
			// The second and the third text meet three rules each, and the second alone meets the required ones.
			for (const value of ['f', 'freightlanes', 'fL', 'fR']) {
				input.value = value
				input.dispatchEvent(new InputEvent('input', { bubbles: true }))
			}
			expect(password.state).toStrictEqual({ ...rest, revealed: true, caps: true, level: 3 })
			expect(states.calls.map(([{ detail }]) => detail)).toStrictEqual([
				{ ...rest, revealed: true },
				{ ...rest, revealed: true, caps: true },
				{ ...rest, revealed: true, caps: true, level: 2 },
				{ ...rest, revealed: true, caps: true, level: 3, valid: true },
				{ ...rest, revealed: true, caps: true, level: 3 },
			])
			input.dispatchEvent(new FocusEvent('blur'))
			expect(password.state).toStrictEqual({ ...rest, revealed: true, level: 3 })
		} finally {
			password.destroy()
			root.remove()
		}
	})

	it('refuses an option it does not take and a value of another form with PASSWORD_OPTIONS', () => {
		const root = render(FIXTURE)
		const host = requireValue(root.querySelector<HTMLElement>('#password-host'))
		const rest = root.innerHTML
		try {
			for (const text of [
				'{"delay":80}',
				'{"duration":"80"}',
				'{"describe":"Met"}',
				'{"on":true}',
			]) {
				expect(() => createVeneerPassword(host, JSON.parse(text))).toThrow(
					expect.objectContaining({ code: 'PASSWORD_OPTIONS' }),
				)
				expect(root.innerHTML).toBe(rest)
			}
			const password = createVeneerPassword(host, JSON.parse('{"duration":80}'))
			expect(password.destroyed).toBe(false)
			password.destroy()
		} finally {
			root.remove()
		}
	})

	it('compares with the other field while either one changes, whatever the case of the account name, and matches the exact text of the first password', async () => {
		const root = render(`
			<input id="password-other" value="dana.keller">
			<div data-vn-password><input type="password" value="Dana.Keller"><i data-vn-password-rule="differ" data-vn-password-field="password-other"></i></div>
			<div data-vn-password><input type="password" value="Dana.Keller"><i data-vn-password-rule="match" data-vn-password-field="password-other"></i></div>
		`)
		const other = requireValue(root.querySelector<HTMLInputElement>('#password-other'))
		const passwords = [...root.querySelectorAll<HTMLElement>('[data-vn-password]')].map((host) =>
			createVeneerPassword(host),
		)
		try {
			expect(passwords.map(({ state }) => state.level)).toStrictEqual([0, 0])
			other.focus()
			await pressKeys('{End}s')
			expect(passwords.map(({ state }) => state.level)).toStrictEqual([1, 0])
			other.select()
			await pressKeys('Dana.Keller')
			expect(passwords.map(({ state }) => state.level)).toStrictEqual([0, 1])
			other.select()
			await pressKeys('{Backspace}')
			expect(passwords.map(({ state }) => state.level)).toStrictEqual([1, 0])
		} finally {
			for (const password of passwords) password.destroy()
			root.remove()
		}
	})

	it('holds the form back with the text of the first required rule that is unmet, and never for another rule', async () => {
		const root = render(FIXTURE)
		const host = requireValue(root.querySelector<HTMLElement>('#password-host'))
		const input = requireValue(root.querySelector<HTMLInputElement>('#password-new'))
		const account = requireValue(root.querySelector<HTMLInputElement>('#password-account'))
		const form = requireValue(root.querySelector('form'))
		const save = requireValue(root.querySelector('[type="submit"]'))
		const submits = createRecorder<readonly [Event]>()
		requireValue(root.querySelector('[data-vn-password-rule="differ"]')).setAttribute(
			'data-vn-password-required',
			'Choose another text than the account name.',
		)
		form.addEventListener('submit', (event) => {
			event.preventDefault()
			submits.handler(event)
		})
		const password = createVeneerPassword(host)
		try {
			expect([input.validity.customError, input.validationMessage]).toStrictEqual([
				true,
				'12 characters or more',
			])
			await userEvent.click(save)
			expect(submits.count).toBe(0)
			input.focus()
			await pressKeys('freightlanes')
			await userEvent.click(save)
			expect(submits.count).toBe(1)
			expect([input.validity.valid, password.state.valid, password.state.level]).toStrictEqual([
				true,
				true,
				3,
			])
			account.select()
			await pressKeys('FreightLanes')
			expect([input.validationMessage, password.state.valid]).toStrictEqual([
				'Choose another text than the account name.',
				false,
			])
			await userEvent.click(save)
			expect(submits.count).toBe(1)
			password.destroy()
			expect(input.validity.customError).toBe(false)
		} finally {
			password.destroy()
			root.remove()
		}
	})

	it('gives the first unmet required rule to the empty feedback of a form that reads its markup, whichever engine starts first', async () => {
		for (const ahead of [true, false]) {
			const root = render(
				FIXTURE.replace('<meter', '<div data-vn-feedback="password"></div><meter'),
			)
			const form = requireValue(root.querySelector('form'))
			const host = requireValue(root.querySelector<HTMLElement>('#password-host'))
			const feedback = requireValue(root.querySelector('[data-vn-feedback]'))
			const submits = createRecorder<readonly [Event]>()
			requireValue(root.querySelector<HTMLInputElement>('#password-new')).required = true
			const early = ahead ? createVeneerPassword(host) : undefined
			const adapter = createVeneerForm(form, { guarded: false, on: { submit: submits.handler } })
			const password = early ?? createVeneerPassword(host)
			try {
				form.requestSubmit()
				await waitForCondition('the form states the refusal', () => feedback.textContent !== '')
				// The form words `required` and `minlength` itself, each on its own line.
				expect(feedback.textContent?.split('\n')).toStrictEqual([
					'This field is required',
					'12 characters or more',
				])
				password.input.focus()
				await pressKeys(SECRET.slice(0, 2))
				form.requestSubmit()
				await waitForCondition('the form states the length', () =>
					requireValue(feedback.textContent).includes('Must be at least 12'),
				)
				expect(feedback.textContent?.split('\n')).toStrictEqual([
					'12 characters or more',
					'Must be at least 12',
				])
				expect(submits.count).toBe(0)
				await pressKeys(SECRET.slice(2))
				form.requestSubmit()
				await waitForCondition('the form is sent', () => submits.count === 1)
				expect(feedback.textContent).toBe('')
			} finally {
				password.destroy()
				adapter.destroy()
				root.remove()
			}
		}
	})

	it('writes no validity of its own where no rule is required', () => {
		const root = render(
			'<div data-vn-password><input type="password"><i data-vn-password-rule="digit"></i></div>',
		)
		const input = requireValue(root.querySelector('input'))
		input.setCustomValidity('The page refuses this password.')
		const password = createVeneerPassword(requireValue(root.querySelector<HTMLElement>('div div')))
		try {
			expect([input.validationMessage, password.state.valid]).toStrictEqual([
				'The page refuses this password.',
				true,
			])
		} finally {
			password.destroy()
			expect(input.validationMessage).toBe('The page refuses this password.')
			root.remove()
		}
	})

	it('shows and hides the text from its button, keeps the caret and the selection, and leaves the name of the button as it is', async () => {
		const root = render(FIXTURE)
		const host = requireValue(root.querySelector<HTMLElement>('#password-host'))
		const input = requireValue(root.querySelector<HTMLInputElement>('#password-new'))
		const button = requireValue(root.querySelector('button'))
		const states = createRecorder<readonly [VeneerPasswordEventMap['state']]>()
		const password = createVeneerPassword(host, { on: { state: states.handler } })
		try {
			expect([input.type, button.ariaPressed]).toStrictEqual(['password', 'false'])
			input.focus()
			await pressKeys(SECRET)
			states.clear()
			for (const [start, end, direction] of [
				[7, 7, 'forward'],
				[3, 9, 'backward'],
			] as const) {
				input.setSelectionRange(start, end, direction)
				for (const type of ['text', 'password']) {
					await userEvent.click(button)
					expect([
						input.type,
						button.ariaPressed,
						button.classList.contains('active'),
						password.state.revealed,
					]).toStrictEqual([type, String(type === 'text'), type === 'text', type === 'text'])
					expect([
						input.selectionStart,
						input.selectionEnd,
						input.selectionDirection,
						input.value,
					]).toStrictEqual([start, end, direction, SECRET])
				}
			}
			expect(states.calls.map(([{ detail }]) => detail.revealed)).toStrictEqual([
				true,
				false,
				true,
				false,
			])
			expect((await readAccessibilityNode(button)).name).toBe('Show password')
			button.focus()
			await pressKeys('{Enter}')
			expect([input.type, document.activeElement]).toStrictEqual(['text', button])
			expect([input.spellcheck, input.autocapitalize]).toStrictEqual([false, 'none'])
			expect([password.reveal(), password.conceal(), password.conceal()]).toStrictEqual([
				false,
				true,
				false,
			])
			input.focus()
			expect(password.reveal()).toBe(true)
			expect(document.activeElement).toBe(input)
		} finally {
			password.destroy()
			root.remove()
		}
	})

	it('hides the text after the focus has left the field for the duration, and starts the wait again at each return', async () => {
		const root = render(FIXTURE)
		const host = requireValue(root.querySelector<HTMLElement>('#password-host'))
		const input = requireValue(root.querySelector<HTMLInputElement>('#password-new'))
		const button = requireValue(root.querySelector('button'))
		const password = createVeneerPassword(host, { duration: 400 })
		try {
			input.focus()
			password.reveal()
			// No event marks a wait that does not run, so this outlasts the duration.
			await waitForDelay(600)
			expect(input.type).toBe('text')
			button.focus()
			await waitForDelay(150)
			input.focus()
			await waitForDelay(500)
			expect(input.type).toBe('text')
			const left = performance.now()
			button.focus()
			await waitForCondition('the text hides', () => input.type === 'password', { budget: 3000 })
			expect(performance.now() - left).toBeGreaterThanOrEqual(395)
			expect([button.ariaPressed, password.state.revealed]).toStrictEqual(['false', false])
			// A press on the button leaves the focus there, so the wait starts at once.
			await userEvent.click(button)
			expect(input.type).toBe('text')
			await waitForCondition('the text hides again', () => input.type === 'password', {
				budget: 3000,
			})
		} finally {
			password.destroy()
			root.remove()
		}
	})

	it.each([0, -1, Number.NaN, Number.POSITIVE_INFINITY])(
		'keeps the text in view without the focus for a duration of %s',
		async (duration) => {
			const root = render(FIXTURE)
			const host = requireValue(root.querySelector<HTMLElement>('#password-host'))
			const password = createVeneerPassword(host, { duration })
			try {
				password.input.focus()
				password.reveal()
				password.input.blur()
				// No event marks a wait that never starts.
				await waitForDelay(100)
				expect(password.input.type).toBe('text')
			} finally {
				password.destroy()
				root.remove()
			}
		},
	)

	it('hides the text before any listener reads the submission or the data of the form', async () => {
		const root = render(FIXTURE)
		const form = requireValue(root.querySelector('form'))
		const password = createVeneerPassword(
			requireValue(root.querySelector<HTMLElement>('#password-host')),
		)
		const types = createRecorder<readonly [string, string]>()
		for (const name of ['submit', 'formdata'])
			form.addEventListener(
				name,
				(event) => {
					event.preventDefault()
					types.handler(event.type, password.input.type)
				},
				{ capture: true },
			)
		try {
			password.input.focus()
			await pressKeys(SECRET)
			password.reveal()
			await pressKeys('{Enter}')
			password.reveal()
			expect(new FormData(form).get('password')).toBe(SECRET)
			expect(types.calls).toStrictEqual([
				['submit', 'password'],
				['formdata', 'password'],
			])
			const other = render('<form></form>')
			password.reveal()
			expect([...new FormData(requireValue(other.querySelector('form')))]).toStrictEqual([])
			expect(password.input.type).toBe('text')
			other.remove()
		} finally {
			password.destroy()
			root.remove()
		}
	})

	it('shows the hint while a key reports Caps Lock, ties it to the field for that time, and drops it at a key without or at the loss of the focus', async () => {
		const root = render(FIXTURE)
		const host = requireValue(root.querySelector<HTMLElement>('#password-host'))
		const input = requireValue(root.querySelector<HTMLInputElement>('#password-new'))
		const hint = requireValue(root.querySelector<HTMLElement>('#password-caps'))
		const password = createVeneerPassword(host)
		try {
			input.focus()
			for (const [type, on] of [
				['keydown', true],
				['keyup', false],
				['keyup', true],
				['keydown', true],
			] as const) {
				input.dispatchEvent(
					new KeyboardEvent(type, { key: 'F', bubbles: true, modifierCapsLock: on }),
				)
				expect([hint.hidden, password.state.caps]).toStrictEqual([!on, on])
				expect(input.getAttribute('aria-describedby')).toBe(
					on ? 'password-rules password-caps' : 'password-rules',
				)
			}
			input.blur()
			expect([hint.hidden, password.state.caps]).toStrictEqual([true, false])
			expect(input.getAttribute('aria-describedby')).toBe('password-rules')
			expect([hint.getAttribute('role'), hint.closest('[role="alert"]')]).toStrictEqual([
				null,
				null,
			])
			// An autofill sends a key event with no modifier state.
			input.dispatchEvent(new Event('keydown'))
			expect(hint.hidden).toBe(true)
		} finally {
			password.destroy()
			root.remove()
		}
	})

	it('holds the typed value in no attribute, text, event, message, or store while it checks, shows, and submits it', async () => {
		const root = render(FIXTURE)
		const host = requireValue(root.querySelector<HTMLElement>('#password-host'))
		const input = requireValue(root.querySelector<HTMLInputElement>('#password-new'))
		const form = requireValue(root.querySelector('form'))
		const notices = createRecorder<readonly [unknown]>()
		const events = createRecorder<readonly [Event]>()
		const password = createVeneerPassword(host, {
			describe: (notice) => {
				notices.handler(notice)
				return notice.reason
			},
		})
		host.addEventListener(VENEER_PASSWORD_EVENTS.state, events.handler)
		form.addEventListener('submit', (event) => event.preventDefault())
		const traces: string[] = []
		const observer = new MutationObserver((records) => {
			for (const { target, attributeName, oldValue } of records)
				traces.push(
					`${attributeName} ${oldValue} ${target instanceof Element ? target.outerHTML : target.textContent}`,
				)
		})
		observer.observe(document.documentElement, {
			attributes: true,
			attributeOldValue: true,
			characterData: true,
			characterDataOldValue: true,
			childList: true,
			subtree: true,
		})
		try {
			input.focus()
			for (const key of SECRET) {
				await pressKeys(key)
				traces.push(input.validationMessage, document.documentElement.outerHTML)
			}
			expect(input.value).toBe(SECRET)
			password.reveal()
			traces.push(document.documentElement.outerHTML)
			await pressKeys('{Enter}')
			password.reveal()
			await waitForDelay(0)
			traces.push(
				JSON.stringify(events.calls.map(([event]) => Reflect.get(event, 'detail'))),
				JSON.stringify(notices.calls),
				JSON.stringify(password.state),
				JSON.stringify({ ...localStorage, ...sessionStorage }),
			)
			expect(events.count).toBeGreaterThan(5)
			// The first four characters stand for every longer part of the value.
			expect(traces.filter((trace) => trace.includes(SECRET.slice(0, 4)))).toStrictEqual([])
			// The same reading finds the value where a page writes it.
			host.title = input.value
			expect(document.documentElement.outerHTML).toContain(SECRET)
		} finally {
			observer.disconnect()
			password.destroy()
			root.remove()
		}
	})

	it('checks the rules one task after a reset empties the form, keeps them when a page prevents the reset, and keeps shown text in view through both', async () => {
		const root = render(FIXTURE)
		const form = requireValue(root.querySelector('form'))
		const password = createVeneerPassword(
			requireValue(root.querySelector<HTMLElement>('#password-host')),
		)
		try {
			password.input.focus()
			await pressKeys(SECRET)
			password.reveal()
			expect(password.state.level).toBe(6)
			form.addEventListener('reset', (event) => event.preventDefault(), { once: true })
			form.reset()
			await waitForDelay(20)
			expect(password.state.level).toBe(6)
			form.reset()
			expect([password.input.value, password.state.level]).toStrictEqual(['', 6])
			await waitForDelay(0)
			expect([password.state.level, password.input.type]).toStrictEqual([0, 'text'])
			expect(password.conceal()).toBe(true)
		} finally {
			password.destroy()
			root.remove()
		}
	})

	it('checks a value that the field already holds, and takes the words of the page', () => {
		const root = render(FIXTURE)
		const input = requireValue(root.querySelector<HTMLInputElement>('#password-new'))
		input.value = SECRET
		const password = createVeneerPassword(
			requireValue(root.querySelector<HTMLElement>('#password-host')),
			{ describe: ({ reason, level: count, total }) => `${reason} ${count}/${total}` },
		)
		try {
			expect(root.querySelector('[data-vn-password-level]')?.textContent).toBe('level 6/6')
			expect(root.querySelector('meter')?.ariaValueText).toBe('level 6/6')
			const words = [...root.querySelectorAll('[data-vn-password-word]')]
			expect(words.map(({ textContent }) => textContent)).toStrictEqual(
				Array.from({ length: 6 }, () => 'met 6/6'),
			)
			input.value = ''
			input.dispatchEvent(new InputEvent('input', { bubbles: true }))
			expect(words.map(({ textContent }) => textContent)).toStrictEqual(
				Array.from({ length: 6 }, () => 'unmet 0/6'),
			)
		} finally {
			password.destroy()
			root.remove()
		}
	})

	it('returns the field and every part to the markup of the page at destroy, and answers nothing after it', async () => {
		const root = render(FIXTURE)
		const host = requireValue(root.querySelector<HTMLElement>('#password-host'))
		const input = requireValue(root.querySelector<HTMLInputElement>('#password-new'))
		const button = requireValue(root.querySelector('button'))
		const rest = root.innerHTML
		const password = createVeneerPassword(host, { duration: 50 })
		const states = createRecorder<readonly [Event]>()
		host.addEventListener(VENEER_PASSWORD_EVENTS.state, states.handler)
		try {
			input.focus()
			await pressKeys(SECRET)
			input.dispatchEvent(new KeyboardEvent('keydown', { key: 'F', modifierCapsLock: true }))
			password.reveal()
			expect(root.innerHTML).not.toBe(rest)
			states.clear()
			password.destroy()
			expect([password.destroyed, input.type, input.value]).toStrictEqual([
				true,
				'password',
				SECRET,
			])
			expect(root.innerHTML).toBe(rest)
			await userEvent.click(button)
			input.focus()
			await pressKeys('4')
			input.dispatchEvent(new KeyboardEvent('keydown', { key: 'F', modifierCapsLock: true }))
			expect([password.reveal(), password.conceal()]).toStrictEqual([false, false])
			// No event marks a wait that teardown ended, so this outlasts it.
			await waitForDelay(100)
			password.destroy()
			expect([root.innerHTML, states.count]).toStrictEqual([rest, 0])
		} finally {
			password.destroy()
			root.remove()
		}
	})

	it('stops where a state handler destroys it', () => {
		const root = render(FIXTURE)
		const host = requireValue(root.querySelector<HTMLElement>('#password-host'))
		const rest = root.innerHTML
		const password = createVeneerPassword(host)
		host.addEventListener(VENEER_PASSWORD_EVENTS.state, () => password.destroy())
		try {
			expect(password.reveal()).toBe(false)
			expect([password.destroyed, root.innerHTML]).toStrictEqual([true, rest])
		} finally {
			password.destroy()
			root.remove()
		}
	})

	it.each([
		['no password field', '<input type="text">'],
		['two password fields', '<input type="password"><input type="password">'],
		['an unknown rule', '<input type="password"><i data-vn-password-rule="entropy"></i>'],
		[
			'a comparison without a field',
			'<input type="password"><i data-vn-password-rule="match"></i>',
		],
		[
			'a field id that names nothing',
			'<input type="password"><i data-vn-password-rule="differ" data-vn-password-field="nowhere"></i>',
		],
		[
			'a field id that names no input',
			'<input type="password"><i id="password-part" data-vn-password-rule="differ" data-vn-password-field="password-part"></i>',
		],
		['a length without minlength', '<input type="password"><i data-vn-password-rule="length"></i>'],
	])('refuses %s with PASSWORD_ANATOMY and writes nothing', (_name, markup) => {
		const root = render(`<div data-vn-password>${markup}</div>`)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-password]'))
		try {
			const rest = root.innerHTML
			const refusal = attempt(() => createVeneerPassword(host))
			expect([refusal.success, root.innerHTML]).toStrictEqual([false, rest])
			expect(() => createVeneerPassword(host)).toThrow(
				expect.objectContaining({ code: 'PASSWORD_ANATOMY' }),
			)
			host.innerHTML = '<input type="password">'
			const password = createVeneerPassword(host)
			expect(password).toBeInstanceOf(VeneerPassword)
			password.destroy()
		} finally {
			root.remove()
		}
	})

	it('leaves a button of another role and a button of another host as they are', () => {
		const root = render(`
			<div id="password-one" data-vn-password><input type="password"></div>
			<button commandfor="password-one" command="--reveal">Show</button>
			<button commandfor="password-one" command="--reveal" role="menuitem">Show</button>
			<button commandfor="password-two" command="--reveal">Show</button>
			<div id="password-two"></div>
		`)
		const password = createVeneerPasswordPlugin().create(
			requireValue(root.querySelector<HTMLElement>('#password-one')),
			new VeneerRegistry(document),
		)
		try {
			password.reveal()
			expect(
				[...root.querySelectorAll('button')].map((button) => button.ariaPressed),
			).toStrictEqual(['true', null, null])
		} finally {
			password.destroy()
			root.remove()
		}
	})

	it('returns the elements of a word and of the level at destroy', () => {
		const root = render(
			FIXTURE.replace('>Author text<', '><strong>Author</strong> text<').replace(
				'data-vn-password-word></span>',
				'data-vn-password-word><em>Still</em> open</span>',
			),
		)
		const host = requireValue(root.querySelector<HTMLElement>('#password-host'))
		const rest = root.innerHTML
		const password = createVeneerPassword(host)
		try {
			expect(root.querySelector('strong, em')).toBeNull()
			password.destroy()
			expect(root.innerHTML).toBe(rest)
		} finally {
			password.destroy()
			root.remove()
		}
	})

	it('conceals revealed text as soon as its field stops being rendered by display none, visibility hidden, hidden step, closed modal, or removal', async () => {
		const root = render(`
			<style>
				.tab-content.level { display: grid; }
				.tab-content.level > .tab-pane { grid-area: 1 / 1; }
				.tab-content.level > .tab-pane:not(.active) { visibility: hidden; }
			</style>
			<div id="wrap-display">
				<div id="host-display" data-vn-password>
					<input type="password" value="${SECRET}">
					<button type="button" commandfor="host-display" command="--reveal">Show</button>
				</div>
			</div>
			<div class="tab-content level">
				<div id="pane-visibility" class="tab-pane active">
					<div id="host-visibility" data-vn-password>
						<input type="password" value="${SECRET}">
						<button type="button" commandfor="host-visibility" command="--reveal">Show</button>
					</div>
				</div>
			</div>
			<fieldset id="step-hidden">
				<div id="host-hidden" data-vn-password>
					<input type="password" value="${SECRET}">
					<button type="button" commandfor="host-hidden" command="--reveal">Show</button>
				</div>
			</fieldset>
			<div id="modal-shell" class="modal" tabindex="-1">
				<div class="modal-dialog"><div class="modal-content">
					<div id="host-modal" data-vn-password>
						<input type="password" value="${SECRET}">
						<button type="button" commandfor="host-modal" command="--reveal">Show</button>
					</div>
				</div></div>
			</div>
			<div id="wrap-remove">
				<div id="host-remove" data-vn-password>
					<input type="password" value="${SECRET}">
					<button type="button" commandfor="host-remove" command="--reveal">Show</button>
				</div>
			</div>
		`)
		const modalElement = requireValue(root.querySelector<HTMLElement>('#modal-shell'))
		const modal = createBootstrapModal(modalElement, { backdrop: false })
		const entries = ['display', 'visibility', 'hidden', 'modal', 'remove'].map((name) => {
			const host = requireValue(root.querySelector<HTMLElement>(`#host-${name}`))
			const button = requireValue(host.querySelector<HTMLButtonElement>('button'))
			const states = createRecorder<readonly [VeneerPasswordEventMap['state']]>()
			const password = createVeneerPassword(host, {
				duration: 0,
				on: { state: states.handler },
			})
			return { name, host, button, states, password }
		})
		const [displayEntry, visibilityEntry, hiddenEntry, modalEntry, removeEntry] = entries
		try {
			modal.show()
			for (const entry of entries) {
				expect(entry.password.reveal()).toBe(true)
				expect([entry.password.input.type, entry.button.ariaPressed]).toStrictEqual([
					'text',
					'true',
				])
				entry.states.clear()
			}
			requireValue(root.querySelector<HTMLElement>('#wrap-display')).style.display = 'none'
			requireValue(root.querySelector<HTMLElement>('#pane-visibility')).classList.remove('active')
			requireValue(root.querySelector<HTMLFieldSetElement>('#step-hidden')).hidden = true
			modal.hide()
			requireValue(removeEntry).host.remove()
			for (const entry of [
				requireValue(displayEntry),
				requireValue(visibilityEntry),
				requireValue(hiddenEntry),
				requireValue(modalEntry),
				requireValue(removeEntry),
			]) {
				await waitForCondition(`${entry.name} conceals`, () => !entry.password.state.revealed)
				expect([
					entry.name,
					entry.password.input.type,
					entry.password.state.revealed,
					entry.button.ariaPressed,
					entry.states.count,
				]).toStrictEqual([entry.name, 'password', false, 'false', 1])
			}
		} finally {
			for (const entry of entries) entry.password.destroy()
			modal.dispose()
			root.remove()
		}
	})

	it('observes the field only while revealed, and emits nothing when hidden or destroyed', async () => {
		const root = render(`
			<div id="wrap-observe">
				<div id="host-observe" data-vn-password>
					<input type="password" value="${SECRET}">
				</div>
			</div>
		`)
		const wrap = requireValue(root.querySelector<HTMLElement>('#wrap-observe'))
		const host = requireValue(root.querySelector<HTMLElement>('#host-observe'))
		const states = createRecorder<readonly [VeneerPasswordEventMap['state']]>()
		const password = createVeneerPassword(host, {
			duration: 0,
			on: { state: states.handler },
		})
		try {
			// Hidden state ignores ancestor visibility changes.
			wrap.hidden = true
			await waitForDelay(10)
			wrap.hidden = false
			expect(states.count).toBe(0)
			// Concealing explicitly stops observing until revealed again.
			password.reveal()
			password.conceal()
			states.clear()
			wrap.hidden = true
			await waitForDelay(10)
			expect(states.count).toBe(0)
			// Revealing again observes anew.
			wrap.hidden = false
			password.reveal()
			states.clear()
			wrap.hidden = true
			await waitForCondition('re-revealed field conceals', () => !password.state.revealed)
			expect(states.count).toBe(1)
			// Destroyed state emits nothing on later visibility changes or removal.
			wrap.hidden = false
			password.reveal()
			states.clear()
			password.destroy()
			wrap.hidden = true
			host.remove()
			await waitForDelay(10)
			expect([password.destroyed, states.count]).toStrictEqual([true, 0])
		} finally {
			password.destroy()
			root.remove()
		}
	})
})

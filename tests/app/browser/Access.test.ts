import { requireValue, waitForCondition } from '@orkestrel/test'
import {
	isReachable,
	pressKeys,
	readPerception,
	readText,
	traverseAccessible,
	waitForAnimations,
} from '@orkestrel/test/browser'
import { describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { buildShowcase, destroyShowcase, enterPage, recordAttribute } from '../../setupBrowser.js'

describe('Access', () => {
	it('fills the sample through the Form, focuses Sign in, accepts the check, and signs out', async () => {
		try {
			await page.viewport(1280, 900)
			await buildShowcase()
			await enterPage('Sign in')
			await page.getByRole('button', { name: 'Fill', exact: true }).click()
			expect(
				page
					.getByRole('tab', { name: 'Create account', exact: true })
					.element()
					.getAttribute('aria-selected'),
			).toBe('false')
			expect(
				document.activeElement ===
					page.getByRole('button', { name: 'Sign in', exact: true }).element(),
			).toBe(true)
			await expect
				.element(page.getByRole('textbox', { name: 'Email', exact: true }))
				.toHaveValue('dana@harborline.test')
			expect(
				page
					.getByRole('form', { name: 'Sign in', exact: true })
					.getByLabelText('Password', { exact: true })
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
				page.getByRole('button', { name: 'Sign out', exact: true }).element()
					.previousElementSibling,
			)
			expect(readText(welcome)).toBe('Signed in as Dana Ortiz for this page session.')
			expect(page.getByRole('form', { name: 'Sign in', exact: true }).elements().length).toBe(0)
			await page.getByRole('button', { name: 'Sign out', exact: true }).click()
			expect(readPerception('Sign in status')).toBe('Signed out. Sign in again to continue.')
			expect(
				document.activeElement ===
					page.getByRole('textbox', { name: 'Email', exact: true }).element(),
			).toBe(true)
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})

	it('refuses an incorrect check without exposing the entered value', async () => {
		try {
			await page.viewport(1280, 900)
			await buildShowcase()
			await enterPage('Sign in')
			await page.getByRole('button', { name: 'Fill', exact: true }).click()
			await page
				.getByRole('form', { name: 'Sign in', exact: true })
				.getByLabelText('Password', { exact: true })
				.fill(crypto.randomUUID())
			await page.getByRole('button', { name: 'Sign in', exact: true }).click()
			await waitForCondition('the check is refused', () =>
				page
					.getByRole('alert')
					.elements()
					.some(
						(alert) =>
							readText(alert) === "That email and password don't match an account on this page.",
					),
			)
			expect(page.getByRole('button', { name: 'Sign out', exact: true }).elements().length).toBe(0)
			expect(
				page
					.getByRole('form', { name: 'Sign in', exact: true })
					.getByLabelText('Password', { exact: true })
					.element()
					.getAttribute('type'),
			).toBe('password')
			expect(
				page.getByRole('status', { name: 'Sign in status', exact: true }).element().textContent,
			).toBe('')
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})

	it('marks the Sign in form, its button, and its spinner busy during a check and clears all three on refusal and acceptance', async () => {
		try {
			await page.viewport(1280, 900)
			await buildShowcase()
			await enterPage('Sign in')
			const form = page.getByRole('form', { name: 'Sign in', exact: true }).element()
			const signIn = page.getByRole('button', { name: 'Sign in', exact: true })
			const submit = signIn.element()
			const spinner = requireValue(submit.querySelector('[data-sign-in-spinner]'))
			const readings = recordAttribute(
				form,
				'aria-busy',
				() =>
					[
						form.getAttribute('aria-busy'),
						submit.getAttribute('aria-disabled'),
						spinner.hasAttribute('hidden'),
					] as const,
			)
			try {
				expect(form.getAttribute('aria-busy')).toBe('false')
				await page.getByRole('button', { name: 'Fill', exact: true }).click()
				await page
					.getByRole('form', { name: 'Sign in', exact: true })
					.getByLabelText('Password', { exact: true })
					.fill(crypto.randomUUID())
				await signIn.click()
				await waitForCondition('the refused check clears the busy form', () => readings.count === 2)
				expect(readings.calls).toStrictEqual([
					['true', 'true', false],
					['false', null, true],
				])
				await page.getByRole('button', { name: 'Fill', exact: true }).click()
				await signIn.click()
				await waitForCondition(
					'the accepted check clears the busy form',
					() => readings.count === 4,
				)
				expect(readings.calls.slice(2)).toStrictEqual([
					['true', 'true', false],
					['false', null, true],
				])
				expect(form.getAttribute('aria-busy')).toBe('false')
				expect(page.getByRole('button', { name: 'Sign out', exact: true }).elements()).toHaveLength(
					1,
				)
			} finally {
				readings.disconnect()
			}
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})

	it('cancels a check the person leaves, says so on return, and keeps the form ready to sign in again', async () => {
		try {
			await page.viewport(1280, 900)
			await buildShowcase()
			await enterPage('Sign in')
			await page.getByRole('button', { name: 'Fill', exact: true }).click()
			const form = page.getByRole('form', { name: 'Sign in', exact: true }).element()
			const leave = requireValue(
				document.querySelector<HTMLAnchorElement>('[data-workbench-pages] a[href="#dispatch"]'),
			)
			// The person chooses Dispatch in the task the check starts in, so the leave always lands
			// before the key derivation finishes.
			const states = recordAttribute(form, 'aria-busy', () => {
				const busy = form.getAttribute('aria-busy')
				if (busy === 'true') leave.click()
				return busy
			})
			try {
				await page.getByRole('button', { name: 'Sign in', exact: true }).click()
				await waitForCondition(
					'the check is canceled on the Dispatch page',
					() => location.hash === '#dispatch' && states.count === 2,
				)
				expect(states.calls).toStrictEqual(['true', 'false'])
			} finally {
				states.disconnect()
			}
			await enterPage('Sign in')
			expect(readPerception('Sign in status')).toBe(
				'You left before the check finished, so it was canceled. Sign in again to continue.',
			)
			expect(page.getByRole('button', { name: 'Sign out', exact: true }).elements()).toHaveLength(0)
			expect(page.getByRole('form', { name: 'Sign in', exact: true }).elements()).toHaveLength(1)
			const submit = page.getByRole('button', { name: 'Sign in', exact: true }).element()
			expect(submit.getAttribute('aria-disabled')).toBeNull()
			expect(submit.classList.contains('disabled')).toBe(false)
			await page.getByRole('button', { name: 'Sign in', exact: true }).click()
			await waitForCondition(
				'the second check is accepted',
				() => page.getByRole('button', { name: 'Sign out', exact: true }).elements().length === 1,
			)
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})

	it('refuses the check without Web Crypto, keeps the form editable, and checks again when Web Crypto returns', async () => {
		const descriptor = requireValue(Object.getOwnPropertyDescriptor(Crypto.prototype, 'subtle'))
		try {
			await page.viewport(1280, 900)
			await buildShowcase()
			await enterPage('Sign in')
			await page.getByRole('button', { name: 'Fill', exact: true }).click()
			const form = page.getByRole('form', { name: 'Sign in', exact: true }).element()
			const submit = page.getByRole('button', { name: 'Sign in', exact: true }).element()
			Reflect.deleteProperty(Crypto.prototype, 'subtle')
			expect('subtle' in crypto).toBe(false)
			await page.getByRole('button', { name: 'Sign in', exact: true }).click()
			await expect
				.element(page.getByRole('status', { name: 'Sign in status', exact: true }))
				.toHaveTextContent('This browser cannot check the sample password here.')
			expect(form.getAttribute('aria-busy')).toBe('false')
			expect(submit.getAttribute('aria-disabled')).toBeNull()
			expect(submit.classList.contains('disabled')).toBe(false)
			expect(
				requireValue(submit.querySelector('[data-sign-in-spinner]')).hasAttribute('hidden'),
			).toBe(true)
			expect(page.getByRole('alert').elements()).toHaveLength(0)
			expect(page.getByRole('button', { name: 'Sign out', exact: true }).elements()).toHaveLength(0)
			const email = page.getByRole('textbox', { name: 'Email', exact: true })
			await email.fill('rui@harborline.test')
			await expect.element(email).toHaveValue('rui@harborline.test')
			await page.getByRole('button', { name: 'Fill', exact: true }).click()
			await expect.element(email).toHaveValue('dana@harborline.test')
			Object.defineProperty(Crypto.prototype, 'subtle', descriptor)
			await page.getByRole('button', { name: 'Sign in', exact: true }).click()
			await waitForCondition(
				'the check runs after Web Crypto returns',
				() => page.getByRole('button', { name: 'Sign out', exact: true }).elements().length === 1,
			)
			expect(form.getAttribute('aria-busy')).toBe('false')
		} finally {
			if (!('subtle' in crypto)) Object.defineProperty(Crypto.prototype, 'subtle', descriptor)
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})

	it('toggles Show and Hide while leaving Email as a text field', async () => {
		try {
			await page.viewport(1280, 900)
			await buildShowcase()
			await enterPage('Sign in')
			await page.getByRole('button', { name: 'Show', exact: true }).click()
			expect(
				page
					.getByRole('form', { name: 'Sign in', exact: true })
					.getByLabelText('Password', { exact: true })
					.element()
					.getAttribute('type'),
			).toBe('text')
			expect(
				page
					.getByRole('button', { name: 'Hide', exact: true })
					.element()
					.getAttribute('aria-pressed'),
			).toBe('true')
			expect(
				page.getByRole('textbox', { name: 'Email', exact: true }).element().getAttribute('type'),
			).toBe('text')
			await page.getByRole('button', { name: 'Hide', exact: true }).click()
			expect(
				page
					.getByRole('form', { name: 'Sign in', exact: true })
					.getByLabelText('Password', { exact: true })
					.element()
					.getAttribute('type'),
			).toBe('password')
			expect(
				page
					.getByRole('button', { name: 'Show', exact: true })
					.element()
					.getAttribute('aria-pressed'),
			).toBe('false')
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})

	it('keeps access panes level, validates Create, and returns a created account to Sign in', async () => {
		try {
			await page.viewport(1280, 900)
			await buildShowcase()
			await enterPage('Sign in')
			const level = requireValue(
				page.getByRole('tabpanel', { name: 'Sign in', exact: true }).element().parentElement,
			)
			const height = level.getBoundingClientRect().height
			expect(level.classList.contains('level')).toBe(true)
			expect(getComputedStyle(level).display).toBe('grid')
			expect(height).toBe(
				Math.max(...Array.from(level.children, (pane) => pane.getBoundingClientRect().height)),
			)
			expect(
				page
					.getByRole('tablist', { name: 'Account access', exact: true })
					.element()
					.getBoundingClientRect().height,
			).toBeLessThan(height)
			await page.getByRole('tab', { name: 'Create account', exact: true }).click()
			await waitForAnimations(level)
			await waitForCondition('Create becomes reachable after the tab transition', () =>
				page.getByRole('button', { name: 'Create', exact: true }).elements().some(isReachable),
			)
			expect(level.getBoundingClientRect().height).toBe(height)
			expect(
				page
					.getByRole('tab', { name: 'Sign in', exact: true })
					.element()
					.getAttribute('aria-selected'),
			).toBe('false')
			await traverseAccessible('Create')
			await pressKeys('{Enter}')
			expect(readPerception('Check your new account')).toContain('Fill in this field.')
			expect(
				page
					.getByRole('textbox', { name: 'Name', exact: true })
					.element()
					.getAttribute('aria-invalid'),
			).toBe('true')
			await page.getByRole('textbox', { name: 'Name', exact: true }).fill('Rui Costa')
			await page
				.getByRole('textbox', { name: 'Work email', exact: true })
				.fill('rui@harborline.test')
			const credential = crypto.randomUUID()
			await page
				.getByRole('form', { name: 'Create account', exact: true })
				.getByLabelText('Password', { exact: true })
				.fill(credential)
			await page
				.getByRole('form', { name: 'Create account', exact: true })
				.getByLabelText('Confirm password', { exact: true })
				.fill(credential)
			const enrollment = page.getByRole('form', { name: 'Create account', exact: true }).element()
			const busy = recordAttribute(enrollment, 'aria-busy', () =>
				enrollment.getAttribute('aria-busy'),
			)
			await page.getByRole('button', { name: 'Create', exact: true }).click()
			await waitForCondition(
				'the account is created',
				() =>
					readPerception('Sign in status') ===
					'Account created for this page session. Sign in to continue.',
			)
			busy.disconnect()
			expect(busy.calls).toStrictEqual(['true', 'false'])
			expect(
				page
					.getByRole('tab', { name: 'Sign in', exact: true })
					.element()
					.getAttribute('aria-selected'),
			).toBe('true')
			await expect
				.element(page.getByRole('textbox', { name: 'Email', exact: true }))
				.toHaveValue('rui@harborline.test')
			await page
				.getByRole('form', { name: 'Sign in', exact: true })
				.getByLabelText('Password', { exact: true })
				.fill(credential)
			await page.getByRole('button', { name: 'Sign in', exact: true }).click()
			await waitForCondition(
				'the created account signs in',
				() => page.getByRole('button', { name: 'Sign out', exact: true }).elements().length === 1,
			)
			expect(
				readText(
					requireValue(
						page.getByRole('button', { name: 'Sign out', exact: true }).element()
							.previousElementSibling,
					),
				),
			).toBe('Signed in as Rui Costa for this page session.')
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})
})

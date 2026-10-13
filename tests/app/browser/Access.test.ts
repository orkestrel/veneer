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
import { buildShowcase, destroyShowcase, enterPage } from '../../setupBrowser.js'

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
			await page.getByRole('button', { name: 'Create', exact: true }).click()
			await waitForCondition(
				'the account is created',
				() =>
					readPerception('Sign in status') ===
					'Account created for this page session. Sign in to continue.',
			)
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

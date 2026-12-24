import { requireValue, waitForCondition } from '@orkestrel/test'
import { isReachable, readPerception, readText, waitForAnimations } from '@orkestrel/test/browser'
import { afterEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { buildShowcase, enterPage, resetShowcase } from '../../setupBrowser.js'

const VIEWPORT = Object.freeze({ width: innerWidth, height: innerHeight })

describe('Access', () => {
	afterEach(() => resetShowcase(VIEWPORT))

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
			'Email: Enter an email address, like name@example.com.',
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

	it('keeps one filled primary in each access action view and outlines secondary actions', async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
		await enterPage('Sign in')
		const stage = requireValue(document.getElementById('sign-in'))
		expect([...stage.querySelectorAll('.btn-primary')].filter(isReachable)).toHaveLength(1)
		expect(stage.querySelectorAll('.btn-secondary')).toHaveLength(0)
		await page.getByRole('tab', { name: 'Create account', exact: true }).click()
		await waitForAnimations(stage)
		await waitForCondition('Create is reachable after the tab transition', () =>
			page.getByRole('button', { name: 'Create', exact: true }).elements().some(isReachable),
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
				.getByRole('tab', { name: 'Create account', exact: true })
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

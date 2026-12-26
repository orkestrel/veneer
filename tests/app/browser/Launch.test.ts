import { requireValue, waitForCondition } from '@orkestrel/test'
import { readPerception, waitForAnimations } from '@orkestrel/test/browser'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import {
	buildShowcase,
	enterPage,
	resetShowcase,
	settleShowcaseScroll,
} from '../../setupBrowser.js'

const VIEWPORT = Object.freeze({ width: innerWidth, height: innerHeight })

describe('Launch', () => {
	beforeAll(async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
		await enterPage('Launch')
	})

	afterAll(() => resetShowcase(VIEWPORT))

	it('validates Contact, sends the request, and reopens an empty form from Enterprise', async () => {
		await page.getByRole('button', { name: 'Contact', exact: true }).click()
		const dialog = page.getByRole('dialog', { name: 'Contact sales', exact: true })
		await expect.element(dialog).toBeVisible()
		await waitForAnimations(dialog.element())
		await page.getByRole('button', { name: 'Send', exact: true }).click()
		expect(readPerception('Check your request')).toContain('Enter a value for this field.')
		await expect
			.element(page.getByRole('textbox', { name: 'Name (required)', exact: true }))
			.toHaveAttribute('aria-invalid', 'true')
		expect(dialog.getByRole('status').elements()).toHaveLength(0)
		await page.getByRole('textbox', { name: 'Name (required)', exact: true }).fill('Dana Ortiz')
		await page
			.getByRole('textbox', { name: 'Work email (required)', exact: true })
			.fill('dana@harborline.test')
		await page.getByRole('button', { name: 'Send', exact: true }).click()
		await expect
			.element(dialog.getByRole('status'))
			.toHaveTextContent(
				'Thanks, Dana Ortiz. This sample keeps your request on this page; nobody will contact you.',
			)
		expect(dialog.getByRole('status').element().querySelector('.status-dot-success')).not.toBeNull()
		expect(getComputedStyle(dialog.getByRole('status').element()).display).toBe('flex')
		expect(dialog.getByRole('button', { name: 'Send', exact: true }).elements()).toHaveLength(0)
		await dialog.getByRole('button', { name: 'Close', exact: true }).click()
		await waitForCondition(
			'the contact dialog closes',
			() => page.getByRole('dialog').elements().length === 0,
		)
		await page.getByRole('button', { name: 'Contact for Enterprise', exact: true }).click()
		await expect
			.element(page.getByRole('textbox', { name: 'Name (required)', exact: true }))
			.toHaveValue('')
		await expect
			.element(page.getByRole('textbox', { name: 'Work email (required)', exact: true }))
			.toHaveValue('')
		await expect
			.element(page.getByRole('combobox', { name: 'Fleet size', exact: true }))
			.toHaveValue('small')
		expect(dialog.getByRole('status').elements()).toHaveLength(0)
		// A pointer press on Cancel while the empty Name field holds focus closes the dialog: the
		// press blurs the field, whose error would grow the dialog and move the footer under the
		// pointer before the click lands.
		await waitForCondition(
			'the reopened dialog focuses its Name field',
			() =>
				document.activeElement ===
				page.getByRole('textbox', { name: 'Name (required)', exact: true }).element(),
		)
		await dialog.getByRole('button', { name: 'Cancel', exact: true }).click()
		await waitForCondition(
			'the fresh contact dialog closes',
			() => page.getByRole('dialog').elements().length === 0,
		)
	})

	it.each([
		{ width: 390, rows: 9 },
		{ width: 1280, rows: 3 },
	])(
		'stands the plan parts in $rows rows at $width px and moves none as the billing changes',
		async ({ width, rows }) => {
			await page.viewport(width, 900)
			const plans = [...document.querySelectorAll('[data-launch-plan]')]
			await waitForAnimations(document.body)
			await settleShowcaseScroll()
			const parts = [...document.querySelectorAll('[data-launch-plan] > *')]
			const rest = parts.map((part) => Math.round(part.getBoundingClientRect().top + scrollY))
			expect(rest).toHaveLength(9)
			expect(new Set(rest).size).toBe(rows)
			const annual = page.getByRole('switch', {
				name: 'Bill annually, two months free',
				exact: true,
			})
			await annual.click()
			await expect
				.element(page.getByText('Yearly, rounded: Starter $290, Team $790.', { exact: true }))
				.toBeVisible()
			expect(
				parts.map((part) => Math.round(part.getBoundingClientRect().top + scrollY)),
			).toStrictEqual(rest)
			await annual.click()
			expect(
				plans.map((plan) => plan.querySelectorAll('.card-footer .btn-primary').length),
			).toStrictEqual([0, 1, 0])
		},
	)

	it('resolves every page link and reaches Pricing and Questions', async () => {
		const screen = page
			.getByRole('region', { name: 'Launch Harborline Track', exact: true })
			.element()
		const navbar = page.getByRole('navigation', { name: 'Harborline Track', exact: true })
		const links = page.elementLocator(screen).getByRole('link').elements()
		expect(links.length).toBeGreaterThan(0)
		for (const link of links) {
			const href = requireValue(link.getAttribute('href'))
			expect(href.startsWith('#')).toBe(true)
			expect(document.getElementById(href.slice(1)) !== null).toBe(true)
		}
		expect(document.getElementById('launch-missing')).toBeNull()
		await navbar.getByRole('link', { name: 'Pricing', exact: true }).click()
		await settleShowcaseScroll()
		expect(location.hash).toBe('#launch-pricing')
		await navbar.getByRole('link', { name: 'Questions', exact: true }).click()
		await settleShowcaseScroll()
		expect(location.hash).toBe('#launch-questions')
	})
})

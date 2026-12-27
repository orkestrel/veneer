import { requireValue, waitForCondition } from '@orkestrel/test'
import { readPerception, waitForAnimations } from '@orkestrel/test/browser'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import {
	buildShowcase,
	enterPage,
	readPageFit,
	resetShowcase,
	settleShowcaseScroll,
	waitForPaint,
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

	it('closes with two footer navigations that fit at 320, 390, and 1280 px and lead to Article', async () => {
		const footer = requireValue(document.querySelector('[data-launch-footer]'))
		const scope = page.elementLocator(footer)
		const navs = [...footer.querySelectorAll('nav')]
		expect(navs.map((nav) => nav.getAttribute('aria-labelledby'))).toStrictEqual([
			'launch-footer-product',
			'launch-footer-company',
		])
		const product = scope.getByRole('navigation', { name: 'Product', exact: true })
		const company = scope.getByRole('navigation', { name: 'Company', exact: true })
		expect(
			product
				.getByRole('link')
				.elements()
				.map((link) => [link.textContent.trim(), link.getAttribute('href')]),
		).toStrictEqual([
			['Dispatch', '#dispatch'],
			['Mail', '#mail'],
			['Accounts', '#accounts'],
		])
		expect(
			company
				.getByRole('link')
				.elements()
				.map((link) => [link.textContent.trim(), link.getAttribute('href')]),
		).toStrictEqual([['Journal', '#article']])
		expect(scope.getByRole('link', { name: 'Harborline', exact: true }).elements()).toHaveLength(0)
		expect(footer.lastElementChild?.textContent?.trim()).toBe(
			'Harborline is a sample company. Its figures, quotes, and prices are samples.',
		)
		const blocks = [...footer.querySelectorAll(':scope > .row > *')]
		expect(blocks).toHaveLength(3)
		await page.viewport(320, 900)
		await waitForPaint()
		expect(readPageFit()).toStrictEqual({
			repeated: 'nothing',
			sideways: 'fits',
			spill: 'nothing',
			region: 'nothing',
		})
		await page.viewport(390, 900)
		await waitForPaint()
		expect(readPageFit()).toStrictEqual({
			repeated: 'nothing',
			sideways: 'fits',
			spill: 'nothing',
			region: 'nothing',
		})
		const narrow = blocks.map((block) => Math.round(block.getBoundingClientRect().top + scrollY))
		expect(requireValue(narrow[1])).toBeGreaterThan(requireValue(narrow[0]))
		expect(narrow[1]).toBe(narrow[2])
		await page.viewport(1280, 900)
		await waitForPaint()
		expect(readPageFit()).toStrictEqual({
			repeated: 'nothing',
			sideways: 'fits',
			spill: 'nothing',
			region: 'nothing',
		})
		const wide = blocks.map((block) => Math.round(block.getBoundingClientRect().top + scrollY))
		expect(new Set(wide).size).toBe(1)
		try {
			await company.getByRole('link', { name: 'Journal', exact: true }).click()
			await waitForCondition(
				'the footer Journal link arrives at Article',
				() => location.hash === '#article' && document.title === 'Article · Veneer showcase',
			)
		} finally {
			await enterPage('Launch')
		}
	})
})

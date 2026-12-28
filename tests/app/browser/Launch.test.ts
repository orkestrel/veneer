import { requireValue, waitForCondition } from '@orkestrel/test'
import { pressKeys, readPerception, readText, waitForAnimations } from '@orkestrel/test/browser'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import {
	COMPONENT_WAIT,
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
		expect(readPerception('Check your request')).toContain('Enter your name.')
		expect(readPerception('Check your request')).toContain('Enter a valid email address.')
		await expect
			.element(page.getByRole('textbox', { name: 'Name (required)', exact: true }))
			.toHaveAttribute('aria-invalid', 'true')
		expect(dialog.getByRole('status').elements()).toHaveLength(0)
		await page.getByRole('textbox', { name: 'Name (required)', exact: true }).fill('Dana Ortiz')
		await page
			.getByRole('textbox', { name: 'Work email (required)', exact: true })
			.fill('not-an-email')
		await page.getByRole('button', { name: 'Send', exact: true }).click()
		expect(readPerception('Check your request')).toContain('Enter a valid email address.')
		expect(
			['name', 'email', 'company', 'message'].map((field) =>
				dialog.element().querySelector(`[name="${field}"]`)?.getAttribute('maxlength'),
			),
		).toStrictEqual(['80', '254', '80', '800'])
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
			.element(
				page
					.getByRole('group', { name: 'Fleet size', exact: true })
					.getByRole('radio', { name: 'Up to 20 vehicles', exact: true }),
			)
			.toBeChecked()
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

	it('focuses Name on first and second openings and returns focus to each opener at 390 px and 1200 px', async () => {
		const dialog = page.getByRole('dialog', { name: 'Contact sales', exact: true })
		const name = requireValue(document.querySelector<HTMLInputElement>('#launch-contact-name'))
		const hero = page.getByRole('button', { name: 'Contact', exact: true })
		const enterprise = page.getByRole('button', { name: 'Contact for Enterprise', exact: true })
		const heroButton = hero.element()
		const enterpriseButton = enterprise.element()
		try {
			await page.viewport(390, 844)
			await waitForPaint()
			await hero.click()
			await expect.element(dialog).toBeVisible()
			await waitForCondition(
				'the first contact dialog focuses Name',
				() => document.activeElement === name,
				COMPONENT_WAIT,
			)
			await dialog.getByRole('button', { name: 'Cancel', exact: true }).click()
			await waitForCondition(
				'closing returns focus to hero Contact at 390 px',
				() =>
					page.getByRole('dialog').elements().length === 0 && document.activeElement === heroButton,
				COMPONENT_WAIT,
			)
			await hero.click()
			await expect.element(dialog).toBeVisible()
			await waitForCondition(
				'the second contact dialog focuses Name',
				() => document.activeElement === name,
				COMPONENT_WAIT,
			)
			await pressKeys('{Escape}')
			await waitForCondition(
				'Escape returns focus to hero Contact at 390 px',
				() =>
					page.getByRole('dialog').elements().length === 0 && document.activeElement === heroButton,
				COMPONENT_WAIT,
			)
			await page.viewport(1200, 900)
			await waitForPaint()
			await enterprise.click()
			await expect.element(dialog).toBeVisible()
			await waitForCondition(
				'the Enterprise dialog focuses Name at 1200 px',
				() => document.activeElement === name,
				COMPONENT_WAIT,
			)
			await dialog.getByRole('button', { name: 'Cancel', exact: true }).click()
			await waitForCondition(
				'closing returns focus to Enterprise Contact at 1200 px',
				() =>
					page.getByRole('dialog').elements().length === 0 &&
					document.activeElement === enterpriseButton,
				COMPONENT_WAIT,
			)
		} finally {
			await page.viewport(1280, 900)
		}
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

	it('sets the three hero figures in one dl line at 390 px and wraps without a cut word at 320 px', async () => {
		const hero = requireValue(document.querySelector<HTMLElement>('[data-launch-hero]'))
		const list = requireValue(hero.querySelector<HTMLDListElement>('[data-launch-figures]'))
		expect(hero.querySelectorAll('.col-lg-6:first-child .card')).toHaveLength(0)
		const groups = [...list.querySelectorAll(':scope > div')]
		expect(
			groups.map((group) => [
				readText(requireValue(group.querySelector('dt'))),
				readText(requireValue(group.querySelector('dd'))),
			]),
		).toStrictEqual([
			['Carriers', '14'],
			['Event delay', '2 min'],
			['On time', '96%'],
		])
		await page.viewport(390, 900)
		await waitForPaint()
		const tops390 = groups.map((group) => Math.round(group.getBoundingClientRect().top))
		expect(new Set(tops390).size).toBe(1)
		expect(readPageFit()).toStrictEqual({
			repeated: 'nothing',
			sideways: 'fits',
			spill: 'nothing',
			region: 'nothing',
		})
		await page.viewport(320, 900)
		await waitForPaint()
		const listRect = list.getBoundingClientRect()
		const cells = [...list.querySelectorAll('dt, dd')]
		expect(cells.every((cell) => cell.scrollWidth <= cell.clientWidth)).toBe(true)
		expect(cells.every((cell) => cell.getBoundingClientRect().right <= listRect.right + 1)).toBe(
			true,
		)
		expect(readPageFit()).toStrictEqual({
			repeated: 'nothing',
			sideways: 'fits',
			spill: 'nothing',
			region: 'nothing',
		})
		await page.viewport(1280, 900)
	})

	it('keeps an unbroken heading order across the launch page', () => {
		const screen = page
			.getByRole('region', { name: 'Launch Harborline Track', exact: true })
			.element()
		const headings = [...screen.querySelectorAll('h1, h2, h3, h4, h5, h6')]
		const levels = headings.map((heading) => Number(heading.tagName.slice(1)))
		expect(levels[0]).toBe(1)
		expect(levels.slice(1).every((level, index) => level <= requireValue(levels[index]) + 1)).toBe(
			true,
		)
		expect(levels).toStrictEqual([1, 2, 3, 2, 3, 3, 3, 2, 2, 3, 3, 3, 2, 3, 3, 3, 3, 3, 2, 2])
	})

	it('closes with one footer navigation that wraps under Harborline at 390 px, fits at 320 and 1280 px, and leads to Article', async () => {
		const footer = requireValue(document.querySelector('[data-launch-footer]'))
		const scope = page.elementLocator(footer)
		const navs = [...footer.querySelectorAll('nav')]
		expect(navs).toHaveLength(1)
		const more = scope.getByRole('navigation', { name: 'More from Harborline', exact: true })
		expect(
			more
				.getByRole('link')
				.elements()
				.map((link) => [link.textContent.trim(), link.getAttribute('href')]),
		).toStrictEqual([
			['Dispatch', '#dispatch'],
			['Mail', '#mail'],
			['Accounts', '#accounts'],
			['Journal', '#article'],
		])
		expect(scope.getByRole('link', { name: 'Harborline', exact: true }).elements()).toHaveLength(0)
		expect(readText(footer)).not.toContain('Dispatch, mail, and accounts for freight teams.')
		expect(footer.querySelector('#launch-footer-product')).toBeNull()
		expect(footer.querySelector('#launch-footer-company')).toBeNull()
		const container = requireValue(footer.firstElementChild)
		expect(container.lastElementChild?.textContent?.trim()).toBe(
			'Harborline is a sample company. Its figures, quotes, and prices are samples.',
		)
		const brand = requireValue(container.firstElementChild)
		const nav = requireValue(navs[0])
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
		expect(Math.round(nav.getBoundingClientRect().top)).toBeGreaterThanOrEqual(
			Math.round(brand.getBoundingClientRect().bottom),
		)
		await page.viewport(1280, 900)
		await waitForPaint()
		expect(readPageFit()).toStrictEqual({
			repeated: 'nothing',
			sideways: 'fits',
			spill: 'nothing',
			region: 'nothing',
		})
		expect(Math.round(nav.getBoundingClientRect().top)).toBeLessThan(
			Math.round(brand.getBoundingClientRect().bottom),
		)
		try {
			await more.getByRole('link', { name: 'Journal', exact: true }).click()
			await waitForCondition(
				'the footer Journal link arrives at Article',
				() => location.hash === '#article' && document.title === 'Article · Veneer showcase',
			)
		} finally {
			await enterPage('Launch')
		}
	})
})

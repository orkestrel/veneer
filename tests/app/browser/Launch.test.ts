import { requireValue, waitForCondition } from '@orkestrel/test'
import { readPerception, readText, waitForAnimations } from '@orkestrel/test/browser'
import { describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import {
	buildShowcase,
	destroyShowcase,
	enterPage,
	settleShowcaseScroll,
} from '../../setupBrowser.js'

describe('Launch', () => {
	it('reprices the paid plans annually and restores monthly prices while Enterprise stays custom', async () => {
		try {
			await page.viewport(1280, 900)
			await buildShowcase()
			await enterPage('Launch')
			const pricing = page.getByRole('region', { name: 'Pricing', exact: true })
			const starter = requireValue(
				pricing.getByRole('heading', { name: 'Starter', exact: true }).element().parentElement,
			)
			const team = requireValue(
				pricing.getByRole('heading', { name: 'Team', exact: true }).element().parentElement,
			)
			const enterprise = requireValue(
				pricing.getByRole('heading', { name: 'Enterprise', exact: true }).element().parentElement,
			)
			const control = readText(enterprise)
			await page
				.getByRole('switch', { name: 'Bill annually (two months free)', exact: true })
				.click()
			expect(readText(starter)).toContain('$24')
			expect(readText(team)).toContain('$66')
			expect(readText(pricing.element())).toContain(
				'Prices shown per month, billed annually: Starter $290 a year and Team $790 a year.',
			)
			expect(readText(enterprise)).toBe(control)
			expect(
				page
					.getByRole('switch', { name: 'Bill annually (two months free)', exact: true })
					.element(),
			).toHaveProperty('checked', true)
			await page
				.getByRole('switch', { name: 'Bill annually (two months free)', exact: true })
				.click()
			expect(readText(starter)).toContain('$29')
			expect(readText(team)).toContain('$79')
			expect(readText(pricing.element())).toContain('Prices shown per month, billed monthly.')
			expect(readText(pricing.element())).not.toContain('billed annually:')
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})

	it('titles every Terms popover by plan and routes each Choose to Sign in', async () => {
		try {
			await page.viewport(1280, 900)
			await buildShowcase()
			await enterPage('Launch')
			const pricing = page.getByRole('region', { name: 'Pricing', exact: true })
			for (const title of ['Starter', 'Team', 'Enterprise']) {
				const card = page.elementLocator(
					requireValue(
						pricing.getByRole('heading', { name: title, exact: true }).element().parentElement,
					),
				)
				await card.getByRole('button', { name: 'Terms', exact: true }).click()
				await expect.element(page.getByRole('tooltip')).toHaveTextContent(`${title} terms`)
				await waitForAnimations(page.getByRole('tooltip').element())
				expect(page.getByRole('tooltip').elements()).toHaveLength(1)
				await card.getByRole('button', { name: 'Terms', exact: true }).click()
				await waitForCondition(
					'the terms close',
					() => page.getByRole('tooltip').elements().length === 0,
				)
			}
			for (const title of ['Starter', 'Team']) {
				const card = page.elementLocator(
					requireValue(
						pricing.getByRole('heading', { name: title, exact: true }).element().parentElement,
					),
				)
				await card.getByRole('link', { name: 'Choose', exact: true }).click()
				await waitForCondition(
					'Choose arrives at Sign in',
					() =>
						location.hash === '#sign-in' &&
						page.getByRole('button', { name: 'Fill', exact: true }).elements().length === 1,
				)
				expect(page.getByRole('region', { name: 'Pricing', exact: true }).elements()).toHaveLength(
					0,
				)
				await enterPage('Launch')
			}
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})

	it('validates Contact sales, sends the request, and reopens an empty form from Enterprise', async () => {
		try {
			await page.viewport(1280, 900)
			await buildShowcase()
			await enterPage('Launch')
			await page.getByRole('button', { name: 'Contact sales', exact: true }).nth(0).click()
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
			expect(dialog.getByRole('button', { name: 'Send', exact: true }).elements()).toHaveLength(0)
			await dialog.getByRole('button', { name: 'Close', exact: true }).click()
			await waitForCondition(
				'the contact dialog closes',
				() => page.getByRole('dialog').elements().length === 0,
			)
			await page.getByRole('button', { name: 'Contact sales', exact: true }).nth(1).click()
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
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})

	it('lists one summary sentence per blank Contact sales field, ahead of the fields', async () => {
		try {
			await page.viewport(1280, 900)
			await buildShowcase()
			await enterPage('Launch')
			await page.getByRole('button', { name: 'Contact sales', exact: true }).nth(0).click()
			const dialog = page.getByRole('dialog', { name: 'Contact sales', exact: true })
			await expect.element(dialog).toBeVisible()
			await waitForAnimations(dialog.element())
			await page.getByRole('button', { name: 'Send', exact: true }).click()
			const summary = dialog.getByRole('region', { name: 'Check your request', exact: true })
			expect(
				summary
					.getByRole('link')
					.elements()
					.map((entry) => readText(entry)),
			).toStrictEqual([
				'Name: Enter a value for this field.',
				'Work email: Enter a value for this field.',
			])
			const name = page.getByRole('textbox', { name: 'Name (required)', exact: true }).element()
			expect(summary.element().getBoundingClientRect().bottom).toBeLessThanOrEqual(
				name.getBoundingClientRect().top,
			)
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})

	it('opens Menu below lg and folds it after a link during its opening transition', async () => {
		try {
			await page.viewport(390, 844)
			await buildShowcase()
			await enterPage('Launch')
			const navbar = page.getByRole('navigation', { name: 'Harborline Track', exact: true })
			expect(navbar.getByRole('link', { name: 'Features', exact: true }).elements()).toHaveLength(0)
			await expect
				.element(navbar.getByRole('link', { name: 'Harborline Track', exact: true }))
				.toBeVisible()
			await navbar.getByRole('button', { name: 'Menu', exact: true }).click()
			await expect
				.element(navbar.getByRole('link', { name: 'Features', exact: true }))
				.toBeVisible()
			await expect
				.element(navbar.getByRole('button', { name: 'Menu', exact: true }))
				.toHaveAttribute('aria-expanded', 'true')
			await navbar.getByRole('link', { name: 'Features', exact: true }).click()
			await settleShowcaseScroll()
			expect(location.hash).toBe('#launch-features')
			await expect
				.element(navbar.getByRole('button', { name: 'Menu', exact: true }))
				.toHaveAttribute('aria-expanded', 'false')
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})

	it('resolves every page link and reaches Pricing and Questions', async () => {
		try {
			await page.viewport(1280, 900)
			await buildShowcase()
			await enterPage('Launch')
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
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})

	it.each([
		{ width: 1280, height: 900, role: 'link' as const, name: 'Sign in', text: true },
		{ width: 390, height: 844, role: 'button' as const, name: 'Menu', text: false },
	])(
		'aligns the brand and the $name control with the section content edges at $width × $height',
		async ({ width, height, role, name, text }) => {
			try {
				await page.viewport(width, height)
				await buildShowcase()
				await enterPage('Launch')
				const navbar = page.getByRole('navigation', { name: 'Harborline Track', exact: true })
				const section = requireValue(document.getElementById('launch-features'))
				const bounds = section.getBoundingClientRect()
				const style = getComputedStyle(section)
				const brand = navbar.getByRole('link', { name: 'Harborline Track', exact: true }).element()
				const control = navbar.getByRole(role, { name, exact: true }).element()
				// The link is read by its text and the toggler by its box.
				const range = document.createRange()
				range.selectNodeContents(control)
				const right = (text ? range : control).getBoundingClientRect().right
				expect(
					Math.abs(
						brand.getBoundingClientRect().left -
							(bounds.left + Number.parseFloat(style.paddingLeft)),
					),
				).toBeLessThanOrEqual(1)
				expect(
					Math.abs(right - (bounds.right - Number.parseFloat(style.paddingRight))),
				).toBeLessThanOrEqual(1)
			} finally {
				destroyShowcase()
				history.replaceState(null, '', location.pathname)
			}
		},
	)
})

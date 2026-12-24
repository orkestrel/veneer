import { readPerception } from '@orkestrel/test/browser'
import { afterEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { buildShowcase, enterPage, resetShowcase } from '../../setupBrowser.js'

const VIEWPORT = Object.freeze({ width: innerWidth, height: innerHeight })

describe('Accounts', () => {
	afterEach(() => resetShowcase(VIEWPORT))

	// D9
	it('shows the same accounts as cards at 390 with Owner and Clear in Filters', async () => {
		await page.viewport(390, 844)
		await buildShowcase()
		await enterPage('Accounts')
		const list = page.getByRole('list', { name: 'Customer accounts', exact: true })
		await expect.element(list).toBeVisible()
		expect(list.getByRole('listitem').elements()).toHaveLength(5)
		expect(list.element().scrollWidth).toBeLessThanOrEqual(list.element().clientWidth)
		await page.getByRole('button', { name: 'Filters', exact: true }).click()
		await expect.element(page.getByRole('dialog', { name: 'Filters', exact: true })).toBeVisible()
		await page.getByRole('combobox', { name: 'Owner', exact: true }).selectOptions('Alex Morgan')
		await page.getByRole('button', { name: 'Clear', exact: true }).click()
		await expect
			.element(page.getByRole('searchbox', { name: 'Find account', exact: true }))
			.toHaveFocus()
		await page.getByRole('checkbox', { name: 'Select Northwind Freight', exact: true }).click()
		await page.getByRole('button', { name: 'Open Northwind Freight', exact: true }).click()
		await expect
			.element(page.getByRole('dialog', { name: 'Northwind Freight', exact: true }))
			.toBeVisible()
		await page.getByRole('button', { name: 'Edit Northwind Freight', exact: true }).click()
		await page
			.getByRole('textbox', { name: 'Name (required)', exact: true })
			.fill('Northwind Freight Group')
		await page.getByRole('button', { name: 'Save', exact: true }).click()
		await expect
			.element(page.getByRole('checkbox', { name: 'Select Northwind Freight Group', exact: true }))
			.toHaveFocus()
		await expect
			.element(page.getByRole('checkbox', { name: 'Select Northwind Freight Group', exact: true }))
			.toBeChecked()
		await page.viewport(1280, 844)
		await expect
			.element(page.getByRole('button', { name: 'Open Northwind Freight Group', exact: true }))
			.toBeVisible()
		await expect
			.element(page.getByRole('checkbox', { name: 'Select Northwind Freight Group', exact: true }))
			.toBeChecked()
	})

	it('moves a selected proposal to Contract while an unselected account stays in Proposal', async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
		await enterPage('Accounts')
		await page.getByRole('button', { name: 'Proposal 3 accounts', exact: true }).click()
		expect(readPerception('Accounts status')).toBe('3 of 12 accounts match these filters.')
		await expect
			.element(page.getByRole('button', { name: 'Proposal 3 accounts', exact: true }))
			.toHaveAttribute('aria-pressed', 'true')
		await expect
			.element(page.getByRole('button', { name: 'Contract 3 accounts', exact: true }))
			.toHaveAttribute('aria-pressed', 'false')
		await page.getByRole('checkbox', { name: 'Select Baltic Reefer Lines', exact: true }).click()
		expect(
			page.getByRole('checkbox', { name: 'Select Vistula Foods', exact: true }).element(),
		).toHaveProperty('checked', false)
		await page.getByRole('button', { name: 'Move', exact: true }).click()
		await page.getByRole('button', { name: 'Contract', exact: true }).click()
		expect(readPerception('Accounts status')).toBe(
			'1 account moved to Contract. It no longer matches these filters.',
		)
		await expect
			.element(page.getByRole('button', { name: 'Proposal 2 accounts', exact: true }))
			.toBeVisible()
		await expect
			.element(page.getByRole('button', { name: 'Open Vistula Foods', exact: true }))
			.toBeVisible()
		expect(
			page.getByRole('button', { name: 'Open Baltic Reefer Lines', exact: true }).elements(),
		).toHaveLength(0)
		await page.getByRole('button', { name: 'Contract 4 accounts', exact: true }).click()
		await expect
			.element(page.getByRole('button', { name: 'Open Baltic Reefer Lines', exact: true }))
			.toBeVisible()
		expect(
			page.getByRole('checkbox', { name: 'Select Baltic Reefer Lines', exact: true }).element(),
		).toHaveProperty('checked', true)
	})
})

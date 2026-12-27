import { requireValue, waitForCondition } from '@orkestrel/test'
import { readPerception, readStyle } from '@orkestrel/test/browser'
import { createVeneerToaster } from '@src/browser'
import { afterEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import {
	LONG_RECEIPT,
	buildShowcase,
	collectShownToasts,
	enterPage,
	readToastFit,
	resetShowcase,
	waitForPaint,
} from '../../setupBrowser.js'

const VIEWPORT = Object.freeze({ width: innerWidth, height: innerHeight })

describe('Accounts', () => {
	afterEach(() => resetShowcase(VIEWPORT))

	it('stops a long receipt at five lines and keeps its close button whole at 320 px', async () => {
		await page.viewport(320, 844)
		await buildShowcase()
		await enterPage('Accounts')
		const host = requireValue(document.querySelector<HTMLElement>('[data-accounts-notifications]'))
		createVeneerToaster(host).push({ text: LONG_RECEIPT })
		await waitForCondition('the receipt shows', () => collectShownToasts(host).length === 1)
		const receipt = requireValue(collectShownToasts(host)[0])
		expect(readToastFit(receipt)).toStrictEqual({
			close: [21, 21],
			whole: true,
			lines: 5,
			scrolls: true,
		})
		expect(receipt.offsetWidth).toBe(document.documentElement.clientWidth - 32)
		expect(readStyle(receipt, 'background-color').split(',')).toHaveLength(3)
	})

	it('keeps the table in place while a selection counts itself and the stages scroll in one row', async () => {
		await page.viewport(390, 844)
		await buildShowcase()
		await enterPage('Accounts')
		const region = page.getByRole('region', { name: 'Customer accounts', exact: true })
		const top = region.element().getBoundingClientRect().top
		await page.getByRole('checkbox', { name: 'Select this page', exact: true }).click()
		await expect.element(page.getByText('5 selected', { exact: true })).toBeVisible()
		expect(region.element().getBoundingClientRect().top).toBe(top)
		const stages = page.getByRole('list', { name: 'Account stages', exact: true }).element()
		expect(stages.scrollWidth).toBeGreaterThan(stages.clientWidth)
		const tops = [...stages.children].map((stage) => stage.getBoundingClientRect().top)
		expect(new Set(tops).size).toBe(1)
		expect(document.documentElement.scrollWidth).toBe(document.documentElement.clientWidth)
	})

	// D9
	it('keeps the one table at 390 with Owner and Clear in Filters, and its rows at 1280', async () => {
		await page.viewport(390, 844)
		await buildShowcase()
		await enterPage('Accounts')
		const region = page.getByRole('region', { name: 'Customer accounts', exact: true })
		await expect.element(region).toHaveAccessibleDescription('Swipe for more columns.')
		expect(region.getByRole('row').elements()).toHaveLength(6)
		const search = page.getByRole('searchbox', { name: 'Find account', exact: true })
		await search.fill('no such account')
		// The sentence stands alone in the region, with no empty header to swipe through.
		await expect.element(region.getByRole('table')).not.toBeInTheDocument()
		expect(region.element().scrollWidth).toBe(region.element().clientWidth)
		await search.fill('')
		await expect.element(region.getByRole('table')).toBeVisible()
		await page.getByRole('button', { name: 'Filters', exact: true }).click()
		await expect.element(page.getByRole('dialog', { name: 'Filters', exact: true })).toBeVisible()
		await page.getByRole('combobox', { name: 'Owner', exact: true }).selectOptions('Alex Morgan')
		await page.getByRole('button', { name: 'Clear', exact: true }).click()
		await expect
			.element(page.getByRole('searchbox', { name: 'Find account', exact: true }))
			.toHaveFocus()
		await page.getByRole('checkbox', { name: 'Select Northline Freight', exact: true }).click()
		await page.getByRole('button', { name: 'Open Northline Freight', exact: true }).click()
		await expect
			.element(page.getByRole('dialog', { name: 'Northline Freight', exact: true }))
			.toBeVisible()
		await page.getByRole('button', { name: 'Edit Northline Freight', exact: true }).click()
		await page
			.getByRole('textbox', { name: 'Name (required)', exact: true })
			.fill('Northline Freight Group')
		await page.getByRole('button', { name: 'Save', exact: true }).click()
		await expect
			.element(page.getByRole('checkbox', { name: 'Select Northline Freight Group', exact: true }))
			.toHaveFocus()
		await expect
			.element(page.getByRole('checkbox', { name: 'Select Northline Freight Group', exact: true }))
			.toBeChecked()
		await page.viewport(1280, 844)
		await expect
			.element(page.getByRole('button', { name: 'Open Northline Freight Group', exact: true }))
			.toBeVisible()
		await expect
			.element(page.getByRole('checkbox', { name: 'Select Northline Freight Group', exact: true }))
			.toBeChecked()
	})

	it('keeps Save in place while Cancel is armed, and closes the editor on its second press', async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
		await enterPage('Accounts')
		await page.getByRole('button', { name: 'New', exact: true }).click()
		const cancel = requireValue(document.querySelector<HTMLButtonElement>('[data-accounts-cancel]'))
		const save = page.getByRole('button', { name: 'Save', exact: true })
		await page
			.getByRole('textbox', { name: 'Name (required)', exact: true })
			.fill('Amber Coast Freight')
		await waitForPaint()
		const rest = save.element().getBoundingClientRect().toJSON()
		await userEvent.click(cancel)
		expect([...cancel.classList]).toStrictEqual(['btn', 'btn-danger'])
		expect(readPerception('Editor status')).toBe('Press Cancel again to drop your changes.')
		expect(save.element().getBoundingClientRect().toJSON()).toStrictEqual(rest)
		await userEvent.click(cancel)
		await waitForCondition(
			'the editor closes',
			() => cancel.closest('.modal')?.classList.contains('show') === false,
		)
		expect([...cancel.classList]).toStrictEqual(['btn', 'btn-body'])
		expect(readPerception('Accounts status')).not.toContain('Amber Coast Freight')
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
		expect(readPerception('Accounts status')).toBe('1 account moved to Contract, 1 hidden.')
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

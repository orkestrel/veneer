import { requireValue, waitForCondition } from '@orkestrel/test'
import { readPerception, readText, waitForAnimations } from '@orkestrel/test/browser'
import { describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { buildShowcase, destroyShowcase, enterPage } from '../../setupBrowser.js'

describe('Accounts', () => {
	it('filters by name and owner, clears the empty result, and reserves the status sentence at 390', async () => {
		try {
			await page.viewport(390, 844)
			await buildShowcase()
			await enterPage('Accounts')
			const screen = page
				.getByRole('region', { name: 'Keep customer accounts moving', exact: true })
				.element()
			const output = page.getByRole('status', { name: 'Accounts status', exact: true }).element()
			const sizer = requireValue(output.previousElementSibling)
			expect(sizer.textContent).toBe(
				'Account saved. It no longer matches these filters. Clear the filters to see it.',
			)
			expect(sizer.getAttribute('aria-hidden')).toBe('true')
			expect(getComputedStyle(sizer).visibility).toBe('hidden')
			await page.getByRole('searchbox', { name: 'Find account', exact: true }).fill('north')
			await waitForCondition(
				'the name filter settles',
				() => readPerception('Accounts status') === '1 of 12 accounts match these filters.',
			)
			await expect
				.element(page.getByRole('button', { name: 'Open Northwind Freight', exact: true }))
				.toBeVisible()
			expect(
				page.getByRole('button', { name: 'Open Baltic Reefer Lines', exact: true }).elements(),
			).toHaveLength(0)
			expect(sizer.getBoundingClientRect().height).toBeGreaterThanOrEqual(
				output.getBoundingClientRect().height,
			)
			await page.getByRole('combobox', { name: 'Owner', exact: true }).selectOptions('Alex Morgan')
			expect(readPerception('Accounts status')).toBe('No accounts match these filters.')
			expect(readText(screen)).toContain(
				'No accounts match these filters. Clear the filters to see every account.',
			)
			expect(
				readText(page.getByRole('navigation', { name: 'Account pages', exact: true }).element()),
			).toContain('No matching accounts')
			expect(
				page.getByRole('checkbox', { name: 'Select this page', exact: true }).element(),
			).toHaveProperty('disabled', true)
			await page.getByRole('button', { name: 'Clear', exact: true }).click()
			expect(readPerception('Accounts status')).toBe('All 12 accounts shown.')
			expect(document.activeElement).toBe(
				page.getByRole('searchbox', { name: 'Find account', exact: true }).element(),
			)
			expect(sizer.getBoundingClientRect().height).toBeGreaterThanOrEqual(
				output.getBoundingClientRect().height,
			)
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})

	it('moves a selected proposal to Contract while an unselected account stays in Proposal', async () => {
		try {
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
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})

	it('opens detail tabs at a level height and saves an invalid editor through the Form', async () => {
		try {
			await page.viewport(1280, 900)
			await buildShowcase()
			await enterPage('Accounts')
			await page.getByRole('button', { name: 'Open Northwind Freight', exact: true }).click()
			const drawer = page.getByRole('dialog', { name: 'Northwind Freight', exact: true })
			await expect.element(drawer).toBeVisible()
			await waitForAnimations(drawer.element())
			const overview = page.getByRole('tabpanel', { name: 'Overview', exact: true }).element()
			expect(readText(overview)).toContain('$24,000')
			const level = requireValue(overview.parentElement)
			const height = level.getBoundingClientRect().height
			expect(level.classList.contains('level')).toBe(true)
			expect(getComputedStyle(level).display).toBe('grid')
			expect(height - Number.parseFloat(getComputedStyle(level).paddingTop)).toBe(
				Math.max(...Array.from(level.children, (pane) => pane.getBoundingClientRect().height)),
			)
			expect(drawer.getByRole('tablist').element().getBoundingClientRect().height).toBeLessThan(
				height,
			)
			await drawer.getByRole('tab', { name: 'Contacts', exact: true }).click()
			await expect
				.element(page.getByRole('tabpanel', { name: 'Contacts', exact: true }))
				.toHaveTextContent('Sample contacts. Nothing is sent from this page.')
			expect(level.getBoundingClientRect().height).toBe(height)
			await drawer.getByRole('tab', { name: 'Activity', exact: true }).click()
			await expect
				.element(page.getByRole('tabpanel', { name: 'Activity', exact: true }))
				.toHaveTextContent('Confirmed the next receiving window.')
			expect(level.getBoundingClientRect().height).toBe(height)
			await drawer.getByRole('button', { name: 'Edit Northwind Freight', exact: true }).click()
			await expect
				.element(page.getByRole('dialog', { name: 'Edit account', exact: true }))
				.toBeVisible()
			await page.getByRole('textbox', { name: 'Name (required)', exact: true }).fill('')
			await page.getByRole('button', { name: 'Save', exact: true }).click()
			expect(readPerception('Check the account')).toContain('Enter a name for the account.')
			await expect
				.element(page.getByRole('textbox', { name: 'Name (required)', exact: true }))
				.toHaveAttribute('aria-invalid', 'true')
			await page
				.getByRole('textbox', { name: 'Name (required)', exact: true })
				.fill('Northwind Freight Group')
			await page.getByRole('button', { name: 'Save', exact: true }).click()
			await waitForCondition(
				'the editor closes',
				() => page.getByRole('dialog').elements().length === 0,
			)
			await expect
				.element(page.getByRole('button', { name: 'Open Northwind Freight Group', exact: true }))
				.toBeVisible()
			await expect
				.element(page.getByRole('status').filter({ hasText: 'Northwind Freight Group saved.' }))
				.toBeVisible()
			await expect
				.element(page.getByRole('button', { name: 'Open Baltic Reefer Lines', exact: true }))
				.toBeVisible()
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})

	it('creates an account on its destination page and discards a canceled draft', async () => {
		try {
			await page.viewport(1280, 900)
			await buildShowcase()
			await enterPage('Accounts')
			await page.getByRole('button', { name: 'New', exact: true }).click()
			await page.getByRole('button', { name: 'Save', exact: true }).click()
			expect(readPerception('Check the account')).toContain(
				'Enter a whole number of dollars, 0 or more.',
			)
			await page
				.getByRole('textbox', { name: 'Name (required)', exact: true })
				.fill('Harbor Cold Store')
			await page
				.getByRole('spinbutton', { name: 'Annual value (required)', exact: true })
				.fill('12000')
			await page.getByRole('combobox', { name: 'Stage', exact: true }).selectOptions('Customer')
			await page.getByRole('button', { name: 'Save', exact: true }).click()
			await waitForCondition(
				'the created account editor closes',
				() => page.getByRole('dialog').elements().length === 0,
			)
			expect(readPerception('Accounts status')).toBe('Account created. It is on page 3.')
			await expect
				.element(page.getByRole('button', { name: 'Open Harbor Cold Store', exact: true }))
				.toBeVisible()
			await page.getByRole('button', { name: 'New', exact: true }).click()
			await page
				.getByRole('textbox', { name: 'Name (required)', exact: true })
				.fill('Discarded draft')
			await page.getByRole('button', { name: 'Cancel', exact: true }).click()
			await waitForCondition(
				'the canceled editor closes',
				() => page.getByRole('dialog').elements().length === 0,
			)
			expect(
				page.getByRole('button', { name: 'Open Discarded draft', exact: true }).elements(),
			).toHaveLength(0)
			await expect
				.element(page.getByRole('button', { name: 'All 13 accounts', exact: true }))
				.toBeVisible()
			await waitForCondition(
				'Cancel returns focus to New',
				() =>
					document.activeElement ===
					page.getByRole('button', { name: 'New', exact: true }).element(),
			)
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})

	it('keeps a pointer press on Save or Cancel under the button while an invalid field holds focus', async () => {
		try {
			await page.viewport(390, 844)
			await buildShowcase()
			await enterPage('Accounts')
			await page.getByRole('button', { name: 'New', exact: true }).click()
			const dialog = page.getByRole('dialog', { name: 'New account', exact: true })
			await expect.element(dialog).toBeVisible()
			await waitForAnimations(dialog.element())
			const name = page.getByRole('textbox', { name: 'Name (required)', exact: true })
			// The empty required Name holds focus, so the press blurs it, its feedback shows, and the
			// footer would move under the pointer before the click lands (ruling 45).
			await name.fill('')
			expect(document.activeElement).toBe(name.element())
			await dialog.getByRole('button', { name: 'Save', exact: true }).click()
			expect(readPerception('Check the account')).toContain('Enter a name for the account.')
			expect(page.getByRole('dialog').elements()).toHaveLength(1)
			await name.fill('')
			expect(document.activeElement).toBe(name.element())
			await dialog.getByRole('button', { name: 'Cancel', exact: true }).click()
			await waitForCondition(
				'the editor closes from the pointer press',
				() => page.getByRole('dialog').elements().length === 0,
			)
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})
})

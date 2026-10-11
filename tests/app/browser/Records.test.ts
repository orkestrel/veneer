import { clickAccessibleWithin, readPerception, typeAccessible } from '@orkestrel/test/browser'
import { waitForCondition } from '@orkestrel/test'
import { afterEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { buildShowcase, destroyShowcase } from '../../setupBrowser.js'

afterEach(destroyShowcase)

describe('Records', () => {
	it('filters by status, selects the visible page, and cycles the remaining sortable headers', async () => {
		await buildShowcase()
		const region = page.getByRole('region', { name: 'Records', exact: true })
		await region.getByRole('combobox', { name: 'Status', exact: true }).selectOptions('Reviewed')
		expect(readPerception('Records status')).toBe('2 matching records.')
		await clickAccessibleWithin('Records', 'checkbox', 'Select this page')
		expect(region.element().textContent).toContain('2 selected across pages')
		await clickAccessibleWithin('Records', 'button', 'Clear filters')
		expect(region.element().textContent).toContain('2 selected across pages')
		for (const title of ['Title', 'Updated']) {
			await clickAccessibleWithin('Records', 'button', title)
			await waitForCondition(
				'ascending header is projected',
				() =>
					region
						.getByRole('columnheader', { name: title, exact: true })
						.element()
						.getAttribute('aria-sort') === 'ascending',
			)
			await clickAccessibleWithin('Records', 'button', title)
			await waitForCondition(
				'descending header is projected',
				() =>
					region
						.getByRole('columnheader', { name: title, exact: true })
						.element()
						.getAttribute('aria-sort') === 'descending',
			)
			await clickAccessibleWithin('Records', 'button', title)
			await waitForCondition(
				'sample order is projected',
				() =>
					!region
						.getByRole('columnheader', { name: title, exact: true })
						.element()
						.hasAttribute('aria-sort'),
			)
		}
	})

	it('keeps selection across pages, applies review, undoes statuses, and resets the session', async () => {
		await buildShowcase()
		await clickAccessibleWithin('Records', 'checkbox', 'Select Navigation labels')
		await clickAccessibleWithin('Records', 'button', 'Next')
		await clickAccessibleWithin('Records', 'checkbox', 'Select Theme contrast')
		expect(
			page.getByRole('region', { name: 'Records', exact: true }).element().textContent,
		).toContain('2 selected across pages')
		await clickAccessibleWithin('Records', 'button', 'Mark selected reviewed')
		expect(readPerception('Records status')).toContain('2 selected records marked reviewed')
		await clickAccessibleWithin('Records', 'button', 'Undo review')
		expect(readPerception('Records status')).toContain('Previous statuses restored')
		await clickAccessibleWithin('Records', 'button', 'Reset example')
		await waitForCondition(
			'reset selection is projected',
			() =>
				document.querySelector<HTMLInputElement>(
					'#records input[aria-label="Select Navigation labels"]',
				)?.checked === false,
		)
		expect(
			page.getByRole('region', { name: 'Records', exact: true }).element().textContent,
		).toContain('0 selected across pages')
		expect(
			page.getByRole('checkbox', { name: 'Select Navigation labels', exact: true }).element(),
		).toHaveProperty('checked', false)
	})

	it('sorts stable rows, expands notes, filters to empty and recovers without losing controls', async () => {
		await buildShowcase()
		await clickAccessibleWithin('Records', 'button', 'Effort')
		expect(readPerception('Records status')).toContain('Sorted by effort, ascending')
		await clickAccessibleWithin('Records', 'button', 'Details Navigation labels')
		expect(
			page.getByRole('region', { name: 'Records', exact: true }).element().textContent,
		).toContain('WK-101')
		await typeAccessible('Find by title', 'no such sample')
		expect(
			page.getByRole('region', { name: 'Records', exact: true }).element().textContent,
		).toContain('No records match these filters')
		expect(readPerception('Records status')).toBe('0 matching records.')
		await clickAccessibleWithin('Records', 'button', 'Clear filters')
		expect(readPerception('Records status')).toBe('8 matching records.')
		await page.getByRole('combobox', { name: 'Rows per page', exact: true }).selectOptions('10')
		expect(page.getByRole('checkbox', { name: /^Select (?!this page)/ }).elements()).toHaveLength(8)
	})
})

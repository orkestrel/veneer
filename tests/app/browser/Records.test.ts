import { clickAccessibleWithin, readPerception, typeAccessible } from '@orkestrel/test/browser'
import { requireValue, waitForCondition } from '@orkestrel/test'
import { afterEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { buildShowcase, destroyShowcase } from '../../setupBrowser.js'

afterEach(destroyShowcase)

describe('Records', () => {
	it('filters by status, selects the visible page, and cycles the remaining sortable headers', async () => {
		await buildShowcase()
		await page
			.getByRole('navigation', { name: 'Examples', exact: true })
			.getByRole('link', { name: 'Records', exact: true })
			.click()
		await waitForCondition(
			'records destination is active',
			() =>
				document.querySelector('[data-workbench-screen=records]')?.hasAttribute('hidden') === false,
		)
		const region = page.getByRole('region', { name: 'Review the work', exact: true })
		await region.getByRole('combobox', { name: 'Status', exact: true }).selectOptions('Reviewed')
		expect(readPerception('Records status')).toBe('2 matching records.')
		await clickAccessibleWithin('Review the work', 'checkbox', 'Select this page')
		expect(region.element().textContent).toContain('2 selected across pages')
		await clickAccessibleWithin('Review the work', 'button', 'Mark selected reviewed')
		expect(
			region
				.getByRole('row', { name: /Narrow layout review/u })
				.getByRole('cell', { name: 'Reviewed', exact: true })
				.element().textContent,
		).toBe('Reviewed')
		expect(
			region
				.getByRole('row', { name: /Reference inventory/u })
				.getByRole('cell', { name: 'Reviewed', exact: true })
				.element().textContent,
		).toBe('Reviewed')
		await clickAccessibleWithin('Review the work', 'button', 'Undo review')
		expect(
			region
				.getByRole('row', { name: /Narrow layout review/u })
				.getByRole('cell', { name: 'Reviewed', exact: true })
				.element().textContent,
		).toBe('Reviewed')
		expect(
			region
				.getByRole('row', { name: /Reference inventory/u })
				.getByRole('cell', { name: 'Reviewed', exact: true })
				.element().textContent,
		).toBe('Reviewed')
		await clickAccessibleWithin('Review the work', 'button', 'Clear filters')
		expect(region.element().textContent).toContain('2 selected across pages')
		for (const title of ['Title', 'Updated']) {
			await clickAccessibleWithin('Review the work', 'button', title)
			await waitForCondition(
				'ascending header is projected',
				() =>
					region
						.getByRole('columnheader', { name: title, exact: true })
						.element()
						.getAttribute('aria-sort') === 'ascending',
			)
			await clickAccessibleWithin('Review the work', 'button', title)
			await waitForCondition(
				'descending header is projected',
				() =>
					region
						.getByRole('columnheader', { name: title, exact: true })
						.element()
						.getAttribute('aria-sort') === 'descending',
			)
			await clickAccessibleWithin('Review the work', 'button', title)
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
		await page
			.getByRole('navigation', { name: 'Examples', exact: true })
			.getByRole('link', { name: 'Records', exact: true })
			.click()
		await waitForCondition(
			'records destination is active',
			() =>
				document.querySelector('[data-workbench-screen=records]')?.hasAttribute('hidden') === false,
		)
		await clickAccessibleWithin('Review the work', 'checkbox', 'Select Navigation labels')
		await clickAccessibleWithin('Review the work', 'button', 'Next')
		await clickAccessibleWithin('Review the work', 'checkbox', 'Select Theme contrast')
		expect(
			page.getByRole('region', { name: 'Review the work', exact: true }).element().textContent,
		).toContain('2 selected across pages')
		await clickAccessibleWithin('Review the work', 'button', 'Mark selected reviewed')
		expect(readPerception('Records status')).toContain('2 selected records marked reviewed')
		const region = page.getByRole('region', { name: 'Review the work', exact: true })
		const theme = region.getByRole('row', { name: /Theme contrast/u })
		expect(theme.element().getAttribute('data-table-key')).toBe('WK-106')
		expect(theme.getByRole('cell', { name: 'Reviewed', exact: true }).element().textContent).toBe(
			'Reviewed',
		)
		expect(theme.getByRole('checkbox').element()).toHaveProperty('checked', true)
		expect(
			region
				.getByRole('row', { name: /Release notes/u })
				.getByRole('cell', { name: 'Open', exact: true })
				.element().textContent,
		).toBe('Open')
		await clickAccessibleWithin('Review the work', 'button', 'Previous')
		const navigation = region.getByRole('row', { name: /Navigation labels/u })
		expect(navigation.element().getAttribute('data-table-key')).toBe('WK-101')
		expect(
			navigation.getByRole('cell', { name: 'Reviewed', exact: true }).element().textContent,
		).toBe('Reviewed')
		expect(navigation.getByRole('checkbox').element()).toHaveProperty('checked', true)
		expect(
			region
				.getByRole('row', { name: /Narrow layout review/u })
				.getByRole('cell', { name: 'Reviewed', exact: true })
				.element().textContent,
		).toBe('Reviewed')
		await clickAccessibleWithin('Review the work', 'button', 'Undo review')
		expect(readPerception('Records status')).toContain('Previous statuses restored')
		expect(navigation.getByRole('cell', { name: 'Open', exact: true }).element().textContent).toBe(
			'Open',
		)
		expect(navigation.getByRole('checkbox').element()).toHaveProperty('checked', true)
		expect(
			region
				.getByRole('row', { name: /Narrow layout review/u })
				.getByRole('cell', { name: 'Reviewed', exact: true })
				.element().textContent,
		).toBe('Reviewed')
		await clickAccessibleWithin('Review the work', 'button', 'Next')
		expect(
			theme.getByRole('cell', { name: 'In progress', exact: true }).element().textContent,
		).toBe('In progress')
		expect(theme.getByRole('checkbox').element()).toHaveProperty('checked', true)
		expect(
			region
				.getByRole('row', { name: /Release notes/u })
				.getByRole('cell', { name: 'Open', exact: true })
				.element().textContent,
		).toBe('Open')
		await clickAccessibleWithin('Review the work', 'button', 'Reset example')
		await waitForCondition(
			'reset selection is projected',
			() =>
				document.querySelector<HTMLInputElement>(
					'#records input[aria-label="Select Navigation labels"]',
				)?.checked === false,
		)
		expect(
			page.getByRole('region', { name: 'Review the work', exact: true }).element().textContent,
		).toContain('0 selected across pages')
		expect(
			page.getByRole('checkbox', { name: 'Select Navigation labels', exact: true }).element(),
		).toHaveProperty('checked', false)
	})

	it('keeps the native page-size label and control together at narrow and declared widths', async () => {
		await buildShowcase()
		await page
			.getByRole('navigation', { name: 'Examples', exact: true })
			.getByRole('link', { name: 'Records', exact: true })
			.click()
		await waitForCondition(
			'records destination is active',
			() =>
				document.querySelector('[data-workbench-screen=records]')?.hasAttribute('hidden') === false,
		)
		const original = { width: innerWidth, height: innerHeight }
		try {
			for (const width of [
				320, 390, 575, 576, 577, 767, 768, 769, 991, 992, 993, 1199, 1200, 1201, 1280,
			]) {
				await page.viewport(width, 900)
				for (const theme of ['light', 'dark']) {
					document.documentElement.setAttribute('data-bs-theme', theme)
					const select = page
						.getByRole('combobox', { name: 'Rows per page', exact: true })
						.element()
					if (!(select instanceof HTMLSelectElement)) throw new Error('Rows per page is not native')
					const label = requireValue(select.labels?.item(0))
					const text = document.createRange()
					text.selectNodeContents(requireValue(label.firstChild))
					const lines = Array.from(text.getClientRects())
					expect(lines, `${theme}/${width}: label line count`).toHaveLength(1)
					const line = requireValue(lines[0])
					const control = select.getBoundingClientRect()
					expect(line.right).toBeLessThan(control.left)
					expect(line.top).toBeGreaterThanOrEqual(control.top)
					expect(line.bottom).toBeLessThanOrEqual(control.bottom)
					expect(label.getBoundingClientRect().width).toBeLessThanOrEqual(width)
					expect(label.closest('.table-responsive')).toBeNull()
					expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(width)
					console.info(
						'Records paging grouping',
						JSON.stringify({
							theme,
							width,
							label: label.getBoundingClientRect().toJSON(),
							control: control.toJSON(),
							lines: lines.map((rectangle) => rectangle.toJSON()),
						}),
					)
				}
			}
		} finally {
			await page.viewport(original.width, original.height)
		}
	})

	it('sorts stable rows, expands notes, filters to empty and recovers without losing controls', async () => {
		await buildShowcase()
		await page
			.getByRole('navigation', { name: 'Examples', exact: true })
			.getByRole('link', { name: 'Records', exact: true })
			.click()
		await waitForCondition(
			'records destination is active',
			() =>
				document.querySelector('[data-workbench-screen=records]')?.hasAttribute('hidden') === false,
		)
		await clickAccessibleWithin('Review the work', 'button', 'Effort')
		expect(readPerception('Records status')).toContain('Sorted by effort, ascending')
		await clickAccessibleWithin('Review the work', 'button', 'Details Navigation labels')
		expect(
			page.getByRole('region', { name: 'Review the work', exact: true }).element().textContent,
		).toContain('WK-101')
		await typeAccessible('Find by title', 'no such sample')
		expect(
			page.getByRole('region', { name: 'Review the work', exact: true }).element().textContent,
		).toContain('No records match these filters')
		expect(readPerception('Records status')).toBe('0 matching records.')
		await clickAccessibleWithin('Review the work', 'button', 'Clear filters')
		expect(readPerception('Records status')).toBe('8 matching records.')
		await page.getByRole('combobox', { name: 'Rows per page', exact: true }).selectOptions('10')
		expect(page.getByRole('checkbox', { name: /^Select (?!this page)/ }).elements()).toHaveLength(8)
	})
})

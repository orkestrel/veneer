import { requireValue, waitForCondition } from '@orkestrel/test'
import { readPerception, readText } from '@orkestrel/test/browser'
import { describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { buildShowcase, destroyShowcase, enterPage } from '../../setupBrowser.js'

describe('Dispatch', () => {
	it('resolves every exception into Activity without changing shipment status', async () => {
		try {
			await page.viewport(1280, 900)
			await buildShowcase()
			await enterPage('Dispatch')
			await page.getByRole('tab', { name: 'Exceptions', exact: true }).click()
			await page
				.getByRole('button', { name: 'Resolve Customs document check', exact: true })
				.click()
			expect(readPerception('Dispatch status')).toBe(
				'Customs document check resolved. 2 open exceptions left; Activity lists the change.',
			)
			await page.getByRole('button', { name: 'Resolve Carrier delay', exact: true }).click()
			expect(readPerception('Dispatch status')).toBe(
				'Carrier delay resolved. 1 open exception left; Activity lists the change.',
			)
			await page
				.getByRole('button', { name: 'Resolve Delivery contact missing', exact: true })
				.click()
			expect(readPerception('Dispatch status')).toBe(
				'Delivery contact missing resolved. No open exceptions left; Activity lists the change.',
			)
			expect(
				readText(page.getByRole('tabpanel', { name: 'Exceptions', exact: true }).element()),
			).toContain('No open exceptions. Resolved items stay in Activity.')
			await page.getByRole('tab', { name: 'Overview', exact: true }).click()
			await expect
				.element(page.getByRole('region', { name: 'Activity', exact: true }))
				.toHaveTextContent('Resolved: Customs document check for HL-24073.')
			await page.getByRole('tab', { name: 'Shipments', exact: true }).click()
			await expect
				.element(
					page
						.getByRole('row')
						.filter({ has: page.getByRole('rowheader', { name: 'HL-24073', exact: true }) }),
				)
				.toHaveTextContent('At customs')
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})

	it('applies each saved view and reaches Mail through Switch to', async () => {
		try {
			await page.viewport(1280, 900)
			await buildShowcase()
			await enterPage('Dispatch')
			await page.getByRole('button', { name: 'Saved views', exact: true }).click()
			await page.getByRole('button', { name: 'Delayed', exact: true }).click()
			expect(readPerception('Dispatch status')).toBe('Delayed view: 3 shipments.')
			await expect
				.element(page.getByRole('checkbox', { name: 'Select HL-24072', exact: true }))
				.toBeVisible()
			expect(
				page.getByRole('checkbox', { name: 'Select HL-24071', exact: true }).elements(),
			).toHaveLength(0)
			await page.getByRole('button', { name: 'Due today', exact: true }).click()
			expect(readPerception('Dispatch status')).toBe(
				"Due today: 3 shipments with an ETA on 12 Oct, the sample's dispatch day.",
			)
			await expect
				.element(page.getByRole('checkbox', { name: 'Select HL-24071', exact: true }))
				.toBeVisible()
			expect(
				page.getByRole('checkbox', { name: 'Select HL-24072', exact: true }).elements(),
			).toHaveLength(0)
			await page.getByRole('button', { name: 'All', exact: true }).click()
			expect(readPerception('Dispatch status')).toBe('All shipments: 12 shipments.')
			const navbar = page.getByRole('navigation', { name: 'Harborline Dispatch', exact: true })
			await navbar.getByRole('button', { name: 'Switch to', exact: true }).click()
			await navbar.getByRole('link', { name: 'Mail', exact: true }).click()
			await waitForCondition(
				'Switch to arrives at Mail',
				() => document.title === 'Mail · Veneer showcase',
			)
			expect(
				page.getByRole('searchbox', { name: 'Search mail', exact: true }).elements(),
			).toHaveLength(1)
			expect(
				page.getByRole('searchbox', { name: 'Find shipment', exact: true }).elements(),
			).toHaveLength(0)
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})

	it('keeps the level container at its tallest pane when the active tab changes at 1280', async () => {
		try {
			await page.viewport(1280, 900)
			await buildShowcase()
			await enterPage('Dispatch')
			const overview = page.getByRole('tabpanel', { name: 'Overview', exact: true }).element()
			const level = requireValue(overview.parentElement)
			const height = level.getBoundingClientRect().height
			expect(level.classList.contains('level')).toBe(true)
			expect(getComputedStyle(level).display).toBe('grid')
			expect(height).toBeGreaterThan(0)
			expect(height).toBe(
				Math.max(...Array.from(level.children, (pane) => pane.getBoundingClientRect().height)),
			)
			const control = page.getByRole('tablist', { name: 'Dispatch views', exact: true }).element()
			expect(control.classList.contains('level')).toBe(false)
			expect(control.getBoundingClientRect().height).toBeLessThan(height)
			await page.getByRole('tab', { name: 'Shipments', exact: true }).click()
			await expect
				.element(page.getByRole('tab', { name: 'Shipments', exact: true }))
				.toHaveAttribute('aria-selected', 'true')
			expect(level.getBoundingClientRect().height).toBe(height)
			await page.getByRole('tab', { name: 'Exceptions', exact: true }).click()
			await expect
				.element(page.getByRole('tab', { name: 'Exceptions', exact: true }))
				.toHaveAttribute('aria-selected', 'true')
			expect(level.getBoundingClientRect().height).toBe(height)
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})

	it('reprices every period metric while route performance stays fixed', async () => {
		try {
			await page.viewport(1280, 900)
			await buildShowcase()
			await enterPage('Dispatch')
			const routes = page.getByRole('table', {
				name: 'Sample on-time arrivals by route',
				exact: true,
			})
			const control = readText(routes.element())
			await page.getByRole('combobox', { name: 'Period', exact: true }).selectOptions('week')
			expect(readPerception('Dispatch status')).toBe("Showing this week's figures.")
			expect(
				readText(
					requireValue(
						page.getByRole('heading', { name: 'Shipments out', exact: true }).element()
							.parentElement?.parentElement,
					),
				),
			).toContain('842')
			expect(
				readText(
					requireValue(
						page.getByRole('heading', { name: 'On time', exact: true }).element().parentElement
							?.parentElement,
					),
				),
			).toContain('94%')
			expect(
				readText(
					requireValue(
						page.getByRole('heading', { name: 'Open exceptions', exact: true }).element()
							.parentElement?.parentElement,
					),
				),
			).toContain('11')
			expect(
				readText(
					requireValue(
						page.getByRole('heading', { name: 'Parcels', exact: true }).element().parentElement
							?.parentElement,
					),
				),
			).toContain('12,340')
			await page.getByRole('combobox', { name: 'Period', exact: true }).selectOptions('month')
			expect(readPerception('Dispatch status')).toBe("Showing this month's figures.")
			expect(
				readText(
					requireValue(
						page.getByRole('heading', { name: 'Shipments out', exact: true }).element()
							.parentElement?.parentElement,
					),
				),
			).toContain('3,480')
			await page.getByRole('combobox', { name: 'Period', exact: true }).selectOptions('today')
			expect(readPerception('Dispatch status')).toBe("Showing today's figures.")
			expect(
				readText(
					requireValue(
						page.getByRole('heading', { name: 'Shipments out', exact: true }).element()
							.parentElement?.parentElement,
					),
				),
			).toContain('128')
			expect(readText(routes.element())).toBe(control)
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})

	it('filters and pages shipments while retaining selection outside the visible page', async () => {
		try {
			await page.viewport(1280, 900)
			await buildShowcase()
			await enterPage('Dispatch')
			await page.getByRole('tab', { name: 'Shipments', exact: true }).click()
			await page.getByRole('checkbox', { name: 'Select HL-24071', exact: true }).click()
			expect(
				page.getByRole('checkbox', { name: 'Select HL-24072', exact: true }).element(),
			).toHaveProperty('checked', false)
			await page
				.getByRole('navigation', { name: 'Shipment pages', exact: true })
				.getByRole('button', { name: 'Next', exact: true })
				.click()
			await waitForCondition(
				'the second shipment page renders',
				() =>
					page.getByRole('checkbox', { name: 'Select HL-24076', exact: true }).elements().length ===
					1,
			)
			expect(
				readText(page.getByRole('navigation', { name: 'Shipment pages', exact: true }).element()),
			).toContain('6–10 of 12 shipments · Page 2 of 3')
			await page.getByRole('checkbox', { name: 'Select this page', exact: true }).click()
			for (const checkbox of page.getByRole('checkbox', { name: /^Select HL-/u }).elements())
				expect(checkbox).toHaveProperty('checked', true)
			await page
				.getByRole('navigation', { name: 'Shipment pages', exact: true })
				.getByRole('button', { name: 'Previous', exact: true })
				.click()
			await waitForCondition(
				'the selected shipment returns',
				() =>
					page.getByRole('checkbox', { name: 'Select HL-24071', exact: true }).elements().length ===
					1,
			)
			expect(
				page.getByRole('checkbox', { name: 'Select HL-24071', exact: true }).element(),
			).toHaveProperty('checked', true)
			expect(
				page.getByRole('checkbox', { name: 'Select HL-24072', exact: true }).element(),
			).toHaveProperty('checked', false)
			await page.getByRole('searchbox', { name: 'Find shipment', exact: true }).fill('Rotterdam')
			await waitForCondition(
				'the shipment search renders one result',
				() => readPerception('Dispatch status') === '1 shipment matches.',
			)
			expect(
				readText(page.getByRole('region', { name: 'Shipments', exact: true }).element()),
			).toContain('HL-24072')
			expect(
				page.getByRole('checkbox', { name: 'Select HL-24071', exact: true }).elements(),
			).toHaveLength(0)
			await page.getByRole('combobox', { name: 'Status', exact: true }).selectOptions('Delivered')
			expect(readPerception('Dispatch status')).toBe(
				'No shipments match these filters. Clear the filters to see every shipment.',
			)
			expect(
				readText(page.getByRole('navigation', { name: 'Shipment pages', exact: true }).element()),
			).toContain('No matching shipments')
			await page.getByRole('button', { name: 'Clear', exact: true }).click()
			expect(readPerception('Dispatch status')).toBe('Filters cleared. 12 shipments.')
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})

	it('copies only beside its row and marks a delivery through Actions with Undo', async () => {
		try {
			await page.viewport(1280, 900)
			await buildShowcase()
			await enterPage('Dispatch')
			await page.getByRole('tab', { name: 'Shipments', exact: true }).click()
			const copy = page.getByRole('button', { name: 'Copy HL-24071', exact: true })
			const output = requireValue(copy.element().nextElementSibling)
			const other = requireValue(
				page.getByRole('button', { name: 'Copy HL-24072', exact: true }).element()
					.nextElementSibling,
			)
			const status = readPerception('Dispatch status')
			await copy.click()
			await waitForCondition(
				'the copied row reports beside its button',
				() => readText(output) === 'Copied',
			)
			expect(readText(output)).toBe('Copied')
			expect(readText(other)).toBe('')
			expect(readPerception('Dispatch status')).toBe(status)
			await page.getByRole('button', { name: 'Actions for HL-24071', exact: true }).click()
			await page
				.getByRole('row')
				.filter({ has: page.getByRole('rowheader', { name: 'HL-24071', exact: true }) })
				.getByRole('button', { name: 'Mark delivered', exact: true })
				.click()
			await waitForCondition(
				'the row delivery is announced',
				() =>
					readPerception('Dispatch status') ===
					'1 shipment marked delivered. Undo is in the notification.',
			)
			expect(
				readText(
					page
						.getByRole('row')
						.filter({ has: page.getByRole('rowheader', { name: 'HL-24071', exact: true }) })
						.element(),
				),
			).toContain('Delivered')
			expect(
				readText(
					page
						.getByRole('row')
						.filter({ has: page.getByRole('rowheader', { name: 'HL-24072', exact: true }) })
						.element(),
				),
			).toContain('Delayed')
			await page.getByRole('button', { name: 'Undo', exact: true }).click()
			expect(readPerception('Dispatch status')).toBe(
				'Delivery undone. 1 shipment returns to the previous status.',
			)
			expect(
				readText(
					page
						.getByRole('row')
						.filter({ has: page.getByRole('rowheader', { name: 'HL-24071', exact: true }) })
						.element(),
				),
			).toContain('In transit')
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})
})

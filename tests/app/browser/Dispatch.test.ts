import { waitForCondition } from '@orkestrel/test'
import { readPerception, readText } from '@orkestrel/test/browser'
import { afterEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { COMPONENT_WAIT, buildShowcase, enterPage, resetShowcase } from '../../setupBrowser.js'

const VIEWPORT = Object.freeze({ width: innerWidth, height: innerHeight })

describe('Dispatch', () => {
	afterEach(() => resetShowcase(VIEWPORT))

	// AF
	it('names the narrow drawer and its trigger Views', async () => {
		await page.viewport(390, 844)
		await buildShowcase()
		await enterPage('Dispatch')
		await page.getByRole('button', { name: 'Views', exact: true }).click()
		await expect.element(page.getByRole('dialog', { name: 'Views', exact: true })).toBeVisible()
		await page.getByRole('button', { name: 'Close views', exact: true }).click()
		await waitForCondition(
			'closing Views returns focus to its trigger',
			() =>
				document.activeElement ===
				page.getByRole('button', { name: 'Views', exact: true }).element(),
			COMPONENT_WAIT,
		)
	})

	it('resolves every exception into Activity without changing shipment status', async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
		await enterPage('Dispatch')
		await page.getByRole('tab', { name: 'Exceptions', exact: true }).click()
		expect(document.querySelectorAll('[data-dispatch-exception-item] h3 svg')).toHaveLength(3)
		const customs = page.getByRole('button', {
			name: 'Resolve Customs document check',
			exact: true,
		})
		const width = customs.element().getBoundingClientRect().width
		await customs.click()
		expect(readPerception('Dispatch status')).toBe(
			'Press Resolve again to resolve Customs document check. It cannot be reopened.',
		)
		expect(customs.element().getBoundingClientRect().width).toBe(width)
		expect([...customs.element().classList]).toStrictEqual(['btn', 'btn-sm', 'btn-danger'])
		await customs.click()
		expect(readPerception('Dispatch status')).toBe(
			'Customs document check resolved. 2 open exceptions left; Activity lists the change.',
		)
		await page.getByRole('button', { name: 'Resolve Carrier delay', exact: true }).click()
		await page.getByRole('button', { name: 'Resolve Carrier delay', exact: true }).click()
		expect(readPerception('Dispatch status')).toBe(
			'Carrier delay resolved. 1 open exception left; Activity lists the change.',
		)
		await page
			.getByRole('button', { name: 'Resolve Delivery contact missing', exact: true })
			.click()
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
			.element(
				page
					.getByRole('region', { name: 'Activity', exact: true })
					.getByText('Resolved: Customs document check for HL-24073.', { exact: true }),
			)
			.toHaveTextContent('Resolved: Customs document check for HL-24073.')
		await page.getByRole('tab', { name: 'Shipments', exact: true }).click()
		await expect
			.element(
				page
					.getByRole('row')
					.filter({ has: page.getByRole('rowheader', { name: 'HL-24073', exact: true }) })
					.getByRole('cell', { name: 'At customs', exact: true }),
			)
			.toHaveTextContent('At customs')
	})
})

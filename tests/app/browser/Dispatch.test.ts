import { requireValue, waitForCondition } from '@orkestrel/test'
import { readPerception, readStyle, readText } from '@orkestrel/test/browser'
import { createVeneerToaster } from '@src/browser'
import { afterEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import {
	COMPONENT_WAIT,
	LONG_RECEIPT,
	buildShowcase,
	collectShownToasts,
	enterPage,
	readToastFit,
	resetShowcase,
} from '../../setupBrowser.js'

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

	it('stops a long receipt at five lines and keeps its Undo and close buttons whole at 320 px', async () => {
		await page.viewport(320, 844)
		await buildShowcase()
		await enterPage('Dispatch')
		const host = requireValue(document.querySelector<HTMLElement>('[data-dispatch-notifications]'))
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

	it('marks Shipments as the one active entry while a saved view narrows it', async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
		await enterPage('Dispatch')
		await page.getByRole('button', { name: 'Due today', exact: true }).click()
		const sidebar = requireValue(document.querySelector<HTMLElement>('[data-dispatch-sidebar]'))
		expect([...sidebar.querySelectorAll('.active')].map(readText)).toStrictEqual(['Shipments'])
		await expect
			.element(page.getByRole('button', { name: 'Due today', exact: true }))
			.toHaveAttribute('aria-current', 'true')
		expect(readPerception('Dispatch status')).toContain('Due today: 3 shipments')
		await page.getByRole('button', { name: 'Clear', exact: true }).click()
		await expect
			.element(page.getByRole('button', { name: 'All', exact: true }))
			.toHaveAttribute('aria-current', 'true')
		expect(readPerception('Dispatch status')).toBe('Filters cleared. 12 shipments.')
	})

	it('resolves every exception into Activity without changing shipment status', async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
		await enterPage('Dispatch')
		await page.getByRole('tab', { name: 'Exceptions', exact: true }).click()
		expect(document.querySelectorAll('[data-dispatch-exception-item] h3 .status-dot')).toHaveLength(
			3,
		)
		const customs = page.getByRole('button', {
			name: 'Resolve Customs document check',
			exact: true,
		})
		const width = customs.element().getBoundingClientRect().width
		await customs.click()
		expect(readPerception('Dispatch status')).toBe('Press Resolve again. It cannot be reopened.')
		expect(customs.element().getBoundingClientRect().width).toBe(width)
		expect([...customs.element().classList]).toStrictEqual(['btn', 'btn-sm', 'btn-danger'])
		await customs.click()
		expect(readPerception('Dispatch status')).toBe('Customs document check resolved. 2 left.')
		await page.getByRole('button', { name: 'Resolve Carrier delay', exact: true }).click()
		await page.getByRole('button', { name: 'Resolve Carrier delay', exact: true }).click()
		expect(readPerception('Dispatch status')).toBe('Carrier delay resolved. 1 left.')
		await page
			.getByRole('button', { name: 'Resolve Delivery contact missing', exact: true })
			.click()
		await page
			.getByRole('button', { name: 'Resolve Delivery contact missing', exact: true })
			.click()
		expect(readPerception('Dispatch status')).toBe('Delivery contact missing resolved. None left.')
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

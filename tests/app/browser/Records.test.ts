import { readPerception } from '@orkestrel/test/browser'
import { requireValue, waitForCondition } from '@orkestrel/test'
import { afterEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import {
	applyTheme,
	buildShowcase,
	resetShowcase,
	settleShowcaseScroll,
} from '../../setupBrowser.js'

const VIEWPORT = Object.freeze({ width: innerWidth, height: innerHeight })

describe('Records', () => {
	afterEach(() => resetShowcase(VIEWPORT))

	it.each(['dark'])(
		'shows record identity and selection on normal narrow arrival in %s',
		async (theme) => {
			await page.viewport(390, 844)
			await buildShowcase()
			await applyTheme(theme)
			await page
				.getByRole('navigation', { name: 'Examples', exact: true })
				.getByRole('link', { name: 'Records', exact: true })
				.click()
			await waitForCondition(
				'Records arrival focuses its heading',
				() => document.activeElement?.id === 'records-title',
			)
			await settleShowcaseScroll()
			const row = page.getByRole('row', { name: /Navigation labels/u })
			const identity = row.getByRole('rowheader').element()
			const header = page.getByRole('banner').element().getBoundingClientRect()
			const subjects = [
				requireValue(identity.firstElementChild),
				requireValue(identity.lastElementChild),
				row.getByRole('checkbox', { name: 'Select Navigation labels', exact: true }).element(),
			]
			expect(identity.textContent).toBe('Navigation labelsWK-101')
			expect(getComputedStyle(requireValue(identity.firstElementChild)).whiteSpace).toBe('nowrap')
			expect(getComputedStyle(requireValue(identity.lastElementChild)).whiteSpace).toBe('normal')
			for (const subject of subjects) {
				const box = subject.getBoundingClientRect()
				expect(box.width).toBeGreaterThan(0)
				expect(box.top).toBeGreaterThanOrEqual(header.bottom)
				expect(box.bottom).toBeLessThanOrEqual(844)
				expect(box.left).toBeGreaterThanOrEqual(0)
				expect(box.right).toBeLessThanOrEqual(390)
			}
			expect(readPerception('Review the work')).toContain('0 selected across pages')
		},
	)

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
		const region = page.getByRole('region', { name: 'Review the work', exact: true })
		await region.getByRole('checkbox', { name: 'Select Navigation labels', exact: true }).click()
		await region.getByRole('button', { name: 'Next', exact: true }).click()
		await region.getByRole('checkbox', { name: 'Select Theme contrast', exact: true }).click()
		expect(region.element().textContent).toContain('2 selected across pages')
		await region.getByRole('button', { name: 'Mark reviewed', exact: true }).click()
		expect(readPerception('Records status')).toContain('2 selected records marked reviewed')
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
		await region.getByRole('button', { name: 'Previous', exact: true }).click()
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
		await region.getByRole('button', { name: 'Undo', exact: true }).click()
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
		await region.getByRole('button', { name: 'Next', exact: true }).click()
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
		await region.getByRole('button', { name: 'Reset', exact: true }).click()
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
})

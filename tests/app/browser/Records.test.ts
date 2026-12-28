import { readPerception, readStyle, render } from '@orkestrel/test/browser'
import { captureError, requireValue, waitForCondition } from '@orkestrel/test'
import { TRUSTED_MARKUP_POLICY } from '@src/browser'
import { afterEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { Records } from '../../../app/browser/Records.js'
import {
	applyTheme,
	buildShowcase,
	enterExample,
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
			// Nothing is selected on arrival, so the bar shows its caption and no count.
			expect(readPerception('Review the work')).toContain('Select this page')
			expect(readPerception('Review the work')).not.toContain('selected')
		},
	)

	it('keeps Clear search in place while Reset is armed, so a press on it clears the search', async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
		await enterExample('Records')
		const region = page.getByRole('region', { name: 'Review the work', exact: true })
		const search = region.getByRole('searchbox', { name: 'Find by title', exact: true })
		const clear = region.getByRole('button', { name: 'Clear search', exact: true })
		const reset = requireValue(document.querySelector<HTMLButtonElement>('[data-record-reset]'))
		await region.getByRole('checkbox', { name: 'Select Navigation labels', exact: true }).click()
		await region.getByRole('button', { name: 'Review', exact: true }).click()
		expect(clear.elements()).toHaveLength(0)
		await search.fill('navigation')
		expect(readPerception('Records status')).toBe('1 matching record.')
		clear.element().scrollIntoView({ block: 'center', behavior: 'instant' })
		const rest = clear.element().getBoundingClientRect().toJSON()
		await userEvent.click(reset)
		expect(reset.hasAttribute('data-vn-armed')).toBe(true)
		expect(clear.element().getBoundingClientRect().toJSON()).toStrictEqual(rest)
		await expect.element(reset).toHaveAccessibleName('Reset')
		expect([...reset.classList]).toStrictEqual(['btn', 'btn-danger'])
		expect(readPerception('Records status')).toBe('Press Reset again to drop your reviews.')
		await clear.click()
		expect(search.element()).toHaveProperty('value', '')
		expect(readPerception('Records status')).toBe('8 matching records.')
		expect(reset.hasAttribute('data-vn-armed')).toBe(false)
		expect([...reset.classList]).toStrictEqual(['btn', 'btn-body'])
		// Reset dropped nothing: the review stands.
		expect(
			region
				.getByRole('row', { name: /Navigation labels/u })
				.getByRole('cell', { name: 'Reviewed', exact: true })
				.elements(),
		).toHaveLength(1)
	})

	it.each([390, 1280])(
		'keeps the table and the state line in place through a selection, a review, and an armed Reset at %i px',
		async (width) => {
			await page.viewport(width, 844)
			await buildShowcase()
			await enterExample('Records')
			const region = page.getByRole('region', { name: 'Review the work', exact: true })
			const parts = [
				requireValue(region.element().querySelector<HTMLElement>('table')),
				requireValue(region.element().querySelector<HTMLElement>('[data-record-state] output')),
			]
			const rest = parts.map((part) => [
				part.offsetLeft,
				part.getBoundingClientRect().top + scrollY,
			])
			for (const name of ['Select Navigation labels', 'Select this page'])
				await region.getByRole('checkbox', { name, exact: true }).click()
			await region.getByRole('button', { name: 'Review', exact: true }).click()
			// One of the five records on the page stands reviewed in the sample.
			expect(readPerception('Records status')).toBe('4 selected records marked reviewed.')
			await region.getByRole('button', { name: 'Reset', exact: true }).click()
			expect(readPerception('Records status')).toBe('Press Reset again to drop your reviews.')
			expect(
				parts.map((part) => [part.offsetLeft, part.getBoundingClientRect().top + scrollY]),
			).toStrictEqual(rest)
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
		await region.getByRole('button', { name: 'Review', exact: true }).click()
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
		).not.toContain('selected across pages')
		expect(
			page.getByRole('checkbox', { name: 'Select Navigation labels', exact: true }).element(),
		).toHaveProperty('checked', false)
	})

	it.each([390, 1280])(
		'hides Clear search while the search field shows its placeholder and shows it with text at %i px',
		async (width) => {
			await page.viewport(width, 844)
			await buildShowcase()
			await enterExample('Records')
			const region = page.getByRole('region', { name: 'Review the work', exact: true })
			const field = requireValue(
				region.element().querySelector<HTMLInputElement>('#records-search'),
			)
			const clear = requireValue(
				region
					.element()
					.querySelector<HTMLButtonElement>(
						'button[command="--clear"][commandfor="records-search"]',
					),
			)
			expect(field.placeholder).not.toBe('')
			expect(readStyle(clear, 'visibility')).toBe('hidden')
			await region.getByRole('searchbox', { name: 'Find by title', exact: true }).fill('navigation')
			expect(readStyle(clear, 'visibility')).toBe('visible')
			await userEvent.click(clear)
			expect(field.value).toBe('')
			expect(readStyle(clear, 'visibility')).toBe('hidden')
		},
	)

	it('mounts Records inside a document enforcing require-trusted-types-for script', async () => {
		const root = render(
			`<iframe title="Records trusted" srcdoc="<meta http-equiv='Content-Security-Policy' content=&quot;require-trusted-types-for 'script'; trusted-types ${TRUSTED_MARKUP_POLICY}&quot;><main></main>"></iframe>`,
		)
		const frame = requireValue(root.querySelector('iframe'))
		try {
			await waitForCondition('the strict records page loads', () =>
				Boolean(frame.contentDocument?.querySelector('main')),
			)
			const strictDoc = requireValue(frame.contentDocument)
			const host = requireValue(strictDoc.querySelector<HTMLElement>('main'))
			const refused = captureError(() => {
				host.innerHTML = '<p>raw</p>'
			})
			expect(String(refused)).toContain('TrustedHTML')
			const records = new Records(host)
			try {
				expect(host.querySelectorAll('tbody tr')).toHaveLength(5)
				expect(host.querySelector('[data-record-cell="title"]')?.textContent).toBe(
					'Navigation labels',
				)
			} finally {
				records.destroy()
			}
		} finally {
			root.remove()
		}
	})
})

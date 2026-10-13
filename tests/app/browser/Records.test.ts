import {
	clickAccessibleWithin,
	readPerception,
	readStyle,
	typeAccessible,
} from '@orkestrel/test/browser'
import { requireValue, waitForCondition } from '@orkestrel/test'
import { afterEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import {
	applyTheme,
	buildShowcase,
	destroyShowcase,
	settleShowcaseScroll,
} from '../../setupBrowser.js'

afterEach(destroyShowcase)

describe('Records', () => {
	it.each(['light', 'dark'])(
		'shows record identity and selection on normal narrow arrival in %s',
		async (theme) => {
			const original = { width: innerWidth, height: innerHeight }
			try {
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
				console.info(
					'Records original viewport',
					JSON.stringify({
						theme,
						width: innerWidth,
						height: innerHeight,
						client: document.documentElement.clientWidth,
						scroll: scrollY,
						header: header.toJSON(),
						row: row.element().getBoundingClientRect().toJSON(),
						subjects: subjects.map((subject) => ({
							name: subject.textContent || subject.getAttribute('aria-label'),
							box: subject.getBoundingClientRect().toJSON(),
						})),
					}),
				)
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
			} finally {
				await page.viewport(original.width, original.height)
			}
		},
	)

	it.each(['light', 'dark'])(
		'preserves Records control dimensions and grouping in %s',
		async (theme) => {
			const original = { width: innerWidth, height: innerHeight }
			try {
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
				const region = page.getByRole('region', { name: 'Review the work', exact: true })
				for (const width of [
					320, 390, 575, 576, 577, 767, 768, 769, 991, 992, 993, 1199, 1200, 1201, 1280,
				]) {
					await page.viewport(width, 844)
					await settleShowcaseScroll()
					const search = region.getByRole('searchbox', { name: 'Find by title', exact: true })
					const status = region.getByRole('combobox', { name: 'Status', exact: true })
					const clear = region.getByRole('button', { name: 'Clear', exact: true })
					const review = region.getByRole('button', { name: 'Mark reviewed', exact: true })
					const undo = region.getByRole('button', { name: 'Undo', exact: true })
					const selection = region.getByRole('checkbox', { name: 'Select this page', exact: true })
					const controls = [search, status, clear, review, undo, selection]
					for (const control of controls) {
						const element = control.element()
						const box = element.getBoundingClientRect()
						expect(box.width, `${theme}/${width}: ${element.outerHTML}`).toBeGreaterThan(0)
						expect(box.left).toBeGreaterThanOrEqual(0)
						expect(box.right).toBeLessThanOrEqual(width)
						expect(element.closest('.table-responsive')).toBeNull()
						expect(readStyle(element, 'font-size')).toBe('16px')
						expect(box.height).toBe(
							element instanceof HTMLInputElement && element.type === 'checkbox' ? 16 : 38,
						)
					}
					for (const [index, control] of controls.entries()) {
						const box = control.element().getBoundingClientRect()
						for (const other of controls.slice(index + 1)) {
							const next = other.element().getBoundingClientRect()
							expect(
								box.right <= next.left ||
									next.right <= box.left ||
									box.bottom <= next.top ||
									next.bottom <= box.top,
								`${theme}/${width}: control overlap`,
							).toBe(true)
						}
					}
					expect(status.element().getBoundingClientRect().bottom).toBe(
						clear.element().getBoundingClientRect().bottom,
					)
					expect(
						search.element().getBoundingClientRect().bottom <
							status.element().getBoundingClientRect().top,
					).toBe(width < 768)
					expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(width)
					const comparison = region
						.getByRole('region', { name: 'Records comparison', exact: true })
						.element()
					expect(readStyle(comparison, 'overflow-x')).toBe('auto')
					expect(comparison.getAttribute('tabindex')).toBe('0')
					console.info(
						'Records boundary geometry',
						JSON.stringify({
							theme,
							width,
							search: search.element().getBoundingClientRect().toJSON(),
							status: status.element().getBoundingClientRect().toJSON(),
							clear: clear.element().getBoundingClientRect().toJSON(),
							review: review.element().getBoundingClientRect().toJSON(),
							undo: undo.element().getBoundingClientRect().toJSON(),
						}),
					)
				}
			} finally {
				await page.viewport(original.width, original.height)
			}
		},
		60_000,
	)

	it.each([320, 390, 1280])('keeps Records bulk-state geometry stable at %i', async (width) => {
		const original = { width: innerWidth, height: innerHeight }
		try {
			for (const theme of ['light', 'dark']) {
				await page.viewport(width, 844)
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
				const region = page.getByRole('region', { name: 'Review the work', exact: true })
				const row = region.getByRole('row', { name: /Navigation labels/u })
				const baseline = row.element().getBoundingClientRect().top + scrollY
				const undo = region.getByRole('button', { name: 'Undo', exact: true }).element()
				const undoBox = undo.getBoundingClientRect()
				const undoTop = undoBox.top + scrollY
				const status = page.getByRole('status', { name: 'Records status', exact: true }).element()
				const sizer = requireValue(status.previousElementSibling)
				expect(sizer.textContent).toBe('8 selected records marked reviewed. Undo is available.')
				expect(sizer.getAttribute('aria-hidden')).toBe('true')
				expect(sizer.classList.contains('invisible')).toBe(true)
				expect(getComputedStyle(sizer).visibility).toBe('hidden')
				expect(getComputedStyle(status).visibility).toBe('visible')
				expect(sizer.getBoundingClientRect().height).toBeGreaterThan(0)
				for (const { role, name, state } of [
					{ role: 'checkbox', name: 'Select Navigation labels', state: 'selected' },
					{ role: 'button', name: 'Mark reviewed', state: 'reviewed' },
					{ role: 'button', name: 'Undo', state: 'undo' },
				]) {
					await clickAccessibleWithin('Review the work', role, name)
					await settleShowcaseScroll()
					expect(status.getBoundingClientRect().height).toBeLessThanOrEqual(
						sizer.getBoundingClientRect().height,
					)
					expect(
						row.element().getBoundingClientRect().top + scrollY,
						`${theme}/${width}/${state}: row position`,
					).toBeCloseTo(baseline, 1)
					expect(undo.getBoundingClientRect().top + scrollY).toBeCloseTo(undoTop, 1)
					expect(undo.getBoundingClientRect().width).toBe(undoBox.width)
					expect(undo.getBoundingClientRect().height).toBe(undoBox.height)
					expect(row.getByRole('checkbox').element()).toHaveProperty('checked', true)
					expect(region.element().textContent).toContain('1 selected across pages')
					expect(
						row
							.getByRole('cell', {
								name: state === 'reviewed' ? 'Reviewed' : 'Open',
								exact: true,
							})
							.element().textContent,
					).toBe(state === 'reviewed' ? 'Reviewed' : 'Open')
					console.info(
						'Records bulk stability',
						JSON.stringify({ theme, width, state, row: baseline, undo: undoTop }),
					)
				}
				await typeAccessible('Find by title', 'no such sample')
				await waitForCondition(
					'Records filtered empty',
					() => readPerception('Records status') === '0 matching records.',
				)
				expect(readPerception('Review the work')).toContain(
					'No records match these filters. Clear the filters to restore the sample records.',
				)
				await clickAccessibleWithin('Review the work', 'button', 'Clear')
				await waitForCondition(
					'Records restored',
					() => readPerception('Records status') === '8 matching records.',
				)
				expect(row.element().getBoundingClientRect().top + scrollY).toBeCloseTo(baseline, 1)
				await clickAccessibleWithin('Review the work', 'button', 'Reset')
			}
		} finally {
			await page.viewport(original.width, original.height)
		}
	})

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
		await clickAccessibleWithin('Review the work', 'button', 'Mark reviewed')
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
		await clickAccessibleWithin('Review the work', 'button', 'Undo')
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
		await clickAccessibleWithin('Review the work', 'button', 'Clear')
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
		await clickAccessibleWithin('Review the work', 'button', 'Mark reviewed')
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
		await clickAccessibleWithin('Review the work', 'button', 'Undo')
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
		await clickAccessibleWithin('Review the work', 'button', 'Reset')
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
		await clickAccessibleWithin('Review the work', 'button', 'Clear')
		expect(readPerception('Records status')).toBe('8 matching records.')
		await page.getByRole('combobox', { name: 'Rows per page', exact: true }).selectOptions('10')
		expect(page.getByRole('checkbox', { name: /^Select (?!this page)/ }).elements()).toHaveLength(8)
	})
})

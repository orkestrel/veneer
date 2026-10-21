import {
	clickAccessibleWithin,
	describeTree,
	isRendered,
	readContrast,
	readName,
	readPerception,
	readStyle,
	typeAccessible,
	parseCSSColor,
	waitForAnimations,
	waitForFrame,
	sendProtocol,
	readProtocolPoint,
} from '@orkestrel/test/browser'
import { requireValue, waitForCondition } from '@orkestrel/test'
import { afterEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import {
	applyPack,
	applyTheme,
	buildShowcase,
	DOCUMENT_WIDTHS,
	enterExample,
	readBadgeReading,
	readLineBoxes,
	recordBlockSizes,
	resetShowcase,
	settleShowcaseScroll,
} from '../../setupBrowser.js'
import { readSortMark } from '../../setupStyles.js'

const VIEWPORT = Object.freeze({ width: innerWidth, height: innerHeight })

afterEach(() => resetShowcase(VIEWPORT))

describe('Records', () => {
	it.each([320, 360, 390, 440, 768, 991])(
		'lets the Records region follow its rows below lg at %i px',
		async (width) => {
			await page.viewport(width, 844)
			await buildShowcase()
			await enterExample('Records')
			const region = page.getByRole('region', { name: 'Records comparison', exact: true }).element()
			const table = requireValue(region.querySelector('table'))
			expect(region.getBoundingClientRect().height).toBeCloseTo(
				table.getBoundingClientRect().height + 2,
				0,
			)
			const full = region.getBoundingClientRect().height
			await clickAccessibleWithin('Review the work', 'button', 'Next')
			expect(region.getBoundingClientRect().height).toBeLessThan(full)
			expect(region.scrollHeight).toBe(region.clientHeight)
			await page.viewport(992, 844)
			expect(region.getBoundingClientRect().height).toBeCloseTo(422, 0)
			await page.viewport(width, 844)
			expect(region.getBoundingClientRect().height).toBeLessThan(full)
		},
	)

	it.each(DOCUMENT_WIDTHS.filter((width) => width >= 390))(
		'centres the filtered empty block inside its table pane at %s',
		async (width) => {
			await page.viewport(width, 844)
			await buildShowcase()
			await enterExample('Records')
			await typeAccessible('Find by title', 'no such sample')
			const region = page.getByRole('region', { name: 'Records comparison', exact: true }).element()
			const empty = requireValue(region.querySelector('[data-record-empty]'))
			const heading = requireValue(empty.querySelector('h2'))
			const button = requireValue(empty.querySelector('button'))
			const icon = requireValue(empty.querySelector('svg'))
			const pane = region.getBoundingClientRect()
			const top = icon.getBoundingClientRect().top
			const bottom = button.getBoundingClientRect().bottom
			expect(Math.abs((top + bottom) / 2 - (pane.top + pane.bottom) / 2)).toBeLessThan(8)
			expect(
				Math.abs(
					(heading.getBoundingClientRect().left + heading.getBoundingClientRect().right) / 2 -
						(pane.left + pane.right) / 2,
				),
			).toBeLessThan(1)
			expect(region.scrollWidth).toBeLessThanOrEqual(region.clientWidth)
		},
	)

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

	it.each([320, 390, 1280])(
		'keeps Records bulk-state geometry stable at %i',
		async (width) => {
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
					expect(readPerception('Review the work')).toContain('No records match these filters')
					expect(readPerception('Review the work')).toContain(
						'Clear the filters to see every record.',
					)
					await clickAccessibleWithin('Review the work', 'button', 'Clear filters')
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
		},
		30_000,
	)

	it.each([320, 1280])(
		'arms Reset while a review is held, names the loss inside the status sizer, and resets on the second press at %i',
		async (width) => {
			const original = { width: innerWidth, height: innerHeight }
			try {
				await page.viewport(width, 844)
				await buildShowcase()
				await page
					.getByRole('navigation', { name: 'Examples', exact: true })
					.getByRole('link', { name: 'Records', exact: true })
					.click()
				await waitForCondition(
					'records destination is active',
					() =>
						document.querySelector('[data-workbench-screen=records]')?.hasAttribute('hidden') ===
						false,
				)
				const region = page.getByRole('region', { name: 'Review the work', exact: true })
				const navigation = region.getByRole('row', { name: /Navigation labels/u })
				await clickAccessibleWithin('Review the work', 'checkbox', 'Select Navigation labels')
				await clickAccessibleWithin('Review the work', 'button', 'Mark reviewed')
				const status = page.getByRole('status', { name: 'Records status', exact: true }).element()
				const sizer = requireValue(status.previousElementSibling)
				const resting = readPerception('Records status')
				const reset = region.getByRole('button', { name: 'Reset', exact: true }).element()
				await clickAccessibleWithin('Review the work', 'button', 'Reset')
				expect(reset.hasAttribute('data-vn-armed')).toBe(true)
				expect(document.activeElement).toBe(reset)
				expect(
					navigation.getByRole('cell', { name: 'Reviewed', exact: true }).element().textContent,
				).toBe('Reviewed')
				expect(readPerception('Records status')).toBe(
					'Reset drops your reviews. Choose Confirm to reset.',
				)
				// The warning fits the box the sizer reserves, so nothing under the status moves.
				expect(status.getBoundingClientRect().height).toBeLessThanOrEqual(
					sizer.getBoundingClientRect().height,
				)
				await userEvent.keyboard('{Escape}')
				expect(reset.hasAttribute('data-vn-armed')).toBe(false)
				expect(readPerception('Records status')).toBe(resting)
				await clickAccessibleWithin('Review the work', 'button', 'Reset')
				await clickAccessibleWithin('Review the work', 'button', 'Confirm')
				expect(
					navigation.getByRole('cell', { name: 'Open', exact: true }).element().textContent,
				).toBe('Open')
				expect(region.getByRole('button', { name: 'Undo', exact: true }).element()).toHaveProperty(
					'disabled',
					true,
				)
				expect(readPerception('Records status')).toBe('8 matching records.')
			} finally {
				await page.viewport(original.width, original.height)
			}
		},
	)

	it('clears the filters on the first press of Reset while every record matches the sample', async () => {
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
		const reset = region.getByRole('button', { name: 'Reset', exact: true }).element()
		await clickAccessibleWithin('Review the work', 'button', 'Reset')
		expect(reset.hasAttribute('data-vn-armed')).toBe(false)
		expect(readPerception('Records status')).toBe('8 matching records.')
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

	it('names the Rows per page select by its label alone and not by the options it wraps', async () => {
		await buildShowcase()
		await enterExample('Records')
		const select = page.getByRole('combobox', { name: 'Rows per page', exact: true }).element()
		if (!(select instanceof HTMLSelectElement)) throw new Error('Rows per page is not native')
		const label = requireValue(select.labels?.item(0))
		expect(select.labels).toHaveLength(1)
		expect(label.htmlFor).toBe(select.id)
		expect(select.id).not.toBe('')
		// The label holds its words only, so the options never join the name.
		expect(label.contains(select)).toBe(false)
		expect(readName(select)).toBe('Rows per page')
		expect(
			describeTree(select.closest('section') ?? document.body)
				.split('\n')
				.map((line) => line.trim()),
		).toContain('combobox "Rows per page"')
		// Control: a select wrapped by its label reads the options into its name.
		const wrapped = document.createElement('label')
		wrapped.append('Rows per page', document.createElement('select'))
		wrapped.querySelector('select')?.append(new Option('5'), new Option('10'))
		document.body.append(wrapped)
		try {
			expect(readName(requireValue(wrapped.querySelector('select')))).toBe('Rows per page 5 10')
		} finally {
			wrapped.remove()
		}
	})

	it('shows each updated date in the one date form and sorts by the date underneath', async () => {
		await buildShowcase()
		await enterExample('Records')
		const cells = (): ReadonlyArray<string | null> =>
			[...document.querySelectorAll('[data-record-cell="updated"]')].map((cell) => cell.textContent)
		expect(cells()).toStrictEqual([
			'Oct 9, 2026',
			'Oct 10, 2026',
			'Oct 8, 2026',
			'Oct 7, 2026',
			'Oct 6, 2026',
		])
		await clickAccessibleWithin('Review the work', 'button', 'Updated')
		expect(cells()).toStrictEqual([
			'Oct 4, 2026',
			'Oct 5, 2026',
			'Oct 6, 2026',
			'Oct 7, 2026',
			'Oct 8, 2026',
		])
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

	it.each([
		{ theme: 'light', pack: false },
		{ theme: 'dark', pack: false },
		{ theme: 'light', pack: true },
		{ theme: 'dark', pack: true },
	])(
		'sets each status badge off from a selected row by its border and its fill in $theme with the pack $pack',
		async ({ theme, pack }) => {
			await buildShowcase()
			await applyTheme(theme)
			if (pack) await applyPack(true)
			await enterExample('Records')
			await clickAccessibleWithin('Review the work', 'checkbox', 'Select this page')
			await waitForFrame()
			const rows = Array.from(
				document.querySelectorAll<HTMLTableRowElement>('#records tbody > tr[data-table-key]'),
			)
			expect(rows).toHaveLength(5)
			const readings = new Map<string, ReturnType<typeof readBadgeReading>>()
			for (const row of rows) {
				expect(row.classList.contains('table-active')).toBe(true)
				const badge = requireValue(row.querySelector<HTMLElement>('[data-record-cell=status]'))
				expect(readStyle(badge, 'border-top-width'), `${badge.textContent}: border`).toBe('1px')
				readings.set(requireValue(badge.textContent), readBadgeReading(badge))
			}
			expect([...readings.keys()].sort()).toEqual(['In progress', 'Open', 'Reviewed'])
			for (const [status, reading] of readings) {
				const label = `${theme}/${pack}/${status}`
				expect(reading.text, `${label}: text`).toBeGreaterThanOrEqual(4.5)
				// The border or the fill sets the badge off from the selected row's surface.
				expect(Math.max(reading.fill, reading.border), `${label}: set off`).toBeGreaterThanOrEqual(
					1.2,
				)
			}
			// The Open fill alone must differ from the selected row, the case the neutral fill lost.
			expect(requireValue(readings.get('Open')).fill).toBeGreaterThanOrEqual(1.2)
			// Control: Bootstrap's secondary fill without a border reads as the selected row.
			const open = requireValue(
				rows
					.map((row) => row.querySelector<HTMLElement>('[data-record-cell=status]'))
					.find((badge) => badge?.textContent === 'Open'),
			)
			const planted = open.className
			open.className = 'badge rounded-pill bg-body-secondary'
			const lost = readBadgeReading(open)
			open.className = planted
			console.info(
				'Records badge readings',
				JSON.stringify({ theme, pack, readings: Object.fromEntries(readings), lost }),
			)
			expect(lost.fill).toBeLessThan(1.1)
			expect(lost.border).toBe(1)
		},
		60_000,
	)

	it.each([
		{ width: 1280, height: 800, fits: true, overflows: false },
		{ width: 1280, height: 600, fits: true, overflows: true },
	])(
		'holds the Records table region at one height across pages, details, and an empty search, and its columns at one position where the table fits, at $width × $height',
		async ({ width, height, fits, overflows }) => {
			await page.viewport(width, height)
			await buildShowcase()
			await enterExample('Records')
			const region = page.getByRole('region', { name: 'Records comparison', exact: true }).element()
			const table = requireValue(region.querySelector('table'))
			const head = requireValue(table.tHead)
			const pager = requireValue(document.querySelector<HTMLElement>('output[data-table-range]'))
			const columns = (): readonly number[] =>
				Array.from(
					head.rows[0]?.cells ?? [],
					(cell) =>
						cell.getBoundingClientRect().left -
						region.getBoundingClientRect().left +
						region.scrollLeft,
				)
			const offset = (): number =>
				Math.round(pager.getBoundingClientRect().top - region.getBoundingClientRect().top)
			// The region holds a fraction of the small viewport.
			expect(region.classList.contains('svh-lg-50')).toBe(true)
			// Sub-pixel layout rounds a fixed fraction of the viewport within half a pixel.
			expect(region.getBoundingClientRect().height).toBeCloseTo(innerHeight * 0.5, 0)
			const recording = recordBlockSizes([region])
			await waitForFrame()
			await waitForFrame()
			const arrival = [...recording.sizes]
			expect(arrival).toHaveLength(1)
			const offsets = [offset()]
			const first = columns()
			expect(first).toHaveLength(7)
			expect(region.scrollHeight > region.clientHeight, 'the region scrolls').toBe(overflows)
			const rewound: number[] = []
			if (overflows) {
				// A sort and a filter that keep the rows open them at their top.
				region.scrollTop = region.scrollHeight
				await waitForCondition('the region scrolls to its end', () => region.scrollTop > 0)
				requireValue(table.querySelector<HTMLElement>('[data-table-sort="effort"]')).click()
				rewound.push(region.scrollTop)
				region.scrollTop = region.scrollHeight
				await page.getByRole('searchbox', { name: 'Find by title', exact: true }).fill('e')
				rewound.push(region.scrollTop)
				await page.getByRole('searchbox', { name: 'Find by title', exact: true }).fill('')
				requireValue(table.querySelector<HTMLElement>('[data-table-sort="effort"]')).click()
				requireValue(table.querySelector<HTMLElement>('[data-table-sort="effort"]')).click()
				await waitForCondition(
					'the sample order returns',
					() => !head.rows[0]?.cells[5]?.hasAttribute('aria-sort'),
				)
			}
			expect(rewound).toEqual(overflows ? [0, 0] : [])
			await clickAccessibleWithin('Review the work', 'button', 'Next')
			await waitForCondition(
				'the second page shows',
				() => pager.textContent?.includes('Page 2') === true,
			)
			offsets.push(offset())
			const second = columns()
			await clickAccessibleWithin('Review the work', 'button', 'Previous')
			await waitForCondition(
				'the first page shows',
				() => pager.textContent?.includes('Page 1') === true,
			)
			await clickAccessibleWithin('Review the work', 'button', 'Details Navigation labels')
			await waitForCondition('the detail row opens', () => table.tBodies[0]?.rows.length === 6)
			offsets.push(offset())
			const expanded = columns()
			await clickAccessibleWithin('Review the work', 'button', 'Details Navigation labels')
			await waitForCondition('the detail row closes', () => table.tBodies[0]?.rows.length === 5)
			await typeAccessible('Find by title', 'no such sample')
			await waitForCondition(
				'Records filtered empty',
				() => readPerception('Records status') === '0 matching records.',
			)
			offsets.push(offset())
			await clickAccessibleWithin('Review the work', 'button', 'Clear filters')
			await waitForCondition(
				'Records restored',
				() => readPerception('Records status') === '8 matching records.',
			)
			offsets.push(offset())
			const restored = columns()
			await waitForFrame()
			recording.disconnect()
			expect(recording.sizes).toEqual(arrival)
			expect(offsets).toEqual(offsets.map(() => offsets[0]))
			// Where the table fits its region, a page, an open detail, and an emptied and restored page
			// leave every column where it was. Where it scrolls sideways its content sets each column, so
			// the second page moves them, which is the control that shows the reading can see a move.
			const drift = Math.max(
				...[second, expanded, restored].flatMap((positions) =>
					positions.map((position, index) => Math.abs(position - (first[index] ?? Number.NaN))),
				),
			)
			expect(region.scrollWidth > region.clientWidth, 'the region scrolls sideways').toBe(!fits)
			expect(drift < 0.5, `columns hold where the table fits, drift ${drift}`).toBe(fits)
			// Control: without the small viewport height the region follows the page's rows.
			region.classList.remove('svh-lg-50')
			const full = region.getBoundingClientRect().height
			await clickAccessibleWithin('Review the work', 'button', 'Next')
			await waitForCondition(
				'the second page shows',
				() => pager.textContent?.includes('Page 2') === true,
			)
			expect(region.getBoundingClientRect().height).toBeLessThan(full)
			region.classList.add('svh-lg-50')
		},
		120_000,
	)

	it.each([1280, 390])(
		'shows the filtered-empty state as one row inside the table frame, with its recovery, at %i',
		async (width) => {
			await page.viewport(width, 844)
			await buildShowcase()
			await enterExample('Records')
			const region = page.getByRole('region', { name: 'Records comparison', exact: true }).element()
			const table = requireValue(region.querySelector('table'))
			const empty = requireValue(
				document.querySelector<HTMLTableSectionElement>('[data-record-empty]'),
			)
			const hint = requireValue(document.getElementById('records-table-help'))
			const search = page.getByRole('searchbox', { name: 'Find by title', exact: true })
			expect([empty.hidden, hint.hidden, isRendered(requireValue(table.tHead))]).toEqual([
				true,
				false,
				true,
			])
			await typeAccessible('Find by title', 'no such sample')
			await waitForCondition(
				'Records filtered empty',
				() => readPerception('Records status') === '0 matching records.',
			)
			// One spanning cell in a row of the table, which the region frames, with the header folded.
			expect([empty.localName, empty.parentElement, empty.rows.length]).toEqual(['tfoot', table, 1])
			const cell = requireValue(empty.rows[0]?.cells[0])
			expect([empty.rows[0]?.cells.length, cell.colSpan]).toEqual([
				1,
				requireValue(table.tHead).rows[0]?.cells.length,
			])
			expect([isRendered(empty), isRendered(requireValue(table.tHead)), hint.hidden]).toEqual([
				true,
				false,
				true,
			])
			const heading = requireValue(cell.querySelector('h2'))
			expect([heading.textContent, heading.classList.contains('h6')]).toEqual([
				'No records match these filters',
				true,
			])
			expect(cell.querySelector('svg.bi')).not.toBeNull()
			expect(cell.textContent).toContain('Clear the filters to see every record.')
			expect(cell.textContent).not.toContain('restore the sample')
			// The content stays inside the frame, so the region scrolls neither way.
			expect(region.scrollWidth).toBeLessThanOrEqual(region.clientWidth)
			expect(cell.getBoundingClientRect().right).toBeLessThanOrEqual(
				region.getBoundingClientRect().right,
			)
			await clickAccessibleWithin('Review the work', 'button', 'Clear filters')
			await waitForCondition(
				'Records restored',
				() => readPerception('Records status') === '8 matching records.',
			)
			expect(document.activeElement).toBe(search.element())
			expect([empty.hidden, hint.hidden, isRendered(requireValue(table.tHead))]).toEqual([
				true,
				false,
				true,
			])
			// The toolbar's Clear recovers the same state.
			await typeAccessible('Find by title', 'no such sample')
			await waitForCondition(
				'Records filtered empty',
				() => readPerception('Records status') === '0 matching records.',
			)
			await page.getByRole('button', { name: 'Clear', exact: true }).click()
			await waitForCondition(
				'Records restored',
				() => readPerception('Records status') === '8 matching records.',
			)
			expect(empty.hidden).toBe(true)
		},
		60_000,
	)

	it.each([
		{ width: 1280, height: 800 },
		{ width: 390, height: 844 },
		{ width: 320, height: 844 },
	])(
		'ties an expanded record to its detail row by a chevron, a tint, and a note in view at $width × $height',
		async ({ width, height }) => {
			await page.viewport(width, height)
			await buildShowcase()
			await enterExample('Records')
			const region = page.getByRole('region', { name: 'Records comparison', exact: true }).element()
			const table = requireValue(region.querySelector('table'))
			const body = requireValue(table.tBodies[0])
			const toggle = (title: string): HTMLButtonElement => {
				const button = page.getByRole('button', { name: `Details ${title}`, exact: true }).element()
				if (!(button instanceof HTMLButtonElement)) throw new Error('Details is not a button')
				return button
			}
			// The sheet's chevron points along the reading direction at rest and down while open.
			const glyph = async (title: string): Promise<string | undefined> => {
				await waitForAnimations(toggle(title))
				return readSortMark(toggle(title)).vertex
			}
			expect([await glyph('Navigation labels'), await glyph('Keyboard walkthrough')]).toEqual([
				'right',
				'right',
			])
			await clickAccessibleWithin('Review the work', 'button', 'Details Navigation labels')
			await waitForCondition('the detail row opens', () => body.rows.length === 6)
			// The chevron follows aria-expanded on the pressed row and on no other.
			expect(toggle('Navigation labels').getAttribute('aria-expanded')).toBe('true')
			expect([await glyph('Navigation labels'), await glyph('Keyboard walkthrough')]).toEqual([
				'down',
				'right',
			])
			const detail = requireValue(body.rows[1])
			const [lead, note] = Array.from(detail.cells)
			// The first column keeps its own cell, so the note starts under the titles.
			expect([detail.cells.length, lead?.colSpan, note?.colSpan]).toEqual([2, 1, 6])
			const tertiary = parseCSSColor(readStyle(requireValue(lead), '--bs-tertiary-bg'))
			for (const cell of detail.cells) {
				expect(parseCSSColor(readStyle(cell, 'background-color'))).toEqual(tertiary)
				expect(readStyle(cell, 'border-bottom-width')).toBe('0px')
				// The cells give their block padding to the panel's box, so the row opens from no height.
				expect([readStyle(cell, 'padding-top'), readStyle(cell, 'padding-bottom')]).toEqual([
					'0px',
					'0px',
				])
			}
			// The record row draws no rule under itself, so the detail row reads as its own.
			for (const cell of requireValue(body.rows[0]).cells)
				expect(readStyle(cell, 'border-bottom-width')).toBe('0px')
			const panel = requireValue(requireValue(note).firstElementChild)
			await waitForCondition('the note panel settles open', () => panel.classList.contains('show'))
			expect(panel.classList.contains('collapse')).toBe(true)
			const box = requireValue(panel.firstElementChild)
			expect(box.textContent).toBe('WK-101 · Review destination names with the task vocabulary.')
			region.scrollLeft = 0
			await waitForFrame()
			const title = requireValue(
				requireValue(body.rows[0]).querySelector<HTMLElement>('[data-record-cell=title]'),
			)
			expect(
				Math.abs(
					requireValue(readLineBoxes(box)[0]).left - requireValue(readLineBoxes(title)[0]).left,
				),
			).toBeLessThanOrEqual(1)
			// The note fits the region at rest and after the region scrolls to its end.
			const frame = (): readonly [number, number] => [
				box.getBoundingClientRect().left - region.getBoundingClientRect().left,
				region.getBoundingClientRect().right - box.getBoundingClientRect().right,
			]
			const rest = frame()
			expect(rest[1], 'the note fits the region at rest').toBeGreaterThanOrEqual(0)
			region.scrollLeft = region.scrollWidth
			await waitForFrame()
			const scrolled = region.scrollLeft > 0
			expect(scrolled).toBe(width < 768)
			const end = frame()
			expect(Math.min(...end), 'the note stays in view at the end').toBeGreaterThanOrEqual(0)
			// Control: a note that does not stick scrolls out of the region, where the region scrolls.
			box.classList.remove('position-sticky')
			await waitForFrame()
			const unstuck = Math.min(...frame())
			box.classList.add('position-sticky')
			expect(unstuck < 0, 'without sticking the note leaves the region').toBe(scrolled)
			await clickAccessibleWithin('Review the work', 'button', 'Details Navigation labels')
			await waitForCondition('the detail row closes', () => body.rows.length === 5)
			expect([
				toggle('Navigation labels').getAttribute('aria-expanded'),
				await glyph('Navigation labels'),
				panel.className,
			]).toEqual(['false', 'right', 'collapse'])
		},
		60_000,
	)

	it("resizes Title against Owner from its separator by keyboard and pointer at the region's width and restores the authored columns", async () => {
		await page.viewport(1280, 800)
		await buildShowcase()
		await enterExample('Records')
		const region = page.getByRole('region', { name: 'Records comparison', exact: true }).element()
		const table = requireValue(region.querySelector('table'))
		const head = requireValue(table.tHead?.rows[0])
		const widths = (): readonly number[] =>
			Array.from(head.cells, (cell) => cell.getBoundingClientRect().width)
		const authored = widths()
		const row = table.getBoundingClientRect().width
		const names = page
			.getByRole('separator')
			.elements()
			.filter((element) => table.contains(element))
			.map((element) => readName(element))
		expect(names).toEqual([
			'Title column width',
			'Owner column width',
			'Status column width',
			'Updated column width',
		])
		const separator = page.getByRole('separator', { name: 'Title column width', exact: true })
		// The separator is the Tab stop after the Title sort button.
		page.getByRole('button', { name: 'Title', exact: true }).element().focus()
		await userEvent.keyboard('{Tab}')
		expect(document.activeElement).toBe(separator.element())
		expect(separator.element().getAttribute('aria-valuenow')).toBe(
			String(Math.round((requireValue(authored[1]) * 100) / row)),
		)
		await userEvent.keyboard('{ArrowLeft}')
		const narrowed = widths()
		// Title gives Owner exactly what it loses, and the table keeps the region's width.
		expect(requireValue(narrowed[1])).toBeLessThan(requireValue(authored[1]))
		expect(requireValue(narrowed[2]) - requireValue(authored[2])).toBeCloseTo(
			requireValue(authored[1]) - requireValue(narrowed[1]),
			0,
		)
		expect(table.getBoundingClientRect().width).toBeCloseTo(row, 0)
		expect(region.scrollWidth).toBeLessThanOrEqual(region.clientWidth)
		// A pointer drags the same edge back toward the authored width.
		const box = separator.element().getBoundingClientRect()
		const origin = readProtocolPoint(separator.element(), { x: box.width / 2, y: box.height / 2 })
		const destination = readProtocolPoint(separator.element(), {
			x: box.width / 2 + (requireValue(authored[1]) - requireValue(narrowed[1])),
			y: box.height / 2,
		})
		try {
			await sendProtocol('Input.dispatchMouseEvent', { type: 'mouseMoved', ...origin })
			await sendProtocol('Input.dispatchMouseEvent', {
				type: 'mousePressed',
				...origin,
				button: 'left',
				buttons: 1,
				clickCount: 1,
			})
			await sendProtocol('Input.dispatchMouseEvent', {
				type: 'mouseMoved',
				...destination,
				button: 'left',
				buttons: 1,
			})
			await sendProtocol('Input.dispatchMouseEvent', {
				type: 'mouseReleased',
				...destination,
				button: 'left',
				buttons: 0,
				clickCount: 1,
			})
		} finally {
			await sendProtocol('Input.dispatchMouseEvent', { type: 'mouseMoved', x: -1, y: -1 })
		}
		expect(requireValue(widths()[1])).toBeCloseTo(requireValue(authored[1]), 0)
		expect(requireValue(table.tHead?.rows[0]?.cells[1]).style.getPropertyValue('width')).not.toBe(
			'',
		)
		separator.element().focus()
		await userEvent.keyboard('{Enter}')
		expect(requireValue(table.tHead?.rows[0]?.cells[1]).style.getPropertyValue('width')).toBe('')
		expect(widths().map(Math.round)).toEqual(authored.map(Math.round))
	})

	it('disables Mark reviewed while every selected record is reviewed and hands focus to its partner', async () => {
		await page.viewport(1280, 800)
		await buildShowcase()
		await enterExample('Records')
		const region = page.getByRole('region', { name: 'Review the work', exact: true })
		const review = page.getByRole('button', { name: 'Mark reviewed', exact: true })
		const undo = page.getByRole('button', { name: 'Undo', exact: true })
		expect(review.element()).toHaveProperty('disabled', true)
		// Two reviewed records leave nothing to review.
		await region.getByRole('combobox', { name: 'Status', exact: true }).selectOptions('Reviewed')
		await clickAccessibleWithin('Review the work', 'checkbox', 'Select this page')
		expect(region.element().textContent).toContain('2 selected across pages')
		expect(review.element()).toHaveProperty('disabled', true)
		// Control: an open record joins the selection and the action returns.
		await region.getByRole('combobox', { name: 'Status', exact: true }).selectOptions('')
		await clickAccessibleWithin('Review the work', 'checkbox', 'Select Navigation labels')
		expect(region.element().textContent).toContain('3 selected across pages')
		expect(review.element()).toHaveProperty('disabled', false)
		await clickAccessibleWithin('Review the work', 'button', 'Mark reviewed')
		expect(readPerception('Records status')).toBe(
			'1 selected record marked reviewed. Undo is available.',
		)
		expect(review.element()).toHaveProperty('disabled', true)
		// Focus leaves the control that went inactive for the one that answers it.
		expect(document.activeElement).toBe(undo.element())
		await clickAccessibleWithin('Review the work', 'button', 'Undo')
		expect(readPerception('Records status')).toContain('Previous statuses restored')
		expect(review.element()).toHaveProperty('disabled', false)
		expect(document.activeElement).toBe(review.element())
		// The pager hands focus across at its ends as well.
		const next = page.getByRole('button', { name: 'Next', exact: true })
		const previous = page.getByRole('button', { name: 'Previous', exact: true })
		expect(next.element().getAttribute('data-table-move')).toBe('next')
		expect(previous.element().getAttribute('data-table-move')).toBe('previous')
		expect(document.querySelector('select[data-table-limit]')).not.toBeNull()
		expect(document.querySelector('output[data-table-range]')?.textContent).toContain('Page 1')
		await clickAccessibleWithin('Review the work', 'button', 'Next')
		await waitForCondition('the second page shows', () => next.element().hasAttribute('disabled'))
		expect(document.activeElement).toBe(previous.element())
		await clickAccessibleWithin('Review the work', 'button', 'Previous')
		await waitForCondition('the first page shows', () =>
			previous.element().hasAttribute('disabled'),
		)
		expect(document.activeElement).toBe(next.element())
	})

	it.each([1280, 576, 390, 320])(
		'names the actions column, sets Clear beside Reset, and keeps the pager in one row with a quiet status at %i',
		async (width) => {
			await page.viewport(width, 844)
			await buildShowcase()
			await enterExample('Records')
			const region = page.getByRole('region', { name: 'Records comparison', exact: true }).element()
			const table = requireValue(region.querySelector('table'))
			expect(
				Array.from(requireValue(table.tHead).rows[0]?.cells ?? [], (cell) =>
					cell.textContent?.trim(),
				),
			).toEqual(['Selection', 'Title', 'Owner', 'Status', 'Updated', 'Effort', 'Actions'])
			const clear = page.getByRole('button', { name: 'Clear', exact: true }).element()
			const reset = page.getByRole('button', { name: 'Reset', exact: true }).element()
			const gap = reset.getBoundingClientRect().left - clear.getBoundingClientRect().right
			expect(gap, 'Reset follows Clear').toBeGreaterThanOrEqual(0)
			expect(gap, 'Reset sits beside Clear').toBeLessThanOrEqual(12)
			expect(reset.getBoundingClientRect().top).toBeCloseTo(clear.getBoundingClientRect().top, 0)
			const select = page.getByRole('combobox', { name: 'Rows per page', exact: true }).element()
			const label = requireValue(
				select instanceof HTMLSelectElement ? select.labels?.item(0) : null,
			)
			const nav = page.getByRole('navigation', { name: 'Record pages', exact: true }).element()
			const range = requireValue(document.querySelector<HTMLElement>('output[data-table-range]'))
			const list = requireValue(nav.querySelector('ul'))
			expect([...list.classList]).toEqual(['pagination', 'pagination-sm', 'mb-0'])
			expect(
				Array.from(list.querySelectorAll('li > button.page-link'), (button) => button.textContent),
			).toEqual(['Previous', 'Next'])
			const middle = (element: Element): number => {
				const box = element.getBoundingClientRect()
				return box.top + box.height / 2
			}
			// From 576 px one row holds the page size, the range, and the pages. Under it the page size
			// takes its own line, and the range and the pages share the one under that.
			const centers = [label, range, nav].map(middle)
			const one = Math.max(...centers) - Math.min(...centers) <= 2
			const two =
				label.getBoundingClientRect().bottom <= range.getBoundingClientRect().top &&
				Math.abs(middle(range) - middle(nav)) <= 2 &&
				nav.getBoundingClientRect().right <= region.getBoundingClientRect().right
			expect(width >= 576 ? one : two, `one ${one}, two ${two}, centers ${centers}`).toBe(true)
			// The status stays visible in the secondary color, which clears 4.5:1 on the strip.
			const status = page.getByRole('status', { name: 'Records status', exact: true }).element()
			expect(isRendered(status)).toBe(true)
			expect(parseCSSColor(readStyle(status, 'color'))).toEqual(
				parseCSSColor(readStyle(status, '--bs-secondary-color')),
			)
			expect(readContrast(status)).toBeGreaterThanOrEqual(4.5)
		},
		60_000,
	)
})

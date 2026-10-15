import { requireValue, waitForCondition } from '@orkestrel/test'
import {
	readPerception,
	readStyle,
	readText,
	waitForAnimations,
	waitForFrame,
} from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import {
	buildShowcase,
	destroyShowcase,
	enterPage,
	readBackgroundAlpha,
	readBarEdges,
	readLineBoxes,
	recordBlockSizes,
	resetShowcase,
} from '../../setupBrowser.js'

const VIEWPORT = Object.freeze({ width: innerWidth, height: innerHeight })
const EDGE = CLASS_NAMES.veneer.components.scroll.edge

afterEach(() => resetShowcase(VIEWPORT))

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

	it.each([
		{ width: 1280, height: 800, overflows: false },
		{ width: 1280, height: 600, overflows: true },
		{ width: 390, height: 844, overflows: true },
		{ width: 320, height: 844, overflows: true },
	])(
		'holds the accounts table region at one height across stages, pages, and an empty search at $width × $height',
		async ({ width, height, overflows }) => {
			try {
				await page.viewport(width, height)
				await buildShowcase()
				await enterPage('Accounts')
				const region = page
					.getByRole('region', { name: 'Customer accounts', exact: true })
					.element()
				const frame = requireValue(region.closest<HTMLElement>('[data-workbench-frame]'))
				const pager = requireValue(document.querySelector<HTMLElement>('[data-accounts-pager]'))
				const empty = requireValue(document.querySelector<HTMLElement>('[data-accounts-empty]'))
				const stages = page.getByRole('list', { name: 'Account stages', exact: true })
				const pages = page.getByRole('navigation', { name: 'Account pages', exact: true })
				const search = page.getByRole('searchbox', { name: 'Find account', exact: true })
				// Sub-pixel layout rounds a fixed fraction of the viewport within half a pixel.
				expect(region.getBoundingClientRect().height).toBeCloseTo(innerHeight * 0.5, 0)
				// The pager's offset inside the frame holds wherever the page scrolls.
				const offsets = [pager.getBoundingClientRect().top - frame.getBoundingClientRect().top]
				const recording = recordBlockSizes([frame, region])
				await waitForFrame()
				await waitForFrame()
				const arrival = [...recording.sizes]
				expect(arrival).toHaveLength(2)
				const overflowing: boolean[] = []
				const scrolled: number[] = []
				const rewound: number[] = []
				const statuses: string[] = []
				// The region carries the scroll edge cue, which marks the end edge while the rows overflow and
				// neither edge while they fit.
				expect(region.classList.contains(EDGE)).toBe(true)
				const cues: Array<readonly string[]> = []
				const readCue = (): readonly string[] => [
					readStyle(region, 'opacity', '::before'),
					readStyle(region, 'opacity', '::after'),
				]
				await waitForCondition(
					'the region cue follows its overflow',
					() => readCue()[1] === (overflows ? '1' : '0'),
				)
				cues.push(readCue())
				if (overflows) {
					// The first page under All overflows; a page change opens the rows at their top.
					overflowing.push(region.scrollHeight > region.clientHeight)
					region.scrollTop = region.scrollHeight
					await waitForCondition(
						'the region cue marks its start edge',
						() => readCue()[0] === '1' && readCue()[1] === '0',
					)
					cues.push(readCue())
					scrolled.push(region.scrollTop)
					await pages.getByRole('button', { name: 'Next', exact: true }).click()
					await waitForCondition(
						'the second page shows',
						() => pages.element().textContent?.includes('Page 2 of 3') === true,
					)
					rewound.push(region.scrollTop)
					await pages.getByRole('button', { name: 'Previous', exact: true }).click()
					offsets.push(pager.getBoundingClientRect().top - frame.getBoundingClientRect().top)
					// A sort opens the rows at their top. The header button is pressed in the document, because
					// a pointer click would scroll the region back to the header it must reveal.
					region.scrollTop = region.scrollHeight
					scrolled.push(region.scrollTop)
					requireValue(document.querySelector<HTMLElement>('[data-table-sort="name"]')).click()
					rewound.push(region.scrollTop)
					// A filter that keeps a full page opens the rows at their top.
					region.scrollTop = region.scrollHeight
					scrolled.push(region.scrollTop)
					await search.fill('e')
					statuses.push(readPerception('Accounts status'))
					overflowing.push(region.scrollHeight > region.clientHeight)
					rewound.push(region.scrollTop)
					await search.fill('')
					statuses.push(readPerception('Accounts status'))
				}
				// The filter kept a full page of accounts, then the search cleared.
				expect(statuses).toEqual(
					overflows ? ['10 of 12 accounts match these filters.', 'All 12 accounts shown.'] : [],
				)
				expect(overflowing).toEqual(overflows ? [true, true] : [])
				expect(cues).toEqual(
					overflows
						? [
								['0', '1'],
								['1', '0'],
							]
						: [['0', '0']],
				)
				expect(scrolled.map((offset) => offset > 0)).toEqual(overflows ? [true, true, true] : [])
				expect(rewound).toEqual(overflows ? [0, 0, 0] : [])
				for (const pill of stages.getByRole('button').elements()) {
					await page.elementLocator(pill).click()
					offsets.push(pager.getBoundingClientRect().top - frame.getBoundingClientRect().top)
				}
				// A move that hides the selected account from its stage lengthens the selection summary,
				// which holds its own line, so the strip keeps its height.
				await stages.getByRole('button', { name: /^Proposal/u }).click()
				await page
					.getByRole('checkbox', { name: 'Select Baltic Reefer Lines', exact: true })
					.click()
				await page.getByRole('button', { name: 'Move', exact: true }).click()
				await page.getByRole('button', { name: 'Contract', exact: true }).click()
				expect(readPerception('Accounts status')).toBe(
					'1 account moved to Contract. It no longer matches these filters.',
				)
				expect(document.querySelector('[data-accounts-selected]')?.textContent).toBe(
					'1 account selected, 1 hidden by these filters.',
				)
				offsets.push(pager.getBoundingClientRect().top - frame.getBoundingClientRect().top)
				// The selected account is hidden or shown as each stage opens, and the summary keeps its
				// line, so a stage that hides it moves nothing.
				for (const pill of stages.getByRole('button').elements()) {
					await page.elementLocator(pill).click()
					offsets.push(pager.getBoundingClientRect().top - frame.getBoundingClientRect().top)
				}
				await stages.getByRole('button', { name: /^All/u }).click()
				for (const label of ['2', '3']) {
					await pages.getByRole('button', { name: 'Next', exact: true }).click()
					await expect.element(pages).toHaveTextContent(`Page ${label} of 3`)
					offsets.push(pager.getBoundingClientRect().top - frame.getBoundingClientRect().top)
				}
				await search.fill('zzz-no-account')
				expect(readPerception('Accounts status')).toBe('No accounts match these filters.')
				expect(empty.hidden).toBe(false)
				expect(empty.parentElement).toBe(region)
				offsets.push(pager.getBoundingClientRect().top - frame.getBoundingClientRect().top)
				await page.getByRole('button', { name: 'Clear', exact: true }).click()
				expect(empty.hidden).toBe(true)
				offsets.push(pager.getBoundingClientRect().top - frame.getBoundingClientRect().top)
				await waitForFrame()
				recording.disconnect()
				expect(recording.sizes).toEqual(arrival)
				expect(offsets.map(Math.round)).toEqual(offsets.map(() => Math.round(offsets[0] ?? 0)))
				// Control: without svh-50 the frame follows the stage's account count.
				region.classList.remove('svh-50')
				await stages.getByRole('button', { name: /^All/u }).click()
				const all = frame.getBoundingClientRect().height
				await stages.getByRole('button', { name: /^Proposal/u }).click()
				expect(frame.getBoundingClientRect().height).toBeLessThan(all)
				region.classList.add('svh-50')
			} finally {
				destroyShowcase()
				history.replaceState(null, '', location.pathname)
			}
		},
		120_000,
	)

	it.each([
		{ width: 1280, height: 800 },
		{ width: 390, height: 844 },
	])(
		'aligns the Accounts bar controls with the table region within one pixel at $width × $height',
		async ({ width, height }) => {
			await page.viewport(width, height)
			await buildShowcase()
			await enterPage('Accounts')
			const bar = requireValue(document.querySelector<HTMLElement>('[data-accounts-bar]'))
			const region = page.getByRole('region', { name: 'Customer accounts', exact: true }).element()
			// The page body's padding frames the table region, so the bar's controls start and end on the
			// region's bordered edges.
			const [aligned, padded] = readBarEdges(
				bar,
				region.getBoundingClientRect().left,
				region.getBoundingClientRect().right,
			)
			expect(Math.abs(aligned.lead)).toBeLessThanOrEqual(1)
			expect(Math.abs(aligned.trail)).toBeLessThanOrEqual(1)
			// Control: extra bar padding on both sides moves the controls inside the region's edges.
			expect(padded.lead).toBeGreaterThan(1)
			expect(padded.trail).toBeLessThan(-1)
		},
		120_000,
	)

	it.each([
		{ width: 1280, height: 800 },
		{ width: 390, height: 844 },
	])(
		'draws a rule under every account row but the last, so the region border is the only bottom edge at $width × $height',
		async ({ width, height }) => {
			await page.viewport(width, height)
			await buildShowcase()
			await enterPage('Accounts')
			const rows = Array.from(
				document.querySelectorAll<HTMLTableRowElement>('[data-accounts-rows] > tr'),
			)
			expect(rows).toHaveLength(5)
			// The table collapses its borders, so the rule under a row is the wider of that row's bottom
			// border and the next row's top border.
			const readRules = (): readonly number[] =>
				rows.map((row, index) =>
					Math.max(
						...Array.from(row.cells, (cell) =>
							Number.parseFloat(readStyle(cell, 'border-bottom-width')),
						),
						...Array.from(rows[index + 1]?.cells ?? [], (cell) =>
							Number.parseFloat(readStyle(cell, 'border-top-width')),
						),
					),
				)
			expect(readRules()).toEqual([1, 1, 1, 1, 0])
			// Control: a last row that keeps Bootstrap's bottom rule draws the second edge.
			const last = requireValue(rows.at(-1))
			for (const cell of last.cells) cell.classList.remove('border-bottom-0')
			expect(readRules()).toEqual([1, 1, 1, 1, 1])
		},
		120_000,
	)

	it.each([
		{ width: 1280, height: 800 },
		{ width: 390, height: 844 },
	])(
		'sets every sortable header on the edge of its column cells at $width × $height, wrapped or not',
		async ({ width, height }) => {
			await page.viewport(width, height)
			await buildShowcase()
			await enterPage('Accounts')
			const row = requireValue(document.querySelector('[data-accounts-rows] > tr'))
			const cell = (selector: string): DOMRect =>
				requireValue(readLineBoxes(requireValue(row.querySelector(selector))).at(0))
			const header = (key: string): readonly DOMRect[] =>
				readLineBoxes(requireValue(document.querySelector(`[data-table-sort="${key}"]`)))
			// Each header sits on the edge its cells align to: Account and Last contact start where
			// their cells start, and Annual value ends where its figures end.
			const edges = [
				['name', 'left', cell('[data-accounts-cell="name"]').left],
				['contacted', 'left', cell('time').left],
				['value', 'right', cell('[data-accounts-cell="value"]').right],
			] as const
			const misplaced = (): readonly string[] =>
				edges.flatMap(([key, side, edge]) =>
					header(key)
						.filter((line) => Math.abs(line[side] - edge) > 1)
						.map((line) => `${key} ${side} ${String(line[side])} against ${String(edge)}`),
				)
			// The headers wrap at 390 and stay on one line at 1280, so the claim covers both.
			expect(header('value').length > 1).toBe(width === 390)
			expect(misplaced()).toEqual([])
			// Control: a centered header reads off its cells' edge where it wraps, and agrees with them where
			// it holds one line.
			const value = requireValue(document.querySelector('[data-table-sort="value"]'))
			value.classList.replace('text-end', 'text-center')
			expect(misplaced().length > 0).toBe(width === 390)
		},
		120_000,
	)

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
			const toast = requireValue(document.querySelector<HTMLElement>('[data-accounts-toast]'))
			// The fixed toast lies over the pager and the footer, so its surface paints opaque.
			expect(readBackgroundAlpha(toast)).toBe(1)
			// Control: without the page's `bg-body`, Bootstrap's toast surface lets the page show through.
			toast.classList.remove('bg-body')
			expect(readBackgroundAlpha(toast)).toBeLessThan(1)
			toast.classList.add('bg-body')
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

	it.each([
		{ width: 1280, height: 900 },
		{ width: 390, height: 844 },
	])(
		'keeps a pointer press on Save or Cancel under the button while an invalid field holds focus at $width × $height',
		async ({ width, height }) => {
			try {
				await page.viewport(width, height)
				await buildShowcase()
				await enterPage('Accounts')
				await page.getByRole('button', { name: 'New', exact: true }).click()
				const dialog = page.getByRole('dialog', { name: 'New account', exact: true })
				await expect.element(dialog).toBeVisible()
				await waitForAnimations(dialog.element())
				const name = page.getByRole('textbox', { name: 'Name (required)', exact: true })
				// The empty required Name holds focus, so the press blurs it, its feedback shows, and the
				// footer would move under the pointer before the click lands.
				await name.fill('')
				expect(document.activeElement).toBe(name.element())
				await dialog.getByRole('button', { name: 'Save', exact: true }).click()
				// The blur writes only the Name entry, so the Annual value entry proves the press reached
				// Save and submitted the form.
				expect(readPerception('Check the account')).toContain('Name: Enter a name for the account.')
				expect(readPerception('Check the account')).toContain(
					'Annual value: Enter a whole number of dollars',
				)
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
		},
	)
})

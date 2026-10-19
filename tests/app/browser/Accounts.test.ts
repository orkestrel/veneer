import { requireValue, waitForCondition } from '@orkestrel/test'
import {
	collectScrollRegions,
	describeTree,
	readPerception,
	readStyle,
	readText,
	waitForAnimations,
	waitForFrame,
} from '@orkestrel/test/browser'
import { afterEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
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

afterEach(() => resetShowcase(VIEWPORT))

describe('Accounts', () => {
	it.each([320, 360, 390, 440])(
		'keeps phone account feedback compact and pager deliberately stacked at %s',
		async (width) => {
			await page.viewport(width, 844)
			await buildShowcase()
			await enterPage('Accounts')
			const selection = requireValue(
				document.querySelector<HTMLElement>('[data-accounts-selected]'),
			)
			const assign = page.getByRole('button', { name: 'Assign to me', exact: true }).element()
			const status = requireValue(document.querySelector<HTMLElement>('[data-accounts-status]'))
			const slot = requireValue(status.parentElement)
			const pager = page.getByRole('navigation', { name: 'Account pages', exact: true }).element()
			const label = requireValue(pager.querySelector('label')).getBoundingClientRect()
			const previous = page
				.getByRole('button', { name: 'Previous', exact: true })
				.element()
				.getBoundingClientRect()
			console.info('Phone Accounts geometry', {
				width,
				selectionGap: assign.getBoundingClientRect().top - selection.getBoundingClientRect().bottom,
				slot: slot.clientHeight,
				status: status.clientHeight,
				label: label.width,
				pager: pager.clientWidth,
				previous: previous.width,
			})
			expect
				.soft(assign.getBoundingClientRect().top - selection.getBoundingClientRect().bottom)
				.toBeLessThanOrEqual(9)
			expect.soft(slot.clientHeight).toBe(status.clientHeight)
			expect.soft(label.width).toBe(pager.clientWidth)
			expect.soft(previous.width).toBeGreaterThanOrEqual(pager.clientWidth / 2 - 1)
		},
	)

	it('uses named amount constraints without duplicate native feedback', async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
		await enterPage('Accounts')
		await page.getByRole('button', { name: 'New', exact: true }).click()
		await page.getByRole('textbox', { name: 'Name (required)', exact: true }).fill('Harbor rules')
		const value = page.getByRole('spinbutton', { name: 'Annual value (required)', exact: true })
		await value.fill('-0.5')
		await page.getByRole('button', { name: 'Save', exact: true }).click()
		const feedback = requireValue(document.querySelector('[data-accounts-feedback="value"]'))
		expect(value.element()).toHaveProperty('min', '0')
		expect(readText(feedback)).toBe('Enter 0 or more dollars. Enter a whole number of dollars.')
		await value.fill('0.5')
		await page.getByRole('button', { name: 'Save', exact: true }).click()
		expect(feedback.textContent).toBe('Enter a whole number of dollars.')
		await value.fill('0')
		await page.getByRole('button', { name: 'Save', exact: true }).click()
		await expect
			.element(page.getByRole('button', { name: 'Open Harbor rules', exact: true }))
			.toBeVisible()
	})

	it('integrates the native pager with account wording and focus at both bounds', async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
		await enterPage('Accounts')
		const pager = page.getByRole('navigation', { name: 'Account pages', exact: true })
		const limit = pager.getByRole('combobox', { name: 'Accounts per page', exact: true })
		await expect.element(limit).toBeVisible()
		await limit.selectOptions('10')
		await expect.element(pager).toHaveTextContent('1–10 of 12 accounts · Page 1 of 2')
		const next = pager.getByRole('button', { name: 'Next', exact: true })
		const previous = pager.getByRole('button', { name: 'Previous', exact: true })
		await next.click()
		await expect.element(pager).toHaveTextContent('11–12 of 12 accounts · Page 2 of 2')
		await expect.element(previous).toHaveFocus()
		await previous.click()
		await expect.element(next).toHaveFocus()
		await limit.selectOptions('')
		await expect.element(pager).toHaveTextContent('1–12 of 12 accounts · Page 1 of 1')
		await expect.element(next).toBeDisabled()
		await expect.element(previous).toBeDisabled()
	})

	it('integrates editor focus fallback and retains receipts through another overlay', async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
		await enterPage('Accounts')
		await page.getByRole('button', { name: 'New', exact: true }).click()
		const name = page.getByRole('textbox', { name: 'Name (required)', exact: true })
		await expect.element(name).toHaveFocus()
		await name.fill('Harbor integration')
		await page.getByRole('spinbutton', { name: 'Annual value (required)', exact: true }).fill('0')
		await page.getByRole('button', { name: 'Save', exact: true }).click()
		const receipt = page.elementLocator(
			requireValue(document.querySelector('[data-accounts-toast]')),
		)
		await expect.element(receipt).toBeVisible()
		expect(receipt.element().querySelector('[aria-live], [role="status"]')).toBeNull()
		expect(receipt.element().hasAttribute('aria-live')).toBe(false)
		await page.getByRole('button', { name: 'New', exact: true }).click()
		await expect.element(name).toHaveFocus()
		await expect.element(receipt).toBeVisible()
		page.getByRole('button', { name: 'New', exact: true }).element().remove()
		await page.getByRole('button', { name: 'Cancel', exact: true }).click()
		await expect
			.element(page.getByRole('region', { name: 'Customer accounts', exact: true }))
			.toHaveFocus()
	})
	it('keeps a held save receipt below the next drawer action', async () => {
		await page.viewport(390, 844)
		await buildShowcase()
		await enterPage('Accounts')
		await page.getByRole('button', { name: 'New', exact: true }).click()
		await page.getByRole('textbox', { name: 'Name (required)', exact: true }).fill('Harbor receipt')
		await page.getByRole('spinbutton', { name: 'Annual value (required)', exact: true }).fill('0')
		await page.getByRole('button', { name: 'Save', exact: true }).click()
		await expect
			.element(page.getByRole('button', { name: 'Close notification', exact: true }))
			.toBeVisible()
		await page.getByRole('button', { name: 'Open Harbor receipt', exact: true }).click()
		const drawer = page.getByRole('dialog', { name: 'Harbor receipt', exact: true })
		await waitForAnimations(drawer.element())
		const edit = drawer.getByRole('button', { name: 'Edit Harbor receipt', exact: true })
		const bounds = edit.element().getBoundingClientRect()
		expect(
			edit
				.element()
				.contains(
					document.elementFromPoint(bounds.left + bounds.width / 2, bounds.top + bounds.height / 2),
				),
		).toBe(true)
		await edit.click()
		await expect
			.element(page.getByRole('dialog', { name: 'Edit account', exact: true }))
			.toBeVisible()
	})

	it('D9 shows the same accounts as cards at 390 with Owner and Clear in Filters', async () => {
		await page.viewport(390, 844)
		await buildShowcase()
		await enterPage('Accounts')
		const list = page.getByRole('list', { name: 'Customer accounts', exact: true })
		await expect.element(list).toBeVisible()
		expect(list.getByRole('listitem').elements()).toHaveLength(5)
		expect(list.element().scrollWidth).toBeLessThanOrEqual(list.element().clientWidth)
		await page.getByRole('button', { name: 'Filters', exact: true }).click()
		await expect.element(page.getByRole('dialog', { name: 'Filters', exact: true })).toBeVisible()
		await page.getByRole('combobox', { name: 'Owner', exact: true }).selectOptions('Alex Morgan')
		await page.getByRole('button', { name: 'Clear', exact: true }).click()
		await expect
			.element(page.getByRole('searchbox', { name: 'Find account', exact: true }))
			.toHaveFocus()
		await page.getByRole('checkbox', { name: 'Select Northwind Freight', exact: true }).click()
		await page.getByRole('button', { name: 'Open Northwind Freight', exact: true }).click()
		await expect
			.element(page.getByRole('dialog', { name: 'Northwind Freight', exact: true }))
			.toBeVisible()
		await page.getByRole('button', { name: 'Edit Northwind Freight', exact: true }).click()
		await page
			.getByRole('textbox', { name: 'Name (required)', exact: true })
			.fill('Northwind Freight Group')
		await page.getByRole('button', { name: 'Save', exact: true }).click()
		await expect
			.element(page.getByRole('checkbox', { name: 'Select Northwind Freight Group', exact: true }))
			.toHaveFocus()
		await expect
			.element(page.getByRole('checkbox', { name: 'Select Northwind Freight Group', exact: true }))
			.toBeChecked()
		await page.viewport(1280, 844)
		await expect
			.element(page.getByRole('button', { name: 'Open Northwind Freight Group', exact: true }))
			.toBeVisible()
		await expect
			.element(page.getByRole('checkbox', { name: 'Select Northwind Freight Group', exact: true }))
			.toBeChecked()
	})
	it('filters by name and owner, clears the empty result, and keeps natural status height at 390', async () => {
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
			expect(sizer.getBoundingClientRect().height).toBe(0)
			await page.getByRole('button', { name: 'Filters', exact: true }).click()
			await page.getByRole('combobox', { name: 'Owner', exact: true }).selectOptions('Alex Morgan')
			expect(readPerception('Accounts status')).toBe('No accounts match these filters.')
			expect(screen.textContent).toContain('Clear the filters to see every account.')
			await expect
				.element(page.getByRole('navigation', { name: 'Account pages', exact: true }))
				.toHaveTextContent('No matching accounts')
			expect(
				page.getByRole('checkbox', { name: 'Select this page', exact: true }).element(),
			).toHaveProperty('disabled', true)
			await page.getByRole('button', { name: 'Clear', exact: true }).click()
			expect(readPerception('Accounts status')).toBe('12 accounts, no filters set.')
			await expect
				.element(page.getByRole('searchbox', { name: 'Find account', exact: true }))
				.toHaveFocus()
			expect(sizer.getBoundingClientRect().height).toBe(0)
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})

	it.each([
		{ width: 1280, height: 800, overflows: false },
		{ width: 1280, height: 600, overflows: true },
		{ width: 768, height: 844, overflows: false },
		{ width: 768, height: 600, overflows: true },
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
				if (overflows) {
					// The first page under All overflows; a page change opens the rows at their top.
					overflowing.push(region.scrollHeight > region.clientHeight)
					region.scrollTop = region.scrollHeight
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
					requireValue(region.querySelector<HTMLElement>('[data-table-sort="name"]')).click()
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
					overflows
						? ['10 of 12 accounts match these filters.', '12 accounts, no filters set.']
						: [],
				)
				expect(overflowing).toEqual(overflows ? [true, true] : [])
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
				region.classList.remove('svh-md-50')
				await stages.getByRole('button', { name: /^All/u }).click()
				const all = frame.getBoundingClientRect().height
				await stages.getByRole('button', { name: /^Proposal/u }).click()
				expect(frame.getBoundingClientRect().height).toBeLessThan(all)
				region.classList.add('svh-md-50')
			} finally {
				destroyShowcase()
				history.replaceState(null, '', location.pathname)
			}
		},
		120_000,
	)

	it.each([
		{ width: 1280, height: 800, overflows: false },
		{ width: 1280, height: 600, overflows: true },
		{ width: 768, height: 844, overflows: false },
		{ width: 768, height: 600, overflows: true },
	])(
		'scrolls the Accounts window through its table region alone, nothing nested in it, at $width × $height',
		async ({ width, height, overflows }) => {
			try {
				await page.viewport(width, height)
				await buildShowcase()
				await enterPage('Accounts')
				const region = page
					.getByRole('region', { name: 'Customer accounts', exact: true })
					.element()
				const frame = requireValue(region.closest<HTMLElement>('[data-workbench-frame]'))
				const stages = requireValue(document.querySelector<HTMLElement>('[data-accounts-stages]'))
				// A reading names each box that scrolls vertically, so a failure lists boxes and not subtrees.
				const scrollers = (): readonly string[] =>
					collectScrollRegions(frame, 'block').map(
						(box) => box.getAttribute('aria-label') ?? box.className,
					)
				// The region is the window's one vertical scroller, and it scrolls where its rows exceed it.
				expect(scrollers()).toEqual(overflows ? ['Customer accounts'] : [])
				// Control: a stage list with a height of its own is a second vertical scroller.
				stages.style.height = '20px'
				stages.style.overflowY = 'auto'
				expect(scrollers()).toEqual(
					overflows ? ['Account stages', 'Customer accounts'] : ['Account stages'],
				)
				stages.style.height = ''
				stages.style.overflowY = ''
			} finally {
				destroyShowcase()
				history.replaceState(null, '', location.pathname)
			}
		},
		120_000,
	)

	it.each([
		{ width: 1280, height: 800 },
		{ width: 768, height: 844 },
	])(
		'holds every account header, name, region, and owner on one line, and shows the sideways hint where the table scrolls sideways, at $width × $height',
		async ({ width, height }) => {
			try {
				await page.viewport(width, height)
				await buildShowcase()
				await enterPage('Accounts')
				const region = page
					.getByRole('region', { name: 'Customer accounts', exact: true })
					.element()
				const table = requireValue(region.querySelector('table'))
				const head = requireValue(table.tHead)
				const hint = requireValue(document.getElementById('accounts-table-hint'))
				const lines = (element: Element): number =>
					new Set(readLineBoxes(element).map((line) => Math.round(line.top))).size
				const wrapped = (): readonly string[] => [
					...Array.from(requireValue(head.rows[0]).cells)
						.filter((cell) => cell.querySelector('.visually-hidden') === null && lines(cell) > 1)
						.map((cell) => readText(cell)),
					...Array.from(
						document.querySelectorAll(
							'[data-accounts-cell="name"], [data-accounts-cell="region"], [data-accounts-cell="owner"]',
						),
					)
						.filter((cell) => lines(cell) > 1)
						.map((cell) => readText(cell)),
				]
				expect(wrapped()).toEqual([])
				// The hint promises a sideways scroll exactly where the table has one.
				expect(getComputedStyle(hint).display !== 'none').toBe(
					region.scrollWidth > region.clientWidth,
				)
				expect(region.scrollWidth > region.clientWidth).toBe(width === 768)
				// Control: a header and a cell that may wrap do, because the flexible Account column leaves the
				// others no more than their narrowest width.
				head.classList.remove('text-nowrap')
				for (const cell of document.querySelectorAll('[data-accounts-cell], th[scope="row"]'))
					cell.closest('td, th')?.classList.remove('text-nowrap')
				expect(wrapped().length).toBeGreaterThan(0)
			} finally {
				destroyShowcase()
				history.replaceState(null, '', location.pathname)
			}
		},
		120_000,
	)

	it('sets the Annual value figures a full gutter clear of the Last contact dates at 1280 × 800', async () => {
		try {
			await page.viewport(1280, 800)
			await buildShowcase()
			await enterPage('Accounts')
			const row = requireValue(document.querySelector('[data-accounts-rows] > tr'))
			const figure = requireValue(row.querySelector('[data-accounts-cell="value"]'))
			const date = requireValue(row.querySelector('time'))
			const gutter = (): number =>
				requireValue(readLineBoxes(date).at(0)).left -
				requireValue(readLineBoxes(figure).at(-1)).right
			// A full gutter is 1.5 rem, the `pe-4` step, beyond the cells' own padding.
			expect(gutter()).toBeGreaterThanOrEqual(24)
			// Control: figures without the gutter sit one cell padding from the date.
			for (const cell of document.querySelectorAll('#accounts-table .text-end'))
				cell.classList.remove('pe-4')
			expect(gutter()).toBeLessThan(24)
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})

	it("resizes Account against Region from its separator at the region's width and restores the authored columns at 1280 × 800", async () => {
		try {
			await page.viewport(1280, 800)
			await buildShowcase()
			await enterPage('Accounts')
			const region = page.getByRole('region', { name: 'Customer accounts', exact: true }).element()
			const table = requireValue(region.querySelector('table'))
			const head = requireValue(table.tHead?.rows[0])
			const widths = (): readonly number[] =>
				Array.from(head.cells, (cell) => cell.getBoundingClientRect().width)
			const authored = widths()
			const row = table.getBoundingClientRect().width
			expect(
				page
					.getByRole('separator')
					.elements()
					.filter((element) => table.contains(element))
					.map((element) => element.getAttribute('aria-label')),
			).toEqual([
				'Account column width',
				'Region column width',
				'Stage column width',
				'Owner column width',
				'Annual value column width',
			])
			// The Account column holds the table's slack, so Region can take some of it.
			const separator = page.getByRole('separator', { name: 'Account column width', exact: true })
			separator.element().focus()
			await userEvent.keyboard('{ArrowLeft}{ArrowLeft}')
			const resized = widths()
			expect(requireValue(resized[1])).toBeLessThan(requireValue(authored[1]))
			expect(requireValue(resized[2]) - requireValue(authored[2])).toBeCloseTo(
				requireValue(authored[1]) - requireValue(resized[1]),
				0,
			)
			expect(table.getBoundingClientRect().width).toBeCloseTo(row, 0)
			expect(region.scrollWidth).toBeLessThanOrEqual(region.clientWidth)
			// The headers keep their names beside the separators the cells hold.
			expect(
				page
					.getByRole('columnheader', { name: 'Account', exact: true })
					.elements()
					.includes(requireValue(head.cells[1])),
			).toBe(true)
			await userEvent.keyboard('{Enter}')
			expect(widths().map(Math.round)).toEqual(authored.map(Math.round))
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})

	it('paints the band under a short page as the region surface the rows sit on at 1280 × 800', async () => {
		try {
			await page.viewport(1280, 800)
			await buildShowcase()
			await enterPage('Accounts')
			const region = page.getByRole('region', { name: 'Customer accounts', exact: true }).element()
			const table = requireValue(region.querySelector('table'))
			const cell = requireValue(table.querySelector('tbody td'))
			// The page's five rows leave a band of the region under the last row.
			expect(region.clientHeight).toBeGreaterThan(table.getBoundingClientRect().height)
			// The band shows a surface of its own, a different one from the rows', so it reads as space.
			expect(readBackgroundAlpha(region)).toBe(1)
			expect(readStyle(region, 'background-color')).not.toBe(readStyle(cell, 'background-color'))
			// Control: the region without its own surface shows the page through the band.
			region.classList.remove('bg-body-tertiary')
			expect(readBackgroundAlpha(region)).toBe(0)
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})

	it.each([
		{ width: 390, height: 844 },
		{ width: 320, height: 844 },
	])(
		'sets phone account status at its natural height with no reserved blank line at $width × $height',
		async ({ width, height }) => {
			try {
				await page.viewport(width, height)
				await buildShowcase()
				await enterPage('Accounts')
				const output = page.getByRole('status', { name: 'Accounts status', exact: true }).element()
				const row = requireValue(output.parentElement)
				const list = requireValue(document.querySelector('[data-accounts-cards]'))
				expect(readPerception('Accounts status')).toBe('12 accounts, no filters set.')
				// The gap from the sentence to the list is the stack's own margins, not a reserved blank line.
				const rhythm =
					Number.parseFloat(readStyle(row, 'margin-bottom')) +
					Number.parseFloat(readStyle(list, 'margin-top'))
				const gap = (): number =>
					list.getBoundingClientRect().top - requireValue(readLineBoxes(output).at(-1)).bottom
				expect(gap()).toBeLessThanOrEqual(rhythm + 4)
				expect(row.clientHeight).toBe(output.clientHeight)
				// Restoring the desktop reservation must add an unused line on a phone.
				const sizer = requireValue(row.querySelector('[data-accounts-sizer]'))
				sizer.classList.remove('d-none')
				sizer.classList.add('d-block')
				expect(row.clientHeight).toBeGreaterThan(output.clientHeight)
			} finally {
				destroyShowcase()
				history.replaceState(null, '', location.pathname)
			}
		},
		120_000,
	)

	it.each([
		{ width: 1280, height: 900, fits: true },
		{ width: 768, height: 844, fits: false },
	])(
		'keeps every column where it is across a rename where the table fits and shows the saved account at the table start at $width × $height',
		async ({ width, height, fits }) => {
			try {
				await page.viewport(width, height)
				await buildShowcase()
				await enterPage('Accounts')
				const region = page
					.getByRole('region', { name: 'Customer accounts', exact: true })
					.element()
				const table = requireValue(region.querySelector('table'))
				const head = requireValue(table.tHead)
				const edges = (): readonly number[] =>
					Array.from(
						requireValue(head.rows[0]).cells,
						(cell) =>
							cell.getBoundingClientRect().left -
							region.getBoundingClientRect().left +
							region.scrollLeft,
					)
				const drift = (from: readonly number[], to: readonly number[]): number =>
					Math.max(...to.map((edge, index) => Math.abs(edge - (from[index] ?? Number.NaN))))
				const reached: number[] = []
				const rename = async (from: string, to: string): Promise<void> => {
					await page.getByRole('button', { name: `Open ${from}`, exact: true }).click()
					// The click reveals the Open column, which lies off the start of a table that scrolls sideways.
					reached.push(region.scrollLeft)
					const drawer = page.getByRole('dialog', { name: from, exact: true })
					await expect.element(drawer).toBeVisible()
					await waitForAnimations(drawer.element())
					await drawer.getByRole('button', { name: `Edit ${from}`, exact: true }).click()
					await expect
						.element(page.getByRole('dialog', { name: 'Edit account', exact: true }))
						.toBeVisible()
					await page.getByRole('textbox', { name: 'Name (required)', exact: true }).fill(to)
					await page.getByRole('button', { name: 'Save', exact: true }).click()
					await waitForCondition(
						'the editor closes',
						() => page.getByRole('dialog').elements().length === 0,
					)
				}
				const before = edges()
				await rename('Northwind Freight', 'Northwind Freight Group')
				const after = edges()
				expect(reached.map((offset) => offset > 0)).toEqual([!fits])
				// A longer name moves no column where the table fits; where it scrolls, content sets each column.
				expect(
					drift(before, after) < 0.5,
					`columns hold where the table fits, drift ${String(drift(before, after))}`,
				).toBe(fits)
				// The saved account shows from the table start, with focus on its first control, where
				// focusing Open would carry the name out of view.
				await expect
					.element(
						page.getByRole('checkbox', { name: 'Select Northwind Freight Group', exact: true }),
					)
					.toHaveFocus()
				expect(region.scrollLeft).toBe(0)
				const name = requireValue(document.querySelector('[data-accounts-cell="name"]'))
				const box = requireValue(readLineBoxes(name).at(0))
				expect(box.left).toBeGreaterThanOrEqual(region.getBoundingClientRect().left)
				expect(box.right).toBeLessThanOrEqual(region.getBoundingClientRect().right)
				expect(document.activeElement).toBe(
					page
						.getByRole('checkbox', { name: 'Select Northwind Freight Group', exact: true })
						.element(),
				)
				// Control: without the flexible Account column a longer name moves the columns after it.
				requireValue(head.rows[0]?.cells[1]).classList.remove('w-100')
				const plain = edges()
				await rename('Northwind Freight Group', 'Northwind Freight Group Holdings International')
				expect(drift(plain, edges())).toBeGreaterThan(0.5)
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
		{ width: 768, height: 844 },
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
		{ width: 768, height: 844 },
	])(
		'sets every sortable header on the edge of its column cells, each on one line, at $width × $height',
		async ({ width, height }) => {
			await page.viewport(width, height)
			await buildShowcase()
			await enterPage('Accounts')
			const row = requireValue(document.querySelector('[data-accounts-rows] > tr'))
			const table = requireValue(row.closest('table'))
			const cell = (selector: string): DOMRect =>
				requireValue(readLineBoxes(requireValue(row.querySelector(selector))).at(0))
			const header = (key: string): readonly DOMRect[] =>
				readLineBoxes(requireValue(table.querySelector(`[data-table-sort="${key}"]`)))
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
			// Every header holds one line at both widths, and each sits on its cells' edge.
			expect(header('value')).toHaveLength(1)
			expect(misplaced()).toEqual([])
			// Control: a header pushed off its column's edge reads as misplaced.
			requireValue(table.querySelector('[data-table-sort="contacted"]')).classList.add('ms-4')
			expect(misplaced()).toHaveLength(1)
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

	it('shows Last contact in the one date form in the table and in the drawer', async () => {
		try {
			await page.viewport(1280, 900)
			await buildShowcase()
			await enterPage('Accounts')
			const row = requireValue(
				page
					.getByRole('button', { name: 'Open Northwind Freight', exact: true })
					.element()
					.closest('tr') ?? undefined,
			)
			const cell = requireValue(row.querySelector('time'))
			expect(cell.textContent).toBe('Oct 12, 2026')
			expect(cell.dateTime).toBe('2026-10-12')
			await page.getByRole('button', { name: 'Open Northwind Freight', exact: true }).click()
			const drawer = page.getByRole('dialog', { name: 'Northwind Freight', exact: true })
			await expect.element(drawer).toBeVisible()
			expect(
				readText(page.getByRole('tabpanel', { name: 'Overview', exact: true }).element()),
			).toContain('Last contact Oct 12, 2026')
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})

	it('closes the account drawer from its header alone and keeps Edit as the one footer action', async () => {
		try {
			await page.viewport(1280, 900)
			await buildShowcase()
			await enterPage('Accounts')
			await page.getByRole('button', { name: 'Open Northwind Freight', exact: true }).click()
			const drawer = page.getByRole('dialog', { name: 'Northwind Freight', exact: true })
			await expect.element(drawer).toBeVisible()
			await waitForAnimations(drawer.element())
			const buttons = describeTree(drawer.element())
				.split('\n')
				.map((line) => line.trim())
				.filter((line) => line.startsWith('button '))
			expect(buttons).toContain('button "Close account"')
			expect(buttons).toContain('button "Edit Northwind Freight"')
			expect(buttons.filter((line) => /^button "Close\b/u.test(line))).toStrictEqual([
				'button "Close account"',
			])
			expect(drawer.getByRole('button', { name: 'Close', exact: true }).elements()).toHaveLength(0)
			await drawer.getByRole('button', { name: 'Close account', exact: true }).click()
			await waitForCondition(
				'the drawer closes from its header control',
				() => page.getByRole('dialog').elements().length === 0,
			)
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
			// The typed name arms Cancel on its first press, so the second press discards the draft.
			await page.getByRole('button', { name: 'Cancel', exact: true }).click()
			await page.getByRole('button', { name: 'Confirm', exact: true }).click()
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
		'arms Cancel on a changed draft and discards on the second press without moving the footer at $width × $height',
		async ({ width, height }) => {
			try {
				await page.viewport(width, height)
				await buildShowcase()
				await enterPage('Accounts')
				await page.getByRole('button', { name: 'Open Northwind Freight', exact: true }).click()
				const drawer = page.getByRole('dialog', { name: 'Northwind Freight', exact: true })
				await waitForAnimations(drawer.element())
				await drawer.getByRole('button', { name: 'Edit Northwind Freight', exact: true }).click()
				const dialog = page.getByRole('dialog', { name: 'Edit account', exact: true })
				await expect.element(dialog).toBeVisible()
				await waitForAnimations(dialog.element())
				await page.getByRole('textbox', { name: 'Notes (optional)', exact: true }).fill('Draft')
				const cancel = dialog.getByRole('button', { name: 'Cancel', exact: true }).element()
				const save = dialog.getByRole('button', { name: 'Save', exact: true }).element()
				const resting = [cancel.getBoundingClientRect(), save.getBoundingClientRect()]
				await dialog.getByRole('button', { name: 'Cancel', exact: true }).click()
				await waitForFrame()
				expect(page.getByRole('dialog').elements()).toHaveLength(1)
				expect(cancel.hasAttribute('data-vn-armed')).toBe(true)
				expect(document.activeElement).toBe(cancel)
				expect(readPerception('Editor status')).toBe(
					'Discard your changes? Choose Confirm to discard them.',
				)
				// The warning takes the note's cell, so neither footer button moves under the pointer; the
				// armed label may only widen Cancel away from Save.
				expect(
					[cancel.getBoundingClientRect(), save.getBoundingClientRect()].map((box) => [
						box.top,
						box.right,
					]),
				).toStrictEqual(resting.map((box) => [box.top, box.right]))
				await dialog.getByRole('button', { name: 'Confirm', exact: true }).click()
				await waitForCondition(
					'the second press discards and closes the editor',
					() => page.getByRole('dialog').elements().length === 0,
				)
				await page.getByRole('button', { name: 'Open Northwind Freight', exact: true }).click()
				await waitForAnimations(drawer.element())
				expect(
					readText(page.getByRole('tabpanel', { name: 'Overview', exact: true }).element()),
				).not.toContain('Draft')
			} finally {
				destroyShowcase()
				history.replaceState(null, '', location.pathname)
			}
		},
	)

	it('turns Close, Escape, and the backdrop into an arming press of Cancel while the draft is changed', async () => {
		try {
			await page.viewport(1280, 900)
			await buildShowcase()
			await enterPage('Accounts')
			await page.getByRole('button', { name: 'New', exact: true }).click()
			const dialog = page.getByRole('dialog', { name: 'New account', exact: true })
			await expect.element(dialog).toBeVisible()
			await waitForAnimations(dialog.element())
			const name = page.getByRole('textbox', { name: 'Name (required)', exact: true })
			await name.fill('Harbor draft')
			const cancel = dialog.getByRole('button', { name: 'Cancel', exact: true }).element()
			await dialog.getByRole('button', { name: 'Close editor', exact: true }).click()
			await waitForAnimations(document.body)
			expect(page.getByRole('dialog').elements()).toHaveLength(1)
			expect(cancel.hasAttribute('data-vn-armed')).toBe(true)
			expect(document.activeElement).toBe(cancel)
			expect(readPerception('Editor status')).toBe(
				'Discard your changes? Choose Confirm to discard them.',
			)
			await name.click()
			expect(cancel.hasAttribute('data-vn-armed')).toBe(false)
			await userEvent.keyboard('{Escape}')
			await waitForAnimations(document.body)
			expect(page.getByRole('dialog').elements()).toHaveLength(1)
			expect(cancel.hasAttribute('data-vn-armed')).toBe(true)
			await name.click()
			const host = requireValue(document.querySelector<HTMLElement>('[data-accounts-modal]'))
			await page.elementLocator(host).click({ position: { x: 8, y: 8 } })
			await waitForAnimations(document.body)
			expect(page.getByRole('dialog').elements()).toHaveLength(1)
			expect(cancel.hasAttribute('data-vn-armed')).toBe(true)
			expect(name.element()).toHaveProperty('value', 'Harbor draft')
			await dialog.getByRole('button', { name: 'Confirm', exact: true }).click()
			await waitForCondition(
				'the armed Cancel discards and closes',
				() => page.getByRole('dialog').elements().length === 0,
			)
			expect(
				page.getByRole('button', { name: 'Open Harbor draft', exact: true }).elements(),
			).toHaveLength(0)
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})

	it('closes the editor on the first press of Cancel while the draft is unchanged', async () => {
		try {
			await page.viewport(1280, 900)
			await buildShowcase()
			await enterPage('Accounts')
			await page.getByRole('button', { name: 'New', exact: true }).click()
			const dialog = page.getByRole('dialog', { name: 'New account', exact: true })
			await expect.element(dialog).toBeVisible()
			await waitForAnimations(dialog.element())
			await dialog.getByRole('button', { name: 'Cancel', exact: true }).click()
			await waitForCondition(
				'an unchanged editor closes at once',
				() => page.getByRole('dialog').elements().length === 0,
			)
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})

	it('offers Undo for a bulk Assign and a bulk Move and keeps a later edit through Undo', async () => {
		try {
			await page.viewport(1280, 900)
			await buildShowcase()
			await enterPage('Accounts')
			const cell = (name: string, column: string): string =>
				requireValue(
					page
						.getByRole('button', { name: `Open ${name}`, exact: true })
						.element()
						.closest('tr')
						?.querySelector(`[data-accounts-cell="${column}"]`),
				).textContent
			await page.getByRole('checkbox', { name: 'Select Baltic Reefer Lines', exact: true }).click()
			await page.getByRole('checkbox', { name: 'Select Kestrel Produce', exact: true }).click()
			const assign = page.getByRole('button', { name: 'Assign to me', exact: true })
			await assign.click()
			expect([
				cell('Baltic Reefer Lines', 'owner'),
				cell('Kestrel Produce', 'owner'),
			]).toStrictEqual(['Dana Ortiz', 'Dana Ortiz'])
			await expect
				.element(page.getByRole('status').filter({ hasText: '2 accounts assigned to Dana Ortiz.' }))
				.toBeVisible()
			await page.getByRole('button', { name: 'Undo', exact: true }).click()
			expect([
				cell('Baltic Reefer Lines', 'owner'),
				cell('Kestrel Produce', 'owner'),
			]).toStrictEqual(['Alex Morgan', 'Samira Khan'])
			expect(readPerception('Accounts status')).toBe(
				'Assignment undone. 2 accounts return to the previous owner.',
			)
			await expect.element(assign).toHaveFocus()
			await waitForCondition(
				'Undo retires its notification',
				() => page.getByRole('button', { name: 'Undo', exact: true }).elements().length === 0,
			)
			await page.getByRole('button', { name: 'Move', exact: true }).click()
			await page.getByRole('button', { name: 'Lead', exact: true }).click()
			expect([
				cell('Baltic Reefer Lines', 'stage'),
				cell('Kestrel Produce', 'stage'),
			]).toStrictEqual(['Lead', 'Lead'])
			await page.getByRole('button', { name: 'Open Kestrel Produce', exact: true }).click()
			const drawer = page.getByRole('dialog', { name: 'Kestrel Produce', exact: true })
			await waitForAnimations(drawer.element())
			await drawer.getByRole('button', { name: 'Edit Kestrel Produce', exact: true }).click()
			await expect
				.element(page.getByRole('dialog', { name: 'Edit account', exact: true }))
				.toBeVisible()
			await page.getByRole('combobox', { name: 'Stage', exact: true }).selectOptions('Customer')
			await page.getByRole('button', { name: 'Save', exact: true }).click()
			await waitForCondition(
				'the editor closes',
				() => page.getByRole('dialog').elements().length === 0,
			)
			await page.getByRole('button', { name: 'Undo', exact: true }).click()
			expect([
				cell('Baltic Reefer Lines', 'stage'),
				cell('Kestrel Produce', 'stage'),
			]).toStrictEqual(['Proposal', 'Customer'])
			expect(readPerception('Accounts status')).toBe(
				'Move undone. 1 account returns to the previous stage.',
			)
			await expect.element(page.getByRole('button', { name: 'Move', exact: true })).toHaveFocus()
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
				expect(name.element()).toHaveProperty('required', true)
				const presses: boolean[] = []
				dialog
					.element()
					.addEventListener('mousedown', (event) => presses.push(event.defaultPrevented))
				await dialog.getByRole('button', { name: 'Save', exact: true }).click()
				expect(presses).toEqual([false])
				expect(
					requireValue(document.querySelector('[data-accounts-feedback="name"]')).textContent,
				).toBe('Enter a name for the account.')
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

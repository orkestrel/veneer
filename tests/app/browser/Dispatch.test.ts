import { requireValue, waitForCondition } from '@orkestrel/test'
import { pressKeys, readPerception, readStyle, readText } from '@orkestrel/test/browser'
import { createVeneerToaster } from '@src/browser'
import { afterEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import {
	COMPONENT_WAIT,
	LONG_RECEIPT,
	buildShowcase,
	collectShownToasts,
	enterPage,
	readPageFit,
	readRowKeys,
	readToastFit,
	resetShowcase,
	waitForPaint,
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
		expect(
			[...sidebar.querySelectorAll('.active')].map((element) => readText(element)),
		).toStrictEqual(['Shipments'])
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
					.getByText('Customs document check for HL-24073.', { exact: true }),
			)
			.toHaveTextContent('Customs document check for HL-24073.')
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

	it('marks each Activity row with one status dot and its word, caps the list at five, and adds Deliver entries', async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
		await enterPage('Dispatch')
		const list = requireValue(document.querySelector<HTMLElement>('[data-dispatch-activity]'))
		expect(list.classList.contains('timeline')).toBe(false)
		expect(list.children).toHaveLength(4)
		expect(
			[...list.querySelectorAll('[data-dispatch-entry-dot]')].map((dot) => dot.className),
		).toStrictEqual([
			'status-dot status-dot-success flex-shrink-0 mt-1',
			'status-dot status-dot-info flex-shrink-0 mt-1',
			'status-dot status-dot-primary flex-shrink-0 mt-1',
			'status-dot status-dot-warning flex-shrink-0 mt-1',
		])
		expect(
			[...list.querySelectorAll('[data-dispatch-entry-word]')].map((element) => readText(element)),
		).toStrictEqual(['Arrived', 'Received', 'Departed', 'Delayed'])
		expect(list.querySelectorAll('time[data-vn-time]')).toHaveLength(4)
		const resolve = page.getByRole('button', { name: 'Resolve HL-24073', exact: true })
		await resolve.click()
		await resolve.click()
		expect(list.children).toHaveLength(5)
		expect(readText(requireValue(list.querySelector('[data-dispatch-entry-word]')))).toBe(
			'Resolved',
		)
		expect(readText(requireValue(list.querySelector('[data-dispatch-entry-text]')))).toBe(
			'Customs document check for HL-24073.',
		)
		await page.getByRole('button', { name: 'Deliver HL-24071', exact: true }).click()
		expect(list.children).toHaveLength(5)
		expect(
			[...list.querySelectorAll('[data-dispatch-entry-word]')].map((element) => readText(element)),
		).toStrictEqual(['Delivered', 'Resolved', 'Arrived', 'Received', 'Departed'])
		expect(readText(requireValue(list.querySelector('[data-dispatch-entry-text]')))).toBe(
			'HL-24071 delivered to Gdańsk.',
		)
	})

	it('acts on Needs action beside Activity at 1280 px and stacked at 390 px until nothing needs action', async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
		await enterPage('Dispatch')
		const needs = page.getByRole('region', { name: 'Needs action', exact: true }).element()
		const activity = page.getByRole('region', { name: 'Activity', exact: true }).element()
		expect(
			Math.abs(needs.getBoundingClientRect().top - activity.getBoundingClientRect().top),
		).toBeLessThan(2)
		expect(activity.getBoundingClientRect().left).toBeGreaterThan(
			needs.getBoundingClientRect().right - 1,
		)
		expect(readPageFit()).toStrictEqual({
			repeated: 'nothing',
			sideways: 'fits',
			spill: 'nothing',
			region: 'nothing',
		})
		await page.viewport(390, 844)
		expect(activity.getBoundingClientRect().top).toBeGreaterThanOrEqual(
			needs.getBoundingClientRect().bottom - 1,
		)
		expect(readPageFit()).toStrictEqual({
			repeated: 'nothing',
			sideways: 'fits',
			spill: 'nothing',
			region: 'nothing',
		})
		await page.viewport(1280, 900)
		expect(needs.querySelectorAll('[data-dispatch-needs] > li')).toHaveLength(3)
		await page.getByRole('link', { name: 'All exceptions', exact: true }).click()
		await expect
			.element(page.getByRole('tab', { name: 'Exceptions', exact: true }))
			.toHaveAttribute('aria-selected', 'true')
		await page.getByRole('tab', { name: 'Overview', exact: true }).click()
		for (const id of ['HL-24073', 'HL-24072', 'HL-24079']) {
			const button = page.getByRole('button', { name: `Resolve ${id}`, exact: true })
			await button.click()
			await button.click()
		}
		expect(
			[...needs.querySelectorAll('[data-dispatch-needs] button')].map((button) => readText(button)),
		).toStrictEqual(['Deliver HL-24071', 'Deliver HL-24076', 'Deliver HL-24081'])
		for (const id of ['HL-24071', 'HL-24076', 'HL-24081'])
			await page.getByRole('button', { name: `Deliver ${id}`, exact: true }).click()
		await expect.element(page.getByText('Nothing needs action.', { exact: true })).toBeVisible()
		await page.getByRole('button', { name: 'Undo', exact: true }).click()
		await expect
			.element(page.getByRole('button', { name: 'Deliver HL-24081', exact: true }))
			.toBeVisible()
	})

	it('paints disabled Shipments pagination buttons directly without mirroring disabled on page items', async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
		await enterPage('Dispatch')
		await page.getByRole('tab', { name: 'Shipments', exact: true }).click()
		const pager = requireValue(document.querySelector<HTMLElement>('[data-dispatch-pager]'))
		const previous = requireValue(
			pager.querySelector<HTMLButtonElement>('button[data-table-move="previous"]'),
		)
		const next = requireValue(
			pager.querySelector<HTMLButtonElement>('button[data-table-move="next"]'),
		)
		const previousItem = requireValue(previous.closest('.page-item'))
		const nextItem = requireValue(next.closest('.page-item'))
		expect([
			previous.disabled,
			previousItem.classList.contains('disabled'),
			readStyle(previous, 'pointer-events'),
			next.disabled,
			nextItem.classList.contains('disabled'),
		]).toStrictEqual([true, false, 'none', false, false])
		expect(readStyle(previous, 'color')).not.toBe(readStyle(next, 'color'))
		await userEvent.click(next)
		expect([
			previous.disabled,
			previousItem.classList.contains('disabled'),
			next.disabled,
			nextItem.classList.contains('disabled'),
		]).toStrictEqual([false, false, false, false])
		await userEvent.click(next)
		expect([
			previous.disabled,
			previousItem.classList.contains('disabled'),
			next.disabled,
			nextItem.classList.contains('disabled'),
			readStyle(next, 'pointer-events'),
		]).toStrictEqual([false, false, true, false, 'none'])
	})

	it('rewinds the Shipments scroll offset on filter, sort, and page changes', async () => {
		await page.viewport(1280, 420)
		await buildShowcase()
		await enterPage('Dispatch')
		await page.getByRole('tab', { name: 'Shipments', exact: true }).click()
		const panes = requireValue(document.querySelector<HTMLElement>('[data-dispatch-panes]'))
		const limit = page.getByRole('combobox', { name: 'Shipments per page', exact: true })
		await limit.selectOptions('')
		expect(panes.scrollHeight).toBeGreaterThan(panes.clientHeight)
		panes.scrollTop = panes.scrollHeight
		expect(panes.scrollTop).toBeGreaterThan(0)
		await page.getByRole('searchbox', { name: 'Find shipment', exact: true }).fill('HL-240')
		expect(panes.scrollTop).toBe(0)
		panes.scrollTop = panes.scrollHeight
		expect(panes.scrollTop).toBeGreaterThan(0)
		await page.getByRole('button', { name: 'Destination', exact: true }).click()
		expect(panes.scrollTop).toBe(0)
		await limit.selectOptions('5')
		expect(panes.scrollHeight).toBeGreaterThan(panes.clientHeight)
		panes.scrollTop = panes.scrollHeight
		expect(panes.scrollTop).toBeGreaterThan(0)
		await page.getByRole('button', { name: 'Next', exact: true }).click()
		expect(panes.scrollTop).toBe(0)
	})

	it('places each route bar inside the route name cell wide enough at 390 px to separate 91% from 98%', async () => {
		await page.viewport(390, 844)
		await buildShowcase()
		await enterPage('Dispatch')
		const body = requireValue(document.querySelector<HTMLElement>('[data-dispatch-routes]'))
		const rows = [...body.querySelectorAll('tr')]
		expect(rows).toHaveLength(3)
		expect(rows.every((row) => row.cells.length === 3)).toBe(true)
		expect(
			rows.map((row) => [
				readText(requireValue(row.querySelector('[data-dispatch-route-title]'))),
				readText(requireValue(row.querySelector('[data-dispatch-route-value]'))),
				readText(requireValue(row.querySelector('[data-dispatch-route-band]'))),
			]),
		).toStrictEqual([
			['Baltic ports', '98%', 'On target'],
			['North Sea ports', '94%', 'Watch'],
			['Nordic ports', '89%', 'Behind'],
		])
		const firstRow = requireValue(rows[0])
		const bar = requireValue(firstRow.querySelector<HTMLElement>('th .chart-bar.chart-bar-sm'))
		expect(bar.getAttribute('data-vn-share')).toBe('98')
		const width98 = bar.getBoundingClientRect().width
		try {
			bar.setAttribute('data-vn-share', '91')
			const width91 = bar.getBoundingClientRect().width
			const diff = width98 - width91
			expect(width98).toBeGreaterThan(140)
			expect(diff).toBeGreaterThan(10)
			expect(Math.round(width98)).toBe(Math.round(width91 + diff))
		} finally {
			bar.setAttribute('data-vn-share', '98')
		}
		expect(readPageFit()).toStrictEqual({
			repeated: 'nothing',
			sideways: 'fits',
			spill: 'nothing',
			region: 'nothing',
		})
	})

	it('returns focus to Views after a drawer choice at 390 px and leaves focus on the tab at 1200 px', async () => {
		await page.viewport(390, 844)
		await buildShowcase()
		await enterPage('Dispatch')
		const views = page.getByRole('button', { name: 'Views', exact: true })
		const viewsButton = views.element()
		const sidebar = requireValue(document.querySelector<HTMLElement>('[data-dispatch-sidebar]'))
		expect(
			[...sidebar.querySelectorAll<HTMLButtonElement>('[data-dispatch-view]')].map((button) => [
				button.getAttribute('data-bs-dismiss'),
				button.getAttribute('data-bs-target'),
			]),
		).toStrictEqual([
			['offcanvas', '#dispatch-sidebar'],
			['offcanvas', '#dispatch-sidebar'],
			['offcanvas', '#dispatch-sidebar'],
		])
		await views.click()
		await waitForCondition(
			'Views drawer opens for Shipments',
			() => sidebar.classList.contains('show') && !sidebar.classList.contains('showing'),
			COMPONENT_WAIT,
		)
		await page.getByRole('tab', { name: 'Shipments', exact: true }).click()
		await waitForCondition(
			'choosing Shipments returns focus to Views at 390 px',
			() => !sidebar.classList.contains('show') && document.activeElement === viewsButton,
			COMPONENT_WAIT,
		)
		await views.click()
		await waitForCondition(
			'Views drawer opens for Due today',
			() => sidebar.classList.contains('show') && !sidebar.classList.contains('showing'),
			COMPONENT_WAIT,
		)
		await page.getByRole('button', { name: 'Due today', exact: true }).click()
		await waitForCondition(
			'choosing Due today returns focus to Views at 390 px',
			() => !sidebar.classList.contains('show') && document.activeElement === viewsButton,
			COMPONENT_WAIT,
		)
		// Widening past lg hides Views while the drawer is open; closing cannot focus the hidden trigger.
		await views.click()
		await waitForCondition(
			'Views drawer opens before widening',
			() => sidebar.classList.contains('show') && !sidebar.classList.contains('showing'),
			COMPONENT_WAIT,
		)
		await page.viewport(1200, 900)
		await waitForPaint()
		const overview = page.getByRole('tab', { name: 'Overview', exact: true })
		await overview.click()
		await waitForCondition(
			'drawer closes after widening to 1200 px',
			() => !sidebar.classList.contains('show') && !sidebar.classList.contains('hiding'),
			COMPONENT_WAIT,
		)
		expect(document.activeElement).not.toBe(viewsButton)
		const exceptions = page.getByRole('tab', { name: 'Exceptions', exact: true })
		await exceptions.click()
		expect(document.activeElement).toBe(exceptions.element())
	})

	it('hands the status line between Resolve buttons and restores the resting line on Escape', async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
		await enterPage('Dispatch')
		await page.getByRole('combobox', { name: 'Period', exact: true }).selectOptions('week')
		const strip = requireValue(document.querySelector<HTMLElement>('[data-dispatch-strip]'))
		expect(strip.getAttribute('data-vn-tone')).toBe('secondary')
		expect(readPerception('Dispatch status')).toBe("Showing this week's figures.")
		await page.getByRole('tab', { name: 'Exceptions', exact: true }).click()
		const resolves = document.querySelectorAll<HTMLButtonElement>('[data-dispatch-resolve]')
		const customs = requireValue(resolves[0])
		const carrier = requireValue(resolves[1])
		await userEvent.click(customs)
		expect(customs.classList.contains('btn-danger')).toBe(true)
		expect(strip.getAttribute('data-vn-tone')).toBe('warning')
		expect(readPerception('Dispatch status')).toBe('Press Resolve again. It cannot be reopened.')
		carrier.click()
		expect(customs.classList.contains('btn-danger')).toBe(false)
		expect(carrier.classList.contains('btn-danger')).toBe(true)
		expect(strip.getAttribute('data-vn-tone')).toBe('warning')
		expect(readPerception('Dispatch status')).toBe('Press Resolve again. It cannot be reopened.')
		await pressKeys('{Escape}')
		expect(carrier.classList.contains('btn-danger')).toBe(false)
		expect(strip.getAttribute('data-vn-tone')).toBe('secondary')
		expect(readPerception('Dispatch status')).toBe("Showing this week's figures.")
	})

	it.each([390, 1280])(
		'hides Clear search while the shipment search is empty, shows it when filled, and shows the table empty part when no shipment matches, at %i px',
		async (width) => {
			await page.viewport(width, 844)
			await buildShowcase()
			await enterPage('Dispatch')
			const stage = requireValue(document.querySelector<HTMLElement>('#dispatch'))
			const tab = requireValue(stage.querySelector<HTMLElement>('#dispatch-shipments-tab'))
			tab.click()
			const search = requireValue(stage.querySelector<HTMLInputElement>('#dispatch-search'))
			const clear = requireValue(
				stage.querySelector<HTMLButtonElement>('button[command="--clear"]'),
			)
			const empty = requireValue(
				stage.querySelector<HTMLElement>('#dispatch-shipments [data-vn-empty]'),
			)
			expect([search.placeholder, readStyle(clear, 'visibility'), empty.hidden]).toStrictEqual([
				'Number or destination',
				'hidden',
				true,
			])
			await page.elementLocator(search).fill('no-such-shipment')
			expect([readStyle(clear, 'visibility'), empty.hidden]).toStrictEqual(['visible', false])
			await page.elementLocator(clear).click()
			expect([search.value, readStyle(clear, 'visibility'), empty.hidden]).toStrictEqual([
				'',
				'hidden',
				true,
			])
		},
	)

	it('filters shipments through data-table-filter, resets to page 1, keeps status across search and row updates, and clears the field after paint', async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
		await enterPage('Dispatch')
		await page.getByRole('tab', { name: 'Shipments', exact: true }).click()
		const stage = requireValue(document.querySelector<HTMLElement>('#dispatch'))
		const search = page.getByRole('searchbox', { name: 'Find shipment', exact: true })
		const searchInput = requireValue(stage.querySelector<HTMLInputElement>('#dispatch-search'))
		const status = page.getByRole('combobox', { name: 'Status', exact: true })
		const statusSelect = requireValue(stage.querySelector<HTMLSelectElement>('#dispatch-status'))
		const summary = requireValue(stage.querySelector<HTMLOutputElement>('[data-table-range]'))
		const wipe = requireValue(
			stage.querySelector<HTMLButtonElement>(
				'button[command="--clear"][commandfor="dispatch-search"]',
			),
		)
		expect(searchInput.getAttribute('data-table-filter')).toBe('id')
		await page.getByRole('button', { name: 'Next', exact: true }).click()
		await waitForCondition(
			'page 2 draws',
			() => readRowKeys(stage)[0] === 'HL-24076' && summary.textContent === '6–10 of 12 shipments',
		)
		await search.fill('HL-24071')
		await waitForCondition(
			'search resets to page 1',
			() =>
				readRowKeys(stage).join() === 'HL-24071' && summary.textContent === '1–1 of 1 shipments',
		)
		expect([
			searchInput.value,
			readPerception('Dispatch status'),
			summary.textContent,
		]).toStrictEqual(['HL-24071', '1 shipment matches.', '1–1 of 1 shipments'])
		await userEvent.click(wipe)
		await waitForCondition(
			'clearing search restores page 1',
			() => readRowKeys(stage).length === 5 && summary.textContent === '1–5 of 12 shipments',
		)
		expect([
			searchInput.value,
			readPerception('Dispatch status'),
			summary.textContent,
		]).toStrictEqual(['', '12 shipments match.', '1–5 of 12 shipments'])
		await status.selectOptions('In transit')
		await waitForCondition(
			'status filter narrows shipments',
			() =>
				readRowKeys(stage).join() === 'HL-24071,HL-24075,HL-24079' &&
				summary.textContent === '1–3 of 3 shipments',
		)
		expect(readPerception('Dispatch status')).toBe('3 shipments match.')
		await search.fill('Gothenburg')
		await waitForCondition(
			'search composes with status filter',
			() =>
				readRowKeys(stage).join() === 'HL-24075' && summary.textContent === '1–1 of 1 shipments',
		)
		expect([
			searchInput.value,
			statusSelect.value,
			readPerception('Dispatch status'),
			summary.textContent,
		]).toStrictEqual(['Gothenburg', 'In transit', '1 shipment matches.', '1–1 of 1 shipments'])
		await userEvent.click(wipe)
		await waitForCondition(
			'clearing search keeps status filter in force',
			() =>
				readRowKeys(stage).join() === 'HL-24071,HL-24075,HL-24079' &&
				summary.textContent === '1–3 of 3 shipments',
		)
		expect([
			searchInput.value,
			statusSelect.value,
			readPerception('Dispatch status'),
			summary.textContent,
		]).toStrictEqual(['', 'In transit', '3 shipments match.', '1–3 of 3 shipments'])
		await status.selectOptions('')
		await search.fill('HL-24071')
		await waitForCondition(
			'search narrows to HL-24071',
			() => readRowKeys(stage).join() === 'HL-24071',
		)
		await page.getByRole('button', { name: 'Deliver for HL-24071', exact: true }).click()
		await waitForCondition(
			'deliver updates row without dropping search filter',
			() =>
				readRowKeys(stage).join() === 'HL-24071' &&
				stage.querySelector('[data-dispatch-cell="status"]')?.textContent === 'Delivered',
		)
		expect(searchInput.value).toBe('HL-24071')
		await page.getByRole('button', { name: 'Undo', exact: true }).click()
		await waitForCondition(
			'undo replaces row without dropping search filter',
			() =>
				readRowKeys(stage).join() === 'HL-24071' &&
				stage.querySelector('[data-dispatch-cell="status"]')?.textContent === 'In transit',
		)
		expect(searchInput.value).toBe('HL-24071')
		const clearButton = requireValue(
			stage.querySelector<HTMLButtonElement>('[data-dispatch-toolbar] button[data-dispatch-clear]'),
		)
		clearButton.click()
		expect(searchInput.value).toBe('HL-24071')
		await waitForCondition(
			'binding clears search field and restores page 1',
			() =>
				searchInput.value === '' &&
				readRowKeys(stage).length === 5 &&
				summary.textContent === '1–5 of 12 shipments',
		)
		expect(readPerception('Dispatch status')).toBe('Filters cleared. 12 shipments.')
		await search.fill('HL-24071')
		await waitForCondition(
			'search narrows before saved view choice',
			() => readRowKeys(stage).join() === 'HL-24071',
		)
		await page.getByRole('button', { name: 'Due today', exact: true }).click()
		await waitForCondition(
			'saved view clears search field through binding',
			() => searchInput.value === '' && readRowKeys(stage).join() === 'HL-24071,HL-24076,HL-24081',
		)
		expect(readPerception('Dispatch status')).toContain('Due today: 3 shipments')
	})
})

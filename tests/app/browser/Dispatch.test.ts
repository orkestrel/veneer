import { requireValue, waitForCondition, waitForDelay } from '@orkestrel/test'
import {
	readContrast,
	readPerception,
	readStyle,
	readText,
	waitForAnimations,
	waitForFrame,
} from '@orkestrel/test/browser'
import { afterEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import {
	COMPONENT_WAIT,
	buildShowcase,
	collectScrollRegions,
	destroyShowcase,
	enterPage,
	parkShowcasePointer,
	readBackgroundAlpha,
	readBarEdges,
	readLineBoxes,
	readPanelReach,
	recordBlockSizes,
	resetShowcase,
} from '../../setupBrowser.js'

const VIEWPORT = Object.freeze({ width: innerWidth, height: innerHeight })

afterEach(() => resetShowcase(VIEWPORT))

describe('Dispatch', () => {
	it.each([320, 360, 390, 440])(
		'keeps phone dispatch controls grouped and shipment rows compact at %s',
		async (width) => {
			await page.viewport(width, 844)
			await buildShowcase()
			await enterPage('Dispatch')
			const views = page
				.getByRole('button', { name: 'Views', exact: true })
				.element()
				.getBoundingClientRect()
			const switcher = page
				.getByRole('button', { name: 'Switch to', exact: true })
				.element()
				.getBoundingClientRect()
			const label = requireValue(
				document.querySelector('label[for="dispatch-period"]'),
			).getBoundingClientRect()
			const period = requireValue(
				document.querySelector('[data-dispatch-period]'),
			).getBoundingClientRect()
			const sizer = requireValue(
				document.querySelector('[data-dispatch-sizer]'),
			).getBoundingClientRect()
			console.info('Phone Dispatch geometry', {
				width,
				views: views.top,
				switcher: switcher.top,
				label: label.top,
				period: period.top,
				reservation: sizer.height,
			})
			expect.soft(Math.abs(views.top - switcher.top)).toBeLessThanOrEqual(1)
			expect
				.soft(Math.abs(label.top + label.height / 2 - period.top - period.height / 2))
				.toBeLessThanOrEqual(1)
			expect.soft(sizer.height).toBe(0)
			await page.getByRole('button', { name: 'Views', exact: true }).click()
			await page.getByRole('tab', { name: 'Shipments', exact: true }).click()
			await waitForAnimations(document.body)
			const row = requireValue(document.querySelector('[data-dispatch-rows] tr'))
			console.info('Phone shipment row', { width, height: row.getBoundingClientRect().height })
			expect.soft(row.getBoundingClientRect().height).toBeLessThanOrEqual(56)
		},
	)

	it('integrates the native pager with shipment wording and focus at both bounds', async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
		await enterPage('Dispatch')
		await page.getByRole('tab', { name: 'Shipments', exact: true }).click()
		const pager = page.getByRole('navigation', { name: 'Shipment pages', exact: true })
		const limit = pager.getByRole('combobox', { name: 'Shipments per page', exact: true })
		await expect.element(limit).toBeVisible()
		await limit.selectOptions('10')
		await expect.element(pager).toHaveTextContent('1–10 of 12 shipments · Page 1 of 2')
		const next = pager.getByRole('button', { name: 'Next', exact: true })
		const previous = pager.getByRole('button', { name: 'Previous', exact: true })
		await next.click()
		await expect.element(pager).toHaveTextContent('11–12 of 12 shipments · Page 2 of 2')
		await expect.element(previous).toHaveFocus()
		await previous.click()
		await expect.element(next).toHaveFocus()
		await limit.selectOptions('')
		await expect.element(pager).toHaveTextContent('1–12 of 12 shipments · Page 1 of 1')
		await expect.element(next).toBeDisabled()
		await expect.element(previous).toBeDisabled()
	})

	it.each(['Baltic ports', 'North Sea ports', 'Nordic ports'])(
		'D9 each route row carries a bar whose value equals its percentage: %s',
		async (name) => {
			await page.viewport(1280, 900)
			await buildShowcase()
			await enterPage('Dispatch')
			const row = page
				.getByRole('row')
				.filter({ has: page.getByRole('rowheader', { name, exact: true }) })
			const bar = row.getByRole('progressbar').element()
			expect(bar).toBeInstanceOf(HTMLProgressElement)
			expect(bar.getAttribute('aria-label')).toBe(`${name} on time`)
			expect(Number(bar.getAttribute('value'))).toBe(
				Number(
					row.element().querySelector('[data-dispatch-route-value]')?.textContent?.replace('%', ''),
				),
			)
			expect(bar.getAttribute('max')).toBe('100')
		},
	)
	it('D9 the fourth KPI is fully inside the 390 frame', async () => {
		await page.viewport(390, 844)
		await buildShowcase()
		await enterPage('Dispatch')
		const metrics = requireValue(document.querySelector('[data-dispatch-metrics]'))
		const first = requireValue(metrics.firstElementChild).getBoundingClientRect()
		const last = requireValue(metrics.lastElementChild).getBoundingClientRect()
		const frame = requireValue(metrics.closest('[data-workbench-frame]')).getBoundingClientRect()
		expect(last.right).toBeLessThanOrEqual(frame.right)
		expect(last.bottom).toBeLessThanOrEqual(frame.bottom)
		expect(last.left).toBeGreaterThan(first.left)
		expect(last.top - first.top).toBeLessThanOrEqual(first.height + 9)
	})
	it.each([390, 1280])('D9 Shipments has no nested scrolling at %s', async (width) => {
		await page.viewport(width, 844)
		await buildShowcase()
		await enterPage('Dispatch')
		if (width < 992) await page.getByRole('button', { name: 'Views', exact: true }).click()
		await page.getByRole('tab', { name: 'Shipments', exact: true }).click()
		const panes = requireValue(document.querySelector<HTMLElement>('[data-dispatch-panes]'))
		const region = requireValue(
			document.querySelector<HTMLElement>('#dispatch-shipments [role="region"]'),
		)
		expect(width < 992 || region.scrollWidth <= region.clientWidth).toBe(true)
		expect(width >= 992 || panes.scrollHeight <= panes.clientHeight).toBe(true)
		expect(collectScrollRegions(region, 'block')).toEqual([])
		expect(panes.scrollHeight > panes.clientHeight && region.scrollWidth > region.clientWidth).toBe(
			false,
		)
	})
	it('AF names the narrow drawer and its trigger Views', async () => {
		try {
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
		} finally {
			destroyShowcase()
		}
	})
	it('arms Resolve on the first press, names the exception, and resolves on the second', async () => {
		try {
			await page.viewport(1280, 900)
			await buildShowcase()
			await enterPage('Dispatch')
			await page.getByRole('tab', { name: 'Exceptions', exact: true }).click()
			const status = requireValue(
				document.querySelector<HTMLOutputElement>('output[data-dispatch-statusline]'),
			)
			const line = requireValue(status.parentElement).getBoundingClientRect().height
			const resting = status.value
			const resolve = page
				.getByRole('button', { name: 'Resolve Delivery contact missing', exact: true })
				.element()
			await page
				.getByRole('button', { name: 'Resolve Delivery contact missing', exact: true })
				.click()
			expect(document.querySelectorAll('[data-dispatch-exception-item]')).toHaveLength(3)
			expect(resolve.hasAttribute('data-vn-armed')).toBe(true)
			expect(document.activeElement).toBe(resolve)
			expect(readPerception('Dispatch status')).toBe(
				'Resolve Delivery contact missing? It cannot be reopened. Choose Confirm to resolve it.',
			)
			// The status keeps the height its sizer reserves, so the exceptions below it stay put.
			expect(requireValue(status.parentElement).getBoundingClientRect().height).toBe(line)
			await userEvent.keyboard('{Escape}')
			expect(resolve.hasAttribute('data-vn-armed')).toBe(false)
			expect(status.value).toBe(resting)
			await page
				.getByRole('button', { name: 'Resolve Delivery contact missing', exact: true })
				.click()
			await page.getByRole('button', { name: 'Confirm', exact: true }).click()
			expect(document.querySelectorAll('[data-dispatch-exception-item]')).toHaveLength(2)
			expect(readPerception('Dispatch status')).toBe(
				'Delivery contact missing resolved. 2 open exceptions left; Activity lists the change.',
			)
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})
	it('resolves every exception into Activity without changing shipment status', async () => {
		try {
			await page.viewport(1280, 900)
			await buildShowcase()
			await enterPage('Dispatch')
			await page.getByRole('tab', { name: 'Exceptions', exact: true }).click()
			expect(document.querySelectorAll('[data-dispatch-exception-item] h3 svg')).toHaveLength(3)
			await page
				.getByRole('button', { name: 'Resolve Customs document check', exact: true })
				.click()
			await page.getByRole('button', { name: 'Confirm', exact: true }).click()
			expect(readPerception('Dispatch status')).toBe(
				'Customs document check resolved. 2 open exceptions left; Activity lists the change.',
			)
			await page.getByRole('button', { name: 'Resolve Carrier delay', exact: true }).click()
			await page.getByRole('button', { name: 'Confirm', exact: true }).click()
			expect(readPerception('Dispatch status')).toBe(
				'Carrier delay resolved. 1 open exception left; Activity lists the change.',
			)
			await page
				.getByRole('button', { name: 'Resolve Delivery contact missing', exact: true })
				.click()
			await page.getByRole('button', { name: 'Confirm', exact: true }).click()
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

	it('shows Ship by and ETA in the one date form and keeps the instant in the datetime attribute', async () => {
		try {
			await page.viewport(1280, 900)
			await buildShowcase()
			await enterPage('Dispatch')
			await page.getByRole('tab', { name: 'Shipments', exact: true }).click()
			const row = requireValue(
				document.getElementById('dispatch-tracking-HL-24071')?.closest('tr') ?? undefined,
			)
			const ship = requireValue(row.querySelector('[data-dispatch-cell="ship"]'))
			const eta = requireValue(row.querySelector('[data-dispatch-cell="eta"]'))
			expect(ship.textContent).toBe('Oct 10, 2026')
			expect(eta.textContent).toBe('Oct 12, 2026, 10:00 UTC')
			expect(ship.getAttribute('datetime')).toBe('2026-10-10')
			expect(eta.getAttribute('datetime')).toBe('2026-10-12T10:00:00Z')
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
				"Due today: 3 shipments with an ETA on Oct 12, 2026, the sample's dispatch day.",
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

	it.each([
		{ width: 1280, height: 800, overflows: false },
		{ width: 1280, height: 600, overflows: true },
	])(
		'holds the Dispatch window at one height across tabs, saved views, and resolved exceptions at $width × $height and opens each pane at its top',
		async ({ width, height, overflows }) => {
			try {
				await page.viewport(width, height)
				await buildShowcase()
				await enterPage('Dispatch')
				const drawn = width < 992
				const panes = requireValue(document.querySelector<HTMLElement>('[data-dispatch-panes]'))
				const status = requireValue(
					document.querySelector<HTMLElement>('[data-dispatch-statusline]'),
				)
				const sidebar = requireValue(document.getElementById('dispatch-sidebar'))
				const dispatchWindow = requireValue(panes.closest<HTMLElement>('.row'))
				const frame = requireValue(dispatchWindow.closest<HTMLElement>('[data-workbench-frame]'))
				const tabs = page.getByRole('tablist', { name: 'Dispatch views', exact: true })
				// Sub-pixel layout rounds a fixed fraction of the viewport within half a pixel.
				expect(dispatchWindow.getBoundingClientRect().height).toBeCloseTo(innerHeight * 0.75, 0)
				expect(panes.classList.contains('level')).toBe(false)
				expect(panes.classList.contains('overflow-y-auto')).toBe(true)
				// The recording reports every size the frame and the window take, so a change between two
				// awaited steps cannot pass unseen.
				const recording = recordBlockSizes([frame, dispatchWindow])
				await waitForFrame()
				await waitForFrame()
				const arrival = [...recording.sizes]
				expect(arrival).toHaveLength(2)
				const overflowing: boolean[] = []
				const offsets: number[] = []
				const statusTops: number[] = []
				const rewound: number[] = []
				if (overflows) {
					// Shipments under All overflows; the status stays put while the panes scroll, and a tab
					// switch opens the incoming pane at its top. The check runs before any saved view,
					// because a swap after one resets the offset whether or not the listener runs.
					if (drawn) {
						await page.getByRole('button', { name: 'Views', exact: true }).click()
						await waitForAnimations(sidebar)
					}
					await tabs.getByRole('tab', { name: 'Shipments', exact: true }).click()
					if (drawn) await waitForAnimations(sidebar)
					overflowing.push(panes.scrollHeight > panes.clientHeight)
					statusTops.push(status.getBoundingClientRect().top)
					panes.scrollTop = panes.scrollHeight
					offsets.push(panes.scrollTop)
					statusTops.push(status.getBoundingClientRect().top)
					if (drawn) {
						await page.getByRole('button', { name: 'Views', exact: true }).click()
						await waitForAnimations(sidebar)
					}
					await tabs.getByRole('tab', { name: 'Overview', exact: true }).click()
					if (drawn) await waitForAnimations(sidebar)
					rewound.push(panes.scrollTop)
				}
				// Below lg the sidebar is a drawer that Views opens and a choice closes.
				for (const tab of ['Shipments', 'Exceptions']) {
					if (drawn) {
						await page.getByRole('button', { name: 'Views', exact: true }).click()
						await waitForAnimations(sidebar)
					}
					await tabs.getByRole('tab', { name: tab, exact: true }).click()
					if (drawn) await waitForAnimations(sidebar)
					await expect.element(page.getByRole('tabpanel', { name: tab, exact: true })).toBeVisible()
				}
				for (const task of [
					'Customs document check',
					'Carrier delay',
					'Delivery contact missing',
				]) {
					await page.getByRole('button', { name: `Resolve ${task}`, exact: true }).click()
					await page.getByRole('button', { name: 'Confirm', exact: true }).click()
					expect(readPerception('Dispatch status')).toContain(`${task} resolved.`)
				}
				if (drawn) {
					await page.getByRole('button', { name: 'Views', exact: true }).click()
					await waitForAnimations(sidebar)
				}
				await tabs.getByRole('tab', { name: 'Overview', exact: true }).click()
				if (drawn) await waitForAnimations(sidebar)
				await expect
					.element(page.getByRole('region', { name: 'Activity', exact: true }))
					.toHaveTextContent('Resolved: Delivery contact missing')
				for (const view of ['Delayed', 'Due today', 'All']) {
					if (drawn) {
						await page.getByRole('button', { name: 'Views', exact: true }).click()
						await waitForAnimations(sidebar)
					}

					await page.getByRole('button', { name: view, exact: true }).click()
					if (drawn) await waitForAnimations(sidebar)
				}
				if (overflows) {
					// A saved view that keeps Shipments active fires no tab event, so the view opens the pane
					// at its top itself.
					if (drawn) {
						await page.getByRole('button', { name: 'Views', exact: true }).click()
						await waitForAnimations(sidebar)
					}
					await tabs.getByRole('tab', { name: 'Shipments', exact: true }).click()
					if (drawn) await waitForAnimations(sidebar)
					panes.scrollTop = panes.scrollHeight
					offsets.push(panes.scrollTop)
					if (drawn) {
						await page.getByRole('button', { name: 'Views', exact: true }).click()
						await waitForAnimations(sidebar)
					}
					await page.getByRole('button', { name: 'Delayed', exact: true }).click()
					if (drawn) await waitForAnimations(sidebar)
					rewound.push(panes.scrollTop)
				}
				// On an overflowing row Shipments overflowed, each scroll left an offset, the status held its
				// top while the panes scrolled, and a tab switch and a saved view each rewound the offset.
				expect(overflowing).toEqual(overflows ? [true] : [])
				expect(offsets.map((offset) => offset > 0)).toEqual(overflows ? [true, true] : [])
				expect(new Set(statusTops).size).toBe(overflows ? 1 : 0)
				expect(rewound).toEqual(overflows ? [0, 0] : [])
				await waitForFrame()
				recording.disconnect()
				expect(recording.sizes).toEqual(arrival)
				// Control: without svh-75 the frame follows the view's row count.
				dispatchWindow.classList.remove('svh-lg-75')
				const free: number[] = []
				for (const view of ['All', 'Delayed']) {
					if (drawn) {
						await page.getByRole('button', { name: 'Views', exact: true }).click()
						await waitForAnimations(sidebar)
					}
					await page.getByRole('button', { name: view, exact: true }).click()
					if (drawn) await waitForAnimations(sidebar)
					await waitForFrame()
					free.push(frame.getBoundingClientRect().height)
				}
				dispatchWindow.classList.add('svh-lg-75')
				expect(requireValue(free[1])).toBeLessThan(requireValue(free[0]))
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
		'aligns the Dispatch bar controls with the window columns within one pixel at $width × $height',
		async ({ width, height }) => {
			await page.viewport(width, height)
			await buildShowcase()
			await enterPage('Dispatch')
			const wide = width >= 992
			const bar = requireValue(document.querySelector<HTMLElement>('[data-dispatch-bar]'))
			const panes = requireValue(document.querySelector<HTMLElement>('[data-dispatch-panes]'))
			const pane = requireValue(panes.querySelector<HTMLElement>('.tab-pane.active'))
			const tab = requireValue(
				document.querySelector<HTMLElement>('[data-dispatch-tab="overview"]'),
			)
			// The window's content edges: the sidebar's first tab text from lg and the active pane below
			// it lead, and the panes' inset trails at every width. A scrolling pane's classic scrollbar
			// narrows its content, so the trailing edge reads from the panes' border box.
			const text = document.createRange()
			text.selectNodeContents(tab)
			const lead =
				(wide ? requireValue(tab.parentElement) : pane).getBoundingClientRect().left +
				(wide ? 16 : 0)
			const trail =
				panes.getBoundingClientRect().right -
				Number.parseFloat(getComputedStyle(panes).paddingRight)
			const [aligned, padded] = readBarEdges(bar, lead, trail)
			expect(Math.abs(aligned.lead)).toBeLessThanOrEqual(1)
			expect(Math.abs(aligned.trail)).toBeLessThanOrEqual(1)
			// Control: extra bar padding on both sides moves the controls inside the window's edges.
			expect(padded.lead).toBeGreaterThan(1)
			expect(padded.trail).toBeLessThan(-1)
		},
		120_000,
	)

	it.each([
		{ width: 1280, height: 800 },
		{ width: 390, height: 844 },
	])(
		'holds every Shipments header on one line, Tracking number among them, in each view at $width × $height',
		async ({ width, height }) => {
			try {
				await page.viewport(width, height)
				await buildShowcase()
				await enterPage('Dispatch')
				const drawn = width < 992
				const sidebar = requireValue(document.getElementById('dispatch-sidebar'))
				const head = requireValue(
					document.querySelector<HTMLTableSectionElement>('[data-dispatch-columns]'),
				)
				const region = requireValue(
					document.querySelector<HTMLElement>('#dispatch-shipments [role="region"]'),
				)
				if (drawn) {
					await page.getByRole('button', { name: 'Views', exact: true }).click()
					await waitForAnimations(sidebar)
				}
				await page
					.getByRole('tablist', { name: 'Dispatch views', exact: true })
					.getByRole('tab', { name: 'Shipments', exact: true })
					.click()
				if (drawn) await waitForAnimations(sidebar)
				await expect
					.element(page.getByRole('tabpanel', { name: 'Shipments', exact: true }))
					.toBeVisible()
				const wrapped = (): readonly string[] =>
					Array.from(requireValue(head.rows[0]).cells)
						.filter((cell) => cell.querySelector('.visually-hidden') === null)
						.filter(
							(cell) => new Set(readLineBoxes(cell).map((line) => Math.round(line.top))).size > 1,
						)
						.map((cell) => readText(cell))
				expect(wrapped()).toEqual([])
				await page.getByRole('combobox', { name: 'Status', exact: true }).selectOptions('Delayed')
				await expect
					.element(page.getByRole('navigation', { name: 'Shipment pages', exact: true }))
					.toHaveTextContent('Page 1 of 1')
				expect(wrapped()).toEqual([])
				// Control: a region narrower than the table squeezes it, and a header that may wrap does.
				region.style.width = '300px'
				expect(wrapped()).toEqual([])
				head.classList.remove('text-nowrap')
				requireValue(head.closest('table')).classList.remove('text-nowrap')
				for (const cell of requireValue(head.rows[0]).cells) cell.classList.remove('text-nowrap')
				expect(wrapped()).toContain('Tracking number')
				head.classList.add('text-nowrap')
				requireValue(head.closest('table')).classList.toggle('text-nowrap', width < 992)
				region.style.width = ''
			} finally {
				destroyShowcase()
				history.replaceState(null, '', location.pathname)
			}
		},
		120_000,
	)

	it.each([
		{ width: 1280, height: 800 },
		{ width: 1440, height: 900 },
		{ width: 390, height: 844 },
	])(
		'shows the sideways hint wherever the Shipments table scrolls sideways, at every width, at $width × $height',
		async ({ width, height }) => {
			try {
				await page.viewport(width, height)
				await buildShowcase()
				await enterPage('Dispatch')
				const drawn = width < 992
				const sidebar = requireValue(document.getElementById('dispatch-sidebar'))
				const region = requireValue(
					document.querySelector<HTMLElement>('#dispatch-shipments [role="region"]'),
				)
				const hint = requireValue(document.getElementById('dispatch-table-hint'))
				if (drawn) {
					await page.getByRole('button', { name: 'Views', exact: true }).click()
					await waitForAnimations(sidebar)
				}
				await page
					.getByRole('tablist', { name: 'Dispatch views', exact: true })
					.getByRole('tab', { name: 'Shipments', exact: true })
					.click()
				if (drawn) await waitForAnimations(sidebar)
				await expect
					.element(page.getByRole('tabpanel', { name: 'Shipments', exact: true }))
					.toBeVisible()
				// The table's columns hold their one-line widths, wider than the pane at every width the
				// frame reaches, so the hint is true at each.
				expect(region.scrollWidth > region.clientWidth).toBe(drawn)
				expect(getComputedStyle(hint).display !== 'none').toBe(drawn)
			} finally {
				destroyShowcase()
				history.replaceState(null, '', location.pathname)
			}
		},
		120_000,
	)

	it('keeps the Parcels figures a full gutter clear of the Actions column at 1280 × 800', async () => {
		try {
			await page.viewport(1280, 800)
			await buildShowcase()
			await enterPage('Dispatch')
			await page
				.getByRole('tablist', { name: 'Dispatch views', exact: true })
				.getByRole('tab', { name: 'Shipments', exact: true })
				.click()
			await expect
				.element(page.getByRole('tabpanel', { name: 'Shipments', exact: true }))
				.toBeVisible()
			const head = requireValue(
				document.querySelector<HTMLTableSectionElement>('[data-dispatch-columns]'),
			)
			const actions = requireValue(Array.from(requireValue(head.rows[0]).cells).at(-1))
			const figure = requireValue(
				document.querySelector<HTMLElement>('[data-dispatch-cell="parcels"]'),
			)
			const gutter = (): number =>
				requireValue(readLineBoxes(actions).at(0)).left -
				requireValue(readLineBoxes(figure).at(-1)).right
			// A full gutter is 1.5 rem, the `pe-4` step, beyond the cells' own padding.
			expect(gutter()).toBeGreaterThanOrEqual(24)
			// Control: the figures without the gutter sit one cell padding from the header.
			for (const cell of document.querySelectorAll('#dispatch-shipments table .text-end'))
				cell.classList.remove('pe-4')
			expect(gutter()).toBeLessThan(24)
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})

	it('sets the check boxes in from the region edge in line with Select this page and keeps every shipment cell on one line at 1280 × 800', async () => {
		try {
			await page.viewport(1280, 800)
			await buildShowcase()
			await enterPage('Dispatch')
			await page
				.getByRole('tablist', { name: 'Dispatch views', exact: true })
				.getByRole('tab', { name: 'Shipments', exact: true })
				.click()
			await expect
				.element(page.getByRole('tabpanel', { name: 'Shipments', exact: true }))
				.toBeVisible()
			const region = requireValue(
				document.querySelector<HTMLElement>('#dispatch-shipments [role="region"]'),
			)
			const table = requireValue(region.querySelector('table'))
			const pageBox = page
				.getByRole('checkbox', { name: 'Select this page', exact: true })
				.element()
				.getBoundingClientRect()
			const boxes = page
				.getByRole('checkbox', { name: /^Select HL-/u })
				.elements()
				.map((box) => box.getBoundingClientRect())
			const edge = region.getBoundingClientRect()
			expect(boxes).toHaveLength(5)
			for (const box of boxes) {
				// A full step of the spacing scale sets each box in from the region's edge, in line with the
				// page box in the bulk strip above, and the box sits in the middle of its row.
				expect(box.left - edge.left).toBeGreaterThanOrEqual(16)
				expect(Math.abs(box.left - pageBox.left)).toBeLessThanOrEqual(1)
			}
			const actions = requireValue(
				page
					.getByRole('button', { name: /^Actions for HL-/u })
					.elements()
					.at(0),
			).getBoundingClientRect()
			expect(edge.right - actions.right).toBeGreaterThanOrEqual(16)
			// The data cells between the selection boxes and the Actions menus, whose items stay hidden.
			const wrapped = (): readonly string[] =>
				Array.from(requireValue(table.tBodies[0]).rows)
					.flatMap((row) => Array.from(row.cells).slice(1, -1))
					.filter(
						(cell) => new Set(readLineBoxes(cell).map((line) => Math.round(line.top))).size > 1,
					)
					.map((cell) => readText(cell))
			expect(wrapped()).toEqual([])
			expect(region.scrollWidth).toBeLessThanOrEqual(region.clientWidth)
			// Control: the stock small-table padding sets the boxes against the region's edge.
			for (const cell of table.querySelectorAll('.ps-3')) cell.classList.remove('ps-3')
			expect(
				requireValue(
					page
						.getByRole('checkbox', { name: /^Select HL-/u })
						.elements()
						.at(0),
				).getBoundingClientRect().left - edge.left,
			).toBeLessThan(8)
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})

	it('narrows ETA against Parcels from its separator inside the fitted table and restores the authored columns at 1280 × 800', async () => {
		try {
			await page.viewport(1280, 800)
			await buildShowcase()
			await enterPage('Dispatch')
			await page
				.getByRole('tablist', { name: 'Dispatch views', exact: true })
				.getByRole('tab', { name: 'Shipments', exact: true })
				.click()
			const region = requireValue(
				document.querySelector<HTMLElement>('#dispatch-shipments [role="region"]'),
			)
			const table = requireValue(region.querySelector('table'))
			const head = requireValue(table.tHead?.rows[0])
			const widths = (): readonly number[] =>
				Array.from(head.cells, (cell) => cell.getBoundingClientRect().width)
			const authored = widths()
			const row = table.getBoundingClientRect().width
			// The column headers keep their own names beside the named separators.
			expect(
				page
					.getByRole('columnheader')
					.elements()
					.filter((cell) => table.contains(cell))
					.map((cell) => readText(cell)),
			).toEqual([
				'Selection',
				'Tracking number',
				'Destination',
				'Carrier',
				'Status',
				'Ship by',
				'ETA',
				'Parcels',
				'Actions',
			])
			const separator = page.getByRole('separator', { name: 'ETA column width', exact: true })
			const eta = (): readonly number[] =>
				Array.from(
					requireValue(table.tBodies[0]).rows,
					(entry) =>
						new Set(readLineBoxes(requireValue(entry.cells[6])).map((line) => Math.round(line.top)))
							.size,
				)
			expect(eta()).toEqual([1, 1, 1, 1, 1])
			separator.element().focus()
			const before = Number(separator.element().getAttribute('aria-valuenow'))
			expect(Number(separator.element().getAttribute('aria-valuemin'))).toBeLessThan(before)
			await userEvent.keyboard('{Home}')
			const resized = widths()
			// ETA gives Parcels everything above its content minimum, so its words wrap onto their own
			// lines, and the table keeps the region's width.
			expect(requireValue(resized[6])).toBeLessThan(requireValue(authored[6]))
			expect(requireValue(resized[7]) - requireValue(authored[7])).toBeCloseTo(
				requireValue(authored[6]) - requireValue(resized[6]),
				0,
			)
			expect(eta().every((lines) => lines > 1)).toBe(true)
			expect(table.getBoundingClientRect().width).toBeCloseTo(row, 0)
			expect(region.scrollWidth).toBeLessThanOrEqual(region.clientWidth)
			await userEvent.keyboard('{Enter}')
			expect(widths().map(Math.round)).toEqual(authored.map(Math.round))
			expect(eta()).toEqual([1, 1, 1, 1, 1])
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})

	it.each(['row Actions menu', 'metric tooltip'])(
		'keeps a %s whole and under the pointer inside the scrolled panes at 1280 × 600',
		async (kind) => {
			try {
				await page.viewport(1280, 600)
				await buildShowcase()
				await enterPage('Dispatch')
				const panes = requireValue(document.querySelector<HTMLElement>('[data-dispatch-panes]'))
				let panel: HTMLElement
				if (kind === 'row Actions menu') {
					await page.getByRole('tab', { name: 'Shipments', exact: true }).click()
					panes.scrollTop = panes.scrollHeight
					const trigger = requireValue(
						page
							.getByRole('button', { name: /^Actions for HL-/u })
							.elements()
							.at(-1),
					)
					trigger.scrollIntoView({ block: 'center', behavior: 'instant' })
					await waitForCondition(
						'the page scroll holds',
						() => trigger.getBoundingClientRect().bottom <= innerHeight,
						COMPONENT_WAIT,
					)
					await page.elementLocator(trigger).click()
					panel = requireValue(
						trigger.closest('.dropdown')?.querySelector<HTMLElement>('.dropdown-menu'),
					)
					const shown = panel
					await waitForCondition(
						'the menu shows',
						() => shown.classList.contains('show'),
						COMPONENT_WAIT,
					)
				} else {
					const trigger = page.getByRole('button', { name: 'About shipments out', exact: true })
					// The page scroll brings the panes into view, and the panes scroll under their first
					// metric.
					panes.scrollIntoView({ block: 'center', behavior: 'instant' })
					panes.scrollTop = 30
					await waitForCondition(
						'the page scroll holds',
						() => trigger.element().getBoundingClientRect().bottom <= innerHeight,
						COMPONENT_WAIT,
					)
					await trigger.hover()
					await waitForCondition(
						'the tooltip shows',
						() => trigger.element().hasAttribute('aria-describedby'),
						COMPONENT_WAIT,
					)
					panel = requireValue(
						document.getElementById(
							requireValue(trigger.element().getAttribute('aria-describedby')),
						),
					)
					const shown = panel
					await waitForCondition(
						'the tooltip fades in',
						() => shown.classList.contains('show'),
						COMPONENT_WAIT,
					)
				}
				expect(panes.scrollTop).toBeGreaterThan(0)
				// The control displaces the panel by a viewport height: the same reach reading must
				// reject a panel placed beyond the visible viewport.
				const placed = panel.getAttribute('style') ?? ''
				const reach: boolean[] = []
				for (const control of [false, true]) {
					if (control) panel.style.setProperty('transform', 'translateY(100vh)', 'important')
					reach.push(readPanelReach(panel))
				}
				panel.setAttribute('style', placed)
				expect(reach).toEqual([true, false])
			} finally {
				await parkShowcasePointer()
			}
		},
		120_000,
	)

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
			expect(readPerception('Dispatch figures')).toBe("Showing this week's figures.")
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
			expect(readPerception('Dispatch figures')).toBe("Showing this month's figures.")
			expect(
				readText(
					requireValue(
						page.getByRole('heading', { name: 'Shipments out', exact: true }).element()
							.parentElement?.parentElement,
					),
				),
			).toContain('3,480')
			await page.getByRole('combobox', { name: 'Period', exact: true }).selectOptions('today')
			expect(readPerception('Dispatch figures')).toBe("Showing today's figures.")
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
			await expect
				.element(page.getByRole('navigation', { name: 'Shipment pages', exact: true }))
				.toHaveTextContent('6–10 of 12 shipments · Page 2 of 3')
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
			await expect
				.element(page.getByRole('navigation', { name: 'Shipment pages', exact: true }))
				.toHaveTextContent('No matching shipments')
			await page.getByRole('button', { name: 'Clear', exact: true }).click()
			expect(readPerception('Dispatch status')).toBe('Filters cleared. 12 shipments.')
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})

	it.each([
		{ width: 1280, height: 800 },
		{ width: 390, height: 844 },
	])(
		'holds the panes under the Dispatch status where they are through every status sentence, and sets the status quieter than the body, at $width × $height',
		async ({ width, height }) => {
			try {
				await page.viewport(width, height)
				await buildShowcase()
				await enterPage('Dispatch')
				const drawn = width < 992
				const panes = requireValue(document.querySelector<HTMLElement>('[data-dispatch-panes]'))
				const status = requireValue(
					document.querySelector<HTMLElement>('[data-dispatch-statusline]'),
				)
				const sidebar = requireValue(document.getElementById('dispatch-sidebar'))
				const saved = requireValue(document.getElementById('dispatch-saved'))
				const dispatchWindow = requireValue(panes.closest<HTMLElement>('.row'))
				const tabs = page.getByRole('tablist', { name: 'Dispatch views', exact: true })
				const tops: number[] = []
				const sentences: string[] = []
				// Each step reads the sentence the status shows and the place the panes hold under it,
				// measured from the window's top so a page scroll between steps moves neither.
				const record = async () => {
					await waitForAnimations(document.body)
					sentences.push(readPerception('Dispatch status'))
					tops.push(panes.getBoundingClientRect().top - dispatchWindow.getBoundingClientRect().top)
				}
				const open = async () => {
					if (!drawn) return
					await page.getByRole('button', { name: 'Views', exact: true }).click()
					await waitForAnimations(sidebar)
				}
				await record()
				await page.getByRole('combobox', { name: 'Period', exact: true }).selectOptions('week')
				await record()
				await open()
				await tabs.getByRole('tab', { name: 'Shipments', exact: true }).click()
				if (drawn) await waitForAnimations(sidebar)
				await page.getByRole('searchbox', { name: 'Find shipment', exact: true }).fill('zzz')
				await record()
				await page.getByRole('button', { name: 'Clear', exact: true }).click()
				await record()
				await page.getByRole('checkbox', { name: 'Select HL-24071', exact: true }).click()
				await page.getByRole('button', { name: 'Mark delivered', exact: true }).first().click()
				await record()
				await page.getByRole('button', { name: 'Undo', exact: true }).click()
				await record()
				await open()
				await waitForAnimations(saved)
				await page.getByRole('button', { name: 'Due today', exact: true }).click()
				if (drawn) await waitForAnimations(sidebar)
				await record()
				await open()
				await tabs.getByRole('tab', { name: 'Exceptions', exact: true }).click()
				if (drawn) await waitForAnimations(sidebar)
				for (const task of [
					'Customs document check',
					'Carrier delay',
					'Delivery contact missing',
				]) {
					// The armed warning is a status sentence too, so the panes hold their place under it.
					await page.getByRole('button', { name: `Resolve ${task}`, exact: true }).click()
					await record()
					await page.getByRole('button', { name: 'Confirm', exact: true }).click()
					await record()
				}
				// The sentences span one line to the longest the page writes, and the panes held one place.
				expect(sentences).toContain('Delivery undone. 1 shipment returns to the previous status.')
				expect(sentences.some((sentence) => sentence.length > 80)).toBe(true)
				expect(new Set(tops).size === 1).toBe(width >= 992)
				expect(
					width >= 992 || requireValue(status.parentElement).clientHeight === status.clientHeight,
				).toBe(true)
				// The status stays visible and reads quieter than the body, at the readable bar.
				const plant = document.createElement('span')
				plant.className = 'text-body-secondary'
				requireValue(status.parentElement).append(plant)
				try {
					expect(readStyle(status, 'color')).toBe(readStyle(plant, 'color'))
					expect(readStyle(status, 'color')).not.toBe(readStyle(document.body, 'color'))
					expect(readContrast(status)).toBeGreaterThanOrEqual(4.5)
				} finally {
					plant.remove()
				}
			} finally {
				destroyShowcase()
				history.replaceState(null, '', location.pathname)
			}
		},
		120_000,
	)

	it('copies only beside its row and marks a delivery through Actions with Undo', async () => {
		try {
			await page.viewport(1280, 900)
			await buildShowcase()
			await enterPage('Dispatch')
			await page.getByRole('tab', { name: 'Shipments', exact: true }).click()
			await page.getByRole('button', { name: 'Actions for HL-24071', exact: true }).click()
			const copy = page.getByRole('button', { name: 'Copy HL-24071', exact: true })
			const output = requireValue(copy.element().nextElementSibling)
			const other = requireValue(
				document.querySelector('[data-dispatch-copy][commandfor="dispatch-tracking-HL-24072"]')
					?.nextElementSibling,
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
			const toast = requireValue(document.querySelector<HTMLElement>('[data-dispatch-toast]'))
			expect(toast.classList.contains('show')).toBe(true)
			await parkShowcasePointer()
			await waitForDelay(5100)
			expect(toast.classList.contains('show')).toBe(true)
			expect(toast.matches('[aria-live], [role="status"], [role="alert"]')).toBe(false)
			await expect
				.element(
					page.elementLocator(
						requireValue(document.querySelector('[data-dispatch-notifications] > output')),
					),
				)
				.toHaveTextContent('1 shipment marked delivered.')
			// The fixed toast lies over the table and the footer, so its surface paints opaque.
			expect(readBackgroundAlpha(toast)).toBe(1)
			// Control: without the page's `bg-body`, Bootstrap's toast surface lets the page show through.
			toast.classList.remove('bg-body')
			expect(readBackgroundAlpha(toast)).toBeLessThan(1)
			toast.classList.add('bg-body')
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

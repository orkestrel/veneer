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
	COMPONENT_WAIT,
	buildShowcase,
	destroyShowcase,
	enterPage,
	parkShowcasePointer,
	readBackgroundAlpha,
	readBarEdges,
	readPanelReach,
	recordBlockSizes,
	resetShowcase,
} from '../../setupBrowser.js'

const VIEWPORT = Object.freeze({ width: innerWidth, height: innerHeight })
const EDGE = CLASS_NAMES.veneer.components.scroll.edge

afterEach(() => resetShowcase(VIEWPORT))

describe('Dispatch', () => {
	it('resolves every exception into Activity without changing shipment status', async () => {
		try {
			await page.viewport(1280, 900)
			await buildShowcase()
			await enterPage('Dispatch')
			await page.getByRole('tab', { name: 'Exceptions', exact: true }).click()
			await page
				.getByRole('button', { name: 'Resolve Customs document check', exact: true })
				.click()
			expect(readPerception('Dispatch status')).toBe(
				'Customs document check resolved. 2 open exceptions left; Activity lists the change.',
			)
			await page.getByRole('button', { name: 'Resolve Carrier delay', exact: true }).click()
			expect(readPerception('Dispatch status')).toBe(
				'Carrier delay resolved. 1 open exception left; Activity lists the change.',
			)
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

	it('applies each saved view and reaches Mail through Switch to', async () => {
		try {
			await page.viewport(1280, 900)
			await buildShowcase()
			await enterPage('Dispatch')
			await page.getByRole('button', { name: 'Saved views', exact: true }).click()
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
				"Due today: 3 shipments with an ETA on 12 Oct, the sample's dispatch day.",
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
		{ width: 390, height: 844, overflows: true },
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
				const saved = requireValue(document.getElementById('dispatch-saved'))
				const dispatchWindow = requireValue(panes.closest<HTMLElement>('.row'))
				const frame = requireValue(dispatchWindow.closest<HTMLElement>('[data-workbench-frame]'))
				const tabs = page.getByRole('tablist', { name: 'Dispatch views', exact: true })
				// Sub-pixel layout rounds a fixed fraction of the viewport within half a pixel.
				expect(dispatchWindow.getBoundingClientRect().height).toBeCloseTo(innerHeight * 0.75, 0)
				expect(panes.classList.contains('level')).toBe(false)
				expect(panes.classList.contains('overflow-y-auto')).toBe(true)
				expect([sidebar, panes].map((pane) => pane.classList.contains(EDGE))).toEqual([true, true])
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
				const cues: Array<readonly string[]> = []
				const readCue = (): readonly string[] => [
					readStyle(panes, 'opacity', '::before'),
					readStyle(panes, 'opacity', '::after'),
				]
				if (overflows) {
					// Shipments under All overflows; the status stays put while the panes scroll, and a tab
					// switch opens the incoming pane at its top. The check runs before any saved view,
					// because a swap after one resets the offset whether or not the listener runs.
					if (drawn) {
						await page.getByRole('button', { name: 'Menu', exact: true }).click()
						await waitForAnimations(sidebar)
					}
					await tabs.getByRole('tab', { name: 'Shipments', exact: true }).click()
					if (drawn) await waitForAnimations(sidebar)
					overflowing.push(panes.scrollHeight > panes.clientHeight)
					statusTops.push(status.getBoundingClientRect().top)
					// The scroll edge cue marks the end edge at the top and the start edge at the end.
					await waitForCondition('the pane cue marks its end edge', () => readCue()[1] === '1')
					cues.push(readCue())
					panes.scrollTop = panes.scrollHeight
					await waitForCondition(
						'the pane cue marks its start edge',
						() => readCue()[0] === '1' && readCue()[1] === '0',
					)
					cues.push(readCue())
					offsets.push(panes.scrollTop)
					statusTops.push(status.getBoundingClientRect().top)
					if (drawn) {
						await page.getByRole('button', { name: 'Menu', exact: true }).click()
						await waitForAnimations(sidebar)
					}
					await tabs.getByRole('tab', { name: 'Overview', exact: true }).click()
					if (drawn) await waitForAnimations(sidebar)
					rewound.push(panes.scrollTop)
				}
				// Below lg the sidebar is a drawer that Menu opens and a choice closes.
				for (const tab of ['Shipments', 'Exceptions']) {
					if (drawn) {
						await page.getByRole('button', { name: 'Menu', exact: true }).click()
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
					expect(readPerception('Dispatch status')).toContain(`${task} resolved.`)
				}
				if (drawn) {
					await page.getByRole('button', { name: 'Menu', exact: true }).click()
					await waitForAnimations(sidebar)
				}
				await tabs.getByRole('tab', { name: 'Overview', exact: true }).click()
				if (drawn) await waitForAnimations(sidebar)
				await expect
					.element(page.getByRole('region', { name: 'Activity', exact: true }))
					.toHaveTextContent('Resolved: Delivery contact missing')
				for (const view of ['Delayed', 'Due today', 'All']) {
					if (drawn) {
						await page.getByRole('button', { name: 'Menu', exact: true }).click()
						await waitForAnimations(sidebar)
					}
					if (view === 'Delayed') {
						await page.getByRole('button', { name: 'Saved views', exact: true }).click()
						await waitForAnimations(saved)
					}
					await page.getByRole('button', { name: view, exact: true }).click()
					if (drawn) await waitForAnimations(sidebar)
				}
				if (overflows) {
					// A saved view that keeps Shipments active fires no tab event, so the view opens the pane
					// at its top itself.
					if (drawn) {
						await page.getByRole('button', { name: 'Menu', exact: true }).click()
						await waitForAnimations(sidebar)
					}
					await tabs.getByRole('tab', { name: 'Shipments', exact: true }).click()
					if (drawn) await waitForAnimations(sidebar)
					panes.scrollTop = panes.scrollHeight
					offsets.push(panes.scrollTop)
					if (drawn) {
						await page.getByRole('button', { name: 'Menu', exact: true }).click()
						await waitForAnimations(sidebar)
					}
					await page.getByRole('button', { name: 'Delayed', exact: true }).click()
					if (drawn) await waitForAnimations(sidebar)
					rewound.push(panes.scrollTop)
				}
				// On an overflowing row Shipments overflowed, each scroll left an offset, the status held its
				// top while the panes scrolled, and a tab switch and a saved view each rewound the offset.
				expect(overflowing).toEqual(overflows ? [true] : [])
				expect(cues).toEqual(
					overflows
						? [
								['0', '1'],
								['1', '0'],
							]
						: [],
				)
				expect(offsets.map((offset) => offset > 0)).toEqual(overflows ? [true, true] : [])
				expect(new Set(statusTops).size).toBe(overflows ? 1 : 0)
				expect(rewound).toEqual(overflows ? [0, 0] : [])
				await waitForFrame()
				recording.disconnect()
				expect(recording.sizes).toEqual(arrival)
				// Control: without svh-75 the frame follows the view's row count.
				dispatchWindow.classList.remove('svh-75')
				const free: number[] = []
				for (const view of ['All', 'Delayed']) {
					if (drawn) {
						await page.getByRole('button', { name: 'Menu', exact: true }).click()
						await waitForAnimations(sidebar)
					}
					await page.getByRole('button', { name: view, exact: true }).click()
					if (drawn) await waitForAnimations(sidebar)
					await waitForFrame()
					free.push(frame.getBoundingClientRect().height)
				}
				dispatchWindow.classList.add('svh-75')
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
			const lead = (wide ? text : pane).getBoundingClientRect().left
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
				// The placed panel is fixed; the control drops its placement and sets it absolute inside the
				// scroller, where it reads out of view or under the pane's clip.
				const placed = panel.getAttribute('style') ?? ''
				const reach: boolean[] = []
				for (const control of [false, true]) {
					if (control) panel.style.cssText = 'position: absolute'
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
			expect(readPerception('Dispatch status')).toBe("Showing this week's figures.")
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
			expect(readPerception('Dispatch status')).toBe("Showing this month's figures.")
			expect(
				readText(
					requireValue(
						page.getByRole('heading', { name: 'Shipments out', exact: true }).element()
							.parentElement?.parentElement,
					),
				),
			).toContain('3,480')
			await page.getByRole('combobox', { name: 'Period', exact: true }).selectOptions('today')
			expect(readPerception('Dispatch status')).toBe("Showing today's figures.")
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
			expect(
				readText(page.getByRole('navigation', { name: 'Shipment pages', exact: true }).element()),
			).toContain('6–10 of 12 shipments · Page 2 of 3')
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
			expect(
				readText(page.getByRole('navigation', { name: 'Shipment pages', exact: true }).element()),
			).toContain('No matching shipments')
			await page.getByRole('button', { name: 'Clear', exact: true }).click()
			expect(readPerception('Dispatch status')).toBe('Filters cleared. 12 shipments.')
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})

	it('copies only beside its row and marks a delivery through Actions with Undo', async () => {
		try {
			await page.viewport(1280, 900)
			await buildShowcase()
			await enterPage('Dispatch')
			await page.getByRole('tab', { name: 'Shipments', exact: true }).click()
			const copy = page.getByRole('button', { name: 'Copy HL-24071', exact: true })
			const output = requireValue(copy.element().nextElementSibling)
			const other = requireValue(
				page.getByRole('button', { name: 'Copy HL-24072', exact: true }).element()
					.nextElementSibling,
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
			await page.getByRole('button', { name: 'Actions for HL-24071', exact: true }).click()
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

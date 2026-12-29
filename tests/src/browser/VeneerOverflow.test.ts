import type { MatrixCase } from '@orkestrel/test'
import type { VeneerOverflowEventMap } from '@src/browser'
import bootstrap from '../../../dist/src/bootstrap/index.css?raw'
import partial from '../../../src/styles/components/_button.scss?inline'
import matrix from '../../fixtures/matrices/overflow.md?raw'
import {
	VeneerRegistry,
	createBootstrapDropdown,
	createBootstrapPlugins,
	createVeneer,
	createVeneerOverflowPlugin,
	createVeneerRovePlugin,
} from '@src/browser'
import { isVeneerError } from '@src/core'
import { attempt } from '@orkestrel/contract'
import {
	createRecorder,
	filterMatrixRows,
	parseMatrix,
	requireValue,
	scanMatrix,
	scanMatrixCases,
} from '@orkestrel/test'
import { adoptSheet, pressKeys, render, waitForFrame } from '@orkestrel/test/browser'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { readOverflow, readRove, resizeOverflow } from '../../setupBrowser.js'

// Each item is 80 px wide and More is 70 px, so 320 px holds every item and 250 px holds two and More.
const TABS = `
	<style>.overflow-item { box-sizing: border-box; width: 80px; padding-inline: 0 } .overflow-more { box-sizing: border-box; width: 70px; padding-inline: 0 }</style>
	<div style="width: 320px" data-frame>
		<ul class="nav nav-tabs" role="tablist" data-vn-overflow>
			<li class="nav-item"><button type="button" id="overflow-parcels" class="nav-link overflow-item active" data-bs-toggle="tab" data-bs-target="#overflow-parcels-pane">Parcels</button></li>
			<li class="nav-item"><button type="button" id="overflow-lanes" class="nav-link overflow-item" data-bs-toggle="tab" data-bs-target="#overflow-lanes-pane">Lanes</button></li>
			<li class="nav-item"><button type="button" id="overflow-drivers" class="nav-link overflow-item" data-bs-toggle="tab" data-bs-target="#overflow-drivers-pane">Drivers</button></li>
			<li class="nav-item"><button type="button" id="overflow-claims" class="nav-link overflow-item" data-bs-toggle="tab" data-bs-target="#overflow-claims-pane">Claims</button></li>
			<li class="nav-item dropdown" role="presentation" data-vn-overflow-more hidden>
				<button type="button" id="overflow-more" class="nav-link overflow-more dropdown-toggle" data-bs-toggle="dropdown" data-bs-return-focus="true" aria-expanded="false">More</button>
				<ul class="dropdown-menu"></ul>
			</li>
		</ul>
		<div class="tab-content">
			<div id="overflow-parcels-pane" class="tab-pane active">Twelve parcels.</div>
			<div id="overflow-lanes-pane" class="tab-pane">Two lanes.</div>
			<div id="overflow-drivers-pane" class="tab-pane">Three drivers.</div>
			<div id="overflow-claims-pane" class="tab-pane">One claim.</div>
		</div>
	</div>
`

const BUTTONS = `
	<div style="width: 400px" data-frame>
		<div role="toolbar" aria-label="Manifest" class="d-flex gap-2 text-nowrap" data-vn-rove data-vn-overflow>
			<button type="button" id="overflow-print" class="btn btn-secondary btn-sm" style="min-width: 80px">Print</button>
			<button type="button" id="overflow-share" class="btn btn-secondary btn-sm" style="min-width: 80px">Share</button>
			<a href="#seal" id="overflow-seal" class="btn btn-secondary btn-sm" style="min-width: 80px">Seal</a>
			<div class="dropdown" data-vn-overflow-more hidden>
				<button type="button" class="btn btn-secondary btn-sm dropdown-toggle" style="min-width: 80px" data-bs-toggle="dropdown" aria-expanded="false">More</button>
				<div class="dropdown-menu"></div>
			</div>
		</div>
	</div>
`

const ICONS = `
	<div style="width: 300px" data-frame>
		<div role="toolbar" aria-label="Manifest" class="d-flex gap-2 text-nowrap" data-vn-overflow>
			<button type="button" class="btn btn-secondary btn-icon d-inline-flex align-items-center gap-2"><svg width="16" height="16" aria-hidden="true"></svg><span>Print</span></button>
			<button type="button" class="btn btn-secondary btn-icon d-inline-flex align-items-center gap-2"><svg width="16" height="16" aria-hidden="true"></svg><span>Share</span></button>
			<button type="button" class="btn btn-secondary btn-icon d-inline-flex align-items-center gap-2"><svg width="16" height="16" aria-hidden="true"></svg><span>Seal</span></button>
			<div class="dropdown" data-vn-overflow-more hidden>
				<button type="button" class="btn btn-secondary dropdown-toggle" style="min-width: 80px" data-bs-toggle="dropdown" aria-expanded="false">More</button>
				<div class="dropdown-menu"></div>
			</div>
		</div>
	</div>
`

const sheets: Array<{ release(): void }> = []

describe('VeneerOverflow', () => {
	beforeAll(() => {
		sheets.push(adoptSheet(bootstrap))
	})
	afterAll(() => {
		for (const sheet of sheets) sheet.release()
	})

	it('exposes the hold that teardown releases, and keeps it after destruction', () => {
		const root = render(TABS.replace('width: 320px', 'width: 60px'))
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-overflow]'))
		const more = requireValue(host.querySelector<HTMLElement>('[data-vn-overflow-more]'))
		const authored = more.cloneNode()
		const toggle = requireValue(more.querySelector('#overflow-more'))
		const button = toggle.cloneNode(true)
		const overflow = createVeneerOverflowPlugin().create(host, new VeneerRegistry(document))
		const { hold } = overflow
		try {
			expect([
				more.hidden,
				toggle.classList.contains('active'),
				toggle.getAttribute('aria-current'),
			]).toStrictEqual([false, true, 'true'])
			hold.release()
			expect([more.cloneNode(), toggle]).toStrictEqual([authored, button])
			hold.attributes.acquire(host, 'data-export-proof')
			host.setAttribute('data-export-proof', 'held')
			overflow.destroy()
			expect(overflow.hold).toBe(hold)
			expect(host.hasAttribute('data-export-proof')).toBe(false)
		} finally {
			overflow.destroy()
			root.remove()
		}
	})

	it('folds the items from the end as the row narrows, returns them as it widens, and reports each count', async () => {
		const root = render(TABS)
		const frame = requireValue(root.querySelector<HTMLElement>('[data-frame]'))
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-overflow]'))
		const claims = requireValue(host.querySelector<HTMLElement>('#overflow-claims'))
		const changes = createRecorder<readonly [VeneerOverflowEventMap['change']]>()
		const presses = createRecorder<readonly [Event]>()
		const errors = createRecorder<readonly [Event]>()
		window.addEventListener('error', errors.handler)
		claims.addEventListener('click', presses.handler)
		const overflow = createVeneerOverflowPlugin({ on: { change: changes.handler } }).create(
			host,
			new VeneerRegistry(document),
		)
		try {
			expect([overflow.element, overflow.destroyed, changes.count]).toStrictEqual([host, false, 0])
			expect(readOverflow(host)).toStrictEqual({
				row: ['Parcels', 'Lanes', 'Drivers', 'Claims'],
				menu: [],
				more: 'gone',
				open: false,
			})
			for (const [width, row, menu, more] of [
				[319, ['Parcels', 'Lanes', 'Drivers'], ['Claims'], 'plain'],
				[309, ['Parcels', 'Lanes'], ['Drivers', 'Claims'], 'plain'],
				[310, ['Parcels', 'Lanes', 'Drivers'], ['Claims'], 'plain'],
				[60, [], ['Parcels', 'Lanes', 'Drivers', 'Claims'], 'current'],
				[250, ['Parcels', 'Lanes'], ['Drivers', 'Claims'], 'plain'],
				[320, ['Parcels', 'Lanes', 'Drivers', 'Claims'], [], 'gone'],
			] as const) {
				await resizeOverflow(frame, width)
				expect([width, readOverflow(host)]).toStrictEqual([width, { row, menu, more, open: false }])
				// The item keeps its place, its id, and its classes but the ones that paint the row.
				expect(claims.className).toBe(
					menu.length === 0 ? 'nav-link overflow-item' : 'dropdown-item overflow-item',
				)
			}
			expect(
				changes.calls.map(([{ type, cancelable, detail }]) => [type, cancelable, detail.count]),
			).toStrictEqual([1, 2, 1, 4, 2, 0].map((count) => ['change.vn.overflow', false, count]))
			claims.click()
			expect([claims.id, presses.count, errors.count]).toStrictEqual(['overflow-claims', 1, 0])
		} finally {
			window.removeEventListener('error', errors.handler)
			overflow.destroy()
			root.remove()
		}
	})

	it('moves no item for a narrower row that folds the same ones, and one item for a row that folds one more', async () => {
		const root = render(TABS.replace('width: 320px', 'width: 250px'))
		const frame = requireValue(root.querySelector<HTMLElement>('[data-frame]'))
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-overflow]'))
		const overflow = createVeneerOverflowPlugin().create(host, new VeneerRegistry(document))
		const moves = createRecorder<readonly [readonly MutationRecord[]]>()
		const observer = new MutationObserver(moves.handler)
		try {
			expect(readOverflow(host).menu).toStrictEqual(['Drivers', 'Claims'])
			await waitForFrame()
			await waitForFrame()
			observer.observe(host, { childList: true, subtree: true })
			await resizeOverflow(frame, 240)
			expect(moves.calls.flatMap(([records]) => records)).toHaveLength(0)
			await resizeOverflow(frame, 160)
			// A move is one node that leaves the row and one that joins the menu.
			expect(moves.calls.flatMap(([records]) => records)).toHaveLength(2)
			expect(readOverflow(host).menu).toStrictEqual(['Lanes', 'Drivers', 'Claims'])
		} finally {
			observer.disconnect()
			overflow.destroy()
			root.remove()
		}
	})

	it('returns an item for a narrower row whose own padding leaves', async () => {
		const root = render(TABS.replace('width: 320px', 'width: 319px'))
		const frame = requireValue(root.querySelector<HTMLElement>('[data-frame]'))
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-overflow]'))
		host.style.paddingRight = '20px'
		const overflow = createVeneerOverflowPlugin().create(host, new VeneerRegistry(document))
		try {
			expect(readOverflow(host).menu).toStrictEqual(['Drivers', 'Claims'])
			await waitForFrame()
			await waitForFrame()
			host.style.paddingRight = '0px'
			await resizeOverflow(frame, 315)
			expect(readOverflow(host).menu).toStrictEqual(['Claims'])
		} finally {
			overflow.destroy()
			root.remove()
		}
	})

	it('keeps the order of the page for an item that arrives in front of More while others are folded', async () => {
		const root = render(TABS.replace('width: 320px', 'width: 250px'))
		const frame = requireValue(root.querySelector<HTMLElement>('[data-frame]'))
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-overflow]'))
		const overflow = createVeneerOverflowPlugin().create(host, new VeneerRegistry(document))
		const seal = document.createElement('li')
		seal.className = 'nav-item'
		seal.innerHTML =
			'<button type="button" class="nav-link overflow-item" data-bs-toggle="tab">Seal</button>'
		try {
			requireValue(host.querySelector('[data-vn-overflow-more]')).before(seal)
			await waitForFrame()
			await waitForFrame()
			expect(readOverflow(host)).toStrictEqual({
				row: ['Parcels', 'Lanes'],
				menu: ['Drivers', 'Claims', 'Seal'],
				more: 'plain',
				open: false,
			})
			await resizeOverflow(frame, 400)
			expect(readOverflow(host).row).toStrictEqual([
				'Parcels',
				'Lanes',
				'Drivers',
				'Claims',
				'Seal',
			])
		} finally {
			overflow.destroy()
			root.remove()
		}
	})

	it('returns items narrower than More together where the row has room for them without the button', async () => {
		const root = render(
			TABS.replace('width: 320px', 'width: 230px').replace(
				'id="overflow-claims" class="nav-link overflow-item"',
				'id="overflow-claims" class="nav-link overflow-item" style="width: 40px"',
			),
		)
		const frame = requireValue(root.querySelector<HTMLElement>('[data-frame]'))
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-overflow]'))
		const overflow = createVeneerOverflowPlugin().create(host, new VeneerRegistry(document))
		try {
			expect(readOverflow(host).menu).toStrictEqual(['Drivers', 'Claims'])
			await waitForFrame()
			await waitForFrame()
			// Three items of 80 px and one of 40 px fit, while Drivers beside a More of 70 px does not.
			await resizeOverflow(frame, 280)
			expect(readOverflow(host)).toStrictEqual({
				row: ['Parcels', 'Lanes', 'Drivers', 'Claims'],
				menu: [],
				more: 'gone',
				open: false,
			})
		} finally {
			overflow.destroy()
			root.remove()
		}
	})

	it('folds at construction, and restores the row and the markup at teardown', () => {
		const root = render(TABS.replace('width: 320px', 'width: 250px'))
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-overflow]'))
		const authored = host.outerHTML
		const changes = createRecorder<readonly [VeneerOverflowEventMap['change']]>()
		const menus = createRecorder<readonly [readonly string[]]>()
		// The event of the first fit follows the moves it reports.
		root.addEventListener('change.vn.overflow', () => menus.handler(readOverflow(host).menu))
		const overflow = createVeneerOverflowPlugin({ on: { change: changes.handler } }).create(
			host,
			new VeneerRegistry(document),
		)
		try {
			expect(readOverflow(host).menu).toStrictEqual(['Drivers', 'Claims'])
			expect(changes.calls.map(([event]) => event.detail.count)).toStrictEqual([2])
			expect(menus.calls).toStrictEqual([[['Drivers', 'Claims']]])
			overflow.destroy()
			expect([overflow.destroyed, host.outerHTML]).toStrictEqual([true, authored])
		} finally {
			overflow.destroy()
			root.remove()
		}
	})

	it('reports the count of the first fit, and the count after the page removes a folded item', async () => {
		const root = render(TABS.replace('width: 320px', 'width: 200px'))
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-overflow]'))
		const claims = requireValue(host.querySelector('#overflow-claims')?.closest('li'))
		const changes = createRecorder<readonly [count: number, menu: readonly string[]]>()
		const overflow = createVeneerOverflowPlugin({
			on: { change: (event) => changes.handler(event.detail.count, readOverflow(host).menu) },
		}).create(host, new VeneerRegistry(document))
		try {
			claims.remove()
			await waitForFrame()
			await waitForFrame()
			expect(changes.calls).toStrictEqual([
				[3, ['Lanes', 'Drivers', 'Claims']],
				[2, ['Lanes', 'Drivers']],
			])
		} finally {
			overflow.destroy()
			root.remove()
		}
	})

	it('refuses a row without a More part that holds a toggle and a menu', () => {
		const root = render(
			'<ul><li>Parcels</li></ul><ul><li>Parcels</li><li data-vn-overflow-more><button data-bs-toggle="dropdown">More</button></li></ul><ul><li data-vn-overflow-more><div class="dropdown-menu"></div></li></ul>',
		)
		try {
			expect(
				[...root.querySelectorAll('ul')].map((host) => {
					const refused = attempt(() =>
						createVeneerOverflowPlugin().create(host, new VeneerRegistry(document)),
					)
					return !refused.success && isVeneerError(refused.error) && refused.error.code
				}),
			).toStrictEqual(['OVERFLOW_ANATOMY', 'OVERFLOW_ANATOMY', 'OVERFLOW_ANATOMY'])
		} finally {
			root.remove()
		}
	})

	it('refuses an option of another name or form with OVERFLOW_OPTIONS and leaves the row as it stands', () => {
		const root = render(TABS.replace('width: 320px', 'width: 250px'))
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-overflow]'))
		const authored = host.outerHTML
		try {
			for (const options of [{ on: 'change' }, { count: 2 }])
				expect(
					attempt(() =>
						Reflect.apply(createVeneerOverflowPlugin, undefined, [options]).create(
							host,
							new VeneerRegistry(document),
						),
					),
				).toMatchObject({ success: false, error: { code: 'OVERFLOW_OPTIONS' } })
			expect(host.outerHTML).toBe(authored)
		} finally {
			root.remove()
		}
	})

	it('folds the children in front of More alone, and never one that stands after it', async () => {
		const root = render(TABS)
		const frame = requireValue(root.querySelector<HTMLElement>('[data-frame]'))
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-overflow]'))
		const seal = document.createElement('li')
		seal.className = 'nav-item'
		seal.innerHTML = '<button type="button" class="nav-link overflow-item">Seal</button>'
		host.append(seal)
		const overflow = createVeneerOverflowPlugin().create(host, new VeneerRegistry(document))
		try {
			await resizeOverflow(frame, 70)
			expect([readOverflow(host).row, readOverflow(host).menu]).toStrictEqual([
				['Seal'],
				['Parcels', 'Lanes', 'Drivers', 'Claims'],
			])
		} finally {
			overflow.destroy()
			root.remove()
		}
	})

	it('moves the selection and the focus with ArrowRight across a row with one folded tab', async () => {
		const root = render(TABS.replace('width: 320px', 'width: 310px'))
		const host = requireValue(root.querySelector('[data-vn-overflow]'))
		const scope = createVeneer(root, {
			plugins: [...createBootstrapPlugins(), createVeneerOverflowPlugin()],
		})
		try {
			await userEvent.click(requireValue(root.querySelector('#overflow-lanes')))
			for (const [keys, focus, pane, more, open] of [
				['{ArrowRight}', 'Drivers', 'Three drivers.', 'plain', false],
				['{ArrowRight}', 'Claims', 'One claim.', 'current', true],
				['{ArrowRight}', 'Parcels', 'Twelve parcels.', 'plain', false],
				['{ArrowLeft}', 'Claims', 'One claim.', 'current', true],
				['{Escape}', 'More', 'One claim.', 'current', false],
				// The folded tab stays reachable from the one Tab stop that is left in the row.
				['{ArrowDown}', 'Claims', 'One claim.', 'current', true],
				['{ArrowLeft}', 'Drivers', 'Three drivers.', 'plain', false],
				['{End}', 'Claims', 'One claim.', 'current', true],
			] as const) {
				await pressKeys(keys)
				expect([
					keys,
					readRove(host).focus,
					root.querySelector('.tab-pane.active')?.textContent,
				]).toStrictEqual([keys, focus, pane])
				expect(readOverflow(host)).toStrictEqual({
					row: ['Parcels', 'Lanes', 'Drivers'],
					menu: ['Claims'],
					more,
					open,
				})
				expect(root.querySelector('#overflow-more')?.getAttribute('aria-current')).toBe(
					more === 'current' ? 'true' : null,
				)
			}
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	it('selects a folded tab from the menu, and gives the focus back to More', async () => {
		const root = render(TABS.replace('width: 320px', 'width: 250px'))
		const host = requireValue(root.querySelector('[data-vn-overflow]'))
		const scope = createVeneer(root, {
			plugins: [...createBootstrapPlugins(), createVeneerOverflowPlugin()],
		})
		try {
			await userEvent.click(requireValue(root.querySelector('#overflow-more')))
			await userEvent.click(requireValue(root.querySelector('#overflow-drivers')))
			expect([
				readRove(host).focus,
				readOverflow(host).more,
				readOverflow(host).open,
				root.querySelector('.tab-pane.active')?.textContent,
			]).toStrictEqual(['More', 'current', false, 'Three drivers.'])
			// A press on a tab of the row while the menu is open closes the menu one time.
			await userEvent.click(requireValue(root.querySelector('#overflow-more')))
			await userEvent.click(requireValue(root.querySelector('#overflow-lanes')))
			expect([
				readRove(host).focus,
				readOverflow(host).more,
				readOverflow(host).open,
			]).toStrictEqual(['Lanes', 'plain', false])
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	it('moves nothing during a pointer press in the row or while the menu is open, and fits the row after each ends', async () => {
		const root = render(TABS)
		const frame = requireValue(root.querySelector<HTMLElement>('[data-frame]'))
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-overflow]'))
		const lanes = requireValue(host.querySelector<HTMLElement>('#overflow-lanes'))
		const more = requireValue(host.querySelector<HTMLElement>('#overflow-more'))
		const scope = createVeneer(root, {
			plugins: [...createBootstrapPlugins(), createVeneerOverflowPlugin()],
		})
		try {
			lanes.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
			await resizeOverflow(frame, 250)
			expect(readOverflow(host).menu).toStrictEqual([])
			lanes.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }))
			await waitForFrame()
			expect(readOverflow(host).menu).toStrictEqual(['Drivers', 'Claims'])
			const dropdown = createBootstrapDropdown(more)
			dropdown.show()
			await resizeOverflow(frame, 320)
			expect(readOverflow(host).menu).toStrictEqual(['Drivers', 'Claims'])
			dropdown.hide()
			await waitForFrame()
			expect(readOverflow(host).menu).toStrictEqual([])
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	it('gives the focus of an item that folds to More, and the focus of a More that leaves to the last item', async () => {
		const root = render(TABS)
		const frame = requireValue(root.querySelector<HTMLElement>('[data-frame]'))
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-overflow]'))
		const overflow = createVeneerOverflowPlugin().create(host, new VeneerRegistry(document))
		try {
			requireValue(host.querySelector<HTMLElement>('#overflow-claims')).focus()
			await resizeOverflow(frame, 250)
			expect(readRove(host).focus).toBe('More')
			await resizeOverflow(frame, 320)
			expect(readRove(host).focus).toBe('Claims')
		} finally {
			overflow.destroy()
			root.remove()
		}
	})

	it('marks More when the page makes a folded item the current one, and fits the row again after the page removes an item or adds one', async () => {
		const root = render(TABS.replace('width: 320px', 'width: 250px'))
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-overflow]'))
		const claims = requireValue(host.querySelector<HTMLElement>('#overflow-claims'))
		const item = requireValue(claims.closest('li'))
		const overflow = createVeneerOverflowPlugin().create(host, new VeneerRegistry(document))
		try {
			claims.setAttribute('aria-current', 'page')
			await waitForFrame()
			expect(readOverflow(host).more).toBe('current')
			item.remove()
			await waitForFrame()
			expect([claims.className, readOverflow(host)]).toStrictEqual([
				'nav-link overflow-item',
				{ row: ['Parcels', 'Lanes', 'Drivers'], menu: [], more: 'gone', open: false },
			])
			host.prepend(item)
			await waitForFrame()
			expect(readOverflow(host)).toStrictEqual({
				row: ['Claims', 'Parcels'],
				menu: ['Lanes', 'Drivers'],
				more: 'plain',
				open: false,
			})
		} finally {
			overflow.destroy()
			root.remove()
		}
	})

	it('waits while the row is hidden, and fits it when it shows', async () => {
		const root = render(TABS.replace('width: 320px', 'width: 250px; display: none'))
		const frame = requireValue(root.querySelector<HTMLElement>('[data-frame]'))
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-overflow]'))
		const overflow = createVeneerOverflowPlugin().create(host, new VeneerRegistry(document))
		try {
			expect(readOverflow(host).menu).toStrictEqual([])
			frame.style.display = 'block'
			await waitForFrame()
			await waitForFrame()
			expect(readOverflow(host).menu).toStrictEqual(['Drivers', 'Claims'])
		} finally {
			overflow.destroy()
			root.remove()
		}
	})

	it('folds from the left end in a right-to-left row', async () => {
		const root = render(TABS)
		const frame = requireValue(root.querySelector<HTMLElement>('[data-frame]'))
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-overflow]'))
		root.dir = 'rtl'
		// A row that cannot wrap runs past its left edge. Bootstrap's sheet clears the padding of a list on the left alone.
		host.classList.add('flex-nowrap', 'pe-0')
		const overflow = createVeneerOverflowPlugin().create(host, new VeneerRegistry(document))
		try {
			await resizeOverflow(frame, 250)
			expect(readOverflow(host).menu).toStrictEqual(['Drivers', 'Claims'])
		} finally {
			overflow.destroy()
			root.remove()
		}
	})

	it('folds buttons and links of a toolbar that cannot wrap, beside the arrow keys of a rove', async () => {
		const root = render(BUTTONS)
		const frame = requireValue(root.querySelector<HTMLElement>('[data-frame]'))
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-overflow]'))
		const scope = createVeneer(root, {
			plugins: [
				...createBootstrapPlugins(),
				createVeneerRovePlugin(),
				createVeneerOverflowPlugin(),
			],
		})
		const seal = requireValue(root.querySelector<HTMLElement>('#overflow-seal'))
		try {
			// Three buttons of 80 px and two gaps of 8 px take 256 px.
			await resizeOverflow(frame, 255)
			expect([seal.className, readOverflow(host).menu]).toStrictEqual([
				'dropdown-item',
				['Share', 'Seal'],
			])
			requireValue(root.querySelector<HTMLElement>('#overflow-print')).focus()
			for (const [key, focus] of [
				['ArrowRight', 'More'],
				['ArrowLeft', 'Print'],
				['End', 'More'],
			] as const) {
				await pressKeys(`{${key}}`)
				expect(readRove(host)).toStrictEqual({ focus, stops: [focus], open: [] })
			}
			await resizeOverflow(frame, 400)
			expect([readRove(host), seal.className]).toStrictEqual([
				{ focus: 'Seal', stops: ['Seal'], open: [] },
				'btn btn-secondary btn-sm',
			])
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	it('restores the order of the classes and keeps the focus on a folded item at teardown, and closes its menu', () => {
		const root = render(
			BUTTONS.replace('width: 400px', 'width: 200px').replace(
				'id="overflow-share" class="btn btn-secondary btn-sm"',
				'id="overflow-share" class="btn btn-secondary active btn-sm"',
			),
		)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-overflow]'))
		const toggle = requireValue(host.querySelector<HTMLElement>('[data-bs-toggle="dropdown"]'))
		const share = requireValue(host.querySelector<HTMLElement>('#overflow-share'))
		// Bootstrap's own menu and button follow the items, and Dropdown writes a style on them.
		const [authored] = host.innerHTML.split('<div class="dropdown"')
		const dropdown = createBootstrapDropdown(toggle)
		const overflow = createVeneerOverflowPlugin().create(host, new VeneerRegistry(document))
		toggle.addEventListener('click', () => dropdown.toggle())
		try {
			expect(readOverflow(host).menu).toContain('Share')
			dropdown.show()
			share.focus()
			share.classList.add('probe-gained')
			overflow.destroy()
			expect([document.activeElement, toggle.getAttribute('aria-expanded')]).toStrictEqual([
				share,
				'false',
			])
			expect(share.className).toBe('btn btn-secondary active btn-sm probe-gained')
			share.classList.remove('probe-gained')
			dropdown.dispose()
			expect(host.innerHTML.split('<div class="dropdown"')[0]).toBe(authored)
		} finally {
			overflow.destroy()
			dropdown.dispose()
			root.remove()
		}
	})

	it('ends one time when a listener of the closing menu ends it again', () => {
		const root = render(TABS)
		const row = requireValue(root.querySelector<HTMLElement>('[role="tablist"]'))
		const more = requireValue(root.querySelector<HTMLElement>('#overflow-more'))
		resizeOverflow(row, 250)
		const scope = createVeneer(document, { plugins: createBootstrapPlugins() })
		const overflow = createVeneerOverflowPlugin().create(row, new VeneerRegistry(document))
		const recorder = createRecorder<readonly [boolean]>()
		more.addEventListener('hide.bs.dropdown', () => {
			recorder.handler(overflow.destroyed)
			overflow.destroy()
		})
		try {
			more.click()
			expect(more.getAttribute('aria-expanded')).toBe('true')
			overflow.destroy()
			expect(recorder.calls).toEqual([[true]])
			expect(readOverflow(row)).toMatchObject({
				row: ['Parcels', 'Lanes', 'Drivers', 'Claims'],
				menu: [],
				open: false,
			})
		} finally {
			overflow.destroy()
			scope.destroy()
			root.remove()
		}
	})

	it('closes its open menu when a scope ends with its Dropdown engine, so a scope after it folds the row again', () => {
		const root = render(BUTTONS.replace('width: 400px', 'width: 200px'))
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-overflow]'))
		const toggle = requireValue(host.querySelector<HTMLElement>('[data-bs-toggle="dropdown"]'))
		const plugins = [...createBootstrapPlugins(), createVeneerOverflowPlugin()]
		const first = createVeneer(root, { plugins })
		const folded = readOverflow(host).menu
		try {
			expect(folded).toContain('Share')
			toggle.click()
			expect(toggle.getAttribute('aria-expanded')).toBe('true')
			first.destroy()
			expect([toggle.getAttribute('aria-expanded'), root.querySelector('.show')]).toStrictEqual([
				'false',
				null,
			])
			const second = createVeneer(root, { plugins })
			expect(readOverflow(host).menu).toStrictEqual(folded)
			second.destroy()
		} finally {
			first.destroy()
			root.remove()
		}
	})

	it('shows the word of a folded btn-icon button in the menu, and hides it in the row again, as overflow.md rules', async () => {
		const adopted = adoptSheet(partial)
		const root = render(ICONS)
		const frame = requireValue(root.querySelector<HTMLElement>('[data-frame]'))
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-overflow]'))
		const buttons = [...host.querySelectorAll<HTMLElement>(':scope > button')]
		const seal = requireValue(buttons.at(-1))
		const word = requireValue(seal.querySelector('span'))
		const authored = seal.className
		const scope = createVeneer(root, {
			plugins: [...createBootstrapPlugins(), createVeneerOverflowPlugin()],
		})
		const named = page.getByRole('button', { name: 'Seal', exact: true })
		// Each reading is the place, the width of the word, and the elements the word names.
		const readings: Array<readonly [string, number, readonly Element[]]> = []
		try {
			// Three icon buttons of 38 px and two gaps of 8 px take 130 px, so no word takes room.
			await resizeOverflow(frame, 130)
			expect(readOverflow(host).menu).toStrictEqual([])
			expect(buttons.map((button) => button.getBoundingClientRect().width)).toStrictEqual([
				38, 38, 38,
			])
			expect(host.scrollWidth).toBe(host.clientWidth)
			readings.push(['row', word.getBoundingClientRect().width, named.elements()])
			await resizeOverflow(frame, 129)
			expect(readOverflow(host).menu).toContain('Seal')
			requireValue(host.querySelector<HTMLElement>('.dropdown-toggle')).click()
			await waitForFrame()
			expect(seal.className).toBe('dropdown-item align-items-center gap-2 d-flex')
			readings.push(['folded', word.getBoundingClientRect().width, named.elements()])
			requireValue(host.querySelector<HTMLElement>('.dropdown-toggle')).click()
			await resizeOverflow(frame, 300)
			expect(seal.className).toBe(authored)
			readings.push(['row', word.getBoundingClientRect().width, named.elements()])
			const cases: MatrixCase[] = readings.map(([place, width, elements]) => ({
				subject: { place },
				observed: {
					word: width > 1 ? 'shown' : 'hidden',
					name: elements.length === 1 && elements[0] === seal ? 'word' : 'other',
				},
			}))
			expect(
				scanMatrixCases(
					filterMatrixRows(parseMatrix('overflow', matrix), (row) => row.section === 'Word'),
					cases,
				),
			).toStrictEqual([])
		} finally {
			scope.destroy()
			root.remove()
			adopted.release()
		}
	})

	it('refits a full row once when the page removes hidden from an item as overflow.md rules', async () => {
		// Three 80 px buttons and two 8 px gaps take 256 px, so the fourth item overflows when shown.
		const root = render(`
			<div style="width: 256px" data-frame>
				<div role="toolbar" aria-label="Manifest" class="d-flex gap-2 text-nowrap" data-vn-overflow>
					<button type="button" id="overflow-print" class="btn btn-secondary btn-sm flex-shrink-0" style="box-sizing: border-box; width: 80px">Print</button>
					<button type="button" id="overflow-share" class="btn btn-secondary btn-sm flex-shrink-0" style="box-sizing: border-box; width: 80px">Share</button>
					<button type="button" id="overflow-seal" class="btn btn-secondary btn-sm flex-shrink-0" style="box-sizing: border-box; width: 80px">Seal</button>
					<button type="button" id="overflow-export" class="btn btn-secondary btn-sm flex-shrink-0" style="box-sizing: border-box; width: 80px" hidden>Export</button>
					<div class="dropdown flex-shrink-0" data-vn-overflow-more hidden>
						<button type="button" class="btn btn-secondary btn-sm dropdown-toggle" style="box-sizing: border-box; width: 80px" data-bs-toggle="dropdown" aria-expanded="false">More</button>
						<div class="dropdown-menu"></div>
					</div>
				</div>
			</div>
		`)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-overflow]'))
		const hiddenItem = requireValue(host.querySelector<HTMLElement>('#overflow-export'))
		const changes = createRecorder<readonly [VeneerOverflowEventMap['change']]>()
		const overflow = createVeneerOverflowPlugin({ on: { change: changes.handler } }).create(
			host,
			new VeneerRegistry(document),
		)
		try {
			expect(readOverflow(host)).toStrictEqual({
				row: ['Print', 'Share', 'Seal', 'Export'],
				menu: [],
				more: 'gone',
				open: false,
			})
			expect(hiddenItem.getClientRects()).toHaveLength(0)
			expect(changes.count).toBe(0)
			await waitForFrame()
			await waitForFrame()
			hiddenItem.removeAttribute('hidden')
			await waitForFrame()
			await waitForFrame()
			await waitForFrame()
			expect(readOverflow(host)).toStrictEqual({
				row: ['Print', 'Share'],
				menu: ['Seal', 'Export'],
				more: 'plain',
				open: false,
			})
			expect(host.scrollWidth).toBeLessThanOrEqual(host.clientWidth)
			expect(changes.calls.map(([event]) => event.detail.count)).toStrictEqual([2])
			const parsed = parseMatrix('overflow', matrix)
			const cases: MatrixCase[] = [
				{
					subject: { reveal: 'attribute' },
					observed: {
						refit: readOverflow(host).menu.length === 2 ? 'folds' : 'stale',
						events: changes.count === 1 ? 'one' : String(changes.count),
					},
				},
			]
			expect(scanMatrix(parsed)).toStrictEqual([])
			expect(
				scanMatrixCases(
					filterMatrixRows(parsed, (row) => row.section === 'Revealed item'),
					cases,
				),
			).toStrictEqual([])
		} finally {
			overflow.destroy()
			root.remove()
		}
	})
})

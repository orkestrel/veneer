import type { MatrixCase } from '@orkestrel/test'
import type { VeneerOverflowEventMap } from '@src/browser'
import bootstrap from '../../../dist/src/bootstrap/index.css?raw'
import partial from '../../../src/styles/components/_button.scss?inline'
import matrix from '../../fixtures/matrices/overflow.md?raw'
import {
	VENEER_OVERFLOW_DEFAULTS,
	VeneerOverflow,
	VeneerRegistry,
	createBootstrapDropdown,
	createBootstrapPlugins,
	createBootstrapTab,
	createVeneer,
	createVeneerOverflow,
	createVeneerOverflowPlugin,
	createVeneerRovePlugin,
	readOverflowMarkup,
} from '@src/browser'
import { isVeneerError } from '@src/core'
import { attempt } from '@orkestrel/contract'
import {
	createRecorder,
	filterMatrixRows,
	parseMatrix,
	replaceMatrixOutcome,
	requireValue,
	scanMatrix,
	scanMatrixCases,
} from '@orkestrel/test'
import { adoptSheet, pressKeys, render, waitForFrame } from '@orkestrel/test/browser'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import {
	collectComments,
	readOverflow,
	readRove,
	resizeOverflow,
	walkByParent,
	walkBySibling,
} from '../../setupBrowser.js'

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

	it('creates or returns a live controller through the factory, and rebuilds once when explicit options arrive', () => {
		const root = render(TABS.replace('width: 320px', 'width: 250px'))
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-overflow]'))
		const changes = createRecorder<readonly [VeneerOverflowEventMap['change']]>()
		const first = createVeneerOverflow(host)
		try {
			expect(first).toBeInstanceOf(VeneerOverflow)
			expect(createVeneerOverflow(host)).toBe(first)
			expect(readOverflow(host).menu).toStrictEqual(['Drivers', 'Claims'])
			first.destroy()
			const booted = createVeneerOverflowPlugin().create(host, new VeneerRegistry(document))
			expect(createVeneerOverflow(host)).toBe(booted)
			const configured = createVeneerOverflow(host, { on: { change: changes.handler } })
			expect(booted.destroyed).toBe(true)
			expect(configured).not.toBe(booted)
			expect(changes.calls.map(([event]) => event.detail.count)).toStrictEqual([2])
			expect(createVeneerOverflow(host, { on: { change: changes.handler } })).toBe(configured)
			configured.destroy()
		} finally {
			first.destroy()
			root.remove()
		}
	})

	it('resolves pinned across default, plugin option, host attribute, and factory option, and refuses non-boolean values with OVERFLOW_OPTIONS', () => {
		const markup = TABS.replace('width: 320px', 'width: 250px')
			.replace(
				'id="overflow-parcels" class="nav-link overflow-item active"',
				'id="overflow-parcels" class="nav-link overflow-item"',
			)
			.replace(
				'id="overflow-claims" class="nav-link overflow-item"',
				'id="overflow-claims" class="nav-link overflow-item active"',
			)
		expect(VENEER_OVERFLOW_DEFAULTS.pinned).toBe(false)
		// Default (false): the current trailing item folds behind More.
		const defaultRoot = render(markup)
		const defaultHost = requireValue(defaultRoot.querySelector<HTMLElement>('[data-vn-overflow]'))
		const defaultRow = createVeneerOverflow(defaultHost)
		try {
			expect(readOverflow(defaultHost)).toStrictEqual({
				row: ['Parcels', 'Lanes'],
				menu: ['Drivers', 'Claims'],
				more: 'current',
				open: false,
			})
		} finally {
			defaultRow.destroy()
			defaultRoot.remove()
		}
		// Plugin option (true) over default.
		const pluginRoot = render(markup)
		const pluginHost = requireValue(pluginRoot.querySelector<HTMLElement>('[data-vn-overflow]'))
		const pluginScope = createVeneer(pluginRoot, {
			plugins: [createVeneerOverflowPlugin({ pinned: true })],
		})
		try {
			expect(readOverflow(pluginHost)).toStrictEqual({
				row: ['Parcels', 'Claims'],
				menu: ['Lanes', 'Drivers'],
				more: 'plain',
				open: false,
			})
		} finally {
			pluginScope.destroy()
			pluginRoot.remove()
		}
		// Host attribute presence beats plugin option false.
		const attrRoot = render(
			markup.replace('data-vn-overflow>', 'data-vn-overflow data-vn-overflow-pinned>'),
		)
		const attrHost = requireValue(attrRoot.querySelector<HTMLElement>('[data-vn-overflow]'))
		const attrScope = createVeneer(attrRoot, {
			plugins: [createVeneerOverflowPlugin({ pinned: false })],
		})
		try {
			expect(readOverflow(attrHost)).toStrictEqual({
				row: ['Parcels', 'Claims'],
				menu: ['Lanes', 'Drivers'],
				more: 'plain',
				open: false,
			})
		} finally {
			attrScope.destroy()
			attrRoot.remove()
		}
		// Factory option false beats host attribute presence.
		const factoryRoot = render(
			markup.replace('data-vn-overflow>', 'data-vn-overflow data-vn-overflow-pinned>'),
		)
		const factoryHost = requireValue(factoryRoot.querySelector<HTMLElement>('[data-vn-overflow]'))
		const factoryRow = createVeneerOverflow(factoryHost, { pinned: false })
		try {
			expect(readOverflow(factoryHost)).toStrictEqual({
				row: ['Parcels', 'Lanes'],
				menu: ['Drivers', 'Claims'],
				more: 'current',
				open: false,
			})
		} finally {
			factoryRow.destroy()
			factoryRoot.remove()
		}
		// Non-boolean pinned values throw OVERFLOW_OPTIONS and leave markup untouched.
		const refusedRoot = render(markup)
		const refusedHost = requireValue(refusedRoot.querySelector<HTMLElement>('[data-vn-overflow]'))
		const authored = refusedHost.outerHTML
		try {
			for (const bad of [{ pinned: 'yes' }, { pinned: 1 }, { pinned: null }]) {
				expect(
					attempt(() => Reflect.apply(createVeneerOverflow, undefined, [refusedHost, bad])),
				).toMatchObject({ success: false, error: { code: 'OVERFLOW_OPTIONS' } })
				expect(
					attempt(() =>
						Reflect.apply(createVeneerOverflowPlugin, undefined, [bad]).create(
							refusedHost,
							new VeneerRegistry(document),
						),
					),
				).toMatchObject({ success: false, error: { code: 'OVERFLOW_OPTIONS' } })
			}
			expect(refusedHost.outerHTML).toBe(authored)
		} finally {
			refusedRoot.remove()
		}
	})

	it('reads data-vn-overflow-pinned presence through readOverflowMarkup', () => {
		const root = render(
			'<nav data-vn-overflow></nav><nav data-vn-overflow data-vn-overflow-pinned></nav><nav data-vn-overflow data-vn-overflow-pinned="false"></nav>',
		)
		try {
			const [plain, bare, valued] = [...root.querySelectorAll<HTMLElement>('nav')]
			expect([
				readOverflowMarkup(requireValue(plain)),
				readOverflowMarkup(requireValue(bare)),
				readOverflowMarkup(requireValue(valued)),
			]).toStrictEqual([{}, { pinned: true }, { pinned: true }])
		} finally {
			root.remove()
		}
	})

	it.for([
		[
			'when the current item is first',
			'overflow-parcels',
			[
				[319, ['Parcels', 'Lanes', 'Drivers'], ['Claims'], 'plain'],
				[250, ['Parcels', 'Lanes'], ['Drivers', 'Claims'], 'plain'],
				[150, ['Parcels'], ['Lanes', 'Drivers', 'Claims'], 'plain'],
				[60, [], ['Parcels', 'Lanes', 'Drivers', 'Claims'], 'current'],
				[150, ['Parcels'], ['Lanes', 'Drivers', 'Claims'], 'plain'],
				[250, ['Parcels', 'Lanes'], ['Drivers', 'Claims'], 'plain'],
				[310, ['Parcels', 'Lanes', 'Drivers'], ['Claims'], 'plain'],
				[320, ['Parcels', 'Lanes', 'Drivers', 'Claims'], [], 'gone'],
			],
		],
		[
			'when the current item is in the middle',
			'overflow-drivers',
			[
				[319, ['Parcels', 'Lanes', 'Drivers'], ['Claims'], 'plain'],
				[250, ['Parcels', 'Drivers'], ['Lanes', 'Claims'], 'plain'],
				[150, ['Drivers'], ['Parcels', 'Lanes', 'Claims'], 'plain'],
				[60, [], ['Parcels', 'Lanes', 'Drivers', 'Claims'], 'current'],
				[150, ['Drivers'], ['Parcels', 'Lanes', 'Claims'], 'plain'],
				[250, ['Parcels', 'Drivers'], ['Lanes', 'Claims'], 'plain'],
				[310, ['Parcels', 'Lanes', 'Drivers'], ['Claims'], 'plain'],
				[320, ['Parcels', 'Lanes', 'Drivers', 'Claims'], [], 'gone'],
			],
		],
		[
			'when the current item is last',
			'overflow-claims',
			[
				[319, ['Parcels', 'Lanes', 'Claims'], ['Drivers'], 'plain'],
				[250, ['Parcels', 'Claims'], ['Lanes', 'Drivers'], 'plain'],
				[150, ['Claims'], ['Parcels', 'Lanes', 'Drivers'], 'plain'],
				[60, [], ['Parcels', 'Lanes', 'Drivers', 'Claims'], 'current'],
				[150, ['Claims'], ['Parcels', 'Lanes', 'Drivers'], 'plain'],
				[250, ['Parcels', 'Claims'], ['Lanes', 'Drivers'], 'plain'],
				[310, ['Parcels', 'Lanes', 'Claims'], ['Drivers'], 'plain'],
				[320, ['Parcels', 'Lanes', 'Drivers', 'Claims'], [], 'gone'],
			],
		],
	] as const)(
		'keeps the current item in the row while siblings fold from the end, preserves document order, and returns items on growth %s',
		async ([, currentId, steps]) => {
			const markup = TABS.replace(
				'id="overflow-parcels" class="nav-link overflow-item active"',
				'id="overflow-parcels" class="nav-link overflow-item"',
			).replace(
				`id="${currentId}" class="nav-link overflow-item"`,
				`id="${currentId}" class="nav-link overflow-item active"`,
			)
			const root = render(markup)
			const frame = requireValue(root.querySelector<HTMLElement>('[data-frame]'))
			const host = requireValue(root.querySelector<HTMLElement>('[data-vn-overflow]'))
			const changes = createRecorder<readonly [VeneerOverflowEventMap['change']]>()
			const overflow = createVeneerOverflow(host, {
				pinned: true,
				on: { change: changes.handler },
			})
			try {
				expect([changes.count, readOverflow(host)]).toStrictEqual([
					0,
					{ row: ['Parcels', 'Lanes', 'Drivers', 'Claims'], menu: [], more: 'gone', open: false },
				])
				for (const [width, row, menu, more] of steps) {
					await resizeOverflow(frame, width)
					expect([width, readOverflow(host)]).toStrictEqual([
						width,
						{ row: [...row], menu: [...menu], more, open: false },
					])
				}
				expect(changes.calls.map(([event]) => event.detail.count)).toStrictEqual([
					1, 2, 3, 4, 3, 2, 1, 0,
				])
			} finally {
				overflow.destroy()
				root.remove()
			}
		},
	)

	it('restores authored markup and document order at teardown with a pinned item, with and without text nodes between items', async () => {
		const compact =
			'<style>.compact-item{box-sizing:border-box;width:80px;flex-shrink:0;padding-inline:0}.compact-more{box-sizing:border-box;width:70px;flex-shrink:0;padding-inline:0}</style>' +
			'<div style="width:250px" data-frame><nav class="nav nav-pills flex-nowrap" data-vn-overflow data-vn-overflow-pinned>' +
			'<a class="nav-link compact-item" href="#a" aria-current="false">Alpha</a>' +
			'<a class="nav-link compact-item" href="#b">Beta</a>' +
			'<a class="nav-link compact-item" href="#c" aria-current="page">Gamma</a>' +
			'<a class="nav-link compact-item" href="#d">Delta</a>' +
			'<div class="dropdown flex-shrink-0" data-vn-overflow-more hidden><button type="button" class="nav-link compact-more dropdown-toggle" data-bs-toggle="dropdown" aria-expanded="false">More</button><div class="dropdown-menu"></div></div>' +
			'</nav></div>'
		const root = render(compact)
		const frame = requireValue(root.querySelector<HTMLElement>('[data-frame]'))
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-overflow]'))
		const authored = host.outerHTML
		const overflow = createVeneerOverflow(host)
		try {
			expect(readOverflow(host)).toStrictEqual({
				row: ['Alpha', 'Gamma'],
				menu: ['Beta', 'Delta'],
				more: 'plain',
				open: false,
			})
			await resizeOverflow(frame, 60)
			expect(readOverflow(host)).toStrictEqual({
				row: [],
				menu: ['Alpha', 'Beta', 'Gamma', 'Delta'],
				more: 'current',
				open: false,
			})
			await resizeOverflow(frame, 250)
			expect(readOverflow(host)).toStrictEqual({
				row: ['Alpha', 'Gamma'],
				menu: ['Beta', 'Delta'],
				more: 'plain',
				open: false,
			})
			overflow.destroy()
			expect([overflow.destroyed, host.outerHTML]).toStrictEqual([true, authored])
		} finally {
			overflow.destroy()
			root.remove()
		}
		const spaced = render(
			TABS.replace('width: 320px', 'width: 250px')
				.replace(
					'id="overflow-parcels" class="nav-link overflow-item active"',
					'id="overflow-parcels" class="nav-link overflow-item"',
				)
				.replace(
					'id="overflow-claims" class="nav-link overflow-item"',
					'id="overflow-claims" class="nav-link overflow-item active"',
				),
		)
		const spacedHost = requireValue(spaced.querySelector<HTMLElement>('[data-vn-overflow]'))
		const spacedAuthored = spacedHost.outerHTML
		const spacedRow = createVeneerOverflow(spacedHost, { pinned: true })
		try {
			expect(readOverflow(spacedHost)).toStrictEqual({
				row: ['Parcels', 'Claims'],
				menu: ['Lanes', 'Drivers'],
				more: 'plain',
				open: false,
			})
			spacedRow.destroy()
			expect([spacedRow.destroyed, spacedHost.outerHTML]).toStrictEqual([true, spacedAuthored])
		} finally {
			spacedRow.destroy()
			spaced.remove()
		}
	})

	it('keeps two current items in the row and folds them last from the end in document order', async () => {
		const markup = TABS.replace(
			'id="overflow-parcels" class="nav-link overflow-item active"',
			'id="overflow-parcels" class="nav-link overflow-item"',
		)
			.replace(
				'id="overflow-lanes" class="nav-link overflow-item"',
				'id="overflow-lanes" class="nav-link overflow-item active"',
			)
			.replace(
				'id="overflow-claims" class="nav-link overflow-item"',
				'id="overflow-claims" class="nav-link overflow-item" aria-current="page"',
			)
		const root = render(markup)
		const frame = requireValue(root.querySelector<HTMLElement>('[data-frame]'))
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-overflow]'))
		const overflow = createVeneerOverflow(host, { pinned: true })
		try {
			for (const [width, row, menu, more] of [
				[319, ['Parcels', 'Lanes', 'Claims'], ['Drivers'], 'plain'],
				[250, ['Lanes', 'Claims'], ['Parcels', 'Drivers'], 'plain'],
				[150, ['Lanes'], ['Parcels', 'Drivers', 'Claims'], 'current'],
				[60, [], ['Parcels', 'Lanes', 'Drivers', 'Claims'], 'current'],
				[150, ['Lanes'], ['Parcels', 'Drivers', 'Claims'], 'current'],
			] as const) {
				await resizeOverflow(frame, width)
				expect([width, readOverflow(host)]).toStrictEqual([
					width,
					{ row: [...row], menu: [...menu], more, open: false },
				])
			}
			// Clearing the earlier current item lets the remaining folded current item enter the row.
			requireValue(host.querySelector<HTMLElement>('#overflow-lanes')).classList.remove('active')
			await waitForFrame()
			await waitForFrame()
			expect(readOverflow(host)).toStrictEqual({
				row: ['Claims'],
				menu: ['Parcels', 'Lanes', 'Drivers'],
				more: 'plain',
				open: false,
			})
			await resizeOverflow(frame, 320)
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

	it('moves a newly current folded item into the row by class or aria-current, hands focus from a folded sibling to More, and reports count changes alone', async () => {
		const root = render(TABS.replace('width: 320px', 'width: 250px'))
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-overflow]'))
		const parcels = requireValue(host.querySelector<HTMLElement>('#overflow-parcels'))
		const lanes = requireValue(host.querySelector<HTMLElement>('#overflow-lanes'))
		const drivers = requireValue(host.querySelector<HTMLElement>('#overflow-drivers'))
		const claims = requireValue(host.querySelector<HTMLElement>('#overflow-claims'))
		const changes = createRecorder<readonly [VeneerOverflowEventMap['change']]>()
		const overflow = createVeneerOverflow(host, { pinned: true, on: { change: changes.handler } })
		try {
			expect(readOverflow(host)).toStrictEqual({
				row: ['Parcels', 'Lanes'],
				menu: ['Drivers', 'Claims'],
				more: 'plain',
				open: false,
			})
			expect(changes.calls.map(([event]) => event.detail.count)).toStrictEqual([2])
			// Changing current to an item already in the row moves nothing.
			parcels.classList.remove('active')
			lanes.classList.add('active')
			await waitForFrame()
			await waitForFrame()
			expect(readOverflow(host)).toStrictEqual({
				row: ['Parcels', 'Lanes'],
				menu: ['Drivers', 'Claims'],
				more: 'plain',
				open: false,
			})
			// Changing current by class to a folded item moves it into the row and sends focus from a folded sibling to More.
			lanes.focus()
			lanes.classList.remove('active')
			claims.classList.add('active')
			await waitForFrame()
			await waitForFrame()
			expect([readOverflow(host), readRove(host).focus]).toStrictEqual([
				{ row: ['Parcels', 'Claims'], menu: ['Lanes', 'Drivers'], more: 'plain', open: false },
				'More',
			])
			expect(changes.calls.map(([event]) => event.detail.count)).toStrictEqual([2])
			// Changing current by aria-current to an item in the row folds the formerly pinned item.
			claims.classList.remove('active')
			parcels.setAttribute('aria-current', 'page')
			await waitForFrame()
			await waitForFrame()
			expect(readOverflow(host)).toStrictEqual({
				row: ['Parcels', 'Lanes'],
				menu: ['Drivers', 'Claims'],
				more: 'plain',
				open: false,
			})
			// Changing current by aria-current to a folded item moves it into the row and hands focus from the folded sibling to More.
			lanes.focus()
			parcels.setAttribute('aria-current', 'false')
			drivers.setAttribute('aria-current', 'page')
			await waitForFrame()
			await waitForFrame()
			expect([readOverflow(host), readRove(host).focus]).toStrictEqual([
				{ row: ['Parcels', 'Drivers'], menu: ['Lanes', 'Claims'], more: 'plain', open: false },
				'More',
			])
			// A wider folded item becoming current changes the folded count and dispatches change.vn.overflow once.
			claims.style.width = '150px'
			drivers.removeAttribute('aria-current')
			claims.setAttribute('aria-current', 'page')
			await waitForFrame()
			await waitForFrame()
			expect(readOverflow(host)).toStrictEqual({
				row: ['Claims'],
				menu: ['Parcels', 'Lanes', 'Drivers'],
				more: 'plain',
				open: false,
			})
			expect(changes.calls.map(([event]) => event.detail.count)).toStrictEqual([2, 3])
		} finally {
			overflow.destroy()
			root.remove()
		}
	})

	it('defers pinning a newly current folded item during a pointer press or an open menu, and refits after each ends', async () => {
		const root = render(TABS.replace('width: 320px', 'width: 250px'))
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-overflow]'))
		const parcels = requireValue(host.querySelector<HTMLElement>('#overflow-parcels'))
		const lanes = requireValue(host.querySelector<HTMLElement>('#overflow-lanes'))
		const drivers = requireValue(host.querySelector<HTMLElement>('#overflow-drivers'))
		const claims = requireValue(host.querySelector<HTMLElement>('#overflow-claims'))
		const more = requireValue(host.querySelector<HTMLElement>('#overflow-more'))
		const scope = createVeneer(root, {
			plugins: [...createBootstrapPlugins(), createVeneerOverflowPlugin({ pinned: true })],
		})
		try {
			lanes.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
			parcels.classList.remove('active')
			claims.classList.add('active')
			await waitForFrame()
			await waitForFrame()
			expect(readOverflow(host)).toStrictEqual({
				row: ['Parcels', 'Lanes'],
				menu: ['Drivers', 'Claims'],
				more: 'current',
				open: false,
			})
			lanes.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }))
			await waitForFrame()
			await waitForFrame()
			expect(readOverflow(host)).toStrictEqual({
				row: ['Parcels', 'Claims'],
				menu: ['Lanes', 'Drivers'],
				more: 'plain',
				open: false,
			})
			const dropdown = createBootstrapDropdown(more)
			dropdown.show()
			claims.classList.remove('active')
			drivers.classList.add('active')
			await waitForFrame()
			await waitForFrame()
			expect(readOverflow(host)).toStrictEqual({
				row: ['Parcels', 'Claims'],
				menu: ['Lanes', 'Drivers'],
				more: 'current',
				open: true,
			})
			dropdown.hide()
			await waitForFrame()
			await waitForFrame()
			expect(readOverflow(host)).toStrictEqual({
				row: ['Parcels', 'Drivers'],
				menu: ['Lanes', 'Claims'],
				more: 'plain',
				open: false,
			})
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	it('pins a folded tab selected through BootstrapTab by arrow keys or from the open menu', async () => {
		const root = render(TABS.replace('width: 320px', 'width: 310px'))
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-overflow]'))
		const scope = createVeneer(root, {
			plugins: [...createBootstrapPlugins(), createVeneerOverflowPlugin({ pinned: true })],
		})
		try {
			await userEvent.click(requireValue(root.querySelector('#overflow-drivers')))
			await pressKeys('{ArrowRight}')
			expect([
				readRove(host).focus,
				root.querySelector('.tab-pane.active')?.textContent,
				readOverflow(host),
			]).toStrictEqual([
				'Claims',
				'One claim.',
				{ row: ['Parcels', 'Lanes', 'Claims'], menu: ['Drivers'], more: 'plain', open: false },
			])
			await pressKeys('{ArrowRight}')
			expect([
				readRove(host).focus,
				root.querySelector('.tab-pane.active')?.textContent,
				readOverflow(host),
			]).toStrictEqual([
				'Drivers',
				'Three drivers.',
				{ row: ['Parcels', 'Lanes', 'Drivers'], menu: ['Claims'], more: 'plain', open: false },
			])
			await pressKeys('{ArrowLeft}')
			expect([
				readRove(host).focus,
				root.querySelector('.tab-pane.active')?.textContent,
				readOverflow(host),
			]).toStrictEqual([
				'Lanes',
				'Two lanes.',
				{ row: ['Parcels', 'Lanes', 'Drivers'], menu: ['Claims'], more: 'plain', open: false },
			])
			await userEvent.click(requireValue(root.querySelector('#overflow-more')))
			await userEvent.click(requireValue(root.querySelector('#overflow-claims')))
			await waitForFrame()
			await waitForFrame()
			expect([
				root.querySelector('.tab-pane.active')?.textContent,
				readOverflow(host),
			]).toStrictEqual([
				'One claim.',
				{ row: ['Parcels', 'Lanes', 'Claims'], menu: ['Drivers'], more: 'plain', open: false },
			])
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	it('unfolds compact markup in page order after more.before and host.prepend while items stand in More', async () => {
		const compact =
			'<style>.compact-order-item{box-sizing:border-box;width:80px;flex-shrink:0;padding-inline:0}.compact-order-more{box-sizing:border-box;width:70px;flex-shrink:0;padding-inline:0}</style>' +
			'<div style="width:250px" data-frame><nav class="nav nav-pills flex-nowrap" data-vn-overflow>' +
			'<a class="nav-link compact-order-item" href="#a">Alpha</a>' +
			'<a class="nav-link compact-order-item" href="#b">Beta</a>' +
			'<a class="nav-link compact-order-item" href="#c">Gamma</a>' +
			'<a class="nav-link compact-order-item" href="#d">Delta</a>' +
			'<div class="dropdown flex-shrink-0" data-vn-overflow-more hidden><button type="button" class="nav-link compact-order-more dropdown-toggle" data-bs-toggle="dropdown" aria-expanded="false">More</button><div class="dropdown-menu"></div></div>' +
			'</nav></div>'
		const firstRoot = render(compact)
		const firstFrame = requireValue(firstRoot.querySelector<HTMLElement>('[data-frame]'))
		const firstHost = requireValue(firstRoot.querySelector<HTMLElement>('[data-vn-overflow]'))
		const firstMore = requireValue(firstHost.querySelector<HTMLElement>('[data-vn-overflow-more]'))
		const firstRow = createVeneerOverflow(firstHost)
		const epsilon = document.createElement('a')
		epsilon.className = 'nav-link compact-order-item'
		epsilon.href = '#e'
		epsilon.textContent = 'Epsilon'
		try {
			expect(readOverflow(firstHost).menu).toStrictEqual(['Gamma', 'Delta'])
			firstMore.before(epsilon)
			await waitForFrame()
			await waitForFrame()
			await resizeOverflow(firstFrame, 420)
			expect(readOverflow(firstHost).row).toStrictEqual([
				'Alpha',
				'Beta',
				'Gamma',
				'Delta',
				'Epsilon',
			])
		} finally {
			firstRow.destroy()
			firstRoot.remove()
		}
		const secondRoot = render(compact)
		const secondFrame = requireValue(secondRoot.querySelector<HTMLElement>('[data-frame]'))
		const secondHost = requireValue(secondRoot.querySelector<HTMLElement>('[data-vn-overflow]'))
		const delta = requireValue(secondHost.querySelector<HTMLElement>('a[href="#d"]'))
		const secondRow = createVeneerOverflow(secondHost)
		try {
			expect(readOverflow(secondHost).menu).toStrictEqual(['Gamma', 'Delta'])
			secondHost.prepend(delta)
			await waitForFrame()
			await waitForFrame()
			await resizeOverflow(secondFrame, 340)
			expect(readOverflow(secondHost).row).toStrictEqual(['Delta', 'Alpha', 'Beta', 'Gamma'])
		} finally {
			secondRow.destroy()
			secondRoot.remove()
		}
	})

	it('restores page order when more.before and destroy run in one task', () => {
		const compact =
			'<style>.compact-teardown-item{box-sizing:border-box;width:80px;flex-shrink:0;padding-inline:0}.compact-teardown-more{box-sizing:border-box;width:70px;flex-shrink:0;padding-inline:0}</style>' +
			'<div style="width:250px" data-frame><nav class="nav nav-pills flex-nowrap" data-vn-overflow>' +
			'<a class="nav-link compact-teardown-item" href="#a">Alpha</a>' +
			'<a class="nav-link compact-teardown-item" href="#b">Beta</a>' +
			'<a class="nav-link compact-teardown-item" href="#c">Gamma</a>' +
			'<a class="nav-link compact-teardown-item" href="#d">Delta</a>' +
			'<div class="dropdown flex-shrink-0" data-vn-overflow-more hidden><button type="button" class="nav-link compact-teardown-more dropdown-toggle" data-bs-toggle="dropdown" aria-expanded="false">More</button><div class="dropdown-menu"></div></div>' +
			'</nav></div>'
		const root = render(compact)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-overflow]'))
		const more = requireValue(host.querySelector<HTMLElement>('[data-vn-overflow-more]'))
		const overflow = createVeneerOverflow(host)
		const epsilon = document.createElement('a')
		epsilon.className = 'nav-link compact-teardown-item'
		epsilon.href = '#e'
		epsilon.textContent = 'Epsilon'
		try {
			expect(readOverflow(host).menu).toStrictEqual(['Gamma', 'Delta'])
			more.before(epsilon)
			overflow.destroy()
			expect([...host.querySelectorAll('a')].map((link) => link.textContent)).toStrictEqual([
				'Alpha',
				'Beta',
				'Gamma',
				'Delta',
				'Epsilon',
			])
		} finally {
			overflow.destroy()
			root.remove()
		}
	})

	it('runs a whole fit for equal-size row changes, including after a press or an open menu, and skips a fit for an unchanged item label', async () => {
		const root = render(TABS.replace('width: 320px', 'width: 250px'))
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-overflow]'))
		const parcels = requireValue(host.querySelector<HTMLElement>('#overflow-parcels'))
		const lanesItem = requireValue(host.querySelector('#overflow-lanes')?.closest('li'))
		const driversItem = requireValue(host.querySelector('#overflow-drivers')?.closest('li'))
		const claimsItem = requireValue(host.querySelector('#overflow-claims')?.closest('li'))
		const morePart = requireValue(host.querySelector<HTMLElement>('[data-vn-overflow-more]'))
		const moreButton = requireValue(host.querySelector<HTMLElement>('#overflow-more'))
		const sealItem = document.createElement('li')
		sealItem.className = 'nav-item'
		sealItem.innerHTML =
			'<button type="button" class="nav-link overflow-item" data-bs-toggle="tab">Seal</button>'
		const scope = createVeneer(root, {
			plugins: [...createBootstrapPlugins(), createVeneerOverflowPlugin()],
		})
		const moves = createRecorder<readonly [readonly MutationRecord[]]>()
		const observer = new MutationObserver(moves.handler)
		try {
			await waitForFrame()
			await waitForFrame()
			lanesItem.remove()
			morePart.before(sealItem)
			await waitForFrame()
			await waitForFrame()
			expect(readOverflow(host)).toStrictEqual({
				row: ['Parcels', 'Drivers'],
				menu: ['Claims', 'Seal'],
				more: 'plain',
				open: false,
			})
			parcels.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
			driversItem.remove()
			morePart.before(lanesItem)
			await waitForFrame()
			await waitForFrame()
			expect(readOverflow(host)).toStrictEqual({
				row: ['Parcels', 'Lanes'],
				menu: ['Claims', 'Seal'],
				more: 'plain',
				open: false,
			})
			parcels.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }))
			await waitForFrame()
			await waitForFrame()
			expect(readOverflow(host)).toStrictEqual({
				row: ['Parcels', 'Claims'],
				menu: ['Seal', 'Lanes'],
				more: 'plain',
				open: false,
			})
			const dropdown = createBootstrapDropdown(moreButton)
			dropdown.show()
			claimsItem.remove()
			morePart.before(driversItem)
			await waitForFrame()
			await waitForFrame()
			expect(readOverflow(host)).toStrictEqual({
				row: ['Parcels', 'Drivers'],
				menu: ['Seal', 'Lanes'],
				more: 'plain',
				open: true,
			})
			dropdown.hide()
			await waitForFrame()
			await waitForFrame()
			expect(readOverflow(host)).toStrictEqual({
				row: ['Parcels', 'Seal'],
				menu: ['Lanes', 'Drivers'],
				more: 'plain',
				open: false,
			})
			observer.observe(host, { childList: true, subtree: true })
			parcels.textContent = 'Boxes'
			await waitForFrame()
			await waitForFrame()
			expect(
				moves.calls.flatMap(([records]) => records).filter((record) => record.target === host),
			).toStrictEqual([])
		} finally {
			observer.disconnect()
			scope.destroy()
			root.remove()
		}
	})

	it('treats an empty aria-current attribute as not current in plain and pinned rows', async () => {
		const markup = TABS.replace('width: 320px', 'width: 250px')
			.replace(
				'id="overflow-parcels" class="nav-link overflow-item active"',
				'id="overflow-parcels" class="nav-link overflow-item"',
			)
			.replace(
				'id="overflow-claims" class="nav-link overflow-item"',
				'id="overflow-claims" class="nav-link overflow-item" aria-current=""',
			)
		for (const pinned of [false, true]) {
			const root = render(markup)
			const host = requireValue(root.querySelector<HTMLElement>('[data-vn-overflow]'))
			const drivers = requireValue(host.querySelector<HTMLElement>('#overflow-drivers'))
			const overflow = createVeneerOverflow(host, { pinned })
			try {
				expect(readOverflow(host)).toStrictEqual({
					row: ['Parcels', 'Lanes'],
					menu: ['Drivers', 'Claims'],
					more: 'plain',
					open: false,
				})
				drivers.setAttribute('aria-current', '')
				await waitForFrame()
				await waitForFrame()
				expect(readOverflow(host)).toStrictEqual({
					row: ['Parcels', 'Lanes'],
					menu: ['Drivers', 'Claims'],
					more: 'plain',
					open: false,
				})
			} finally {
				overflow.destroy()
				root.remove()
			}
		}
	})

	it('folds a formerly pinned item when current moves to an item in the row, and causes no second fit for two current items wider than the row', async () => {
		const markup = TABS.replace('width: 320px', 'width: 250px')
			.replace(
				'id="overflow-parcels" class="nav-link overflow-item active"',
				'id="overflow-parcels" class="nav-link overflow-item"',
			)
			.replace(
				'id="overflow-claims" class="nav-link overflow-item"',
				'id="overflow-claims" class="nav-link overflow-item active"',
			)
		const root = render(markup)
		const frame = requireValue(root.querySelector<HTMLElement>('[data-frame]'))
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-overflow]'))
		const parcels = requireValue(host.querySelector<HTMLElement>('#overflow-parcels'))
		const lanes = requireValue(host.querySelector<HTMLElement>('#overflow-lanes'))
		const claims = requireValue(host.querySelector<HTMLElement>('#overflow-claims'))
		const changes = createRecorder<readonly [VeneerOverflowEventMap['change']]>()
		const moves = createRecorder<readonly [readonly MutationRecord[]]>()
		const observer = new MutationObserver(moves.handler)
		const overflow = createVeneerOverflow(host, { pinned: true, on: { change: changes.handler } })
		try {
			expect(readOverflow(host)).toStrictEqual({
				row: ['Parcels', 'Claims'],
				menu: ['Lanes', 'Drivers'],
				more: 'plain',
				open: false,
			})
			claims.classList.remove('active')
			parcels.setAttribute('aria-current', 'page')
			await waitForFrame()
			await waitForFrame()
			expect(readOverflow(host)).toStrictEqual({
				row: ['Parcels', 'Lanes'],
				menu: ['Drivers', 'Claims'],
				more: 'plain',
				open: false,
			})
			parcels.removeAttribute('aria-current')
			lanes.classList.add('active')
			claims.setAttribute('aria-current', 'page')
			await resizeOverflow(frame, 150)
			await waitForFrame()
			expect(readOverflow(host)).toStrictEqual({
				row: ['Lanes'],
				menu: ['Parcels', 'Drivers', 'Claims'],
				more: 'current',
				open: false,
			})
			const settled = changes.count
			observer.observe(host, { childList: true, subtree: true })
			lanes.classList.add('probe-mark')
			await waitForFrame()
			await waitForFrame()
			expect(changes.count).toBe(settled)
			expect(moves.calls.flatMap(([records]) => records)).toHaveLength(0)
		} finally {
			observer.disconnect()
			overflow.destroy()
			root.remove()
		}
	})

	it('drains the records that marking More writes in check so no second check turn runs', async () => {
		const root = render(TABS.replace('width: 320px', 'width: 250px'))
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-overflow]'))
		const claims = requireValue(host.querySelector<HTMLElement>('#overflow-claims'))
		const toggle = requireValue(host.querySelector<HTMLElement>('#overflow-more'))
		const changes = createRecorder<readonly [VeneerOverflowEventMap['change']]>()
		const marked = createRecorder<readonly [string | null]>()
		const probe = new MutationObserver(() => {
			marked.handler(toggle.getAttribute('aria-current'))
			host.style.paddingRight = '100px'
		})
		const overflow = createVeneerOverflow(host, { on: { change: changes.handler } })
		try {
			await waitForFrame()
			await waitForFrame()
			expect(changes.count).toBe(1)
			probe.observe(toggle, { attributes: true, attributeFilter: ['aria-current'] })
			claims.setAttribute('aria-current', 'page')
			await Promise.resolve()
			await Promise.resolve()
			await Promise.resolve()
			expect(marked.calls).toStrictEqual([['true']])
			expect([changes.count, readOverflow(host).menu]).toStrictEqual([1, ['Drivers', 'Claims']])
		} finally {
			probe.disconnect()
			overflow.destroy()
			root.remove()
		}
	})

	it('moves focus to a folded tab shown through BootstrapTab.show while More is closed and a row tab holds focus', () => {
		const root = render(TABS.replace('width: 320px', 'width: 250px'))
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-overflow]'))
		const parcels = requireValue(host.querySelector<HTMLElement>('#overflow-parcels'))
		const claims = requireValue(host.querySelector<HTMLElement>('#overflow-claims'))
		const scope = createVeneer(root, {
			plugins: [...createBootstrapPlugins(), createVeneerOverflowPlugin({ pinned: true })],
		})
		try {
			parcels.focus()
			expect([readRove(host).focus, readOverflow(host).open]).toStrictEqual(['Parcels', false])
			createBootstrapTab(claims).show()
			expect([
				document.activeElement,
				readRove(host).focus,
				root.querySelector('.tab-pane.active')?.textContent,
				readOverflow(host),
			]).toStrictEqual([
				claims,
				'Claims',
				'One claim.',
				{ row: ['Parcels', 'Claims'], menu: ['Lanes', 'Drivers'], more: 'plain', open: false },
			])
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	it('seats folded items behind comments, translates row insertBefore for folded nodes and anchors while keeping menu order, and restores insertBefore at teardown', async () => {
		const root = render(TABS.replace('width: 320px', 'width: 250px'))
		const frame = requireValue(root.querySelector<HTMLElement>('[data-frame]'))
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-overflow]'))
		const moreButton = requireValue(host.querySelector<HTMLElement>('#overflow-more'))
		const driversItem = requireValue(host.querySelector('#overflow-drivers')?.closest('li'))
		const claimsItem = requireValue(host.querySelector('#overflow-claims')?.closest('li'))
		const sealItem = document.createElement('li')
		sealItem.className = 'nav-item'
		sealItem.innerHTML =
			'<button type="button" class="nav-link overflow-item" data-bs-toggle="tab">Seal</button>'
		const berthItem = document.createElement('li')
		berthItem.className = 'nav-item'
		berthItem.innerHTML =
			'<button type="button" class="nav-link overflow-item" data-bs-toggle="tab">Berth</button>'
		const scope = createVeneer(root, {
			plugins: [...createBootstrapPlugins(), createVeneerOverflowPlugin()],
		})
		const dropdown = createBootstrapDropdown(moreButton)
		const overflow = createVeneerOverflow(host)
		try {
			expect(Object.hasOwn(host, 'insertBefore')).toBe(true)
			expect(Object.hasOwn(host, 'removeChild')).toBe(true)
			expect(
				[...host.childNodes].filter((node) => node.nodeType === Node.COMMENT_NODE),
			).toHaveLength(2)
			host.insertBefore(sealItem, driversItem)
			await waitForFrame()
			await waitForFrame()
			expect(readOverflow(host)).toStrictEqual({
				row: ['Parcels', 'Lanes'],
				menu: ['Seal', 'Drivers', 'Claims'],
				more: 'plain',
				open: false,
			})
			host.insertBefore(claimsItem, driversItem)
			expect(readOverflow(host).menu).toStrictEqual(['Seal', 'Claims', 'Drivers'])
			await waitForFrame()
			await waitForFrame()
			expect(readOverflow(host).menu).toStrictEqual(['Seal', 'Claims', 'Drivers'])
			dropdown.show()
			host.insertBefore(driversItem, sealItem)
			expect(readOverflow(host)).toStrictEqual({
				row: ['Parcels', 'Lanes'],
				menu: ['Drivers', 'Seal', 'Claims'],
				more: 'plain',
				open: true,
			})
			host.insertBefore(berthItem, sealItem)
			expect(readOverflow(host)).toStrictEqual({
				row: ['Parcels', 'Lanes'],
				menu: ['Drivers', 'Berth', 'Seal', 'Claims'],
				more: 'plain',
				open: true,
			})
			dropdown.hide()
			await waitForFrame()
			await waitForFrame()
			expect(readOverflow(host)).toStrictEqual({
				row: ['Parcels', 'Lanes'],
				menu: ['Drivers', 'Berth', 'Seal', 'Claims'],
				more: 'plain',
				open: false,
			})
			await resizeOverflow(frame, 600)
			expect(readOverflow(host)).toStrictEqual({
				row: ['Parcels', 'Lanes', 'Drivers', 'Berth', 'Seal', 'Claims'],
				menu: [],
				more: 'gone',
				open: false,
			})
			expect([
				Object.hasOwn(claimsItem, 'parentNode'),
				Object.hasOwn(claimsItem, 'nextSibling'),
			]).toStrictEqual([false, false])
			await resizeOverflow(frame, 250)
			overflow.destroy()
			expect([
				Object.hasOwn(host, 'insertBefore'),
				Object.hasOwn(host, 'removeChild'),
				Object.hasOwn(claimsItem, 'parentNode'),
				Object.hasOwn(claimsItem, 'nextSibling'),
			]).toStrictEqual([false, false, false, false])
			expect(
				[...host.childNodes].filter((node) => node.nodeType === Node.COMMENT_NODE),
			).toHaveLength(0)
			expect(readOverflow(host).row).toStrictEqual([
				'Parcels',
				'Lanes',
				'Drivers',
				'Berth',
				'Seal',
				'Claims',
			])
			expect(requireValue(claimsItem.querySelector('button')).className).toBe(
				'nav-link overflow-item',
			)
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	it('holds focus without a blur event when row insertBefore moves a focused row item or a focused item inside an open menu', async () => {
		const root = render(TABS.replace('width: 320px', 'width: 250px'))
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-overflow]'))
		const moreButton = requireValue(host.querySelector<HTMLElement>('#overflow-more'))
		const parcelsItem = requireValue(host.querySelector('#overflow-parcels')?.closest('li'))
		const lanes = requireValue(host.querySelector<HTMLElement>('#overflow-lanes'))
		const lanesItem = requireValue(lanes.closest('li'))
		const driversItem = requireValue(host.querySelector('#overflow-drivers')?.closest('li'))
		const claims = requireValue(host.querySelector<HTMLElement>('#overflow-claims'))
		const claimsItem = requireValue(claims.closest('li'))
		const rowEvents = createRecorder<readonly [string]>()
		const menuEvents = createRecorder<readonly [string]>()
		for (const type of ['blur', 'focusout'] as const) {
			lanes.addEventListener(type, () => rowEvents.handler(type))
			claims.addEventListener(type, () => menuEvents.handler(type))
		}
		const scope = createVeneer(root, {
			plugins: [...createBootstrapPlugins(), createVeneerOverflowPlugin()],
		})
		const dropdown = createBootstrapDropdown(moreButton)
		try {
			lanes.focus()
			host.insertBefore(lanesItem, parcelsItem)
			expect([document.activeElement, rowEvents.calls]).toStrictEqual([lanes, []])
			await waitForFrame()
			await waitForFrame()
			expect([document.activeElement, rowEvents.calls, readOverflow(host).row]).toStrictEqual([
				lanes,
				[],
				['Lanes', 'Parcels'],
			])
			dropdown.show()
			claims.focus()
			host.insertBefore(claimsItem, driversItem)
			expect([document.activeElement, menuEvents.calls, readOverflow(host).menu]).toStrictEqual([
				claims,
				[],
				['Claims', 'Drivers'],
			])
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	it('keeps dropdown-item and d-flex when a folded item class attribute is overwritten, and restores the patched class on unfold and teardown', async () => {
		const root = render(TABS.replace('width: 320px', 'width: 250px'))
		const frame = requireValue(root.querySelector<HTMLElement>('[data-frame]'))
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-overflow]'))
		const drivers = requireValue(host.querySelector<HTMLElement>('#overflow-drivers'))
		const claims = requireValue(host.querySelector<HTMLElement>('#overflow-claims'))
		const overflow = createVeneerOverflow(host)
		try {
			claims.className = 'nav-link overflow-item fw-semibold'
			drivers.className =
				'btn btn-secondary btn-icon d-inline-flex align-items-center text-primary overflow-item'
			await waitForFrame()
			await waitForFrame()
			expect(claims.className).toBe('dropdown-item overflow-item fw-semibold')
			expect([...drivers.classList]).toStrictEqual([
				'dropdown-item',
				'align-items-center',
				'text-primary',
				'overflow-item',
				'd-flex',
			])
			await resizeOverflow(frame, 320)
			expect(claims.className).toBe('nav-link overflow-item fw-semibold')
			expect(drivers.className).toBe(
				'btn btn-secondary btn-icon d-inline-flex align-items-center text-primary overflow-item',
			)
			await resizeOverflow(frame, 250)
			claims.className = 'nav-link overflow-item text-info'
			overflow.destroy()
			expect(claims.className).toBe('nav-link overflow-item text-info')
		} finally {
			overflow.destroy()
			root.remove()
		}
	})

	it('closes an open More menu when its last folded item leaves and moves focus to the last row item', async () => {
		const outside = document.body.appendChild(document.createElement('button'))
		const root = render(TABS.replace('width: 320px', 'width: 310px'))
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-overflow]'))
		const moreButton = requireValue(host.querySelector<HTMLElement>('#overflow-more'))
		const drivers = requireValue(host.querySelector<HTMLElement>('#overflow-drivers'))
		const claims = requireValue(host.querySelector<HTMLElement>('#overflow-claims'))
		const claimsItem = requireValue(claims.closest('li'))
		const scope = createVeneer(root, {
			plugins: [...createBootstrapPlugins(), createVeneerOverflowPlugin()],
		})
		const dropdown = createBootstrapDropdown(moreButton)
		const secondRoot = render(TABS.replace('width: 320px', 'width: 310px'))
		const secondHost = requireValue(secondRoot.querySelector<HTMLElement>('[data-vn-overflow]'))
		const secondMore = requireValue(secondHost.querySelector<HTMLElement>('#overflow-more'))
		const secondClaims = requireValue(secondHost.querySelector('#overflow-claims')?.closest('li'))
		const secondScope = createVeneer(secondRoot, {
			plugins: [...createBootstrapPlugins(), createVeneerOverflowPlugin()],
		})
		const secondDropdown = createBootstrapDropdown(secondMore)
		try {
			dropdown.show()
			claims.focus()
			claimsItem.remove()
			await waitForFrame()
			await waitForFrame()
			expect([document.activeElement, readOverflow(host)]).toStrictEqual([
				drivers,
				{ row: ['Parcels', 'Lanes', 'Drivers'], menu: [], more: 'gone', open: false },
			])
			secondDropdown.show()
			outside.focus()
			secondClaims.remove()
			await waitForFrame()
			await waitForFrame()
			expect([document.activeElement, readOverflow(secondHost)]).toStrictEqual([
				outside,
				{ row: ['Parcels', 'Lanes', 'Drivers'], menu: [], more: 'gone', open: false },
			])
		} finally {
			scope.destroy()
			secondScope.destroy()
			root.remove()
			secondRoot.remove()
			outside.remove()
		}
	})

	it('keeps seats, menu order, classes, and open-menu closure as overflow.md rules', async () => {
		const root = render(TABS.replace('width: 320px', 'width: 250px'))
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-overflow]'))
		const moreButton = requireValue(host.querySelector<HTMLElement>('#overflow-more'))
		const lanes = requireValue(host.querySelector<HTMLElement>('#overflow-lanes'))
		const driversItem = requireValue(host.querySelector('#overflow-drivers')?.closest('li'))
		const claims = requireValue(host.querySelector<HTMLElement>('#overflow-claims'))
		const claimsItem = requireValue(claims.closest('li'))
		const sealItem = document.createElement('li')
		sealItem.className = 'nav-item'
		sealItem.innerHTML =
			'<button type="button" class="nav-link overflow-item" data-bs-toggle="tab">Seal</button>'
		const scope = createVeneer(root, {
			plugins: [...createBootstrapPlugins(), createVeneerOverflowPlugin()],
		})
		const dropdown = createBootstrapDropdown(moreButton)
		const overflow = createVeneerOverflow(host)
		const cases: MatrixCase[] = []
		try {
			host.insertBefore(sealItem, driversItem)
			await waitForFrame()
			await waitForFrame()
			cases.push({
				subject: { update: 'insert', drawer: 'closed' },
				observed: {
					result: readOverflow(host).menu.join() === 'Seal,Drivers,Claims' ? 'order' : 'misplaced',
				},
			})
			host.insertBefore(claimsItem, driversItem)
			cases.push({
				subject: { update: 'reorder', drawer: 'closed' },
				observed: {
					result: readOverflow(host).menu.join() === 'Seal,Claims,Drivers' ? 'order' : 'misplaced',
				},
			})
			claims.className = 'nav-link overflow-item fw-semibold'
			await waitForFrame()
			await waitForFrame()
			cases.push({
				subject: { update: 'restyle', drawer: 'closed' },
				observed: {
					result:
						claims.classList.contains('dropdown-item') &&
						claims.classList.contains('fw-semibold') &&
						!claims.classList.contains('nav-link')
							? 'look'
							: 'lost',
				},
			})
			const closedWalk = walkBySibling(host)
			const closedParentWalk = walkByParent(host)
			cases.push({
				subject: { update: 'walk', drawer: 'closed' },
				observed: {
					result:
						!closedWalk.capped && closedWalk.unique && !closedParentWalk.capped ? 'ends' : 'loops',
				},
			})
			dropdown.show()
			const openWalk = walkBySibling(host)
			const openParentWalk = walkByParent(host)
			cases.push({
				subject: { update: 'walk', drawer: 'open' },
				observed: {
					result: !openWalk.capped && openWalk.unique && !openParentWalk.capped ? 'ends' : 'loops',
				},
			})
			const berthItem = document.createElement('li')
			berthItem.className = 'nav-item'
			berthItem.innerHTML =
				'<button type="button" class="nav-link overflow-item" data-bs-toggle="tab">Berth</button>'
			host.insertBefore(berthItem, claimsItem)
			cases.push({
				subject: { update: 'insert', drawer: 'open' },
				observed: {
					result:
						readOverflow(host).menu.join() === 'Seal,Berth,Claims,Drivers' ? 'order' : 'misplaced',
				},
			})
			berthItem.remove()
			await waitForFrame()
			host.insertBefore(driversItem, sealItem)
			cases.push({
				subject: { update: 'reorder', drawer: 'open' },
				observed: {
					result: readOverflow(host).menu.join() === 'Drivers,Seal,Claims' ? 'order' : 'misplaced',
				},
			})
			claims.className = 'nav-link overflow-item text-info'
			await waitForFrame()
			await waitForFrame()
			cases.push({
				subject: { update: 'restyle', drawer: 'open' },
				observed: {
					result:
						claims.classList.contains('dropdown-item') &&
						claims.classList.contains('text-info') &&
						!claims.classList.contains('nav-link')
							? 'look'
							: 'lost',
				},
			})
			driversItem.remove()
			sealItem.remove()
			claims.focus()
			claimsItem.remove()
			await waitForFrame()
			await waitForFrame()
			cases.push({
				subject: { update: 'empty', drawer: 'open' },
				observed: {
					result:
						!readOverflow(host).open &&
						readOverflow(host).more === 'gone' &&
						document.activeElement === lanes
							? 'closed'
							: 'open',
				},
			})
			const closedEmptyRoot = render(TABS.replace('width: 320px', 'width: 310px'))
			const closedEmptyHost = requireValue(
				closedEmptyRoot.querySelector<HTMLElement>('[data-vn-overflow]'),
			)
			const closedEmptyClaims = requireValue(
				closedEmptyHost.querySelector('#overflow-claims')?.closest('li'),
			)
			const closedEmptyOverflow = createVeneerOverflow(closedEmptyHost)
			try {
				closedEmptyClaims.remove()
				await waitForFrame()
				await waitForFrame()
				cases.push({
					subject: { update: 'empty', drawer: 'closed' },
					observed: {
						result:
							!readOverflow(closedEmptyHost).open &&
							readOverflow(closedEmptyHost).more === 'gone' &&
							[...closedEmptyHost.childNodes].every((node) => node.nodeType !== Node.COMMENT_NODE)
								? 'hidden'
								: 'shown',
					},
				})
			} finally {
				closedEmptyOverflow.destroy()
				closedEmptyRoot.remove()
			}
			const closedDestroyRoot = render(TABS.replace('width: 320px', 'width: 250px'))
			const closedDestroyHost = requireValue(
				closedDestroyRoot.querySelector<HTMLElement>('[data-vn-overflow]'),
			)
			const closedDestroyClaims = requireValue(
				closedDestroyHost.querySelector<HTMLElement>('#overflow-claims'),
			)
			const closedDestroyClaimsItem = requireValue(closedDestroyClaims.closest('li'))
			const closedDestroyOverflow = createVeneerOverflow(closedDestroyHost)
			try {
				closedDestroyOverflow.destroy()
				cases.push({
					subject: { update: 'destroy', drawer: 'closed' },
					observed: {
						result:
							!Object.hasOwn(closedDestroyHost, 'insertBefore') &&
							!Object.hasOwn(closedDestroyHost, 'removeChild') &&
							!Object.hasOwn(closedDestroyClaimsItem, 'parentNode') &&
							!Object.hasOwn(closedDestroyClaimsItem, 'nextSibling') &&
							closedDestroyClaims.className === 'nav-link overflow-item' &&
							[...closedDestroyHost.childNodes].every((node) => node.nodeType !== Node.COMMENT_NODE)
								? 'restored'
								: 'stale',
					},
				})
			} finally {
				closedDestroyOverflow.destroy()
				closedDestroyRoot.remove()
			}
			const openRoot = render(TABS.replace('width: 320px', 'width: 250px'))
			const openHost = requireValue(openRoot.querySelector<HTMLElement>('[data-vn-overflow]'))
			const openMore = requireValue(openHost.querySelector<HTMLElement>('#overflow-more'))
			const openClaims = requireValue(openHost.querySelector<HTMLElement>('#overflow-claims'))
			const openClaimsItem = requireValue(openClaims.closest('li'))
			const openDropdown = createBootstrapDropdown(openMore)
			const openOverflow = createVeneerOverflow(openHost)
			try {
				openDropdown.show()
				openOverflow.destroy()
				cases.push({
					subject: { update: 'destroy', drawer: 'open' },
					observed: {
						result:
							!Object.hasOwn(openHost, 'insertBefore') &&
							!Object.hasOwn(openHost, 'removeChild') &&
							!Object.hasOwn(openClaimsItem, 'parentNode') &&
							!Object.hasOwn(openClaimsItem, 'nextSibling') &&
							openClaims.className === 'nav-link overflow-item' &&
							!readOverflow(openHost).open &&
							[...openHost.childNodes].every((node) => node.nodeType !== Node.COMMENT_NODE)
								? 'restored'
								: 'stale',
					},
				})
			} finally {
				openOverflow.destroy()
				openDropdown.dispose()
				openRoot.remove()
			}
			const parsed = parseMatrix('overflow', matrix)
			const updates = filterMatrixRows(parsed, (row) => row.section === 'Seats and updates')
			expect(scanMatrix(parsed)).toStrictEqual([])
			expect(scanMatrixCases(updates, cases)).toStrictEqual([])
			expect(
				scanMatrixCases(replaceMatrixOutcome(updates, 'overflow-33', 'result', 'stale'), cases),
			).toHaveLength(2)
		} finally {
			overflow.destroy()
			scope.destroy()
			root.remove()
		}
	})

	it('gives focus to the item that takes the place of a removed focused item in an open menu, else to the last one', async () => {
		const root = render(TABS.replace('width: 320px', 'width: 250px'))
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-overflow]'))
		const moreButton = requireValue(host.querySelector<HTMLElement>('#overflow-more'))
		const drivers = requireValue(host.querySelector<HTMLElement>('#overflow-drivers'))
		const claims = requireValue(host.querySelector<HTMLElement>('#overflow-claims'))
		const claimsItem = requireValue(claims.closest('li'))
		const sealItem = document.createElement('li')
		sealItem.className = 'nav-item'
		sealItem.innerHTML =
			'<button type="button" id="overflow-seal" class="nav-link overflow-item" data-bs-toggle="tab">Seal</button>'
		const scope = createVeneer(root, {
			plugins: [...createBootstrapPlugins(), createVeneerOverflowPlugin()],
		})
		const dropdown = createBootstrapDropdown(moreButton)
		try {
			host.insertBefore(sealItem, claimsItem)
			await waitForFrame()
			await waitForFrame()
			const seal = requireValue(host.querySelector<HTMLElement>('#overflow-seal'))
			expect(readOverflow(host).menu).toStrictEqual(['Drivers', 'Seal', 'Claims'])
			dropdown.show()
			seal.focus()
			host.removeChild(sealItem)
			await waitForFrame()
			await waitForFrame()
			expect([document.activeElement, readOverflow(host)]).toStrictEqual([
				claims,
				{ row: ['Parcels', 'Lanes'], menu: ['Drivers', 'Claims'], more: 'plain', open: true },
			])
			claimsItem.remove()
			await waitForFrame()
			await waitForFrame()
			expect([document.activeElement, readOverflow(host)]).toStrictEqual([
				drivers,
				{ row: ['Parcels', 'Lanes'], menu: ['Drivers'], more: 'plain', open: true },
			])
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	it('hides a standalone BootstrapDropdown through its live instance on destroy without leaking placement', () => {
		const root = render(TABS.replace('width: 320px', 'width: 250px'))
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-overflow]'))
		const moreButton = requireValue(host.querySelector<HTMLElement>('#overflow-more'))
		const menu = requireValue(host.querySelector<HTMLElement>('.dropdown-menu'))
		const dropdown = createBootstrapDropdown(moreButton)
		const overflow = createVeneerOverflow(host)
		const before = document.adoptedStyleSheets.length
		try {
			dropdown.show()
			expect(dropdown.isShown()).toBe(true)
			overflow.destroy()
			expect([
				document.adoptedStyleSheets.length,
				moreButton.style.getPropertyValue('anchor-name'),
				menu.hasAttribute('data-bs-popper'),
				dropdown.isShown(),
			]).toStrictEqual([before, '', false, false])
		} finally {
			overflow.destroy()
			dropdown.dispose()
			root.remove()
		}
	})

	it('leaves row children in place when More leaves the row', async () => {
		const root = render(BUTTONS.replace('width: 400px', 'width: 120px'))
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-overflow]'))
		const overflow = createVeneerOverflow(host)
		const first = document.createElement('button')
		first.type = 'button'
		first.className = 'btn btn-secondary btn-sm'
		first.style.minWidth = '80px'
		first.textContent = 'Alpha'
		const second = document.createElement('button')
		second.type = 'button'
		second.className = 'btn btn-secondary btn-sm'
		second.style.minWidth = '80px'
		second.textContent = 'Beta'
		try {
			host.replaceChildren(first, second)
			await waitForFrame()
			await waitForFrame()
			expect([first.parentElement, second.parentElement]).toStrictEqual([host, host])
		} finally {
			overflow.destroy()
			root.remove()
		}
	})

	it('keeps a same-turn class rewrite across removeChild, remove, and destroy, and styles a replaced link inside a folded item', async () => {
		const buttonsRoot = render(BUTTONS.replace('width: 400px', 'width: 180px'))
		const buttonsHost = requireValue(buttonsRoot.querySelector<HTMLElement>('[data-vn-overflow]'))
		const share = requireValue(buttonsHost.querySelector<HTMLElement>('#overflow-share'))
		const seal = requireValue(buttonsHost.querySelector<HTMLElement>('#overflow-seal'))
		const buttonsOverflow = createVeneerOverflow(buttonsHost)
		try {
			expect(readOverflow(buttonsHost).menu).toStrictEqual(['Share', 'Seal'])
			share.className = 'btn btn-danger'
			buttonsHost.removeChild(share)
			expect(share.className).toBe('btn btn-danger')
			seal.className = 'btn btn-warning'
			seal.remove()
			await waitForFrame()
			await waitForFrame()
			expect(seal.className).toBe('btn btn-warning')
		} finally {
			buttonsOverflow.destroy()
			buttonsRoot.remove()
		}

		const tabsRoot = render(TABS.replace('width: 320px', 'width: 250px'))
		const tabsHost = requireValue(tabsRoot.querySelector<HTMLElement>('[data-vn-overflow]'))
		const drivers = requireValue(tabsHost.querySelector<HTMLElement>('#overflow-drivers'))
		const driversItem = requireValue(drivers.closest('li'))
		const claims = requireValue(tabsHost.querySelector<HTMLElement>('#overflow-claims'))
		const claimsItem = requireValue(claims.closest('li'))
		const tabsOverflow = createVeneerOverflow(tabsHost)
		const replacement = document.createElement('button')
		replacement.type = 'button'
		replacement.className = 'nav-link overflow-item'
		replacement.textContent = 'Claims'
		try {
			claims.replaceWith(replacement)
			await waitForFrame()
			await waitForFrame()
			expect(replacement.className).toBe('dropdown-item overflow-item')
			drivers.className = 'nav-link overflow-item text-danger'
			driversItem.remove()
			tabsOverflow.destroy()
			expect(drivers.className).toBe('nav-link overflow-item text-danger')
			expect(replacement.className).toBe('nav-link overflow-item')
			expect(claimsItem.contains(replacement)).toBe(true)
		} finally {
			tabsOverflow.destroy()
			tabsRoot.remove()
		}
	})

	it('skips fitting on class, text, child, or hidden changes inside a folded item until the next fit, and keeps More focused with no moves or change events', async () => {
		const classRoot = render(
			'<style>.fit-row{display:flex;flex-wrap:nowrap}.fit-fixed{box-sizing:border-box;width:80px;flex-shrink:0}.fit-flex{box-sizing:border-box;width:60px;flex-shrink:0}.fit-wide{width:160px}.fit-more{box-sizing:border-box;width:70px;flex-shrink:0}</style>' +
				'<div style="width: 250px" data-frame><nav class="nav fit-row" data-vn-overflow>' +
				'<a class="nav-link fit-fixed" href="#a">Parcels</a>' +
				'<a class="nav-link fit-fixed" href="#b">Lanes</a>' +
				'<a id="fit-claims" class="nav-link fit-flex fit-wide" href="#c">Claims</a>' +
				'<div class="dropdown" data-vn-overflow-more hidden><button type="button" id="fit-class-more" class="nav-link fit-more dropdown-toggle" data-bs-toggle="dropdown" aria-expanded="false">More</button><div class="dropdown-menu"></div></div>' +
				'</nav></div>',
		)
		const classFrame = requireValue(classRoot.querySelector<HTMLElement>('[data-frame]'))
		const classHost = requireValue(classRoot.querySelector<HTMLElement>('[data-vn-overflow]'))
		const classClaims = requireValue(classHost.querySelector<HTMLElement>('#fit-claims'))
		const classMore = requireValue(classHost.querySelector<HTMLElement>('#fit-class-more'))
		const classChanges = createRecorder<readonly [VeneerOverflowEventMap['change']]>()
		const classBlurs = createRecorder<readonly [Event]>()
		const classMoves = createRecorder<readonly [readonly MutationRecord[]]>()
		const classObserver = new MutationObserver(classMoves.handler)
		const classOverflow = createVeneerOverflow(classHost, {
			on: { change: classChanges.handler },
		})
		try {
			expect(readOverflow(classHost)).toStrictEqual({
				row: ['Parcels', 'Lanes'],
				menu: ['Claims'],
				more: 'plain',
				open: false,
			})
			await waitForFrame()
			await waitForFrame()
			classMore.focus()
			classMore.addEventListener('blur', classBlurs.handler)
			const settledClass = classChanges.count
			classObserver.observe(classHost, { childList: true, subtree: true })
			classClaims.classList.remove('fit-wide')
			await waitForFrame()
			await waitForFrame()
			expect([
				classChanges.count - settledClass,
				classBlurs.count,
				classMoves.calls.flatMap(([records]) => records).length,
				document.activeElement === classMore,
				readOverflow(classHost).menu,
			]).toStrictEqual([0, 0, 0, true, ['Claims']])
			// Next fit triggered by a size change unfolds the narrowed folded item.
			await resizeOverflow(classFrame, 251)
			expect(readOverflow(classHost)).toStrictEqual({
				row: ['Parcels', 'Lanes', 'Claims'],
				menu: [],
				more: 'gone',
				open: false,
			})
		} finally {
			classObserver.disconnect()
			classOverflow.destroy()
			classRoot.remove()
		}

		const textRoot = render(
			'<style>.fit-text-row{display:flex;flex-wrap:nowrap}.fit-text-fixed{box-sizing:border-box;width:80px;flex-shrink:0}.fit-text-auto{box-sizing:border-box;flex-shrink:0;white-space:nowrap;padding-inline:0}.fit-text-more{box-sizing:border-box;width:70px;flex-shrink:0}</style>' +
				'<div style="width: 250px"><nav class="nav fit-text-row" data-vn-overflow>' +
				'<a id="fit-text-parcels" class="nav-link fit-text-fixed" href="#a">Parcels 0</a>' +
				'<a class="nav-link fit-text-fixed" href="#b">Lanes</a>' +
				'<a id="fit-text-claims" class="nav-link fit-text-auto" href="#c">Very long folded destination label</a>' +
				'<div class="dropdown" data-vn-overflow-more hidden><button type="button" id="fit-text-more" class="nav-link fit-text-more dropdown-toggle" data-bs-toggle="dropdown" aria-expanded="false">More</button><div class="dropdown-menu"></div></div>' +
				'</nav></div>',
		)
		const textHost = requireValue(textRoot.querySelector<HTMLElement>('[data-vn-overflow]'))
		const textParcels = requireValue(textHost.querySelector<HTMLElement>('#fit-text-parcels'))
		const textClaims = requireValue(textHost.querySelector<HTMLElement>('#fit-text-claims'))
		const textMore = requireValue(textHost.querySelector<HTMLElement>('#fit-text-more'))
		const rowChanges = createRecorder<readonly [VeneerOverflowEventMap['change']]>()
		const rowMoves = createRecorder<readonly [readonly MutationRecord[]]>()
		const rowObserver = new MutationObserver(rowMoves.handler)
		const textDropdown = createBootstrapDropdown(textMore)
		const textOverflow = createVeneerOverflow(textHost, { on: { change: rowChanges.handler } })
		try {
			expect(readOverflow(textHost).menu).toStrictEqual(['Very long folded destination label'])
			const settledChanges = rowChanges.count
			rowObserver.observe(textHost, { childList: true, subtree: true })
			const parcelsNode = requireValue(textParcels.firstChild)
			for (const next of ['Parcels 1', 'Parcels 2', 'Parcels 3']) {
				parcelsNode.nodeValue = next
				await waitForFrame()
				await waitForFrame()
			}
			expect([
				rowChanges.count,
				rowMoves.calls.flatMap(([records]) => records).length,
			]).toStrictEqual([settledChanges, 0])
			requireValue(textClaims.firstChild).nodeValue = 'Go'
			await waitForFrame()
			await waitForFrame()
			expect([
				rowChanges.count,
				rowMoves.calls.flatMap(([records]) => records).length,
				readOverflow(textHost).menu,
			]).toStrictEqual([settledChanges, 0, ['Go']])
			// Next fit triggered by closing the menu measures the whole row and unfolds Go.
			textDropdown.show()
			textDropdown.hide()
			await waitForFrame()
			await waitForFrame()
			expect(readOverflow(textHost)).toStrictEqual({
				row: ['Parcels 3', 'Lanes', 'Go'],
				menu: [],
				more: 'gone',
				open: false,
			})
		} finally {
			rowObserver.disconnect()
			textOverflow.destroy()
			textDropdown.dispose()
			textRoot.remove()
		}

		const childRoot = render(
			'<style>.fit-child-row{display:flex;flex-wrap:nowrap}.fit-child-fixed{box-sizing:border-box;width:80px;flex-shrink:0}.fit-child-auto{box-sizing:border-box;flex-shrink:0;white-space:nowrap;padding-inline:0}.fit-child-more{box-sizing:border-box;width:70px;flex-shrink:0}</style>' +
				'<div style="width: 250px"><nav class="nav fit-child-row" data-vn-overflow>' +
				'<a class="nav-link fit-child-fixed" href="#a">Parcels</a>' +
				'<a class="nav-link fit-child-fixed" href="#b">Lanes</a>' +
				'<a id="fit-child-claims" class="nav-link fit-child-auto" href="#c">Go<span id="fit-extra" style="display:inline-block;width:140px"></span></a>' +
				'<div class="dropdown" data-vn-overflow-more hidden><button type="button" class="nav-link fit-child-more dropdown-toggle" data-bs-toggle="dropdown" aria-expanded="false">More</button><div class="dropdown-menu"></div></div>' +
				'</nav></div>',
		)
		const childHost = requireValue(childRoot.querySelector<HTMLElement>('[data-vn-overflow]'))
		const childExtra = requireValue(childHost.querySelector<HTMLElement>('#fit-extra'))
		const childOverflow = createVeneerOverflow(childHost)
		try {
			expect(readOverflow(childHost).menu).toStrictEqual(['Go'])
			childExtra.remove()
			await waitForFrame()
			await waitForFrame()
			expect(readOverflow(childHost).menu).toStrictEqual(['Go'])
			// Next fit triggered by a row change unfolds the narrowed item.
			const marker = document.createElement('span')
			childHost.prepend(marker)
			marker.remove()
			await waitForFrame()
			await waitForFrame()
			expect(readOverflow(childHost)).toStrictEqual({
				row: ['Parcels', 'Lanes', 'Go'],
				menu: [],
				more: 'gone',
				open: false,
			})
		} finally {
			childOverflow.destroy()
			childRoot.remove()
		}

		const badgeRoot = render(
			'<style>.fit-badge-row{display:flex;flex-wrap:nowrap}.fit-badge-fixed{box-sizing:border-box;width:80px;flex-shrink:0}.fit-badge-auto{box-sizing:border-box;flex-shrink:0;white-space:nowrap;padding-inline:0}.fit-badge-more{box-sizing:border-box;width:70px;flex-shrink:0}</style>' +
				'<div style="width: 250px"><nav class="nav fit-badge-row" data-vn-overflow data-vn-overflow-pinned>' +
				'<a id="fit-badge-parcels" class="nav-link fit-badge-fixed active" href="#a">Parcels</a>' +
				'<a id="fit-badge-lanes" class="nav-link fit-badge-fixed" href="#b">Lanes</a>' +
				'<a id="fit-badge-claims" class="nav-link fit-badge-auto" href="#c">Go<span id="fit-badge" style="display:inline-block;width:140px">0</span></a>' +
				'<div class="dropdown" data-vn-overflow-more hidden><button type="button" id="fit-badge-more" class="nav-link fit-badge-more dropdown-toggle" data-bs-toggle="dropdown" aria-expanded="false">More</button><div class="dropdown-menu"></div></div>' +
				'</nav></div>',
		)
		const badgeHost = requireValue(badgeRoot.querySelector<HTMLElement>('[data-vn-overflow]'))
		const badgeParcels = requireValue(badgeHost.querySelector<HTMLElement>('#fit-badge-parcels'))
		const badgeLanes = requireValue(badgeHost.querySelector<HTMLElement>('#fit-badge-lanes'))
		const badge = requireValue(badgeHost.querySelector<HTMLElement>('#fit-badge'))
		const badgeMore = requireValue(badgeHost.querySelector<HTMLElement>('#fit-badge-more'))
		const badgeChanges = createRecorder<readonly [VeneerOverflowEventMap['change']]>()
		const badgeBlurs = createRecorder<readonly [Event]>()
		const badgeMoves = createRecorder<readonly [readonly MutationRecord[]]>()
		const badgeObserver = new MutationObserver(badgeMoves.handler)
		const badgeOverflow = createVeneerOverflow(badgeHost, {
			on: { change: badgeChanges.handler },
		})
		try {
			await waitForFrame()
			await waitForFrame()
			badgeMore.focus()
			badgeMore.addEventListener('blur', badgeBlurs.handler)
			const settled = badgeChanges.count
			badgeObserver.observe(badgeHost, { childList: true, subtree: true })
			for (const count of ['1', '2', '3']) {
				requireValue(badge.firstChild).nodeValue = count
				await waitForFrame()
				await waitForFrame()
			}
			badge.hidden = true
			await waitForFrame()
			await waitForFrame()
			expect([
				badgeChanges.count - settled,
				badgeBlurs.count,
				badgeMoves.calls.flatMap(([records]) => records).length,
				document.activeElement === badgeMore,
				readOverflow(badgeHost).menu,
			]).toStrictEqual([0, 0, 0, true, ['Go3']])
			// Next fit triggered by a current item change under pinned measures the whole row.
			badgeParcels.classList.remove('active')
			badgeLanes.classList.add('active')
			await waitForFrame()
			await waitForFrame()
			expect(readOverflow(badgeHost)).toStrictEqual({
				row: ['Parcels', 'Lanes', 'Go3'],
				menu: [],
				more: 'gone',
				open: false,
			})
		} finally {
			badgeObserver.disconnect()
			badgeOverflow.destroy()
			badgeRoot.remove()
		}
	})

	it('drops an item removed from the menu in the same turn before insertBefore arranges the rest', async () => {
		const root = render(TABS.replace('width: 320px', 'width: 250px'))
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-overflow]'))
		const moreButton = requireValue(host.querySelector<HTMLElement>('#overflow-more'))
		const lanesItem = requireValue(host.querySelector('#overflow-lanes')?.closest('li'))
		const driversItem = requireValue(host.querySelector('#overflow-drivers')?.closest('li'))
		const claimsItem = requireValue(host.querySelector('#overflow-claims')?.closest('li'))
		const dropdown = createBootstrapDropdown(moreButton)
		const overflow = createVeneerOverflow(host)
		try {
			expect(readOverflow(host).menu).toStrictEqual(['Drivers', 'Claims'])
			driversItem.remove()
			host.insertBefore(claimsItem, lanesItem)
			expect(readOverflow(host).menu).toStrictEqual(['Claims'])
			expect(driversItem.parentNode).toBeNull()
			await waitForFrame()
			await waitForFrame()
			expect(readOverflow(host).menu).toStrictEqual([])

			const berthItem = document.createElement('li')
			berthItem.className = 'nav-item'
			berthItem.innerHTML =
				'<button type="button" class="nav-link overflow-item" data-bs-toggle="tab">Berth</button>'
			const sealItem = document.createElement('li')
			sealItem.className = 'nav-item'
			sealItem.innerHTML =
				'<button type="button" class="nav-link overflow-item" data-bs-toggle="tab">Seal</button>'
			host.insertBefore(berthItem, lanesItem)
			host.insertBefore(sealItem, lanesItem)
			await waitForFrame()
			await waitForFrame()
			expect(readOverflow(host).menu).toStrictEqual(['Berth', 'Seal', 'Lanes'])
			dropdown.show()
			sealItem.remove()
			host.insertBefore(lanesItem, berthItem)
			expect(readOverflow(host).menu).toStrictEqual(['Lanes', 'Berth'])
			expect(sealItem.parentNode).toBeNull()
		} finally {
			overflow.destroy()
			dropdown.dispose()
			root.remove()
		}
	})

	it('tries next items, then earlier items, and focuses More last when a focused item leaves an open menu', async () => {
		const root = render(TABS.replace('width: 320px', 'width: 150px'))
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-overflow]'))
		const moreButton = requireValue(host.querySelector<HTMLElement>('#overflow-more'))
		const lanes = requireValue(host.querySelector<HTMLButtonElement>('#overflow-lanes'))
		const lanesItem = requireValue(lanes.closest('li'))
		const drivers = requireValue(host.querySelector<HTMLButtonElement>('#overflow-drivers'))
		const driversItem = requireValue(drivers.closest('li'))
		const claims = requireValue(host.querySelector<HTMLButtonElement>('#overflow-claims'))
		const claimsItem = requireValue(claims.closest('li'))
		const berthItem = document.createElement('li')
		berthItem.className = 'nav-item'
		berthItem.innerHTML =
			'<button type="button" id="overflow-berth" class="nav-link overflow-item" data-bs-toggle="tab">Berth</button>'
		host.insertBefore(berthItem, requireValue(host.querySelector('[data-vn-overflow-more]')))
		const berth = requireValue(berthItem.querySelector<HTMLButtonElement>('#overflow-berth'))
		const dropdown = createBootstrapDropdown(moreButton)
		const overflow = createVeneerOverflow(host)
		try {
			expect(readOverflow(host).menu).toStrictEqual(['Lanes', 'Drivers', 'Claims', 'Berth'])
			dropdown.show()
			claims.disabled = true
			drivers.focus()
			driversItem.remove()
			await waitForFrame()
			await waitForFrame()
			expect(document.activeElement, 'skips disabled next to enabled later item').toBe(berth)

			lanesItem.hidden = true
			claims.disabled = true
			berth.focus()
			berthItem.remove()
			await waitForFrame()
			await waitForFrame()
			expect(document.activeElement, 'falls back to More when remaining items cannot focus').toBe(
				moreButton,
			)

			lanesItem.hidden = false
			const sealItem = document.createElement('li')
			sealItem.className = 'nav-item'
			sealItem.innerHTML =
				'<button type="button" id="overflow-seal" class="nav-link overflow-item" data-bs-toggle="tab">Seal</button>'
			host.insertBefore(sealItem, claimsItem)
			const seal = requireValue(sealItem.querySelector<HTMLButtonElement>('#overflow-seal'))
			const dockItem = document.createElement('li')
			dockItem.className = 'nav-item'
			dockItem.innerHTML =
				'<button type="button" id="overflow-dock" class="nav-link overflow-item" data-bs-toggle="tab" disabled>Dock</button>'
			host.insertBefore(dockItem, sealItem)
			seal.focus()
			sealItem.remove()
			await waitForFrame()
			await waitForFrame()
			expect(document.activeElement, 'tries earlier items in reverse order before More').toBe(lanes)
		} finally {
			overflow.destroy()
			dropdown.dispose()
			root.remove()
		}
	})

	it('emits change and drains own mutation records alike for open-menu inserts and removals', async () => {
		const root = render(TABS.replace('width: 320px', 'width: 250px'))
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-overflow]'))
		const moreButton = requireValue(host.querySelector<HTMLElement>('#overflow-more'))
		const claimsItem = requireValue(host.querySelector('#overflow-claims')?.closest('li'))
		const changes = createRecorder<readonly [number]>()
		const dropdown = createBootstrapDropdown(moreButton)
		const overflow = createVeneerOverflow(host, {
			on: { change: (event) => changes.handler(event.detail.count) },
		})
		try {
			expect(changes.calls).toStrictEqual([[2]])
			changes.clear()
			dropdown.show()
			const berthItem = document.createElement('li')
			berthItem.className = 'nav-item'
			berthItem.innerHTML =
				'<button type="button" class="nav-link overflow-item" data-bs-toggle="tab">Berth</button>'
			host.insertBefore(berthItem, claimsItem)
			await waitForFrame()
			expect(changes.calls, 'open-menu insert reports count').toStrictEqual([[3]])
			changes.clear()

			host.removeChild(berthItem)
			await waitForFrame()
			expect(changes.calls, 'open-menu removeChild reports count').toStrictEqual([[2]])
			changes.clear()

			claimsItem.remove()
			await waitForFrame()
			expect(changes.calls, 'open-menu direct remove reports count').toStrictEqual([[1]])
		} finally {
			overflow.destroy()
			dropdown.dispose()
			root.remove()
		}
	})

	it('keeps a live Dropdown whole when hide is refused, opens through a standalone Dropdown on tab follow, and restores only the element whose classes changed', async () => {
		const vetoRoot = render(TABS.replace('width: 320px', 'width: 250px'))
		const vetoHost = requireValue(vetoRoot.querySelector<HTMLElement>('[data-vn-overflow]'))
		const vetoMore = requireValue(vetoHost.querySelector<HTMLElement>('#overflow-more'))
		const vetoMenu = requireValue(vetoHost.querySelector<HTMLElement>('.dropdown-menu'))
		const vetoDropdown = createBootstrapDropdown(vetoMore)
		const vetoOverflow = createVeneerOverflow(vetoHost)
		const veto = new AbortController()
		try {
			vetoDropdown.show()
			vetoMore.addEventListener('hide.bs.dropdown', (event) => event.preventDefault(), {
				signal: veto.signal,
			})
			vetoOverflow.destroy()
			expect([
				vetoDropdown.isShown(),
				vetoMore.getAttribute('aria-expanded'),
				vetoMenu.classList.contains('show'),
				vetoMenu.hasAttribute('data-popper-placement'),
			]).toStrictEqual([true, 'true', true, true])
			veto.abort()
			vetoDropdown.hide()
			expect([
				vetoDropdown.isShown(),
				vetoMenu.hasAttribute('data-popper-placement'),
			]).toStrictEqual([false, false])
		} finally {
			veto.abort()
			vetoOverflow.destroy()
			vetoDropdown.dispose()
			vetoRoot.remove()
		}

		const followRoot = render(TABS.replace('width: 320px', 'width: 310px'))
		const followHost = requireValue(followRoot.querySelector<HTMLElement>('[data-vn-overflow]'))
		const followMore = requireValue(followHost.querySelector<HTMLElement>('#overflow-more'))
		const followParcels = requireValue(followHost.querySelector<HTMLElement>('#overflow-parcels'))
		const followClaims = requireValue(followHost.querySelector<HTMLElement>('#overflow-claims'))
		const followDropdown = createBootstrapDropdown(followMore)
		const parcelsTab = createBootstrapTab(followParcels)
		const claimsTab = createBootstrapTab(followClaims)
		const followOverflow = createVeneerOverflow(followHost)
		try {
			expect(readOverflow(followHost).menu).toStrictEqual(['Claims'])
			followParcels.focus()
			claimsTab.show()
			expect([followDropdown.isShown(), document.activeElement === followClaims]).toStrictEqual([
				true,
				true,
			])
			followMore.focus()
			followParcels.focus()
			parcelsTab.show()
			expect(followDropdown.isShown()).toBe(false)
		} finally {
			followOverflow.destroy()
			claimsTab.dispose()
			parcelsTab.dispose()
			followDropdown.dispose()
			followRoot.remove()
		}

		const targetRoot = render(TABS.replace('width: 320px', 'width: 250px'))
		const targetHost = requireValue(targetRoot.querySelector<HTMLElement>('[data-vn-overflow]'))
		const targetClaims = requireValue(targetHost.querySelector<HTMLElement>('#overflow-claims'))
		const targetClaimsItem = requireValue(targetClaims.closest('li'))
		const plainItem = document.createElement('li')
		plainItem.className = 'nav-item plain-note'
		plainItem.innerHTML = '<span class="badge text-bg-secondary overflow-item">Note</span>'
		targetHost.insertBefore(
			plainItem,
			requireValue(targetHost.querySelector('[data-vn-overflow-more]')),
		)
		const targetOverflow = createVeneerOverflow(targetHost)
		const placeholder = document.createElement('span')
		placeholder.className = 'nav-link disabled'
		placeholder.textContent = 'Claims'
		const replacement = document.createElement('button')
		replacement.type = 'button'
		replacement.className = 'nav-link overflow-item'
		replacement.textContent = 'Claims'
		try {
			expect(plainItem.className).toBe('nav-item plain-note')
			expect(plainItem.firstElementChild?.className).toBe('badge text-bg-secondary overflow-item')
			targetClaims.replaceWith(placeholder)
			await waitForFrame()
			await waitForFrame()
			expect([
				targetClaimsItem.className,
				placeholder.className,
				targetClaims.className,
			]).toStrictEqual(['nav-item', 'nav-link disabled', 'nav-link overflow-item'])
			placeholder.replaceWith(replacement)
			await waitForFrame()
			await waitForFrame()
			expect([targetClaimsItem.className, replacement.className]).toStrictEqual([
				'nav-item',
				'dropdown-item overflow-item',
			])
			targetOverflow.destroy()
			expect([
				targetClaimsItem.className,
				replacement.className,
				plainItem.className,
				plainItem.firstElementChild?.className,
			]).toStrictEqual([
				'nav-item',
				'nav-link overflow-item',
				'nav-item plain-note',
				'badge text-bg-secondary overflow-item',
			])
		} finally {
			targetOverflow.destroy()
			targetRoot.remove()
		}
	})

	it('walks a host with two or more folded items once by sibling and parent links, places one tail comment after each folded item in More, and leaves no engine comment on destroy', () => {
		const root = render(TABS.replace('width: 320px', 'width: 250px'))
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-overflow]'))
		const moreButton = requireValue(host.querySelector<HTMLElement>('#overflow-more'))
		const menu = requireValue(host.querySelector<HTMLElement>('.dropdown-menu'))
		const driversItem = requireValue(host.querySelector('#overflow-drivers')?.closest('li'))
		const claimsItem = requireValue(host.querySelector('#overflow-claims')?.closest('li'))
		const authored = host.insertBefore(document.createComment('authored'), host.firstChild)
		const dropdown = createBootstrapDropdown(moreButton)
		const overflow = createVeneerOverflow(host)
		try {
			expect(readOverflow(host).menu).toStrictEqual(['Drivers', 'Claims'])
			const sibling = walkBySibling(host)
			const parent = walkByParent(host)
			expect([sibling.capped, sibling.unique, parent.capped, parent.unique]).toStrictEqual([
				false,
				true,
				false,
				true,
			])
			expect([
				sibling.visited.includes(driversItem),
				sibling.visited.includes(claimsItem),
				sibling.visited.includes(menu),
			]).toStrictEqual([true, true, true])
			expect([
				Object.hasOwn(driversItem, 'nextSibling'),
				Object.hasOwn(claimsItem, 'nextSibling'),
				driversItem.nextSibling?.nodeType,
				claimsItem.nextSibling?.nodeType,
				[...menu.childNodes].filter((node) => node.nodeType === Node.COMMENT_NODE).length,
			]).toStrictEqual([false, false, Node.COMMENT_NODE, Node.COMMENT_NODE, 2])
			dropdown.show()
			const openSibling = walkBySibling(host)
			const openParent = walkByParent(host)
			expect([
				openSibling.capped,
				openSibling.unique,
				openParent.capped,
				openParent.unique,
			]).toStrictEqual([false, true, false, true])
			overflow.destroy()
			expect(collectComments(host)).toStrictEqual([authored])
			expect(
				[...menu.childNodes].filter((node) => node.nodeType === Node.COMMENT_NODE),
			).toHaveLength(0)
		} finally {
			overflow.destroy()
			dropdown.dispose()
			root.remove()
		}
	})

	it('keeps page-written menu text, separator, and header placement beside tails as 0.0.3 did across narrow and reorder', async () => {
		const root = render(TABS.replace('width: 320px', 'width: 250px'))
		const frame = requireValue(root.querySelector<HTMLElement>('[data-frame]'))
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-overflow]'))
		const menu = requireValue(host.querySelector<HTMLElement>('.dropdown-menu'))
		const parcelsItem = requireValue(host.querySelector('#overflow-parcels')?.closest('li'))
		const lanesItem = requireValue(host.querySelector('#overflow-lanes')?.closest('li'))
		const driversItem = requireValue(host.querySelector('#overflow-drivers')?.closest('li'))
		const claimsItem = requireValue(host.querySelector('#overflow-claims')?.closest('li'))
		const separator = document.createElement('li')
		separator.innerHTML = '<hr class="dropdown-divider">'
		const header = document.createElement('li')
		header.innerHTML = '<h6 class="dropdown-header">Extra</h6>'
		const note = document.createTextNode('note')
		const overflow = createVeneerOverflow(host)
		try {
			menu.insertBefore(note, claimsItem)
			menu.insertBefore(separator, claimsItem)
			menu.insertBefore(header, claimsItem)
			await resizeOverflow(frame, 160)
			expect([
				lanesItem.nextSibling?.nodeType,
				driversItem.nextSibling?.nodeType,
				claimsItem.nextSibling?.nodeType,
				[...menu.childNodes].filter((node) => node.nodeType !== Node.COMMENT_NODE),
			]).toStrictEqual([
				Node.COMMENT_NODE,
				Node.COMMENT_NODE,
				Node.COMMENT_NODE,
				[lanesItem, driversItem, note, separator, header, claimsItem],
			])
			separator.remove()
			header.remove()
			host.insertBefore(lanesItem, parcelsItem)
			expect([
				driversItem.nextSibling?.nodeType,
				claimsItem.nextSibling?.nodeType,
				[...menu.childNodes].filter((node) => node.nodeType !== Node.COMMENT_NODE),
			]).toStrictEqual([
				Node.COMMENT_NODE,
				Node.COMMENT_NODE,
				[lanesItem, driversItem, note, claimsItem],
			])
			menu.insertBefore(separator, claimsItem)
			menu.insertBefore(header, claimsItem)
			host.insertBefore(lanesItem, driversItem)
			expect([
				lanesItem.nextSibling?.nodeType,
				driversItem.nextSibling?.nodeType,
				claimsItem.nextSibling?.nodeType,
				[...menu.childNodes].filter((node) => node.nodeType !== Node.COMMENT_NODE),
			]).toStrictEqual([
				Node.COMMENT_NODE,
				Node.COMMENT_NODE,
				Node.COMMENT_NODE,
				[note, separator, header, lanesItem, driversItem, claimsItem],
			])
		} finally {
			overflow.destroy()
			root.remove()
		}
	})
})

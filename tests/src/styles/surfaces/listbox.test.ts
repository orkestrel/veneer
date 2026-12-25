import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import partial from '../../../../src/styles/surfaces/_listbox.scss?inline'
import paletteMatrix from '../../../fixtures/matrices/palette.md?raw'
import type { MatrixCase } from '@orkestrel/test'
import {
	createTeardown,
	filterMatrixRows,
	parseMatrix,
	requireValue,
	scanMatrixCases,
	waitForCondition,
} from '@orkestrel/test'
import { adoptSheet, parseCSSColor, readStyle, render, waitForFrame } from '@orkestrel/test/browser'
import { afterEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { renderListboxOptions, LISTBOX_PORTS } from '../../../setupBrowser.js'
import { readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()
describe('listbox surfaces', () => {
	afterEach(() => teardown.destroy())

	it('writes the listbox surface partial in one surfaces block, beside a planted bootstrap control', () => {
		const control = partial.replace('@layer surfaces', '@layer bootstrap')
		expect(control).not.toBe(partial)
		const readings = [partial, control].map((text) => {
			const adopted = adoptSheet(text)
			try {
				return {
					blocks: readAtPlacement(adopted.sheet).filter(({ keyword }) => keyword === '@layer'),
					layers: [...new Set(readPlacement(adopted.sheet).map(({ layer }) => layer))],
				}
			} finally {
				adopted.release()
			}
		})
		expect(readings).toEqual([
			{ blocks: [{ keyword: '@layer', name: 'surfaces', layer: undefined }], layers: ['surfaces'] },
			{
				blocks: [{ keyword: '@layer', name: 'bootstrap', layer: undefined }],
				layers: ['bootstrap'],
			},
		])
	})

	it("anchors the open popup under its host at the host's inline size and flips above when the room below is smaller", async () => {
		const width = innerWidth
		const height = innerHeight
		teardown.add(() => page.viewport(width, height))
		await page.viewport(1280, 800)
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const markup = `<input class="form-control" autocomplete="off" aria-label="Port"><div class="dropdown-menu" popover="manual"><div role="listbox" aria-label="Ports">${renderListboxOptions(LISTBOX_PORTS)}</div></div>`
		const fixture = render(
			`<div data-vn-autocomplete style="position:absolute;top:100px;left:200px;width:400px">${markup}</div><div data-vn-autocomplete style="position:absolute;top:300px;left:700px;width:300px">${markup}</div><div style="position:absolute;top:100px;left:650px;width:300px">${markup}</div><div data-vn-combobox style="position:absolute;top:150px;left:1000px;width:250px">${markup}</div>`,
		)
		teardown.add(() => fixture.remove())
		const [first, second, bare, combobox] = Array.from(fixture.children)
		const frames = Array.from(fixture.querySelectorAll<HTMLElement>('[popover]'))
		for (const frame of frames) frame.showPopover()
		const host = requireValue(first).getBoundingClientRect()
		const below = requireValue(frames[0]).getBoundingClientRect()
		expect([below.top, below.left, below.width, below.height]).toEqual([
			host.bottom + 2,
			host.left,
			host.width,
			256,
		])
		expect(readStyle(requireValue(frames[0]), 'overflow-y')).toBe('auto')
		expect(readStyle(requireValue(frames[0]), 'overscroll-behavior-y')).toBe('contain')
		const other = requireValue(second).getBoundingClientRect()
		const anchored = requireValue(frames[1]).getBoundingClientRect()
		expect([anchored.top, anchored.left, anchored.width]).toEqual([
			other.bottom + 2,
			other.left,
			other.width,
		])
		const field = requireValue(combobox).getBoundingClientRect()
		const popup = requireValue(frames[3]).getBoundingClientRect()
		expect([popup.top, popup.left, popup.width, popup.height]).toEqual([
			field.bottom + 2,
			field.left,
			field.width,
			256,
		])
		expect(requireValue(bare).hasAttribute('data-vn-autocomplete')).toBe(false)
		expect(readStyle(requireValue(frames[2]), 'display')).toBe('none')
		requireValue(first).setAttribute('style', 'position:absolute;top:700px;left:200px;width:400px')
		await waitForFrame()
		const lowered = requireValue(first).getBoundingClientRect()
		const flipped = requireValue(frames[0]).getBoundingClientRect()
		expect([flipped.bottom, flipped.left, flipped.height]).toEqual([
			lowered.top - 2,
			lowered.left,
			256,
		])
	})

	it('keeps the popup under its field while the room below holds the list and flips above only when it does not, beside a planted larger-room order', async () => {
		const width = innerWidth
		const height = innerHeight
		teardown.add(() => page.viewport(width, height))
		await page.viewport(1280, 800)
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const sides: string[] = []
		// A field at 434 px has 434 px above it and 328 px below, so an order that takes the larger room
		// opens a two-option list, which needs 82 px, over the field.
		for (const [top, count] of [
			[434, 2],
			[434, 16],
			[200, 2],
			[700, 2],
			[700, 16],
		] as const) {
			const fixture = render(
				`<div data-vn-autocomplete style="position:absolute;top:${top}px;left:200px;width:400px"><input class="form-control" autocomplete="off" aria-label="Port"><div class="dropdown-menu" popover="manual"><div role="listbox" aria-label="Ports">${renderListboxOptions(LISTBOX_PORTS.slice(0, count))}</div></div></div>`,
			)
			try {
				const host = requireValue(fixture.firstElementChild).getBoundingClientRect()
				const frame = requireValue(fixture.querySelector<HTMLElement>('[popover]'))
				frame.showPopover()
				await waitForFrame()
				await waitForFrame()
				const box = frame.getBoundingClientRect()
				sides.push(`${top} ${count} ${box.top >= host.bottom ? 'below' : 'above'}`)
			} finally {
				fixture.remove()
			}
		}
		expect(sides).toEqual([
			'434 2 below',
			'434 16 below',
			'200 2 below',
			'700 2 above',
			'700 16 above',
		])
		// Control: the larger-room order opens the same list over the field.
		const planted = adoptSheet(
			':is([data-vn-autocomplete], [data-vn-combobox]) :popover-open { position-try-fallbacks: flip-block; position-try-order: most-block-size; max-block-size: min(16rem, calc(100% - 0.125rem)) }',
		)
		teardown.add(() => planted.release())
		const fixture = render(
			`<div data-vn-autocomplete style="position:absolute;top:434px;left:200px;width:400px"><input class="form-control" autocomplete="off" aria-label="Port"><div class="dropdown-menu" popover="manual"><div role="listbox" aria-label="Ports">${renderListboxOptions(LISTBOX_PORTS.slice(0, 2))}</div></div></div>`,
		)
		teardown.add(() => fixture.remove())
		const frame = requireValue(fixture.querySelector<HTMLElement>('[popover]'))
		frame.showPopover()
		await waitForFrame()
		await waitForFrame()
		expect(frame.getBoundingClientRect().bottom).toBeLessThanOrEqual(
			requireValue(fixture.firstElementChild).getBoundingClientRect().top,
		)
	})

	it('paints the open popup border over its own surface, so a control under its edge shows through no part of it, beside a stock dropdown menu', () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			`<div data-vn-autocomplete style="position:absolute;top:100px;left:200px;width:400px"><input class="form-control" autocomplete="off" aria-label="Port"><div class="dropdown-menu" popover="manual"><div role="listbox" aria-label="Ports">${renderListboxOptions(LISTBOX_PORTS.slice(0, 2))}</div></div></div><div class="dropdown-menu d-block position-static">Stock</div>`,
		)
		teardown.add(() => fixture.remove())
		const frame = requireValue(fixture.querySelector<HTMLElement>('[popover]'))
		frame.showPopover()
		const stock = requireValue(fixture.querySelector<HTMLElement>('.position-static'))
		// The border is translucent, so what the background does not cover under it shows what lies beneath.
		expect(parseCSSColor(readStyle(frame, 'border-top-color'))?.[3]).toBeLessThan(1)
		expect(readStyle(frame, 'background-clip')).toBe('border-box')
		expect(readStyle(stock, 'background-clip')).toBe('padding-box')
	})

	it('keeps the popup under its field over a 300 px keyboard inset at 390, shrunk to the room there, and moves it above a field with under three rows beneath it', async () => {
		const width = innerWidth
		const height = innerHeight
		teardown.add(() => page.viewport(width, height))
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			`<div data-vn-autocomplete style="position:absolute;top:330px;left:16px;right:16px"><input class="form-control" autocomplete="off" aria-label="To"><div class="dropdown-menu" popover="manual"><div role="listbox" aria-label="Contacts">${renderListboxOptions(LISTBOX_PORTS)}</div></div></div>`,
		)
		teardown.add(() => fixture.remove())
		const host = requireValue(fixture.querySelector<HTMLElement>('[data-vn-autocomplete]'))
		const frame = requireValue(fixture.querySelector<HTMLElement>('[popover]'))
		await page.viewport(390, 844)
		frame.showPopover()
		const field = host.getBoundingClientRect()
		const tall = frame.getBoundingClientRect()
		expect([tall.top, tall.height, tall.width]).toEqual([field.bottom + 2, 256, 358])
		await page.viewport(390, 544)
		await waitForCondition(
			'the popup shrinks to the room over the inset',
			() => frame.getBoundingClientRect().bottom <= 544,
		)
		const under = frame.getBoundingClientRect()
		expect([under.top, under.bottom, under.height]).toEqual([
			field.bottom + 2,
			544,
			544 - field.bottom - 2,
		])
		host.style.setProperty('--vn-listbox-height', '30rem')
		await waitForFrame()
		expect(frame.getBoundingClientRect().height).toBe(under.height)
		expect(frame.scrollHeight).toBeGreaterThan(frame.clientHeight)
		// Let rendering record the side before moving its anchor to where under three rows fit beneath it.
		await waitForFrame()
		host.style.top = '440px'
		await waitForFrame()
		await waitForFrame()
		const over = frame.getBoundingClientRect()
		expect([over.top, over.bottom]).toEqual([0, host.getBoundingClientRect().top - 2])
		frame.hidePopover()
		host.style.top = '200px'
		await waitForFrame()
		frame.showPopover()
		await waitForFrame()
		const moved = host.getBoundingClientRect()
		const room = frame.getBoundingClientRect()
		expect([room.top, room.bottom]).toEqual([moved.bottom + 2, 544])
	})

	it('keeps a popup above a field with under three rows of room beneath it on a short viewport and moves it under the field that scrolls up, beside a list of one option that opens under its field', async () => {
		const width = innerWidth
		const height = innerHeight
		teardown.add(() => page.viewport(width, height))
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		await page.viewport(390, 420)
		const readings: unknown[] = []
		for (const count of [16, 1]) {
			const fixture = render(
				`<div data-vn-autocomplete style="position:absolute;top:240px;left:16px;right:16px"><input class="form-control" autocomplete="off" aria-label="To"><div class="dropdown-menu" popover="manual"><div role="listbox" aria-label="Contacts">${renderListboxOptions(LISTBOX_PORTS.slice(0, count))}</div></div></div>`,
			)
			try {
				const host = requireValue(fixture.querySelector<HTMLElement>('[data-vn-autocomplete]'))
				const frame = requireValue(fixture.querySelector<HTMLElement>('[popover]'))
				const rows = Array.from(frame.querySelectorAll('[role="option"]'))
				frame.showPopover()
				await waitForFrame()
				await waitForFrame()
				const first = frame.getBoundingClientRect().bottom <= host.getBoundingClientRect().top
				host.style.top = '60px'
				await waitForFrame()
				await waitForFrame()
				const field = host.getBoundingClientRect()
				const box = frame.getBoundingClientRect()
				readings.push({
					first,
					below: box.top >= field.bottom,
					whole: rows.filter((row) => row.getBoundingClientRect().bottom <= box.bottom).length,
					natural: frame.scrollHeight === frame.clientHeight,
				})
			} finally {
				fixture.remove()
			}
		}
		expect(readings).toEqual([
			{ first: true, below: true, whole: 5, natural: false },
			{ first: false, below: true, whole: 1, natural: true },
		])
	})

	it('opens the popup under a field wherever three rows fit there on a short viewport, shrinks it to that room, and takes one row on either side as the last resort', async () => {
		const width = innerWidth
		const height = innerHeight
		teardown.add(() => page.viewport(width, height))
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const readings: unknown[] = []
		for (const [view, top] of [
			[420, 200],
			[420, 236],
			[420, 382],
			[300, 130],
			[300, 20],
		] as const) {
			await page.viewport(390, view)
			const fixture = render(
				`<div data-vn-autocomplete style="position:absolute;top:${top}px;left:16px;right:16px"><input class="form-control" autocomplete="off" aria-label="To"><div class="dropdown-menu" popover="manual"><div role="listbox" aria-label="Contacts">${renderListboxOptions(LISTBOX_PORTS.concat(LISTBOX_PORTS))}</div></div></div>`,
			)
			try {
				const host = requireValue(fixture.querySelector<HTMLElement>('[data-vn-autocomplete]'))
				const frame = requireValue(fixture.querySelector<HTMLElement>('[popover]'))
				frame.showPopover()
				await waitForFrame()
				await waitForFrame()
				const field = host.getBoundingClientRect()
				const box = frame.getBoundingClientRect()
				readings.push([
					view,
					top,
					box.top >= field.bottom ? 'under' : 'over',
					box.top >= 0 && box.bottom <= view,
					Math.round(box.height),
				])
			} finally {
				fixture.remove()
			}
		}
		expect(readings).toEqual([
			[420, 200, 'under', true, 180],
			[420, 236, 'under', true, 144],
			[420, 382, 'over', true, 256],
			[300, 130, 'under', true, 130],
			[300, 20, 'under', true, 240],
		])
	})

	it("stands the popup under the field's box with feedback inside the host, over a lone field, an input group, and a hidden input", async () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const feedback = '<div class="invalid-feedback">Choose a listed port.</div>'
		const menu = `<div class="dropdown-menu" popover="manual"><div role="listbox" aria-label="Ports">${renderListboxOptions(LISTBOX_PORTS.slice(0, 2))}</div></div>`
		const input = '<input class="form-control is-invalid" autocomplete="off" aria-label="Port">'
		const fixture = render(
			`<div data-vn-autocomplete data-box="input">${input}${feedback}${menu}</div><div data-vn-combobox data-box=".input-group"><div class="input-group has-validation"><span class="input-group-text">To</span>${input}</div><div class="invalid-feedback d-block">Choose a listed port.</div>${menu}</div><div data-vn-autocomplete data-box=".form-control"><label>Port</label>${input}<input type="hidden" name="port">${menu}</div>`,
		)
		teardown.add(() => fixture.remove())
		const readings: unknown[] = []
		for (const host of fixture.querySelectorAll<HTMLElement>('[data-box]')) {
			const frame = requireValue(host.querySelector<HTMLElement>('[popover]'))
			const box = requireValue(host.querySelector(requireValue(host.dataset.box)))
			frame.showPopover()
			await waitForFrame()
			const field = box.getBoundingClientRect()
			const popup = frame.getBoundingClientRect()
			readings.push([
				Math.round(popup.top - field.bottom),
				Math.round(popup.left - field.left),
				Math.round(popup.width - field.width),
			])
			frame.hidePopover()
		}
		expect(readings).toEqual([
			[2, 0, 0],
			[2, 0, 0],
			[2, 0, 0],
		])
	})

	it('wraps the text of a long option and a long group label, so the popup never scrolls sideways', () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const long = 'Harborline container terminal at the outer north pier of Bremerhaven'
		const fixture = render(
			`<div data-vn-autocomplete style="width:240px"><input class="form-control" autocomplete="off" aria-label="Port"><div class="dropdown-menu" popover="manual"><div role="listbox" aria-label="Ports"><div role="group" aria-label="Terminals"><div class="dropdown-header">${long}</div><div role="option" class="dropdown-item">${long}</div><div role="option" class="dropdown-item">${'Bremerhaven'.repeat(6)}</div></div></div></div></div>`,
		)
		teardown.add(() => fixture.remove())
		const frame = requireValue(fixture.querySelector<HTMLElement>('[popover]'))
		frame.showPopover()
		expect(frame.scrollWidth).toBe(frame.clientWidth)
		const option = requireValue(frame.querySelector('[role="option"]'))
		expect(option.getBoundingClientRect().height).toBeGreaterThan(50)
	})

	it('hides the popup while its host is scrolled out of its scroller', async () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			`<div style="position:absolute;top:100px;left:100px;width:500px;height:200px;overflow:auto"><div data-vn-autocomplete style="margin-top:20px;width:300px"><input class="form-control" autocomplete="off" aria-label="Port"><div class="dropdown-menu" popover="manual"><div role="listbox" aria-label="Ports">${renderListboxOptions(LISTBOX_PORTS.slice(0, 3))}</div></div></div><div style="height:1000px"></div></div>`,
		)
		teardown.add(() => fixture.remove())
		const scroller = requireValue(fixture.firstElementChild)
		const frame = requireValue(fixture.querySelector<HTMLElement>('[popover]'))
		const option = requireValue(frame.querySelector('[role="option"]'))
		frame.showPopover()
		await waitForFrame()
		const shown = option.getBoundingClientRect()
		expect(document.elementFromPoint(shown.x + 10, shown.y + 10)).toBe(option)
		scroller.scrollTop = 120
		await waitForFrame()
		await waitForFrame()
		const hidden = option.getBoundingClientRect()
		expect(hidden.bottom).toBeGreaterThan(0)
		expect(document.elementFromPoint(hidden.x + 10, Math.max(hidden.y, 0) + 5)).not.toBe(option)
		scroller.scrollTop = 0
		await waitForFrame()
		await waitForFrame()
		expect(document.elementFromPoint(shown.x + 10, shown.y + 10)).toBe(option)
	})

	it('gives the margin and the footer of a palette dialog to its rows on a short view as palette.md rules, beside a stock modal', async () => {
		const width = innerWidth
		const height = innerHeight
		teardown.add(() => page.viewport(width, height))
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const markup = `<div class="modal-dialog modal-dialog-scrollable"><div class="modal-content"><div class="modal-header"><input class="form-control" aria-label="Action"></div><div class="modal-body p-0"><div role="listbox" aria-label="Actions">${renderListboxOptions(LISTBOX_PORTS.concat(LISTBOX_PORTS))}</div></div><div class="modal-footer d-flex">Enter runs the action</div></div></div>`
		const fixture = render(
			`<div class="modal d-block" data-vn-palette>${markup}</div><div class="modal d-block">${markup}</div>`,
		)
		teardown.add(() => fixture.remove())
		const [palette, stock] = Array.from(fixture.children).map((host) => ({
			dialog: requireValue(host.querySelector('.modal-dialog')),
			body: requireValue(host.querySelector('.modal-body')),
			footer: requireValue(host.querySelector('.modal-footer')),
		}))
		const views: Readonly<Record<string, number>> = { short: 420, tall: 800 }
		const cases: MatrixCase[] = []
		const stocks: unknown[] = []
		const gains: number[] = []
		for (const [view, size] of Object.entries(views)) {
			await page.viewport(390, size)
			const [own, other] = [requireValue(palette), requireValue(stock)]
			cases.push({
				subject: { view },
				observed: {
					margin: readStyle(own.dialog, 'margin-top') === '0px' ? 'zero' : 'kept',
					footer: own.footer.checkVisibility({ visibilityProperty: true }) ? 'shows' : 'hides',
				},
			})
			stocks.push([
				readStyle(other.dialog, 'margin-top'),
				other.footer.checkVisibility({ visibilityProperty: true }),
			])
			gains.push(
				own.body.getBoundingClientRect().height - other.body.getBoundingClientRect().height,
			)
		}
		const matrix = filterMatrixRows(
			parseMatrix('palette', paletteMatrix),
			(row) => row.section === 'Room',
		)
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
		expect(stocks).toEqual([
			['8px', true],
			['8px', true],
		])
		// The rows take the two margins and the footer, more than one row of touch height.
		expect(gains[0]).toBeGreaterThan(44)
		expect(gains[1]).toBe(0)
	})

	it('ends a palette dialog at --vn-palette-height, and at the end of the view without one', async () => {
		const width = innerWidth
		const height = innerHeight
		teardown.add(() => page.viewport(width, height))
		await page.viewport(390, 800)
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			`<div class="modal d-block" data-vn-palette><div class="modal-dialog modal-dialog-scrollable"><div class="modal-content"><div class="modal-header"><input class="form-control" aria-label="Action"></div><div class="modal-body p-0"><div role="listbox" aria-label="Actions">${renderListboxOptions(LISTBOX_PORTS.concat(LISTBOX_PORTS))}</div></div></div></div></div>`,
		)
		teardown.add(() => fixture.remove())
		const host = requireValue(fixture.querySelector<HTMLElement>('[data-vn-palette]'))
		const content = requireValue(fixture.querySelector('.modal-content'))
		expect([host.getBoundingClientRect().height, content.getBoundingClientRect().bottom]).toEqual([
			800, 792,
		])
		// An 800 px view with a 360 px keyboard over its foot.
		host.style.setProperty('--vn-palette-height', '440px')
		expect([host.getBoundingClientRect().height, content.getBoundingClientRect().bottom]).toEqual([
			440, 432,
		])
	})

	it('gives the button of an open page a 44 px touch target over its label, keeps the label on one line, and leaves the field a third of the row and its own target', async () => {
		const width = innerWidth
		const height = innerHeight
		teardown.add(() => page.viewport(width, height))
		await page.viewport(390, 800)
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const headers = [
			'Status',
			'Choose a status',
			'A parcel with a reference too long for one line of this header',
		].map(
			(label) =>
				`<div class="modal-header gap-2"><svg class="flex-shrink-0" width="16" height="16" aria-hidden="true"></svg><span class="spinner-border spinner-border-sm flex-shrink-0" aria-hidden="true"></span><span class="chip"><span>${label}</span><button type="button" class="btn-close chip-remove" aria-label="Go back"></button></span><input class="form-control form-control-lg border-0 ps-1 pe-0" placeholder="Find a command" aria-label="Status"><button type="button" class="btn-close flex-shrink-0 p-3" aria-label="Close"></button></div>`,
		)
		// The modal class gives the header Bootstrap's padding, and the close button its margin.
		const fixture = render(
			`<div class="modal d-block position-static" data-vn-palette>${headers.join('')}</div>`,
		)
		teardown.add(() => fixture.remove())
		for (const header of fixture.querySelectorAll('.modal-header')) {
			const button = requireValue(header.querySelector('.chip-remove'))
			const input = requireValue(header.querySelector('input'))
			const chip = requireValue(header.querySelector('.chip'))
			const label = requireValue(chip.firstElementChild)
			const row = requireValue(header).getBoundingClientRect()
			// One line of the chip's 16 px text, and a short label whole.
			expect(label.getBoundingClientRect().height).toBeLessThan(28)
			// A label of under 16 characters is never cut.
			expect((label.textContent ?? '').length < 16 && label.scrollWidth > label.clientWidth).toBe(
				false,
			)
			expect(chip.getBoundingClientRect().width).toBeLessThanOrEqual(row.width * 0.47)
			expect(
				requireValue(header.lastElementChild).getBoundingClientRect().right,
			).toBeLessThanOrEqual(row.right)
			const box = button.getBoundingClientRect()
			const end = box.right + 4
			const middle = box.top + box.height / 2
			const target = getComputedStyle(button, '::before')
			expect([target.inlineSize, target.blockSize]).toEqual(['44px', '44px'])
			for (const [left, top] of [
				[end - 1, middle],
				[end - 43, middle],
				[end - 22, middle - 21],
				[end - 22, middle + 21],
			] as const)
				expect(document.elementFromPoint(left, top)).toBe(button)
			const field = input.getBoundingClientRect()
			expect(document.elementFromPoint(field.left + 1, middle)).toBe(input)
			expect(field.width).toBeGreaterThan(requireValue(header).getBoundingClientRect().width / 3)
		}
	})

	it('sizes the label of an open page to its field, its button to the capitals of the label, gives the label the place of the search glyph, and shows the placeholder whole at 360 px', async () => {
		const width = innerWidth
		const height = innerHeight
		teardown.add(() => page.viewport(width, height))
		await page.viewport(360, 740)
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const glyph =
			'<svg class="flex-shrink-0" width="16" height="16" aria-hidden="true"></svg><span class="spinner-border spinner-border-sm flex-shrink-0" aria-hidden="true"></span>'
		const field =
			'<input class="form-control form-control-lg border-0 bg-transparent shadow-none ps-1 pe-0" placeholder="Find a command" aria-label="Find a command"><button type="button" class="btn-close flex-shrink-0 p-3" aria-label="Close"></button>'
		// The dialog of a palette keeps Bootstrap's 8 px margin on each side of a phone, and the modal
		// class gives the header its padding.
		const fixture = render(
			`<div class="modal d-block position-static" data-vn-palette><div class="modal-dialog"><div class="modal-content"><div class="modal-header gap-2">${glyph}<span class="chip"><span>Status</span><button type="button" class="btn-close chip-remove" aria-label="Go back"></button></span>${field}</div></div><div class="modal-content"><div class="modal-header gap-2">${glyph}${field}</div></div></div></div>`,
		)
		teardown.add(() => fixture.remove())
		const [paged, plain] = fixture.querySelectorAll('.modal-header')
		const header = requireValue(paged)
		const chip = requireValue(header.querySelector('.chip'))
		const button = requireValue(header.querySelector('.chip-remove'))
		const input = requireValue(header.querySelector('input'))
		expect(readStyle(chip, 'font-size')).toBe('16px')
		expect(readStyle(input, 'font-size')).toBe('20px')
		expect(chip.getBoundingClientRect().height).toBe(32)
		// The glyph of the button spans 11 px beside capitals of about 11.6 px.
		expect([readStyle(button, 'width'), readStyle(button, 'height')]).toEqual(['11px', '11px'])
		expect(readStyle(requireValue(header.querySelector('svg')), 'display')).toBe('none')
		expect(readStyle(requireValue(requireValue(plain).querySelector('svg')), 'display')).not.toBe(
			'none',
		)
		const context = requireValue(document.createElement('canvas').getContext('2d'))
		context.font = `${readStyle(input, 'font-size')} ${readStyle(input, 'font-family')}`
		const room =
			input.getBoundingClientRect().width -
			Number.parseFloat(readStyle(input, 'padding-left')) -
			Number.parseFloat(readStyle(input, 'padding-right'))
		// Four pixels to spare keep the placeholder whole where a font draws it wider.
		expect(room).toBeGreaterThanOrEqual(context.measureText('Find a command').width + 4)
		expect(readStyle(input, 'text-overflow')).toBe('ellipsis')
		const row = header.getBoundingClientRect()
		const close = requireValue(header.lastElementChild).getBoundingClientRect()
		expect(close.right).toBeLessThanOrEqual(row.right)
		expect([close.width, close.height]).toEqual([48, 48])
		// The close button keeps its place as a page opens.
		expect(requireValue(requireValue(plain).lastElementChild).getBoundingClientRect().left).toBe(
			close.left,
		)
	})

	it('shows the spinner of a palette header in the place of the glyph before it while its host carries data-vn-loading', () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			'<div data-vn-palette><div class="modal-header"><i class="bi bi-search" aria-hidden="true"></i><span class="spinner-border spinner-border-sm" aria-hidden="true"></span><input class="form-control" aria-label="Action"></div></div>',
		)
		teardown.add(() => fixture.remove())
		const host = requireValue(fixture.firstElementChild)
		const parts = Array.from(fixture.querySelectorAll('i, span'))
		const readings = [false, true].map((loading) => {
			host.toggleAttribute('data-vn-loading', loading)
			return parts.map((part) => readStyle(part, 'display') !== 'none')
		})
		expect(readings).toEqual([
			[true, false],
			[false, true],
		])
	})

	it("gives single-line options 44 px at touch widths and Bootstrap's 32 px with a fine pointer from md", async () => {
		const width = innerWidth
		const height = innerHeight
		teardown.add(() => page.viewport(width, height))
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			`<div data-vn-autocomplete><input class="form-control" autocomplete="off" aria-label="Port"><div class="dropdown-menu" popover="manual"><div role="listbox" aria-label="Ports">${renderListboxOptions(LISTBOX_PORTS.slice(0, 2))}<div role="option" class="dropdown-item d-flex">Bremerhaven</div></div></div></div><div class="dropdown-menu d-block position-static"><div role="option" class="dropdown-item">Outside</div></div><div data-vn-palette><div class="dropdown-menu d-block position-static"><div role="listbox" aria-label="Actions"><div role="option" class="dropdown-item">Palette</div></div></div></div><div data-vn-combobox><div class="dropdown-menu d-block position-static"><div role="listbox" aria-label="Ports"><div role="option" class="dropdown-item">Combobox</div></div></div></div>`,
		)
		teardown.add(() => fixture.remove())
		const frame = requireValue(fixture.querySelector<HTMLElement>('[popover]'))
		const [inside, , flexed] = Array.from(frame.querySelectorAll<HTMLElement>('[role="option"]'))
		const outside = requireValue(
			fixture.querySelector<HTMLElement>('.position-static .dropdown-item'),
		)
		const palette = requireValue(
			fixture.querySelector<HTMLElement>('[data-vn-palette] [role="option"]'),
		)
		const combobox = requireValue(
			fixture.querySelector<HTMLElement>('[data-vn-combobox] [role="option"]'),
		)
		frame.showPopover()
		const readings: unknown[] = []
		for (const target of [390, 1280]) {
			await page.viewport(target, 800)
			readings.push([
				target,
				requireValue(inside).getBoundingClientRect().height,
				outside.getBoundingClientRect().height,
				palette.getBoundingClientRect().height,
				readStyle(requireValue(inside), 'cursor'),
				readStyle(requireValue(inside), 'user-select'),
				readStyle(palette, 'cursor'),
				combobox.getBoundingClientRect().height,
				readStyle(combobox, 'user-select'),
			])
		}
		expect(readings).toEqual([
			[390, 44, 32, 44, 'default', 'none', 'default', 44, 'none'],
			[1280, 32, 32, 32, 'default', 'none', 'default', 32, 'none'],
		])
		// The hidden attribute outranks the display utility under gap 30, so a hidden flex option hides.
		requireValue(flexed).hidden = true
		expect(readStyle(requireValue(flexed), 'display')).toBe('none')
		requireValue(inside).hidden = true
		expect(readStyle(requireValue(inside), 'display')).toBe('none')
	})
})

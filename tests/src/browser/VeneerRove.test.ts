import bootstrap from '../../../dist/src/bootstrap/index.css?raw'
import {
	VeneerRegistry,
	createBootstrapPlugins,
	createVeneer,
	createVeneerRovePlugin,
} from '@src/browser'
import { isVeneerError } from '@src/core'
import { attempt } from '@orkestrel/contract'
import { createRecorder, requireValue } from '@orkestrel/test'
import { adoptSheet, pressKeys, render, waitForFrame } from '@orkestrel/test/browser'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { userEvent } from 'vitest/browser'
import { readRove } from '../../setupBrowser.js'

const TOOLBAR = `
	<button type="button" id="rove-before">Before</button>
	<div role="toolbar" aria-label="Manifest" data-vn-rove>
		<button type="button" id="rove-print" aria-pressed="false">Print</button>
		<button type="button" id="rove-share" aria-disabled="true">Share</button>
		<button type="button" id="rove-seal" disabled>Seal</button>
		<a href="#manifest" id="rove-open">Open</a>
		<div class="dropdown-menu"><button type="button" id="rove-inner" class="dropdown-item">Inner</button></div>
		<button type="button" id="rove-send">Send</button>
	</div>
	<button type="button" id="rove-after">After</button>
`

// The File menu holds a submenu, and Lanes stays in the order while it opens nothing.
const BAR = `
	<div class="pb-5">
		<div role="menubar" aria-label="Parcel" class="d-flex" data-vn-rove data-vn-rove-wrap>
			<div class="dropdown" role="none">
				<button type="button" role="menuitem" id="rove-file" class="btn dropdown-toggle" data-bs-toggle="dropdown" aria-haspopup="menu" aria-expanded="false">File</button>
				<ul class="dropdown-menu" role="menu">
					<li role="none"><button type="button" role="menuitem" class="dropdown-item">New</button></li>
					<li role="none" class="dropend">
						<button type="button" role="menuitem" class="dropdown-item dropdown-toggle" data-bs-toggle="dropdown" aria-haspopup="menu" aria-expanded="false">Export</button>
						<ul class="dropdown-menu" role="menu"><li role="none"><button type="button" role="menuitem" class="dropdown-item">CSV</button></li></ul>
					</li>
				</ul>
			</div>
			<div class="dropdown" role="none">
				<button type="button" role="menuitem" id="rove-edit" class="btn dropdown-toggle" data-bs-toggle="dropdown" aria-haspopup="menu" aria-expanded="false">Edit</button>
				<ul class="dropdown-menu" role="menu">
					<li role="none"><button type="button" role="menuitem" class="dropdown-item">Copy</button></li>
					<li role="none"><input id="rove-find" aria-label="Find" value="NL"></li>
				</ul>
			</div>
			<div class="dropdown" role="none">
				<button type="button" role="menuitem" id="rove-lanes" class="btn dropdown-toggle" data-bs-toggle="dropdown" aria-haspopup="menu" aria-expanded="false" aria-disabled="true">Lanes</button>
				<ul class="dropdown-menu" role="menu"><li role="none"><button type="button" role="menuitem" class="dropdown-item">Porto</button></li></ul>
			</div>
		</div>
	</div>
`

const sheets: Array<{ release(): void }> = []

describe('VeneerRove', () => {
	beforeAll(() => {
		sheets.push(adoptSheet(bootstrap))
	})
	afterAll(() => {
		for (const sheet of sheets) sheet.release()
	})

	it('exposes detached snapshots of the item holds that teardown releases', () => {
		const root = render(TOOLBAR)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-rove]'))
		const rove = createVeneerRovePlugin().create(host, new VeneerRegistry(document))
		try {
			const retained = rove.holds
			const [item, hold] = requireValue([...retained][0])
			expect(host.contains(item)).toBe(true)
			const share = requireValue(host.querySelector<HTMLElement>('#rove-share'))
			expect(share.getAttribute('tabindex')).toBe('-1')
			requireValue(retained.get(share)).release()
			expect(share.hasAttribute('tabindex')).toBe(false)
			hold.attributes.acquire(item, 'data-export-proof')
			item.setAttribute('data-export-proof', 'held')
			const cleared = rove.holds
			if (!(cleared instanceof Map)) throw new Error('Expected a map snapshot')
			cleared.clear()
			expect(rove.holds.get(item)).toBe(hold)
			rove.destroy()
			expect([rove.holds.size, retained.get(item)]).toStrictEqual([0, hold])
			expect(item.hasAttribute('data-export-proof')).toBe(false)
		} finally {
			rove.destroy()
			root.remove()
		}
	})

	it('gives the group one Tab stop, keeps it on the last focused item, and restores the markup at teardown', async () => {
		const root = render(TOOLBAR)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-rove]'))
		const authored = host.innerHTML
		const rove = createVeneerRovePlugin().create(host, new VeneerRegistry(document))
		try {
			expect([rove.element, rove.destroyed, rove.current?.id]).toStrictEqual([
				host,
				false,
				'rove-print',
			])
			expect(readRove(host).stops).toStrictEqual(['Print'])
			expect([...rove.holds.keys()].map(({ id }) => id)).toStrictEqual([
				'rove-print',
				'rove-share',
				'rove-open',
				'rove-send',
			])
			// An item that leaves the order, and the content of a menu, keep the tabindex of the page.
			expect(
				[...host.querySelectorAll('[tabindex="-1"]')].map((item) => item.textContent),
			).toStrictEqual(['Share', 'Open', 'Send'])
			requireValue(root.querySelector<HTMLElement>('#rove-before')).focus()
			await pressKeys('{Tab}{Enter} ')
			const print = requireValue(host.querySelector<HTMLElement>('#rove-print'))
			expect([
				document.activeElement,
				print.getAttribute('aria-pressed'),
				print.hasAttribute('class'),
			]).toStrictEqual([print, 'false', false])
			await pressKeys('{ArrowRight}{ArrowRight}')
			expect([readRove(host), rove.current?.id]).toStrictEqual([
				{ focus: 'Open', stops: ['Open'], open: [] },
				'rove-open',
			])
			await pressKeys('{Tab}')
			expect(readRove(host)).toStrictEqual({ focus: 'After', stops: ['Open'], open: [] })
			await pressKeys('{Shift>}{Tab}{/Shift}')
			expect(readRove(host)).toStrictEqual({ focus: 'Open', stops: ['Open'], open: [] })
			rove.destroy()
			expect([rove.destroyed, rove.current, rove.holds.size, host.innerHTML]).toStrictEqual([
				true,
				undefined,
				0,
				authored,
			])
			await pressKeys('{ArrowRight}')
			expect(readRove(host).focus).toBe('Open')
		} finally {
			rove.destroy()
			root.remove()
		}
	})

	it('starts at the item the page gives the Tab stop, and refuses a host without a role', () => {
		const root = render(
			'<div role="toolbar"><button>Print</button><button tabindex="0">Send</button></div><div><button>Print</button></div>',
		)
		const [host, plain] = [...root.querySelectorAll<HTMLElement>('div')]
		const plugin = createVeneerRovePlugin()
		const rove = plugin.create(requireValue(host), new VeneerRegistry(document))
		const refused = attempt(() => plugin.create(requireValue(plain), new VeneerRegistry(document)))
		try {
			expect(rove.current?.textContent).toBe('Send')
			expect(!refused.success && isVeneerError(refused.error) && refused.error.code).toBe(
				'ROVE_ANATOMY',
			)
			expect(plain?.innerHTML).toBe('<button>Print</button>')
		} finally {
			rove.destroy()
			root.remove()
		}
	})

	it.for([
		['in a row that stays at its ends', '', '', 'ArrowRight', 'ArrowLeft', 'ArrowDown', 'Send'],
		['in a row that wraps', 'data-vn-rove-wrap', '', 'ArrowRight', 'ArrowLeft', 'ArrowUp', 'Print'],
		[
			'in a column',
			'aria-orientation="vertical"',
			'',
			'ArrowDown',
			'ArrowUp',
			'ArrowRight',
			'Send',
		],
		['in a right-to-left row', '', 'rtl', 'ArrowLeft', 'ArrowRight', 'ArrowDown', 'Send'],
	] as const)(
		'moves by the keys of its direction, Home, and End %s',
		async ([, attributes, direction, ahead, back, other, end]) => {
			const root = render(TOOLBAR.replace('data-vn-rove>', `data-vn-rove ${attributes}>`))
			root.dir = direction
			const host = requireValue(root.querySelector<HTMLElement>('[data-vn-rove]'))
			const scope = createVeneer(root, { plugins: [createVeneerRovePlugin()] })
			const seen: string[] = []
			try {
				requireValue(host.querySelector<HTMLElement>('#rove-print')).focus()
				for (const key of [ahead, back, 'End', ahead, 'Home']) {
					await pressKeys(`{${key}}`)
					seen.push(readRove(host).focus)
				}
				expect(seen).toStrictEqual(['Share', 'Print', 'Send', end, 'Print'])
				// A key of the other axis, and a key with a modifier, belong to the page.
				await pressKeys(`{${other}}{Control>}{${ahead}}{/Control}`)
				expect(readRove(host).focus).toBe('Print')
			} finally {
				scope.destroy()
				root.remove()
			}
		},
	)

	it('refuses an option of another name or form with ROVE_OPTIONS', () => {
		const host = document.createElement('div')
		host.setAttribute('role', 'toolbar')
		for (const options of [{ wrap: 'yes' }, { wraps: true }])
			expect(
				attempt(() =>
					Reflect.apply(createVeneerRovePlugin, undefined, [options]).create(
						host,
						new VeneerRegistry(document),
					),
				),
			).toMatchObject({ success: false, error: { code: 'ROVE_OPTIONS' } })
		expect(host.outerHTML).toBe('<div role="toolbar"></div>')
	})

	it('measures no item for a key that moves nothing', () => {
		const root = render('<div role="toolbar"><button>Print</button><button>Send</button></div>')
		const host = requireValue(root.querySelector<HTMLElement>('div'))
		const rove = createVeneerRovePlugin().create(host, new VeneerRegistry(document))
		const recorder = createRecorder<readonly []>()
		const send = requireValue(host.querySelector<HTMLElement>('button:last-child'))
		Object.defineProperty(send, 'getClientRects', {
			value: () => {
				recorder.handler()
				return Element.prototype.getClientRects.call(send)
			},
		})
		const print = requireValue(host.querySelector('button'))
		try {
			print.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', bubbles: true }))
			expect(recorder.count).toBe(0)
			print.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
			expect(recorder.count).toBeGreaterThan(0)
		} finally {
			rove.destroy()
			root.remove()
		}
	})

	it('takes in an item that arrives, and hands the Tab stop on when its item leaves', async () => {
		const root = render(TOOLBAR)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-rove]'))
		const send = requireValue(host.querySelector<HTMLButtonElement>('#rove-send'))
		const rove = createVeneerRovePlugin().create(host, new VeneerRegistry(document))
		try {
			send.focus()
			const added = document.createElement('button')
			added.textContent = 'Archive'
			host.append(added)
			await pressKeys('{ArrowRight}')
			expect(readRove(host)).toStrictEqual({ focus: 'Archive', stops: ['Archive'], open: [] })
			added.remove()
			await waitForFrame()
			expect(readRove(host).stops).toStrictEqual(['Print'])
			send.focus()
			send.disabled = true
			await waitForFrame()
			expect([readRove(host).stops, send.hasAttribute('tabindex')]).toStrictEqual([
				['Print'],
				false,
			])
			requireValue(rove.current).classList.add('d-none')
			await waitForFrame()
			expect(readRove(host).stops).toStrictEqual(['Share'])
			// A hidden group keeps its Tab stop for the time it shows again.
			root.classList.add('d-none')
			await waitForFrame()
			root.classList.remove('d-none')
			await waitForFrame()
			expect(readRove(host).stops).toStrictEqual(['Share'])
		} finally {
			rove.destroy()
			root.remove()
		}
	})

	it('leaves a field its own keys and its own Tab stop', async () => {
		const root = render(
			'<div role="toolbar" data-vn-rove><button id="rove-first">Bold</button><input id="rove-text" value="NL-4108"><select id="rove-select"><option>Porto</option><option>Lisbon</option></select><input type="range" id="rove-range" min="0" max="9" value="4"><input type="radio" name="lane" id="rove-north" checked><input type="radio" name="lane" id="rove-south"><input type="checkbox" id="rove-check"></div>',
		)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-rove]'))
		const field = requireValue(host.querySelector<HTMLInputElement>('#rove-text'))
		const select = requireValue(host.querySelector('select'))
		const range = requireValue(host.querySelector<HTMLInputElement>('#rove-range'))
		const south = requireValue(host.querySelector<HTMLInputElement>('#rove-south'))
		const rove = createVeneerRovePlugin().create(host, new VeneerRegistry(document))
		try {
			requireValue(host.querySelector<HTMLElement>('#rove-first')).focus()
			await pressKeys('{ArrowRight}')
			expect([document.activeElement, rove.current?.id]).toStrictEqual([field, 'rove-first'])
			field.setSelectionRange(7, 7)
			await pressKeys('{ArrowLeft}')
			expect([document.activeElement, field.selectionStart]).toStrictEqual([field, 6])
			await pressKeys('{Home}')
			expect([document.activeElement, field.selectionStart]).toStrictEqual([field, 0])
			await pressKeys('{Tab}{End}')
			expect([document.activeElement, select.value]).toStrictEqual([select, 'Lisbon'])
			await pressKeys('{Tab}{ArrowRight}')
			expect([document.activeElement?.id, range.value]).toStrictEqual(['rove-range', '5'])
			await pressKeys('{Tab}{ArrowRight}')
			expect([document.activeElement?.id, south.checked]).toStrictEqual(['rove-south', true])
			expect(
				[...host.children].map((item) => [item.id, item.getAttribute('tabindex')]),
			).toStrictEqual([
				['rove-first', '0'],
				['rove-text', null],
				['rove-select', null],
				['rove-range', null],
				['rove-north', null],
				['rove-south', null],
				['rove-check', '-1'],
			])
		} finally {
			rove.destroy()
			root.remove()
		}
	})

	it('opens the menu of the next item while a menu of the bar is open, from its item and from inside it', async () => {
		const root = render(BAR)
		const host = requireValue(root.querySelector('[role="menubar"]'))
		const scope = createVeneer(root, {
			plugins: [...createBootstrapPlugins(), createVeneerRovePlugin()],
		})
		try {
			requireValue(root.querySelector<HTMLElement>('#rove-file')).focus()
			for (const [keys, focus, stop, open] of [
				['{ArrowRight}', 'Edit', 'Edit', []],
				['{Enter}', 'Edit', 'Edit', ['Edit']],
				['{ArrowLeft}', 'File', 'File', ['File']],
				['{ArrowDown}', 'New', 'File', ['File']],
				['{ArrowRight}', 'Edit', 'Edit', ['Edit']],
				['{Escape}', 'Edit', 'Edit', []],
				['{ArrowDown}', 'Copy', 'Edit', ['Edit']],
				['{Escape}', 'Edit', 'Edit', []],
				[' ', 'Edit', 'Edit', ['Edit']],
				// Lanes opens nothing, so the open menu closes and the focus goes on.
				['{ArrowRight}', 'Lanes', 'Lanes', []],
				['{ArrowRight}', 'File', 'File', []],
			] as const) {
				await pressKeys(keys)
				expect([keys, readRove(host)]).toStrictEqual([keys, { focus, stops: [stop], open }])
			}
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	it('leaves the keys of a submenu and of a field in a menu alone', async () => {
		const root = render(BAR)
		const host = requireValue(root.querySelector('[role="menubar"]'))
		const scope = createVeneer(root, {
			plugins: [...createBootstrapPlugins(), createVeneerRovePlugin()],
		})
		try {
			requireValue(root.querySelector<HTMLElement>('#rove-file')).focus()
			for (const [keys, focus, stop, open] of [
				['{ArrowDown}{ArrowDown}{ArrowRight}', 'CSV', 'File', ['File', 'Export']],
				['{ArrowLeft}', 'Export', 'File', ['File']],
				['{ArrowRight}{ArrowRight}', 'Edit', 'Edit', ['Edit']],
			] as const) {
				await pressKeys(keys)
				expect([keys, readRove(host)]).toStrictEqual([keys, { focus, stops: [stop], open }])
			}
			const field = requireValue(root.querySelector<HTMLInputElement>('#rove-find'))
			field.focus()
			field.setSelectionRange(2, 2)
			await pressKeys('{ArrowLeft}')
			expect([document.activeElement, field.selectionStart, readRove(host).open]).toStrictEqual([
				field,
				1,
				['Edit'],
			])
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	it('follows a mouse to another item while a menu is open, and keeps a menu whose close a page prevents', async () => {
		const root = render(BAR)
		const host = requireValue(root.querySelector('[role="menubar"]'))
		const scope = createVeneer(root, {
			plugins: [...createBootstrapPlugins(), createVeneerRovePlugin()],
		})
		const file = requireValue(root.querySelector<HTMLElement>('#rove-file'))
		const edit = requireValue(root.querySelector<HTMLElement>('#rove-edit'))
		const lanes = requireValue(root.querySelector<HTMLElement>('#rove-lanes'))
		try {
			await userEvent.hover(edit)
			expect(readRove(host).open).toStrictEqual([])
			await userEvent.click(file)
			expect(readRove(host)).toStrictEqual({ focus: 'File', stops: ['File'], open: ['File'] })
			// A finger moves onto an item only with its press, which the Dropdown answers.
			edit.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType: 'touch' }))
			expect(readRove(host).open).toStrictEqual(['File'])
			await userEvent.hover(edit)
			expect(readRove(host)).toStrictEqual({ focus: 'Edit', stops: ['Edit'], open: ['Edit'] })
			await userEvent.hover(lanes)
			expect(readRove(host).open).toStrictEqual(['Edit'])
			edit.addEventListener('hide.bs.dropdown', (event) => event.preventDefault(), { once: true })
			await userEvent.hover(file)
			expect(readRove(host)).toStrictEqual({ focus: 'Edit', stops: ['Edit'], open: ['Edit'] })
			file.addEventListener('show.bs.dropdown', (event) => event.preventDefault(), { once: true })
			await pressKeys('{ArrowLeft}')
			expect(readRove(host)).toStrictEqual({ focus: 'File', stops: ['File'], open: [] })
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	it('keeps the menu that a key opened while another item comes under a mouse at rest', async () => {
		const root = render(BAR)
		const host = requireValue(root.querySelector('[role="menubar"]'))
		const scope = createVeneer(root, {
			plugins: [...createBootstrapPlugins(), createVeneerRovePlugin()],
		})
		const edit = requireValue(root.querySelector<HTMLElement>('#rove-edit'))
		try {
			requireValue(root.querySelector<HTMLElement>('#rove-file')).focus()
			await pressKeys('{ArrowDown}')
			edit.dispatchEvent(new PointerEvent('pointerover', { bubbles: true, pointerType: 'mouse' }))
			expect(readRove(host)).toStrictEqual({ focus: 'New', stops: ['File'], open: ['File'] })
			edit.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType: 'mouse' }))
			expect(readRove(host)).toStrictEqual({ focus: 'Edit', stops: ['Edit'], open: ['Edit'] })
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	it('measures no item of a toolbar for a mouse that crosses it', async () => {
		const root = render(TOOLBAR)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-rove]'))
		const send = requireValue(root.querySelector<HTMLElement>('#rove-send'))
		const rove = createVeneerRovePlugin().create(host, new VeneerRegistry(document))
		const readings = createRecorder<readonly []>()
		// The size observer of the group reports one time at the end of the first frame.
		await waitForFrame()
		await waitForFrame()
		Object.defineProperty(send, 'getClientRects', {
			value: () => {
				readings.handler()
				return Element.prototype.getClientRects.call(send)
			},
		})
		try {
			await userEvent.hover(requireValue(root.querySelector('#rove-open')))
			expect(readings.count).toBe(0)
			requireValue(root.querySelector<HTMLElement>('#rove-print')).focus()
			await pressKeys('{End}')
			expect([readRove(host).focus, readings.count > 0]).toStrictEqual(['Send', true])
		} finally {
			rove.destroy()
			root.remove()
		}
	})

	it('gives each `tabindex` back at teardown and leaves the open menu of a bar open', async () => {
		const root = render(BAR.replace('id="rove-edit"', 'id="rove-edit" tabindex="0"'))
		const host = requireValue(root.querySelector<HTMLElement>('[role="menubar"]'))
		const scope = createVeneer(root, {
			plugins: [...createBootstrapPlugins(), createVeneerRovePlugin()],
		})
		const items = [...host.querySelectorAll('.btn')]
		try {
			const rove = requireValue(
				new VeneerRegistry(document).component(createVeneerRovePlugin(), host),
			)
			await userEvent.click(requireValue(root.querySelector('#rove-file')))
			expect(items.map((item) => item.getAttribute('tabindex'))).toStrictEqual(['0', '-1', '-1'])
			rove.destroy()
			expect(items.map((item) => item.getAttribute('tabindex'))).toStrictEqual([null, '0', null])
			expect(readRove(host).open).toStrictEqual(['File'])
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	it('leaves the open menu of a toolbar where it stands', async () => {
		const root = render(BAR.replace('role="menubar"', 'role="toolbar"'))
		const host = requireValue(root.querySelector('[role="toolbar"]'))
		const scope = createVeneer(root, {
			plugins: [...createBootstrapPlugins(), createVeneerRovePlugin()],
		})
		try {
			await userEvent.click(requireValue(root.querySelector('#rove-file')))
			await pressKeys('{ArrowRight}')
			expect(readRove(host)).toStrictEqual({ focus: 'Edit', stops: ['Edit'], open: ['File'] })
		} finally {
			scope.destroy()
			root.remove()
		}
	})
})

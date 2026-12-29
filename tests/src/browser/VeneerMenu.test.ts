import type { MatrixCase } from '@orkestrel/test'
import bootstrap from '../../../dist/src/bootstrap/index.css?raw'
import matrix from '../../fixtures/matrices/menu.md?raw'
import {
	VeneerMenu,
	VeneerRegistry,
	createBootstrapDropdown,
	createBootstrapDropdownPlugin,
	createBootstrapPlugins,
	createVeneer,
	createVeneerMenuPlugin,
} from '@src/browser'
import { ATTRIBUTE_NAMES } from '@src/core'
import { attempt } from '@orkestrel/contract'
import {
	buildMatrixSubjects,
	createRecorder,
	filterMatrixRows,
	parseMatrix,
	requireValue,
	scanMatrix,
	scanMatrixCases,
	scanMatrixSilent,
} from '@orkestrel/test'
import {
	adoptSheet,
	pressKeys,
	readProtocolNode,
	render,
	sendProtocol,
	waitForFrame,
} from '@orkestrel/test/browser'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { userEvent } from 'vitest/browser'
import {
	MENU_ACTS,
	MENU_ACT_MARKUP,
	MENU_MOVES,
	MENU_PEERS,
	MENU_PEER_MARKUP,
	countCDPListeners,
	readCDPField,
	readEventListeners,
	recordMenuHides,
	requestMenu,
} from '../../setupBrowser.js'

// The Outside button precedes the toggle, so a Tab from it lands on the toggle. Copy link has no
// href, so a press on it takes no focus.
const MARKUP = `<div class="p-4">
	<button type="button" id="menu-outside" class="btn btn-link">Outside</button>
	<div class="dropdown d-inline-block">
		<button type="button" id="menu-toggle" class="btn btn-secondary dropdown-toggle" data-bs-toggle="dropdown" aria-expanded="false" data-vn-menu data-vn-targets="menu-file menu-folder">Actions for report.pdf</button>
		<ul class="dropdown-menu">
			<li><button type="button" id="menu-restore" class="dropdown-item" disabled>Restore</button></li>
			<li><button type="button" id="menu-open" class="dropdown-item">Open</button></li>
			<li><button type="button" id="menu-rename" class="dropdown-item">Rename</button></li>
			<li><a id="menu-copy" class="dropdown-item">Copy link</a></li>
		</ul>
	</div>
	<div id="menu-file" class="card mt-5 p-3" style="width:240px" tabindex="0" aria-label="report.pdf"><button type="button" id="menu-share" class="btn btn-sm btn-link align-self-start">Share</button>report.pdf</div>
	<div id="menu-folder" class="card mt-3 p-3" style="width:240px" tabindex="0">Archive</div>
</div>`

const sheets: Array<{ release(): void }> = []

describe('Menu', () => {
	beforeAll(() => {
		sheets.push(adoptSheet(bootstrap))
	})
	afterAll(() => {
		for (const sheet of sheets) sheet.release()
	})

	it('opens once on a secondary click, the Menu key, and Shift+F10, anchored on its toggle, and stays closed on F10 alone', async () => {
		const root = render(MARKUP)
		const toggle = requireValue(root.querySelector<HTMLElement>('#menu-toggle'))
		const file = requireValue(root.querySelector<HTMLElement>('#menu-file'))
		const folder = requireValue(root.querySelector<HTMLElement>('#menu-folder'))
		const scope = createVeneer(root, {
			plugins: [...createBootstrapPlugins(), createVeneerMenuPlugin()],
		})
		const shows = createRecorder<[Event]>()
		const names = createRecorder<[Event]>()
		const readings = createRecorder<[string, number, boolean, number | null, number | null]>()
		const controller = new AbortController()
		try {
			const menu = requireValue(
				new VeneerRegistry(document).component(createVeneerMenuPlugin(), toggle),
			)
			const list = requireValue(menu.dropdown.menu)
			toggle.addEventListener('show.bs.dropdown', shows.handler, { signal: controller.signal })
			for (const name of ['show', 'shown', 'hide', 'hidden'])
				root.addEventListener(`${name}.bs.dropdown`, names.handler, { signal: controller.signal })
			for (const [input, keys] of [
				['secondary click', undefined],
				['Menu key', '{ContextMenu}'],
				['Shift+F10', '{Shift>}{F10}{/Shift}'],
				['F10 alone', '{F10}'],
			] as const) {
				shows.clear()
				for (const target of keys === undefined ? [folder] : [])
					await userEvent.click(target, { button: 'right' })
				for (const sequence of keys === undefined ? [] : [keys]) {
					file.focus()
					await pressKeys(sequence)
				}
				await waitForFrame()
				const visible = menu.dropdown.isShown()
				const box = list.getBoundingClientRect()
				const anchor = toggle.getBoundingClientRect()
				// Adding zero reads a sub-pixel offset that rounds to -0 as 0.
				readings.handler(
					input,
					shows.count,
					visible,
					visible ? Math.round(box.top - anchor.bottom) + 0 : null,
					visible ? Math.round(box.left - anchor.left) + 0 : null,
				)
				menu.dropdown.hide()
			}
			expect(readings.calls).toEqual([
				['secondary click', 1, true, 2, 0],
				['Menu key', 1, true, 2, 0],
				['Shift+F10', 1, true, 2, 0],
				['F10 alone', 0, false, null, null],
			])
			// Each request sends its four events, and every element they name is the toggle.
			expect(names.calls.map(([{ type }]) => type)).toEqual(
				[1, 2, 3].flatMap(() => [
					'show.bs.dropdown',
					'shown.bs.dropdown',
					'hide.bs.dropdown',
					'hidden.bs.dropdown',
				]),
			)
			expect(
				new Set(
					names.calls.flatMap(([event]) => [
						event.target,
						Reflect.get(event, 'relatedTarget'),
						Reflect.get(event, 'clickEvent') ?? toggle,
					]),
				),
			).toStrictEqual(new Set([toggle]))
		} finally {
			controller.abort()
			scope.destroy()
			root.remove()
		}
	})

	it('opens at the pointer of a secondary click, at the origin of the Menu key, and at its toggle on a press, with the pointer option', async () => {
		const root = render(MARKUP)
		const toggle = requireValue(root.querySelector<HTMLElement>('#menu-toggle'))
		const file = requireValue(root.querySelector<HTMLElement>('#menu-file'))
		const share = requireValue(root.querySelector<HTMLElement>('#menu-share'))
		const folder = requireValue(root.querySelector<HTMLElement>('#menu-folder'))
		toggle.setAttribute('data-vn-detached', '')
		const scope = createVeneer(root, {
			plugins: [...createBootstrapPlugins(), createVeneerMenuPlugin()],
		})
		const children = document.body.childElementCount
		try {
			const menu = requireValue(
				new VeneerRegistry(document).component(createVeneerMenuPlugin(), toggle),
			)
			const list = requireValue(menu.dropdown.menu)
			const requests = createRecorder<[MouseEvent]>()
			folder.addEventListener('contextmenu', requests.handler)
			for (const position of [
				{ x: 60, y: 30 },
				{ x: 150, y: 12 },
			]) {
				await userEvent.click(folder, { button: 'right', position })
				await waitForFrame()
				const box = list.getBoundingClientRect()
				const [request] = requireValue(requests.calls.at(-1))
				expect([
					Math.round(box.left - request.clientX) + 0,
					Math.round(box.top - request.clientY) + 0,
				]).toStrictEqual([0, 2])
				expect(document.activeElement).toBe(toggle)
				expect(document.body.childElementCount).toBe(children + 1)
			}
			// A secondary click inside the open menu leaves it where it stands.
			const before = list.getBoundingClientRect().left
			await userEvent.click(requireValue(root.querySelector('#menu-open')), { button: 'right' })
			expect(list.getBoundingClientRect().left).toBe(before)
			await pressKeys('{Escape}')
			expect(document.activeElement).toBe(folder)
			expect(document.body.childElementCount).toBe(children)
			for (const [seat, origin] of [
				[file, file],
				[share, share],
			] as const) {
				seat.focus()
				await pressKeys('{ContextMenu}')
				await waitForFrame()
				expect(document.activeElement?.id).toBe('menu-open')
				const box = list.getBoundingClientRect()
				const anchor = origin.getBoundingClientRect()
				expect([
					Math.round(box.left - anchor.left) + 0,
					Math.round(box.top - anchor.bottom) + 0,
				]).toStrictEqual([0, 2])
				await pressKeys('{Escape}')
				expect(document.activeElement).toBe(origin)
			}
			await userEvent.click(toggle)
			await waitForFrame()
			expect(
				Math.round(list.getBoundingClientRect().top - toggle.getBoundingClientRect().bottom),
			).toBe(2)
			await userEvent.click(folder, { button: 'right' })
			menu.destroy()
			expect(document.body.childElementCount).toBe(children)
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	it('resolves the pointer option as its default, the plugin option, and the host markup, leaf by leaf beside the targets', async () => {
		const root = render(MARKUP)
		const toggle = requireValue(root.querySelector<HTMLElement>('#menu-toggle'))
		const folder = requireValue(root.querySelector<HTMLElement>('#menu-folder'))
		const readings: boolean[] = []
		try {
			for (const [option, markup] of [
				[undefined, false],
				[true, false],
				[false, true],
			] as const) {
				toggle.toggleAttribute('data-vn-detached', markup)
				const scope = createVeneer(root, {
					plugins: [
						...createBootstrapPlugins(),
						createVeneerMenuPlugin(option === undefined ? {} : { detached: option }),
					],
				})
				const menu = requireValue(
					new VeneerRegistry(document).component(createVeneerMenuPlugin(), toggle),
				)
				await userEvent.click(folder, { button: 'right', position: { x: 60, y: 30 } })
				await waitForFrame()
				readings.push(
					requireValue(menu.dropdown.menu).getBoundingClientRect().top >
						folder.getBoundingClientRect().top,
				)
				scope.destroy()
			}
			expect(readings).toStrictEqual([false, true, true])
		} finally {
			root.remove()
		}
	})

	it('focuses the first enabled item after a keyboard invocation and leaves a pointer invocation on its toggle', async () => {
		const root = render(MARKUP)
		const toggle = requireValue(root.querySelector<HTMLElement>('#menu-toggle'))
		const file = requireValue(root.querySelector<HTMLElement>('#menu-file'))
		const folder = requireValue(root.querySelector<HTMLElement>('#menu-folder'))
		const scope = createVeneer(root, {
			plugins: [...createBootstrapPlugins(), createVeneerMenuPlugin()],
		})
		const readings = createRecorder<[string, string]>()
		try {
			const menu = requireValue(
				new VeneerRegistry(document).component(createVeneerMenuPlugin(), toggle),
			)
			for (const [input, keys] of [
				['Menu key', '{ContextMenu}'],
				['Shift+F10', '{Shift>}{F10}{/Shift}'],
				['secondary click', undefined],
			] as const) {
				for (const target of keys === undefined ? [folder] : [])
					await userEvent.click(target, { button: 'right' })
				for (const sequence of keys === undefined ? [] : [keys]) {
					file.focus()
					await pressKeys(sequence)
				}
				readings.handler(input, document.activeElement?.id ?? '')
				menu.dropdown.hide()
			}
			expect(readings.calls).toEqual([
				['Menu key', 'menu-open'],
				['Shift+F10', 'menu-open'],
				['secondary click', 'menu-toggle'],
			])
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	it("returns focus to the origin on Escape within the toggle's own focus dispatch", async () => {
		const root = render(MARKUP)
		const toggle = requireValue(root.querySelector<HTMLElement>('#menu-toggle'))
		const share = requireValue(root.querySelector<HTMLElement>('#menu-share'))
		const scope = createVeneer(root, {
			plugins: [...createBootstrapPlugins(), createVeneerMenuPlugin()],
		})
		const log = createRecorder<[string]>()
		const controller = new AbortController()
		try {
			const menu = requireValue(
				new VeneerRegistry(document).component(createVeneerMenuPlugin(), toggle),
			)
			// Registered after the engine's own listener, this reads focus as that listener left it.
			toggle.addEventListener(
				'focus',
				() => log.handler(`focus ${document.activeElement?.id ?? ''}`),
				{ signal: controller.signal },
			)
			toggle.addEventListener(
				'hide.bs.dropdown',
				() => queueMicrotask(() => log.handler('microtask')),
				{ signal: controller.signal },
			)
			share.focus()
			await pressKeys('{ContextMenu}')
			expect(document.activeElement?.id).toBe('menu-open')
			log.clear()
			await pressKeys('{Escape}')
			expect(menu.dropdown.isShown()).toBe(false)
			expect(log.calls).toEqual([['focus menu-share'], ['microtask']])
			expect(document.activeElement).toBe(share)
		} finally {
			controller.abort()
			scope.destroy()
			root.remove()
		}
	})

	it('returns focus to the origin after an item activates by Enter and by a click', async () => {
		const root = render(MARKUP)
		const toggle = requireValue(root.querySelector<HTMLElement>('#menu-toggle'))
		const share = requireValue(root.querySelector<HTMLElement>('#menu-share'))
		const folder = requireValue(root.querySelector<HTMLElement>('#menu-folder'))
		const rename = requireValue(root.querySelector<HTMLElement>('#menu-rename'))
		const scope = createVeneer(root, {
			plugins: [...createBootstrapPlugins(), createVeneerMenuPlugin()],
		})
		const readings = createRecorder<[string, boolean, string]>()
		try {
			const menu = requireValue(
				new VeneerRegistry(document).component(createVeneerMenuPlugin(), toggle),
			)
			share.focus()
			await pressKeys('{ContextMenu}')
			await pressKeys('{Enter}')
			readings.handler('Enter', menu.dropdown.isShown(), document.activeElement?.id ?? '')
			share.focus()
			await pressKeys('{ContextMenu}')
			await userEvent.click(rename)
			readings.handler('click', menu.dropdown.isShown(), document.activeElement?.id ?? '')
			// A right press puts the focus on the part, and the open menu on its toggle.
			await userEvent.click(folder, { button: 'right' })
			expect([menu.dropdown.isShown(), document.activeElement]).toStrictEqual([true, toggle])
			await userEvent.click(rename)
			readings.handler('press and click', menu.dropdown.isShown(), document.activeElement?.id ?? '')
			await userEvent.click(folder, { button: 'right' })
			expect([menu.dropdown.isShown(), document.activeElement]).toStrictEqual([true, toggle])
			await pressKeys('{Escape}')
			readings.handler(
				'press and Escape',
				menu.dropdown.isShown(),
				document.activeElement?.id ?? '',
			)
			expect(readings.calls).toEqual([
				['Enter', false, 'menu-share'],
				['click', false, 'menu-share'],
				['press and click', false, 'menu-folder'],
				['press and Escape', false, 'menu-folder'],
			])
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	it('steals no focus on an outside click and keeps a later Tab on its toggle', async () => {
		const root = render(MARKUP)
		const toggle = requireValue(root.querySelector<HTMLElement>('#menu-toggle'))
		const share = requireValue(root.querySelector<HTMLElement>('#menu-share'))
		const outside = requireValue(root.querySelector<HTMLElement>('#menu-outside'))
		const scope = createVeneer(root, {
			plugins: [...createBootstrapPlugins(), createVeneerMenuPlugin()],
		})
		try {
			const menu = requireValue(
				new VeneerRegistry(document).component(createVeneerMenuPlugin(), toggle),
			)
			share.focus()
			await pressKeys('{ContextMenu}')
			expect(menu.dropdown.isShown()).toBe(true)
			await userEvent.click(outside)
			expect(menu.dropdown.isShown()).toBe(false)
			expect(document.activeElement).toBe(outside)
			await pressKeys('{Tab}')
			expect(document.activeElement).toBe(toggle)
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	it('opens no menu on a context request another listener prevented', async () => {
		const root = render(MARKUP)
		const toggle = requireValue(root.querySelector<HTMLElement>('#menu-toggle'))
		const folder = requireValue(root.querySelector<HTMLElement>('#menu-folder'))
		const scope = createVeneer(root, {
			plugins: [...createBootstrapPlugins(), createVeneerMenuPlugin()],
		})
		const stop = new AbortController()
		try {
			const menu = requireValue(
				new VeneerRegistry(document).component(createVeneerMenuPlugin(), toggle),
			)
			window.addEventListener('contextmenu', (event) => event.preventDefault(), {
				capture: true,
				signal: stop.signal,
			})
			await userEvent.click(folder, { button: 'right' })
			expect(menu.dropdown.isShown()).toBe(false)
			stop.abort()
			// Control: the same request with no earlier prevention opens the menu.
			await userEvent.click(folder, { button: 'right' })
			expect(menu.dropdown.isShown()).toBe(true)
		} finally {
			stop.abort()
			scope.destroy()
			root.remove()
		}
	})

	it('leaves the native menu to a disabled toggle', async () => {
		const root = render(MARKUP)
		const toggle = requireValue(root.querySelector<HTMLElement>('#menu-toggle'))
		const folder = requireValue(root.querySelector<HTMLElement>('#menu-folder'))
		const scope = createVeneer(root, {
			plugins: [...createBootstrapPlugins(), createVeneerMenuPlugin()],
		})
		const prevented = createRecorder<[boolean, boolean]>()
		const controller = new AbortController()
		try {
			const menu = requireValue(
				new VeneerRegistry(document).component(createVeneerMenuPlugin(), toggle),
			)
			window.addEventListener(
				'contextmenu',
				(event) => prevented.handler(event.defaultPrevented, menu.dropdown.isShown()),
				{ signal: controller.signal },
			)
			// Control: the enabled toggle takes the request.
			await userEvent.click(folder, { button: 'right' })
			menu.dropdown.hide()
			toggle.setAttribute('disabled', '')
			await userEvent.click(folder, { button: 'right' })
			toggle.removeAttribute('disabled')
			toggle.classList.add('disabled')
			toggle.setAttribute('aria-disabled', 'true')
			await userEvent.click(folder, { button: 'right' })
			expect(prevented.calls).toEqual([
				[true, true],
				[false, false],
				[false, false],
			])
		} finally {
			controller.abort()
			scope.destroy()
			root.remove()
		}
	})

	it('moves no focus and starts no session when a listener prevents its show', async () => {
		const root = render(MARKUP)
		const toggle = requireValue(root.querySelector<HTMLElement>('#menu-toggle'))
		const share = requireValue(root.querySelector<HTMLElement>('#menu-share'))
		const scope = createVeneer(root, {
			plugins: [...createBootstrapPlugins(), createVeneerMenuPlugin()],
		})
		const controller = new AbortController()
		try {
			const menu = requireValue(
				new VeneerRegistry(document).component(createVeneerMenuPlugin(), toggle),
			)
			toggle.addEventListener('show.bs.dropdown', (event) => event.preventDefault(), {
				signal: controller.signal,
			})
			share.focus()
			await pressKeys('{ContextMenu}')
			expect(menu.dropdown.isShown()).toBe(false)
			expect(document.activeElement).toBe(share)
			// A script that focuses the toggle meets no forward, because no session started.
			toggle.focus()
			expect(document.activeElement).toBe(toggle)
		} finally {
			controller.abort()
			scope.destroy()
			root.remove()
		}
	})

	it('removes every listener on destroy', async () => {
		const root = render(MARKUP)
		const toggle = requireValue(root.querySelector<HTMLElement>('#menu-toggle'))
		const file = requireValue(root.querySelector<HTMLElement>('#menu-file'))
		const folder = requireValue(root.querySelector<HTMLElement>('#menu-folder'))
		const types = ['focus', 'show.bs.dropdown', 'hidden.bs.dropdown']
		const windowTypes = ['keydown', 'pointerdown']
		const resolved = await sendProtocol('DOM.resolveNode', {
			nodeId: await readProtocolNode(toggle),
		})
		const hostId = readCDPField(resolved, ['object', 'objectId'])
		if (typeof hostId !== 'string') throw new Error('The toggle resolved to no object')
		const owner = await sendProtocol('Runtime.callFunctionOn', {
			objectId: hostId,
			functionDeclaration: 'function () { return this.ownerDocument.defaultView }',
		})
		const windowId = readCDPField(owner, ['result', 'objectId'])
		if (typeof windowId !== 'string') throw new Error('The window resolved to no object')
		const readings = createRecorder<[string, readonly number[]]>()
		const prevented = createRecorder<[boolean]>()
		const controller = new AbortController()
		const scope = createVeneer(root, { plugins: [createVeneerMenuPlugin()] })
		try {
			const before = [
				...(await readEventListeners(toggle, types)),
				...(await readEventListeners(file, ['contextmenu'])),
				...(await readEventListeners(folder, ['contextmenu'])),
			]
			const windowBefore = await sendProtocol('DOMDebugger.getEventListeners', {
				objectId: windowId,
			})
			readings.handler('booted', [
				...before,
				...windowTypes.map((type) => countCDPListeners(windowBefore, type)),
			])
			scope.destroy()
			const empty = [
				...(await readEventListeners(toggle, types)),
				...(await readEventListeners(file, ['contextmenu'])),
				...(await readEventListeners(folder, ['contextmenu'])),
			]
			const windowEmpty = await sendProtocol('DOMDebugger.getEventListeners', {
				objectId: windowId,
			})
			readings.handler('unbooted', [
				...empty,
				...windowTypes.map((type) => countCDPListeners(windowEmpty, type)),
			])
			const menu = new VeneerMenu(
				toggle,
				new VeneerRegistry(document).context(createVeneerMenuPlugin()),
				new VeneerRegistry(document).context(createBootstrapDropdownPlugin()),
			)
			const during = [
				...(await readEventListeners(toggle, types)),
				...(await readEventListeners(file, ['contextmenu'])),
				...(await readEventListeners(folder, ['contextmenu'])),
			]
			const windowDuring = await sendProtocol('DOMDebugger.getEventListeners', {
				objectId: windowId,
			})
			readings.handler('live', [
				...during,
				...windowTypes.map((type) => countCDPListeners(windowDuring, type)),
			])
			menu.destroy()
			const after = [
				...(await readEventListeners(toggle, types)),
				...(await readEventListeners(file, ['contextmenu'])),
				...(await readEventListeners(folder, ['contextmenu'])),
			]
			const windowAfter = await sendProtocol('DOMDebugger.getEventListeners', {
				objectId: windowId,
			})
			readings.handler('destroyed', [
				...after,
				...windowTypes.map((type) => countCDPListeners(windowAfter, type)),
			])
			window.addEventListener('contextmenu', (event) => prevented.handler(event.defaultPrevented), {
				signal: controller.signal,
			})
			await userEvent.click(folder, { button: 'right' })
			// Each counted type carries exactly one menu listener while a menu is live, and none after.
			const [booted, unbooted, live, destroyed] = readings.calls.map(([, counts]) => counts)
			const base = requireValue(unbooted)
			expect(readings.calls.map(([phase]) => phase)).toEqual([
				'booted',
				'unbooted',
				'live',
				'destroyed',
			])
			expect(booted).toEqual(base.map((count) => count + 1))
			expect(live).toEqual(base.map((count) => count + 1))
			expect(destroyed).toEqual(base)
			expect(menu.destroyed).toBe(true)
			expect(menu.dropdown.isDisposed()).toBe(true)
			expect(prevented.calls).toEqual([[false]])
		} finally {
			controller.abort()
			scope.destroy()
			await sendProtocol('Runtime.releaseObject', { objectId: windowId })
			await sendProtocol('Runtime.releaseObject', { objectId: hostId })
			root.remove()
		}
	})

	it.each([
		{ door: 'its own destroy', display: 'dynamic' },
		{ door: 'its own destroy', display: 'static' },
		{ door: 'its scope', display: 'dynamic' },
		{ door: 'its scope', display: 'static' },
	])(
		'closes the open menu of a Dropdown it constructed with no event on teardown through $door: display=$display',
		async ({ door, display }) => {
			const root = render(MARKUP)
			const toggle = requireValue(root.querySelector<HTMLElement>('#menu-toggle'))
			toggle.setAttribute('data-bs-display', display)
			const scope = createVeneer(root, {
				plugins: [...createBootstrapPlugins(), createVeneerMenuPlugin()],
			})
			const events = createRecorder<[Event]>()
			const controller = new AbortController()
			try {
				const menu = requireValue(
					new VeneerRegistry(document).component(createVeneerMenuPlugin(), toggle),
				)
				const list = requireValue(menu.dropdown.menu)
				menu.dropdown.show()
				await waitForFrame()
				expect(list.classList.contains('show')).toBe(true)
				expect(list.getAttribute('data-bs-popper')).toBe(display === 'static' ? 'static' : null)
				expect(list.hasAttribute('data-popper-placement')).toBe(display === 'dynamic')
				for (const name of ['show', 'shown', 'hide', 'hidden'])
					root.addEventListener(`${name}.bs.dropdown`, events.handler, {
						signal: controller.signal,
					})
				requireValue(
					new Map([
						['its own destroy', () => menu.destroy()],
						['its scope', () => scope.destroy()],
					]).get(door),
				)()
				// A placement correction waits one frame, so a late write would land in this one.
				await waitForFrame()
				expect([menu.destroyed, menu.dropdown.isDisposed()]).toStrictEqual([true, true])
				expect(list.className).toBe('dropdown-menu')
				expect(toggle.className).toBe('btn btn-secondary dropdown-toggle')
				expect(toggle.getAttribute('aria-expanded')).toBe('false')
				expect(list.hasAttribute('data-bs-popper')).toBe(false)
				expect(list.hasAttribute('data-popper-placement')).toBe(false)
				expect([list.style.cssText, toggle.style.cssText]).toEqual(['', ''])
				expect(events.count).toBe(0)
			} finally {
				controller.abort()
				scope.destroy()
				root.remove()
			}
		},
	)

	it('leaves the menu open on destroy while a borrowed or a replacement Dropdown shows it', () => {
		const root = render(MARKUP)
		const toggle = requireValue(root.querySelector<HTMLElement>('#menu-toggle'))
		const registry = new VeneerRegistry(document)
		const menus = registry.context(createVeneerMenuPlugin())
		const dropdowns = registry.context(createBootstrapDropdownPlugin())
		const readings = createRecorder<[string, boolean, boolean, string | null]>()
		try {
			const borrowed = createBootstrapDropdown(toggle)
			const first = new VeneerMenu(toggle, menus, dropdowns)
			first.dropdown.show()
			first.destroy()
			readings.handler(
				'borrowed',
				borrowed.isDisposed(),
				borrowed.isShown(),
				toggle.getAttribute('aria-expanded'),
			)
			borrowed.hide()
			borrowed.dispose()
			const second = new VeneerMenu(toggle, menus, dropdowns)
			second.dropdown.show()
			const replacement = createBootstrapDropdown(toggle, { returnFocus: true })
			expect(second.dropdown.isDisposed()).toBe(true)
			second.destroy()
			readings.handler(
				'replacement',
				replacement.isDisposed(),
				replacement.isShown(),
				toggle.getAttribute('aria-expanded'),
			)
			expect(readings.calls).toEqual([
				['borrowed', false, true, 'true'],
				['replacement', false, true, 'true'],
			])
		} finally {
			registry.component(createVeneerMenuPlugin(), toggle)?.destroy()
			registry.component(createBootstrapDropdownPlugin(), toggle)?.dispose()
			root.remove()
		}
	})

	it('resolves its targets from the default, the plugin option, the host markup, then the constructor option', () => {
		const root = render(MARKUP)
		const toggle = requireValue(root.querySelector<HTMLElement>('#menu-toggle'))
		const file = requireValue(root.querySelector<HTMLElement>('#menu-file'))
		const folder = requireValue(root.querySelector<HTMLElement>('#menu-folder'))
		const name = ATTRIBUTE_NAMES.veneer.menu.targets
		const readings = createRecorder<[string, boolean, boolean]>()
		const registry = new VeneerRegistry(document)
		try {
			for (const [source, markup, plugin] of [
				['default', false, false],
				['plugin option', false, true],
				['host markup over the plugin option', true, true],
			] as const) {
				toggle.removeAttribute(name)
				for (const value of markup ? ['menu-file'] : []) toggle.setAttribute(name, value)
				const scope = createVeneer(root, {
					plugins: [createVeneerMenuPlugin(plugin ? { targets: [folder] } : {})],
				})
				const menu = requireValue(registry.component(createVeneerMenuPlugin(), toggle))
				const opened = [file, folder].map(
					(target) =>
						!target.dispatchEvent(
							new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2 }),
						),
				)
				menu.dropdown.hide()
				scope.destroy()
				readings.handler(source, requireValue(opened[0]), requireValue(opened[1]))
			}
			toggle.setAttribute(name, 'menu-file')
			const menu = new VeneerMenu(
				toggle,
				registry.context(createVeneerMenuPlugin()),
				registry.context(createBootstrapDropdownPlugin()),
				{ targets: [folder] },
			)
			const opened = [file, folder].map(
				(target) =>
					!target.dispatchEvent(
						new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2 }),
					),
			)
			menu.dropdown.hide()
			menu.destroy()
			readings.handler(
				'constructor option over the host markup',
				requireValue(opened[0]),
				requireValue(opened[1]),
			)
			expect(readings.calls).toEqual([
				['default', false, false],
				['plugin option', false, true],
				['host markup over the plugin option', true, false],
				['constructor option over the host markup', false, true],
			])
		} finally {
			root.remove()
		}
	})

	it('moves the session origin when another target invokes the open menu', async () => {
		const root = render(MARKUP)
		const toggle = requireValue(root.querySelector<HTMLElement>('#menu-toggle'))
		const share = requireValue(root.querySelector<HTMLElement>('#menu-share'))
		const folder = requireValue(root.querySelector<HTMLElement>('#menu-folder'))
		const scope = createVeneer(root, {
			plugins: [...createBootstrapPlugins(), createVeneerMenuPlugin()],
		})
		const shows = createRecorder<[Event]>()
		const controller = new AbortController()
		try {
			const menu = requireValue(
				new VeneerRegistry(document).component(createVeneerMenuPlugin(), toggle),
			)
			toggle.addEventListener('show.bs.dropdown', shows.handler, { signal: controller.signal })
			share.focus()
			await pressKeys('{ContextMenu}')
			folder.focus()
			await pressKeys('{ContextMenu}')
			expect(shows.count).toBe(1)
			expect(menu.dropdown.isShown()).toBe(true)
			expect(document.activeElement?.id).toBe('menu-open')
			await pressKeys('{Escape}')
			expect(document.activeElement).toBe(folder)
		} finally {
			controller.abort()
			scope.destroy()
			root.remove()
		}
	})

	it('leaves focus on its toggle when the origin is disconnected or cannot take focus', async () => {
		const root = render(MARKUP)
		const toggle = requireValue(root.querySelector<HTMLElement>('#menu-toggle'))
		const file = requireValue(root.querySelector<HTMLElement>('#menu-file'))
		const share = requireValue(root.querySelector<HTMLElement>('#menu-share'))
		const folder = requireValue(root.querySelector<HTMLElement>('#menu-folder'))
		const scope = createVeneer(root, {
			plugins: [...createBootstrapPlugins(), createVeneerMenuPlugin()],
		})
		const readings = createRecorder<[string, string]>()
		try {
			share.focus()
			await pressKeys('{ContextMenu}')
			share.remove()
			await pressKeys('{Escape}')
			readings.handler('disconnected', document.activeElement?.id ?? '')
			file.focus()
			await pressKeys('{ContextMenu}')
			file.removeAttribute('tabindex')
			await pressKeys('{Escape}')
			readings.handler('unfocusable', document.activeElement?.id ?? '')
			await userEvent.click(folder, { button: 'right' })
			folder.removeAttribute('tabindex')
			await pressKeys('{Escape}')
			readings.handler('unfocusable after a secondary click', document.activeElement?.id ?? '')
			expect(readings.calls).toEqual([
				['disconnected', 'menu-toggle'],
				['unfocusable', 'menu-toggle'],
				['unfocusable after a secondary click', 'menu-toggle'],
			])
			expect(toggle.getAttribute('aria-expanded')).toBe('false')
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	it('returns focus to the origin when Escape closes the menu from its toggle after a secondary click or a Shift+Tab', async () => {
		const root = render(MARKUP)
		const toggle = requireValue(root.querySelector<HTMLElement>('#menu-toggle'))
		const share = requireValue(root.querySelector<HTMLElement>('#menu-share'))
		const folder = requireValue(root.querySelector<HTMLElement>('#menu-folder'))
		const scope = createVeneer(root, {
			plugins: [...createBootstrapPlugins(), createVeneerMenuPlugin()],
		})
		const readings = createRecorder<[string, string, string]>()
		try {
			await userEvent.click(folder, { button: 'right' })
			const opened = document.activeElement?.id ?? ''
			await pressKeys('{Escape}')
			readings.handler('secondary click', opened, document.activeElement?.id ?? '')
			share.focus()
			await pressKeys('{ContextMenu}')
			await pressKeys('{Shift>}{Tab}{/Shift}')
			const back = document.activeElement?.id ?? ''
			await pressKeys('{Escape}')
			readings.handler('Menu key then Shift+Tab', back, document.activeElement?.id ?? '')
			expect(readings.calls).toEqual([
				['secondary click', 'menu-toggle', 'menu-folder'],
				['Menu key then Shift+Tab', 'menu-toggle', 'menu-share'],
			])
			expect(toggle.getAttribute('aria-expanded')).toBe('false')
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	it('keeps focus on its toggle when a click on the toggle closes the open menu, whichever input opened it', async () => {
		const root = render(MARKUP)
		const toggle = requireValue(root.querySelector<HTMLElement>('#menu-toggle'))
		const share = requireValue(root.querySelector<HTMLElement>('#menu-share'))
		const folder = requireValue(root.querySelector<HTMLElement>('#menu-folder'))
		const scope = createVeneer(root, {
			plugins: [...createBootstrapPlugins(), createVeneerMenuPlugin()],
		})
		const readings = createRecorder<[string, boolean, string]>()
		try {
			const menu = requireValue(
				new VeneerRegistry(document).component(createVeneerMenuPlugin(), toggle),
			)
			share.focus()
			await pressKeys('{ContextMenu}')
			await userEvent.click(toggle)
			readings.handler('Menu key', menu.dropdown.isShown(), document.activeElement?.id ?? '')
			await userEvent.click(folder, { button: 'right' })
			await userEvent.click(toggle)
			readings.handler('secondary click', menu.dropdown.isShown(), document.activeElement?.id ?? '')
			expect(readings.calls).toEqual([
				['Menu key', false, 'menu-toggle'],
				['secondary click', false, 'menu-toggle'],
			])
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	it('keeps focus on its toggle through a press on the toggle after an item returned focus to the origin', async () => {
		const root = render(MARKUP)
		const toggle = requireValue(root.querySelector<HTMLElement>('#menu-toggle'))
		const share = requireValue(root.querySelector<HTMLElement>('#menu-share'))
		const scope = createVeneer(root, {
			plugins: [...createBootstrapPlugins(), createVeneerMenuPlugin()],
		})
		const focused = createRecorder<[string]>()
		const controller = new AbortController()
		try {
			const menu = requireValue(
				new VeneerRegistry(document).component(createVeneerMenuPlugin(), toggle),
			)
			share.focus()
			await pressKeys('{ContextMenu}')
			await pressKeys('{Enter}')
			expect(document.activeElement).toBe(share)
			document.addEventListener(
				'focusin',
				(event) => focused.handler(event.target instanceof Element ? event.target.id : ''),
				{ signal: controller.signal },
			)
			await userEvent.click(toggle)
			expect(focused.calls).toEqual([['menu-toggle']])
			expect(menu.dropdown.isShown()).toBe(true)
			expect(document.activeElement).toBe(toggle)
		} finally {
			controller.abort()
			scope.destroy()
			root.remove()
		}
	})

	it('opens without moving focus to an earlier origin when a script shows its Dropdown', async () => {
		const root = render(MARKUP)
		const toggle = requireValue(root.querySelector<HTMLElement>('#menu-toggle'))
		const share = requireValue(root.querySelector<HTMLElement>('#menu-share'))
		const scope = createVeneer(root, {
			plugins: [...createBootstrapPlugins(), createVeneerMenuPlugin()],
		})
		try {
			const menu = requireValue(
				new VeneerRegistry(document).component(createVeneerMenuPlugin(), toggle),
			)
			share.focus()
			await pressKeys('{ContextMenu}')
			await pressKeys('{Enter}')
			expect(document.activeElement).toBe(share)
			menu.dropdown.show()
			expect(menu.dropdown.isShown()).toBe(true)
			expect(document.activeElement).toBe(toggle)
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	it('keeps the session origin when a target that holds its toggle and menu is invoked again from inside the open menu', async () => {
		const root = render(MARKUP)
		const toggle = requireValue(root.querySelector<HTMLElement>('#menu-toggle'))
		const share = requireValue(root.querySelector<HTMLElement>('#menu-share'))
		const rename = requireValue(root.querySelector<HTMLElement>('#menu-rename'))
		toggle.removeAttribute(ATTRIBUTE_NAMES.veneer.menu.targets)
		const scope = createVeneer(root, {
			plugins: [...createBootstrapPlugins(), createVeneerMenuPlugin({ targets: [root] })],
		})
		const shows = createRecorder<[Event]>()
		const readings = createRecorder<[string, number, string]>()
		const controller = new AbortController()
		try {
			toggle.addEventListener('show.bs.dropdown', shows.handler, { signal: controller.signal })
			share.focus()
			await pressKeys('{ContextMenu}')
			await pressKeys('{ContextMenu}')
			await pressKeys('{Escape}')
			readings.handler('Menu key from an item', shows.count, document.activeElement?.id ?? '')
			shows.clear()
			share.focus()
			await pressKeys('{ContextMenu}')
			await userEvent.click(rename, { button: 'right' })
			await pressKeys('{Escape}')
			readings.handler('secondary click on an item', shows.count, document.activeElement?.id ?? '')
			expect(readings.calls).toEqual([
				['Menu key from an item', 1, 'menu-share'],
				['secondary click on an item', 1, 'menu-share'],
			])
		} finally {
			controller.abort()
			scope.destroy()
			root.remove()
		}
	})

	it('returns focus to the origin through a Dropdown built with returnFocus on Escape and on an item that takes no focus', async () => {
		const root = render(MARKUP)
		const toggle = requireValue(root.querySelector<HTMLElement>('#menu-toggle'))
		const share = requireValue(root.querySelector<HTMLElement>('#menu-share'))
		const copy = requireValue(root.querySelector<HTMLElement>('#menu-copy'))
		const dropdown = createBootstrapDropdown(toggle, { returnFocus: true })
		const scope = createVeneer(root, {
			plugins: [...createBootstrapPlugins(), createVeneerMenuPlugin()],
		})
		const readings = createRecorder<[string, string]>()
		try {
			const menu = requireValue(
				new VeneerRegistry(document).component(createVeneerMenuPlugin(), toggle),
			)
			expect(menu.dropdown).toBe(dropdown)
			share.focus()
			await pressKeys('{ContextMenu}')
			await pressKeys('{Escape}')
			readings.handler('Escape', document.activeElement?.id ?? '')
			share.focus()
			await pressKeys('{ContextMenu}')
			await userEvent.click(copy)
			readings.handler('Copy link', document.activeElement?.id ?? '')
			expect(readings.calls).toEqual([
				['Escape', 'menu-share'],
				['Copy link', 'menu-share'],
			])
			expect(dropdown.isShown()).toBe(false)
		} finally {
			scope.destroy()
			dropdown.dispose()
			root.remove()
		}
	})

	it('refuses a toggle without a menu with DROPDOWN_MENU and rolls back the Dropdown it constructed', () => {
		const root = render(
			'<div><button type="button" data-bs-toggle="dropdown" data-vn-menu>Actions</button></div>',
		)
		const toggle = requireValue(root.querySelector<HTMLElement>('button'))
		const registry = new VeneerRegistry(document)
		try {
			expect(
				() =>
					new VeneerMenu(
						toggle,
						registry.context(createVeneerMenuPlugin()),
						registry.context(createBootstrapDropdownPlugin()),
					),
			).toThrow(expect.objectContaining({ code: 'DROPDOWN_MENU' }))
			expect(registry.component(createBootstrapDropdownPlugin(), toggle)).toBeUndefined()
			expect(registry.component(createVeneerMenuPlugin(), toggle)).toBeUndefined()
		} finally {
			root.remove()
		}
	})

	it('refuses an option of another name or form with MENU_OPTIONS before it builds a Dropdown', () => {
		const root = render(MARKUP)
		const toggle = requireValue(root.querySelector<HTMLElement>('#menu-toggle'))
		toggle.removeAttribute('data-vn-targets')
		try {
			for (const options of [{ targets: 'menu-file' }, { detached: 1 }, { pointer: true }])
				expect(
					attempt(() =>
						Reflect.apply(createVeneerMenuPlugin, undefined, [options]).create(
							toggle,
							new VeneerRegistry(document),
						),
					),
				).toMatchObject({ success: false, error: { code: 'MENU_OPTIONS' } })
			expect(
				new VeneerRegistry(document).component(createBootstrapDropdownPlugin(), toggle),
			).toBeUndefined()
		} finally {
			root.remove()
		}
	})

	it('boots on its marker, opens its Dropdown through the scope routes, destroys a Dropdown it constructed, and leaves a borrowed one', async () => {
		const root = render(MARKUP)
		const toggle = requireValue(root.querySelector<HTMLElement>('#menu-toggle'))
		const registry = new VeneerRegistry(document)
		const scope = createVeneer(root, {
			plugins: [...createBootstrapPlugins(), createVeneerMenuPlugin()],
		})
		try {
			const booted = requireValue(registry.component(createVeneerMenuPlugin(), toggle))
			expect(booted).toBeInstanceOf(VeneerMenu)
			expect(registry.component(createBootstrapDropdownPlugin(), toggle)).toBe(booted.dropdown)
			await userEvent.click(toggle)
			expect(booted.dropdown.isShown()).toBe(true)
			booted.dropdown.hide()
			booted.destroy()
			expect(booted.dropdown.isDisposed()).toBe(true)
			expect(registry.component(createBootstrapDropdownPlugin(), toggle)).toBeUndefined()
			const borrowed = createBootstrapDropdown(toggle)
			const menu = new VeneerMenu(
				toggle,
				registry.context(createVeneerMenuPlugin()),
				registry.context(createBootstrapDropdownPlugin()),
			)
			expect(menu.dropdown).toBe(borrowed)
			menu.destroy()
			expect(borrowed.isDisposed()).toBe(false)
			borrowed.dispose()
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	it('closes other shown root menus when a context menu opens and keeps vetoed, enclosing, and manual ones open', async () => {
		const root = render(`<div class="p-4">
			<div class="dropdown d-inline-block">
				<button type="button" id="menu-a-toggle" class="btn btn-secondary dropdown-toggle" data-bs-toggle="dropdown" aria-expanded="false" data-vn-menu data-vn-targets="menu-a-card">Actions A</button>
				<ul class="dropdown-menu">
					<li><button type="button" id="menu-a-open" class="dropdown-item">Open A</button></li>
				</ul>
			</div>
			<div id="menu-a-card" class="card mt-3 p-3" style="width:200px" tabindex="0">Card A</div>
			<div class="dropdown d-inline-block">
				<button type="button" id="menu-b-toggle" class="btn btn-secondary dropdown-toggle" data-bs-toggle="dropdown" aria-expanded="false" data-vn-menu data-vn-detached data-vn-targets="menu-b-card">Actions B</button>
				<ul class="dropdown-menu">
					<li><button type="button" id="menu-b-open" class="dropdown-item">Open B</button></li>
				</ul>
			</div>
			<div id="menu-b-card" class="card mt-3 p-3" style="width:200px" tabindex="0">Card B</div>
			<div class="dropdown d-inline-block">
				<button type="button" id="menu-manual-toggle" class="btn btn-secondary dropdown-toggle" data-bs-toggle="dropdown" data-bs-auto-close="false" aria-expanded="false">Manual</button>
				<ul class="dropdown-menu">
					<li><button type="button" class="dropdown-item">Pin</button></li>
				</ul>
			</div>
			<div class="dropdown d-inline-block">
				<button type="button" id="menu-outer-toggle" class="btn btn-secondary dropdown-toggle" data-bs-toggle="dropdown" aria-expanded="false">Outer</button>
				<div class="dropdown-menu p-2">
					<div id="menu-inner-card" class="p-2" tabindex="0">Inner card</div>
				</div>
			</div>
			<div class="dropdown d-inline-block">
				<button type="button" id="menu-inner-toggle" class="btn btn-secondary dropdown-toggle" data-bs-toggle="dropdown" aria-expanded="false" data-vn-menu data-vn-targets="menu-inner-card">Inner</button>
				<ul class="dropdown-menu">
					<li><button type="button" id="menu-inner-open" class="dropdown-item">Open inner</button></li>
				</ul>
			</div>
		</div>`)
		const toggleA = requireValue(root.querySelector<HTMLElement>('#menu-a-toggle'))
		const cardA = requireValue(root.querySelector<HTMLElement>('#menu-a-card'))
		const toggleB = requireValue(root.querySelector<HTMLElement>('#menu-b-toggle'))
		const cardB = requireValue(root.querySelector<HTMLElement>('#menu-b-card'))
		const toggleManual = requireValue(root.querySelector<HTMLElement>('#menu-manual-toggle'))
		const toggleOuter = requireValue(root.querySelector<HTMLElement>('#menu-outer-toggle'))
		const innerCard = requireValue(root.querySelector<HTMLElement>('#menu-inner-card'))
		const toggleInner = requireValue(root.querySelector<HTMLElement>('#menu-inner-toggle'))
		const scope = createVeneer(root, {
			plugins: [...createBootstrapPlugins(), createVeneerMenuPlugin()],
		})
		const registry = new VeneerRegistry(document)
		const menuA = requireValue(registry.component(createVeneerMenuPlugin(), toggleA))
		const menuB = requireValue(registry.component(createVeneerMenuPlugin(), toggleB))
		const menuInner = requireValue(registry.component(createVeneerMenuPlugin(), toggleInner))
		const manual = createBootstrapDropdown(toggleManual)
		const outer = createBootstrapDropdown(toggleOuter)
		const children = document.body.childElementCount
		const vetoShow = new AbortController()
		const vetoHide = new AbortController()
		try {
			// Secondary click on card B closes menu A and keeps focus on toggle B.
			await userEvent.click(cardA, { button: 'right' })
			expect([menuA.dropdown.isShown(), toggleA.getAttribute('aria-expanded')]).toStrictEqual([
				true,
				'true',
			])
			await userEvent.click(cardB, { button: 'right' })
			expect([
				menuA.dropdown.isShown(),
				toggleA.getAttribute('aria-expanded'),
				menuB.dropdown.isShown(),
				toggleB.getAttribute('aria-expanded'),
				document.activeElement,
			]).toStrictEqual([false, 'false', true, 'true', toggleB])
			expect(document.body.childElementCount).toBe(children + 1)

			// Keyboard request on card A closes detached menu B, lifts its point, and focuses A's item.
			cardA.focus()
			await pressKeys('{ContextMenu}')
			expect([
				menuB.dropdown.isShown(),
				toggleB.getAttribute('aria-expanded'),
				menuA.dropdown.isShown(),
				document.activeElement?.id,
				document.body.childElementCount,
			]).toStrictEqual([false, 'false', true, 'menu-a-open', children])

			// A vetoed show on B leaves A open.
			toggleB.addEventListener('show.bs.dropdown', (event) => event.preventDefault(), {
				signal: vetoShow.signal,
			})
			await userEvent.click(cardB, { button: 'right' })
			expect([menuA.dropdown.isShown(), menuB.dropdown.isShown()]).toStrictEqual([true, false])
			vetoShow.abort()

			// A Dropdown with data-bs-auto-close="false" and one whose hide is vetoed both stay open.
			manual.show()
			toggleA.addEventListener('hide.bs.dropdown', (event) => event.preventDefault(), {
				signal: vetoHide.signal,
			})
			await userEvent.click(cardB, { button: 'right' })
			expect([menuA.dropdown.isShown(), manual.isShown(), menuB.dropdown.isShown()]).toStrictEqual([
				true,
				true,
				true,
			])
			vetoHide.abort()
			menuA.dropdown.hide()
			menuB.dropdown.hide()
			manual.hide()

			// A Dropdown whose menu contains the target stays open while the inner menu opens.
			outer.show()
			await userEvent.click(innerCard, { button: 'right' })
			expect([outer.isShown(), menuInner.dropdown.isShown()]).toStrictEqual([true, true])
		} finally {
			vetoShow.abort()
			vetoHide.abort()
			manual.dispose()
			outer.dispose()
			scope.destroy()
			root.remove()
		}
	})

	it('closes the other menus that a press outside them closes as menu.md rules', () => {
		const parsed = parseMatrix('menu', matrix)
		const rows = filterMatrixRows(parsed, (row) => row.section === 'Other menus')
		const subjects = buildMatrixSubjects({
			input: ['secondary', 'key'],
			verdict: ['allowed', 'vetoed'],
			peer: Object.keys(MENU_PEERS),
		})
		const cases = subjects.map((subject): MatrixCase => {
			const root = render(MENU_PEER_MARKUP)
			const toggle = requireValue(root.querySelector<HTMLElement>('[data-peer]'))
			const host = requireValue(root.querySelector<HTMLElement>('[data-vn-menu]'))
			const card = requireValue(root.querySelector<HTMLElement>('[data-card]'))
			const { options, policy, prepare, alter, press } = requireValue(
				MENU_PEERS[String(subject.peer)],
			)
			prepare?.(root)
			for (const value of policy === undefined ? [] : [policy])
				toggle.setAttribute('data-bs-auto-close', value)
			const peer = createBootstrapDropdown(toggle, options)
			const scope = createVeneer(root, {
				plugins: [...createBootstrapPlugins(), createVeneerMenuPlugin({ targets: [root] })],
			})
			const menu = requireValue(
				new VeneerRegistry(document).component(createVeneerMenuPlugin(), host),
			)
			try {
				peer.show()
				alter?.(root)
				for (const vetoed of subject.verdict === 'vetoed' ? [host] : [])
					vetoed.addEventListener('show.bs.dropdown', (event) => event.preventDefault())
				requestMenu(press?.(root) ?? card, subject.input === 'key' ? -1 : 2)
				expect(menu.dropdown.isShown()).toBe(subject.verdict === 'allowed')
				return { subject, observed: { peers: peer.isShown() ? 'open' : 'closed' } }
			} finally {
				peer.dispose()
				scope.destroy()
				root.remove()
			}
		})
		expect(scanMatrix(parsed)).toStrictEqual([])
		expect(scanMatrixSilent(rows, subjects, 'peers')).toStrictEqual([])
		expect(scanMatrixCases(rows, cases)).toStrictEqual([])
	})

	it('holds its session, its focus, and its point through a handler of another menu as menu.md rules', () => {
		const rows = filterMatrixRows(
			parseMatrix('menu', matrix),
			(row) => row.section === 'Handlers of another menu',
		)
		const subjects = buildMatrixSubjects({
			pointer: [true],
			input: ['secondary', 'key'],
			menu: ['closed'],
			act: Object.keys(MENU_ACTS),
		})
		const cases = subjects.map((subject): MatrixCase => {
			const root = render(MENU_ACT_MARKUP)
			const page = requireValue(root.querySelector<HTMLElement>('[data-page]'))
			const toggle = requireValue(root.querySelector<HTMLElement>('[data-peer]'))
			const host = requireValue(root.querySelector<HTMLElement>('[data-own]'))
			const item = requireValue(root.querySelector<HTMLElement>('[data-item]'))
			const other = requireValue(root.querySelector<HTMLElement>('[data-third]'))
			const card = requireValue(root.querySelector<HTMLElement>('#act-card'))
			const scope = createVeneer(root, {
				plugins: [...createBootstrapPlugins(), createVeneerMenuPlugin()],
			})
			const registry = new VeneerRegistry(document)
			const own = requireValue(registry.component(createVeneerMenuPlugin(), host))
			const third = requireValue(registry.component(createVeneerMenuPlugin(), other))
			const peer = createBootstrapDropdown(toggle)
			const next = createBootstrapDropdown(
				requireValue(root.querySelector<HTMLElement>('[data-next]')),
			)
			const hides = createRecorder<readonly [Event]>()
			const act = requireValue(MENU_ACTS[String(subject.act)])
			try {
				peer.show()
				next.show()
				page.focus()
				toggle.addEventListener('hide.bs.dropdown', hides.handler)
				// A hide call that every hide event repeats never ends, in Bootstrap too.
				toggle.addEventListener(
					'hide.bs.dropdown',
					() =>
						act({
							peer,
							own,
							third,
							card: requireValue(root.querySelector('#act-third')),
						}),
					{ once: subject.act === 'again' },
				)
				requestMenu(card, subject.input === 'key' ? -1 : 2)
				const focused = document.activeElement
				const marked = document.body.querySelector(':scope > span[aria-hidden="true"]') !== null
				const observed = {
					tells: ['never', 'once', 'twice'][hides.count] ?? 'again',
					own: own.dropdown.isShown() ? 'open' : 'closed',
					next: next.isShown() ? 'open' : 'closed',
					rests:
						[
							{ name: 'item', element: item },
							{ name: 'toggle', element: host },
							{ name: 'third', element: other },
						].find(({ element }) => element === focused)?.name ?? 'another',
					mark: marked ? 'kept' : 'gone',
				}
				page.focus()
				host.focus()
				return {
					subject,
					observed: {
						...observed,
						later:
							[
								{ name: 'toggle', element: host },
								{ name: 'origin', element: card },
							].find(({ element }) => element === document.activeElement)?.name ?? 'another',
					},
				}
			} finally {
				peer.dispose()
				next.dispose()
				scope.destroy()
				root.remove()
			}
		})
		for (const key of ['tells', 'own', 'next', 'rests', 'later', 'mark'])
			expect(scanMatrixSilent(rows, subjects, key)).toStrictEqual([])
		expect(scanMatrixCases(rows, cases)).toStrictEqual([])
	})

	it('moves an open menu through a handler of its own hide event as menu.md rules', () => {
		const rows = filterMatrixRows(
			parseMatrix('menu', matrix),
			(row) => row.section === 'Handlers of the menu that moves',
		)
		const subjects = buildMatrixSubjects({
			dropdown: ['constructed', 'borrowed'],
			menu: ['open'],
			act: Object.keys(MENU_MOVES),
		})
		const cases = subjects.map((subject): MatrixCase => {
			const root = render(MENU_ACT_MARKUP)
			const page = requireValue(root.querySelector<HTMLElement>('[data-page]'))
			const host = requireValue(root.querySelector<HTMLElement>('[data-own]'))
			const toggle = requireValue(root.querySelector<HTMLElement>('[data-third]'))
			const card = requireValue(root.querySelector<HTMLElement>('#act-card'))
			const other = requireValue(root.querySelector<HTMLElement>('#act-third'))
			const { own: act, third } = requireValue(MENU_MOVES[String(subject.act)])
			toggle.setAttribute('data-vn-detached', '')
			const lent = (subject.dropdown === 'borrowed' ? [host] : []).map((element) =>
				createBootstrapDropdown(element),
			)
			const scope = createVeneer(root, {
				plugins: [...createBootstrapPlugins(), createVeneerMenuPlugin()],
			})
			const own = requireValue(
				new VeneerRegistry(document).component(createVeneerMenuPlugin(), host),
			)
			try {
				page.focus()
				requestMenu(card, 2)
				expect(own.dropdown.isShown()).toBe(true)
				const hides = recordMenuHides(host, () => act({ own, card, other }))
				recordMenuHides(toggle, () => third?.({ own, card, other }))
				requestMenu(card, 2)
				const points = document.body.querySelectorAll(':scope > span[aria-hidden="true"]').length
				const observed = {
					tells: ['never', 'once', 'twice'][hides.count] ?? 'again',
					own: own.dropdown.isShown() ? 'open' : 'closed',
					mark: ['gone', 'kept'][points] ?? 'many',
				}
				page.focus()
				host.focus()
				return {
					subject,
					observed: {
						...observed,
						later:
							[
								{ name: 'toggle', element: host },
								{ name: 'origin', element: card },
							].find(({ element }) => element === document.activeElement)?.name ?? 'another',
					},
				}
			} finally {
				scope.destroy()
				for (const dropdown of lent) dropdown.dispose()
				root.remove()
				for (const point of document.body.querySelectorAll(':scope > span[aria-hidden="true"]'))
					point.remove()
			}
		})
		for (const key of ['tells', 'own', 'later', 'mark'])
			expect(scanMatrixSilent(rows, subjects, key)).toStrictEqual([])
		expect(scanMatrixCases(rows, cases)).toStrictEqual([])
	})

	it('focuses the first enabled item on the Menu key when its toggle cannot take the focus', async () => {
		const root = render(MARKUP)
		const toggle = requireValue(root.querySelector<HTMLElement>('#menu-toggle'))
		const file = requireValue(root.querySelector<HTMLElement>('#menu-file'))
		const scope = createVeneer(root, {
			plugins: [...createBootstrapPlugins(), createVeneerMenuPlugin()],
		})
		try {
			toggle.style.setProperty('visibility', 'hidden')
			toggle.focus()
			expect(document.activeElement).not.toBe(toggle)
			file.focus()
			await pressKeys('{ContextMenu}')
			expect(document.activeElement?.id).toBe('menu-open')
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	it('closes an open context menu owned by another scope and plugin call on the same page', async () => {
		const root = render(`<div class="p-4">
			<section id="scope-a">
				<div class="dropdown d-inline-block">
					<button type="button" id="scope-a-toggle" class="btn btn-secondary dropdown-toggle" data-bs-toggle="dropdown" aria-expanded="false" data-vn-menu data-vn-targets="scope-a-card">Scope A</button>
					<ul class="dropdown-menu">
						<li><button type="button" id="scope-a-open" class="dropdown-item">Open A</button></li>
					</ul>
				</div>
				<div id="scope-a-card" class="card mt-3 p-3" style="width:200px" tabindex="0">Host A</div>
			</section>
			<section id="scope-b">
				<div class="dropdown d-inline-block">
					<button type="button" id="scope-b-toggle" class="btn btn-secondary dropdown-toggle" data-bs-toggle="dropdown" aria-expanded="false" data-vn-menu data-vn-targets="scope-b-card">Scope B</button>
					<ul class="dropdown-menu">
						<li><button type="button" id="scope-b-open" class="dropdown-item">Open B</button></li>
					</ul>
				</div>
				<div id="scope-b-card" class="card mt-3 p-3" style="width:200px" tabindex="0">Host B</div>
			</section>
		</div>`)
		const hostA = requireValue(root.querySelector<HTMLElement>('#scope-a'))
		const hostB = requireValue(root.querySelector<HTMLElement>('#scope-b'))
		const toggleA = requireValue(root.querySelector<HTMLElement>('#scope-a-toggle'))
		const cardA = requireValue(root.querySelector<HTMLElement>('#scope-a-card'))
		const toggleB = requireValue(root.querySelector<HTMLElement>('#scope-b-toggle'))
		const cardB = requireValue(root.querySelector<HTMLElement>('#scope-b-card'))
		const firstScope = createVeneer(hostA, {
			plugins: [...createBootstrapPlugins(), createVeneerMenuPlugin()],
		})
		const secondScope = createVeneer(hostB, {
			plugins: [...createBootstrapPlugins(), createVeneerMenuPlugin()],
		})
		const registry = new VeneerRegistry(document)
		const menuA = requireValue(registry.component(createVeneerMenuPlugin(), toggleA))
		const menuB = requireValue(registry.component(createVeneerMenuPlugin(), toggleB))
		try {
			await userEvent.click(cardA, { button: 'right' })
			expect(menuA.dropdown.isShown()).toBe(true)
			await userEvent.click(cardB, { button: 'right' })
			expect([
				menuA.dropdown.isShown(),
				toggleA.getAttribute('aria-expanded'),
				menuB.dropdown.isShown(),
				toggleB.getAttribute('aria-expanded'),
				document.activeElement,
			]).toStrictEqual([false, 'false', true, 'true', toggleB])
			cardA.focus()
			await pressKeys('{ContextMenu}')
			expect([
				menuB.dropdown.isShown(),
				menuA.dropdown.isShown(),
				document.activeElement?.id,
			]).toStrictEqual([false, true, 'scope-a-open'])
			await userEvent.click(cardB, { button: 'right' })
			expect([menuA.dropdown.isShown(), menuB.dropdown.isShown()]).toStrictEqual([false, true])
		} finally {
			firstScope.destroy()
			secondScope.destroy()
			root.remove()
		}
	})
})

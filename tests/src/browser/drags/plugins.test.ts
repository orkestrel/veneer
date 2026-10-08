import { createRecorder, requireValue, waitForCondition, waitForDelay } from '@orkestrel/test'
import { createDragEvent, render } from '@orkestrel/test/browser'
import { createDragPlugin, createVeneer, DRAG_EVENTS, Registry } from '@src/browser'
import { cdp, userEvent } from 'vitest/browser'
import { expect, it } from 'vitest'
import {
	countCDPListeners,
	isCDPSender,
	readCDPField,
	DRAG_HOST_CASES,
	readCDPPoint,
	startNativeDrag,
	moveNativeDrag,
	releaseNativeDrag,
	DRAG_COMMAND_CASES,
	DRAG_COMMAND_REFUSALS,
	DRAG_COMMAND_STAGES,
	renderDragCommands,
} from '../../../setupBrowser.js'
import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'

it.each(DRAG_COMMAND_CASES)(
	'command $command moves in DOM order with detail, live text, and retained focus',
	async ({ command, from, to, order }) => {
		const root = renderDragCommands()
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-drag]'))
		const item = requireValue(host.children[from])
		const button = requireValue(item.querySelector<HTMLButtonElement>(`[command="${command}"]`))
		const events = createRecorder<readonly [Event]>()
		const clicks = createRecorder<readonly [MouseEvent]>()
		const blurs = createRecorder<readonly [FocusEvent]>()
		button.addEventListener('click', clicks.handler)
		button.addEventListener('blur', blurs.handler)
		for (const name of Object.values(DRAG_EVENTS)) host.addEventListener(name, events.handler)
		const scope = createVeneer(root, { plugins: [createDragPlugin()] })
		try {
			host.style.cssText =
				'display:flex;flex-direction:row-reverse;direction:rtl;writing-mode:vertical-rl'
			await userEvent.click(requireValue(button.firstElementChild))
			expect(Array.from(host.children, (child) => child.getAttribute('aria-label'))).toEqual(order)
			expect(events.calls.map(([event]) => event.type)).toEqual(Object.values(DRAG_EVENTS))
			expect(events.calls[0]?.[0]).toMatchObject({ detail: { item } })
			expect(events.calls[1]?.[0]).toMatchObject({
				cancelable: true,
				detail: { item, from, to, by: 'command' },
			})
			expect(events.calls[2]?.[0]).toMatchObject({ detail: { item, moved: true } })
			expect(root.querySelector('output')?.value).toBe(`Moved to position ${to + 1} of 4`)
			expect(document.activeElement).toBe(button)
			expect(clicks.calls[0]?.[0].isTrusted).toBe(true)
			expect(blurs.count).toBe(0)
			expect(host.querySelector('[data-vn-dragging], [data-vn-insert]')).toBeNull()
		} finally {
			scope.destroy()
			root.remove()
		}
	},
)

it.each(DRAG_COMMAND_REFUSALS)(
	'command refuses %s without events beside an admitted click',
	async (refusal) => {
		const root = renderDragCommands()
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-drag]'))
		const children = Array.from(host.children)
		const item = requireValue(refusal.startsWith('last') ? children.at(-1) : children[0])
		const button = requireValue(item.querySelector<HTMLButtonElement>('button'))
		const events = createRecorder<readonly [Event]>()
		const clicks = createRecorder<readonly [MouseEvent]>()
		button.addEventListener('click', clicks.handler)
		for (const name of Object.values(DRAG_EVENTS)) host.addEventListener(name, events.handler)
		const scope = createVeneer(root, { plugins: [createDragPlugin()] })
		try {
			button.setAttribute('command', '--next')
			if (refusal === 'first previous') button.setAttribute('command', '--previous')
			if (refusal === 'first first') button.setAttribute('command', '--first')
			if (refusal === 'last last') button.setAttribute('command', '--last')
			if (refusal === 'disabled item') item.setAttribute('aria-disabled', 'true')
			if (refusal === 'unknown command') button.setAttribute('command', '--Next')
			if (refusal === 'outside item') root.append(button)
			if (refusal === 'non-host') {
				root.id = 'command-nonhost'
				button.setAttribute('commandfor', root.id)
			}
			if (refusal === 'missing host') button.setAttribute('commandfor', 'absent-command-host')
			// Deliver the real click so the controller, rather than Playwright, refuses the disabled row.
			await userEvent.click(button, { force: refusal === 'disabled item' })
			expect(clicks.calls[0]?.[0].isTrusted).toBe(true)
			expect(Array.from(host.children)).toEqual(children)
			expect(events.count).toBe(0)
			expect(root.querySelector('output')?.value).toBe('')
			expect(document.activeElement).toBe(button)
			item.removeAttribute('aria-disabled')
			await userEvent.click(requireValue(children[1]?.querySelector('[command="--next"]')))
			expect(host.children[2]).toBe(children[1])
			expect(events.calls[1]?.[0]).toMatchObject({ detail: { by: 'command' } })
		} finally {
			scope.destroy()
			root.remove()
		}
	},
)

it.each(DRAG_COMMAND_STAGES)(
	'command prevention at %s preserves order and button focus',
	async (stage) => {
		const root = renderDragCommands()
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-drag]'))
		const children = Array.from(host.children)
		const button = requireValue(host.querySelector<HTMLButtonElement>('[command="--next"]'))
		const events = createRecorder<readonly [Event]>()
		for (const name of Object.values(DRAG_EVENTS)) host.addEventListener(name, events.handler)
		host.addEventListener(DRAG_EVENTS[stage], (event) => event.preventDefault(), { once: true })
		const scope = createVeneer(root, { plugins: [createDragPlugin()] })
		try {
			await userEvent.click(button)
			expect(Array.from(host.children)).toEqual(children)
			expect(document.activeElement).toBe(button)
			expect(root.querySelector('output')?.value).toBe('')
			expect(events.calls.map(([event]) => event.type)).toEqual(
				stage === 'start' ? [DRAG_EVENTS.start] : Object.values(DRAG_EVENTS),
			)
			expect(events.calls.at(-1)?.[0]).toMatchObject(
				stage === 'start' ? { defaultPrevented: true } : { detail: { moved: false } },
			)
			events.clear()
			await userEvent.click(button)
			expect(host.children[1]).toBe(children[0])
			expect(events.calls[1]?.[0]).toMatchObject({ detail: { by: 'command' } })
		} finally {
			scope.destroy()
			root.remove()
		}
	},
)

it('command host resolution reads the native element reference when available', async () => {
	const root = renderDragCommands()
	document.body.append(root)
	const host = requireValue(root.querySelector<HTMLElement>('[data-vn-drag]'))
	const first = requireValue(host.firstElementChild)
	const button = requireValue(first.querySelector<HTMLButtonElement>('[command="--next"]'))
	const scope = createVeneer(root, { plugins: [createDragPlugin()] })
	const session: unknown = cdp()
	if (!isCDPSender(session)) throw new Error('Missing CDP sender')
	try {
		const available = 'commandForElement' in button
		const browser = await session.send('Browser.getVersion')
		console.info(
			'Command host reading',
			JSON.stringify({
				browser: readCDPField(browser, ['product']),
				commandForElement: available,
				resolution: available ? 'element reference' : 'ownerDocument.getElementById',
				moveBefore: typeof host.moveBefore,
			}),
		)
		if (available) button.commandForElement = host
		expect(button.getAttribute('commandfor')).toBe(available ? '' : 'command-priorities')
		expect(
			available ? button.commandForElement : document.getElementById('command-priorities'),
		).toBe(host)
		await userEvent.click(button)
		expect(host.children[1]).toBe(first)
		expect(document.activeElement).toBe(button)
	} finally {
		scope.destroy()
		root.remove()
	}
})

it.each(DRAG_HOST_CASES)(
	'drops on host $name through native mouse input',
	async ({ y, disabled, order, edge, neighbor }) => {
		const root = render(
			`<div data-vn-drag class="list-group" style="position:fixed;left:20px;top:20px;width:300px;padding:20px;gap:20px"><div class="list-group-item" draggable="true" style="height:60px">First</div><div class="list-group-item${disabled ? ' disabled' : ''}" style="height:60px">Second</div><div class="list-group-item" style="height:60px">Third</div></div>`,
		)
		const sheet = document.createElement('style')
		sheet.textContent = bootstrap
		root.prepend(sheet)
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-drag]'))
		const first = requireValue(host.firstElementChild)
		const adjacent = requireValue(host.children[neighbor])
		const drops = createRecorder<readonly [Event]>()
		const ends = createRecorder<readonly [Event]>()
		host.addEventListener('drop', drops.handler)
		host.addEventListener(DRAG_EVENTS.end, ends.handler)
		const scope = createVeneer(root, { plugins: [createDragPlugin()] })
		const session: unknown = cdp()
		if (!isCDPSender(session)) throw new Error('Missing CDP sender')
		try {
			const bounds = host.getBoundingClientRect()
			expect(document.elementFromPoint(bounds.left + 30, bounds.top + y)).toBe(host)
			await startNativeDrag(session, first)
			await moveNativeDrag(session, host, { x: 30, y })
			await waitForCondition('host drag has an insertion edge', () =>
				adjacent.hasAttribute('data-vn-insert'),
			)
			expect(adjacent.getAttribute('data-vn-insert')).toBe(edge)
			expect(host.hasAttribute('data-vn-over')).toBe(true)
			await session.send('Input.dispatchMouseEvent', {
				type: 'mouseReleased',
				...readCDPPoint(host, { x: 30, y }),
				button: 'left',
				buttons: 0,
				clickCount: 1,
			})
			await waitForCondition('host drop ends the session', () => ends.count === 1)
			expect(drops.calls[0]?.[0].target).toBe(host)
			expect(drops.calls[0]?.[0].isTrusted).toBe(true)
			expect(Array.from(host.children, (child) => child.textContent)).toEqual(order)
			expect(host.hasAttribute('data-vn-over')).toBe(false)
			expect(host.querySelector('[data-vn-insert], [data-vn-dragging]')).toBeNull()
		} finally {
			await releaseNativeDrag(session)
			scope.destroy()
			root.remove()
		}
	},
)

it('writes insertion state only on change and clears over state on native leave and drop', async () => {
	const root = render(
		'<div data-vn-drag style="position:fixed;left:20px;top:20px;width:300px;padding:20px"><div draggable="true" style="height:60px">First</div><div style="height:60px">Second</div><div style="height:60px">Third</div></div><div data-outside style="position:fixed;left:400px;top:20px;width:100px;height:200px">Outside</div>',
	)
	document.body.append(root)
	const host = requireValue(root.querySelector<HTMLElement>('[data-vn-drag]'))
	const first = requireValue(host.firstElementChild)
	const second = requireValue(host.children[1])
	const third = requireValue(host.lastElementChild)
	const outside = requireValue(root.querySelector('[data-outside]'))
	const mutations: MutationRecord[] = []
	const observer = new MutationObserver((records) => mutations.push(...records))
	observer.observe(host, { attributes: true, subtree: true, attributeFilter: ['data-vn-insert'] })
	const scope = createVeneer(root, { plugins: [createDragPlugin()] })
	const session: unknown = cdp()
	if (!isCDPSender(session)) throw new Error('Missing CDP sender')
	try {
		await startNativeDrag(session, first)
		await moveNativeDrag(session, second, { x: 10, y: 50 })
		await waitForCondition(
			'native hover sets the leading edge',
			() => third.getAttribute('data-vn-insert') === 'top',
		)
		expect(host.hasAttribute('data-vn-over')).toBe(true)
		expect(mutations.length).toBeGreaterThan(0)
		mutations.length = 0
		await moveNativeDrag(session, second, { x: 12, y: 52 })
		expect(mutations).toEqual([])
		await moveNativeDrag(session, third, { x: 10, y: 50 })
		expect(third.getAttribute('data-vn-insert')).toBe('bottom')
		expect(mutations.length).toBeGreaterThan(0)
		await moveNativeDrag(session, first, { x: 10, y: 10 })
		expect(host.querySelector('[data-vn-insert]')).toBeNull()
		expect(host.hasAttribute('data-vn-over')).toBe(true)
		await moveNativeDrag(session, outside, { x: 10, y: 10 })
		expect(host.hasAttribute('data-vn-over')).toBe(false)
		await moveNativeDrag(session, third, { x: 10, y: 50 })
		expect(host.hasAttribute('data-vn-over')).toBe(true)
		await session.send('Input.dispatchMouseEvent', {
			type: 'mouseReleased',
			...readCDPPoint(third, { x: 10, y: 50 }),
			button: 'left',
			buttons: 0,
			clickCount: 1,
		})
		expect(host.lastElementChild).toBe(first)
		expect(host.hasAttribute('data-vn-over')).toBe(false)
		expect(host.querySelector('[data-vn-insert]')).toBeNull()
	} finally {
		await releaseNativeDrag(session)
		observer.disconnect()
		scope.destroy()
		root.remove()
	}
})

it('refuses external host input and keeps grab and keyboard routes item-only', () => {
	const root = render('<div data-vn-drag draggable="true" tabindex="0"></div>')
	document.body.append(root)
	const host = requireValue(root.querySelector<HTMLElement>('[data-vn-drag]'))
	const events = createRecorder<readonly [Event]>()
	host.addEventListener(DRAG_EVENTS.start, events.handler)
	const plugin = createDragPlugin()
	const scope = createVeneer(root, { plugins: [plugin] })
	try {
		for (const name of ['dragenter', 'dragover', 'dragleave', 'drop']) {
			const route = requireValue(plugin.routes.find((entry) => entry.event === name))
			expect(host.matches(route.selector)).toBe(true)
			const event = createDragEvent(name)
			host.dispatchEvent(event)
			expect(event.defaultPrevented).toBe(false)
			expect(host.hasAttribute('data-vn-over')).toBe(false)
		}
		for (const name of ['pointerdown', 'dragstart', 'dragend', 'keydown']) {
			const route = requireValue(plugin.routes.find((entry) => entry.event === name))
			expect(host.matches(route.selector)).toBe(false)
		}
		host.dispatchEvent(createDragEvent('dragstart'))
		expect(events.count).toBe(0)
	} finally {
		scope.destroy()
		root.remove()
	}
})

it('accepts a native drop beside an authored SVG child', async () => {
	const root = render(
		'<div data-vn-drag><div draggable="true" style="height:60px">First</div><svg width="200" height="80" aria-label="Diagram"><rect width="200" height="80" /></svg></div>',
	)
	document.body.append(root)
	const host = requireValue(root.querySelector<HTMLElement>('[data-vn-drag]'))
	const first = requireValue(host.firstElementChild)
	const target = requireValue(host.querySelector('rect'))
	const scope = createVeneer(root, { plugins: [createDragPlugin()] })
	try {
		await userEvent.dragAndDrop(first, target, { targetPosition: { x: 10, y: 70 } })
		expect(host.lastElementChild).toBe(first)
		expect(host.nextElementSibling?.textContent).toBe('Moved to position 2 of 2')
	} finally {
		scope.destroy()
		root.remove()
	}
})

it('command and drag listeners require composition and are released on destroy', async () => {
	const root = renderDragCommands()
	document.body.append(root)
	const host = requireValue(root.querySelector<HTMLElement>('[data-vn-drag]'))
	const marker = crypto.randomUUID()
	host.id = marker
	for (const button of host.querySelectorAll('button')) button.setAttribute('commandfor', marker)
	const first = requireValue(host.firstElementChild)
	const button = requireValue(first.querySelector('[command="--next"]'))
	const session: unknown = cdp()
	if (!isCDPSender(session)) throw new Error('Missing CDP sender')
	await session.send('DOM.getDocument', { depth: -1, pierce: true })
	const search = await session.send('DOM.performSearch', {
		query: `[id="${marker}"]`,
		includeUserAgentShadowDOM: true,
	})
	const searchId = readCDPField(search, ['searchId'])
	if (typeof searchId !== 'string') throw new Error('Missing search id')
	const nodes = await session.send('DOM.getSearchResults', { searchId, fromIndex: 0, toIndex: 1 })
	const ids = readCDPField(nodes, ['nodeIds'])
	const nodeId: unknown = Array.isArray(ids) ? ids[0] : undefined
	if (typeof nodeId !== 'number') throw new Error('Missing node id')
	const resolved = await session.send('DOM.resolveNode', { nodeId })
	const hostId = readCDPField(resolved, ['object', 'objectId'])
	if (typeof hostId !== 'string') throw new Error('Missing host object')
	const owner = await session.send('Runtime.callFunctionOn', {
		objectId: hostId,
		functionDeclaration: 'function () { return this.ownerDocument }',
	})
	const objectId = readCDPField(owner, ['result', 'objectId'])
	if (typeof objectId !== 'string') throw new Error('Missing document object')
	const before = await session.send('DOMDebugger.getEventListeners', { objectId })
	const blank = createVeneer(root)
	try {
		const idle = await session.send('DOMDebugger.getEventListeners', { objectId })
		expect(countCDPListeners(idle, 'dragstart')).toBe(countCDPListeners(before, 'dragstart'))
		expect(countCDPListeners(idle, 'click')).toBe(countCDPListeners(before, 'click'))
		expect(root.querySelector('output')).toBeNull()
		expect(new Registry(document).component(createDragPlugin(), host)).toBeUndefined()
		await userEvent.click(button)
		expect(host.firstElementChild).toBe(first)
		blank.destroy()
		const composed = createVeneer(root, { plugins: [createDragPlugin()] })
		try {
			const active = await session.send('DOMDebugger.getEventListeners', { objectId })
			expect(countCDPListeners(active, 'click')).toBe(countCDPListeners(before, 'click') + 1)
			expect(countCDPListeners(active, 'dragstart')).toBe(
				countCDPListeners(before, 'dragstart') + 1,
			)
			expect(root.querySelectorAll('output')).toHaveLength(1)
			await userEvent.click(button)
			expect(host.children[1]).toBe(first)
		} finally {
			composed.destroy()
		}
		const after = await session.send('DOMDebugger.getEventListeners', { objectId })
		expect(countCDPListeners(after, 'dragstart')).toBe(countCDPListeners(before, 'dragstart'))
		expect(countCDPListeners(after, 'click')).toBe(countCDPListeners(before, 'click'))
		await userEvent.click(button)
		expect(host.children[1]).toBe(first)
		expect(root.querySelector('output')).toBeNull()
	} finally {
		blank.destroy()
		await session.send('Runtime.releaseObject', { objectId })
		await session.send('Runtime.releaseObject', { objectId: hostId })
		await session.send('DOM.discardSearchResults', { searchId })
		root.remove()
	}
})

it('refuses external text and files and never exchanges between hosts even with matching group values', async () => {
	const root = render(
		'<div data-vn-drag="shared"><div draggable="true" style="padding:20px">First</div></div><div data-vn-drag="shared"><div style="padding:20px">Second</div></div>',
	)
	document.body.append(root)
	const hosts = root.querySelectorAll<HTMLElement>('[data-vn-drag]')
	const source = requireValue(hosts[0])
	const destination = requireValue(hosts[1])
	const first = requireValue(source.firstElementChild)
	const second = requireValue(destination.firstElementChild)
	const ends = createRecorder<readonly [Event]>()
	source.addEventListener(DRAG_EVENTS.end, ends.handler)
	const scope = createVeneer(root, { plugins: [createDragPlugin()] })
	try {
		const transfer = new DataTransfer()
		transfer.setData('text/plain', 'foreign')
		transfer.items.add(new File(['foreign'], 'foreign.txt'))
		for (const name of ['dragenter', 'dragover', 'drop']) {
			const event = createDragEvent(name, { dataTransfer: transfer })
			second.dispatchEvent(event)
			expect(event.defaultPrevented).toBe(false)
		}
		await userEvent.dragAndDrop(first, second)
		expect(source.firstElementChild).toBe(first)
		expect(destination.firstElementChild).toBe(second)
		expect(ends.count).toBe(1)
	} finally {
		scope.destroy()
		root.remove()
	}
})

it('keeps the indicator across a real nested-child crossing and reads swallowed Escape before native cancellation', async () => {
	const root = render(
		'<div data-vn-drag style="position:fixed;left:20px;top:20px;width:300px"><div draggable="true" tabindex="0" style="height:60px">First</div><div style="height:60px">Middle</div><div style="height:100px"><span style="display:block;height:40px">Nested target</span><span style="display:block;height:60px">Other child</span></div></div>',
	)
	document.body.append(root)
	const host = requireValue(root.querySelector<HTMLElement>('[data-vn-drag]'))
	const first = requireValue(host.querySelector<HTMLElement>('[draggable]'))
	const second = requireValue(host.lastElementChild)
	const nested = requireValue(second.firstElementChild)
	const keys = createRecorder<readonly [KeyboardEvent]>()
	const ends = createRecorder<readonly [Event]>()
	const leaves: Array<{ readonly retained: string | null; readonly related: EventTarget | null }> =
		[]
	const lifetime = new AbortController()
	const trace: unknown[] = []
	for (const name of [
		'pointerdown',
		'dragstart',
		'dragenter',
		'dragover',
		'dragleave',
		'drop',
		'dragend',
	]) {
		host.addEventListener(
			name,
			(event) => {
				trace.push({
					name,
					target: event.target instanceof Element ? event.target.textContent : null,
					prevented: event.defaultPrevented,
					source: first.hasAttribute('data-vn-dragging'),
					insert: second.getAttribute('data-vn-insert'),
					point: event instanceof MouseEvent ? [event.clientX, event.clientY] : [],
				})
			},
			{ signal: lifetime.signal },
		)
	}
	document.addEventListener('keydown', keys.handler, { signal: lifetime.signal })
	host.addEventListener(DRAG_EVENTS.end, ends.handler)
	host.addEventListener('dragleave', (event) => {
		leaves.push({ retained: second.getAttribute('data-vn-insert'), related: event.relatedTarget })
	})
	const scope = createVeneer(root, { plugins: [createDragPlugin()] })
	const session: unknown = cdp()
	if (!isCDPSender(session)) throw new Error('Missing CDP sender')
	const browser = await session.send('Browser.getVersion')
	let escapeEnds = 0
	try {
		await userEvent.click(first)
		await userEvent.keyboard('{Escape}')
		expect(keys.calls.filter(([event]) => event.key === 'Escape')).toHaveLength(1)
		keys.clear()
		const points = [first, second, nested].map((element) => {
			return readCDPPoint(element, { x: 10, y: element === second ? 45 : 10 })
		})
		await startNativeDrag(session, first)
		await moveNativeDrag(session, second, { x: 10, y: 45 })
		await waitForCondition('native drag reaches target', () =>
			second.hasAttribute('data-vn-insert'),
		)
		leaves.length = 0
		await moveNativeDrag(session, nested, { x: 10, y: 10 })
		await waitForCondition('native drag crosses nested child', () =>
			leaves.some((entry) => entry.related === nested),
		)
		expect(
			leaves.filter((entry) => entry.related === nested).map((entry) => entry.retained),
		).toEqual(['top'])
		expect(second.getAttribute('data-vn-insert')).toBe('top')
		await session.send('Input.dispatchKeyEvent', {
			type: 'rawKeyDown',
			key: 'Escape',
			code: 'Escape',
			windowsVirtualKeyCode: 27,
		})
		await session.send('Input.dispatchKeyEvent', {
			type: 'keyUp',
			key: 'Escape',
			code: 'Escape',
			windowsVirtualKeyCode: 27,
		})
		await waitForDelay(100)
		escapeEnds = ends.count
		expect(keys.calls.filter(([event]) => event.key === 'Escape')).toHaveLength(0)
		expect(escapeEnds).toBe(0)
		await session.send('Input.dispatchDragEvent', {
			type: 'dragCancel',
			...requireValue(points[2]),
			data: { items: [], dragOperationsMask: 65535 },
		})
		await waitForCondition('native cancellation ends the drag', () => ends.count === 1)
		expect(host.firstElementChild).toBe(first)
		expect(ends.calls[0]?.[0]).toMatchObject({ detail: { item: first, moved: false } })
		expect(second.hasAttribute('data-vn-insert')).toBe(false)
	} finally {
		await releaseNativeDrag(session)
		console.info(
			'Native drag Escape reading',
			JSON.stringify({
				browser: readCDPField(browser, ['product']),
				trace,
				escapeKeys: keys.calls.filter(([event]) => event.key === 'Escape').length,
				escapeEnds,
				ends: ends.count,
			}),
		)
		lifetime.abort()
		scope.destroy()
		root.remove()
	}
})

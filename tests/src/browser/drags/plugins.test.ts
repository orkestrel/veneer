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
} from '../../../setupBrowser.js'
import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'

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

it('adds no native listeners or output without composition and releases composed listeners', async () => {
	const root = render(
		'<div data-vn-drag><div draggable="true" tabindex="0">First</div><div>Second</div></div>',
	)
	document.body.append(root)
	const host = requireValue(root.querySelector<HTMLElement>('[data-vn-drag]'))
	const marker = crypto.randomUUID()
	host.id = marker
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
		expect(root.querySelector('output')).toBeNull()
		expect(new Registry(document).component(createDragPlugin(), host)).toBeUndefined()
		blank.destroy()
		const composed = createVeneer(root, { plugins: [createDragPlugin()] })
		try {
			const active = await session.send('DOMDebugger.getEventListeners', { objectId })
			expect(countCDPListeners(active, 'dragstart')).toBe(
				countCDPListeners(before, 'dragstart') + 1,
			)
			expect(root.querySelectorAll('output')).toHaveLength(1)
		} finally {
			composed.destroy()
		}
		const after = await session.send('DOMDebugger.getEventListeners', { objectId })
		expect(countCDPListeners(after, 'dragstart')).toBe(countCDPListeners(before, 'dragstart'))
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

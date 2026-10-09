import { createRecorder, requireValue, waitForCondition, waitForDelay } from '@orkestrel/test'
import { createDragEvent, render } from '@orkestrel/test/browser'
import {
	createDrag,
	createDragPlugin,
	createVeneer,
	DRAG_EVENTS,
	DRAG_SLOP,
	Registry,
} from '@src/browser'
import { cdp, userEvent } from 'vitest/browser'
import { expect, it } from 'vitest'
import {
	countCDPListeners,
	DRAG_POINTER_ENDINGS,
	readDragListeners,
	renderTouchList,
	sendTouch,
	releaseTouch,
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
	DRAG_GROUP_REFUSALS,
	DRAG_TRANSFER_AXES,
	readDragNames,
	renderDragGroup,
	renderTouchGroup,
	startTouchDrag,
	moveTouchDrag,
} from '../../../setupBrowser.js'

it('refuses a touch drop on a host of another group', async () => {
	const { root, source, target, item, grip } = renderTouchGroup(['parcels', 'orders'])
	document.body.append(root)
	const moves = createRecorder<readonly [Event]>()
	const ends = createRecorder<readonly [Event]>()
	root.addEventListener(DRAG_EVENTS.move, moves.handler)
	root.addEventListener(DRAG_EVENTS.end, ends.handler)
	const scope = createVeneer(root, { plugins: [createDragPlugin()] })
	const session: unknown = cdp()
	if (!isCDPSender(session)) throw new Error('Missing CDP sender')
	try {
		await startTouchDrag(session, grip)
		await moveTouchDrag(session, target, { x: 120, y: 30 })
		expect(target.hasAttribute('data-vn-over')).toBe(false)
		await sendTouch(session, 'touchEnd')
		expect(item.parentElement).toBe(source)
		expect(moves.calls).toEqual([])
		expect(ends.calls[0]?.[0]).toMatchObject({ detail: { item, moved: false } })
	} finally {
		await releaseTouch(session)
		scope.destroy()
		root.remove()
	}
})

it('refuses a touch drop on an element covering a group host', async () => {
	const { root, source, target, item, grip } = renderTouchGroup()
	const cover = document.createElement('div')
	cover.style.cssText = 'position:fixed;top:200px;left:20px;width:300px;height:80px;z-index:1'
	root.append(cover)
	document.body.append(root)
	const moves = createRecorder<readonly [Event]>()
	const ends = createRecorder<readonly [Event]>()
	root.addEventListener(DRAG_EVENTS.move, moves.handler)
	root.addEventListener(DRAG_EVENTS.end, ends.handler)
	const scope = createVeneer(root, { plugins: [createDragPlugin()] })
	const session: unknown = cdp()
	if (!isCDPSender(session)) throw new Error('Missing CDP sender')
	try {
		await startTouchDrag(session, grip)
		expect(document.elementFromPoint(140, 230)).toBe(cover)
		await moveTouchDrag(session, cover, { x: 120, y: 30 })
		expect(target.hasAttribute('data-vn-over')).toBe(false)
		await sendTouch(session, 'touchEnd')
		expect(item.parentElement).toBe(source)
		expect(moves.calls).toEqual([])
		expect(ends.calls[0]?.[0]).toMatchObject({ detail: { item, moved: false } })
	} finally {
		await releaseTouch(session)
		scope.destroy()
		root.remove()
	}
})

it('refuses a touch drop on a group host nested inside the moved item', async () => {
	const { root, source, target, item, grip } = renderTouchGroup()
	target.style.top = '400px'
	item.append(target)
	document.body.append(root)
	const moves = createRecorder<readonly [Event]>()
	const ends = createRecorder<readonly [Event]>()
	root.addEventListener(DRAG_EVENTS.move, moves.handler)
	root.addEventListener(DRAG_EVENTS.end, ends.handler)
	const scope = createVeneer(root, { plugins: [createDragPlugin()] })
	const session: unknown = cdp()
	if (!isCDPSender(session)) throw new Error('Missing CDP sender')
	try {
		await startTouchDrag(session, grip)
		await moveTouchDrag(session, target, { x: 120, y: 30 })
		expect(target.hasAttribute('data-vn-over')).toBe(false)
		await sendTouch(session, 'touchEnd')
		expect(ends.calls[0]?.[0]).toMatchObject({ detail: { item, moved: false } })
		expect(source.firstElementChild).toBe(item)
		expect(moves.calls).toEqual([])
	} finally {
		await releaseTouch(session)
		scope.destroy()
		root.remove()
	}
})

it('refuses a touch drop on a host of another group nested in a sibling item', async () => {
	const { root, source, target, item, grip } = renderTouchGroup(['parcels', 'orders'])
	target.style.top = '400px'
	requireValue(source.lastElementChild).append(target)
	document.body.append(root)
	const moves = createRecorder<readonly [Event]>()
	const ends = createRecorder<readonly [Event]>()
	root.addEventListener(DRAG_EVENTS.move, moves.handler)
	root.addEventListener(DRAG_EVENTS.end, ends.handler)
	const scope = createVeneer(root, { plugins: [createDragPlugin()] })
	const session: unknown = cdp()
	if (!isCDPSender(session)) throw new Error('Missing CDP sender')
	try {
		await startTouchDrag(session, grip)
		await moveTouchDrag(session, target, { x: 120, y: 30 })
		expect(target.hasAttribute('data-vn-over')).toBe(false)
		await sendTouch(session, 'touchEnd')
		expect(ends.calls[0]?.[0]).toMatchObject({ detail: { item, moved: false } })
		expect(source.firstElementChild).toBe(item)
		expect(moves.calls).toEqual([])
	} finally {
		await releaseTouch(session)
		scope.destroy()
		root.remove()
	}
})
import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'

it.each(DRAG_POINTER_ENDINGS)(
	'adds four document pointer listeners for a touch session and removes them when it ends by %s',
	async (ending) => {
		const root = renderTouchList()
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-drag]'))
		const first = requireValue(host.firstElementChild)
		const grip = requireValue(first.querySelector('button'))
		const scope = createVeneer(root, { plugins: [createDragPlugin()] })
		const drag = createDrag(host)
		const session: unknown = cdp()
		if (!isCDPSender(session)) throw new Error('Missing CDP sender')
		try {
			const before = await readDragListeners(host)
			await session.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 })
			await sendTouch(session, 'touchStart', grip)
			expect(await readDragListeners(host)).toEqual(before.map((count) => count + 1))
			await sendTouch(session, 'touchMove', grip, { x: 20, y: 20 + DRAG_SLOP + 1 })
			await waitForCondition('the touch session starts', () =>
				first.hasAttribute('data-vn-dragging'),
			)
			if (ending === 'release') await sendTouch(session, 'touchEnd')
			else if (ending === 'Escape') await userEvent.keyboard('{Escape}')
			else drag.destroy()
			expect(await readDragListeners(host)).toEqual(before)
		} finally {
			await releaseTouch(session)
			drag.destroy()
			scope.destroy()
			root.remove()
		}
	},
)

it.each(DRAG_GROUP_REFUSALS)(
	'refuses the crossing keys and the transfer commands between hosts with $name',
	async ({ values }) => {
		const root = renderDragGroup(values)
		document.body.append(root)
		const source = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
		const destination = requireValue(root.querySelector<HTMLElement>('#loading-dock'))
		const item = requireValue(source.firstElementChild)
		const children = [...source.children, ...destination.children]
		const events = createRecorder<readonly [Event]>()
		const keys = createRecorder<readonly [KeyboardEvent]>()
		for (const name of Object.values(DRAG_EVENTS)) root.addEventListener(name, events.handler)
		root.addEventListener('keydown', keys.handler)
		const scope = createVeneer(root, { plugins: [createDragPlugin()] })
		try {
			await userEvent.click(requireValue(item.querySelector('[draggable]')))
			await userEvent.keyboard('{Alt>}{ArrowRight}{/Alt}')
			await userEvent.click(requireValue(item.querySelector('[command="--forward"]')))
			expect([...source.children, ...destination.children]).toEqual(children)
			expect(events.count).toBe(0)
			expect(source.nextElementSibling?.textContent).toBe('')
			expect(destination.nextElementSibling?.textContent).toBe('')
			const crossing = requireValue(keys.calls.find(([event]) => event.key === 'ArrowRight'))[0]
			expect(crossing.defaultPrevented).toBe(false)
		} finally {
			scope.destroy()
			root.remove()
		}
	},
)

it('skips a group host nested inside the moved item for crossing keys, --forward, and a native drop', async () => {
	const root = renderDragGroup()
	document.body.append(root)
	const source = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
	const after = requireValue(root.querySelector<HTMLElement>('#loading-dock'))
	const item = requireValue(source.firstElementChild)
	const grip = requireValue(item.querySelector('[draggable]'))
	const inner = document.createElement('ul')
	inner.id = 'inner'
	inner.setAttribute('data-vn-drag', 'parcels')
	inner.style.cssText =
		'position:fixed;top:400px;left:20px;width:300px;height:60px;margin:0;padding:0'
	inner.innerHTML = '<li style="height:60px">Nested parcel</li>'
	item.append(inner)
	const moves = createRecorder<readonly [Event]>()
	const ends = createRecorder<readonly [Event]>()
	const errors = createRecorder<readonly [unknown]>()
	const overs = createRecorder<readonly [DragEvent]>()
	root.addEventListener(DRAG_EVENTS.move, moves.handler)
	root.addEventListener(DRAG_EVENTS.end, ends.handler)
	inner.addEventListener('dragover', overs.handler)
	const reporting = new AbortController()
	window.addEventListener(
		'error',
		(event) => {
			errors.handler(event.error)
			event.preventDefault()
		},
		{ signal: reporting.signal },
	)
	const scope = createVeneer(root, { plugins: [createDragPlugin()] })
	const session: unknown = cdp()
	if (!isCDPSender(session)) throw new Error('Missing CDP sender')
	try {
		await userEvent.click(grip)
		await userEvent.keyboard('{Alt>}{ArrowRight}{/Alt}')
		expect.soft(moves.calls.map(([event]) => event.target)).toEqual([after])
		expect.soft(item.parentElement).toBe(after)
		expect.soft(errors.calls).toEqual([])
		source.prepend(item)
		moves.clear()
		errors.clear()
		await userEvent.click(requireValue(item.querySelector('[command="--forward"]')))
		expect.soft(moves.calls.map(([event]) => event.target)).toEqual([after])
		expect.soft(item.parentElement).toBe(after)
		expect.soft(errors.calls).toEqual([])
		source.prepend(item)
		moves.clear()
		ends.clear()
		errors.clear()
		await startNativeDrag(session, grip)
		const child = requireValue(inner.firstElementChild)
		await moveNativeDrag(session, child, { x: 120, y: 30 })
		await waitForCondition('the native drag reaches the nested host', () => overs.count > 0)
		expect.soft(overs.calls.every(([event]) => !event.defaultPrevented)).toBe(true)
		await session.send('Input.dispatchMouseEvent', {
			type: 'mouseReleased',
			...readCDPPoint(child, { x: 120, y: 30 }),
			button: 'left',
			buttons: 0,
			clickCount: 1,
		})
		await waitForCondition('the native session ends', () => ends.count > 0)
		expect.soft(item.parentElement).toBe(source)
		expect.soft(moves.calls).toEqual([])
		expect.soft(errors.calls).toEqual([])
	} finally {
		await releaseNativeDrag(session)
		scope.destroy()
		reporting.abort()
		root.remove()
	}
})

it('crosses into a group host inserted after boot by Alt+ArrowRight and --forward', async () => {
	const root = renderDragGroup()
	document.body.append(root)
	const source = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
	const destination = requireValue(root.querySelector<HTMLElement>('#loading-dock'))
	const item = requireValue(source.firstElementChild)
	const scope = createVeneer(root, { plugins: [createDragPlugin()] })
	const shipped = document.createElement('ul')
	shipped.setAttribute('data-vn-drag', 'parcels')
	shipped.setAttribute('aria-label', 'Shipped')
	try {
		destination.before(shipped)
		await userEvent.click(requireValue(item.querySelector('[draggable]')))
		await userEvent.keyboard('{Alt>}{ArrowRight}{/Alt}')
		expect.soft(item.parentElement).toBe(shipped)
		expect.soft(shipped.nextElementSibling?.textContent).toBe('Moved to Shipped, position 1 of 1')
		const last = shipped.cloneNode(false)
		root.append(last)
		const parcel = requireValue(destination.lastElementChild)
		await userEvent.click(requireValue(parcel.querySelector('[command="--forward"]')))
		expect.soft(parcel.parentElement).toBe(last)
		expect.soft(last.nextSibling?.textContent).toBe('Moved to Shipped, position 1 of 1')
	} finally {
		scope.destroy()
		root.remove()
	}
})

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

it('refuses external text and files on a group host with no grabbed item', () => {
	const root = renderDragGroup()
	document.body.append(root)
	const destination = requireValue(root.querySelector<HTMLElement>('#loading-dock'))
	const hose = requireValue(destination.firstElementChild)
	const scope = createVeneer(root, { plugins: [createDragPlugin()] })
	try {
		const transfer = new DataTransfer()
		transfer.setData('text/plain', 'Courier manifest')
		transfer.items.add(new File(['Courier manifest'], 'manifest.txt'))
		for (const target of [destination, hose]) {
			for (const name of ['dragenter', 'dragover', 'drop']) {
				const event = createDragEvent(name, { dataTransfer: transfer })
				target.dispatchEvent(event)
				expect(event.defaultPrevented).toBe(false)
			}
		}
		expect(destination.hasAttribute('data-vn-over')).toBe(false)
		expect(destination.firstElementChild).toBe(hose)
	} finally {
		scope.destroy()
		root.remove()
	}
})

it.each(['none', 'move'])(
	'transfers between group hosts by a real native drag with %s prevention, the source in the detail, and move on the target',
	async (prevention) => {
		const root = renderDragGroup()
		document.body.append(root)
		const source = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
		const destination = requireValue(root.querySelector<HTMLElement>('#loading-dock'))
		const lamp = requireValue(source.firstElementChild)
		const hose = requireValue(destination.firstElementChild)
		const bundle = requireValue(destination.lastElementChild)
		const events = createRecorder<readonly [string, Event]>()
		const types: string[][] = []
		for (const host of [source, destination])
			for (const name of Object.values(DRAG_EVENTS))
				host.addEventListener(name, (event) => events.handler(host.id, event))
		root.addEventListener('dragstart', (event) => {
			types.push(Array.from(event.dataTransfer?.types ?? []))
		})
		if (prevention === 'move')
			destination.addEventListener(DRAG_EVENTS.move, (event) => event.preventDefault())
		const scope = createVeneer(root, { plugins: [createDragPlugin()] })
		const session: unknown = cdp()
		if (!isCDPSender(session)) throw new Error('Missing CDP sender')
		try {
			await startNativeDrag(session, requireValue(lamp.querySelector('[draggable]')))
			await moveNativeDrag(session, hose, { x: 200, y: 30 })
			await waitForCondition(
				'group drag marks the target slot',
				() => bundle.getAttribute('data-vn-insert') === 'top',
			)
			expect(destination.hasAttribute('data-vn-over')).toBe(true)
			expect(source.hasAttribute('data-vn-over')).toBe(false)
			expect(source.querySelector('[data-vn-insert]')).toBeNull()
			await session.send('Input.dispatchMouseEvent', {
				type: 'mouseReleased',
				...readCDPPoint(hose, { x: 200, y: 30 }),
				button: 'left',
				buttons: 0,
				clickCount: 1,
			})
			await waitForCondition('group drop ends the source session', () =>
				events.calls.some(([, event]) => event.type === DRAG_EVENTS.end),
			)
			const moved = prevention === 'none'
			expect(events.calls.map(([id, event]) => [event.type, id])).toEqual([
				[DRAG_EVENTS.start, source.id],
				[DRAG_EVENTS.move, destination.id],
				[DRAG_EVENTS.end, source.id],
			])
			expect(events.calls[1]?.[1]).toMatchObject({
				cancelable: true,
				detail: { item: lamp, source, from: 0, to: 1, by: 'pointer' },
			})
			expect(events.calls[2]?.[1]).toMatchObject({ detail: { item: lamp, moved } })
			expect(readDragNames(source)).toEqual(
				moved ? ['Trail boots', 'Gift wrap'] : ['Desk lamp', 'Trail boots', 'Gift wrap'],
			)
			expect(readDragNames(destination)).toEqual(
				moved ? ['Garden hose', 'Desk lamp', 'Book bundle'] : ['Garden hose', 'Book bundle'],
			)
			expect(destination.nextElementSibling?.textContent).toBe(
				moved ? 'Moved to Loading dock, position 2 of 3' : '',
			)
			expect(source.nextElementSibling?.textContent).toBe('')
			expect(types).toEqual([[]])
			expect(root.querySelector('[data-vn-over], [data-vn-insert], [data-vn-dragging]')).toBeNull()
		} finally {
			await releaseNativeDrag(session)
			scope.destroy()
			root.remove()
		}
	},
)

it('drops into an empty group host through native mouse input', async () => {
	const root = renderDragGroup()
	document.body.append(root)
	const source = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
	const destination = requireValue(root.querySelector<HTMLElement>('#loading-dock'))
	destination.replaceChildren()
	const boots = requireValue(source.children[1])
	const moves = createRecorder<readonly [Event]>()
	destination.addEventListener(DRAG_EVENTS.move, moves.handler)
	const scope = createVeneer(root, { plugins: [createDragPlugin()] })
	const session: unknown = cdp()
	if (!isCDPSender(session)) throw new Error('Missing CDP sender')
	try {
		await startNativeDrag(session, requireValue(boots.querySelector('[draggable]')))
		await moveNativeDrag(session, destination, { x: 20, y: 40 })
		await waitForCondition('empty group host takes the over state', () =>
			destination.hasAttribute('data-vn-over'),
		)
		expect(root.querySelector('[data-vn-insert]')).toBeNull()
		await session.send('Input.dispatchMouseEvent', {
			type: 'mouseReleased',
			...readCDPPoint(destination, { x: 20, y: 40 }),
			button: 'left',
			buttons: 0,
			clickCount: 1,
		})
		await waitForCondition('empty group host receives the item', () => moves.count === 1)
		expect(Array.from(destination.children)).toEqual([boots])
		expect(moves.calls[0]?.[0]).toMatchObject({
			detail: { item: boots, source, from: 1, to: 0, by: 'pointer' },
		})
		expect(destination.nextElementSibling?.textContent).toBe(
			'Moved to Loading dock, position 1 of 1',
		)
		expect(destination.hasAttribute('data-vn-over')).toBe(false)
	} finally {
		await releaseNativeDrag(session)
		scope.destroy()
		root.remove()
	}
})

it.each(DRAG_GROUP_REFUSALS)(
	'refuses a native drag between hosts with $name',
	async ({ values }) => {
		const root = renderDragGroup(values)
		document.body.append(root)
		const source = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
		const destination = requireValue(root.querySelector<HTMLElement>('#loading-dock'))
		const lamp = requireValue(source.firstElementChild)
		const hose = requireValue(destination.firstElementChild)
		const order = [...Array.from(source.children), ...Array.from(destination.children)]
		const ends = createRecorder<readonly [Event]>()
		const targets = createRecorder<readonly [Event]>()
		const overs = createRecorder<readonly [Event]>()
		hose.addEventListener('dragover', overs.handler)
		source.addEventListener(DRAG_EVENTS.end, ends.handler)
		for (const name of Object.values(DRAG_EVENTS))
			destination.addEventListener(name, targets.handler)
		const mutations: MutationRecord[] = []
		const observer = new MutationObserver((records) => mutations.push(...records))
		observer.observe(destination, {
			attributes: true,
			subtree: true,
			attributeFilter: ['data-vn-over', 'data-vn-insert'],
		})
		const scope = createVeneer(root, { plugins: [createDragPlugin()] })
		const session: unknown = cdp()
		if (!isCDPSender(session)) throw new Error('Missing CDP sender')
		try {
			await startNativeDrag(session, requireValue(lamp.querySelector('[draggable]')))
			await moveNativeDrag(session, hose, { x: 200, y: 30 })
			await waitForCondition('native dragover reaches the destination', () => overs.count > 0)
			expect(overs.calls.every(([event]) => !event.defaultPrevented)).toBe(true)
			await waitForCondition('refused drag still grabs the source', () =>
				lamp.hasAttribute('data-vn-dragging'),
			)
			await session.send('Input.dispatchMouseEvent', {
				type: 'mouseReleased',
				...readCDPPoint(hose, { x: 200, y: 30 }),
				button: 'left',
				buttons: 0,
				clickCount: 1,
			})
			await waitForCondition('refused drag ends the source session', () => ends.count === 1)
			expect(ends.calls[0]?.[0]).toMatchObject({ detail: { item: lamp, moved: false } })
			expect([...Array.from(source.children), ...Array.from(destination.children)]).toEqual(order)
			expect(targets.count).toBe(0)
			expect(mutations).toEqual([])
			expect(destination.nextElementSibling?.textContent).toBe('')
		} finally {
			await releaseNativeDrag(session)
			observer.disconnect()
			scope.destroy()
			root.remove()
		}
	},
)

it.each(DRAG_TRANSFER_AXES)(
	'moves to the adjacent group host by the keys crossing $name hosts and keeps the grip focused',
	async ({ style, backward, forward, previous }) => {
		const root = renderDragGroup(['parcels', 'parcels'], style)
		document.body.append(root)
		const source = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
		const destination = requireValue(root.querySelector<HTMLElement>('#loading-dock'))
		requireValue(destination.lastElementChild).remove()
		const wrap = requireValue(source.lastElementChild)
		const grip = requireValue(wrap.querySelector<HTMLElement>('[draggable]'))
		const events = createRecorder<readonly [string, Event]>()
		for (const host of [source, destination])
			for (const name of Object.values(DRAG_EVENTS))
				host.addEventListener(name, (event) => events.handler(host.id, event))
		const scope = createVeneer(root, { plugins: [createDragPlugin()] })
		try {
			await userEvent.click(grip)
			await userEvent.keyboard(`{Alt>}{${backward}}{/Alt}`)
			expect(events.count).toBe(0)
			await userEvent.keyboard(`{Alt>}{${forward}}{/Alt}`)
			expect(readDragNames(destination)).toEqual(['Garden hose', 'Gift wrap'])
			expect(readDragNames(source)).toEqual(['Desk lamp', 'Trail boots'])
			expect(document.activeElement).toBe(grip)
			expect(events.calls.map(([id, event]) => [event.type, id])).toEqual([
				[DRAG_EVENTS.start, source.id],
				[DRAG_EVENTS.move, destination.id],
				[DRAG_EVENTS.end, source.id],
			])
			expect(events.calls[1]?.[1]).toMatchObject({
				detail: { item: wrap, source, from: 2, to: 1, by: 'keyboard' },
			})
			expect(destination.nextElementSibling?.textContent).toBe(
				'Moved to Loading dock, position 2 of 2',
			)
			events.clear()
			await userEvent.keyboard(`{Alt>}{${forward}}{/Alt}`)
			expect(events.count).toBe(0)
			await userEvent.keyboard(`{Alt>}{${backward}}{/Alt}`)
			expect(readDragNames(source)).toEqual(['Desk lamp', 'Gift wrap', 'Trail boots'])
			expect(events.calls.map(([id, event]) => [event.type, id])).toEqual([
				[DRAG_EVENTS.start, destination.id],
				[DRAG_EVENTS.move, source.id],
				[DRAG_EVENTS.end, destination.id],
			])
			expect(events.calls[1]?.[1]).toMatchObject({
				detail: { item: wrap, source: destination, from: 1, to: 1, by: 'keyboard' },
			})
			expect(source.nextElementSibling?.textContent).toBe('Moved to Packing queue, position 2 of 3')
			expect(document.activeElement).toBe(grip)
			events.clear()
			await userEvent.keyboard(`{Alt>}{${previous}}{/Alt}`)
			expect(readDragNames(source)).toEqual(['Gift wrap', 'Desk lamp', 'Trail boots'])
			expect(source.nextElementSibling?.textContent).toBe('Moved to position 1 of 3')
			expect(events.calls[1]?.[1]).toMatchObject({ detail: { source, from: 1, to: 0 } })
		} finally {
			scope.destroy()
			root.remove()
		}
	},
)

it('moves to the adjacent group host by --forward and --backward and names the list from its label text', async () => {
	const root = renderDragGroup()
	document.body.append(root)
	const source = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
	const destination = requireValue(root.querySelector<HTMLElement>('#loading-dock'))
	const caption = document.createElement('p')
	caption.id = 'dock-caption'
	caption.innerHTML = 'Dock <b>bay</b>\n  two'
	root.append(caption)
	destination.setAttribute('aria-labelledby', 'dock-caption absent-caption')
	source.removeAttribute('aria-label')
	const lamp = requireValue(source.firstElementChild)
	const next = requireValue(lamp.querySelector('[command="--next"]'))
	const backward = requireValue(lamp.querySelector('[command="--backward"]'))
	const forward = requireValue(lamp.querySelector('[command="--forward"]'))
	const events = createRecorder<readonly [string, Event]>()
	for (const host of [source, destination])
		for (const name of Object.values(DRAG_EVENTS))
			host.addEventListener(name, (event) => events.handler(host.id, event))
	const scope = createVeneer(root, { plugins: [createDragPlugin()] })
	try {
		await userEvent.click(backward)
		expect(events.count).toBe(0)
		await userEvent.click(forward)
		expect(readDragNames(destination)).toEqual(['Desk lamp', 'Garden hose', 'Book bundle'])
		expect(document.activeElement).toBe(forward)
		expect(events.calls.map(([id, event]) => [event.type, id])).toEqual([
			[DRAG_EVENTS.start, source.id],
			[DRAG_EVENTS.move, destination.id],
			[DRAG_EVENTS.end, source.id],
		])
		expect(events.calls[1]?.[1]).toMatchObject({
			detail: { item: lamp, source, from: 0, to: 0, by: 'command' },
		})
		expect(destination.nextElementSibling?.textContent).toBe(
			'Moved to Dock bay two, position 1 of 3',
		)
		events.clear()
		expect(next.getAttribute('commandfor')).toBe(source.id)
		await userEvent.click(next)
		expect(readDragNames(destination)).toEqual(['Garden hose', 'Desk lamp', 'Book bundle'])
		expect(events.calls[1]?.[1]).toMatchObject({
			detail: { source: destination, from: 0, to: 1, by: 'command' },
		})
		expect(destination.nextElementSibling?.textContent).toBe('Moved to position 2 of 3')
		events.clear()
		await userEvent.click(forward)
		expect(events.count).toBe(0)
		await userEvent.click(backward)
		expect(readDragNames(source)).toEqual(['Trail boots', 'Desk lamp', 'Gift wrap'])
		expect(events.calls[1]?.[1]).toMatchObject({
			detail: { item: lamp, source: destination, from: 1, to: 1, by: 'command' },
		})
		expect(source.nextElementSibling?.textContent).toBe('Moved to position 2 of 3')
		expect(document.activeElement).toBe(backward)
		events.clear()
		await userEvent.click(backward)
		expect(events.count).toBe(0)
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

import type { FullscreenEventMap } from '@src/browser'
import { createRecorder, requireValue, waitForCondition } from '@orkestrel/test'
import { render } from '@orkestrel/test/browser'
import {
	FULLSCREEN_EVENTS,
	createBootstrapPlugins,
	createFullscreen,
	createFullscreenPlugin,
	createVeneer,
	Registry,
} from '@src/browser'
import { cdp, userEvent } from 'vitest/browser'
import { expect, it } from 'vitest'
import { countCDPListeners, isCDPSender, readCDPField } from '../../../setupBrowser.js'

it('writes active state only onto --fullscreen buttons', async () => {
	const root = render(
		'<section id="fullscreen-recipe"><button commandfor="fullscreen-recipe" command="--fullscreen">Fullscreen</button><button commandfor="fullscreen-recipe" command="--wake">Keep screen on</button></section>',
	)
	document.body.append(root)
	const host = requireValue(root.querySelector('section'))
	const button = requireValue(root.querySelector('button[command="--fullscreen"]'))
	const wake = requireValue(root.querySelector('button[command="--wake"]'))
	const changes = createRecorder<readonly [FullscreenEventMap['change']]>()
	const scope = createVeneer(root, { plugins: [createFullscreenPlugin()] })
	const fullscreen = createFullscreen(host, { on: { change: changes.handler } })
	try {
		await userEvent.click(button)
		await waitForCondition('fullscreen entry arrives', () => changes.count === 1)
		expect(fullscreen.active).toBe(true)
		expect(button.getAttribute('aria-pressed')).toBe('true')
		expect(wake.hasAttribute('aria-pressed')).toBe(false)
		await userEvent.click(button)
		await waitForCondition('fullscreen exit arrives', () => changes.count === 2)
		expect(button.getAttribute('aria-pressed')).toBe('false')
		expect(wake.hasAttribute('aria-pressed')).toBe(false)
	} finally {
		fullscreen.destroy()
		scope.destroy()
		if (document.fullscreenElement !== null) await document.exitFullscreen()
		root.remove()
	}
})

it('routes real clicks through commandForElement and updates every button at change time', async () => {
	const root = render(
		'<section id="fullscreen-host"><button type="button" commandfor="fullscreen-host" command="--fullscreen" aria-pressed="false">Fullscreen</button></section><button type="button" commandfor="fullscreen-host" command="--fullscreen" aria-pressed="false">Outside toggle</button>',
	)
	document.body.append(root)
	const host = requireValue(root.querySelector('section'))
	const button = requireValue(host.querySelector('button'))
	const events: string[] = []
	const changes = createRecorder<readonly [FullscreenEventMap['change']]>()
	const native = createRecorder<readonly [CommandEvent]>()
	host.addEventListener('command', (event) => {
		if (event instanceof CommandEvent) native.handler(event)
	})
	const scope = createVeneer(root, { plugins: [createFullscreenPlugin()] })
	const fullscreen = createFullscreen(host, {
		on: {
			enter: () => events.push('enter'),
			exit: () => events.push('exit'),
			change: (event) => {
				events.push('change')
				changes.handler(event)
			},
		},
	})
	try {
		await userEvent.click(button)
		await waitForCondition('entry reaches all buttons', () =>
			Array.from(root.querySelectorAll('button')).every(
				(bound) => bound.getAttribute('aria-pressed') === 'true',
			),
		)
		expect(document.fullscreenElement).toBe(host)
		expect(host.matches(':fullscreen')).toBe(true)
		expect(events).toEqual(['enter', 'change'])
		expect(changes.calls[0]?.[0].detail).toEqual({ active: true })
		expect(native.calls[0]?.[0].command).toBe('--fullscreen')
		expect(native.calls[0]?.[0].source).toBe(button)
		const added = button.cloneNode(true)
		root.append(added)
		await userEvent.click(button)
		await waitForCondition(
			'exit reaches added button',
			() => added instanceof Element && added.getAttribute('aria-pressed') === 'false',
		)
		expect(document.fullscreenElement).toBeNull()
		expect(events).toEqual(['enter', 'change', 'exit', 'change'])
		expect(changes.calls.map(([event]) => event.detail.active)).toEqual([true, false])
		expect(
			Array.from(root.querySelectorAll('button'), (bound) => bound.getAttribute('aria-pressed')),
		).toEqual(['false', 'false', 'false'])
		expect(native.count).toBe(2)
		console.log(
			'fullscreen-toggle',
			JSON.stringify({
				browser: navigator.userAgent,
				events,
				pressed: ['false', 'false', 'false'],
				native: native.count,
			}),
		)
	} finally {
		fullscreen.destroy()
		scope.destroy()
		if (document.fullscreenElement !== null) await document.exitFullscreen()
		root.remove()
	}
})

it('ignores other commands and a nested blank scope', async () => {
	const root = render(
		'<div><button type="button" commandfor="nested-fullscreen" command="--fullscreen">Nested</button><section id="nested-fullscreen"></section></div><button type="button" commandfor="other-fullscreen" command="--other">Other</button><section id="other-fullscreen"></section>',
	)
	document.body.append(root)
	const scope = createVeneer(root, { plugins: [createFullscreenPlugin()] })
	const nested = createVeneer(requireValue(root.querySelector('div')))
	try {
		for (const button of root.querySelectorAll('button')) await userEvent.click(button)
		for (const host of root.querySelectorAll('section'))
			expect(new Registry(document).component(createFullscreenPlugin(), host)).toBeUndefined()
		expect(document.fullscreenElement).toBeNull()
	} finally {
		nested.destroy()
		scope.destroy()
		root.remove()
	}
})

it('adds no platform listeners without composition and releases the composed controller listeners', async () => {
	const root = render(
		'<section><button type="button" command="--fullscreen">Fullscreen</button></section>',
	)
	document.body.append(root)
	const host = requireValue(root.querySelector('section'))
	host.id = crypto.randomUUID()
	const button = requireValue(host.querySelector('button'))
	button.setAttribute('commandfor', host.id)
	const session: unknown = cdp()
	if (!isCDPSender(session)) throw new Error('Missing CDP sender')
	await session.send('DOM.getDocument', { depth: -1, pierce: true })
	const search = await session.send('DOM.performSearch', {
		query: `[id="${host.id}"]`,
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
	const blank = createVeneer(root, { plugins: createBootstrapPlugins() })
	try {
		await userEvent.click(button)
		const idle = await session.send('DOMDebugger.getEventListeners', { objectId })
		for (const name of ['fullscreenchange', 'fullscreenerror'])
			expect(countCDPListeners(idle, name)).toBe(countCDPListeners(before, name))
		expect(new Registry(document).component(createFullscreenPlugin(), host)).toBeUndefined()
		blank.destroy()
		const composed = createVeneer(root, { plugins: [createFullscreenPlugin()] })
		host.addEventListener(FULLSCREEN_EVENTS.enter, (event) => event.preventDefault(), {
			once: true,
		})
		try {
			await userEvent.click(button)
			const active = await session.send('DOMDebugger.getEventListeners', { objectId })
			for (const name of ['fullscreenchange', 'fullscreenerror'])
				expect(countCDPListeners(active, name)).toBe(countCDPListeners(before, name) + 1)
		} finally {
			composed.destroy()
		}
		const after = await session.send('DOMDebugger.getEventListeners', { objectId })
		for (const name of ['fullscreenchange', 'fullscreenerror'])
			expect(countCDPListeners(after, name)).toBe(countCDPListeners(before, name))
	} finally {
		blank.destroy()
		await session.send('Runtime.releaseObject', { objectId })
		await session.send('Runtime.releaseObject', { objectId: hostId })
		await session.send('DOM.discardSearchResults', { searchId })
		root.remove()
	}
})

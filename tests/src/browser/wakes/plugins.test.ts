import type { WakeEventMap } from '@src/browser'
import { createRecorder, requireValue, waitForCondition } from '@orkestrel/test'
import { render } from '@orkestrel/test/browser'
import {
	WAKE_EVENTS,
	createBootstrapPlugins,
	createWake,
	createWakePlugin,
	createVeneer,
	Registry,
} from '@src/browser'
import { cdp, userEvent } from 'vitest/browser'
import { expect, it } from 'vitest'
import { countCDPListeners, readCDPField, isCDPSender } from '../../../setupBrowser.js'

it('routes real clicks through commandForElement and updates every bound button at change time', async () => {
	const root = render(
		'<section id="wake-host"><button type="button" commandfor="wake-host" command="--wake" aria-pressed="false">Wake</button></section><button type="button" commandfor="wake-host" command="--wake" aria-pressed="false">Outside toggle</button>',
	)
	document.body.append(root)
	const host = requireValue(root.querySelector('section'))
	const button = requireValue(host.querySelector('button'))
	const events: string[] = []
	const changes = createRecorder<readonly [WakeEventMap['change']]>()
	const native = createRecorder<readonly [CommandEvent]>()
	host.addEventListener('command', (event) => {
		if (event instanceof CommandEvent) native.handler(event)
	})
	const scope = createVeneer(root, { plugins: [createWakePlugin()] })
	const wake = createWake(host, {
		on: {
			acquire: () => events.push('acquire'),
			release: () => events.push('release'),
			change: (event) => {
				events.push('change')
				changes.handler(event)
			},
		},
	})
	const session: unknown = cdp()
	if (!isCDPSender(session)) throw new Error('Missing CDP sender')
	const grant = {
		permissions: ['wakeLockScreen'],
		origin: location.origin,
		browserContextId: readCDPField(await session.send('Target.getTargetInfo'), [
			'targetInfo',
			'browserContextId',
		]),
	}
	try {
		await session.send('Browser.grantPermissions', grant)
		console.log(
			'wake-grant',
			JSON.stringify({
				browser: navigator.userAgent,
				command: 'Browser.grantPermissions',
				version: readCDPField(await session.send('Browser.getVersion'), ['product']),
				...grant,
			}),
		)
		await userEvent.click(button)
		await waitForCondition('acquisition arrives', () => changes.count === 1)
		expect(wake.active).toBe(true)
		expect(events).toEqual(['acquire', 'change'])
		expect(changes.calls[0]?.[0].detail.active).toBe(true)
		expect(
			Array.from(root.querySelectorAll('button'), (bound) => bound.getAttribute('aria-pressed')),
		).toEqual(['true', 'true'])
		expect(native.calls[0]?.[0].command).toBe('--wake')
		expect(native.calls[0]?.[0].source).toBe(button)
		const added = button.cloneNode(true)
		root.append(added)
		await userEvent.click(button)
		await waitForCondition('release arrives', () => changes.count === 2)
		expect(wake.active).toBe(false)
		expect(events).toEqual(['acquire', 'change', 'release', 'change'])
		expect(changes.calls.map(([event]) => event.detail.active)).toEqual([true, false])
		expect(
			Array.from(root.querySelectorAll('button'), (bound) => bound.getAttribute('aria-pressed')),
		).toEqual(['false', 'false', 'false'])
		expect(native.count).toBe(2)
		console.log(
			'wake-toggle',
			JSON.stringify({
				browser: navigator.userAgent,
				events,
				changes: [true, false],
				pressed: ['false', 'false', 'false'],
				native: native.count,
			}),
		)
	} finally {
		wake.destroy()
		scope.destroy()
		root.remove()
		await session.send('Browser.resetPermissions', {
			browserContextId: readCDPField(await session.send('Target.getTargetInfo'), [
				'targetInfo',
				'browserContextId',
			]),
		})
	}
})

it('records acquisition under the harness default permission without a wake grant', async () => {
	const root = render(
		'<section id="wake-refused"><button type="button" commandfor="wake-refused" command="--wake" aria-pressed="false">Wake</button></section>',
	)
	document.body.append(root)
	const host = requireValue(root.querySelector('section'))
	const button = requireValue(host.querySelector('button'))
	const errors = createRecorder<readonly [WakeEventMap['error']]>()
	const changes = createRecorder<readonly [WakeEventMap['change']]>()
	const requests = createRecorder<readonly [Event]>()
	const wake = createWake(host, {
		on: { acquire: requests.handler, error: errors.handler, change: changes.handler },
	})
	const scope = createVeneer(root, { plugins: [createWakePlugin()] })
	const session: unknown = cdp()
	if (!isCDPSender(session)) throw new Error('Missing CDP sender')
	try {
		await session.send('Browser.resetPermissions', {
			browserContextId: readCDPField(await session.send('Target.getTargetInfo'), [
				'targetInfo',
				'browserContextId',
			]),
		})
		await userEvent.click(button)
		console.log(
			'wake-ungranted-reading',
			JSON.stringify({
				active: wake.active,
				pressed: wake.pressed,
				errors: errors.count,
				changes: changes.count,
				permission: (await navigator.permissions.query({ name: 'screen-wake-lock' })).state,
			}),
		)

		await waitForCondition('default permission acquires', () => changes.count === 1)
		expect(requests.count).toBe(1)
		expect(errors.count).toBe(0)
		expect(wake.active).toBe(true)
		expect(wake.pressed).toBe(true)
		expect(button.getAttribute('aria-pressed')).toBe('true')
	} finally {
		wake.destroy()
		scope.destroy()
		root.remove()
	}
})

it('ignores other commands and a nested blank scope', async () => {
	const root = render(
		'<div><button type="button" commandfor="wake-nested" command="--wake">Nested</button><section id="wake-nested"></section></div><button type="button" commandfor="wake-other" command="--other">Other</button><section id="wake-other"></section>',
	)
	document.body.append(root)
	const scope = createVeneer(root, { plugins: [createWakePlugin()] })
	const nested = createVeneer(requireValue(root.querySelector('div')))
	try {
		for (const button of root.querySelectorAll('button')) await userEvent.click(button)
		for (const host of root.querySelectorAll('section'))
			expect(new Registry(document).component(createWakePlugin(), host)).toBeUndefined()
	} finally {
		nested.destroy()
		scope.destroy()
		root.remove()
	}
})

it('adds no platform listeners without composition and releases the composed controller listeners', async () => {
	const root = render('<section><button type="button" command="--wake">Wake</button></section>')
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
		for (const name of ['visibilitychange'])
			expect(countCDPListeners(idle, name)).toBe(countCDPListeners(before, name))
		expect(new Registry(document).component(createWakePlugin(), host)).toBeUndefined()
		blank.destroy()
		const composed = createVeneer(root, { plugins: [createWakePlugin()] })
		host.addEventListener(WAKE_EVENTS.acquire, (event) => event.preventDefault(), {
			once: true,
		})
		try {
			await userEvent.click(button)
			const active = await session.send('DOMDebugger.getEventListeners', { objectId })
			for (const name of ['visibilitychange'])
				expect(countCDPListeners(active, name)).toBe(countCDPListeners(before, name) + 1)
		} finally {
			composed.destroy()
		}
		const after = await session.send('DOMDebugger.getEventListeners', { objectId })
		for (const name of ['visibilitychange'])
			expect(countCDPListeners(after, name)).toBe(countCDPListeners(before, name))
	} finally {
		blank.destroy()
		await session.send('Runtime.releaseObject', { objectId })
		await session.send('Runtime.releaseObject', { objectId: hostId })
		await session.send('DOM.discardSearchResults', { searchId })
		root.remove()
	}
})

it('relays a denied platform rejection unchanged and clears the pressed intent', async () => {
	const root = render(
		'<section id="wake-refused"><button type="button" commandfor="wake-refused" command="--wake" aria-pressed="false">Wake</button></section>',
	)
	document.body.append(root)
	const host = requireValue(root.querySelector('section'))
	const button = requireValue(host.querySelector('button'))
	const errors = createRecorder<readonly [WakeEventMap['error']]>()
	const changes = createRecorder<readonly [WakeEventMap['change']]>()
	const requests = createRecorder<readonly [Event]>()
	const wake = createWake(host, {
		on: { acquire: requests.handler, error: errors.handler, change: changes.handler },
	})
	const scope = createVeneer(root, { plugins: [createWakePlugin()] })
	const session: unknown = cdp()
	if (!isCDPSender(session)) throw new Error('Missing CDP sender')
	try {
		await session.send('Browser.setPermission', {
			permission: { name: 'screen-wake-lock' },
			setting: 'denied',
			browserContextId: readCDPField(await session.send('Target.getTargetInfo'), [
				'targetInfo',
				'browserContextId',
			]),
			origin: location.origin,
		})
		await userEvent.click(button)
		console.log(
			'wake-denied-reading',
			JSON.stringify({
				active: wake.active,
				pressed: wake.pressed,
				errors: errors.count,
				changes: changes.count,
				permission: (await navigator.permissions.query({ name: 'screen-wake-lock' })).state,
			}),
		)
		await waitForCondition('request is refused', () => errors.count === 1)
		const error = errors.calls[0]?.[0].detail.error
		const realm = requireValue(host.ownerDocument.defaultView)
		expect(error).toBeInstanceOf(realm.DOMException)
		if (!(error instanceof realm.DOMException)) throw new Error('Missing platform rejection')
		expect(error.name).toBe('NotAllowedError')
		console.log(
			'wake-refusal',
			JSON.stringify({
				browser: navigator.userAgent,
				name: error.name,
				message: error.message,
				errors: errors.count,
				requests: requests.count,
				changes: changes.count,
				active: wake.active,
				pressed: button.getAttribute('aria-pressed'),
			}),
		)
		expect(requests.count).toBe(1)
		expect(changes.count).toBe(0)
		expect(wake.active).toBe(false)
		expect(wake.pressed).toBe(false)
		expect(button.getAttribute('aria-pressed')).toBe('false')
		const pending = wake.acquire()
		wake.destroy()
		await pending
		expect(errors.count).toBe(1)
		expect(changes.count).toBe(0)
		console.log(
			'wake-pending-refusal-teardown',
			JSON.stringify({
				browser: navigator.userAgent,
				errors: errors.count,
				changes: changes.count,
			}),
		)
	} finally {
		wake.destroy()
		scope.destroy()
		root.remove()
		await session.send('Browser.resetPermissions', {
			browserContextId: readCDPField(await session.send('Target.getTargetInfo'), [
				'targetInfo',
				'browserContextId',
			]),
		})
	}
})

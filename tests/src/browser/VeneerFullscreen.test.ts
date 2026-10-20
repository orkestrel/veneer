import type { VeneerFullscreenEventMap } from '@src/browser'
import { createRecorder, requireValue, waitForCondition, waitForEvent } from '@orkestrel/test'
import { render, waitForFrame } from '@orkestrel/test/browser'
import {
	VENEER_FULLSCREEN_EVENTS,
	createVeneerFullscreen,
	createVeneerFullscreenPlugin,
	VeneerRegistry,
} from '@src/browser'
import { userEvent } from 'vitest/browser'
import { expect, it } from 'vitest'
import { createOracle } from '../../setupBrowser.js'

it('emits its change before enter and exit settle when the platform resolves ahead of fullscreenchange', async () => {
	const host = document.createElement('section')
	document.body.append(host)
	const changes = createRecorder<readonly [VeneerFullscreenEventMap['change']]>()
	const fullscreen = createVeneerFullscreen(host, { on: { change: changes.handler } })
	const element = Object.getOwnPropertyDescriptor(document, 'fullscreenElement')
	const request = Object.getOwnPropertyDescriptor(host, 'requestFullscreen')
	const exit = Object.getOwnPropertyDescriptor(document, 'exitFullscreen')
	try {
		Object.defineProperty(document, 'fullscreenElement', {
			configurable: true,
			get: () => null,
		})
		Object.defineProperty(host, 'requestFullscreen', {
			configurable: true,
			value: () => {
				Object.defineProperty(document, 'fullscreenElement', {
					configurable: true,
					get: () => host,
				})
				return Promise.resolve()
			},
		})
		Object.defineProperty(document, 'exitFullscreen', {
			configurable: true,
			value: () => {
				Object.defineProperty(document, 'fullscreenElement', {
					configurable: true,
					get: () => null,
				})
				return Promise.resolve()
			},
		})
		await fullscreen.enter()
		expect(changes.calls.map(([event]) => event.detail)).toEqual([{ active: true }])
		await fullscreen.exit()
		expect(changes.calls.map(([event]) => event.detail)).toEqual([
			{ active: true },
			{ active: false },
		])
		document.dispatchEvent(new Event('fullscreenchange'))
		expect(changes.calls.map(([event]) => event.detail)).toEqual([
			{ active: true },
			{ active: false },
		])
		await fullscreen.enter()
		host.addEventListener(VENEER_FULLSCREEN_EVENTS.exit, (event) => event.preventDefault(), {
			once: true,
		})
		await fullscreen.exit()
		expect(fullscreen.active).toBe(true)
		expect(changes.calls.map(([event]) => event.detail)).toEqual([
			{ active: true },
			{ active: false },
			{ active: true },
		])
	} finally {
		fullscreen.destroy()
		if (element) Object.defineProperty(document, 'fullscreenElement', element)
		else Reflect.deleteProperty(document, 'fullscreenElement')
		if (request) Object.defineProperty(host, 'requestFullscreen', request)
		else Reflect.deleteProperty(host, 'requestFullscreen')
		if (exit) Object.defineProperty(document, 'exitFullscreen', exit)
		else Reflect.deleteProperty(document, 'exitFullscreen')
		host.remove()
	}
})

it('preserves a prevented entry and exit and reads Escape through the platform', async () => {
	const host = render('<button type="button">Fullscreen</button>')
	document.body.append(host)
	const button = requireValue(host.querySelector('button'))
	const changes = createRecorder<readonly [VeneerFullscreenEventMap['change']]>()
	const fullscreen = createVeneerFullscreen(host, { on: { change: changes.handler } })
	const veto = new AbortController()
	host.addEventListener(VENEER_FULLSCREEN_EVENTS.enter, (event) => event.preventDefault(), {
		signal: veto.signal,
	})
	button.addEventListener('click', () => {
		void fullscreen.toggle()
	})
	try {
		await userEvent.click(button)
		expect(fullscreen.active).toBe(false)
		expect(changes.count).toBe(0)
		veto.abort()
		await userEvent.click(button)
		await waitForCondition('entry change', () => changes.count === 1)
		expect(fullscreen.active).toBe(true)
		host.addEventListener(VENEER_FULLSCREEN_EVENTS.exit, (event) => event.preventDefault(), {
			once: true,
		})
		await userEvent.click(button)
		expect(fullscreen.active).toBe(true)
		expect(changes.count).toBe(1)
		await userEvent.keyboard('{Escape}')
		await waitForFrame()
		const escaped = !fullscreen.active
		if (!escaped) await document.exitFullscreen()
		await waitForCondition('external exit change', () => changes.count === 2)
		expect(changes.calls.map(([event]) => event.detail.active)).toEqual([true, false])
		console.log(
			'fullscreen-escape',
			JSON.stringify({
				browser: navigator.userAgent,
				escaped,
				standIn: escaped ? 'none' : 'document.exitFullscreen()',
				active: fullscreen.active,
			}),
		)
	} finally {
		veto.abort()
		fullscreen.destroy()
		if (document.fullscreenElement !== null) await document.exitFullscreen()
		host.remove()
	}
})

it('preserves the policy rejection and deduplicates its native error before relaying an external error', async () => {
	const frame = document.createElement('iframe')
	frame.allow = "fullscreen 'none'"
	frame.srcdoc = '<section>Fullscreen host</section>'
	const loaded = waitForEvent<readonly [Event]>((listener) => {
		frame.addEventListener('load', listener)
		return () => frame.removeEventListener('load', listener)
	}, 'fullscreen frame loads')
	document.body.append(frame)
	await loaded
	const framed = requireValue(frame.contentDocument)
	const realm = requireValue(framed.defaultView)
	const host = requireValue(framed.querySelector('section'))
	const errors = createRecorder<readonly [VeneerFullscreenEventMap['error']]>()
	const changes = createRecorder<readonly [VeneerFullscreenEventMap['change']]>()
	const native = createRecorder<readonly [Event]>()
	host.addEventListener('fullscreenerror', native.handler)
	const fullscreen = createVeneerFullscreen(host, {
		on: { error: errors.handler, change: changes.handler },
	})
	try {
		await expect(fullscreen.enter()).resolves.toBeUndefined()
		await waitForCondition('own native error arrives', () => native.count === 1)
		const error = errors.calls[0]?.[0].detail.error
		expect(error).toBeInstanceOf(realm.TypeError)
		if (!(error instanceof realm.TypeError)) throw new Error('Missing platform rejection')
		expect(error.name).toBe('TypeError')
		expect(error.message).toBe('Disallowed by permissions policy')
		expect(errors.count).toBe(1)
		expect(native.calls[0]?.[0]).not.toHaveProperty('error')
		expect(fullscreen.active).toBe(false)
		expect(changes.count).toBe(0)
		console.log(
			'fullscreen-policy',
			JSON.stringify({
				browser: navigator.userAgent,
				name: error.name,
				message: error.message,
				errors: errors.count,
				native: native.count,
				active: fullscreen.active,
			}),
		)
		await expect(host.requestFullscreen({ navigationUI: 'hide' })).rejects.toBeInstanceOf(
			realm.TypeError,
		)
		await waitForCondition('external native error arrives', () => native.count === 2)
		expect(errors.count).toBe(2)
		expect(errors.calls[1]?.[0].detail).toEqual({ error: undefined })
		console.log(
			'fullscreen-external-error',
			JSON.stringify({
				errors: errors.count,
				native: native.count,
				payload: String(errors.calls[1]?.[0].detail.error),
			}),
		)
	} finally {
		fullscreen.destroy()
		frame.remove()
	}
})

it('reports a disconnected host rejection and suppresses a pending rejection after teardown', async () => {
	const host = document.createElement('section')
	const errors = createRecorder<readonly [Event]>()
	host.addEventListener(VENEER_FULLSCREEN_EVENTS.error, errors.handler)
	const fullscreen = createVeneerFullscreen(host)
	try {
		await fullscreen.enter()
		expect(errors.count).toBe(1)
		expect(errors.calls[0]?.[0]).toHaveProperty('detail.error', expect.any(TypeError))
		expect(fullscreen.active).toBe(false)
		const pending = fullscreen.enter()
		fullscreen.destroy()
		await pending
		await waitForFrame()
		expect(errors.count).toBe(1)
		expect(
			new VeneerRegistry(document).component(createVeneerFullscreenPlugin(), host),
		).toBeUndefined()
	} finally {
		fullscreen.destroy()
	}
})

it('leaves a granted session to the platform and suppresses changes after teardown', async () => {
	const host = render('<button type="button">Enter fullscreen</button>')
	document.body.append(host)
	const changes = createRecorder<readonly [Event]>()
	host.addEventListener(VENEER_FULLSCREEN_EVENTS.change, changes.handler)
	const fullscreen = createVeneerFullscreen(host)
	requireValue(host.querySelector('button')).addEventListener('click', () => {
		void fullscreen.enter()
	})
	try {
		await userEvent.click(requireValue(host.querySelector('button')))
		await waitForCondition('session entered', () => changes.count === 1)
		fullscreen.destroy()
		fullscreen.destroy()
		expect(fullscreen.active).toBe(true)
		expect(fullscreen.destroyed).toBe(true)
		await document.exitFullscreen()
		await waitForFrame()
		expect(changes.count).toBe(1)
		await fullscreen.enter()
		await fullscreen.exit()
		await fullscreen.toggle()
		expect(fullscreen.active).toBe(false)
		expect(
			new VeneerRegistry(document).component(createVeneerFullscreenPlugin(), host),
		).toBeUndefined()
	} finally {
		fullscreen.destroy()
		if (document.fullscreenElement !== null) await document.exitFullscreen()
		host.remove()
	}
})

it('does not request fullscreen when an entry observer destroys the controller', async () => {
	const host = document.createElement('section')
	const errors = createRecorder<readonly [Event]>()
	host.addEventListener(VENEER_FULLSCREEN_EVENTS.error, errors.handler)
	const fullscreen = createVeneerFullscreen(host)
	host.addEventListener(VENEER_FULLSCREEN_EVENTS.enter, () => fullscreen.destroy(), { once: true })
	await fullscreen.enter()
	expect(fullscreen.destroyed).toBe(true)
	expect(errors.count).toBe(0)
})

it('reads the Bootstrap body tooltip behind fullscreen and the host-container remedy', async () => {
	const oracle = await createOracle({
		plugin: 'Tooltip',
		markup:
			'<section class="bg-body d-flex align-items-center justify-content-center"><button type="button" class="btn btn-secondary">Preview hint</button></section>',
	})
	const host = requireValue(oracle.document.querySelector('section'))
	const trigger = requireValue(host.querySelector('button'))
	const opener = document.createElement('button')
	opener.textContent = 'Enter tooltip fullscreen'
	document.body.append(opener)
	const fullscreen = createVeneerFullscreen(host)
	opener.addEventListener('click', () => {
		void fullscreen.enter()
	})
	const bodyTip = oracle.construct(trigger, 'Tooltip', {
		container: oracle.document.body,
		title: 'Body hint',
		animation: false,
		trigger: 'manual',
	})
	try {
		await userEvent.click(opener)
		await waitForCondition('oracle fullscreen', () => fullscreen.active)
		bodyTip.call('show')
		await waitForCondition(
			'body tooltip placed',
			() =>
				oracle.document.querySelector('.tooltip')?.hasAttribute('data-popper-placement') === true,
		)
		const outside = requireValue(oracle.document.querySelector('.tooltip'))
		const box = outside.getBoundingClientRect()
		expect(outside.parentElement).toBe(oracle.document.body)
		expect(box.width).toBeGreaterThan(0)
		expect(box.height).toBeGreaterThan(0)
		expect(box.x).toBeGreaterThanOrEqual(0)
		expect(box.y).toBeGreaterThanOrEqual(0)
		expect(
			host.contains(
				oracle.document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2),
			),
		).toBe(true)
		expect(
			outside.contains(
				oracle.document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2),
			),
		).toBe(false)
		bodyTip.call('dispose')
		const insideTip = oracle.construct(trigger, 'Tooltip', {
			container: host,
			title: 'Host hint',
			animation: false,
			trigger: 'manual',
		})
		try {
			insideTip.call('show')
			await waitForCondition(
				'host tooltip placed',
				() => host.querySelector('.tooltip')?.hasAttribute('data-popper-placement') === true,
			)
			const inside = requireValue(host.querySelector('.tooltip'))
			const visible = inside.getBoundingClientRect()
			expect(
				inside.contains(
					oracle.document.elementFromPoint(
						visible.x + visible.width / 2,
						visible.y + visible.height / 2,
					),
				),
			).toBe(true)
			console.log(
				'fullscreen-tooltip',
				JSON.stringify({
					browser: navigator.userAgent,
					bodyCovered: true,
					hostContainerVisible: true,
				}),
			)
		} finally {
			insideTip.call('dispose')
		}
	} finally {
		fullscreen.destroy()
		if (oracle.document.fullscreenElement !== null) await oracle.document.exitFullscreen()
		opener.remove()
		oracle.destroy()
	}
})

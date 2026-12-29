import type { VeneerWakeEventMap, VeneerWakeInterface } from '@src/browser'
import { attempt } from '@orkestrel/contract'
import { VeneerWake } from '@src/browser'
import { createRecorder, requireValue, waitForCondition, waitForEvent } from '@orkestrel/test'
import { render, waitForFrame, sendProtocol } from '@orkestrel/test/browser'
import {
	VENEER_WAKE_EVENTS,
	createVeneerWake,
	createVeneerWakePlugin,
	VeneerRegistry,
} from '@src/browser'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { readCDPField } from '../../setupBrowser.js'

describe('VeneerWake', () => {
	it('refuses an option it does not take with WAKE_OPTIONS and leaves the host free', () => {
		const host = document.createElement('section')
		for (const text of ['{"active":true}', '{"on":7}'])
			expect(() => createVeneerWake(host, JSON.parse(text))).toThrow(
				expect.objectContaining({ code: 'WAKE_OPTIONS' }),
			)
		const engine = createVeneerWake(host)
		expect(engine.destroyed).toBe(false)
		engine.destroy()
	})

	it('exposes the hold that teardown releases, and keeps it after destruction', async () => {
		const root = render(
			'<section id="wake-hold"></section><button command="--wake" commandfor="wake-hold">Wake</button>',
		)
		const host = requireValue(root.querySelector<HTMLElement>('section'))
		const wake = createVeneerWake(host)
		const button = requireValue(root.querySelector('button'))
		const { hold } = wake
		try {
			await wake.acquire()
			expect([button.ariaPressed, button.className]).toStrictEqual(['true', 'active'])
			hold.release()
			expect([button.ariaPressed, button.className]).toStrictEqual([null, ''])
			hold.attributes.acquire(host, 'data-export-proof')
			host.setAttribute('data-export-proof', 'held')
			wake.destroy()
			expect(wake.hold).toBe(hold)
			expect(host.hasAttribute('data-export-proof')).toBe(false)
		} finally {
			wake.destroy()
			root.remove()
		}
	})

	it('stops projection and notification when an attribute reaction destroys the wake controller', async () => {
		const host = document.createElement('section')
		host.id = crypto.randomUUID()
		const wake = createVeneerWake(host)
		const changes = createRecorder<readonly [Event]>()
		host.addEventListener(VENEER_WAKE_EVENTS.change, changes.handler)
		const name = `wake-reaction-${crypto.randomUUID()}`
		customElements.define(
			name,
			class extends HTMLButtonElement {
				static get observedAttributes(): string[] {
					return ['aria-pressed']
				}
				attributeChangedCallback(): void {
					if (this.getAttribute('aria-pressed') === 'true') wake.destroy()
				}
			},
			{ extends: 'button' },
		)
		const first = document.createElement('button', { is: name })
		const later = document.createElement('button')
		for (const button of [first, later]) {
			button.setAttribute('command', '--wake')
			button.setAttribute('commandfor', host.id)
		}
		host.append(first, later)
		document.body.append(host)
		try {
			await wake.acquire()
			expect(wake.destroyed).toBe(true)
			expect.soft(first.hasAttribute('aria-pressed')).toBe(false)
			expect.soft(later.hasAttribute('aria-pressed')).toBe(false)
			expect.soft(changes.count).toBe(0)
			expect(wake.active).toBe(false)
		} finally {
			wake.destroy()
			host.remove()
		}
	})

	it('projects a button inserted by a wake change listener before acquisition settles', async () => {
		const host = document.createElement('section')
		host.id = crypto.randomUUID()
		const button = document.createElement('button')
		button.setAttribute('command', '--wake')
		button.setAttribute('commandfor', host.id)
		document.body.append(host)
		const wake = createVeneerWake(host, { on: { change: () => host.append(button) } })
		try {
			await wake.acquire()
			expect(wake.active).toBe(true)
			expect(button.getAttribute('aria-pressed')).toBe('true')
			button.setAttribute('role', 'option')
			wake.destroy()
			expect(button.hasAttribute('aria-pressed')).toBe(false)
		} finally {
			wake.destroy()
			host.remove()
		}
	})

	it('projects a button inserted by a wake error listener after intent clears', async () => {
		const host = document.createElement('section')
		host.id = crypto.randomUUID()
		const button = document.createElement('button')
		button.setAttribute('command', '--wake')
		button.setAttribute('commandfor', host.id)
		document.body.append(host)
		const errors = createRecorder<readonly [Event]>()
		const wake = createVeneerWake(host, {
			on: {
				error: (event) => {
					errors.handler(event)
					host.append(button)
				},
			},
		})
		try {
			await sendProtocol('Browser.setPermission', {
				permission: { name: 'screen-wake-lock' },
				setting: 'denied',
				origin: location.origin,
				browserContextId: readCDPField(await sendProtocol('Target.getTargetInfo'), [
					'targetInfo',
					'browserContextId',
				]),
			})
			await wake.acquire()
			expect(errors.count).toBe(1)
			expect(wake.requested).toBe(false)
			expect(button.getAttribute('aria-pressed')).toBe('false')
		} finally {
			wake.destroy()
			host.remove()
		}
	})

	beforeEach(async () => {
		const grant = {
			permissions: ['wakeLockScreen'],
			origin: location.origin,
			browserContextId: readCDPField(await sendProtocol('Target.getTargetInfo'), [
				'targetInfo',
				'browserContextId',
			]),
		}
		await sendProtocol('Browser.grantPermissions', grant)
		console.log(
			'wake-grant',
			JSON.stringify({
				browser: navigator.userAgent,
				command: 'Browser.grantPermissions',
				version: readCDPField(await sendProtocol('Browser.getVersion'), ['product']),
				...grant,
			}),
		)
	})

	afterEach(async () => {
		await sendProtocol('Browser.resetPermissions', {
			browserContextId: readCDPField(await sendProtocol('Target.getTargetInfo'), [
				'targetInfo',
				'browserContextId',
			]),
		})
	})

	it('reports a NotAllowedError DOMException and clears intent in an insecure context', async () => {
		const frame = document.createElement('iframe')
		frame.srcdoc =
			'<section id="wake-insecure"></section><button commandfor="wake-insecure" command="--wake">Keep screen on</button>'
		const loaded = waitForEvent<readonly [Event]>((listener) => {
			frame.addEventListener('load', listener)
			return () => frame.removeEventListener('load', listener)
		}, 'insecure wake frame loads')
		document.body.append(frame)
		try {
			await loaded
			const root = requireValue(frame.contentDocument)
			const realm = requireValue(root.defaultView)
			// The harness serves no insecure origin, so this frame alone reports an insecure context.
			Object.defineProperty(realm, 'isSecureContext', { value: false, configurable: true })
			expect(realm.isSecureContext).toBe(false)
			expect(realm.navigator.wakeLock).toBeInstanceOf(realm.WakeLock)
			const host = requireValue(root.querySelector('section'))
			const button = requireValue(root.querySelector('button'))
			const errors = createRecorder<readonly [VeneerWakeEventMap['error']]>()
			const wake = createVeneerWake(host, { on: { error: errors.handler } })
			try {
				await wake.acquire()
				expect(errors.count).toBe(1)
				const error = errors.calls[0]?.[0].detail.error
				expect(error).toBeInstanceOf(realm.DOMException)
				if (!(error instanceof realm.DOMException)) throw new Error('Missing wake DOMException')
				expect(error.name).toBe('NotAllowedError')
				expect(error.message).toBe('The screen wake lock needs a secure context')
				expect(wake.requested).toBe(false)
				expect(wake.active).toBe(false)
				expect(button.getAttribute('aria-pressed')).toBe('false')
			} finally {
				wake.destroy()
			}
		} finally {
			frame.remove()
		}
	})

	it('reports a NotSupportedError DOMException and clears intent when a secure context has no wake lock API', async () => {
		const frame = document.createElement('iframe')
		frame.srcdoc =
			'<section id="wake-absent"></section><button commandfor="wake-absent" command="--wake">Keep screen on</button>'
		const loaded = waitForEvent<readonly [Event]>((listener) => {
			frame.addEventListener('load', listener)
			return () => frame.removeEventListener('load', listener)
		}, 'wake frame loads')
		document.body.append(frame)
		try {
			await loaded
			const root = requireValue(frame.contentDocument)
			const realm = requireValue(root.defaultView)
			Object.defineProperty(realm.navigator, 'wakeLock', { value: undefined, configurable: true })
			expect(realm.isSecureContext).toBe(true)
			const host = requireValue(root.querySelector('section'))
			const button = requireValue(root.querySelector('button'))
			const errors = createRecorder<readonly [VeneerWakeEventMap['error']]>()
			const wake = createVeneerWake(host, { on: { error: errors.handler } })
			try {
				await wake.acquire()
				expect(errors.count).toBe(1)
				const error = errors.calls[0]?.[0].detail.error
				expect(error).toBeInstanceOf(realm.DOMException)
				if (!(error instanceof realm.DOMException)) throw new Error('Missing wake DOMException')
				expect(error.name).toBe('NotSupportedError')
				expect(error.message).toBe('This browser does not support the screen wake lock')
				expect(wake.requested).toBe(false)
				expect(wake.active).toBe(false)
				expect(button.getAttribute('aria-pressed')).toBe('false')
			} finally {
				wake.destroy()
			}
		} finally {
			frame.remove()
		}
	})

	it('preserves acquisition and release vetoes and holds independent sentinels', async () => {
		const host = document.createElement('section')
		const other = document.createElement('section')
		document.body.append(host, other)
		const changes = createRecorder<readonly [VeneerWakeEventMap['change']]>()
		const wake = createVeneerWake(host, { on: { change: changes.handler } })
		const second = createVeneerWake(other)
		try {
			host.addEventListener(VENEER_WAKE_EVENTS.acquire, (event) => event.preventDefault(), {
				once: true,
			})
			await wake.acquire()
			expect(wake.active).toBe(false)
			expect(wake.requested).toBe(false)
			expect(changes.count).toBe(0)
			await wake.acquire()
			await second.acquire()
			expect(wake.active).toBe(true)
			expect(second.active).toBe(true)
			host.addEventListener(VENEER_WAKE_EVENTS.release, (event) => event.preventDefault(), {
				once: true,
			})
			await wake.release()
			expect(wake.active).toBe(true)
			expect(wake.requested).toBe(true)
			expect(changes.count).toBe(1)
			await wake.release()
			expect(wake.active).toBe(false)
			expect(second.active).toBe(true)
			expect(changes.calls.map(([event]) => event.detail.active)).toEqual([true, false])
			console.log(
				'wake-veto-independence',
				JSON.stringify({
					preventedAcquire: true,
					preventedRelease: true,
					independent: second.active,
				}),
			)
		} finally {
			wake.destroy()
			second.destroy()
			host.remove()
			other.remove()
		}
	})

	it('requests another lock on a visible visibilitychange only while intent is retained', async () => {
		const host = document.createElement('section')
		host.id = crypto.randomUUID()
		document.body.append(host)
		const changes = createRecorder<readonly [VeneerWakeEventMap['change']]>()
		const requests = createRecorder<readonly [Event]>()
		const wake = createVeneerWake(host, {
			on: { acquire: requests.handler, change: changes.handler },
		})
		const objectGroup = crypto.randomUUID()
		try {
			await wake.acquire()
			expect(wake.active).toBe(true)
			await sendProtocol('DOM.getDocument', { depth: -1, pierce: true })
			const search = await sendProtocol('DOM.performSearch', { query: `[id="${host.id}"]` })
			const searchId = readCDPField(search, ['searchId'])
			if (typeof searchId !== 'string') throw new Error('Missing search id')
			try {
				const nodes = await sendProtocol('DOM.getSearchResults', {
					searchId,
					fromIndex: 0,
					toIndex: 1,
				})
				const ids = readCDPField(nodes, ['nodeIds'])
				const nodeId: unknown = Array.isArray(ids) ? ids[0] : undefined
				if (typeof nodeId !== 'number') throw new Error('Missing node id')
				const resolved = await sendProtocol('DOM.resolveNode', { nodeId, objectGroup })
				const hostId = readCDPField(resolved, ['object', 'objectId'])
				if (typeof hostId !== 'string') throw new Error('Missing host object')
				const prototype = await sendProtocol('Runtime.callFunctionOn', {
					objectId: hostId,
					objectGroup,
					functionDeclaration:
						'function () { return this.ownerDocument.defaultView.WakeLockSentinel.prototype }',
				})
				const prototypeObjectId = readCDPField(prototype, ['result', 'objectId'])
				if (typeof prototypeObjectId !== 'string') throw new Error('Missing sentinel prototype')
				const sentinels = await sendProtocol('Runtime.queryObjects', {
					prototypeObjectId,
					objectGroup,
				})
				const objectId = readCDPField(sentinels, ['objects', 'objectId'])
				if (typeof objectId !== 'string') throw new Error('Missing sentinel references')
				const released = await sendProtocol('Runtime.callFunctionOn', {
					objectId,
					functionDeclaration:
						'async function () { const live = this.filter(sentinel => !sentinel.released); await Promise.all(live.map(sentinel => sentinel.release())); return live.length }',
					awaitPromise: true,
					returnByValue: true,
				})
				expect(readCDPField(released, ['result', 'value'])).toBe(1)
			} finally {
				await sendProtocol('DOM.discardSearchResults', { searchId })
			}
			await waitForCondition('platform release arrives', () => changes.count === 2)
			expect(wake.requested).toBe(true)
			expect(wake.active).toBe(false)
			expect(requests.count).toBe(1)
			expect(document.visibilityState).toBe('visible')
			document.dispatchEvent(new Event('visibilitychange'))
			await waitForCondition(
				'visible document reacquires the lock',
				() => requests.count === 2 && wake.active,
			)
			await wake.toggle()
			expect(wake.requested).toBe(false)
			expect(wake.active).toBe(false)
			document.dispatchEvent(new Event('visibilitychange'))
			await waitForFrame()
			expect(requests.count).toBe(2)
			expect(wake.active).toBe(false)
		} finally {
			wake.destroy()
			host.remove()
			await sendProtocol('Runtime.releaseObjectGroup', { objectGroup })
		}
	})

	it('reads a platform sentinel release without visibility changes from focus and lifecycle probes', async () => {
		const root = render(
			'<section><button type="button" command="--wake" aria-pressed="false">Wake</button></section>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector('section'))
		host.id = crypto.randomUUID()
		const button = requireValue(host.querySelector('button'))
		button.setAttribute('commandfor', host.id)
		const changes = createRecorder<readonly [VeneerWakeEventMap['change']]>()
		const requests = createRecorder<readonly [Event]>()
		const visibility = createRecorder<readonly [string]>()
		const lifetime = new AbortController()
		document.addEventListener(
			'visibilitychange',
			() => visibility.handler(document.visibilityState),
			{ signal: lifetime.signal },
		)
		const wake = createVeneerWake(host, {
			on: { acquire: requests.handler, change: changes.handler },
		})
		try {
			await wake.acquire()
			expect(wake.active).toBe(true)
			await sendProtocol('DOM.getDocument', { depth: -1, pierce: true })
			const search = await sendProtocol('DOM.performSearch', {
				query: `[id="${host.id}"]`,
				includeUserAgentShadowDOM: true,
			})
			const searchId = readCDPField(search, ['searchId'])
			if (typeof searchId !== 'string') throw new Error('Missing search id')
			const nodes = await sendProtocol('DOM.getSearchResults', {
				searchId,
				fromIndex: 0,
				toIndex: 1,
			})
			const ids = readCDPField(nodes, ['nodeIds'])
			const nodeId: unknown = Array.isArray(ids) ? ids[0] : undefined
			if (typeof nodeId !== 'number') throw new Error('Missing node id')
			const resolved = await sendProtocol('DOM.resolveNode', { nodeId })
			const hostId = readCDPField(resolved, ['object', 'objectId'])
			if (typeof hostId !== 'string') throw new Error('Missing host object')
			const prototype = await sendProtocol('Runtime.callFunctionOn', {
				objectId: hostId,
				functionDeclaration:
					'function () { return this.ownerDocument.defaultView.WakeLockSentinel.prototype }',
			})
			const prototypeObjectId = readCDPField(prototype, ['result', 'objectId'])
			if (typeof prototypeObjectId !== 'string') throw new Error('Missing sentinel prototype')
			const sentinels = await sendProtocol('Runtime.queryObjects', { prototypeObjectId })
			const objectId = readCDPField(sentinels, ['objects', 'objectId'])
			if (typeof objectId !== 'string') throw new Error('Missing sentinel references')
			const released = await sendProtocol('Runtime.callFunctionOn', {
				objectId,
				functionDeclaration:
					'async function () { const live = this.filter(sentinel => !sentinel.released); await Promise.all(live.map(sentinel => sentinel.release())); return live.length }',
				awaitPromise: true,
				returnByValue: true,
			})
			expect(readCDPField(released, ['result', 'value'])).toBe(1)
			await waitForCondition('platform release arrives', () => changes.count === 2)
			expect(wake.active).toBe(false)
			expect(wake.requested).toBe(true)
			expect(button.getAttribute('aria-pressed')).toBe('true')
			expect(button.classList.contains('active')).toBe(true)
			expect(changes.calls.map(([event]) => event.detail.active)).toEqual([true, false])
			await sendProtocol('Emulation.setFocusEmulationEnabled', { enabled: false })
			await sendProtocol('Emulation.setFocusEmulationEnabled', { enabled: true })
			await Promise.all([
				sendProtocol('Page.setWebLifecycleState', { state: 'frozen' }),
				sendProtocol('Page.setWebLifecycleState', { state: 'active' }),
			])
			await waitForFrame()
			console.log(
				'wake-platform-release',
				JSON.stringify({
					browser: navigator.userAgent,
					active: wake.active,
					pressed: wake.requested,
					visibility: visibility.calls,
					state: document.visibilityState,
					requests: requests.count,
					changes: changes.calls.map(([event]) => event.detail.active),
					protocols: [
						'Emulation.setFocusEmulationEnabled false/true',
						'Page.setWebLifecycleState frozen/active',
					],
				}),
			)
			expect(visibility.calls).toEqual([])
			expect(requests.count).toBe(1)
			await wake.toggle()
			expect(wake.requested).toBe(false)
			expect(button.getAttribute('aria-pressed')).toBe('false')
			expect(button.classList.contains('active')).toBe(false)
			expect(requests.count).toBe(1)
			expect(changes.count).toBe(2)

			await wake.toggle()
			expect(wake.active).toBe(true)
			expect(button.getAttribute('aria-pressed')).toBe('true')
			const held = await sendProtocol('Runtime.queryObjects', { prototypeObjectId })
			const heldId = readCDPField(held, ['objects', 'objectId'])
			if (typeof heldId !== 'string') throw new Error('Missing held sentinels')
			wake.destroy()
			expect(button.getAttribute('aria-pressed')).toBe('false')
			expect(button.classList.contains('active')).toBe(false)
			await waitForFrame()
			const teardown = await sendProtocol('Runtime.callFunctionOn', {
				objectId: heldId,
				functionDeclaration:
					'function () { return { count: this.length, released: this.every(sentinel => sentinel.released) } }',
				returnByValue: true,
			})
			expect(readCDPField(teardown, ['result', 'value', 'count'])).toBeGreaterThanOrEqual(2)
			expect(readCDPField(teardown, ['result', 'value', 'released'])).toBe(true)
			expect(changes.count).toBe(3)
			console.log(
				'wake-native-teardown',
				JSON.stringify({
					browser: navigator.userAgent,
					sentinels: readCDPField(teardown, ['result', 'value']),
					changes: changes.count,
				}),
			)

			const replacement = createVeneerWake(host)
			const pending = replacement.acquire()
			replacement.destroy()
			await pending
			const remaining = await sendProtocol('Runtime.queryObjects', { prototypeObjectId })
			const remainingId = readCDPField(remaining, ['objects', 'objectId'])
			if (typeof remainingId !== 'string') throw new Error('Missing remaining sentinels')
			const live = await sendProtocol('Runtime.callFunctionOn', {
				objectId: remainingId,
				functionDeclaration:
					'function () { return this.filter(sentinel => !sentinel.released).length }',
				returnByValue: true,
			})
			expect(readCDPField(live, ['result', 'value'])).toBe(0)
			console.log(
				'wake-pending-native-teardown',
				JSON.stringify({
					browser: navigator.userAgent,
					live: readCDPField(live, ['result', 'value']),
				}),
			)
			await sendProtocol('Runtime.releaseObject', { objectId: remainingId })
			await sendProtocol('Runtime.releaseObject', { objectId: heldId })
			for (const id of [hostId, prototypeObjectId, objectId])
				await sendProtocol('Runtime.releaseObject', { objectId: id })
			await sendProtocol('DOM.discardSearchResults', { searchId })
		} finally {
			lifetime.abort()
			wake.destroy()
			await sendProtocol('Emulation.setFocusEmulationEnabled', { enabled: false })
			root.remove()
		}
	})

	it('releases a held sentinel and suppresses pending acquisition notifications on teardown', async () => {
		const host = document.createElement('section')
		document.body.append(host)
		const changes = createRecorder<readonly [Event]>()
		const errors = createRecorder<readonly [Event]>()
		host.addEventListener(VENEER_WAKE_EVENTS.change, changes.handler)
		host.addEventListener(VENEER_WAKE_EVENTS.error, errors.handler)
		const wake = createVeneerWake(host)
		try {
			await wake.acquire()
			expect(wake.active).toBe(true)
			wake.destroy()
			wake.destroy()
			await waitForFrame()
			expect(wake.active).toBe(false)
			expect(wake.requested).toBe(false)
			expect(changes.count).toBe(1)
			expect(new VeneerRegistry(document).component(createVeneerWakePlugin(), host)).toBeUndefined()
			const replacement = createVeneerWake(host)
			const pending = replacement.acquire()
			replacement.destroy()
			await pending
			await waitForFrame()
			expect(changes.count).toBe(1)
			expect(errors.count).toBe(0)
			await replacement.toggle()
			await replacement.release()
			expect(replacement.active).toBe(false)
			console.log(
				'wake-teardown',
				JSON.stringify({
					browser: navigator.userAgent,
					active: wake.active,
					changes: changes.count,
					errors: errors.count,
					pendingSuppressed: true,
				}),
			)
		} finally {
			wake.destroy()
			host.remove()
		}
	})

	it('returns an authored aria-pressed to each bound button when destroyed', async () => {
		const root = render(
			'<section id="wake-authored"><button type="button" commandfor="wake-authored" command="--wake" aria-pressed="mixed">Authored</button><button type="button" commandfor="wake-authored" command="--wake">Bare</button></section>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector('section'))
		const authored = requireValue(root.querySelector('button[aria-pressed]'))
		const bare = requireValue(root.querySelector('button:not([aria-pressed])'))
		const wake = createVeneerWake(host)
		try {
			await wake.acquire()
			expect(wake.active).toBe(true)
			// The control: the value written while the lock is held differs from the authored one.
			expect(authored.getAttribute('aria-pressed')).toBe('true')
			expect(bare.getAttribute('aria-pressed')).toBe('true')
			wake.destroy()
			expect(authored.getAttribute('aria-pressed')).toBe('mixed')
			expect(bare.hasAttribute('aria-pressed')).toBe(false)
		} finally {
			wake.destroy()
			root.remove()
		}
	})

	it('leaves a bound button whose role is not button without aria-pressed', async () => {
		const root = render(
			'<section id="wake-roles"><button type="button" commandfor="wake-roles" command="--wake">Plain</button><div role="listbox" aria-label="Actions"><button type="button" role="option" commandfor="wake-roles" command="--wake">Option</button></div></section>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector('section'))
		const plain = requireValue(root.querySelector('button:not([role])'))
		const option = requireValue(root.querySelector('button[role="option"]'))
		const wake = createVeneerWake(host)
		try {
			await wake.acquire()
			expect(wake.active).toBe(true)
			expect(plain.getAttribute('aria-pressed')).toBe('true')
			expect(option.hasAttribute('aria-pressed')).toBe(false)
			await wake.release()
			expect(plain.getAttribute('aria-pressed')).toBe('false')
			expect(option.hasAttribute('aria-pressed')).toBe(false)
			wake.destroy()
			expect(plain.hasAttribute('aria-pressed')).toBe(false)
			expect(option.hasAttribute('aria-pressed')).toBe(false)
		} finally {
			wake.destroy()
			root.remove()
		}
	})

	it('dispatches acquire and release as cancelable and change and error as not cancelable', async () => {
		const host = document.createElement('section')
		document.body.append(host)
		const seen = createRecorder<readonly [Event]>()
		for (const name of Object.values(VENEER_WAKE_EVENTS)) host.addEventListener(name, seen.handler)
		const heard = createRecorder<readonly [Event]>()
		const wake = createVeneerWake(host, {
			on: {
				acquire: heard.handler,
				release: heard.handler,
				change: heard.handler,
				error: heard.handler,
			},
		})
		try {
			await wake.acquire()
			await wake.release()
			// A shadowing own property stands in for a secure context that has no wake lock API.
			Object.defineProperty(navigator, 'wakeLock', { value: undefined, configurable: true })
			await wake.acquire()
			expect(heard.calls).toStrictEqual(seen.calls)
			const declared = [
				['acquire', true],
				['release', true],
				['change', false],
				['error', false],
			] as const
			for (const [key, cancelable] of declared) {
				const events = seen.calls.filter(([event]) => event.type === VENEER_WAKE_EVENTS[key])
				expect(events.length).toBeGreaterThan(0)
				expect(events.map(([event]) => event.cancelable)).toEqual(events.map(() => cancelable))
			}
		} finally {
			Reflect.deleteProperty(navigator, 'wakeLock')
			wake.destroy()
			host.remove()
		}
	})

	it('cancels a pending acquisition through release and ignores a request veto that destroys its controller', async () => {
		const host = document.createElement('section')
		document.body.append(host)
		const changes = createRecorder<readonly [Event]>()
		const wake = createVeneerWake(host, { on: { change: changes.handler } })
		try {
			const pending = wake.acquire()
			await wake.release()
			await pending
			expect(wake.active).toBe(false)
			expect(wake.requested).toBe(false)
			expect(changes.count).toBe(0)
			host.addEventListener(VENEER_WAKE_EVENTS.acquire, () => wake.destroy(), { once: true })
			await wake.acquire()
			expect(wake.destroyed).toBe(true)
			expect(changes.count).toBe(0)
		} finally {
			wake.destroy()
			host.remove()
		}
	})

	it.each([false, true])(
		'rolls back wake hook getters and preserves the error when cleanup throws: %s',
		(throwing) => {
			const host = document.createElement('section')
			const registry = new VeneerRegistry(document)
			const plugin = createVeneerWakePlugin()
			const context = registry.context(plugin)
			const owned = createRecorder<readonly [VeneerWakeInterface]>()
			const released = createRecorder<readonly [boolean]>()
			const failure = new Error('Hook getter failed')
			const cleanup = new Error('Release failed')
			const markup = host.outerHTML
			try {
				const result = attempt(
					() =>
						new VeneerWake(
							host,
							{
								...context,
								own: (component) => {
									context.own(component)
									owned.handler(component)
								},
								release: (component) => {
									context.release(component)
									released.handler(component.destroyed)
									if (throwing) throw cleanup
								},
							},
							{
								on: {
									get change(): never {
										throw failure
									},
								},
							},
						),
				)
				expect(result.success).toBe(false)
				if (result.success) throw new Error('Expected construction refusal')
				expect.soft(result.error).toBe(failure)
				expect.soft(requireValue(owned.calls[0]?.[0]).destroyed).toBe(true)
				expect.soft(released.calls).toEqual([[true]])
				expect.soft(registry.component(plugin, host)).toBeUndefined()
				expect(host.outerHTML).toBe(markup)
			} finally {
				for (const [component] of owned.calls) {
					attempt(() => component.destroy())
					context.release(component)
				}
				host.remove()
			}
		},
	)
})

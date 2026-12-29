import type { VeneerFullscreenEventMap, VeneerFullscreenInterface } from '@src/browser'
import { attempt } from '@orkestrel/contract'
import { VeneerFullscreen } from '@src/browser'
import { createRecorder, requireValue, waitForCondition, waitForEvent } from '@orkestrel/test'
import { render, waitForFrame } from '@orkestrel/test/browser'
import {
	VENEER_FULLSCREEN_EVENTS,
	createVeneer,
	createVeneerFullscreen,
	createVeneerFullscreenPlugin,
	VeneerRegistry,
} from '@src/browser'
import { userEvent } from 'vitest/browser'
import { describe, expect, it } from 'vitest'
import { createOracle } from '../../setupBrowser.js'

describe('VeneerFullscreen', () => {
	it('refuses an option it does not take with FULLSCREEN_OPTIONS and leaves the host free', () => {
		const host = document.createElement('section')
		for (const text of ['{"active":true}', '{"on":7}'])
			expect(() => createVeneerFullscreen(host, JSON.parse(text))).toThrow(
				expect.objectContaining({ code: 'FULLSCREEN_OPTIONS' }),
			)
		const engine = createVeneerFullscreen(host)
		expect(engine.destroyed).toBe(false)
		engine.destroy()
	})

	it('exposes the hold that teardown releases, and keeps it after destruction', () => {
		const root = render('<section></section>')
		const host = requireValue(root.querySelector<HTMLElement>('section'))
		const fullscreen = createVeneerFullscreen(host)
		const { hold } = fullscreen
		try {
			hold.attributes.acquire(host, 'data-export-proof')
			host.setAttribute('data-export-proof', 'held')
			fullscreen.destroy()
			expect(fullscreen.hold).toBe(hold)
			expect(host.hasAttribute('data-export-proof')).toBe(false)
		} finally {
			fullscreen.destroy()
			root.remove()
		}
	})

	it('stops projection and notification when an attribute reaction destroys the fullscreen controller', async () => {
		const host = document.createElement('section')
		host.id = crypto.randomUUID()
		const fullscreen = createVeneerFullscreen(host)
		const changes = createRecorder<readonly [Event]>()
		host.addEventListener(VENEER_FULLSCREEN_EVENTS.change, changes.handler)
		const name = `fullscreen-reaction-${crypto.randomUUID()}`
		customElements.define(
			name,
			class extends HTMLButtonElement {
				static get observedAttributes(): string[] {
					return ['aria-pressed']
				}
				attributeChangedCallback(): void {
					if (this.getAttribute('aria-pressed') === 'true') fullscreen.destroy()
				}
			},
			{ extends: 'button' },
		)
		const first = document.createElement('button', { is: name })
		const later = document.createElement('button')
		for (const button of [first, later]) {
			button.setAttribute('command', '--fullscreen')
			button.setAttribute('commandfor', host.id)
			button.textContent = 'Enter fullscreen'
		}
		first.addEventListener('click', () => void fullscreen.enter())
		host.append(first, later)
		document.body.append(host)
		try {
			await userEvent.click(first)
			await waitForCondition('attribute reaction destroys fullscreen', () => fullscreen.destroyed)
			expect(fullscreen.active).toBe(true)
			expect.soft(first.hasAttribute('aria-pressed')).toBe(false)
			expect.soft(later.hasAttribute('aria-pressed')).toBe(false)
			expect.soft(changes.count).toBe(0)
		} finally {
			fullscreen.destroy()
			await document.fullscreenElement?.ownerDocument.exitFullscreen()
			host.remove()
		}
	})

	it('projects a button inserted by a fullscreen change listener before entry settles', async () => {
		const host = document.createElement('section')
		host.id = crypto.randomUUID()
		const opener = document.createElement('button')
		opener.textContent = 'Enter fullscreen'
		const button = document.createElement('button')
		button.setAttribute('command', '--fullscreen')
		button.setAttribute('commandfor', host.id)
		host.append(opener)
		document.body.append(host)
		const settled = createRecorder<readonly []>()
		const fullscreen = createVeneerFullscreen(host, { on: { change: () => host.append(button) } })
		opener.addEventListener('click', async () => {
			await fullscreen.enter()
			settled.handler()
		})
		try {
			await userEvent.click(opener)
			await waitForCondition('fullscreen entry settles', () => settled.count === 1)
			expect(fullscreen.active).toBe(true)
			expect(button.getAttribute('aria-pressed')).toBe('true')
			button.setAttribute('role', 'option')
			fullscreen.destroy()
			expect(button.hasAttribute('aria-pressed')).toBe(false)
		} finally {
			fullscreen.destroy()
			await document.fullscreenElement?.ownerDocument.exitFullscreen()
			host.remove()
		}
	})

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
			host.addEventListener(VENEER_FULLSCREEN_EVENTS.enter, (event) => event.preventDefault(), {
				once: true,
			})
			await fullscreen.enter()
			expect([fullscreen.active, changes.count]).toStrictEqual([false, 0])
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
			Reflect.deleteProperty(document, 'fullscreenElement')
			Object.defineProperties(document, element ? { fullscreenElement: element } : {})
			Reflect.deleteProperty(host, 'requestFullscreen')
			Object.defineProperties(host, request ? { requestFullscreen: request } : {})
			Reflect.deleteProperty(document, 'exitFullscreen')
			Object.defineProperties(document, exit ? { exitFullscreen: exit } : {})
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
			await document.fullscreenElement?.ownerDocument.exitFullscreen()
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
			await document.fullscreenElement?.ownerDocument.exitFullscreen()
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

	it('relays the refusal of a page request that arrives while its own entry is pending', async () => {
		const host = render('<button type="button">Enter fullscreen</button>')
		document.body.append(host)
		const button = requireValue(host.querySelector('button'))
		const errors = createRecorder<readonly [VeneerFullscreenEventMap['error']]>()
		const native = createRecorder<readonly [Event]>()
		const refusals = createRecorder<readonly [unknown]>()
		const settled = createRecorder<readonly []>()
		host.addEventListener('fullscreenerror', native.handler)
		const fullscreen = createVeneerFullscreen(host, { on: { error: errors.handler } })
		button.addEventListener('click', () => {
			host.remove()
			host.requestFullscreen().catch(refusals.handler)
			document.body.append(host)
			void fullscreen.enter().then(settled.handler)
		})
		try {
			await userEvent.click(button)
			await waitForCondition('own entry settles', () => settled.count === 1)
			await waitForCondition('page refusal arrives', () => native.count === 1)
			expect(fullscreen.active).toBe(true)
			expect(refusals.count).toBe(1)
			expect.soft(errors.calls.map(([event]) => event.detail.error)).toEqual([undefined])
			await fullscreen.exit()
			open('about:blank')?.close()
			expect(navigator.userActivation.isActive).toBe(false)
			await fullscreen.enter()
			await waitForCondition('own refusal arrives', () => native.count === 2)
			expect(errors.calls.map(([event]) => event.detail.error)).toEqual([
				undefined,
				expect.any(TypeError),
			])
		} finally {
			fullscreen.destroy()
			await document.fullscreenElement?.ownerDocument.exitFullscreen()
			host.remove()
		}
	})

	it('joins a second entry to the one that runs, and proposes and refuses it one time', async () => {
		const host = document.createElement('section')
		const enters = createRecorder<readonly [Event]>()
		const errors = createRecorder<readonly [Event]>()
		const nested = createRecorder<readonly []>()
		const fullscreen = createVeneerFullscreen(host, {
			on: { enter: enters.handler, error: errors.handler },
		})
		host.addEventListener(
			VENEER_FULLSCREEN_EVENTS.enter,
			() => void fullscreen.enter().then(nested.handler),
			{ once: true },
		)
		try {
			// A host outside the document refuses each request that reaches the platform.
			await Promise.all([fullscreen.enter(), fullscreen.enter()])
			await waitForCondition('the nested entry settles', () => nested.count === 1)
			expect([enters.count, errors.count]).toStrictEqual([1, 1])
		} finally {
			fullscreen.destroy()
		}
	})

	it('runs an exit that a change listener asks for, and an entry that an error listener asks for again', async () => {
		const root = render('<section><button type="button">Enter</button></section>')
		document.body.append(root)
		const host = requireValue(root.querySelector('section'))
		const button = requireValue(root.querySelector('button'))
		const changes = createRecorder<readonly [VeneerFullscreenEventMap['change']]>()
		const errors = createRecorder<readonly [Event]>()
		const fullscreen = createVeneerFullscreen(host, {
			on: { change: changes.handler, error: errors.handler },
		})
		host.addEventListener(VENEER_FULLSCREEN_EVENTS.change, () => void fullscreen.exit(), {
			once: true,
		})
		host.addEventListener(VENEER_FULLSCREEN_EVENTS.error, () => void fullscreen.enter(), {
			once: true,
		})
		button.addEventListener('click', () => void fullscreen.enter())
		try {
			await userEvent.click(button)
			await waitForCondition('the session ends', () => changes.count === 2)
			expect(changes.calls.map(([{ detail }]) => detail.active)).toStrictEqual([true, false])
			root.remove()
			await fullscreen.enter()
			await waitForCondition('the second entry reports', () => errors.count === 2)
			expect(fullscreen.active).toBe(false)
		} finally {
			fullscreen.destroy()
			await document.fullscreenElement?.ownerDocument.exitFullscreen()
			root.remove()
		}
	})

	it('projects a session that already runs onto its buttons when a replacement controller is built', async () => {
		const root = render(
			'<section id="fullscreen-running"><button type="button" commandfor="fullscreen-running" command="--fullscreen">Fullscreen</button></section>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector('section'))
		const button = requireValue(root.querySelector('button'))
		const plugin = createVeneerFullscreenPlugin()
		const scope = createVeneer(root, { plugins: [plugin] })
		const changes = createRecorder<readonly [Event]>()
		try {
			await userEvent.click(button)
			await waitForCondition('the session shows', () => button.ariaPressed === 'true')
			const first = new VeneerRegistry(document).component(plugin, host)
			const replacement = createVeneerFullscreen(host, { on: { change: changes.handler } })
			expect(replacement).not.toBe(first)
			expect([
				replacement.active,
				button.ariaPressed,
				button.classList.contains('active'),
				changes.count,
			]).toStrictEqual([true, 'true', true, 0])
			await replacement.exit()
			expect([button.ariaPressed, button.classList.contains('active')]).toStrictEqual([
				'false',
				false,
			])
			await userEvent.click(button)
			await waitForCondition('the second session shows', () => button.ariaPressed === 'true')
			expect(button.classList.contains('active')).toBe(true)
			replacement.hold.release()
			expect([button.ariaPressed, button.classList.contains('active')]).toStrictEqual([null, false])
		} finally {
			scope.destroy()
			new VeneerRegistry(document).component(plugin, host)?.destroy()
			await document.fullscreenElement?.ownerDocument.exitFullscreen()
			root.remove()
		}
	})

	it('keeps an outer fullscreen session when its nested host exits twice before the first exit settles', async () => {
		const outer = render(
			'<section><button type="button">Outer</button><section id="fullscreen-nested"><button type="button">Nested</button></section></section>',
		)
		document.body.append(outer)
		const host = requireValue(outer.querySelector<HTMLElement>('#fullscreen-nested'))
		const [opener, nested] = Array.from(outer.querySelectorAll('button'))
		if (!opener || !nested) throw new Error('Missing fullscreen buttons')
		const session = createVeneerFullscreen(outer)
		const exits = createRecorder<readonly [Event]>()
		const changes = createRecorder<readonly [VeneerFullscreenEventMap['change']]>()
		const fullscreen = createVeneerFullscreen(host, {
			on: { exit: exits.handler, change: changes.handler },
		})
		opener.addEventListener('click', () => void session.enter())
		nested.addEventListener('click', () => void fullscreen.enter())
		try {
			await userEvent.click(opener)
			await waitForCondition('outer session enters', () => session.active)
			await userEvent.click(nested)
			await waitForCondition('nested session enters', () => fullscreen.active)
			await Promise.all([fullscreen.exit(), fullscreen.exit()])
			expect(changes.calls.map(([event]) => event.detail.active)).toEqual([true, false])
			await waitForFrame()
			expect(fullscreen.active).toBe(false)
			expect(session.active).toBe(true)
			expect(exits.count).toBe(1)
		} finally {
			fullscreen.destroy()
			session.destroy()
			await document.fullscreenElement?.ownerDocument.exitFullscreen()
			outer.remove()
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
			await document.fullscreenElement?.ownerDocument.exitFullscreen()
			host.remove()
		}
	})

	it('leaves fullscreen unrequested when an entry observer destroys the controller', async () => {
		const host = document.createElement('section')
		const errors = createRecorder<readonly [Event]>()
		host.addEventListener(VENEER_FULLSCREEN_EVENTS.error, errors.handler)
		const fullscreen = createVeneerFullscreen(host)
		host.addEventListener(VENEER_FULLSCREEN_EVENTS.enter, () => fullscreen.destroy(), {
			once: true,
		})
		await fullscreen.enter()
		expect(fullscreen.destroyed).toBe(true)
		expect(errors.count).toBe(0)
	})

	it('projects aria-pressed onto bound buttons on change when no scope lists the plugin', async () => {
		const root = render(
			'<section id="fullscreen-factory"><button type="button" commandfor="fullscreen-factory" command="--fullscreen" aria-pressed="false">Fullscreen</button></section>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector('section'))
		const button = requireValue(root.querySelector('button'))
		const changes = createRecorder<readonly [VeneerFullscreenEventMap['change']]>()
		const fullscreen = createVeneerFullscreen(host, { on: { change: changes.handler } })
		button.addEventListener('click', () => {
			void fullscreen.toggle()
		})
		try {
			await userEvent.click(button)
			await waitForCondition('fullscreen entry arrives', () => changes.count === 1)
			expect(fullscreen.active).toBe(true)
			expect(button.getAttribute('aria-pressed')).toBe('true')
			await userEvent.click(button)
			await waitForCondition('fullscreen exit arrives', () => changes.count === 2)
			expect(button.getAttribute('aria-pressed')).toBe('false')
		} finally {
			fullscreen.destroy()
			await document.fullscreenElement?.ownerDocument.exitFullscreen()
			root.remove()
		}
	})

	it('returns an authored aria-pressed to each bound button when destroyed', async () => {
		const root = render(
			'<section id="fullscreen-authored"><button type="button" commandfor="fullscreen-authored" command="--fullscreen" class="btn active" aria-pressed="mixed">Authored</button><button type="button" commandfor="fullscreen-authored" command="--fullscreen">Bare</button></section>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector('section'))
		const authored = requireValue(root.querySelector('button[aria-pressed]'))
		const bare = requireValue(root.querySelector('button:not([aria-pressed])'))
		const changes = createRecorder<readonly [VeneerFullscreenEventMap['change']]>()
		const fullscreen = createVeneerFullscreen(host, { on: { change: changes.handler } })
		bare.addEventListener('click', () => {
			void fullscreen.toggle()
		})
		try {
			await userEvent.click(bare)
			await waitForCondition('fullscreen entry arrives', () => changes.count === 1)
			// The control: the value written while the host is fullscreen differs from the authored one.
			expect(authored.getAttribute('aria-pressed')).toBe('true')
			expect(bare.getAttribute('aria-pressed')).toBe('true')
			expect(bare.classList.contains('active')).toBe(true)
			fullscreen.destroy()
			await waitForFrame()
			await waitForFrame()
			expect(fullscreen.active).toBe(true)
			expect([authored.className, bare.className]).toStrictEqual(['btn active', ''])
			expect(authored.getAttribute('aria-pressed')).toBe('mixed')
			expect(bare.hasAttribute('aria-pressed')).toBe(false)
		} finally {
			fullscreen.destroy()
			await document.fullscreenElement?.ownerDocument.exitFullscreen()
			root.remove()
		}
	})

	it('leaves a bound button whose role is not button without aria-pressed', async () => {
		const root = render(
			'<section id="fullscreen-option"><button type="button" commandfor="fullscreen-option" command="--fullscreen">Plain</button><div role="listbox" aria-label="Actions"><button type="button" role="option" commandfor="fullscreen-option" command="--fullscreen">Option</button></div></section>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector('section'))
		const plain = requireValue(root.querySelector('button:not([role])'))
		const option = requireValue(root.querySelector('button[role="option"]'))
		const changes = createRecorder<readonly [VeneerFullscreenEventMap['change']]>()
		const fullscreen = createVeneerFullscreen(host, { on: { change: changes.handler } })
		plain.addEventListener('click', () => {
			void fullscreen.toggle()
		})
		try {
			await userEvent.click(plain)
			await waitForCondition('fullscreen entry arrives', () => changes.count === 1)
			expect(plain.getAttribute('aria-pressed')).toBe('true')
			expect(option.hasAttribute('aria-pressed')).toBe(false)
			fullscreen.destroy()
			expect(plain.hasAttribute('aria-pressed')).toBe(false)
			expect(option.hasAttribute('aria-pressed')).toBe(false)
		} finally {
			fullscreen.destroy()
			await document.fullscreenElement?.ownerDocument.exitFullscreen()
			root.remove()
		}
	})

	it('dispatches enter and exit as cancelable and change and error as not cancelable', async () => {
		const host = document.createElement('section')
		const detached = document.createElement('section')
		document.body.append(host)
		const seen = createRecorder<readonly [Event]>()
		for (const target of [host, detached])
			for (const name of Object.values(VENEER_FULLSCREEN_EVENTS))
				target.addEventListener(name, seen.handler)
		const heard = createRecorder<readonly [Event]>()
		const on = {
			enter: heard.handler,
			exit: heard.handler,
			change: heard.handler,
			error: heard.handler,
		}
		const fullscreen = createVeneerFullscreen(host, { on })
		const orphan = createVeneerFullscreen(detached, { on })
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
			await fullscreen.exit()
			// A disconnected host refuses the request, which the error event reports.
			await orphan.enter()
			expect(heard.calls).toStrictEqual(seen.calls)
			const declared = [
				['enter', true],
				['exit', true],
				['change', false],
				['error', false],
			] as const
			for (const [key, cancelable] of declared) {
				const events = seen.calls.filter(([event]) => event.type === VENEER_FULLSCREEN_EVENTS[key])
				expect(events.length).toBeGreaterThan(0)
				expect(events.map(([event]) => event.cancelable)).toEqual(events.map(() => cancelable))
			}
		} finally {
			fullscreen.destroy()
			orphan.destroy()
			Reflect.deleteProperty(document, 'fullscreenElement')
			Object.defineProperties(document, element ? { fullscreenElement: element } : {})
			Reflect.deleteProperty(host, 'requestFullscreen')
			Object.defineProperties(host, request ? { requestFullscreen: request } : {})
			Reflect.deleteProperty(document, 'exitFullscreen')
			Object.defineProperties(document, exit ? { exitFullscreen: exit } : {})
			host.remove()
		}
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
			await oracle.document.fullscreenElement?.ownerDocument.exitFullscreen()
			opener.remove()
			oracle.destroy()
		}
	})

	it.each([false, true])(
		'rolls back fullscreen hook getters and preserves the error when cleanup throws: %s',
		(throwing) => {
			const host = document.createElement('section')
			const registry = new VeneerRegistry(document)
			const plugin = createVeneerFullscreenPlugin()
			const context = registry.context(plugin)
			const owned = createRecorder<readonly [VeneerFullscreenInterface]>()
			const released = createRecorder<readonly [boolean]>()
			const failure = new Error('Hook getter failed')
			const cleanup = new Error('Release failed')
			const markup = host.outerHTML
			try {
				const result = attempt(
					() =>
						new VeneerFullscreen(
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

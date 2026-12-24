import type { VeneerModeEventMap } from '@src/browser'
import { createRecorder, createTeardown, requireValue, waitForCondition } from '@orkestrel/test'
import { render, sendProtocol } from '@orkestrel/test/browser'
import {
	VENEER_MODE_CHOICES,
	VENEER_MODE_DEFAULTS,
	VENEER_MODE_EVENTS,
	VeneerMode,
	VeneerRegistry,
	createVeneer,
	createVeneerMode,
	createVeneerModePlugin,
} from '@src/browser'
import { ATTRIBUTE_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { CONSTRUCTION_CLEANUP_CASES, exerciseConstructionRollback } from '../../setupBrowser.js'
import sheetURL from 'bootstrap/dist/css/bootstrap.css?url'

const HOST = ATTRIBUTE_NAMES.veneer.mode.host
const BODY = Object.freeze({ light: 'rgb(255, 255, 255)', dark: 'rgb(33, 37, 41)' })
// The dev server serves the source entry, so a page's module script imports the engine by address.
const ENTRY = new URL('../../../src/browser/index.ts', import.meta.url).href
const teardown = createTeardown()

describe('VeneerMode', () => {
	afterEach(async () => {
		await teardown.destroy()
		await sendProtocol('Emulation.setEmulatedMedia', { features: [] })
	})

	it.each(['light', 'dark'] as const)(
		'resolves system to an emulated %s preference and each Bootstrap mode to itself',
		async (preference) => {
			await sendProtocol('Emulation.setEmulatedMedia', {
				features: [{ name: 'prefers-color-scheme', value: preference }],
			})
			const readings = [undefined, ...VENEER_MODE_CHOICES].map((choice) => {
				const host = document.createElement('section')
				const engine = createVeneerMode(host, choice === undefined ? {} : { choice })
				teardown.add(() => engine.destroy())
				return [engine.choice, engine.mode, host.getAttribute('data-bs-theme')]
			})
			expect(readings).toStrictEqual([
				['system', preference, preference],
				['light', 'light', 'light'],
				['dark', 'dark', 'dark'],
				['system', preference, preference],
			])
		},
	)

	it('counts a data-vn-mode value that names no choice as absent', async () => {
		await sendProtocol('Emulation.setEmulatedMedia', {
			features: [{ name: 'prefers-color-scheme', value: 'dark' }],
		})
		const root = render(
			['', 'blue', 'Light', ' light', 'light']
				.map((value) => `<section ${HOST}="${value}"></section>`)
				.join(''),
		)
		teardown.add(() => root.remove())
		const hosts = [...root.querySelectorAll<HTMLElement>(`[${HOST}]`)]
		const defaults = hosts.map((host) => {
			const engine = createVeneerMode(host)
			const reading = [engine.choice, host.getAttribute('data-bs-theme')]
			engine.destroy()
			return reading
		})
		expect(defaults).toStrictEqual([
			['system', 'dark'],
			['system', 'dark'],
			['system', 'dark'],
			['system', 'dark'],
			['light', 'light'],
		])
		// The plugin's own choice stands where the markup names none, and yields where it names one.
		const plugin = createVeneerModePlugin({ choice: 'dark' })
		const scope = createVeneer(root, { plugins: [plugin] })
		teardown.add(() => scope.destroy())
		const registry = new VeneerRegistry(document)
		expect(hosts.map((host) => registry.component(plugin, host)?.choice)).toStrictEqual([
			'dark',
			'dark',
			'dark',
			'dark',
			'light',
		])
		expect(hosts.map((host) => host.getAttribute('data-bs-theme'))).toStrictEqual([
			'dark',
			'dark',
			'dark',
			'dark',
			'light',
		])
	})

	it('resolves the choice from the default, the plugin option, the host markup, then the factory option', async () => {
		await sendProtocol('Emulation.setEmulatedMedia', {
			features: [{ name: 'prefers-color-scheme', value: 'light' }],
		})
		const root = render(
			`<section ${HOST}></section><section ${HOST}="light"></section><section></section><section ${HOST}="light"></section>`,
		)
		teardown.add(() => root.remove())
		const [bare, marked, unmarked, hooked] = [...root.querySelectorAll('section')]
		const first = requireValue(bare)
		const second = requireValue(marked)
		const plugin = createVeneerModePlugin({ choice: 'dark' })
		const scope = createVeneer(root, { plugins: [plugin] })
		teardown.add(() => scope.destroy())
		const registry = new VeneerRegistry(document)
		const booted = requireValue(registry.component(plugin, first))
		expect(VENEER_MODE_DEFAULTS.choice).toBe('system')
		expect([booted.choice, first.getAttribute('data-bs-theme')]).toStrictEqual(['dark', 'dark'])
		expect(registry.component(plugin, second)?.choice).toBe('light')
		expect(second.getAttribute('data-bs-theme')).toBe('light')
		expect(registry.component(plugin, requireValue(unmarked))).toBeUndefined()
		expect(requireValue(unmarked).hasAttribute('data-bs-theme')).toBe(false)
		// A bare factory call keeps the plugin's instance, and one with options drops the plugin's choice.
		expect(createVeneerMode(first)).toBe(booted)
		const rebuilt = createVeneerMode(first, { on: {} })
		teardown.add(() => rebuilt.destroy())
		expect(booted.destroyed).toBe(true)
		expect([rebuilt.choice, first.getAttribute('data-bs-theme')]).toStrictEqual(['system', 'light'])
		const declared = createVeneerMode(requireValue(hooked), { on: {} })
		teardown.add(() => declared.destroy())
		expect(declared.choice).toBe('light')
		const chosen = createVeneerMode(second, { choice: 'dark' })
		teardown.add(() => chosen.destroy())
		expect([chosen.choice, second.getAttribute('data-bs-theme')]).toStrictEqual(['dark', 'dark'])
	})

	it('paints the host before construction returns and dispatches no event for that paint', () => {
		const host = render('<section data-bs-theme="light"></section>')
		teardown.add(() => host.remove())
		const heard = createRecorder<readonly [Event]>()
		const hooked = createRecorder<readonly [Event]>()
		host.addEventListener(VENEER_MODE_EVENTS.change, heard.handler)
		const engine = createVeneerMode(host, { choice: 'dark', on: { change: hooked.handler } })
		teardown.add(() => engine.destroy())
		expect(host.getAttribute('data-bs-theme')).toBe('dark')
		expect(engine).toBeInstanceOf(VeneerMode)
		expect(engine.element).toBe(host)
		expect([heard.count, hooked.count]).toStrictEqual([0, 0])
		// Control: a later change reaches both listeners.
		engine.choose('light')
		expect([heard.count, hooked.count]).toStrictEqual([1, 1])
	})

	it('dispatches one change after each later choice and none for the choice in force', async () => {
		await sendProtocol('Emulation.setEmulatedMedia', {
			features: [{ name: 'prefers-color-scheme', value: 'light' }],
		})
		const root = render('<main><section></section></main>')
		teardown.add(() => root.remove())
		const host = requireValue(root.querySelector('section'))
		const painted = createRecorder<readonly [string | null]>()
		const changes = createRecorder<readonly [VeneerModeEventMap['change']]>()
		const bubbles = createRecorder<readonly [Event]>()
		root.addEventListener(VENEER_MODE_EVENTS.change, bubbles.handler)
		const engine = createVeneerMode(host, {
			on: {
				change: (event) => {
					painted.handler(host.getAttribute('data-bs-theme'))
					changes.handler(event)
				},
			},
		})
		teardown.add(() => engine.destroy())
		expect(
			(['system', 'light', 'light', 'dark', 'dark', 'system'] as const).map((choice) =>
				engine.choose(choice),
			),
		).toStrictEqual([false, true, false, true, false, true])
		// The second choice changes the choice alone: the mode stays light and the change still reports.
		expect(changes.calls.map(([event]) => event.detail)).toStrictEqual([
			{ choice: 'light', mode: 'light' },
			{ choice: 'dark', mode: 'dark' },
			{ choice: 'system', mode: 'light' },
		])
		expect(painted.calls).toStrictEqual([['light'], ['dark'], ['light']])
		expect(changes.calls.map(([event]) => event.cancelable)).toStrictEqual([false, false, false])
		expect(changes.calls.every(([event]) => event.target === host)).toBe(true)
		expect(bubbles.count).toBe(3)
		expect([engine.choice, engine.mode]).toStrictEqual(['system', 'light'])
	})

	it('follows a preference change while the choice is system and holds a fixed choice', async () => {
		await sendProtocol('Emulation.setEmulatedMedia', {
			features: [{ name: 'prefers-color-scheme', value: 'light' }],
		})
		const fixed = document.createElement('section')
		const following = document.createElement('section')
		const held = createRecorder<readonly [VeneerModeEventMap['change']]>()
		const followed = createRecorder<readonly [VeneerModeEventMap['change']]>()
		// The fixed host's query is older, so its listener ran before the following host's change.
		const light = createVeneerMode(fixed, { choice: 'light', on: { change: held.handler } })
		const system = createVeneerMode(following, { on: { change: followed.handler } })
		teardown.add(() => light.destroy())
		teardown.add(() => system.destroy())
		await sendProtocol('Emulation.setEmulatedMedia', {
			features: [{ name: 'prefers-color-scheme', value: 'dark' }],
		})
		await waitForCondition('the system choice follows to dark', () => followed.count === 1)
		expect([system.choice, system.mode, following.getAttribute('data-bs-theme')]).toStrictEqual([
			'system',
			'dark',
			'dark',
		])
		expect([light.mode, fixed.getAttribute('data-bs-theme'), held.count]).toStrictEqual([
			'light',
			'light',
			0,
		])
		// A choice taken after the change reads the preference as it stands.
		light.choose('system')
		expect(fixed.getAttribute('data-bs-theme')).toBe('dark')
		await sendProtocol('Emulation.setEmulatedMedia', {
			features: [{ name: 'prefers-color-scheme', value: 'light' }],
		})
		await waitForCondition('the system choice follows to light', () => followed.count === 2)
		expect(followed.calls.map(([event]) => event.detail)).toStrictEqual([
			{ choice: 'system', mode: 'dark' },
			{ choice: 'system', mode: 'light' },
		])
		expect(held.calls.map(([event]) => event.detail)).toStrictEqual([
			{ choice: 'system', mode: 'dark' },
			{ choice: 'system', mode: 'light' },
		])
	})

	it('restores the authored mode on destroy only while the host carries its last write', () => {
		const root = render(
			'<section></section><section data-bs-theme="light"></section><section data-bs-theme="light"></section>',
		)
		teardown.add(() => root.remove())
		const hosts = [...root.querySelectorAll('section')]
		const engines = hosts.map((host) => createVeneerMode(host, { choice: 'dark' }))
		expect(hosts.map((host) => host.getAttribute('data-bs-theme'))).toStrictEqual([
			'dark',
			'dark',
			'dark',
		])
		requireValue(hosts[2]).setAttribute('data-bs-theme', 'harbor')
		for (const engine of engines) engine.destroy()
		expect(hosts.map((host) => host.getAttribute('data-bs-theme'))).toStrictEqual([
			null,
			'light',
			'harbor',
		])
		// A second destroy writes nothing.
		requireValue(hosts[1]).setAttribute('data-bs-theme', 'dark')
		requireValue(engines[1]).destroy()
		expect(requireValue(hosts[1]).getAttribute('data-bs-theme')).toBe('dark')
	})

	it('stops following the preference and refuses a choice after destroy', async () => {
		await sendProtocol('Emulation.setEmulatedMedia', {
			features: [{ name: 'prefers-color-scheme', value: 'light' }],
		})
		const host = document.createElement('section')
		const heard = createRecorder<readonly [Event]>()
		host.addEventListener(VENEER_MODE_EVENTS.change, heard.handler)
		const engine = createVeneerMode(host)
		expect(host.getAttribute('data-bs-theme')).toBe('light')
		// The witness's query is newer, so its change arrives after the destroyed engine's would have.
		const witness = createVeneerMode(document.createElement('section'))
		teardown.add(() => witness.destroy())
		engine.destroy()
		await sendProtocol('Emulation.setEmulatedMedia', {
			features: [{ name: 'prefers-color-scheme', value: 'dark' }],
		})
		await waitForCondition('the live engine follows to dark', () => witness.mode === 'dark')
		expect([host.hasAttribute('data-bs-theme'), engine.mode, heard.count]).toStrictEqual([
			false,
			'light',
			0,
		])
		expect([engine.choose('dark'), engine.choice, engine.destroyed]).toStrictEqual([
			false,
			'system',
			true,
		])
		expect(host.hasAttribute('data-bs-theme')).toBe(false)
		expect(new VeneerRegistry(document).component(createVeneerModePlugin(), host)).toBeUndefined()
	})

	it('writes data-bs-theme alone and leaves storage and cookies as they stood', async () => {
		const host = render(`<section ${HOST}="light" class="card"><button>Dark</button></section>`)
		teardown.add(() => host.remove())
		const before = [
			{ ...localStorage },
			{ ...sessionStorage },
			document.cookie,
			await indexedDB.databases(),
			await caches.keys(),
		]
		const observer = new MutationObserver(() => undefined)
		observer.observe(host, {
			attributes: true,
			characterData: true,
			childList: true,
			subtree: true,
		})
		const engine = createVeneerMode(host)
		for (const choice of ['dark', 'system', 'light'] as const) engine.choose(choice)
		engine.destroy()
		const records = observer.takeRecords()
		observer.disconnect()
		expect(records.length).toBeGreaterThan(0)
		expect(
			records.filter(
				(record) => record.target !== host || record.attributeName !== 'data-bs-theme',
			),
		).toStrictEqual([])
		expect([
			{ ...localStorage },
			{ ...sessionStorage },
			document.cookie,
			await indexedDB.databases(),
			await caches.keys(),
		]).toStrictEqual(before)
	})

	it('stops reporting when an attribute reaction destroys the engine or chooses again', () => {
		const name = `mode-reaction-${crypto.randomUUID()}`
		const reactions = createRecorder<readonly [string | null]>()
		customElements.define(
			name,
			class extends HTMLElement {
				static get observedAttributes(): string[] {
					return ['data-bs-theme']
				}
				attributeChangedCallback(_name: string, _from: string | null, to: string | null): void {
					reactions.handler(to)
					if (to !== 'dark') return
					const engine = new VeneerRegistry(document).component(createVeneerModePlugin(), this)
					if (this.id === 'destroys') engine?.destroy()
					else engine?.choose('light')
				}
			},
		)
		const readings = ['destroys', 'chooses'].map((id) => {
			const host = document.createElement(name)
			host.id = id
			const changes = createRecorder<readonly [VeneerModeEventMap['change']]>()
			const engine = createVeneerMode(host, { choice: 'system', on: { change: changes.handler } })
			teardown.add(() => engine.destroy())
			engine.choose('dark')
			return [
				host.getAttribute('data-bs-theme'),
				engine.destroyed,
				changes.calls.map(([event]) => event.detail),
			]
		})
		expect(reactions.calls.filter(([value]) => value === 'dark')).toHaveLength(2)
		expect(readings).toStrictEqual([
			[null, true, []],
			['light', false, [{ choice: 'light', mode: 'light' }]],
		])
	})

	it.each(CONSTRUCTION_CLEANUP_CASES)(
		'rolls back a throwing hook getter and preserves the original error: cleanup=%s',
		(throwing) => {
			const host = render('<section data-bs-theme="light"></section>')
			teardown.add(() => host.remove())
			expect(
				exerciseConstructionRollback(
					host,
					createVeneerModePlugin(),
					(context, failure) =>
						new VeneerMode(host, context, {
							choice: 'dark',
							on: {
								get change() {
									if (failure) throw failure
									return () => undefined
								},
							},
						}),
					throwing,
				),
			).toEqual({
				original: true,
				destroyed: [true],
				released: [[true]],
				retained: undefined,
				restored: true,
				recovered: true,
			})
		},
	)

	it.each([
		['no engine', 'light', '', null, BODY.light],
		['no engine', 'dark', '', null, BODY.light],
		[
			'a classic head script',
			'light',
			'<script>parent.createVeneerMode(document.documentElement)</script>',
			'light',
			BODY.light,
		],
		[
			'a classic head script',
			'dark',
			'<script>parent.createVeneerMode(document.documentElement)</script>',
			'dark',
			BODY.dark,
		],
		[
			'a render-blocking head module',
			'light',
			`<script type="module" blocking="render">import { createVeneerMode } from '${ENTRY}'; createVeneerMode(document.documentElement)</script>`,
			'light',
			BODY.light,
		],
		[
			'a render-blocking head module',
			'dark',
			`<script type="module" blocking="render">import { createVeneerMode } from '${ENTRY}'; createVeneerMode(document.documentElement)</script>`,
			'dark',
			BODY.dark,
		],
	] as const)(
		'reads the first animation frame of a page with %s under a %s preference',
		async (_script, preference, script, mode, background) => {
			await sendProtocol('Emulation.setEmulatedMedia', {
				features: [{ name: 'prefers-color-scheme', value: preference }],
			})
			// A classic script reaches the engine as a page that bundled it would: through a global.
			Reflect.set(window, 'createVeneerMode', createVeneerMode)
			teardown.add(() => {
				Reflect.deleteProperty(window, 'createVeneerMode')
			})
			const frame = document.createElement('iframe')
			frame.srcdoc = `<!doctype html><html lang="en"><head><title>Dispatch</title><link rel="stylesheet" href="${new URL(sheetURL, location.href).href}"><script>requestAnimationFrame(() => { window.reading = [document.documentElement.getAttribute('data-bs-theme'), getComputedStyle(document.body).backgroundColor] })</script>${script}</head><body><p>Northbound dispatch</p></body></html>`
			teardown.add(() => frame.remove())
			document.body.append(frame)
			await waitForCondition(
				'the page reads its first animation frame',
				() => Reflect.has(requireValue(frame.contentWindow), 'reading'),
				{ budget: 10000 },
			)
			// The reading is an array of the frame's realm, so its prototype is not this realm's.
			expect(Reflect.get(requireValue(frame.contentWindow), 'reading')).toEqual([mode, background])
		},
	)
})

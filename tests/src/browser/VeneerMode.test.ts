import modeMatrix from '../../fixtures/matrices/mode.md?raw'
import type { MatrixCase } from '@orkestrel/test'
import type { VeneerModeEventMap } from '@src/browser'
import {
	buildMatrixSubjects,
	createRecorder,
	createTeardown,
	filterMatrixRows,
	parseMatrix,
	replaceMatrixOutcome,
	requireValue,
	scanMatrixCases,
	waitForCondition,
} from '@orkestrel/test'
import { readProtocolNode, render, sendProtocol } from '@orkestrel/test/browser'
import {
	VENEER_MODE_CHOICES,
	VENEER_MODE_DEFAULTS,
	VENEER_MODE_EVENTS,
	VeneerHold,
	VeneerMode,
	VeneerRegistry,
	createVeneer,
	createVeneerMode,
	createVeneerModePlugin,
} from '@src/browser'
import { ATTRIBUTE_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { userEvent } from 'vitest/browser'
import {
	CONSTRUCTION_CLEANUP_CASES,
	countCDPListeners,
	exerciseConstructionRollback,
	readCDPField,
} from '../../setupBrowser.js'
import sheetURL from 'bootstrap/dist/css/bootstrap.css?url'

const HOST = ATTRIBUTE_NAMES.veneer.mode.host
const PRINT = ATTRIBUTE_NAMES.veneer.mode.print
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

	it('refuses an option it does not take with MODE_OPTIONS and leaves the host free', () => {
		const host = document.createElement('section')
		for (const text of ['{"mode":"dark"}', '{"choice":"sepia"}', '{"print":"system"}', '{"on":7}'])
			expect(() => createVeneerMode(host, JSON.parse(text))).toThrow(
				expect.objectContaining({ code: 'MODE_OPTIONS' }),
			)
		const engine = createVeneerMode(host)
		expect(engine.destroyed).toBe(false)
		engine.destroy()
	})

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
		engine.select('light')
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
				engine.select(choice),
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
		light.select('system')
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
		expect([engine.select('dark'), engine.choice, engine.destroyed]).toStrictEqual([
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
		const changes = createRecorder<readonly [VeneerModeEventMap['change']]>()
		const engine = createVeneerMode(host, { on: { change: changes.handler } })
		for (const choice of ['dark', 'system', 'light'] as const) engine.select(choice)
		engine.destroy()
		expect(changes.count).toBe(3)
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

	it('stops reporting when an attribute reaction destroys the engine or chooses again', async () => {
		// The system choice paints the preference, so an earlier dark one would react a third time.
		await sendProtocol('Emulation.setEmulatedMedia', {
			features: [{ name: 'prefers-color-scheme', value: 'light' }],
		})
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
					else engine?.select('light')
				}
			},
		)
		const readings = ['destroys', 'chooses'].map((id) => {
			const host = document.createElement(name)
			host.id = id
			const changes = createRecorder<readonly [VeneerModeEventMap['change']]>()
			const engine = createVeneerMode(host, { choice: 'system', on: { change: changes.handler } })
			teardown.add(() => engine.destroy())
			engine.select('dark')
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

	it('paints the print mode while the page prints, then the resolved mode, and dispatches no change', async () => {
		const host = render('<section></section>')
		teardown.add(() => host.remove())
		const heard = createRecorder<readonly [Event]>()
		const printed = createRecorder<readonly [readonly unknown[]]>()
		host.addEventListener(VENEER_MODE_EVENTS.change, heard.handler)
		const engine = createVeneerMode(host, { choice: 'dark', print: 'light' })
		teardown.add(() => engine.destroy())
		const media = new AbortController()
		teardown.add(() => media.abort())
		const query = matchMedia('print')
		// The query changes as the browser lays the page out for paper, between the two print events.
		query.addEventListener(
			'change',
			() =>
				printed.handler([
					query.matches,
					host.getAttribute('data-bs-theme'),
					engine.choice,
					engine.mode,
				]),
			{ signal: media.signal },
		)
		const writes = createRecorder<readonly [readonly MutationRecord[], MutationObserver]>()
		const observer = new MutationObserver(writes.handler)
		observer.observe(host, { attributes: true, attributeOldValue: true })
		teardown.add(() => observer.disconnect())
		expect(host.getAttribute('data-bs-theme')).toBe('dark')
		await sendProtocol('Page.printToPDF')
		expect(printed.calls).toStrictEqual([
			[[true, 'light', 'dark', 'dark']],
			[[false, 'dark', 'dark', 'dark']],
		])
		expect(
			writes.calls.flatMap(([records]) =>
				records.map((record) => [record.attributeName, record.oldValue]),
			),
		).toStrictEqual([
			['data-bs-theme', 'dark'],
			['data-bs-theme', 'light'],
		])
		expect([host.getAttribute('data-bs-theme'), engine.choice, engine.mode]).toStrictEqual([
			'dark',
			'dark',
			'dark',
		])
		expect(heard.count).toBe(0)
	})

	it('counts a data-vn-mode-print value that names no mode as absent', () => {
		const root = render(
			['', 'blue', 'Light', ' light', 'system', 'light']
				.map((value) => `<section ${PRINT}="${value}"></section>`)
				.join(''),
		)
		teardown.add(() => root.remove())
		const hosts = [...root.querySelectorAll<HTMLElement>(`[${PRINT}]`)]
		for (const host of hosts) {
			const engine = createVeneerMode(host, { choice: 'dark' })
			teardown.add(() => engine.destroy())
		}
		dispatchEvent(new Event('beforeprint'))
		expect(hosts.map((host) => host.getAttribute('data-bs-theme'))).toStrictEqual([
			'dark',
			'dark',
			'dark',
			'dark',
			'dark',
			'light',
		])
	})

	it('lays the host print markup over the print mode of the plugin', () => {
		const root = render(
			`<section ${HOST}="light" ${PRINT}="light"></section><section ${HOST}="light"></section>`,
		)
		teardown.add(() => root.remove())
		const scope = createVeneer(root, { plugins: [createVeneerModePlugin({ print: 'dark' })] })
		teardown.add(() => scope.destroy())
		dispatchEvent(new Event('beforeprint'))
		expect(
			[...root.querySelectorAll('section')].map((host) => host.getAttribute('data-bs-theme')),
		).toStrictEqual(['light', 'dark'])
	})

	it('resolves the print mode from the plugin option or the host markup, then the factory option', () => {
		const root = render(
			`<section ${HOST}="dark"></section><section ${HOST}="dark" ${PRINT}="light"></section><section ${HOST}="light" ${PRINT}="light"></section>`,
		)
		teardown.add(() => root.remove())
		const hosts = [...root.querySelectorAll('section')]
		const [bare, marked, chosen] = hosts
		const first = requireValue(bare)
		const scope = createVeneer(first, { plugins: [createVeneerModePlugin({ print: 'light' })] })
		teardown.add(() => scope.destroy())
		const declared = createVeneerMode(requireValue(marked))
		teardown.add(() => declared.destroy())
		const overridden = createVeneerMode(requireValue(chosen), { print: 'dark' })
		teardown.add(() => overridden.destroy())
		dispatchEvent(new Event('beforeprint'))
		expect(hosts.map((host) => host.getAttribute('data-bs-theme'))).toStrictEqual([
			'light',
			'light',
			'dark',
		])
		dispatchEvent(new Event('afterprint'))
		expect(hosts.map((host) => host.getAttribute('data-bs-theme'))).toStrictEqual([
			'dark',
			'dark',
			'light',
		])
		// A factory call that passes options on the plugin's host drops the plugin's print mode.
		const rebuilt = createVeneerMode(first, { on: {} })
		teardown.add(() => rebuilt.destroy())
		dispatchEvent(new Event('beforeprint'))
		expect(first.getAttribute('data-bs-theme')).toBe('dark')
	})

	it("follows the print events of the host's own window", () => {
		const frame = document.createElement('iframe')
		document.body.append(frame)
		teardown.add(() => frame.remove())
		const realm = requireValue(frame.contentWindow)
		const host = requireValue(frame.contentDocument).documentElement
		const engine = createVeneerMode(host, { choice: 'dark', print: 'light' })
		teardown.add(() => engine.destroy())
		dispatchEvent(new Event('beforeprint'))
		expect(host.getAttribute('data-bs-theme')).toBe('dark')
		realm.dispatchEvent(new Event('beforeprint'))
		expect(host.getAttribute('data-bs-theme')).toBe('light')
	})

	it('keeps the print mode through a choice taken while the page prints and paints that choice after it', async () => {
		const host = render('<section></section>')
		teardown.add(() => host.remove())
		const changes = createRecorder<readonly [VeneerModeEventMap['change']]>()
		const engine = createVeneerMode(host, {
			choice: 'light',
			print: 'light',
			on: { change: changes.handler },
		})
		teardown.add(() => engine.destroy())
		const chosen = createRecorder<readonly [readonly unknown[]]>()
		matchMedia('print').addEventListener(
			'change',
			() =>
				chosen.handler([
					engine.select('dark'),
					engine.choice,
					engine.mode,
					host.getAttribute('data-bs-theme'),
				]),
			{ once: true },
		)
		await sendProtocol('Page.printToPDF')
		expect(chosen.calls).toStrictEqual([[[true, 'dark', 'dark', 'light']]])
		expect(changes.calls.map(([event]) => event.detail)).toStrictEqual([
			{ choice: 'dark', mode: 'dark' },
		])
		expect(host.getAttribute('data-bs-theme')).toBe('dark')
	})

	it('keeps the print mode through a preference change and paints the followed mode after the print', async () => {
		await sendProtocol('Emulation.setEmulatedMedia', {
			features: [{ name: 'prefers-color-scheme', value: 'light' }],
		})
		const host = document.createElement('section')
		const changes = createRecorder<readonly [VeneerModeEventMap['change']]>()
		const engine = createVeneerMode(host, { print: 'light', on: { change: changes.handler } })
		teardown.add(() => engine.destroy())
		// The protocol holds a second command until a print ends, so the events are dispatched here.
		dispatchEvent(new Event('beforeprint'))
		await sendProtocol('Emulation.setEmulatedMedia', {
			features: [{ name: 'prefers-color-scheme', value: 'dark' }],
		})
		await waitForCondition('the system choice follows to dark', () => changes.count === 1)
		expect([engine.choice, engine.mode, host.getAttribute('data-bs-theme')]).toStrictEqual([
			'system',
			'dark',
			'light',
		])
		dispatchEvent(new Event('afterprint'))
		expect(host.getAttribute('data-bs-theme')).toBe('dark')
		expect(changes.calls.map(([event]) => event.detail)).toStrictEqual([
			{ choice: 'system', mode: 'dark' },
		])
	})

	it('paints the mode of the choice on the one afterprint that follows a repeated beforeprint', () => {
		const host = document.createElement('section')
		const engine = createVeneerMode(host, { choice: 'dark', print: 'light' })
		teardown.add(() => engine.destroy())
		dispatchEvent(new Event('beforeprint'))
		dispatchEvent(new Event('beforeprint'))
		expect(host.getAttribute('data-bs-theme')).toBe('light')
		dispatchEvent(new Event('afterprint'))
		expect(host.getAttribute('data-bs-theme')).toBe('dark')
	})

	it('restores the authored mode on destroy during a print only while the host carries the print mode', () => {
		const root = render(
			'<section></section><section data-bs-theme="harbor"></section><section data-bs-theme="harbor"></section>',
		)
		teardown.add(() => root.remove())
		const hosts = [...root.querySelectorAll('section')]
		const engines = hosts.map((host) => createVeneerMode(host, { choice: 'dark', print: 'light' }))
		dispatchEvent(new Event('beforeprint'))
		expect(hosts.map((host) => host.getAttribute('data-bs-theme'))).toStrictEqual([
			'light',
			'light',
			'light',
		])
		// The page's own write is the mode the choice resolves to, which is not the engine's last write.
		requireValue(hosts[2]).setAttribute('data-bs-theme', 'dark')
		for (const engine of engines) engine.destroy()
		expect(hosts.map((host) => host.getAttribute('data-bs-theme'))).toStrictEqual([
			null,
			'harbor',
			'dark',
		])
		dispatchEvent(new Event('afterprint'))
		dispatchEvent(new Event('beforeprint'))
		expect(hosts.map((host) => host.getAttribute('data-bs-theme'))).toStrictEqual([
			null,
			'harbor',
			'dark',
		])
	})

	it('settles an attribute reaction to the print write that destroys the engine or chooses again', async () => {
		await sendProtocol('Emulation.setEmulatedMedia', {
			features: [{ name: 'prefers-color-scheme', value: 'dark' }],
		})
		const name = `mode-print-${crypto.randomUUID()}`
		customElements.define(
			name,
			class extends HTMLElement {
				static get observedAttributes(): string[] {
					return ['data-bs-theme']
				}
				attributeChangedCallback(_name: string, _from: string | null, to: string | null): void {
					if (to !== 'light') return
					const engine = new VeneerRegistry(document).component(createVeneerModePlugin(), this)
					if (this.id === 'destroys') engine?.destroy()
					else engine?.select('system')
				}
			},
		)
		const hosts = ['destroys', 'chooses'].map((id) => {
			const host = document.createElement(name)
			host.id = id
			return host
		})
		const changes = createRecorder<readonly [VeneerModeEventMap['change']]>()
		const engines = hosts.map((host) =>
			createVeneerMode(host, { choice: 'dark', print: 'light', on: { change: changes.handler } }),
		)
		for (const engine of engines) teardown.add(() => engine.destroy())
		dispatchEvent(new Event('beforeprint'))
		expect(hosts.map((host) => host.getAttribute('data-bs-theme'))).toStrictEqual([null, 'light'])
		dispatchEvent(new Event('afterprint'))
		expect(hosts.map((host) => host.getAttribute('data-bs-theme'))).toStrictEqual([null, 'dark'])
		expect(engines.map((engine) => [engine.destroyed, engine.choice])).toStrictEqual([
			[true, 'dark'],
			[false, 'system'],
		])
		expect(changes.calls.map(([event]) => event.detail)).toStrictEqual([
			{ choice: 'system', mode: 'dark' },
		])
	})

	it('adds one listener for each print event with a print mode, none without one, and removes both on destroy', async () => {
		const root = render('<section></section><section></section>')
		teardown.add(() => root.remove())
		const [plain, printing] = [...root.querySelectorAll('section')]
		const resolved = await sendProtocol('DOM.resolveNode', { nodeId: await readProtocolNode(root) })
		const owner = await sendProtocol('Runtime.callFunctionOn', {
			objectId: readCDPField(resolved, ['object', 'objectId']),
			functionDeclaration: 'function () { return this.ownerDocument.defaultView }',
		})
		const objectId = readCDPField(owner, ['result', 'objectId'])
		const idle = await sendProtocol('DOMDebugger.getEventListeners', { objectId })
		const bare = createVeneerMode(requireValue(plain), { choice: 'dark' })
		teardown.add(() => bare.destroy())
		const without = await sendProtocol('DOMDebugger.getEventListeners', { objectId })
		const engine = createVeneerMode(requireValue(printing), { choice: 'dark', print: 'light' })
		teardown.add(() => engine.destroy())
		const listening = await sendProtocol('DOMDebugger.getEventListeners', { objectId })
		dispatchEvent(new Event('beforeprint'))
		expect(plain?.getAttribute('data-bs-theme')).toBe('dark')
		engine.destroy()
		const released = await sendProtocol('DOMDebugger.getEventListeners', { objectId })
		await sendProtocol('Runtime.releaseObject', { objectId })
		expect(
			[idle, without, listening, released].map((reading) => [
				countCDPListeners(reading, 'beforeprint'),
				countCDPListeners(reading, 'afterprint'),
			]),
		).toStrictEqual([
			[0, 0],
			[0, 0],
			[1, 1],
			[0, 0],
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

	it('projects aria-pressed and active onto matching --mode buttons at construction, on change, and for later buttons, and restores authored values on destroy', () => {
		const root = render(
			`<section id="mode-host-a" ${HOST}="dark"></section>` +
				'<section id="mode-host-b"></section>' +
				'<div role="group">' +
				'<button type="button" command="--mode" commandfor="mode-host-a" value="light" class="btn active" aria-pressed="true">Light</button>' +
				'<button type="button" command="--mode" commandfor="mode-host-a" value="dark" class="btn">Dark</button>' +
				'<button type="button" command="--mode" commandfor="mode-host-a" value="system" class="btn" aria-pressed="false">System</button>' +
				'<button type="button" command="--mode" commandfor="mode-host-a" value="sepia" class="btn">Sepia</button>' +
				'<button type="button" command="--mode" commandfor="mode-host-a" value="dark" role="option" class="btn">Option</button>' +
				'<button type="button" command="--mode" commandfor="mode-host-b" value="light" class="btn">Other light</button>' +
				'</div>',
		)
		document.body.append(root)
		teardown.add(() => root.remove())
		const hostA = requireValue(root.querySelector<HTMLElement>('#mode-host-a'))
		const hostB = requireValue(root.querySelector<HTMLElement>('#mode-host-b'))
		const light = requireValue(
			root.querySelector<HTMLButtonElement>('[commandfor="mode-host-a"][value="light"]'),
		)
		const dark = requireValue(
			root.querySelector<HTMLButtonElement>(
				'[commandfor="mode-host-a"][value="dark"]:not([role="option"])',
			),
		)
		const system = requireValue(
			root.querySelector<HTMLButtonElement>('[commandfor="mode-host-a"][value="system"]'),
		)
		const unknown = requireValue(
			root.querySelector<HTMLButtonElement>('[commandfor="mode-host-a"][value="sepia"]'),
		)
		const option = requireValue(
			root.querySelector<HTMLButtonElement>('[commandfor="mode-host-a"][role="option"]'),
		)
		const other = requireValue(
			root.querySelector<HTMLButtonElement>('[commandfor="mode-host-b"][value="light"]'),
		)
		const bare = option.outerHTML
		const engineA = createVeneerMode(hostA)
		const engineB = createVeneerMode(hostB, { choice: 'light' })
		teardown.add(() => engineA.destroy())
		teardown.add(() => engineB.destroy())
		expect([
			[light.getAttribute('aria-pressed'), light.classList.contains('active')],
			[dark.getAttribute('aria-pressed'), dark.classList.contains('active')],
			[system.getAttribute('aria-pressed'), system.classList.contains('active')],
			[unknown.getAttribute('aria-pressed'), unknown.classList.contains('active')],
			[option.getAttribute('aria-pressed'), option.classList.contains('active')],
			[other.getAttribute('aria-pressed'), other.classList.contains('active')],
		]).toStrictEqual([
			['false', false],
			['true', true],
			['false', false],
			[null, false],
			[null, false],
			['true', true],
		])
		const added = document.createElement('button')
		added.type = 'button'
		added.setAttribute('command', '--mode')
		added.setAttribute('commandfor', 'mode-host-a')
		added.value = 'light'
		root.append(added)
		expect([added.getAttribute('aria-pressed'), added.classList.contains('active')]).toStrictEqual([
			null,
			false,
		])
		engineA.select('light')
		expect(option.outerHTML).toBe(bare)
		expect([
			[light.getAttribute('aria-pressed'), light.classList.contains('active')],
			[dark.getAttribute('aria-pressed'), dark.classList.contains('active')],
			[added.getAttribute('aria-pressed'), added.classList.contains('active')],
			[other.getAttribute('aria-pressed'), other.classList.contains('active')],
		]).toStrictEqual([
			['true', true],
			['false', false],
			['true', true],
			['true', true],
		])
		expect(hostA.getAttribute('data-bs-theme')).toBe('light')
		engineA.destroy()
		expect(hostA.hasAttribute('data-bs-theme')).toBe(false)
		expect([
			[light.getAttribute('aria-pressed'), light.classList.contains('active')],
			[dark.getAttribute('aria-pressed'), dark.classList.contains('active')],
			[system.getAttribute('aria-pressed'), system.classList.contains('active')],
			[added.getAttribute('aria-pressed'), added.classList.contains('active')],
			[unknown.getAttribute('aria-pressed'), unknown.classList.contains('active')],
			[option.getAttribute('aria-pressed'), option.classList.contains('active')],
		]).toStrictEqual([
			['true', true],
			[null, false],
			['false', false],
			[null, false],
			[null, false],
			[null, false],
		])
	})

	it('resolves commandfor to the root element by id and projects onto a banner built before construction', async () => {
		const hold = new VeneerHold()
		hold.attributes.acquire(document.documentElement, 'id')
		document.documentElement.id = 'mode-root-probe'
		teardown.add(() => hold.release())
		const banner = render(
			'<div role="group" aria-label="Color mode">' +
				'<button type="button" command="--mode" commandfor="mode-root-probe" value="light" class="btn">Light</button>' +
				'<button type="button" command="--mode" commandfor="mode-root-probe" value="dark" class="btn">Dark</button>' +
				'<button type="button" command="--mode" commandfor="mode-root-probe" value="system" class="btn">System</button>' +
				'</div>',
		)
		document.body.append(banner)
		teardown.add(() => banner.remove())
		const light = requireValue(banner.querySelector<HTMLButtonElement>('[value="light"]'))
		const dark = requireValue(banner.querySelector<HTMLButtonElement>('[value="dark"]'))
		const system = requireValue(banner.querySelector<HTMLButtonElement>('[value="system"]'))
		expect(dark.commandForElement).toBe(document.documentElement)
		const engine = createVeneerMode(document.documentElement, { choice: 'system' })
		const scope = createVeneer(banner, { plugins: [createVeneerModePlugin()] })
		teardown.add(() => scope.destroy())
		teardown.add(() => engine.destroy())
		expect([
			[light.getAttribute('aria-pressed'), light.classList.contains('active')],
			[dark.getAttribute('aria-pressed'), dark.classList.contains('active')],
			[system.getAttribute('aria-pressed'), system.classList.contains('active')],
		]).toStrictEqual([
			['false', false],
			['false', false],
			['true', true],
		])
		await userEvent.click(dark)
		expect([
			engine.choice,
			document.documentElement.getAttribute('data-bs-theme'),
			dark.getAttribute('aria-pressed'),
			dark.classList.contains('active'),
			system.getAttribute('aria-pressed'),
			system.classList.contains('active'),
		]).toStrictEqual(['dark', 'dark', 'true', true, 'false', false])
		// The press took the choice, so the method finds it in force.
		expect(engine.select('dark')).toBe(false)
		const choices: unknown[] = []
		for (const button of [light, system, dark]) {
			await userEvent.click(button)
			choices.push([engine.choice, button.getAttribute('aria-pressed')])
		}
		expect(choices).toStrictEqual([
			['light', 'true'],
			['system', 'true'],
			['dark', 'true'],
		])
	})

	it('answers a press of a mode button as mode.md rules for each host, button, and owner of the engine', () => {
		const matrix = filterMatrixRows(
			parseMatrix('mode', modeMatrix),
			(row) => row.section === 'Command routing',
		)
		const buttons: Readonly<Record<string, string>> = {
			match: 'value="system"',
			other: 'value="dark"',
			unknown: 'value="sepia"',
			disabled: 'value="dark" disabled',
			'aria-disabled': 'value="dark" aria-disabled="true"',
			option: 'value="dark" role="option"',
		}
		const cases = buildMatrixSubjects({
			host: ['root', 'inner'],
			creation: ['plugin', 'factory'],
			button: Object.keys(buttons),
		}).map((subject): MatrixCase => {
			const root = render(
				`<section id="mode-inner"></section><button type="button" command="--mode" commandfor="mode-${subject.host}" ${buttons[String(subject.button)]}>Mode</button>`,
			)
			const host =
				subject.host === 'root'
					? document.documentElement
					: requireValue(root.querySelector('section'))
			host.id = `mode-${subject.host}`
			const button = requireValue(root.querySelector('button'))
			const plugin = createVeneerModePlugin()
			const changes = createRecorder<readonly [Event]>()
			host.addEventListener(VENEER_MODE_EVENTS.change, changes.handler)
			const owner =
				subject.creation === 'plugin'
					? createVeneer(document.documentElement, { plugins: [plugin] })
					: createVeneerMode(host)
			const registry = new VeneerRegistry(document)
			const standing = registry.component(plugin, host)
			button.click()
			const booted = registry.component(plugin, host)
			// A press selects where it boots the host on the choice of the button, or changes the choice.
			const selects =
				(standing === undefined && booted?.choice === button.value) || changes.count > 0
			owner.destroy()
			host.removeEventListener(VENEER_MODE_EVENTS.change, changes.handler)
			host.removeAttribute('id')
			root.remove()
			return { subject, observed: { routes: selects ? 'selects' : 'ignores' } }
		})
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
		expect(
			scanMatrixCases(replaceMatrixOutcome(matrix, 'mode-2', 'routes', 'selects'), cases),
		).toHaveLength(2)
	})

	it('marks a mode button as mode.md rules for each host, phase, choice, button, and authored mark', () => {
		const matrix = filterMatrixRows(
			parseMatrix('mode', modeMatrix),
			(row) => row.section === 'Pressed projection',
		)
		// Each authored pair is one that no choice writes, so a mark that the engine writes always changes it.
		const marks: Readonly<Record<string, string>> = {
			absent: '',
			pressed: 'aria-pressed="true"',
			unpressed: 'class="active" aria-pressed="false"',
		}
		const cases = buildMatrixSubjects({
			host: ['root', 'inner'],
			phase: ['constructed', 'changed', 'added', 'destroyed'],
			choice: VENEER_MODE_CHOICES,
			button: ['match', 'other', 'unknown', 'option'],
			authored: Object.keys(marks),
		}).map((subject): MatrixCase => {
			const choice = requireValue(VENEER_MODE_CHOICES.find((name) => name === subject.choice))
			const other = requireValue(VENEER_MODE_CHOICES.find((name) => name !== choice))
			const values: Readonly<Record<string, string>> = {
				match: `value="${choice}"`,
				other: `value="${other}"`,
				unknown: 'value="sepia"',
				option: `value="${choice}" role="option"`,
			}
			const root = render(
				`<section id="mode-inner"></section><button type="button" command="--mode" commandfor="mode-${subject.host}" ${values[String(subject.button)]} ${marks[String(subject.authored)]}>Mode</button>`,
			)
			const host =
				subject.host === 'root'
					? document.documentElement
					: requireValue(root.querySelector('section'))
			host.id = `mode-${subject.host}`
			const button = requireValue(root.querySelector('button'))
			const authored = button.outerHTML
			const watch = new MutationObserver(() => undefined)
			watch.observe(button, { attributes: true })
			const ended = subject.phase === 'destroyed'
			const later = subject.phase === 'changed' || subject.phase === 'added'
			for (const part of [button].filter(() => subject.phase === 'added')) part.remove()
			const engine = createVeneerMode(host, { choice: later ? other : choice })
			root.append(button)
			engine.select(choice)
			for (const live of [engine].filter(() => ended)) live.destroy()
			const written = watch.takeRecords().length > 0
			const restored = button.outerHTML === authored ? 'authored' : 'changed'
			const pressed = button.getAttribute('aria-pressed') === 'true'
			const active = button.classList.contains('active')
			watch.disconnect()
			engine.destroy()
			host.removeAttribute('id')
			root.remove()
			return {
				subject,
				observed: !written
					? { pressed: 'untouched', active: 'untouched' }
					: ended
						? { pressed: restored, active: restored }
						: {
								pressed: pressed ? 'pressed' : 'unpressed',
								active: active ? 'present' : 'absent',
							},
			}
		})
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
		expect(
			scanMatrixCases(replaceMatrixOutcome(matrix, 'mode-9', 'pressed', 'pressed'), cases),
		).not.toHaveLength(0)
	})

	it('projects buttons added during a change listener and leaves destroyed buttons restored', () => {
		const root = render(
			'<section id="mode-change-host"></section>' +
				'<button type="button" command="--mode" commandfor="mode-change-host" value="dark" class="btn">Dark</button>',
		)
		document.body.append(root)
		teardown.add(() => root.remove())
		const host = requireValue(root.querySelector<HTMLElement>('#mode-change-host'))
		const dark = requireValue(root.querySelector<HTMLButtonElement>('[value="dark"]'))
		const inserted = document.createElement('button')
		inserted.type = 'button'
		inserted.setAttribute('command', '--mode')
		inserted.setAttribute('commandfor', 'mode-change-host')
		inserted.value = 'dark'
		const engine = createVeneerMode(host, {
			choice: 'light',
			on: {
				change: () => {
					root.append(inserted)
				},
			},
		})
		teardown.add(() => engine.destroy())
		engine.select('dark')
		expect([
			dark.getAttribute('aria-pressed'),
			dark.classList.contains('active'),
			inserted.getAttribute('aria-pressed'),
			inserted.classList.contains('active'),
		]).toStrictEqual(['true', true, 'true', true])
		host.addEventListener(VENEER_MODE_EVENTS.change, () => engine.destroy(), { once: true })
		engine.select('light')
		expect([
			engine.destroyed,
			dark.getAttribute('aria-pressed'),
			dark.classList.contains('active'),
			inserted.getAttribute('aria-pressed'),
			inserted.classList.contains('active'),
		]).toStrictEqual([true, null, false, null, false])
	})
})

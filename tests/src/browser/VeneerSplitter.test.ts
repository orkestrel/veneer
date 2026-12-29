import type { VeneerSplitterEventMap, VeneerSplitterInterface } from '@src/browser'
import * as engines from '@src/browser'
import * as lifecycle from '../../setupBrowser.js'
import { createRecorder, requireValue, waitForCondition } from '@orkestrel/test'
import {
	createKeyboardEvent,
	createPointerEvent,
	render,
	sendProtocol,
	readProtocolPoint,
	waitForFrame,
} from '@orkestrel/test/browser'
import {
	createBootstrapTab,
	createVeneerSplitter,
	createVeneerSplitterPlugin,
	createVeneer,
	VeneerRegistry,
	VeneerSplitter,
} from '@src/browser'
import { page, userEvent } from 'vitest/browser'
import { describe, expect, it } from 'vitest'
import styles from '../../../dist/src/styles/index.css?raw'
import {
	createEngineErrorListener,
	dragMouse,
	pressMouse,
	releaseMouse,
	releaseNativeDrag,
	renderSplitterFixture,
	waitForPointerDown,
} from '../../setupBrowser.js'

// Each row ends an active native gesture through one cancellation source.
const GESTURE_ENDINGS: ReadonlyArray<{
	readonly ending: string
	readonly finish: (host: HTMLElement, separator: Element, pointerId: number) => unknown
}> = [
	{ ending: 'Escape', finish: () => userEvent.keyboard('{Escape}') },
	{
		ending: 'cancel',
		finish: (_host, separator, pointerId) =>
			separator.dispatchEvent(createPointerEvent('pointercancel', { pointerId })),
	},
	{
		ending: 'capture',
		finish: (_host, separator, pointerId) => separator.releasePointerCapture(pointerId),
	},
	{ ending: 'blur', finish: () => window.dispatchEvent(new Event('blur')) },
	{ ending: 'disconnect', finish: (host) => host.remove() },
	{
		ending: 'geometry',
		finish: (host) => {
			host.style.width = '640px'
		},
	},
]

describe('Splitter', () => {
	it('matches every event cancelability to the gesture contract', async () => {
		const { host, separator } = renderSplitterFixture()
		const events = createRecorder<readonly [string, Event]>()
		const splitter = createVeneerSplitter(host, {
			on: {
				start: (event) => events.handler('start', event),
				resize: (event) => events.handler('resize', event),
				change: (event) => events.handler('change', event),
				end: (event) => events.handler('end', event),
			},
		})
		try {
			expect(splitter.resize(60)).toBe(true)
			await userEvent.click(separator)
			expect(events.calls.map(([name, event]) => [name, event.type, event.cancelable])).toEqual([
				['resize', 'resize.vn.splitter', true],
				['change', 'change.vn.splitter', false],
				['start', 'start.vn.splitter', true],
				['end', 'end.vn.splitter', false],
			])
		} finally {
			splitter.destroy()
			host.remove()
			await sendProtocol('Input.dispatchMouseEvent', { type: 'mouseMoved', x: -1, y: -1 })
		}
	})

	it('proposes each change of a call, a key, and a drag, and reports the undo of a drag with no proposal', async () => {
		const { host, separator } = renderSplitterFixture()
		const proposed = createRecorder<readonly [VeneerSplitterEventMap['resize']]>()
		const changed = createRecorder<readonly [VeneerSplitterEventMap['change']]>()
		const splitter = createVeneerSplitter(host, {
			on: { resize: proposed.handler, change: changed.handler },
		})
		try {
			splitter.resize(60)
			separator.focus()
			await userEvent.keyboard('{ArrowLeft}')
			expect(splitter.size).toBe(55)
			for (const ending of ['Escape', 'blur']) {
				const undo = requireValue(GESTURE_ENDINGS.find((entry) => entry.ending === ending))
				const point = readProtocolPoint(separator, { x: 12, y: 20 })
				await pressMouse(point)
				await dragMouse({ x: point.x + 50, y: point.y })
				await waitForCondition('the pane follows', () => splitter.size !== 55)
				await undo.finish(host, separator, 1)
				await waitForCondition('the drag ends', () => !splitter.captured)
				expect(splitter.size).toBe(55)
				await releaseNativeDrag()
			}
			const proposals = proposed.calls.map(([{ detail }]) => detail.by)
			const changes = changed.calls.map(([{ detail }]) => detail.by)
			expect([...new Set(proposals)]).toStrictEqual(['api', 'keyboard', 'pointer'])
			expect(changes.filter((by) => by !== 'restore')).toStrictEqual(proposals)
			expect(changes.filter((by) => by === 'restore')).toHaveLength(2)
		} finally {
			splitter.destroy()
			host.remove()
			await releaseNativeDrag()
		}
	})

	it('lays the panes side by side at every width, and stacks them where vertical asks for it', async () => {
		const viewport = [innerWidth, innerHeight] as const
		const root = render(
			`<style>${styles}</style>${['beside', 'attribute', 'option'].map((name) => `<div style="height:120px" data-vn-splitter ${name === 'attribute' ? 'data-vn-vertical' : ''}><div id="${name}" data-vn-pane="primary">Shipments</div><div data-vn-separator aria-label="Size"></div><div data-vn-pane="secondary">Details</div></div>`).join('')}`,
		)
		const hosts = [...root.querySelectorAll<HTMLElement>('[data-vn-splitter]')]
		const splitters = hosts.map((host, index) =>
			createVeneerSplitter(host, index === 2 ? { vertical: true } : {}),
		)
		try {
			for (const width of [360, 1280]) {
				await page.viewport(width, 800)
				expect(innerWidth).toBe(width)
				expect(
					hosts.map(({ children: [primary, , secondary] }) => {
						const [first, last] = [primary, secondary].map((pane) =>
							requireValue(pane).getBoundingClientRect(),
						)
						return [first?.top === last?.top, first?.left === last?.left]
					}),
				).toStrictEqual([
					[true, false],
					[false, true],
					[false, true],
				])
			}
		} finally {
			for (const splitter of splitters) splitter.destroy()
			root.remove()
			await page.viewport(...viewport)
		}
	})

	it('leaves the pointer no grip on a closed pane, and returns the grip as the pane opens', () => {
		const root = render(
			`<style>${styles}</style><div style="height:120px" data-vn-splitter><div id="grip" data-vn-pane="primary">Shipments</div><div data-vn-separator aria-label="Size"></div><div data-vn-pane="secondary">Details</div></div>`,
		)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-splitter]'))
		const separator = requireValue(host.querySelector('[data-vn-separator]'))
		const splitter = createVeneerSplitter(host, { collapsible: true })
		try {
			const { left, top, width } = host.getBoundingClientRect()
			const points = Array.from({ length: Math.floor(width / 4) }, (_, index) => left + index * 4)
			expect(splitter.collapse()).toBe(true)
			expect(points.some((x) => document.elementFromPoint(x, top + 60) === separator)).toBe(false)
			expect(splitter.expand()).toBe(true)
			expect(points.some((x) => document.elementFromPoint(x, top + 60) === separator)).toBe(true)
		} finally {
			splitter.destroy()
			root.remove()
		}
	})

	it('projects accessible values and actual pane percentages with fixed handle and gaps excluded', async () => {
		const { host, primary, separator, secondary } = renderSplitterFixture()
		const button = document.createElement('button')
		host.before(button)
		const splitter = createVeneerSplitter(host, { size: 40 })
		try {
			button.focus()
			await userEvent.keyboard('{Tab}')
			expect(document.activeElement).toBe(separator)
			expect(splitter.element).toBe(host)
			expect(splitter.size).toBe(40)
			expect(splitter.collapsed).toBe(false)
			expect(splitter.captured).toBe(false)
			expect(primary.getBoundingClientRect().width).toBeCloseTo(552 * 0.4, 1)
			expect(secondary.getBoundingClientRect().width).toBeCloseTo(552 * 0.6, 1)
			expect(separator.getAttribute('role')).toBe('separator')
			expect(separator.getAttribute('tabindex')).toBe('0')
			expect(separator.getAttribute('aria-controls')).toBe(primary.id)
			expect(separator.getAttribute('aria-orientation')).toBe('vertical')
			expect(separator.getAttribute('aria-valuenow')).toBe('40')
			expect(separator.getAttribute('aria-valuemin')).toBe('10')
			expect(separator.getAttribute('aria-valuemax')).toBe('90')
			expect(separator.getAttribute('aria-valuetext')).toBe('40%')
			expect(splitter.resize(200)).toBe(true)
			expect(splitter.size).toBe(90)
			expect(splitter.resize(-10)).toBe(true)
			expect(splitter.size).toBe(10)
			expect(splitter.resize(10)).toBe(false)
			for (const size of [NaN, Infinity, -Infinity])
				expect(() => splitter.resize(size)).toThrow(
					expect.objectContaining({ code: 'SPLITTER_SIZE' }),
				)
		} finally {
			splitter.destroy()
			button.remove()
			host.remove()
		}
	})

	it('uses native unmodified keyboard direction, bounds, collapse focus, and remembered expansion in RTL', async () => {
		const { host, primary, separator } = renderSplitterFixture()
		host.dir = 'rtl'
		const splitter = createVeneerSplitter(host, { size: 40, collapsible: true })
		const button = document.createElement('button')
		button.textContent = 'Primary control'
		primary.append(button)
		try {
			separator.focus()
			await userEvent.keyboard('{ArrowLeft}')
			expect(splitter.size).toBe(45)
			await userEvent.keyboard('{ArrowRight}')
			expect(splitter.size).toBe(40)
			await userEvent.keyboard('{Shift>}{ArrowLeft}{/Shift}')
			expect(splitter.size).toBe(40)
			await userEvent.keyboard('{ArrowDown}')
			expect(splitter.size).toBe(40)
			await userEvent.keyboard('{Home}')
			expect(splitter.size).toBe(10)
			await userEvent.keyboard('{End}')
			expect(splitter.size).toBe(90)
			button.focus()
			expect(splitter.collapse()).toBe(true)
			expect(document.activeElement).toBe(separator)
			expect(primary.hidden).toBe(true)
			expect(primary.inert).toBe(true)
			expect(separator.getAttribute('aria-valuemin')).toBe('0')
			expect(separator.getAttribute('aria-valuetext')).toBe('Collapsed')
			await userEvent.keyboard('{Enter}')
			expect(splitter.size).toBe(90)
			expect(primary.hidden).toBe(false)
			expect(primary.inert).toBe(false)
			expect(splitter.expand()).toBe(false)
			splitter.collapse()
			expect(splitter.resize(35.4)).toBe(true)
			expect(splitter.collapsed).toBe(false)
			expect(separator.getAttribute('aria-valuetext')).toBe('35%')
			expect(splitter.collapse()).toBe(true)
			expect([splitter.collapsed, splitter.size]).toStrictEqual([true, 0])
			expect(splitter.expand()).toBe(true)
			expect(splitter.size).toBe(35.4)
			expect(primary.getBoundingClientRect().width).toBeCloseTo(552 * 0.354, 1)
			splitter.collapse()
			splitter.destroy()
			expect(host.style.getPropertyValue('--vn-splitter-size')).toBe('')
			expect([primary.hidden, primary.inert]).toStrictEqual([false, false])
		} finally {
			splitter.destroy()
			host.remove()
		}
	})

	it.each(['ArrowRight', 'Home', 'End', 'Enter'])(
		'keeps the pane size when another listener prevented the %s key',
		(key) => {
			const { host, separator } = renderSplitterFixture()
			const splitter = createVeneerSplitter(host, { collapsible: true })
			const stop = new AbortController()
			try {
				window.addEventListener('keydown', (event) => event.preventDefault(), {
					capture: true,
					signal: stop.signal,
				})
				separator.dispatchEvent(createKeyboardEvent('keydown', { key }))
				expect(splitter.size).toBe(50)
				stop.abort()
				separator.dispatchEvent(createKeyboardEvent('keydown', { key }))
				expect(splitter.size).not.toBe(50)
			} finally {
				stop.abort()
				splitter.destroy()
				host.remove()
			}
		},
	)

	it('uses stacked physical geometry and vertical keyboard commands', async () => {
		const { host, primary, separator } = renderSplitterFixture(true)
		const splitter = createVeneerSplitter(host, { vertical: true })
		try {
			expect(host.hasAttribute('data-vn-vertical')).toBe(true)
			expect(separator.getAttribute('aria-orientation')).toBe('horizontal')
			expect(primary.getBoundingClientRect().height).toBeCloseTo(252 / 2, 1)
			separator.focus()
			await userEvent.keyboard('{ArrowDown}')
			expect(splitter.size).toBe(55)
			await userEvent.keyboard('{ArrowUp}')
			expect(splitter.size).toBe(50)
			await userEvent.keyboard('{ArrowRight}')
			expect(splitter.size).toBe(50)
			separator.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', isComposing: true }))
			expect(splitter.size).toBe(50)
		} finally {
			splitter.destroy()
			host.remove()
		}
	})

	it('captures a native pointer without jumping, refuses competitors, and reports ordered completion', async () => {
		const { host, separator } = renderSplitterFixture()
		const started = createRecorder<readonly [VeneerSplitterEventMap['start']]>()
		const changed = createRecorder<readonly [VeneerSplitterEventMap['change']]>()
		const ended = createRecorder<readonly [VeneerSplitterEventMap['end']]>()
		const splitter = createVeneerSplitter(host, {
			on: { start: started.handler, change: changed.handler, end: ended.handler },
		})
		const rect = separator.getBoundingClientRect()
		const { x, y } = readProtocolPoint(separator, { x: rect.width / 2, y: rect.height / 2 })
		const destination = readProtocolPoint(separator, {
			x: rect.width / 2 + 55.2,
			y: rect.height / 2,
		})
		try {
			await sendProtocol('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y })
			await sendProtocol('Input.dispatchMouseEvent', {
				type: 'mousePressed',
				x,
				y,
				button: 'left',
				buttons: 1,
				clickCount: 1,
			})
			expect(splitter.captured).toBe(true)
			expect(host.hasAttribute('data-vn-captured')).toBe(true)
			expect(splitter.size).toBe(50)
			expect(started.count).toBe(1)
			expect(splitter.resize(70)).toBe(false)
			expect(splitter.collapse()).toBe(false)
			separator.dispatchEvent(
				createPointerEvent('pointerdown', { pointerId: 99, isPrimary: true, button: 0 }),
			)
			expect(started.count).toBe(1)
			await sendProtocol('Input.dispatchMouseEvent', {
				type: 'mouseMoved',
				...destination,
				button: 'left',
				buttons: 1,
			})
			await waitForCondition('native pointer pane change', () => splitter.size !== 50)
			expect(splitter.size).toBeCloseTo(60, 0)
			await sendProtocol('Input.dispatchMouseEvent', {
				type: 'mouseReleased',
				...destination,
				button: 'left',
				buttons: 0,
				clickCount: 1,
			})
			expect(splitter.captured).toBe(false)
			expect(host.hasAttribute('data-vn-captured')).toBe(false)
			expect(ended.count).toBe(1)
			expect(ended.calls[0]?.[0].detail).toEqual({ from: 50, to: splitter.size, aborted: false })
			expect(changed.calls[0]?.[0].detail.by).toBe('pointer')
			expect(changed.calls[0]?.[0].cancelable).toBe(false)
			expect(ended.calls[0]?.[0].cancelable).toBe(false)
		} finally {
			splitter.destroy()
			host.remove()
			await sendProtocol('Input.dispatchMouseEvent', {
				type: 'mouseReleased',
				x,
				y,
				button: 'left',
				buttons: 0,
			})
			await sendProtocol('Input.dispatchMouseEvent', { type: 'mouseMoved', x: -1, y: -1 })
		}
	})

	it('restores native gestures on Escape, fixture cancellation, lost capture, blur, disconnection, and geometry change', async () => {
		const { host, separator } = renderSplitterFixture()
		const changed = createRecorder<readonly [VeneerSplitterEventMap['change']]>()
		const ended = createRecorder<readonly [VeneerSplitterEventMap['end']]>()
		const splitter = createVeneerSplitter(host, {
			on: { change: changed.handler, end: ended.handler },
		})
		try {
			for (const { ending, finish } of GESTURE_ENDINGS) {
				const rect = separator.getBoundingClientRect()
				const { x, y } = readProtocolPoint(separator, { x: rect.width / 2, y: rect.height / 2 })
				await sendProtocol('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y })
				const pressed = waitForPointerDown(separator, `splitter ${ending} pointerdown`)
				await sendProtocol('Input.dispatchMouseEvent', {
					type: 'mousePressed',
					x,
					y,
					button: 'left',
					buttons: 1,
					clickCount: 1,
				})
				const [{ pointerId }] = await pressed
				await sendProtocol('Input.dispatchMouseEvent', {
					type: 'mouseMoved',
					x: x + 50,
					y,
					button: 'left',
					buttons: 1,
				})
				await waitForCondition('native gesture pane change', () => splitter.size !== 50)
				expect(splitter.size).toBeGreaterThan(50)
				await finish(host, separator, pointerId)
				await waitForCondition(`splitter ${ending} cancellation`, () => !splitter.captured)
				expect(splitter.size).toBe(50)
				expect(changed.calls.at(-1)?.[0].detail.by).toBe('restore')
				expect(ended.calls.at(-1)?.[0].detail.aborted).toBe(true)
				document.body.append(...(host.isConnected ? [] : [host]))
				host.style.width = '600px'
				await sendProtocol('Input.dispatchMouseEvent', {
					type: 'mouseReleased',
					x,
					y,
					button: 'left',
					buttons: 0,
				})
			}
			expect(ended.count).toBe(6)
		} finally {
			splitter.destroy()
			host.remove()
			await sendProtocol('Input.dispatchMouseEvent', {
				type: 'mouseReleased',
				x: 0,
				y: 0,
				button: 'left',
				buttons: 0,
			})
			await sendProtocol('Input.dispatchMouseEvent', { type: 'mouseMoved', x: -1, y: -1 })
		}
	})

	it.each([
		{ guard: 'prevented', targets: [window], isComposing: false },
		{ guard: 'composing', targets: [], isComposing: true },
	])(
		'keeps a gesture and the default of an Escape that is $guard',
		async ({ guard, targets, isComposing }) => {
			const { host, separator } = renderSplitterFixture()
			const splitter = createVeneerSplitter(host)
			const stop = new AbortController()
			try {
				for (const target of targets)
					target.addEventListener('keydown', (event) => event.preventDefault(), {
						capture: true,
						signal: stop.signal,
					})
				await pressMouse(readProtocolPoint(separator, { x: 12, y: 20 }))
				await waitForCondition('the press starts a gesture', () => splitter.captured)
				const event = createKeyboardEvent('keydown', { key: 'Escape', isComposing })
				separator.dispatchEvent(event)
				expect([splitter.captured, event.defaultPrevented]).toEqual([true, guard === 'prevented'])
				stop.abort()
				separator.dispatchEvent(createKeyboardEvent('keydown', { key: 'Escape' }))
				expect(splitter.captured).toBe(false)
			} finally {
				stop.abort()
				splitter.destroy()
				host.remove()
				await releaseNativeDrag()
			}
		},
	)

	it('accepts hidden construction and refuses hidden, disconnected, disabled, unchanged, prevented, and failed-capture operations', () => {
		const { host, separator } = renderSplitterFixture()
		host.style.display = 'none'
		const splitter = createVeneerSplitter(host, { collapsible: true })
		try {
			expect(splitter.resize(60)).toBe(false)
			host.style.display = 'flex'
			expect([splitter.resize(60), splitter.resize(60)]).toStrictEqual([true, false])
			host.addEventListener('resize.vn.splitter', (event) => event.preventDefault(), { once: true })
			expect(splitter.resize(70)).toBe(false)
			host.setAttribute('aria-disabled', 'true')
			expect([splitter.collapse(), splitter.resize(70)]).toStrictEqual([false, false])
			host.removeAttribute('aria-disabled')
			separator.setAttribute('aria-disabled', 'true')
			expect(splitter.resize(70)).toBe(false)
			separator.removeAttribute('aria-disabled')
			separator.style.display = 'none'
			expect([splitter.collapse(), splitter.resize(70)]).toStrictEqual([false, false])
			separator.style.display = ''
			expect(splitter.size).toBe(60)
			separator.dispatchEvent(
				createPointerEvent('pointerdown', { pointerId: 999, button: 0, isPrimary: true }),
			)
			expect(splitter.captured).toBe(false)
			host.remove()
			expect(splitter.resize(70)).toBe(false)
		} finally {
			splitter.destroy()
			host.remove()
		}
	})

	it('vetoes before focus or projection and rejects callback reentrancy with destroy dominating pending writes', () => {
		const { host, primary, separator } = renderSplitterFixture()
		const destroying = new AbortController()
		const changed = createRecorder<readonly [VeneerSplitterEventMap['change']]>()
		const button = document.createElement('button')
		primary.append(button)
		const component: VeneerSplitterInterface = createVeneerSplitter(host, {
			collapsible: true,
			on: {
				change: changed.handler,
				resize: (event) => {
					expect(component?.resize(80)).toBe(false)
					if (destroying.signal.aborted) component?.destroy()
					else event.preventDefault()
				},
			},
		})
		try {
			button.focus()
			expect(component.collapse()).toBe(false)
			expect(document.activeElement).toBe(button)
			expect(primary.hidden).toBe(false)
			expect(component.size).toBe(50)
			destroying.abort()
			expect(component.resize(60)).toBe(false)
			expect(component.destroyed).toBe(true)
			expect(host.style.getPropertyValue('--vn-splitter-size')).toBe('')
			expect(separator.hasAttribute('role')).toBe(false)
			expect(changed.count).toBe(0)
		} finally {
			component.destroy()
			host.remove()
		}
	})

	it('restores owned absence, values, and style priority individually while preserving author mutations', () => {
		const { host, primary, separator, secondary } = renderSplitterFixture()
		host.style.setProperty('--vn-splitter-size', '23', 'important')
		separator.setAttribute('role', 'button')
		separator.setAttribute('tabindex', '-1')
		primary.hidden = true
		secondary.inert = true
		const splitter = createVeneerSplitter(host, { collapsible: true })
		try {
			splitter.resize(60)
			separator.setAttribute('tabindex', '3')
			separator.setAttribute('title', 'Later title')
			splitter.destroy()
			expect(host.style.getPropertyValue('--vn-splitter-size')).toBe('23')
			expect(host.style.getPropertyPriority('--vn-splitter-size')).toBe('important')
			expect(separator.getAttribute('role')).toBe('button')
			expect(separator.getAttribute('tabindex')).toBe('3')
			expect(separator.getAttribute('title')).toBe('Later title')
			expect(separator.hasAttribute('aria-controls')).toBe(false)
			expect(primary.hidden).toBe(true)
			expect(secondary.inert).toBe(true)
			expect(splitter.resize(60)).toBe(false)
			expect(
				new VeneerRegistry(document).component(createVeneerSplitterPlugin(), host),
			).toBeUndefined()
		} finally {
			splitter.destroy()
			host.remove()
		}
	})

	it('rejects invalid options and anatomy and rolls back registry construction failures', () => {
		const { host, primary, separator, secondary } = renderSplitterFixture()
		try {
			for (const options of [
				{ min: 0 },
				{ max: 100 },
				{ min: 60, max: 40 },
				{ size: 0 },
				{ size: 5 },
				{ size: 95 },
				{ size: NaN },
				{ step: 0 },
				{ step: 101 },
				{ vertical: 'yes' },
				{ describe: 'percent' },
				{ start: 40 },
			])
				expect(() => Reflect.apply(createVeneerSplitter, undefined, [host, options])).toThrow(
					expect.objectContaining({ code: 'SPLITTER_OPTIONS' }),
				)
			const label = separator.getAttribute('aria-label') ?? ''
			separator.removeAttribute('aria-label')
			primary.textContent = ''
			for (const [name, value] of [
				['title', 'Size'],
				['aria-label', ' '],
				['aria-labelledby', 'nothing'],
				['aria-labelledby', primary.id],
			] as const) {
				separator.setAttribute(name, value)
				expect(() => createVeneerSplitter(host)).toThrow(
					expect.objectContaining({ code: 'SPLITTER_NAME' }),
				)
				separator.removeAttribute(name)
			}
			primary.textContent = label
			separator.setAttribute('aria-labelledby', primary.id)
			const wide = createVeneerSplitter(host, { min: 0.5, max: 99.5, step: 100, collapsible: true })
			expect([wide.resize(0), wide.size]).toStrictEqual([true, 0.5])
			expect([wide.resize(100), wide.size]).toStrictEqual([true, 99.5])
			// A stored 0 comes back by a call, because the option refuses it.
			expect([wide.collapse(), wide.size]).toStrictEqual([true, 0])
			wide.destroy()
			separator.removeAttribute('aria-labelledby')
			separator.setAttribute('aria-label', 'Size')
			const duplicate = document.createElement('div')
			duplicate.id = primary.id
			host.append(duplicate)
			expect(() => createVeneerSplitter(host)).toThrow(
				expect.objectContaining({ code: 'SPLITTER_ID' }),
			)
			duplicate.remove()
			separator.setAttribute('data-vn-pane', 'primary')
			expect(() => createVeneerSplitter(host)).toThrow(
				expect.objectContaining({ code: 'SPLITTER_ANATOMY' }),
			)
			separator.removeAttribute('data-vn-pane')
			for (const [element, name] of [
				[host, 'data-vn-splitter'],
				[primary, 'data-vn-pane'],
				[primary, 'id'],
				[separator, 'data-vn-separator'],
				[secondary, 'data-vn-pane'],
			] as const) {
				const value = element.getAttribute(name) ?? ''
				element.removeAttribute(name)
				expect(() => createVeneerSplitter(host)).toThrow(
					expect.objectContaining({ code: 'SPLITTER_ANATOMY' }),
				)
				element.setAttribute(name, value)
			}
			for (const part of [separator, secondary]) {
				host.append(part.cloneNode())
				expect(() => createVeneerSplitter(host)).toThrow(
					expect.objectContaining({ code: 'SPLITTER_ANATOMY' }),
				)
				host.lastChild?.remove()
			}
			// A part deeper in the host is no child of it.
			const inner = document.createElement('div')
			secondary.replaceWith(inner)
			inner.append(secondary)
			expect(() => createVeneerSplitter(host)).toThrow(
				expect.objectContaining({ code: 'SPLITTER_ANATOMY' }),
			)
			inner.replaceWith(secondary)
			const context = new VeneerRegistry(document).context(createVeneerSplitterPlugin())
			const first = new VeneerSplitter(host, context)
			expect(() => new VeneerSplitter(host, context)).toThrow(
				expect.objectContaining({ code: 'REGISTRY_CONFLICT' }),
			)
			expect(context.component(host)).toBe(first)
			first.destroy()
			expect(separator.hasAttribute('role')).toBe(false)
		} finally {
			new VeneerRegistry(document).component(createVeneerSplitterPlugin(), host)?.destroy()
			host.remove()
		}
	})

	it('boots and recreates through the actual scope, factory, and shared registry', () => {
		const { host } = renderSplitterFixture()
		const scope = createVeneer(host, { plugins: [createVeneerSplitterPlugin()] })
		try {
			const first = requireValue(
				new VeneerRegistry(document).component(createVeneerSplitterPlugin(), host),
			)
			expect(createVeneerSplitter(host)).toBe(first)
			scope.destroy()
			expect(first.destroyed).toBe(true)
			const replacement = createVeneerSplitter(host)
			expect(replacement).not.toBe(first)
			replacement.destroy()
		} finally {
			scope.destroy()
			host.remove()
		}
	})

	it('boots splitters whose axis, bounds, step, and collapse differ from their markup alone', async () => {
		const stacked = renderSplitterFixture(true)
		const side = renderSplitterFixture()
		const scope = document.createElement('div')
		scope.append(stacked.host, side.host)
		document.body.append(scope)
		for (const [name, value] of Object.entries({
			'data-vn-size': '40',
			'data-vn-min': '25',
			'data-vn-max': '75',
			'data-vn-step': '10',
			'data-vn-vertical': '',
		}))
			stacked.host.setAttribute(name, value)
		for (const [name, value] of Object.entries({
			'data-vn-size': '30',
			'data-vn-min': '20',
			'data-vn-max': '80',
			'data-vn-step': '2',
			'data-vn-collapsible': '',
		}))
			side.host.setAttribute(name, value)
		const booted = createVeneer(scope, { plugins: [createVeneerSplitterPlugin()] })
		try {
			const registry = new VeneerRegistry(document)
			const first = requireValue(registry.component(createVeneerSplitterPlugin(), stacked.host))
			const second = requireValue(registry.component(createVeneerSplitterPlugin(), side.host))
			expect([first.size, second.size]).toEqual([40, 30])
			expect(
				[stacked.separator, side.separator].map((separator) =>
					['aria-valuenow', 'aria-valuemin', 'aria-valuemax', 'aria-orientation'].map((name) =>
						separator.getAttribute(name),
					),
				),
			).toEqual([
				['40', '25', '75', 'horizontal'],
				['30', '0', '80', 'vertical'],
			])
			expect(
				[stacked.host, side.host].map((host) => host.hasAttribute('data-vn-vertical')),
			).toEqual([true, false])
			stacked.separator.focus()
			await userEvent.keyboard('{ArrowDown}')
			expect(first.size).toBe(50)
			await userEvent.keyboard('{End}')
			expect(first.size).toBe(75)
			await userEvent.keyboard('{Enter}')
			expect(first.collapsed).toBe(false)
			expect(first.size).toBe(75)
			side.separator.focus()
			await userEvent.keyboard('{ArrowRight}')
			expect(second.size).toBe(32)
			await userEvent.keyboard('{Home}')
			expect(second.size).toBe(20)
			await userEvent.keyboard('{Enter}')
			expect(second.collapsed).toBe(true)
			await userEvent.keyboard('{Enter}')
			expect(second.size).toBe(20)
		} finally {
			booted.destroy()
			scope.remove()
		}
	})

	it('rebuilds from the factory options alone, dropping the scope plugin options', () => {
		const { host, separator } = renderSplitterFixture()
		const scope = document.createElement('div')
		scope.append(host)
		document.body.append(scope)
		const plugin = createVeneerSplitterPlugin({ size: 70, collapsible: true })
		const booted = createVeneer(scope, { plugins: [plugin] })
		try {
			const built = requireValue(new VeneerRegistry(document).component(plugin, host))
			expect(built.size).toBe(70)
			expect(built.collapse()).toBe(true)
			built.expand()
			host.setAttribute('data-vn-max', '60')
			const rebuilt = createVeneerSplitter(host, { step: 10 })
			expect(rebuilt).not.toBe(built)
			expect(rebuilt.size).toBe(50)
			expect(separator.getAttribute('aria-valuenow')).toBe('50')
			expect(rebuilt.collapse()).toBe(false)
			rebuilt.resize(100)
			expect(rebuilt.size).toBe(60)
		} finally {
			booted.destroy()
			scope.remove()
		}
	})

	it('lays the host markup over the scope plugin options and a factory option over the markup', () => {
		const declared = renderSplitterFixture()
		const bare = renderSplitterFixture()
		const barred = renderSplitterFixture()
		declared.host.setAttribute('data-vn-size', '30')
		declared.host.setAttribute('data-vn-collapsible', '')
		barred.host.setAttribute('data-vn-size', '30')
		const scope = document.createElement('div')
		scope.append(declared.host, bare.host, barred.host)
		document.body.append(scope)
		const plugin = createVeneerSplitterPlugin({ size: 70, collapsible: false })
		const booted = createVeneer(scope, { plugins: [plugin] })
		try {
			const registry = new VeneerRegistry(document)
			const first = requireValue(registry.component(plugin, declared.host))
			const second = requireValue(registry.component(plugin, bare.host))
			expect([first.size, second.size]).toEqual([30, 70])
			expect(first.collapse()).toBe(true)
			expect(second.collapse()).toBe(false)
			const built = createVeneerSplitter(barred.host, { size: 60 })
			expect(built.size).toBe(60)
			expect(declared.separator.getAttribute('aria-valuenow')).toBe('0')
			expect(bare.separator.getAttribute('aria-valuenow')).toBe('70')
		} finally {
			booted.destroy()
			scope.remove()
		}
	})

	it('lets typed options override markup leaves and markup override the defaults', () => {
		const { host, separator } = renderSplitterFixture()
		for (const [name, value] of Object.entries({
			'data-vn-size': '40',
			'data-vn-min': '25',
			'data-vn-max': '75',
			'data-vn-step': '10',
			'data-vn-vertical': '',
			'data-vn-collapsible': '',
		}))
			host.setAttribute(name, value)
		const splitter = createVeneerSplitter(host, { step: 1, vertical: false, collapsible: false })
		try {
			expect(
				['aria-valuenow', 'aria-valuemin', 'aria-valuemax', 'aria-orientation'].map((name) =>
					separator.getAttribute(name),
				),
			).toEqual(['40', '25', '75', 'vertical'])
			expect(host.hasAttribute('data-vn-vertical')).toBe(false)
			expect(splitter.collapse()).toBe(false)
			expect(splitter.resize(100)).toBe(true)
			expect(splitter.size).toBe(75)
		} finally {
			splitter.destroy()
			expect(host.hasAttribute('data-vn-vertical')).toBe(true)
			host.remove()
		}
	})

	it('refuses a markup leaf that is not a finite number', () => {
		for (const name of ['data-vn-size', 'data-vn-min', 'data-vn-max', 'data-vn-step']) {
			const { host, separator } = renderSplitterFixture()
			host.setAttribute(name, 'wide')
			try {
				expect(() => createVeneerSplitter(host)).toThrow(
					expect.objectContaining({ code: 'SPLITTER_OPTIONS' }),
				)
				expect(separator.hasAttribute('role')).toBe(false)
			} finally {
				host.remove()
			}
		}
	})

	it('reads a markup number only in the HTML valid floating-point grammar', () => {
		for (const text of ['0x1E', '0b101000', '+40', '40.', ' 40 ', '', '.', '4e', '--40']) {
			const { host, separator } = renderSplitterFixture()
			host.setAttribute('data-vn-size', text)
			try {
				expect(() => createVeneerSplitter(host)).toThrow(
					expect.objectContaining({ code: 'SPLITTER_OPTIONS' }),
				)
				expect(separator.hasAttribute('role')).toBe(false)
			} finally {
				host.remove()
			}
		}
		for (const [text, size] of [
			['40', 40],
			['40.5', 40.5],
			['.5e2', 50],
			['4e1', 40],
			['4E+1', 40],
		] as const) {
			const { host } = renderSplitterFixture()
			host.setAttribute('data-vn-size', text)
			const splitter = createVeneerSplitter(host)
			try {
				expect(splitter.size).toBe(size)
			} finally {
				splitter.destroy()
				host.remove()
			}
		}
	})

	it('leaves resizing off for vetoed and destroyed start hooks and recovers from a throwing resize hook', async () => {
		const { host, separator } = renderSplitterFixture()
		const starts = createRecorder<readonly []>()
		const stop = new AbortController()
		const vetoed = createVeneerSplitter(host, { on: { start: () => starts.handler() } })
		host.addEventListener('start.vn.splitter', (event) => event.preventDefault(), {
			signal: stop.signal,
		})
		// The same press starts a drag where nothing prevents it.
		for (const captured of [false, true]) {
			await pressMouse(readProtocolPoint(separator, { x: 12, y: 20 }))
			await waitForCondition('the press proposes a drag', () => starts.count > 0)
			expect([vetoed.captured, host.hasAttribute('data-vn-captured')]).toStrictEqual([
				captured,
				captured,
			])
			await releaseNativeDrag()
			starts.clear()
			stop.abort()
		}
		vetoed.destroy()
		const doomed: VeneerSplitterInterface = createVeneerSplitter(host, {
			on: { start: () => doomed.destroy() },
		})
		separator.dispatchEvent(
			createPointerEvent('pointerdown', { pointerId: 999, isPrimary: true, button: 0 }),
		)
		expect(doomed.destroyed).toBe(true)
		expect(host.hasAttribute('data-vn-captured')).toBe(false)
		const failure = new Error('Expected pane hook failure')
		const errors = createRecorder<readonly [ErrorEvent]>()
		const listener = createEngineErrorListener(failure, errors.handler)
		window.addEventListener('error', listener, { capture: true })
		const recovered = new AbortController()
		const splitter = createVeneerSplitter(host, {
			on: {
				resize: () => {
					if (!recovered.signal.aborted) throw failure
				},
			},
		})
		try {
			expect(splitter.resize(60)).toBe(true)
			recovered.abort()
			expect(splitter.resize(70)).toBe(true)
			expect(errors.count).toBe(1)
			expect(splitter.size).toBe(70)
		} finally {
			splitter.destroy()
			window.removeEventListener('error', listener, { capture: true })
			host.remove()
		}
	})

	it('uses native pointer signs on stacked and reversed panes and restores collapsed history on cancel', async () => {
		try {
			for (const vertical of [false, true]) {
				const { host, separator } = renderSplitterFixture(vertical)
				host.style.width = '300px'
				host.style.height = '240px'
				host.style.flexDirection = vertical ? 'column-reverse' : 'row-reverse'
				const splitter = createVeneerSplitter(host, { vertical, size: 40, collapsible: true })
				try {
					const rect = separator.getBoundingClientRect()
					const point = readProtocolPoint(separator, { x: rect.width / 2, y: rect.height / 2 })
					const destination = readProtocolPoint(separator, {
						x: rect.width / 2 - (vertical ? 0 : 40),
						y: rect.height / 2 - (vertical ? 30 : 0),
					})
					await sendProtocol('Input.dispatchMouseEvent', { type: 'mouseMoved', ...point })
					await sendProtocol('Input.dispatchMouseEvent', {
						type: 'mousePressed',
						...point,
						button: 'left',
						buttons: 1,
						clickCount: 1,
					})
					await sendProtocol('Input.dispatchMouseEvent', {
						type: 'mouseMoved',
						...destination,
						button: 'left',
						buttons: 1,
					})
					await waitForCondition('reversed native pane size', () => splitter.size > 40)
					await sendProtocol('Input.dispatchMouseEvent', {
						type: 'mouseReleased',
						...destination,
						button: 'left',
						buttons: 0,
					})
					await waitForCondition('reversed gesture completes', () => !splitter.captured)
					splitter.resize(40)
					expect(splitter.collapse()).toBe(true)
					expect(splitter.collapsed).toBe(true)
					const collapsed = separator.getBoundingClientRect()
					const origin = readProtocolPoint(separator, {
						x: collapsed.width / 2,
						y: collapsed.height / 2,
					})
					const expanded = readProtocolPoint(separator, {
						x: collapsed.width / 2 - (vertical ? 0 : 80),
						y: collapsed.height / 2 - (vertical ? 60 : 0),
					})
					await sendProtocol('Input.dispatchMouseEvent', { type: 'mouseMoved', ...origin })
					await sendProtocol('Input.dispatchMouseEvent', {
						type: 'mousePressed',
						...origin,
						button: 'left',
						buttons: 1,
						clickCount: 1,
					})
					expect(splitter.captured).toBe(true)
					await sendProtocol('Input.dispatchMouseEvent', {
						type: 'mouseMoved',
						...expanded,
						button: 'left',
						buttons: 1,
					})
					await waitForCondition('collapsed pointer expansion', () => splitter.size > 0)
					expect(splitter.captured).toBe(true)
					await userEvent.keyboard('{Escape}')
					expect(splitter.collapsed).toBe(true)
					splitter.expand()
					expect(splitter.size).toBe(40)
					await sendProtocol('Input.dispatchMouseEvent', {
						type: 'mouseReleased',
						...expanded,
						button: 'left',
						buttons: 0,
					})
				} finally {
					splitter.destroy()
					host.remove()
				}
			}
		} finally {
			await sendProtocol('Input.dispatchMouseEvent', {
				type: 'mouseReleased',
				x: 0,
				y: 0,
				button: 'left',
				buttons: 0,
			})
			await sendProtocol('Input.dispatchMouseEvent', { type: 'mouseMoved', x: -1, y: -1 })
		}
	})

	it('keeps a side-by-side gesture while its panes wrap and change the height of the host', async () => {
		const { host, primary, separator } = renderSplitterFixture()
		host.style.height = 'auto'
		primary.textContent = 'The crane lifts the container onto the deck of the ship. '.repeat(12)
		const ended = createRecorder<readonly [VeneerSplitterEventMap['end']]>()
		const splitter = createVeneerSplitter(host, { on: { end: ended.handler } })
		try {
			const { height } = host.getBoundingClientRect()
			const point = readProtocolPoint(separator, { x: 12, y: 20 })
			await pressMouse(point)
			await waitForCondition('the press starts a gesture', () => splitter.captured)
			const destination = { x: point.x - 150, y: point.y }
			await dragMouse(destination)
			await waitForCondition('the pane shrinks', () => splitter.size < 30)
			const { size } = splitter
			await waitForFrame()
			await waitForFrame()
			expect(host.getBoundingClientRect().height).toBeGreaterThan(height + 10)
			expect([splitter.captured, splitter.size, ended.count]).toStrictEqual([true, size, 0])
			await releaseMouse(destination)
			await waitForCondition('the gesture ends', () => ended.count === 1)
			expect(ended.calls[0]?.[0].detail).toStrictEqual({ from: 50, to: size, aborted: false })
		} finally {
			splitter.destroy()
			host.remove()
			await releaseNativeDrag()
		}
	})

	it('reads the layout one time for each move of a gesture, and never for another change of the page', async () => {
		const { host, primary, separator } = renderSplitterFixture()
		const reads = createRecorder<readonly []>()
		const moves = createRecorder<readonly [PointerEvent]>()
		const splitter = createVeneerSplitter(host)
		Object.defineProperty(host, 'getBoundingClientRect', {
			configurable: true,
			value: () => {
				reads.handler()
				return HTMLElement.prototype.getBoundingClientRect.call(host)
			},
		})
		try {
			const point = readProtocolPoint(separator, { x: 12, y: 20 })
			await pressMouse(point)
			await waitForCondition('the press starts a gesture', () => splitter.captured)
			// The size observer reports its first reading in the frame after the press.
			await waitForFrame()
			await waitForFrame()
			reads.clear()
			separator.addEventListener('pointermove', moves.handler)
			await dragMouse({ x: point.x + 40, y: point.y })
			await waitForCondition('the pane grows', () => splitter.size > 50)
			await waitForFrame()
			await waitForFrame()
			expect(reads.count).toBe(moves.count)
			primary.append(document.createElement('p'))
			primary.title = 'Files'
			await waitForFrame()
			await waitForFrame()
			expect([reads.count, splitter.captured]).toStrictEqual([moves.count, true])
			separator.remove()
			await waitForCondition('a removed separator ends the gesture', () => !splitter.captured)
			expect(splitter.size).toBe(50)
		} finally {
			splitter.destroy()
			host.remove()
			await releaseNativeDrag()
		}
	})

	it('names whole percentages and keeps the exact size on the host', () => {
		const { host, separator } = renderSplitterFixture()
		const splitter = createVeneerSplitter(host, { size: 53.6231884057971, min: 33.4, max: 66.6 })
		const names = ['aria-valuemin', 'aria-valuenow', 'aria-valuemax', 'aria-valuetext']
		try {
			expect(names.map((name) => separator.getAttribute(name))).toStrictEqual([
				'33',
				'54',
				'67',
				'54%',
			])
			expect([splitter.size, host.style.getPropertyValue('--vn-splitter-size')]).toStrictEqual([
				53.6231884057971,
				'53.6231884057971',
			])
			expect(splitter.resize(33.4)).toBe(true)
			expect(names.map((name) => separator.getAttribute(name))).toStrictEqual([
				'33',
				'33',
				'67',
				'33%',
			])
		} finally {
			splitter.destroy()
			host.remove()
		}
	})

	it('keeps a collapsed pane collapsed until the pointer travels toward a larger size', async () => {
		const { host, separator } = renderSplitterFixture()
		const moves = createRecorder<readonly [PointerEvent]>()
		const splitter = createVeneerSplitter(host, { collapsible: true })
		try {
			expect(splitter.collapse()).toBe(true)
			const point = readProtocolPoint(separator, { x: 12, y: 20 })
			await pressMouse(point)
			expect(splitter.captured).toBe(true)
			separator.addEventListener('pointermove', moves.handler)
			for (const step of [
				{ x: point.x, y: point.y + 30 },
				{ x: point.x - 8, y: point.y },
			]) {
				moves.clear()
				await dragMouse(step)
				await waitForCondition('the separator reads the move', () => moves.count > 0)
				expect(splitter.size).toBe(0)
			}
			await dragMouse({ x: point.x + 120, y: point.y })
			await waitForCondition('the pane opens', () => splitter.size > 0)
			await releaseMouse(point)
		} finally {
			splitter.destroy()
			host.remove()
			await releaseNativeDrag()
		}
	})

	it('keeps the gesture that opens a collapsed pane, whose flex gap narrows the panes', async () => {
		const { host, separator } = renderSplitterFixture()
		const ended = createRecorder<readonly [VeneerSplitterEventMap['end']]>()
		const splitter = createVeneerSplitter(host, { collapsible: true, on: { end: ended.handler } })
		try {
			expect(splitter.collapse()).toBe(true)
			const point = readProtocolPoint(separator, { x: 12, y: 20 })
			await pressMouse(point)
			await dragMouse({ x: point.x + 120, y: point.y })
			await waitForCondition('the pane opens', () => splitter.size > 0)
			const opened = splitter.size
			await dragMouse({ x: point.x + 240, y: point.y })
			await waitForCondition('the pane follows', () => splitter.size !== opened)
			expect(splitter.size).toBeGreaterThan(opened)
			await releaseMouse({ x: point.x + 240, y: point.y })
			await waitForCondition('the gesture ends', () => ended.count === 1)
			expect(ended.calls[0]?.[0].detail).toStrictEqual({
				from: 0,
				to: splitter.size,
				aborted: false,
			})
		} finally {
			splitter.destroy()
			host.remove()
			await releaseNativeDrag()
		}
	})

	it('words the separator through the describe option at every projection', () => {
		const { host, separator } = renderSplitterFixture()
		const splitter = createVeneerSplitter(host, {
			collapsible: true,
			describe: (size) => (size === 0 ? 'Zugeklappt' : `${Math.round(size)} Prozent`),
		})
		try {
			expect(separator.getAttribute('aria-valuetext')).toBe('50 Prozent')
			splitter.collapse()
			expect(separator.getAttribute('aria-valuetext')).toBe('Zugeklappt')
			splitter.expand()
			expect(separator.getAttribute('aria-valuetext')).toBe('50 Prozent')
		} finally {
			splitter.destroy()
			host.remove()
		}
	})

	it('suppresses canceled proposals and completion after teardown during native capture', async () => {
		const { host, separator } = renderSplitterFixture()
		const ends = createRecorder<readonly [VeneerSplitterEventMap['end']]>()
		const destroying = new AbortController()
		const splitter: VeneerSplitterInterface = createVeneerSplitter(host, {
			on: {
				end: ends.handler,
				resize: () => {
					if (destroying.signal.aborted) splitter.destroy()
					else window.dispatchEvent(new Event('blur'))
				},
			},
		})
		try {
			for (const action of ['cancel', 'destroy']) {
				for (const controller of action === 'destroy' ? [destroying] : []) controller.abort()
				const rect = separator.getBoundingClientRect()
				const point = readProtocolPoint(separator, { x: rect.width / 2, y: rect.height / 2 })
				const destination = readProtocolPoint(separator, {
					x: rect.width / 2 + 60,
					y: rect.height / 2,
				})
				await sendProtocol('Input.dispatchMouseEvent', { type: 'mouseMoved', ...point })
				await sendProtocol('Input.dispatchMouseEvent', {
					type: 'mousePressed',
					...point,
					button: 'left',
					buttons: 1,
					clickCount: 1,
				})
				await sendProtocol('Input.dispatchMouseEvent', {
					type: 'mouseMoved',
					...destination,
					button: 'left',
					buttons: 1,
				})
				await waitForCondition('callback cancels native capture', () => !splitter.captured)
				expect(splitter.size).toBe(50)
				expect(ends.count).toBe(1)
				await sendProtocol('Input.dispatchMouseEvent', {
					type: 'mouseReleased',
					...destination,
					button: 'left',
					buttons: 0,
				})
			}
			host.style.width = '660px'
			expect(splitter.destroyed).toBe(true)
			expect(ends.count).toBe(1)
		} finally {
			splitter.destroy()
			host.remove()
			await sendProtocol('Input.dispatchMouseEvent', {
				type: 'mouseReleased',
				x: 0,
				y: 0,
				button: 'left',
				buttons: 0,
			})
			await sendProtocol('Input.dispatchMouseEvent', { type: 'mouseMoved', x: -1, y: -1 })
		}
	})

	it.each(lifecycle.CONSTRUCTION_CLEANUP_CASES)(
		'rolls back splitter hook getters and preserves the original error: cleanup=%s',
		(throwing) => {
			const fixture = lifecycle.renderSplitterFixture()
			const host = fixture.host
			try {
				const result = lifecycle.exerciseConstructionRollback(
					host,
					engines.createVeneerSplitterPlugin(),
					(context, failure) =>
						new engines.VeneerSplitter(host, context, {
							on: {
								get start() {
									if (failure) throw failure
									return () => undefined
								},
							},
						}),
					throwing,
				)
				expect(result).toEqual({
					original: true,
					destroyed: [true],
					released: [[true]],
					retained: undefined,
					restored: true,
					recovered: true,
				})
			} finally {
				fixture.host.remove()
			}
		},
	)

	it('writes nothing when constructed dormant and projects the initial size silently when the separator takes a box', async () => {
		const root = render(`
			<style>
				.dormant-stage { display: flex; width: 600px; height: 200px; gap: 16px; }
				.dormant-stage > [data-vn-separator] { flex: 0 0 16px; }
				.d-none { display: none !important; }
			</style>
			<div id="host" class="dormant-stage" data-vn-splitter>
				<div id="dormant-primary" data-vn-pane="primary">Primary</div>
				<div id="dormant-separator" class="d-none" data-vn-separator aria-label="Resize panes"></div>
				<div data-vn-pane="secondary">Secondary</div>
			</div>
		`)
		const host = requireValue(root.querySelector<HTMLElement>('#host'))
		const separator = requireValue(root.querySelector<HTMLElement>('#dormant-separator'))
		const authored = host.outerHTML
		const events = createRecorder<readonly [Event]>()
		const splitter = createVeneerSplitter(host, {
			size: 40,
			collapsible: true,
			on: {
				start: events.handler,
				resize: events.handler,
				change: events.handler,
				end: events.handler,
			},
		})
		try {
			expect(host.outerHTML).toBe(authored)
			expect([splitter.size, splitter.collapsed, events.count]).toStrictEqual([40, false, 0])
			expect(splitter.resize(60)).toBe(false)
			expect(splitter.collapse()).toBe(false)
			expect(splitter.expand()).toBe(false)
			separator.dispatchEvent(createKeyboardEvent('keydown', { key: 'ArrowRight' }))
			separator.dispatchEvent(
				createPointerEvent('pointerdown', { pointerId: 11, button: 0, isPrimary: true }),
			)
			expect([splitter.size, splitter.captured, events.count]).toStrictEqual([40, false, 0])
			expect(host.outerHTML).toBe(authored)

			separator.classList.remove('d-none')
			await waitForCondition(
				'separator projects initial size on box gain',
				() => separator.getAttribute('role') === 'separator',
			)
			expect([
				host.style.getPropertyValue('--vn-splitter-size'),
				separator.getAttribute('aria-valuenow'),
				events.count,
			]).toStrictEqual(['40', '40', 0])
		} finally {
			splitter.destroy()
			root.remove()
		}
	})

	it('returns exact authored markup while dormant, keeps expanded and collapsed sizes silently, and restores them when the separator takes a box', async () => {
		const root = render(`
			<style>
				.standby-host { display: flex; width: 600px; height: 200px; gap: 16px; }
				.standby-host > [data-vn-separator] { flex: 0 0 16px; }
				.d-none { display: none !important; }
			</style>
			<div id="wrap">
				<div id="host" class="standby-host" data-vn-splitter>
					<div id="standby-primary" data-vn-pane="primary">Primary</div>
					<div id="standby-separator" data-vn-separator aria-label="Resize panes"></div>
					<div id="standby-secondary" data-vn-pane="secondary">Secondary</div>
				</div>
			</div>
		`)
		const wrap = requireValue(root.querySelector<HTMLElement>('#wrap'))
		const host = requireValue(root.querySelector<HTMLElement>('#host'))
		const primary = requireValue(root.querySelector<HTMLElement>('#standby-primary'))
		const separator = requireValue(root.querySelector<HTMLElement>('#standby-separator'))
		const authored = host.outerHTML
		const events = createRecorder<readonly [Event]>()
		const splitter = createVeneerSplitter(host, {
			size: 50,
			collapsible: true,
			on: {
				start: events.handler,
				resize: events.handler,
				change: events.handler,
				end: events.handler,
			},
		})
		try {
			expect(splitter.resize(35)).toBe(true)
			expect(host.style.getPropertyValue('--vn-splitter-size')).toBe('35')
			events.clear()

			wrap.classList.add('d-none')
			await waitForCondition(
				'dormant splitter releases markup',
				() => !separator.hasAttribute('role'),
			)
			expect(host.outerHTML).toBe(authored)
			expect([splitter.size, splitter.collapsed, events.count]).toStrictEqual([35, false, 0])
			expect([splitter.resize(70), splitter.collapse(), splitter.expand()]).toStrictEqual([
				false,
				false,
				false,
			])
			separator.dispatchEvent(createKeyboardEvent('keydown', { key: 'ArrowRight' }))
			separator.dispatchEvent(
				createPointerEvent('pointerdown', { pointerId: 12, button: 0, isPrimary: true }),
			)
			expect([splitter.size, splitter.captured, events.count]).toStrictEqual([35, false, 0])
			expect(host.outerHTML).toBe(authored)

			wrap.classList.remove('d-none')
			await waitForCondition(
				'awake splitter restores kept expanded size',
				() => separator.getAttribute('aria-valuenow') === '35',
			)
			expect([
				host.style.getPropertyValue('--vn-splitter-size'),
				splitter.size,
				splitter.collapsed,
				primary.hidden,
				events.count,
			]).toStrictEqual(['35', 35, false, false, 0])

			expect(splitter.collapse()).toBe(true)
			expect([splitter.size, splitter.collapsed, primary.hidden, primary.inert]).toStrictEqual([
				0,
				true,
				true,
				true,
			])
			events.clear()

			wrap.classList.add('d-none')
			await waitForCondition(
				'collapsed splitter releases markup while dormant',
				() => !separator.hasAttribute('role'),
			)
			expect(host.outerHTML).toBe(authored)
			expect([splitter.size, splitter.collapsed, events.count]).toStrictEqual([0, true, 0])
			expect([splitter.expand(), splitter.resize(60)]).toStrictEqual([false, false])
			expect(events.count).toBe(0)

			wrap.classList.remove('d-none')
			await waitForCondition(
				'awake splitter restores kept collapsed state',
				() => separator.getAttribute('aria-valuenow') === '0',
			)
			expect([
				host.style.getPropertyValue('--vn-splitter-size'),
				splitter.size,
				splitter.collapsed,
				primary.hidden,
				primary.inert,
				events.count,
			]).toStrictEqual(['0', 0, true, true, true, 0])

			wrap.classList.add('d-none')
			await waitForCondition(
				'splitter goes dormant before destroy',
				() => !separator.hasAttribute('role'),
			)
			splitter.destroy()
			expect([splitter.destroyed, splitter.size, events.count]).toStrictEqual([true, 0, 0])
			expect(host.outerHTML).toBe(authored)
			wrap.classList.remove('d-none')
			await waitForFrame()
			await waitForFrame()
			expect(host.outerHTML).toBe(authored)
		} finally {
			splitter.destroy()
			root.remove()
		}
	})

	it('ends a gesture in flight through geometry checks when the separator loses its box and releases its markup', async () => {
		const root = render(`
			<style>
				.flight-host { display: flex; width: 600px; height: 200px; gap: 16px; }
				.flight-host > [data-vn-separator] { flex: 0 0 16px; }
				.d-none { display: none !important; }
			</style>
			<div id="wrap">
				<div id="host" class="flight-host" data-vn-splitter>
					<div id="flight-primary" data-vn-pane="primary">Primary</div>
					<div id="flight-separator" data-vn-separator aria-label="Resize panes"></div>
					<div data-vn-pane="secondary">Secondary</div>
				</div>
			</div>
		`)
		const wrap = requireValue(root.querySelector<HTMLElement>('#wrap'))
		const host = requireValue(root.querySelector<HTMLElement>('#host'))
		const separator = requireValue(root.querySelector<HTMLElement>('#flight-separator'))
		const authored = host.outerHTML
		const changed = createRecorder<readonly [VeneerSplitterEventMap['change']]>()
		const ended = createRecorder<readonly [VeneerSplitterEventMap['end']]>()
		const splitter = createVeneerSplitter(host, {
			on: { change: changed.handler, end: ended.handler },
		})
		try {
			const rect = separator.getBoundingClientRect()
			const point = readProtocolPoint(separator, { x: rect.width / 2, y: rect.height / 2 })
			await pressMouse(point)
			await waitForCondition('moved gesture starts', () => splitter.captured)
			await dragMouse({ x: point.x + 60, y: point.y })
			await waitForCondition('moved gesture changes size', () => splitter.size > 50)
			wrap.classList.add('d-none')
			await waitForCondition('box loss ends moved gesture', () => !splitter.captured)
			expect(splitter.size).toBe(50)
			expect(changed.calls.at(-1)?.[0].detail.by).toBe('restore')
			expect(ended.calls.at(-1)?.[0].detail).toStrictEqual({ from: 50, to: 50, aborted: true })
			expect(host.outerHTML).toBe(authored)
			await releaseNativeDrag()

			wrap.classList.remove('d-none')
			await waitForCondition(
				'splitter restores after moved gesture box loss',
				() => separator.getAttribute('aria-valuenow') === '50',
			)
			changed.clear()
			ended.clear()
			const secondRect = separator.getBoundingClientRect()
			const secondPoint = readProtocolPoint(separator, {
				x: secondRect.width / 2,
				y: secondRect.height / 2,
			})
			await pressMouse(secondPoint)
			await waitForCondition('unmoved gesture starts', () => splitter.captured)
			wrap.classList.add('d-none')
			await waitForCondition('box loss ends unmoved gesture', () => !splitter.captured)
			expect([splitter.size, changed.count, ended.count]).toStrictEqual([50, 0, 1])
			expect(ended.calls[0]?.[0].detail).toStrictEqual({ from: 50, to: 50, aborted: true })
			expect(host.outerHTML).toBe(authored)
		} finally {
			splitter.destroy()
			root.remove()
			await releaseNativeDrag()
		}
	})

	it('treats a separator inside a closed details element or a hidden tab as dormant and restores its kept size on open', async () => {
		const root = render(`
			<style>
				.container-host { display: flex; width: 600px; height: 200px; gap: 16px; }
				.container-host > [data-vn-separator] { flex: 0 0 16px; }
				.tab-content > .tab-pane { display: none; }
				.tab-content > .active { display: block; }
			</style>
			<details id="disclosure">
				<summary>Panes</summary>
				<div id="details-host" class="container-host" data-vn-splitter>
					<div id="details-primary" data-vn-pane="primary">Primary</div>
					<div id="details-separator" data-vn-separator aria-label="Resize details panes"></div>
					<div data-vn-pane="secondary">Secondary</div>
				</div>
			</details>
			<ul class="nav nav-tabs" role="tablist">
				<li class="nav-item" role="presentation">
					<button id="tab-button-one" class="nav-link active" data-bs-toggle="tab" data-bs-target="#tab-pane-one" type="button" role="tab">One</button>
				</li>
				<li class="nav-item" role="presentation">
					<button id="tab-button-two" class="nav-link" data-bs-toggle="tab" data-bs-target="#tab-pane-two" type="button" role="tab">Two</button>
				</li>
			</ul>
			<div class="tab-content">
				<div id="tab-pane-one" class="tab-pane active" role="tabpanel">First tab</div>
				<div id="tab-pane-two" class="tab-pane" role="tabpanel">
					<div id="tab-host" class="container-host" data-vn-splitter>
						<div id="tab-primary" data-vn-pane="primary">Primary</div>
						<div id="tab-separator" data-vn-separator aria-label="Resize tab panes"></div>
						<div data-vn-pane="secondary">Secondary</div>
					</div>
				</div>
			</div>
		`)
		const disclosure = requireValue(root.querySelector<HTMLDetailsElement>('#disclosure'))
		const detailsHost = requireValue(root.querySelector<HTMLElement>('#details-host'))
		const detailsSeparator = requireValue(root.querySelector<HTMLElement>('#details-separator'))
		const detailsAuthored = detailsHost.outerHTML
		const detailsEvents = createRecorder<readonly [Event]>()
		const detailsSplitter = createVeneerSplitter(detailsHost, {
			size: 35,
			collapsible: true,
			on: {
				start: detailsEvents.handler,
				resize: detailsEvents.handler,
				change: detailsEvents.handler,
				end: detailsEvents.handler,
			},
		})
		const tabOneButton = requireValue(root.querySelector<HTMLButtonElement>('#tab-button-one'))
		const tabTwoButton = requireValue(root.querySelector<HTMLButtonElement>('#tab-button-two'))
		const tabOne = createBootstrapTab(tabOneButton)
		const tabTwo = createBootstrapTab(tabTwoButton)
		const tabHost = requireValue(root.querySelector<HTMLElement>('#tab-host'))
		const tabSeparator = requireValue(root.querySelector<HTMLElement>('#tab-separator'))
		const tabAuthored = tabHost.outerHTML
		const tabEvents = createRecorder<readonly [Event]>()
		const tabSplitter = createVeneerSplitter(tabHost, {
			size: 42,
			collapsible: true,
			on: {
				start: tabEvents.handler,
				resize: tabEvents.handler,
				change: tabEvents.handler,
				end: tabEvents.handler,
			},
		})
		try {
			expect(detailsHost.outerHTML).toBe(detailsAuthored)
			expect([detailsSplitter.resize(60), detailsEvents.count]).toStrictEqual([false, 0])
			disclosure.open = true
			await waitForCondition(
				'details open restores initial size',
				() => detailsSeparator.getAttribute('aria-valuenow') === '35',
			)
			expect([
				detailsHost.style.getPropertyValue('--vn-splitter-size'),
				detailsEvents.count,
			]).toStrictEqual(['35', 0])
			expect(detailsSplitter.resize(65)).toBe(true)
			detailsEvents.clear()
			disclosure.open = false
			await waitForCondition(
				'details close releases markup',
				() => !detailsSeparator.hasAttribute('role'),
			)
			expect(detailsHost.outerHTML).toBe(detailsAuthored)
			expect([detailsSplitter.size, detailsEvents.count]).toStrictEqual([65, 0])
			disclosure.open = true
			await waitForCondition(
				'details reopen restores kept size',
				() => detailsSeparator.getAttribute('aria-valuenow') === '65',
			)
			expect([
				detailsHost.style.getPropertyValue('--vn-splitter-size'),
				detailsEvents.count,
			]).toStrictEqual(['65', 0])

			expect(tabHost.outerHTML).toBe(tabAuthored)
			expect([tabSplitter.resize(70), tabEvents.count]).toStrictEqual([false, 0])
			tabTwo.show()
			await waitForCondition(
				'active tab projects initial size',
				() => tabSeparator.getAttribute('aria-valuenow') === '42',
			)
			expect([tabHost.style.getPropertyValue('--vn-splitter-size'), tabEvents.count]).toStrictEqual(
				['42', 0],
			)
			expect(tabSplitter.resize(68)).toBe(true)
			tabEvents.clear()
			tabOne.show()
			await waitForCondition('hidden tab releases markup', () => !tabSeparator.hasAttribute('role'))
			expect(tabHost.outerHTML).toBe(tabAuthored)
			expect([tabSplitter.size, tabEvents.count]).toStrictEqual([68, 0])
			tabTwo.show()
			await waitForCondition(
				'reopened tab restores kept size',
				() => tabSeparator.getAttribute('aria-valuenow') === '68',
			)
			expect([tabHost.style.getPropertyValue('--vn-splitter-size'), tabEvents.count]).toStrictEqual(
				['68', 0],
			)
		} finally {
			detailsSplitter.destroy()
			tabSplitter.destroy()
			tabOne.dispose()
			tabTwo.dispose()
			root.remove()
		}
	})
})

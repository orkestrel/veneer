import type { SplitterEventMap, SplitterInterface } from '@src/browser'
import { createRecorder, requireValue, waitForCondition } from '@orkestrel/test'
import { createPointerEvent } from '@orkestrel/test/browser'
import {
	createSplitter,
	createSplitterPlugin,
	createVeneer,
	Registry,
	Splitter,
} from '@src/browser'
import { cdp, userEvent } from 'vitest/browser'
import { describe, expect, it } from 'vitest'
import {
	createEngineErrorListener,
	isCDPSender,
	readCDPPoint,
	renderSplitterFixture,
} from '../../setupBrowser.js'

describe('Splitter', () => {
	it('projects accessible values and actual pane percentages with fixed handle and gaps excluded', () => {
		const { host, primary, separator, secondary } = renderSplitterFixture()
		const splitter = createSplitter(host, { size: 40 })
		try {
			expect(splitter.element).toBe(host)
			expect(splitter.size).toBe(40)
			expect(splitter.collapsed).toBe(false)
			expect(splitter.resizing).toBe(false)
			expect(primary.getBoundingClientRect().width).toBeCloseTo(552 * 0.4, 1)
			expect(secondary.getBoundingClientRect().width).toBeCloseTo(552 * 0.6, 1)
			expect(separator.getAttribute('role')).toBe('separator')
			expect(separator.getAttribute('tabindex')).toBe('0')
			expect(separator.getAttribute('aria-controls')).toBe(primary.id)
			expect(separator.getAttribute('aria-orientation')).toBe('vertical')
			expect(separator.getAttribute('aria-valuenow')).toBe('40')
			expect(separator.getAttribute('aria-valuemin')).toBe('10')
			expect(separator.getAttribute('aria-valuemax')).toBe('90')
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
			host.remove()
		}
	})

	it('uses native unmodified keyboard direction, bounds, collapse focus, and remembered expansion in RTL', async () => {
		const { host, primary, separator } = renderSplitterFixture()
		host.dir = 'rtl'
		const splitter = createSplitter(host, { size: 40, collapsible: true })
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
			expect(splitter.resize(35)).toBe(true)
			expect(splitter.collapsed).toBe(false)
			splitter.collapse()
			splitter.expand()
			expect(splitter.size).toBe(35)
		} finally {
			splitter.destroy()
			host.remove()
		}
	})

	it('uses stacked physical geometry and vertical keyboard commands', async () => {
		const { host, primary, separator } = renderSplitterFixture(true)
		const splitter = createSplitter(host, { vertical: true })
		try {
			expect(host.hasAttribute('data-vn-splitter-vertical')).toBe(true)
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
		const started = createRecorder<readonly [SplitterEventMap['start']]>()
		const changed = createRecorder<readonly [SplitterEventMap['change']]>()
		const ended = createRecorder<readonly [SplitterEventMap['end']]>()
		const splitter = createSplitter(host, {
			on: { start: started.handler, change: changed.handler, end: ended.handler },
		})
		const session: unknown = cdp()
		if (!isCDPSender(session)) throw new Error('Missing CDP sender')
		const rect = separator.getBoundingClientRect()
		const { x, y } = readCDPPoint(separator, { x: rect.width / 2, y: rect.height / 2 })
		const destination = readCDPPoint(separator, { x: rect.width / 2 + 55.2, y: rect.height / 2 })
		try {
			await session.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y })
			await session.send('Input.dispatchMouseEvent', {
				type: 'mousePressed',
				x,
				y,
				button: 'left',
				buttons: 1,
				clickCount: 1,
			})
			expect(splitter.resizing).toBe(true)
			expect(splitter.size).toBe(50)
			expect(started.count).toBe(1)
			expect(splitter.resize(70)).toBe(false)
			expect(splitter.collapse()).toBe(false)
			separator.dispatchEvent(
				createPointerEvent('pointerdown', { pointerId: 99, isPrimary: true, button: 0 }),
			)
			expect(started.count).toBe(1)
			await session.send('Input.dispatchMouseEvent', {
				type: 'mouseMoved',
				...destination,
				button: 'left',
				buttons: 1,
			})
			await waitForCondition('native pointer pane change', () => splitter.size !== 50)
			expect(splitter.size).toBeCloseTo(60, 0)
			await session.send('Input.dispatchMouseEvent', {
				type: 'mouseReleased',
				...destination,
				button: 'left',
				buttons: 0,
				clickCount: 1,
			})
			expect(splitter.resizing).toBe(false)
			expect(host.hasAttribute('data-vn-resizing')).toBe(false)
			expect(ended.count).toBe(1)
			expect(ended.calls[0]?.[0].detail).toEqual({ from: 50, to: splitter.size, canceled: false })
			expect(changed.calls[0]?.[0].detail.by).toBe('pointer')
			expect(changed.calls[0]?.[0].cancelable).toBe(false)
			expect(ended.calls[0]?.[0].cancelable).toBe(false)
		} finally {
			splitter.destroy()
			host.remove()
			await session.send('Input.dispatchMouseEvent', {
				type: 'mouseReleased',
				x,
				y,
				button: 'left',
				buttons: 0,
			})
			await session.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: -1, y: -1 })
		}
	})

	it('restores native gestures on Escape, fixture cancellation, lost capture, blur, disconnection, and geometry change', async () => {
		const { host, separator } = renderSplitterFixture()
		const changed = createRecorder<readonly [SplitterEventMap['change']]>()
		const ended = createRecorder<readonly [SplitterEventMap['end']]>()
		let pointer = 0
		const splitter = createSplitter(host, { on: { change: changed.handler, end: ended.handler } })
		separator.addEventListener('pointerdown', (event) => {
			pointer = event.pointerId
		})
		const session: unknown = cdp()
		if (!isCDPSender(session)) throw new Error('Missing CDP sender')
		try {
			for (const ending of ['escape', 'cancel', 'capture', 'blur', 'disconnect', 'geometry']) {
				const rect = separator.getBoundingClientRect()
				const { x, y } = readCDPPoint(separator, { x: rect.width / 2, y: rect.height / 2 })
				await session.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y })
				await session.send('Input.dispatchMouseEvent', {
					type: 'mousePressed',
					x,
					y,
					button: 'left',
					buttons: 1,
					clickCount: 1,
				})
				await session.send('Input.dispatchMouseEvent', {
					type: 'mouseMoved',
					x: x + 50,
					y,
					button: 'left',
					buttons: 1,
				})
				await waitForCondition('native gesture pane change', () => splitter.size !== 50)
				expect(splitter.size).toBeGreaterThan(50)
				if (ending === 'escape') await userEvent.keyboard('{Escape}')
				else if (ending === 'cancel')
					separator.dispatchEvent(createPointerEvent('pointercancel', { pointerId: pointer }))
				else if (ending === 'capture') separator.releasePointerCapture(pointer)
				else if (ending === 'blur') window.dispatchEvent(new Event('blur'))
				else if (ending === 'disconnect') host.remove()
				else host.style.width = '640px'
				await waitForCondition(`splitter ${ending} cancellation`, () => !splitter.resizing)
				expect(splitter.size).toBe(50)
				expect(changed.calls.at(-1)?.[0].detail.by).toBe('restore')
				expect(ended.calls.at(-1)?.[0].detail.canceled).toBe(true)
				if (!host.isConnected) document.body.append(host)
				host.style.width = '600px'
				await session.send('Input.dispatchMouseEvent', {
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
			await session.send('Input.dispatchMouseEvent', {
				type: 'mouseReleased',
				x: 0,
				y: 0,
				button: 'left',
				buttons: 0,
			})
			await session.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: -1, y: -1 })
		}
	})

	it('accepts hidden construction and refuses hidden, disconnected, disabled, and failed-capture operations', () => {
		const { host, separator } = renderSplitterFixture()
		host.style.display = 'none'
		const splitter = createSplitter(host, { collapsible: true })
		try {
			expect(splitter.resize(60)).toBe(false)
			host.style.display = 'flex'
			expect(splitter.resize(60)).toBe(true)
			host.setAttribute('aria-disabled', 'true')
			expect(splitter.collapse()).toBe(false)
			host.removeAttribute('aria-disabled')
			separator.setAttribute('aria-disabled', 'true')
			expect(splitter.resize(70)).toBe(false)
			separator.removeAttribute('aria-disabled')
			separator.dispatchEvent(
				createPointerEvent('pointerdown', { pointerId: 999, button: 0, isPrimary: true }),
			)
			expect(splitter.resizing).toBe(false)
			host.remove()
			expect(splitter.resize(70)).toBe(false)
		} finally {
			splitter.destroy()
			host.remove()
		}
	})

	it('vetoes before focus or projection and rejects callback reentrancy with destroy dominating pending writes', () => {
		const { host, primary, separator } = renderSplitterFixture()
		let mode = 'veto'
		const changed = createRecorder<readonly [SplitterEventMap['change']]>()
		const button = document.createElement('button')
		primary.append(button)
		const component: SplitterInterface = createSplitter(host, {
			collapsible: true,
			on: {
				change: changed.handler,
				resize: (event) => {
					expect(component?.resize(80)).toBe(false)
					if (mode === 'veto') event.preventDefault()
					else component?.destroy()
				},
			},
		})
		try {
			button.focus()
			expect(component.collapse()).toBe(false)
			expect(document.activeElement).toBe(button)
			expect(primary.hidden).toBe(false)
			expect(component.size).toBe(50)
			mode = 'destroy'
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
		const splitter = createSplitter(host, { collapsible: true })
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
			expect(new Registry(document).component(createSplitterPlugin(), host)).toBeUndefined()
		} finally {
			splitter.destroy()
			host.remove()
		}
	})

	it('rejects invalid options and anatomy and rolls back registry construction failures', () => {
		const { host, primary, separator } = renderSplitterFixture()
		try {
			for (const options of [
				{ min: 0 },
				{ max: 100 },
				{ min: 60, max: 40 },
				{ size: 5 },
				{ size: NaN },
				{ step: 0 },
				{ step: 101 },
			])
				expect(() => createSplitter(host, options)).toThrow(
					expect.objectContaining({ code: 'SPLITTER_OPTIONS' }),
				)
			separator.removeAttribute('aria-label')
			expect(() => createSplitter(host)).toThrow(expect.objectContaining({ code: 'SPLITTER_NAME' }))
			separator.setAttribute('aria-label', 'Size')
			const duplicate = document.createElement('div')
			duplicate.id = primary.id
			host.append(duplicate)
			expect(() => createSplitter(host)).toThrow(expect.objectContaining({ code: 'SPLITTER_ID' }))
			duplicate.remove()
			separator.setAttribute('data-vn-pane', 'primary')
			expect(() => createSplitter(host)).toThrow(
				expect.objectContaining({ code: 'SPLITTER_ANATOMY' }),
			)
			separator.removeAttribute('data-vn-pane')
			const context = new Registry(document).context(createSplitterPlugin())
			const first = new Splitter(host, context)
			expect(() => new Splitter(host, context)).toThrow(
				expect.objectContaining({ code: 'REGISTRY_CONFLICT' }),
			)
			expect(context.component(host)).toBe(first)
			first.destroy()
			expect(separator.hasAttribute('role')).toBe(false)
		} finally {
			new Registry(document).component(createSplitterPlugin(), host)?.destroy()
			host.remove()
		}
	})

	it('boots and recreates through the actual scope, factory, and shared registry', () => {
		const { host } = renderSplitterFixture()
		const scope = createVeneer(host, { plugins: [createSplitterPlugin()] })
		try {
			const first = requireValue(new Registry(document).component(createSplitterPlugin(), host))
			expect(createSplitter(host)).toBe(first)
			scope.destroy()
			expect(first.destroyed).toBe(true)
			const replacement = createSplitter(host)
			expect(replacement).not.toBe(first)
			replacement.destroy()
		} finally {
			scope.destroy()
			host.remove()
		}
	})

	it('handles vetoed and destroyed start hooks and recovers from a throwing resize hook', () => {
		const { host, separator } = renderSplitterFixture()
		const vetoed = createSplitter(host, { on: { start: (event) => event.preventDefault() } })
		separator.dispatchEvent(
			createPointerEvent('pointerdown', { pointerId: 999, isPrimary: true, button: 0 }),
		)
		expect(vetoed.resizing).toBe(false)
		vetoed.destroy()
		const doomed: SplitterInterface = createSplitter(host, {
			on: { start: () => doomed.destroy() },
		})
		separator.dispatchEvent(
			createPointerEvent('pointerdown', { pointerId: 999, isPrimary: true, button: 0 }),
		)
		expect(doomed.destroyed).toBe(true)
		expect(host.hasAttribute('data-vn-resizing')).toBe(false)
		const failure = new Error('Expected pane hook failure')
		const errors = createRecorder<readonly [ErrorEvent]>()
		const listener = createEngineErrorListener(failure, errors.handler)
		window.addEventListener('error', listener, { capture: true })
		let throwing = true
		const splitter = createSplitter(host, {
			on: {
				resize: () => {
					if (throwing) throw failure
				},
			},
		})
		try {
			expect(splitter.resize(60)).toBe(true)
			throwing = false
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
		const session: unknown = cdp()
		if (!isCDPSender(session)) throw new Error('Missing CDP sender')
		try {
			for (const vertical of [false, true]) {
				const { host, separator } = renderSplitterFixture(vertical)
				host.style.width = '300px'
				host.style.height = '240px'
				host.style.flexDirection = vertical ? 'column-reverse' : 'row-reverse'
				const splitter = createSplitter(host, { vertical, size: 40, collapsible: true })
				try {
					const rect = separator.getBoundingClientRect()
					const point = readCDPPoint(separator, { x: rect.width / 2, y: rect.height / 2 })
					const destination = readCDPPoint(separator, {
						x: rect.width / 2 - (vertical ? 0 : 40),
						y: rect.height / 2 - (vertical ? 30 : 0),
					})
					await session.send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...point })
					await session.send('Input.dispatchMouseEvent', {
						type: 'mousePressed',
						...point,
						button: 'left',
						buttons: 1,
						clickCount: 1,
					})
					await session.send('Input.dispatchMouseEvent', {
						type: 'mouseMoved',
						...destination,
						button: 'left',
						buttons: 1,
					})
					await waitForCondition('reversed native pane size', () => splitter.size > 40)
					await session.send('Input.dispatchMouseEvent', {
						type: 'mouseReleased',
						...destination,
						button: 'left',
						buttons: 0,
					})
					await waitForCondition('reversed gesture completes', () => !splitter.resizing)
					splitter.resize(40)
					expect(splitter.collapse()).toBe(true)
					expect(splitter.collapsed).toBe(true)
					const collapsed = separator.getBoundingClientRect()
					const origin = readCDPPoint(separator, {
						x: collapsed.width / 2,
						y: collapsed.height / 2,
					})
					const expanded = readCDPPoint(separator, {
						x: collapsed.width / 2 - (vertical ? 0 : 80),
						y: collapsed.height / 2 - (vertical ? 60 : 0),
					})
					await session.send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...origin })
					await session.send('Input.dispatchMouseEvent', {
						type: 'mousePressed',
						...origin,
						button: 'left',
						buttons: 1,
						clickCount: 1,
					})
					expect(splitter.resizing).toBe(true)
					await session.send('Input.dispatchMouseEvent', {
						type: 'mouseMoved',
						...expanded,
						button: 'left',
						buttons: 1,
					})
					await waitForCondition('collapsed pointer expansion', () => splitter.size > 0)
					expect(splitter.resizing).toBe(true)
					await userEvent.keyboard('{Escape}')
					expect(splitter.collapsed).toBe(true)
					splitter.expand()
					expect(splitter.size).toBe(40)
					await session.send('Input.dispatchMouseEvent', {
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
			await session.send('Input.dispatchMouseEvent', {
				type: 'mouseReleased',
				x: 0,
				y: 0,
				button: 'left',
				buttons: 0,
			})
			await session.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: -1, y: -1 })
		}
	})

	it('suppresses canceled proposals and completion after teardown during native capture', async () => {
		const { host, separator } = renderSplitterFixture()
		const ends = createRecorder<readonly [SplitterEventMap['end']]>()
		let mode = 'cancel'
		const splitter: SplitterInterface = createSplitter(host, {
			on: {
				end: ends.handler,
				resize: () => {
					if (mode === 'cancel') window.dispatchEvent(new Event('blur'))
					else splitter.destroy()
				},
			},
		})
		const session: unknown = cdp()
		if (!isCDPSender(session)) throw new Error('Missing CDP sender')
		try {
			for (const action of ['cancel', 'destroy']) {
				mode = action
				const rect = separator.getBoundingClientRect()
				const point = readCDPPoint(separator, { x: rect.width / 2, y: rect.height / 2 })
				const destination = readCDPPoint(separator, { x: rect.width / 2 + 60, y: rect.height / 2 })
				await session.send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...point })
				await session.send('Input.dispatchMouseEvent', {
					type: 'mousePressed',
					...point,
					button: 'left',
					buttons: 1,
					clickCount: 1,
				})
				await session.send('Input.dispatchMouseEvent', {
					type: 'mouseMoved',
					...destination,
					button: 'left',
					buttons: 1,
				})
				await waitForCondition('callback cancels native capture', () => !splitter.resizing)
				expect(splitter.size).toBe(50)
				expect(ends.count).toBe(1)
				await session.send('Input.dispatchMouseEvent', {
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
			await session.send('Input.dispatchMouseEvent', {
				type: 'mouseReleased',
				x: 0,
				y: 0,
				button: 'left',
				buttons: 0,
			})
			await session.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: -1, y: -1 })
		}
	})
})

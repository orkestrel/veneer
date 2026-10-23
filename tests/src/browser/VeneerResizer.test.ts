import type { ProtocolPoint } from '@orkestrel/test/browser'
import type { VeneerResizerEventMap, VeneerResizerOptions } from '@src/browser'
import * as engines from '@src/browser'
import * as lifecycle from '../../setupBrowser.js'
import { createRecorder, requireValue, waitForCondition } from '@orkestrel/test'
import {
	readAccessibilityNode,
	readProtocolPoint,
	sendProtocol,
	sendTouch,
} from '@orkestrel/test/browser'
import {
	VeneerRegistry,
	VENEER_RESIZER_EVENTS,
	VeneerResizer,
	createVeneerResizer,
	createVeneerResizerPlugin,
	createVeneer,
} from '@src/browser'
import { userEvent } from 'vitest/browser'
import { describe, expect, it } from 'vitest'
import {
	dragMouse,
	pressMouse,
	releaseMouse,
	releaseNativeDrag,
	releaseTouchDrag,
	renderResizerFixture,
} from '../../setupBrowser.js'
import 'bootstrap/dist/css/bootstrap.css'

function readSeparatorPoint(separator: HTMLElement, shift = 0): ProtocolPoint {
	const box = separator.getBoundingClientRect()
	return readProtocolPoint(separator, { x: box.width / 2 + shift, y: box.height / 2 })
}

describe('Resizer', () => {
	it('matches every event cancelability to the gesture contract', async () => {
		const { host, table, separators } = renderResizerFixture()
		const events = createRecorder<readonly [Event]>()
		const resizer = createVeneerResizer(table, {
			on: {
				start: events.handler,
				resize: events.handler,
				change: events.handler,
				end: events.handler,
			},
		})
		try {
			expect(resizer.resize(1, 40)).toBe(true)
			await userEvent.click(requireValue(separators[1]))
			expect(events.calls.map(([event]) => [event.type, event.cancelable])).toEqual([
				['resize.vn.resizer', true],
				['change.vn.resizer', false],
				['start.vn.resizer', true],
				['end.vn.resizer', false],
			])
		} finally {
			resizer.destroy()
			host.remove()
			await releaseNativeDrag()
		}
	})

	it('keeps the authored layout at rest and trades one column edge with the next column at a constant row width', () => {
		const { host, table, cells, separators } = renderResizerFixture()
		const resizer = createVeneerResizer(table)
		const widths = (): readonly number[] => cells.map((cell) => cell.getBoundingClientRect().width)
		try {
			const authored = widths()
			const row = table.getBoundingClientRect().width
			expect(resizer.element).toBe(table)
			expect(resizer.sizes).toBeUndefined()
			expect(resizer.resizing).toBe(false)
			for (const cell of cells) expect(cell.style.getPropertyValue('width')).toBe('')
			for (const separator of separators) {
				expect(separator.getAttribute('role')).toBe('separator')
				expect(separator.getAttribute('tabindex')).toBe('0')
				expect(separator.getAttribute('aria-orientation')).toBe('vertical')
			}
			const share = (requireValue(authored[1]) * 100) / row
			expect(requireValue(separators[1]).getAttribute('aria-valuenow')).toBe(
				String(Math.round(share)),
			)
			expect(requireValue(separators[1]).getAttribute('aria-valuetext')).toBe(
				`${Math.round(share)}%`,
			)
			expect(resizer.resize(1, share + 3)).toBe(true)
			const sizes = requireValue(resizer.sizes)
			expect(sizes).toHaveLength(4)
			expect(sizes.reduce((total, size) => total + size, 0)).toBeCloseTo(100, 6)
			expect(Object.isFrozen(sizes)).toBe(true)
			const resized = widths()
			// The column grows by the share it asked for; the next column gives exactly that width.
			expect(requireValue(resized[1]) - requireValue(authored[1])).toBeCloseTo((row * 3) / 100, 0)
			expect(requireValue(authored[2]) - requireValue(resized[2])).toBeCloseTo((row * 3) / 100, 0)
			expect(resized[0]).toBeCloseTo(requireValue(authored[0]), 0)
			expect(resized[3]).toBeCloseTo(requireValue(authored[3]), 0)
			expect(table.getBoundingClientRect().width).toBeCloseTo(row, 1)
			expect(requireValue(separators[1]).getAttribute('aria-valuenow')).toBe(
				String(Math.round(share + 3)),
			)
			expect(requireValue(cells[1]).style.getPropertyPriority('width')).toBe('important')
			expect(resizer.clear()).toBe(true)
			expect(resizer.sizes).toBeUndefined()
			expect(resizer.clear()).toBe(false)
			for (const cell of cells) expect(cell.style.getPropertyValue('width')).toBe('')
			expect(widths().map(Math.round)).toEqual(authored.map(Math.round))
		} finally {
			resizer.destroy()
			host.remove()
		}
	})

	it('keeps each header name its text while the separator in it reads as a named range', async () => {
		const { host, table, cells, separators } = renderResizerFixture()
		const first = requireValue(cells[0])
		requireValue(cells[1]).setAttribute('aria-label', 'Port of discharge')
		const resizer = createVeneerResizer(table)
		try {
			expect((await readAccessibilityNode(first)).name).toBe('Shipment')
			expect((await readAccessibilityNode(requireValue(cells[1]))).name).toBe('Port of discharge')
			const separator = await readAccessibilityNode(requireValue(separators[0]))
			expect([separator.role, separator.name]).toEqual(['separator', 'Shipment column width'])
			expect([separator.properties.valuemin, separator.properties.valuemax]).toEqual(
				['aria-valuemin', 'aria-valuemax'].map((name) =>
					Number(requireValue(separators[0]).getAttribute(name)),
				),
			)
			// Control: without the projected name, the browser reads the separator's value into the cell's.
			first.removeAttribute('aria-label')
			expect((await readAccessibilityNode(first)).name).not.toBe('Shipment')
		} finally {
			resizer.destroy()
			host.remove()
		}
		expect(requireValue(cells[1]).getAttribute('aria-label')).toBe('Port of discharge')
	})

	it('holds a column at the larger of its content and the minimum, and the next column at its own', () => {
		const { host, table, cells } = renderResizerFixture()
		const resizer = createVeneerResizer(table, { min: 120 })
		try {
			const row = table.getBoundingClientRect().width
			// Shipment's words fit in under 120 pixels, so the minimum is its floor.
			expect(resizer.resize(0, 100)).toBe(true)
			expect(resizer.resize(0, 0)).toBe(true)
			expect(requireValue(cells[0]).getBoundingClientRect().width).toBeCloseTo(120, 0)
			// An unbreakable Carrier value is wider than the minimum, so its content is its floor.
			const value = requireValue(table.tBodies[0]?.rows[0]?.cells[2])
			value.replaceChildren('Baltic_Cargo_Lines')
			const text = document.createRange()
			text.selectNodeContents(value)
			const need = text.getBoundingClientRect().width + 16
			expect(need).toBeGreaterThan(120)
			expect(resizer.resize(1, 100)).toBe(true)
			const carrier = requireValue(cells[2]).getBoundingClientRect().width
			expect(carrier).toBeGreaterThanOrEqual(need - 1)
			expect(carrier).toBeCloseTo((requireValue(resizer.sizes)[2] ?? 0) * (row / 100), 0)
			expect(table.getBoundingClientRect().width).toBeCloseTo(row, 1)
			expect(() => resizer.resize(3, 10)).toThrow(
				expect.objectContaining({ code: 'RESIZER_COLUMN' }),
			)
			for (const size of [NaN, Infinity, -Infinity])
				expect(() => resizer.resize(1, size)).toThrow(
					expect.objectContaining({ code: 'RESIZER_SIZE' }),
				)
		} finally {
			resizer.destroy()
			host.remove()
		}
	})

	it('steps by physical arrows, reaches both bounds with Home and End, and clears with Enter in either direction', async () => {
		for (const direction of ['ltr', 'rtl']) {
			const { host, table, cells, separators } = renderResizerFixture()
			host.dir = direction
			const resizer = createVeneerResizer(table, { step: 5 })
			const separator = requireValue(separators[1])
			const row = cells.reduce((total, cell) => total + cell.getBoundingClientRect().width, 0)
			const share = (requireValue(cells[1]).getBoundingClientRect().width * 100) / row
			try {
				separator.focus()
				const grow = direction === 'ltr' ? 'ArrowRight' : 'ArrowLeft'
				const shrink = direction === 'ltr' ? 'ArrowLeft' : 'ArrowRight'
				await userEvent.keyboard(`{${grow}}`)
				expect(requireValue(resizer.sizes)[1]).toBeCloseTo(share + 5, 1)
				await userEvent.keyboard(`{${shrink}}`)
				expect(requireValue(resizer.sizes)[1]).toBeCloseTo(share, 1)
				await userEvent.keyboard(`{Shift>}{${grow}}{/Shift}`)
				expect(requireValue(resizer.sizes)[1]).toBeCloseTo(share, 1)
				await userEvent.keyboard('{End}')
				expect(separator.getAttribute('aria-valuenow')).toBe(
					separator.getAttribute('aria-valuemax'),
				)
				await userEvent.keyboard('{Home}')
				expect(separator.getAttribute('aria-valuenow')).toBe(
					separator.getAttribute('aria-valuemin'),
				)
				expect(resizer.sizes?.[1]).toBeLessThan(share)
				await userEvent.keyboard('{Enter}')
				expect(resizer.sizes).toBeUndefined()
				separator.dispatchEvent(
					new KeyboardEvent('keydown', { key: grow, bubbles: true, isComposing: true }),
				)
				expect(resizer.sizes).toBeUndefined()
			} finally {
				resizer.destroy()
				host.remove()
			}
		}
	})

	it('announces cancelable proposals, commits after projection, and refuses vetoed changes', () => {
		const { host, table } = renderResizerFixture()
		const changed = createRecorder<readonly [VeneerResizerEventMap['change']]>()
		let veto = true
		const resizer = createVeneerResizer(table, {
			on: {
				resize: (event) => {
					if (veto) event.preventDefault()
				},
				change: changed.handler,
			},
		})
		try {
			expect(resizer.resize(0, 40)).toBe(false)
			expect(resizer.sizes).toBeUndefined()
			expect(changed.count).toBe(0)
			veto = false
			expect(resizer.resize(0, 40)).toBe(true)
			const detail = requireValue(changed.calls[0]?.[0]).detail
			expect(detail.from).toBeUndefined()
			expect(detail.to).toBe(resizer.sizes)
			expect(detail.by).toBe('api')
			expect(Object.isFrozen(detail)).toBe(true)
			expect(changed.calls[0]?.[0].cancelable).toBe(false)
			expect(resizer.resize(0, 40)).toBe(false)
			expect(resizer.clear()).toBe(true)
			expect(requireValue(changed.calls[1]?.[0]).detail.to).toBeUndefined()
			expect(VENEER_RESIZER_EVENTS.change).toBe('change.vn.resizer')
		} finally {
			resizer.destroy()
			host.remove()
		}
	})

	it('drags a captured pointer without a jump, rolls Escape back to the widths before the gesture, and clears on a double click', async () => {
		const { host, table, cells, separators } = renderResizerFixture()
		const started = createRecorder<readonly [VeneerResizerEventMap['start']]>()
		const ended = createRecorder<readonly [VeneerResizerEventMap['end']]>()
		const changed = createRecorder<readonly [VeneerResizerEventMap['change']]>()
		const resizer = createVeneerResizer(table, {
			on: { start: started.handler, end: ended.handler, change: changed.handler },
		})
		const separator = requireValue(separators[1])
		const center = (shift = 0): { readonly x: number; readonly y: number } => {
			const box = separator.getBoundingClientRect()
			return readProtocolPoint(separator, { x: box.width / 2 + shift, y: box.height / 2 })
		}
		const width = (): number => requireValue(cells[1]).getBoundingClientRect().width
		try {
			const authored = width()
			for (const ending of ['release', 'escape']) {
				const start = width()
				const origin = center()
				const destination = center(12)
				await sendProtocol('Input.dispatchMouseEvent', { type: 'mouseMoved', ...origin })
				await sendProtocol('Input.dispatchMouseEvent', {
					type: 'mousePressed',
					...origin,
					button: 'left',
					buttons: 1,
					clickCount: 1,
				})
				expect(resizer.resizing).toBe(true)
				expect(width()).toBe(start)
				expect(table.hasAttribute('data-vn-resizing')).toBe(true)
				expect(separator.hasAttribute('data-vn-resizing')).toBe(true)
				expect(resizer.resize(1, 10)).toBe(false)
				expect(resizer.clear()).toBe(false)
				await sendProtocol('Input.dispatchMouseEvent', {
					type: 'mouseMoved',
					...destination,
					button: 'left',
					buttons: 1,
				})
				await waitForCondition(
					'the column follows the pointer',
					() => Math.abs(width() - start - 12) < 1,
				)
				if (ending === 'escape') await userEvent.keyboard('{Escape}')
				await sendProtocol('Input.dispatchMouseEvent', {
					type: 'mouseReleased',
					...destination,
					button: 'left',
					buttons: 0,
					clickCount: 1,
				})
				expect(resizer.resizing).toBe(false)
				expect(table.hasAttribute('data-vn-resizing')).toBe(false)
				expect(separator.hasAttribute('data-vn-resizing')).toBe(false)
				expect(width()).toBeCloseTo(ending === 'escape' ? start : start + 12, 0)
				expect(changed.calls.at(-1)?.[0].detail.by).toBe(
					ending === 'escape' ? 'restore' : 'pointer',
				)
			}
			expect(width()).toBeCloseTo(authored + 12, 0)
			expect(started.calls.map((call) => call[0].detail)).toEqual([{ column: 1 }, { column: 1 }])
			expect(ended.calls.map((call) => call[0].detail)).toEqual([
				{ column: 1, canceled: false },
				{ column: 1, canceled: true },
			])
			const point = center()
			for (const type of ['mousePressed', 'mouseReleased'])
				await sendProtocol('Input.dispatchMouseEvent', {
					type,
					...point,
					button: 'left',
					buttons: type === 'mousePressed' ? 1 : 0,
					clickCount: 2,
				})
			await waitForCondition('a double click clears the widths', () => resizer.sizes === undefined)
			expect(width()).toBeCloseTo(authored, 0)
		} finally {
			resizer.destroy()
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

	it('reads start, resize, change, and end in order across one release and one Escape rollback', async () => {
		const { host, table, separators } = renderResizerFixture()
		const order = createRecorder<readonly [string]>()
		const resizer = createVeneerResizer(table, {
			on: {
				start: () => order.handler('start'),
				resize: () => order.handler('resize'),
				change: (event) => order.handler(`change:${event.detail.by}`),
				end: (event) => order.handler(`end:${event.detail.canceled}`),
			},
		})
		const separator = requireValue(separators[1])
		try {
			for (const ending of ['release', 'escape']) {
				const origin = readSeparatorPoint(separator)
				const destination = readSeparatorPoint(separator, 12)
				await pressMouse(origin)
				await dragMouse(destination)
				if (ending === 'escape') await userEvent.keyboard('{Escape}')
				await releaseMouse(destination)
			}
			expect(order.calls.map(([name]) => name)).toEqual([
				'start',
				'resize',
				'change:pointer',
				'end:false',
				'start',
				'resize',
				'change:pointer',
				'change:restore',
				'end:true',
			])
		} finally {
			resizer.destroy()
			host.remove()
			await releaseNativeDrag()
		}
	})

	it('refuses a gesture whose start is prevented and keeps a drag alive through a vetoed resize', async () => {
		const { host, table, separators } = renderResizerFixture()
		const ended = createRecorder<readonly [VeneerResizerEventMap['end']]>()
		const changed = createRecorder<readonly [VeneerResizerEventMap['change']]>()
		let refuse = true
		let veto = true
		const resizer = createVeneerResizer(table, {
			on: {
				start: (event) => {
					if (refuse) event.preventDefault()
				},
				resize: (event) => {
					if (veto) event.preventDefault()
				},
				change: changed.handler,
				end: ended.handler,
			},
		})
		const separator = requireValue(separators[1])
		try {
			const origin = readSeparatorPoint(separator)
			await pressMouse(origin)
			expect(resizer.resizing).toBe(false)
			expect(table.hasAttribute('data-vn-resizing')).toBe(false)
			await dragMouse(readSeparatorPoint(separator, 12))
			await releaseMouse(readSeparatorPoint(separator, 12))
			expect(changed.count).toBe(0)
			expect(ended.count).toBe(0)
			refuse = false
			await pressMouse(origin)
			expect(resizer.resizing).toBe(true)
			await dragMouse(readSeparatorPoint(separator, 12))
			expect(changed.count).toBe(0)
			expect(resizer.resizing).toBe(true)
			veto = false
			await dragMouse(readSeparatorPoint(separator, 14))
			await waitForCondition('the drag continues after the veto', () => changed.count > 0)
			await releaseMouse(readSeparatorPoint(separator, 14))
			expect(resizer.resizing).toBe(false)
			expect(ended.calls.map((call) => call[0].detail.canceled)).toEqual([false])
		} finally {
			resizer.destroy()
			host.remove()
			await releaseNativeDrag()
		}
	})

	it('rolls back and ends a gesture when the capture is released and when a touch is canceled', async () => {
		const { host, table, cells, separators } = renderResizerFixture()
		const ended = createRecorder<readonly [VeneerResizerEventMap['end']]>()
		const resizer = createVeneerResizer(table, { on: { end: ended.handler } })
		const separator = requireValue(separators[1])
		let pointer = -1
		separator.addEventListener('pointerdown', (event) => {
			pointer = event.pointerId
		})
		const width = (): number => requireValue(cells[1]).getBoundingClientRect().width
		// Unproven: a window blur and a hidden document also end a gesture, but a headless Chromium
		// page can neither lose window focus nor become hidden, and neither is simulated here.
		// A headed run that switches to another window and to another tab mid-drag would prove them.
		const verify = (name: string, index: number, start: number): void => {
			expect([name, resizer.resizing]).toEqual([name, false])
			expect([name, table.hasAttribute('data-vn-resizing')]).toEqual([name, false])
			expect(width()).toBeCloseTo(start, 0)
			expect([name, ended.calls.length]).toEqual([name, index + 1])
			expect(ended.calls.at(-1)?.[0].detail).toEqual({ column: 1, canceled: true })
		}
		try {
			const start = width()
			const destination = readSeparatorPoint(separator, 12)
			await pressMouse(readSeparatorPoint(separator))
			expect(resizer.resizing).toBe(true)
			await dragMouse(destination)
			await waitForCondition(
				'lost capture follows the pointer',
				() => Math.abs(width() - start - 12) < 1,
			)
			separator.releasePointerCapture(pointer)
			await waitForCondition('the lost capture ends the gesture', () => !resizer.resizing)
			verify('lostpointercapture', 0, start)
			await releaseMouse(destination)
			await sendTouch('touchStart', separator, { x: 2, y: 10 })
			await waitForCondition('the touch starts the gesture', () => resizer.resizing)
			await sendTouch('touchMove', separator, { x: 14, y: 10 })
			await waitForCondition(
				'pointercancel follows the touch',
				() => Math.abs(width() - start - 12) < 1,
			)
			await sendTouch('touchCancel')
			await waitForCondition('the cancellation ends the gesture', () => !resizer.resizing)
			verify('pointercancel', 1, start)
		} finally {
			resizer.destroy()
			host.remove()
			await releaseTouchDrag()
		}
	})

	it('releases the pointer capture and the gesture on destroy mid-drag', async () => {
		const { host, table, separators } = renderResizerFixture()
		const ended = createRecorder<readonly [VeneerResizerEventMap['end']]>()
		const resizer = createVeneerResizer(table, { on: { end: ended.handler } })
		const separator = requireValue(separators[1])
		let pointer = -1
		separator.addEventListener('pointerdown', (event) => {
			pointer = event.pointerId
		})
		try {
			await pressMouse(readSeparatorPoint(separator))
			expect(separator.hasPointerCapture(pointer)).toBe(true)
			resizer.destroy()
			expect(separator.hasPointerCapture(pointer)).toBe(false)
			expect(resizer.resizing).toBe(false)
			expect(ended.count).toBe(0)
		} finally {
			resizer.destroy()
			host.remove()
			await releaseNativeDrag()
		}
	})

	it('ends a drag when the captured separator is removed from the document', async () => {
		const { host, table, separators } = renderResizerFixture()
		const resizer = createVeneerResizer(table)
		const separator = requireValue(separators[1])
		try {
			const origin = readSeparatorPoint(separator)
			await pressMouse(origin)
			expect(resizer.resizing).toBe(true)
			separator.remove()
			await releaseMouse(origin)
			await waitForCondition('the removed separator ends the gesture', () => !resizer.resizing)
			expect(table.hasAttribute('data-vn-resizing')).toBe(false)
			expect(separator.hasAttribute('data-vn-resizing')).toBe(false)
		} finally {
			resizer.destroy()
			host.remove()
			await releaseNativeDrag()
		}
	})

	it('commits no further width once the gesture separator turns aria-disabled', async () => {
		const { host, table, separators } = renderResizerFixture()
		const separator = requireValue(separators[1])
		const changed = createRecorder<readonly [VeneerResizerEventMap['change']]>()
		const resizer = createVeneerResizer(table, {
			on: {
				change: (event) => {
					changed.handler(event)
					separator.setAttribute('aria-disabled', 'true')
				},
			},
		})
		try {
			await pressMouse(readSeparatorPoint(separator))
			await dragMouse(readSeparatorPoint(separator, 12))
			await waitForCondition('the first move commits', () => changed.count === 1)
			const sizes = resizer.sizes
			await dragMouse(readSeparatorPoint(separator, 30))
			await new Promise<void>((resolve) => setTimeout(resolve, 50))
			expect(changed.count).toBe(1)
			expect(resizer.sizes).toBe(sizes)
			await releaseMouse(readSeparatorPoint(separator, 30))
			expect(resizer.resizing).toBe(false)
		} finally {
			resizer.destroy()
			host.remove()
			await releaseNativeDrag()
		}
	})

	it('refuses keys, presses, and double clicks on an aria-disabled separator', async () => {
		const { host, table, separators } = renderResizerFixture()
		const started = createRecorder<readonly [VeneerResizerEventMap['start']]>()
		const resizer = createVeneerResizer(table, { on: { start: started.handler } })
		const separator = requireValue(separators[1])
		try {
			expect(resizer.resize(1, 40)).toBe(true)
			const sizes = resizer.sizes
			separator.setAttribute('aria-disabled', 'true')
			separator.focus()
			await userEvent.keyboard('{ArrowRight}{ArrowLeft}{Home}{End}')
			expect(resizer.sizes).toBe(sizes)
			await userEvent.keyboard('{Enter}')
			expect(resizer.sizes).toBe(sizes)
			await pressMouse(readSeparatorPoint(separator))
			expect(resizer.resizing).toBe(false)
			expect(started.count).toBe(0)
			await releaseMouse(readSeparatorPoint(separator))
			separator.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }))
			expect(resizer.sizes).toBe(sizes)
			separator.removeAttribute('aria-disabled')
			separator.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }))
			expect(resizer.sizes).toBeUndefined()
		} finally {
			resizer.destroy()
			host.remove()
			await releaseNativeDrag()
		}
	})

	it('measures a table first hidden when its separator takes focus, and refuses changes while hidden or disabled', () => {
		const { host, table, separators } = renderResizerFixture()
		host.hidden = true
		const resizer = createVeneerResizer(table)
		const separator = requireValue(separators[0])
		try {
			expect(separator.hasAttribute('aria-valuenow')).toBe(false)
			expect(resizer.resize(0, 40)).toBe(false)
			host.hidden = false
			separator.focus()
			expect(separator.getAttribute('aria-valuenow')).not.toBeNull()
			table.setAttribute('aria-disabled', 'true')
			expect(resizer.resize(0, 40)).toBe(false)
			table.removeAttribute('aria-disabled')
			separator.setAttribute('aria-disabled', 'true')
			expect(resizer.resize(0, 40)).toBe(false)
			separator.removeAttribute('aria-disabled')
			expect(resizer.resize(0, 40)).toBe(true)
		} finally {
			resizer.destroy()
			host.remove()
		}
	})

	it('wins over an important authored width utility and restores only owned projections on destroy', () => {
		const { host, table, cells, separators } = renderResizerFixture()
		const first = requireValue(cells[0])
		first.classList.add('w-100')
		first.style.setProperty('color', 'red')
		requireValue(separators[0]).setAttribute('tabindex', '-1')
		const resizer = createVeneerResizer(table)
		try {
			const before = first.getBoundingClientRect().width
			expect(resizer.resize(0, 30)).toBe(true)
			expect(first.getBoundingClientRect().width).toBeLessThan(before)
			expect(first.getBoundingClientRect().width).toBeCloseTo(
				(table.getBoundingClientRect().width * 30) / 100,
				0,
			)
		} finally {
			resizer.destroy()
		}
		try {
			expect(resizer.destroyed).toBe(true)
			expect(first.style.getPropertyValue('width')).toBe('')
			expect(first.style.getPropertyValue('color')).toBe('red')
			expect(requireValue(separators[0]).getAttribute('tabindex')).toBe('-1')
			expect(requireValue(separators[1]).hasAttribute('role')).toBe(false)
			expect(first.hasAttribute('aria-label')).toBe(false)
			expect(
				new VeneerRegistry(document).component(createVeneerResizerPlugin(), table),
			).toBeUndefined()
		} finally {
			host.remove()
		}
	})

	it('refuses a missing marker, header row, separator placement, name, and invalid options', () => {
		const cases: ReadonlyArray<readonly [(table: HTMLTableElement) => void, VeneerResizerOptions]> =
			[
				[(table) => table.removeAttribute('data-vn-resizer'), {}],
				[(table) => table.deleteTHead(), {}],
				[
					(table) => {
						const separator = document.createElement('span')
						separator.setAttribute('data-vn-separator', '')
						separator.setAttribute('aria-label', 'Notes column width')
						table.tHead?.rows[0]?.cells[3]?.append(separator)
					},
					{},
				],
				[(table) => table.tHead?.rows[0]?.cells[1]?.setAttribute('colspan', '2'), {}],
				[
					(table) => {
						for (const separator of table.querySelectorAll('[data-vn-separator]'))
							separator.remove()
					},
					{},
				],
				[(table) => table.querySelector('[data-vn-separator]')?.removeAttribute('aria-label'), {}],
				[() => undefined, { min: -1 }],
				[() => undefined, { step: 0 }],
				[() => undefined, { step: Number.NaN }],
			]
		const codes: string[] = []
		for (const [breaks, options] of cases) {
			const { host, table } = renderResizerFixture()
			breaks(table)
			try {
				createVeneerResizer(table, options).destroy()
				codes.push('none')
			} catch (error) {
				codes.push(String(Reflect.get(Object(error), 'code')))
			} finally {
				host.remove()
			}
		}
		expect(codes).toEqual([
			'RESIZER_ANATOMY',
			'RESIZER_ANATOMY',
			'RESIZER_ANATOMY',
			'RESIZER_ANATOMY',
			'RESIZER_ANATOMY',
			'RESIZER_NAME',
			'RESIZER_OPTIONS',
			'RESIZER_OPTIONS',
			'RESIZER_OPTIONS',
		])
		// Control: the unbroken fixture constructs.
		const { host, table } = renderResizerFixture()
		createVeneerResizer(table).destroy()
		host.remove()
	})

	it('boots a marked table from a scope and keeps one registered resizer per table', () => {
		const { host, table } = renderResizerFixture()
		const veneer = createVeneer(host, { plugins: [createVeneerResizerPlugin()] })
		try {
			const booted = new VeneerRegistry(document).component(createVeneerResizerPlugin(), table)
			expect(booted).toBeInstanceOf(VeneerResizer)
			expect(createVeneerResizer(table)).toBe(booted)
		} finally {
			veneer.destroy()
			host.remove()
		}
		expect(
			new VeneerRegistry(document).component(createVeneerResizerPlugin(), table),
		).toBeUndefined()
	})
})
it.each(lifecycle.CONSTRUCTION_CLEANUP_CASES)(
	'rolls back resizer hook getters and preserves the original error: cleanup=%s',
	(throwing) => {
		const fixture = lifecycle.renderResizerFixture()
		const host = fixture.table
		try {
			const result = lifecycle.exerciseConstructionRollback(
				host,
				engines.createVeneerResizerPlugin(),
				(context, failure) =>
					new engines.VeneerResizer(host, context, {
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

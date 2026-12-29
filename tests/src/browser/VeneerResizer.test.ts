import { readSeparatorPoint } from '../../setupBrowser.js'
import type { VeneerResizerEventMap } from '@src/browser'
import * as engines from '@src/browser'
import * as lifecycle from '../../setupBrowser.js'
import { captureError, createRecorder, requireValue, waitForCondition } from '@orkestrel/test'
import {
	createKeyboardEvent,
	readAccessibilityNode,
	render,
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
import { isVeneerError } from '@src/core'
import { userEvent } from 'vitest/browser'
import { describe, expect, it } from 'vitest'
import {
	dragMouse,
	pressMouse,
	readBoxWidth,
	readResizerRollback,
	releaseMouse,
	releaseNativeDrag,
	releaseTouchDrag,
	renderResizerFixture,
	RESIZER_REFUSALS,
	waitForPointerDown,
} from '../../setupBrowser.js'
import 'bootstrap/dist/css/bootstrap.css'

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
		try {
			const authored = cells.map(readBoxWidth)
			const row = table.getBoundingClientRect().width
			expect(resizer.element).toBe(table)
			expect(resizer.sizes).toBeUndefined()
			expect(resizer.captured).toBe(false)
			for (const cell of cells) expect(cell.style.getPropertyValue('width')).toBe('')
			for (const separator of separators) {
				expect(separator.getAttribute('role')).toBe('separator')
				expect(separator.getAttribute('tabindex')).toBe('0')
				expect(separator.getAttribute('aria-orientation')).toBe('vertical')
				const [low, now, high] = ['aria-valuemin', 'aria-valuenow', 'aria-valuemax'].map((name) =>
					Number(requireValue(separator.getAttribute(name))),
				)
				expect(now).toBeGreaterThan(requireValue(low))
				expect(now).toBeLessThan(requireValue(high))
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
			const resized = cells.map(readBoxWidth)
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
			expect(cells.map((cell) => Number.parseFloat(cell.style.width).toFixed(2))).toEqual(
				sizes.map((size) => size.toFixed(2)),
			)
			expect(resizer.clear()).toBe(true)
			expect(resizer.sizes).toBeUndefined()
			expect(resizer.clear()).toBe(false)
			for (const cell of cells) expect(cell.style.getPropertyValue('width')).toBe('')
			expect(cells.map(readBoxWidth).map(Math.round)).toEqual(authored.map(Math.round))
		} finally {
			resizer.destroy()
			host.remove()
		}
	})

	it('keeps each header name its text while the separator in it reads as a named range', async () => {
		const { host, table, cells, separators } = renderResizerFixture()
		const first = requireValue(cells[0])
		requireValue(cells[1]).setAttribute('aria-label', 'Port of discharge')
		const line = requireValue(cells[2])
		requireValue(table.tBodies[0]?.rows[0]?.cells[2]).id = 'line-name'
		line.setAttribute('aria-labelledby', 'line-name')
		const resizer = createVeneerResizer(table)
		try {
			expect(cells.map((cell) => cell.getAttribute('aria-label'))).toEqual([
				'Shipment',
				'Port of discharge',
				null,
				null,
			])
			expect((await readAccessibilityNode(line)).name).toBe('Baltic Cargo Lines')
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
			const block = document.createElement('div')
			block.style.width = '160px'
			value.replaceChildren(block)
			const need = readBoxWidth(block) + 16
			expect(need).toBe(176)
			// The wider value already renders at its floor, so a request for that width changes nothing.
			expect(resizer.resize(1, 100)).toBe(false)
			expect(resizer.resize(1, 0)).toBe(true)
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
			const separator = requireValue(separators[1])
			const next = requireValue(cells[2])
			const row = cells.reduce((total, cell) => total + cell.getBoundingClientRect().width, 0)
			const share = (requireValue(cells[1]).getBoundingClientRect().width * 100) / row
			// The next column gives no width under its content, so the step is half its room in any font.
			const width = readBoxWidth(next)
			table.style.setProperty('width', '0px')
			const step = ((width - readBoxWidth(next)) * 50) / row
			table.style.removeProperty('width')
			const resizer = createVeneerResizer(table, { step })
			try {
				expect(step).toBeGreaterThan(1)
				separator.focus()
				const grow = direction === 'ltr' ? 'ArrowRight' : 'ArrowLeft'
				const shrink = direction === 'ltr' ? 'ArrowLeft' : 'ArrowRight'
				await userEvent.keyboard(`{${grow}}`)
				expect(requireValue(resizer.sizes)[1]).toBeCloseTo(share + step, 1)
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
		const lifted = new AbortController()
		const resizer = createVeneerResizer(table, {
			on: {
				resize: (event) => {
					if (!lifted.signal.aborted) event.preventDefault()
				},
				change: changed.handler,
			},
		})
		try {
			expect(resizer.resize(0, 40)).toBe(false)
			expect(resizer.sizes).toBeUndefined()
			expect(changed.count).toBe(0)
			lifted.abort()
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

	it('keeps the sideways scroll of a wide table when a separator takes the focus and a press', async () => {
		const { host, table, cells, separators } = renderResizerFixture()
		host.style.cssText = 'width:600px;overflow-x:auto;scroll-behavior:smooth'
		table.style.width = '1200px'
		requireValue(cells[0]).style.width = '70%'
		const separator = requireValue(separators[0])
		const resizer = createVeneerResizer(table)
		try {
			host.scrollTo({ left: 600, behavior: 'instant' })
			expect(host.scrollLeft).toBe(600)
			separator.focus({ preventScroll: true })
			expect(host.scrollLeft).toBe(600)
			await pressMouse(readSeparatorPoint(separator))
			await waitForCondition('the press starts a gesture', () => resizer.captured)
			expect(host.scrollLeft).toBe(600)
			await releaseMouse(readSeparatorPoint(separator))
			host.dir = 'rtl'
			host.scrollTo({ left: -600, behavior: 'instant' })
			expect(resizer.resize(0, 30)).toBe(true)
			expect(host.scrollLeft).toBe(-600)
		} finally {
			resizer.destroy()
			host.remove()
			await releaseNativeDrag()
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
		const column = requireValue(cells[1])
		try {
			const authored = readBoxWidth(column)
			for (const ending of ['release', 'escape']) {
				const start = readBoxWidth(column)
				const origin = readSeparatorPoint(separator)
				const destination = readSeparatorPoint(separator, 12)
				await sendProtocol('Input.dispatchMouseEvent', { type: 'mouseMoved', ...origin })
				await sendProtocol('Input.dispatchMouseEvent', {
					type: 'mousePressed',
					...origin,
					button: 'left',
					buttons: 1,
					clickCount: 1,
				})
				expect(resizer.captured).toBe(true)
				expect(readBoxWidth(column)).toBe(start)
				expect(table.hasAttribute('data-vn-captured')).toBe(true)
				expect(separator.hasAttribute('data-vn-captured')).toBe(true)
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
					() => Math.abs(readBoxWidth(column) - start - 12) < 1,
				)
				for (const keys of ending === 'escape' ? ['{Escape}'] : []) await userEvent.keyboard(keys)
				await sendProtocol('Input.dispatchMouseEvent', {
					type: 'mouseReleased',
					...destination,
					button: 'left',
					buttons: 0,
					clickCount: 1,
				})
				expect(resizer.captured).toBe(false)
				expect(table.hasAttribute('data-vn-captured')).toBe(false)
				expect(separator.hasAttribute('data-vn-captured')).toBe(false)
				expect(readBoxWidth(column)).toBeCloseTo(ending === 'escape' ? start : start + 12, 0)
				expect(changed.calls.at(-1)?.[0].detail.by).toBe(
					ending === 'escape' ? 'restore' : 'pointer',
				)
			}
			expect(readBoxWidth(column)).toBeCloseTo(authored + 12, 0)
			expect(started.calls.map((call) => call[0].detail)).toEqual([{ column: 1 }, { column: 1 }])
			expect(ended.calls.map((call) => call[0].detail)).toEqual([
				{ column: 1, aborted: false },
				{ column: 1, aborted: true },
			])
			const point = readSeparatorPoint(separator)
			for (const type of ['mousePressed', 'mouseReleased'])
				await sendProtocol('Input.dispatchMouseEvent', {
					type,
					...point,
					button: 'left',
					buttons: type === 'mousePressed' ? 1 : 0,
					clickCount: 2,
				})
			await waitForCondition('a double click clears the widths', () => resizer.sizes === undefined)
			expect(readBoxWidth(column)).toBeCloseTo(authored, 0)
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
				end: (event) => order.handler(`end:${event.detail.aborted}`),
			},
		})
		const separator = requireValue(separators[1])
		try {
			for (const ending of ['release', 'escape']) {
				const origin = readSeparatorPoint(separator)
				const destination = readSeparatorPoint(separator, 12)
				await pressMouse(origin)
				await dragMouse(destination)
				for (const keys of ending === 'escape' ? ['{Escape}'] : []) await userEvent.keyboard(keys)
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
		const accepted = new AbortController()
		const lifted = new AbortController()
		const resizer = createVeneerResizer(table, {
			on: {
				start: (event) => {
					if (!accepted.signal.aborted) event.preventDefault()
				},
				resize: (event) => {
					if (!lifted.signal.aborted) event.preventDefault()
				},
				change: changed.handler,
				end: ended.handler,
			},
		})
		const separator = requireValue(separators[1])
		try {
			const origin = readSeparatorPoint(separator)
			await pressMouse(origin)
			expect(resizer.captured).toBe(false)
			expect(table.hasAttribute('data-vn-captured')).toBe(false)
			await dragMouse(readSeparatorPoint(separator, 12))
			await releaseMouse(readSeparatorPoint(separator, 12))
			expect(changed.count).toBe(0)
			expect(ended.count).toBe(0)
			accepted.abort()
			await pressMouse(origin)
			expect(resizer.captured).toBe(true)
			await dragMouse(readSeparatorPoint(separator, 12))
			expect(changed.count).toBe(0)
			expect(resizer.captured).toBe(true)
			lifted.abort()
			await dragMouse(readSeparatorPoint(separator, 14))
			await waitForCondition('the drag continues after the veto', () => changed.count > 0)
			await releaseMouse(readSeparatorPoint(separator, 14))
			expect(resizer.captured).toBe(false)
			expect(ended.calls.map((call) => call[0].detail.aborted)).toEqual([false])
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
		const column = requireValue(cells[1])
		// Unproven: a window blur and a hidden document also end a gesture, but a headless Chromium
		// page can neither lose window focus nor become hidden, and neither is simulated here.
		// A headed run that switches to another window and to another tab mid-drag would prove them.
		try {
			const start = readBoxWidth(column)
			const destination = readSeparatorPoint(separator, 12)
			const pressed = waitForPointerDown(separator, 'resizer separator pointerdown')
			await pressMouse(readSeparatorPoint(separator))
			const [{ pointerId }] = await pressed
			expect(resizer.captured).toBe(true)
			await dragMouse(destination)
			await waitForCondition(
				'lost capture follows the pointer',
				() => Math.abs(readBoxWidth(column) - start - 12) < 1,
			)
			separator.releasePointerCapture(pointerId)
			await waitForCondition('the lost capture ends the gesture', () => !resizer.captured)
			const lostCapture = readResizerRollback('lostpointercapture', resizer, table, column, ended)
			await releaseMouse(destination)
			await sendTouch('touchStart', separator, { x: 2, y: 10 })
			await waitForCondition('the touch starts the gesture', () => resizer.captured)
			await sendTouch('touchMove', separator, { x: 14, y: 10 })
			await waitForCondition(
				'pointercancel follows the touch',
				() => Math.abs(readBoxWidth(column) - start - 12) < 1,
			)
			await sendTouch('touchCancel')
			await waitForCondition('the cancellation ends the gesture', () => !resizer.captured)
			const canceled = readResizerRollback('pointercancel', resizer, table, column, ended)
			for (const [index, rollback] of [lostCapture, canceled].entries()) {
				expect([rollback.name, rollback.captured]).toEqual([rollback.name, false])
				expect([rollback.name, rollback.marked]).toEqual([rollback.name, false])
				expect(rollback.width).toBeCloseTo(start, 0)
				expect([rollback.name, rollback.ended]).toEqual([rollback.name, index + 1])
				expect(rollback.last).toEqual({ column: 1, aborted: true })
			}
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
		try {
			const pressed = waitForPointerDown(separator, 'resizer separator pointerdown')
			await pressMouse(readSeparatorPoint(separator))
			const [{ pointerId }] = await pressed
			expect(separator.hasPointerCapture(pointerId)).toBe(true)
			resizer.destroy()
			expect(separator.hasPointerCapture(pointerId)).toBe(false)
			expect(resizer.captured).toBe(false)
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
			expect(resizer.captured).toBe(true)
			separator.remove()
			await releaseMouse(origin)
			await waitForCondition('the removed separator ends the gesture', () => !resizer.captured)
			expect(table.hasAttribute('data-vn-captured')).toBe(false)
			expect(separator.hasAttribute('data-vn-captured')).toBe(false)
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
			expect(resizer.captured).toBe(false)
		} finally {
			resizer.destroy()
			host.remove()
			await releaseNativeDrag()
		}
	})

	it.each(['separator', 'table'])(
		'refuses each change by aria-disabled on the %s',
		async (part) => {
			const { host, table, separators } = renderResizerFixture()
			const started = createRecorder<readonly [VeneerResizerEventMap['start']]>()
			const resizer = createVeneerResizer(table, { on: { start: started.handler } })
			const separator = requireValue(separators[1])
			try {
				expect(resizer.resize(1, 40)).toBe(true)
				const sizes = resizer.sizes
				const marked = part === 'separator' ? separator : table
				marked.setAttribute('aria-disabled', 'true')
				separator.focus()
				await userEvent.keyboard('{ArrowRight}{ArrowLeft}{Home}{End}')
				expect(resizer.sizes).toBe(sizes)
				await userEvent.keyboard('{Enter}')
				expect(resizer.sizes).toBe(sizes)
				await pressMouse(readSeparatorPoint(separator))
				expect(resizer.captured).toBe(false)
				expect(started.count).toBe(0)
				await releaseMouse(readSeparatorPoint(separator))
				separator.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }))
				expect(resizer.resize(1, 20)).toBe(false)
				expect(resizer.sizes).toBe(sizes)
				// A disabled separator refuses for itself alone, and a disabled table for each separator and call.
				expect(resizer.resize(0, 15)).toBe(part === 'separator')
				expect(resizer.clear()).toBe(part === 'separator')
				marked.removeAttribute('aria-disabled')
				expect(resizer.resize(1, 20)).toBe(true)
				separator.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }))
				expect(resizer.sizes).toBeUndefined()
			} finally {
				resizer.destroy()
				host.remove()
				await releaseNativeDrag()
			}
		},
	)

	it.each(['ArrowRight', 'Home', 'Enter'])(
		'keeps the widths when another listener prevented the %s key',
		(key) => {
			const { host, table, separators } = renderResizerFixture()
			const resizer = createVeneerResizer(table)
			const stop = new AbortController()
			try {
				expect(resizer.resize(1, 22)).toBe(true)
				const { sizes } = resizer
				window.addEventListener('keydown', (event) => event.preventDefault(), {
					capture: true,
					signal: stop.signal,
				})
				requireValue(separators[1]).dispatchEvent(createKeyboardEvent('keydown', { key }))
				expect(resizer.sizes).toBe(sizes)
			} finally {
				stop.abort()
				resizer.destroy()
				host.remove()
			}
		},
	)

	it.each([
		{ guard: 'prevented', targets: [window], isComposing: false },
		{ guard: 'composing', targets: [], isComposing: true },
	])(
		'keeps a gesture and the default of an Escape that is $guard',
		async ({ guard, targets, isComposing }) => {
			const { host, table, separators } = renderResizerFixture()
			const resizer = createVeneerResizer(table)
			const separator = requireValue(separators[1])
			const stop = new AbortController()
			const event = createKeyboardEvent('keydown', { key: 'Escape', isComposing })
			try {
				// Bootstrap scrolls smoothly, so an earlier case's focus can still move the page under the
				// press; a fixed host stays where its point was read.
				host.style.position = 'fixed'
				await pressMouse(readSeparatorPoint(separator))
				await waitForCondition('the press starts a gesture', () => resizer.captured)
				for (const target of targets)
					target.addEventListener('keydown', (key) => key.preventDefault(), {
						capture: true,
						signal: stop.signal,
					})
				separator.dispatchEvent(event)
				expect(resizer.captured).toBe(true)
				expect(event.defaultPrevented).toBe(guard === 'prevented')
			} finally {
				stop.abort()
				resizer.destroy()
				host.remove()
				await releaseNativeDrag()
			}
		},
	)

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
		requireValue(cells[3]).style.setProperty('width', '30%')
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
			expect(cells[3]?.style.getPropertyValue('width')).toBe('30%')
			expect(cells[3]?.style.getPropertyPriority('width')).toBe('')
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
		const codes: string[] = []
		for (const [breaks, options] of RESIZER_REFUSALS) {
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

	it('refuses a host, a header row, and a separator of another form with RESIZER_ANATOMY, and a separator without a name with RESIZER_NAME', () => {
		const edge = '<span data-vn-separator aria-label="Load column width"></span>'
		const cells = `<th>Load${edge}</th><th>Port</th>`
		const answers = [
			`<table data-vn-resizer><thead><tr>${cells}</tr></thead></table>`,
			`<table data-vn-resizer><thead><tr><th colspan="2">Trip</th></tr><tr>${cells}</tr></thead></table>`,
			'<table data-vn-resizer><thead><tr><th id="load">Load<span data-vn-separator aria-labelledby="load"></span></th><th>Port</th></tr></thead></table>',
			`<div data-vn-resizer>${edge}</div>`,
			`<table><thead><tr>${cells}</tr></thead></table>`,
			`<table data-vn-resizer><tbody><tr>${cells}</tr></tbody></table>`,
			'<table data-vn-resizer><thead></thead></table>',
			'<table data-vn-resizer><thead><tr><th>Load</th><th>Port</th></tr></thead></table>',
			`<table data-vn-resizer><thead><tr>${cells}</tr><tr><th>Load</th><th>Port</th></tr></thead></table>`,
			`<table data-vn-resizer><thead><tr><th><button>Load${edge}</button></th><th>Port</th></tr></thead></table>`,
			`<table data-vn-resizer><thead><tr>${cells}<th>Tons${edge}</th></tr></thead></table>`,
			`<table data-vn-resizer><thead><tr><th>Load${edge}${edge}</th><th>Port</th></tr></thead></table>`,
			`<table data-vn-resizer><thead><tr><th colspan="2">Load${edge}</th><th>Port</th></tr></thead></table>`,
			`<table data-vn-resizer><thead><tr><th>Load${edge}</th><th colspan="2">Port</th></tr></thead></table>`,
			`<table data-vn-resizer><thead><tr><th rowspan="2">Trip</th></tr><tr>${cells}</tr></thead></table>`,
			`<table data-vn-resizer><thead><tr><th rowspan="0">Trip</th></tr><tr>${cells}</tr></thead></table>`,
			'<table data-vn-resizer><thead><tr><th>Load<span data-vn-separator></span></th><th>Port</th></tr></thead></table>',
			'<table data-vn-resizer><thead><tr><th>Load<span data-vn-separator aria-labelledby="absent"></span></th><th>Port</th></tr></thead></table>',
		].map((markup) => {
			const root = render(markup)
			try {
				const error = captureError(() =>
					Reflect.apply(createVeneerResizer, undefined, [root.firstElementChild]).destroy(),
				)
				return isVeneerError(error) ? error.code : error
			} finally {
				root.remove()
			}
		})
		expect(answers.slice(0, 3)).toStrictEqual([undefined, undefined, undefined])
		expect(answers.slice(3, 16)).toStrictEqual(Array.from({ length: 13 }, () => 'RESIZER_ANATOMY'))
		expect(answers.slice(16)).toStrictEqual(['RESIZER_NAME', 'RESIZER_NAME'])
	})

	it('refuses each option of another form with RESIZER_OPTIONS, and takes each bound of its row', () => {
		const { host, table } = renderResizerFixture()
		try {
			for (const options of [
				{ min: -1 },
				{ min: '48' },
				{ step: 0 },
				{ step: 100.5 },
				{ step: Number.NaN },
				{ on: 'start' },
				{ width: 48 },
			])
				expect(() => Reflect.apply(createVeneerResizer, undefined, [table, options])).toThrow(
					expect.objectContaining({ code: 'RESIZER_OPTIONS' }),
				)
			for (const options of [{ min: 0, step: 100 }, { step: 0.5 }])
				createVeneerResizer(table, options).destroy()
		} finally {
			host.remove()
		}
	})

	it('reports each press of the pointer, each change before and after it, and each end, with from, to, and by', async () => {
		const { host, table, separators } = renderResizerFixture()
		const separator = requireValue(separators[1])
		const resizer = createVeneerResizer(table)
		const seen = createRecorder<readonly [name: string, detail: unknown]>()
		const held = createRecorder<readonly [sizes: unknown]>()
		for (const name of ['start.vn.resizer', 'end.vn.resizer'])
			table.addEventListener(name, (event) => seen.handler(name, Reflect.get(event, 'detail')))
		// Before a change the engine holds `from`, and after it `to`.
		for (const [name, side] of [
			['resize.vn.resizer', 'from'],
			['change.vn.resizer', 'to'],
		] as const)
			table.addEventListener(name, (event) => {
				const detail = Reflect.get(event, 'detail')
				seen.handler(name, detail.by)
				held.handler(resizer.sizes === detail[side])
			})
		try {
			await userEvent.click(separator)
			expect(seen.calls).toEqual([
				['start.vn.resizer', { column: 1 }],
				['end.vn.resizer', { column: 1, aborted: false }],
			])
			seen.clear()
			separator.focus()
			await userEvent.keyboard('{ArrowRight}')
			expect(resizer.resize(1, 20)).toBe(true)
			separator.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }))
			expect(seen.calls).toEqual(
				['keyboard', 'api', 'pointer'].flatMap((by) => [
					['resize.vn.resizer', by],
					['change.vn.resizer', by],
				]),
			)
			for (const ending of ['release', 'Escape']) {
				seen.clear()
				await pressMouse(readSeparatorPoint(separator))
				await dragMouse(readSeparatorPoint(separator, 12))
				for (const keys of ending === 'Escape' ? ['{Escape}'] : []) await userEvent.keyboard(keys)
				await releaseMouse(readSeparatorPoint(separator, 12))
				expect(seen.calls).toEqual([
					['start.vn.resizer', { column: 1 }],
					['resize.vn.resizer', 'pointer'],
					['change.vn.resizer', 'pointer'],
					...(ending === 'Escape' ? [['change.vn.resizer', 'restore']] : []),
					['end.vn.resizer', { column: 1, aborted: ending === 'Escape' }],
				])
			}
			expect(held.count).toBe(11)
			expect(held.calls.every(([entry]) => entry === true)).toBe(true)
		} finally {
			resizer.destroy()
			host.remove()
			await releaseNativeDrag()
		}
	})

	it('answers false to resize and to clear where no width changes, while a pointer holds a separator, while a part is hidden or refuses changes, and in a listener of each event', async () => {
		const { host, table, separators } = renderResizerFixture()
		const separator = requireValue(separators[1])
		const resizer = createVeneerResizer(table)
		const stop = new AbortController()
		try {
			expect(resizer.clear()).toBe(false)
			expect(resizer.resize(1, 22)).toBe(true)
			const { sizes } = resizer
			expect(resizer.resize(1, 22)).toBe(false)
			await pressMouse(readSeparatorPoint(separator))
			expect([resizer.captured, resizer.resize(1, 40), resizer.clear()]).toStrictEqual([
				true,
				false,
				false,
			])
			await releaseMouse(readSeparatorPoint(separator))
			for (const part of [table, separator]) {
				part.hidden = true
				expect(resizer.resize(1, 40)).toBe(false)
				part.hidden = false
				part.setAttribute('aria-disabled', 'true')
				expect(resizer.resize(1, 40)).toBe(false)
				part.removeAttribute('aria-disabled')
			}
			table.hidden = true
			expect(resizer.clear()).toBe(false)
			table.hidden = false
			table.setAttribute('aria-disabled', 'true')
			expect(resizer.clear()).toBe(false)
			table.removeAttribute('aria-disabled')
			expect(resizer.sizes).toBe(sizes)
			const answers = createRecorder<readonly [name: string, size: boolean, clear: boolean]>()
			for (const name of Object.values(VENEER_RESIZER_EVENTS))
				table.addEventListener(
					name,
					() => answers.handler(name, resizer.resize(0, 15), resizer.clear()),
					{ signal: stop.signal },
				)
			expect(resizer.resize(1, 24)).toBe(true)
			await userEvent.click(separator)
			expect(answers.calls).toStrictEqual([
				['resize.vn.resizer', false, false],
				['change.vn.resizer', false, false],
				['start.vn.resizer', false, false],
				['end.vn.resizer', false, false],
			])
			stop.abort()
			expect([resizer.resize(0, 15), resizer.clear()]).toStrictEqual([true, true])
			for (const row of table.rows)
				for (const cell of Array.from(row.cells).slice(2)) cell.hidden = true
			expect(resizer.resize(1, 40)).toBe(false)
			for (const row of table.rows) requireValue(row.cells[3]).hidden = false
			expect(resizer.resize(1, 40)).toBe(true)
		} finally {
			stop.abort()
			resizer.destroy()
			host.remove()
			await releaseNativeDrag()
		}
	})

	it.each([
		{
			name: 'free',
			requests: [
				[2, 20],
				[0, 22],
				[1, 26],
			],
		},
		{
			name: 'at their least',
			requests: [
				[0, 100],
				[1, 0],
				[2, 0],
			],
		},
		{
			name: 'at their most',
			requests: [
				[2, 100],
				[1, 100],
				[0, 0],
			],
		},
	] as const)(
		'takes stored sizes that stand $name back where each separator goes to its end, last first, and then to its size, first on',
		({ requests }) => {
			const stored = createRecorder<readonly [VeneerResizerEventMap['change']]>()
			const former = renderResizerFixture()
			const author = createVeneerResizer(former.table, { on: { change: stored.handler } })
			const { host, table, separators } = renderResizerFixture()
			const resizer = createVeneerResizer(table)
			try {
				for (const [column, size] of requests) author.resize(column, size)
				const sizes = requireValue(stored.calls.at(-1)?.[0].detail.to)
				const columns = Array.from(separators.keys())
				for (const column of columns.toReversed()) resizer.resize(column, 100)
				for (const column of columns) resizer.resize(column, requireValue(sizes[column]))
				for (const [column, size] of requireValue(resizer.sizes).entries())
					expect(size).toBeCloseTo(requireValue(sizes[column]), 1)
			} finally {
				author.destroy()
				former.host.remove()
				resizer.destroy()
				host.remove()
			}
		},
	)

	it('reads the cells, the separators, and the words of the header at its start alone', () => {
		const { host, table, cells } = renderResizerFixture()
		const former = createVeneerResizer(table)
		try {
			const first = requireValue(cells[0])
			requireValue(first.firstChild).textContent = 'Load'
			const line = document.createElement('span')
			line.setAttribute('data-vn-separator', '')
			line.setAttribute('aria-label', 'Notes column width')
			requireValue(cells[3]).append(line)
			for (const row of table.rows) row.append(requireValue(row.cells[3]).cloneNode())
			expect(first.getAttribute('aria-label')).toBe('Shipment')
			expect(line.hasAttribute('role')).toBe(false)
			expect(() => former.resize(3, 20)).toThrow(
				expect.objectContaining({ code: 'RESIZER_COLUMN' }),
			)
			former.destroy()
			const resizer = createVeneerResizer(table)
			expect(first.getAttribute('aria-label')).toBe('Load')
			expect(line.getAttribute('role')).toBe('separator')
			expect(resizer.resize(3, 0)).toBe(true)
			expect(resizer.sizes).toHaveLength(5)
			resizer.destroy()
		} finally {
			former.destroy()
			host.remove()
		}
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

	// Proves resizer-44 and resizer-45.
	it('grows forward with a hidden last header cell and changes nothing without throwing when every header cell is hidden', async () => {
		const { host, table, cells, separators } = renderResizerFixture()
		host.style.paddingLeft = '16px'
		requireValue(cells.at(-1)).classList.add('d-none')
		const resizer = createVeneerResizer(table)
		const hidden = renderResizerFixture()
		for (const cell of hidden.cells) cell.classList.add('d-none')
		const hiddenResizer = createVeneerResizer(hidden.table)
		try {
			const widths = cells.map(readBoxWidth)
			const total = widths.reduce((sum, entry) => sum + entry, 0)
			const initial = (requireValue(widths[0]) * 100) / total
			requireValue(separators[0]).focus()
			await userEvent.keyboard('{ArrowRight}')
			expect(requireValue(resizer.sizes)[0]).toBeGreaterThan(initial)
			expect(() => hiddenResizer.resize(0, 40)).not.toThrow()
			expect(hiddenResizer.resize(0, 40)).toBe(false)
			expect(hiddenResizer.sizes).toBeUndefined()
			for (const cell of hidden.cells) expect(cell.style.getPropertyValue('width')).toBe('')
		} finally {
			hiddenResizer.destroy()
			hidden.host.remove()
			resizer.destroy()
			host.remove()
		}
	})

	// Proves resizer-46 and resizer-47.
	it('trades width across a hidden middle header cell and keeps a column with no rendered partner unchanged', () => {
		const { host, table, cells } = renderResizerFixture()
		requireValue(cells[1]).classList.add('d-none')
		for (const row of table.tBodies[0]?.rows ?? []) row.cells[1]?.classList.add('d-none')
		const resizer = createVeneerResizer(table)
		const trailing = renderResizerFixture()
		requireValue(trailing.cells[3]).classList.add('d-none')
		for (const row of trailing.table.tBodies[0]?.rows ?? []) row.cells[3]?.classList.add('d-none')
		const trailingResizer = createVeneerResizer(trailing.table)
		try {
			const widths = cells.map(readBoxWidth)
			const total = widths.reduce((sum, entry) => sum + entry, 0)
			const first = (requireValue(widths[0]) * 100) / total
			const third = (requireValue(widths[2]) * 100) / total
			expect(resizer.resize(0, first + 6)).toBe(true)
			const sizes = requireValue(resizer.sizes)
			expect(sizes[0]).toBeGreaterThan(first)
			expect(sizes[1]).toBe(0)
			expect(sizes[2]).toBeLessThan(third)
			expect(sizes.reduce((sum, entry) => sum + entry, 0)).toBeCloseTo(100, 6)
			expect(trailingResizer.resize(2, 40)).toBe(false)
			expect(trailingResizer.sizes).toBeUndefined()
		} finally {
			trailingResizer.destroy()
			trailing.host.remove()
			resizer.destroy()
			host.remove()
		}
	})

	// Proves resizer-50.
	it('refuses every request on held widths after each later column is hidden and leaves the hidden cells their widths', async () => {
		const { host, table, cells, separators } = renderResizerFixture()
		const resizer = createVeneerResizer(table)
		const events = createRecorder<readonly [string]>()
		try {
			expect(resizer.resize(0, 40)).toBe(true)
			const held = resizer.sizes
			const written = cells.map((cell) => cell.style.getPropertyValue('width'))
			table.addEventListener(VENEER_RESIZER_EVENTS.resize, (event) => events.handler(event.type))
			table.addEventListener(VENEER_RESIZER_EVENTS.change, (event) => events.handler(event.type))
			for (const row of table.rows)
				for (const cell of Array.from(row.cells).slice(1)) cell.classList.add('d-none')
			expect(resizer.resize(0, 50)).toBe(false)
			requireValue(separators[0]).focus()
			await userEvent.keyboard('{ArrowRight}{End}{Home}')
			expect(events.calls).toStrictEqual([])
			expect(resizer.sizes).toBe(held)
			expect(cells.map((cell) => cell.style.getPropertyValue('width'))).toStrictEqual(written)
		} finally {
			resizer.destroy()
			host.remove()
		}
	})

	// Proves resizer-52.
	it.each([
		{ name: 'its minimum', widths: [200, 100], key: 'Home', size: 0, inside: 75 },
		{ name: 'its maximum', widths: [100, 200], key: 'End', size: 100, inside: 25 },
	])(
		'changes nothing for a column already at $name whose shares round apart',
		async ({ widths, key, size, inside }) => {
			const { host, table, cells, separators } = renderResizerFixture()
			host.style.width = '300px'
			for (const row of table.rows)
				for (const cell of Array.from(row.cells).slice(2)) cell.classList.add('d-none')
			for (const cell of Array.from(table.rows).flatMap((row) => Array.from(row.cells))) {
				cell.style.padding = '0'
				requireValue(cell.firstChild).remove()
			}
			// Each column has a fixed width, and the 200-pixel one is as wide as its content.
			for (const [index, width] of widths.entries()) {
				const cell = requireValue(cells[index])
				const block = document.createElement('div')
				block.style.cssText = `width:${String(width === 200 ? 200 : 0)}px;height:10px`
				cell.style.width = `${String(width)}px`
				cell.prepend(block)
			}
			const resizer = createVeneerResizer(table)
			const events = createRecorder<readonly [string]>()
			for (const name of [VENEER_RESIZER_EVENTS.resize, VENEER_RESIZER_EVENTS.change])
				table.addEventListener(name, (event) => events.handler(event.type))
			try {
				expect(cells.slice(0, 2).map(readBoxWidth)).toStrictEqual(widths)
				expect(resizer.resize(0, size)).toBe(false)
				requireValue(separators[0]).focus()
				await userEvent.keyboard(`{${key}}`)
				expect(events.calls).toStrictEqual([])
				expect(resizer.sizes).toBeUndefined()
				// Control: the same column moves for a request inside its limits.
				expect(resizer.resize(0, inside)).toBe(true)
			} finally {
				resizer.destroy()
				host.remove()
			}
		},
	)

	// Proves resizer-53.
	it('announces the present measure on each separator after a resize that changes nothing or that a listener refuses', () => {
		const { host, table, cells, separators } = renderResizerFixture()
		host.style.width = '400px'
		// Empty columns of one width leave the engine's own minimum as the one limit.
		for (const cell of Array.from(table.rows).flatMap((row) => Array.from(row.cells))) {
			cell.style.padding = '0'
			cell.style.width = '100px'
			requireValue(cell.firstChild).remove()
		}
		const resizer = createVeneerResizer(table)
		const separator = requireValue(separators[0])
		try {
			expect(resizer.resize(0, 30)).toBe(true)
			expect(separator.getAttribute('aria-valuenow')).toBe('30')
			for (const row of table.rows)
				for (const cell of Array.from(row.cells).slice(2)) cell.classList.add('d-none')
			table.addEventListener(VENEER_RESIZER_EVENTS.resize, (event) => event.preventDefault())
			expect(resizer.resize(0, 0)).toBe(false)
			expect(cells.slice(0, 2).map(readBoxWidth)).toStrictEqual([240, 160])
			expect(separator.getAttribute('aria-valuenow')).toBe('60')
			for (const row of table.rows) requireValue(row.cells[1]).classList.add('d-none')
			expect(resizer.resize(0, 50)).toBe(false)
			expect(
				['aria-valuemin', 'aria-valuemax', 'aria-valuenow', 'aria-valuetext'].map((name) =>
					separator.getAttribute(name),
				),
			).toStrictEqual(['100', '100', '100', '100%'])
		} finally {
			resizer.destroy()
			host.remove()
		}
	})

	// Proves resizer-17.
	it('returns a column edge with a pointer that travels back to its press', async () => {
		const { host, table, cells, separators } = renderResizerFixture()
		const resizer = createVeneerResizer(table)
		const column = requireValue(cells[1])
		const separator = requireValue(separators[1])
		try {
			const start = readBoxWidth(column)
			const origin = readSeparatorPoint(separator)
			const destination = readSeparatorPoint(separator, 12)
			await pressMouse(origin)
			await dragMouse(destination)
			await waitForCondition(
				'the column follows the pointer',
				() => Math.abs(readBoxWidth(column) - start - 12) < 1,
			)
			await dragMouse(origin)
			await waitForCondition(
				'the column returns with the pointer',
				() => Math.abs(readBoxWidth(column) - start) < 1,
			)
			await releaseMouse(origin)
			expect(resizer.captured).toBe(false)
			expect(readBoxWidth(column)).toBeCloseTo(start, 0)
		} finally {
			await releaseNativeDrag()
			resizer.destroy()
			host.remove()
		}
	})

	// Proves resizer-48.
	it('resizes columns of a table whose inline min-width exceeds its container and restores that min-width', () => {
		const { host, table, cells } = renderResizerFixture()
		host.style.width = '360px'
		table.style.setProperty('min-width', '56rem', 'important')
		const resizer = createVeneerResizer(table)
		try {
			const widths = cells.map(readBoxWidth)
			const total = widths.reduce((sum, entry) => sum + entry, 0)
			const share = (requireValue(widths[0]) * 100) / total
			expect(resizer.resize(0, share + 5)).toBe(true)
			expect(table.style.getPropertyValue('min-width')).toBe('56rem')
			expect(table.style.getPropertyPriority('min-width')).toBe('important')
		} finally {
			resizer.destroy()
			host.remove()
		}
	})

	// Proves resizer-49.
	it('refuses a header whose earlier row spans into the last row with RESIZER_ANATOMY', () => {
		const { host, table } = renderResizerFixture()
		try {
			const upper = requireValue(table.tHead).insertRow(0)
			const cell = upper.insertCell()
			cell.rowSpan = 2
			expect(() => createVeneerResizer(table)).toThrow(
				expect.objectContaining({ code: 'RESIZER_ANATOMY' }),
			)
			cell.rowSpan = 0
			expect(() => createVeneerResizer(table)).toThrow(
				expect.objectContaining({ code: 'RESIZER_ANATOMY' }),
			)
		} finally {
			host.remove()
		}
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
})

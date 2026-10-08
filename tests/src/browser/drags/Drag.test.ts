import type { DragEventMap } from '@src/browser'
import { createRecorder, requireValue, waitForCondition } from '@orkestrel/test'
import { createDragEvent, createPointerEvent, render } from '@orkestrel/test/browser'
import { DRAG_EVENTS, createDrag, createDragPlugin, createVeneer } from '@src/browser'
import { cdp, userEvent } from 'vitest/browser'
import { expect, it } from 'vitest'
import {
	DRAG_AXIS_CASES,
	isCDPSender,
	startNativeDrag,
	moveNativeDrag,
	releaseNativeDrag,
	readCDPPoint,
	readDragNames,
	renderDragGroup,
} from '../../../setupBrowser.js'

it('refuses aria-disabled pointer and keyboard grabs and retains the item as a slot neighbor', async () => {
	const root = render(
		'<div data-vn-drag><div aria-disabled="true" class="disabled" style="height:60px"><button draggable="true">First grip</button></div><div draggable="true" tabindex="0" style="height:60px">Second</div></div>',
	)
	document.body.append(root)
	const host = requireValue(root.querySelector<HTMLElement>('[data-vn-drag]'))
	const first = requireValue(host.querySelector<HTMLElement>('[aria-disabled]'))
	const handle = requireValue(first.querySelector('button'))
	const second = requireValue(host.querySelector<HTMLElement>(':scope > [draggable]'))
	const starts = createRecorder<readonly [DragEventMap['start']]>()
	const moves = createRecorder<readonly [DragEventMap['move']]>()
	const scope = createVeneer(root, { plugins: [createDragPlugin()] })
	const drag = createDrag(host, { on: { start: starts.handler, move: moves.handler } })
	try {
		await userEvent.dragAndDrop(handle, second, { targetPosition: { x: 10, y: 50 } })
		await userEvent.click(second)
		await userEvent.keyboard('{Shift>}{Tab}{/Shift}')
		expect(document.activeElement).toBe(handle)
		await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}')
		expect(starts.count).toBe(0)
		expect(host.firstElementChild).toBe(first)
		await userEvent.dragAndDrop(second, first, { targetPosition: { x: 200, y: 5 } })
		expect(host.firstElementChild).toBe(second)
		expect(moves.calls[0]?.[0].detail).toEqual({
			item: second,
			source: host,
			from: 1,
			to: 0,
			by: 'pointer',
		})
		first.removeAttribute('aria-disabled')
		await userEvent.dragAndDrop(handle, second, { targetPosition: { x: 10, y: 5 } })
		expect(host.firstElementChild).toBe(first)
		await userEvent.click(handle)
		await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}')
		expect(host.lastElementChild).toBe(first)
		expect(first.classList.contains('disabled')).toBe(true)
	} finally {
		drag.destroy()
		scope.destroy()
		root.remove()
	}
})

it.each(DRAG_AXIS_CASES)(
	'writes the physical trailing edge on $name hosts during a native drag',
	async ({ style, key, x, y }) => {
		const root = render(
			`<div data-vn-drag style="position:fixed;top:20px;left:20px;display:flex;${style};width:240px;height:240px"><div draggable="true" style="width:80px;height:80px;flex-shrink:0">First</div><div style="width:80px;height:80px;flex-shrink:0">Second</div></div>`,
		)
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-drag]'))
		const first = requireValue(host.firstElementChild)
		const second = requireValue(host.lastElementChild)
		const scope = createVeneer(root, { plugins: [createDragPlugin()] })
		const session: unknown = cdp()
		if (!isCDPSender(session)) throw new Error('Missing CDP sender')
		try {
			await startNativeDrag(session, first)
			await moveNativeDrag(session, second, { x: 80 * x, y: 80 * y })
			await waitForCondition('native drag writes a physical edge', () =>
				second.hasAttribute('data-vn-insert'),
			)
			expect(second.getAttribute('data-vn-insert')).toBe(
				key === 'ArrowLeft' ? 'left' : key === 'ArrowUp' ? 'top' : 'bottom',
			)
			await session.send('Input.dispatchMouseEvent', {
				type: 'mouseReleased',
				...readCDPPoint(second, { x: 80 * x, y: 80 * y }),
				button: 'left',
				buttons: 0,
				clickCount: 1,
			})
			expect(host.lastElementChild).toBe(first)
		} finally {
			await releaseNativeDrag(session)
			scope.destroy()
			root.remove()
		}
	},
)

it('reads a changed flex axis during the same native drag', async () => {
	const root = render(
		'<div data-vn-drag style="position:fixed;top:20px;left:20px;display:flex;flex-direction:row;width:240px;height:240px"><div draggable="true" style="width:80px;height:80px;flex-shrink:0">First</div><div style="width:80px;height:80px;flex-shrink:0">Second</div></div>',
	)
	document.body.append(root)
	const host = requireValue(root.querySelector<HTMLElement>('[data-vn-drag]'))
	const first = requireValue(host.firstElementChild)
	const second = requireValue(host.lastElementChild)
	const scope = createVeneer(root, { plugins: [createDragPlugin()] })
	const session: unknown = cdp()
	if (!isCDPSender(session)) throw new Error('Missing CDP sender')
	try {
		await startNativeDrag(session, first)
		await moveNativeDrag(session, second, { x: 60, y: 40 })
		await waitForCondition(
			'row drag writes the right edge',
			() => second.getAttribute('data-vn-insert') === 'right',
		)
		host.style.flexDirection = 'column-reverse'
		await moveNativeDrag(session, second, { x: 40, y: 20 })
		expect(second.getAttribute('data-vn-insert')).toBe('top')
		await session.send('Input.dispatchMouseEvent', {
			type: 'mouseReleased',
			...readCDPPoint(second, { x: 40, y: 20 }),
			button: 'left',
			buttons: 0,
			clickCount: 1,
		})
		expect(host.lastElementChild).toBe(first)
	} finally {
		await releaseNativeDrag(session)
		scope.destroy()
		root.remove()
	}
})

it('moves into the last slot after an item is appended after mount by keyboard and pointer', async () => {
	const root = render(
		'<ul data-vn-drag><li draggable="true" tabindex="0" style="padding:20px">First</li><li draggable="true" tabindex="0" style="padding:20px">Second</li></ul>',
	)
	document.body.append(root)
	const host = requireValue(root.querySelector<HTMLElement>('ul'))
	const second = requireValue(host.querySelector<HTMLElement>('li:last-child'))
	const moves = createRecorder<readonly [DragEventMap['move']]>()
	const ends = createRecorder<readonly [DragEventMap['end']]>()
	const scope = createVeneer(root, { plugins: [createDragPlugin()] })
	const drag = createDrag(host, { on: { move: moves.handler, end: ends.handler } })
	const third = document.createElement('li')
	third.textContent = 'Third'
	third.style.padding = '20px'
	host.append(third)
	try {
		await userEvent.click(second)
		await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}')
		expect(host.lastElementChild).toBe(second)
		expect(moves.calls[0]?.[0].detail).toEqual({
			item: second,
			source: host,
			from: 1,
			to: 2,
			by: 'keyboard',
		})
		expect(root.querySelector('output')?.value).toBe('Moved to position 3 of 3')
		await userEvent.keyboard('{Alt>}{ArrowUp}{/Alt}')
		moves.clear()
		ends.clear()
		await userEvent.dragAndDrop(second, third, {
			targetPosition: { x: 10, y: third.getBoundingClientRect().height * 0.75 },
		})
		expect(host.lastElementChild).toBe(second)
		expect(moves.calls[0]?.[0].detail).toEqual({
			item: second,
			source: host,
			from: 1,
			to: 2,
			by: 'pointer',
		})
		expect(ends.calls[0]?.[0].detail).toEqual({ item: second, moved: true })
		expect(root.querySelector('output')?.value).toBe('Moved to position 3 of 3')
	} finally {
		drag.destroy()
		scope.destroy()
		root.remove()
	}
})

it('keeps the owned output after the list and restores its position before announcing', async () => {
	const root = render(
		'<ol data-vn-drag><li draggable="true" tabindex="0">First</li><li>Second</li></ol><p>Following content</p>',
	)
	document.body.append(root)
	const host = requireValue(root.querySelector<HTMLElement>('ol'))
	const first = requireValue(host.querySelector<HTMLElement>('li'))
	const scope = createVeneer(root, { plugins: [createDragPlugin()] })
	try {
		const output = requireValue(root.querySelector('output'))
		expect(host.nextElementSibling).toBe(output)
		expect(Array.from(host.children)).not.toContain(output)
		expect(host.lastElementChild?.matches('li:last-child')).toBe(true)
		root.append(output)
		await userEvent.click(first)
		await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}')
		expect(host.nextElementSibling).toBe(output)
		expect(output.value).toBe('Moved to position 2 of 2')
		output.remove()
		await userEvent.keyboard('{Alt>}{ArrowUp}{/Alt}')
		expect(host.nextElementSibling).toBe(output)
		expect(output.value).toBe('Moved to position 1 of 2')
		scope.destroy()
		expect(root.querySelector('output')).toBeNull()
	} finally {
		scope.destroy()
		root.remove()
	}
})

it('moves after a listener detaches and reattaches the same children and removes the output', async () => {
	const root = render(
		'<ul data-vn-drag><li draggable="true" tabindex="0">First</li><li>Second</li></ul>',
	)
	document.body.append(root)
	const host = requireValue(root.querySelector<HTMLElement>('ul'))
	const first = requireValue(host.querySelector<HTMLElement>('li'))
	const ends = createRecorder<readonly [DragEventMap['end']]>()
	const scope = createVeneer(root, { plugins: [createDragPlugin()] })
	const drag = createDrag(host, { on: { end: ends.handler } })
	host.addEventListener(
		DRAG_EVENTS.move,
		() => {
			root.querySelector('output')?.remove()
			const children = Array.from(host.children)
			host.replaceChildren()
			host.append(...children)
		},
		{ once: true },
	)
	try {
		await userEvent.click(first)
		await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}')
		expect(host.lastElementChild).toBe(first)
		expect(ends.calls[0]?.[0].detail).toEqual({ item: first, moved: true })
		expect(host.nextElementSibling).toBe(root.querySelector('output'))
		await userEvent.click(first)
		await userEvent.keyboard('{Alt>}{ArrowUp}{/Alt}')
		expect(host.firstElementChild).toBe(first)
		expect(ends.count).toBe(2)
	} finally {
		drag.destroy()
		scope.destroy()
		root.remove()
	}
})

it.each(DRAG_AXIS_CASES)(
	'maps keyboard and pointer moves on $name hosts',
	async ({ style, key, x, y }) => {
		const root = render(
			`<div data-vn-drag style="display:flex;${style};width:240px;height:240px"><div draggable="true" tabindex="0" style="width:80px;height:80px;flex-shrink:0">First</div><div style="width:80px;height:80px;flex-shrink:0">Second</div></div>`,
		)
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-drag]'))
		const first = requireValue(host.querySelector<HTMLElement>('[draggable]'))
		const second = requireValue(first.nextElementSibling)
		const scope = createVeneer(root, { plugins: [createDragPlugin()] })
		try {
			await userEvent.click(first)
			await userEvent.keyboard(`{Alt>}{${key}}{/Alt}`)
			expect(host.children[1]).toBe(first)
			expect(document.activeElement).toBe(first)
			host.moveBefore(first, second)
			await userEvent.dragAndDrop(first, second, {
				targetPosition: {
					x: second.getBoundingClientRect().width * x,
					y: second.getBoundingClientRect().height * y,
				},
			})
			expect(host.children[1]).toBe(first)
			expect(root.querySelector('output')?.value).toBe('Moved to position 2 of 2')
		} finally {
			scope.destroy()
			root.remove()
		}
	},
)

it('uses the dragstart target when a stale press belongs to another item', () => {
	const root = render(
		'<div data-vn-drag><div><button draggable="true">First grip</button></div><div><button draggable="true">Second grip</button></div></div>',
	)
	document.body.append(root)
	const host = requireValue(root.querySelector<HTMLElement>('[data-vn-drag]'))
	const first = requireValue(host.querySelector('button'))
	const second = requireValue(host.querySelector(':scope > div:last-child button'))
	const starts = createRecorder<readonly [DragEventMap['start']]>()
	const scope = createVeneer(root, { plugins: [createDragPlugin()] })
	const drag = createDrag(host, { on: { start: starts.handler } })
	try {
		expect(first).not.toBe(second)
		first.dispatchEvent(createPointerEvent('pointerdown'))
		const event = createDragEvent('dragstart')
		second.dispatchEvent(event)
		expect(event.defaultPrevented).toBe(false)
		expect(starts.calls[0]?.[0].detail.item).toBe(second.parentElement)
		expect(second.parentElement?.hasAttribute('data-vn-dragging')).toBe(true)
	} finally {
		drag.destroy()
		scope.destroy()
		root.remove()
	}
})

it('counts every authored element child and emits nothing beyond either end', async () => {
	const root = render(
		'<div data-vn-drag><div draggable="true" tabindex="0">First</div><svg aria-label="Diagram"></svg><output>Authored status</output></div>',
	)
	document.body.append(root)
	const host = requireValue(root.querySelector<HTMLElement>('[data-vn-drag]'))
	const first = requireValue(host.querySelector<HTMLElement>('[draggable]'))
	const events = createRecorder<readonly [string]>()
	const scope = createVeneer(root, { plugins: [createDragPlugin()] })
	const drag = createDrag(host, {
		on: {
			start: () => events.handler('start'),
			move: () => events.handler('move'),
			end: () => events.handler('end'),
		},
	})
	try {
		await userEvent.click(first)
		await userEvent.keyboard('{Alt>}{Home}{End}{/Alt}')
		expect(host.firstElementChild).toBe(first)
		expect(events.count).toBe(0)
		await userEvent.keyboard('{Alt>}{ArrowUp}{/Alt}')
		expect(events.count).toBe(0)
		await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}')
		expect(host.children[1]).toBe(first)
		expect(host.nextElementSibling?.textContent).toBe('Moved to position 2 of 3')
		await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}')
		expect(host.lastElementChild).toBe(first)
		expect(events.calls).toEqual([['start'], ['move'], ['end'], ['start'], ['move'], ['end']])
		events.clear()
		await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}')
		expect(events.count).toBe(0)
		expect(host.querySelector('output')?.value).toBe('Authored status')
	} finally {
		drag.destroy()
		scope.destroy()
		root.remove()
	}
})

it('ends without a controller move when a listener renders a different order and admits a later key', async () => {
	const root = render(
		'<ul data-vn-drag><li draggable="true" tabindex="0">First</li><li>Second</li><li>Third</li></ul>',
	)
	document.body.append(root)
	const host = requireValue(root.querySelector<HTMLElement>('ul'))
	const first = requireValue(host.querySelector<HTMLElement>('li'))
	const ends = createRecorder<readonly [DragEventMap['end']]>()
	const scope = createVeneer(root, { plugins: [createDragPlugin()] })
	const drag = createDrag(host, { on: { end: ends.handler } })
	host.addEventListener(DRAG_EVENTS.move, () => host.append(first), { once: true })
	try {
		await userEvent.click(first)
		await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}')
		expect(host.lastElementChild).toBe(first)
		expect(ends.calls[0]?.[0].detail).toEqual({ item: first, moved: false })
		expect(root.querySelector('output')?.value).toBe('')
		await userEvent.click(first)
		await userEvent.keyboard('{Alt>}{ArrowUp}{/Alt}')
		expect(host.children[1]).toBe(first)
		expect(ends.calls[1]?.[0].detail).toEqual({ item: first, moved: true })
	} finally {
		drag.destroy()
		scope.destroy()
		root.remove()
	}
})

it('removes session attributes and the output when destroyed during a keyboard move', async () => {
	const root = render(
		'<ul data-vn-drag><li draggable="true" tabindex="0">First</li><li>Second</li></ul>',
	)
	document.body.append(root)
	const host = requireValue(root.querySelector<HTMLElement>('ul'))
	const first = requireValue(host.querySelector<HTMLElement>('li'))
	const ends = createRecorder<readonly [DragEventMap['end']]>()
	const scope = createVeneer(root, { plugins: [createDragPlugin()] })
	const drag = createDrag(host, { on: { end: ends.handler } })
	host.addEventListener(DRAG_EVENTS.move, () => drag.destroy(), { once: true })
	try {
		await userEvent.click(first)
		await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}')
		expect(drag.destroyed).toBe(true)
		expect(host.firstElementChild).toBe(first)
		expect(root.querySelector('output')).toBeNull()
		expect(host.querySelector('[data-vn-dragging], [data-vn-insert]')).toBeNull()
		expect(ends.count).toBe(0)
	} finally {
		drag.destroy()
		scope.destroy()
		root.remove()
	}
})

it('moves one place by a real pointer drag and by Alt+ArrowDown with matching indexes and retained focus', async () => {
	const root = render(
		'<div data-vn-drag><div draggable="true" tabindex="0" style="padding:20px">First</div><div draggable="true" tabindex="0" style="padding:20px">Second</div><div draggable="true" tabindex="0" style="padding:20px">Third</div></div>',
	)
	document.body.append(root)
	const host = requireValue(root.querySelector<HTMLElement>('[data-vn-drag]'))
	const first = requireValue(host.querySelector<HTMLElement>('[draggable]'))
	const second = requireValue(first.nextElementSibling)
	const order = createRecorder<readonly [string]>()
	const moves = createRecorder<readonly [DragEventMap['move']]>()
	const ends = createRecorder<readonly [DragEventMap['end']]>()
	const scope = createVeneer(root, { plugins: [createDragPlugin()] })
	const drag = createDrag(host, {
		on: {
			start: () => order.handler('start'),
			move: (event) => {
				order.handler('move')
				moves.handler(event)
			},
			end: (event) => {
				order.handler('end')
				ends.handler(event)
			},
		},
	})
	try {
		await userEvent.dragAndDrop(first, second, {
			targetPosition: { x: 10, y: second.getBoundingClientRect().height * 0.75 },
		})
		expect(
			Array.from(host.children)
				.slice(0, 3)
				.map((child) => child.textContent),
		).toEqual(['Second', 'First', 'Third'])
		expect(order.calls).toEqual([['start'], ['move'], ['end']])
		expect(moves.calls[0]?.[0].detail).toEqual({
			item: first,
			source: host,
			from: 0,
			to: 1,
			by: 'pointer',
		})
		expect(ends.calls[0]?.[0].detail).toEqual({ item: first, moved: true })
		expect(root.querySelector('output')?.value).toBe('Moved to position 2 of 3')
		await userEvent.click(first)
		await userEvent.keyboard('{Alt>}{ArrowUp}{/Alt}')
		moves.clear()
		order.clear()
		await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}')
		expect(moves.calls[0]?.[0].detail).toEqual({
			item: first,
			source: host,
			from: 0,
			to: 1,
			by: 'keyboard',
		})
		expect(order.calls).toEqual([['start'], ['move'], ['end']])
		expect(document.activeElement).toBe(first)
		expect(root.querySelector('output')?.value).toBe('Moved to position 2 of 3')
		expect(first.hasAttribute('data-vn-dragging')).toBe(false)
	} finally {
		drag.destroy()
		scope.destroy()
		root.remove()
	}
})

it('leaves order unchanged when a pointer or keyboard move is prevented', async () => {
	const root = render(
		'<div data-vn-drag><div draggable="true" tabindex="0" style="padding:20px">First</div><div draggable="true" style="padding:20px">Second</div></div>',
	)
	document.body.append(root)
	const host = requireValue(root.querySelector<HTMLElement>('[data-vn-drag]'))
	const first = requireValue(host.querySelector<HTMLElement>('[draggable]'))
	const second = requireValue(first.nextElementSibling)
	const ends = createRecorder<readonly [DragEventMap['end']]>()
	const moves = createRecorder<readonly [DragEventMap['move']]>()
	const scope = createVeneer(root, { plugins: [createDragPlugin()] })
	const drag = createDrag(host, {
		on: {
			move: (event) => {
				event.preventDefault()
				moves.handler(event)
			},
			end: ends.handler,
		},
	})
	try {
		await userEvent.dragAndDrop(first, second, {
			targetPosition: { x: 10, y: second.getBoundingClientRect().height * 0.75 },
		})
		await userEvent.click(first)
		await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}')
		expect(moves.calls.map(([event]) => event.detail.by)).toEqual(['pointer', 'keyboard'])
		expect(host.firstElementChild).toBe(first)
		expect(ends.calls.map(([event]) => event.detail.moved)).toEqual([false, false])
		expect(root.querySelector('output')?.value).toBe('')
	} finally {
		drag.destroy()
		scope.destroy()
		root.remove()
	}
})

it('refuses grabs outside a handle, input descendants, and prevented starts', async () => {
	const root = render(
		'<div data-vn-drag><div draggable="true" style="padding:20px"><button draggable="true">Grip</button><span style="display:inline-block;padding:20px">Outside grip</span></div><div draggable="true" style="padding:20px"><input draggable="false" value="Input text"></div><div style="padding:20px">Target</div></div>',
	)
	document.body.append(root)
	const host = requireValue(root.querySelector<HTMLElement>('[data-vn-drag]'))
	const handle = requireValue(host.querySelector('button'))
	const outside = requireValue(host.querySelector('span'))
	const input = requireValue(host.querySelector('input'))
	const target = requireValue(host.lastElementChild)
	const starts = createRecorder<readonly [DragEventMap['start']]>()
	const ends = createRecorder<readonly [DragEventMap['end']]>()
	const scope = createVeneer(root, { plugins: [createDragPlugin()] })
	const drag = createDrag(host, { on: { start: starts.handler, end: ends.handler } })
	try {
		await userEvent.dragAndDrop(outside, target)
		await userEvent.dragAndDrop(input, target)
		expect(starts.count).toBe(0)
		const inputStart = createDragEvent('dragstart')
		input.dispatchEvent(inputStart)
		expect(inputStart.defaultPrevented).toBe(true)
		expect(starts.count).toBe(0)
		host.addEventListener(DRAG_EVENTS.start, (event) => event.preventDefault(), { once: true })
		await userEvent.dragAndDrop(handle, target)
		expect(starts.count).toBe(1)
		expect(ends.count).toBe(0)
		expect(host.firstElementChild).toBe(handle.parentElement)
		expect(handle.getAttribute('draggable')).toBe('true')
	} finally {
		drag.destroy()
		scope.destroy()
		root.remove()
	}
})

it('ends a real drop outside its host without moving or exporting a text payload', async () => {
	const root = render(
		'<div data-vn-drag><div draggable="true" style="padding:20px">First</div><div style="padding:20px">Second</div></div><textarea aria-label="Outside"></textarea>',
	)
	document.body.append(root)
	const host = requireValue(root.querySelector<HTMLElement>('[data-vn-drag]'))
	const first = requireValue(host.firstElementChild)
	const outside = requireValue(root.querySelector('textarea'))
	const ends = createRecorder<readonly [DragEventMap['end']]>()
	const types: string[][] = []
	root.addEventListener('dragstart', (event) => {
		types.push(Array.from(event.dataTransfer?.types ?? []))
	})
	const scope = createVeneer(root, { plugins: [createDragPlugin()] })
	const drag = createDrag(host, { on: { end: ends.handler } })
	try {
		await userEvent.dragAndDrop(first, outside)
		expect(types).toEqual([[]])
		expect(outside.value).toBe('')
		expect(host.firstElementChild).toBe(first)
		expect(ends.calls[0]?.[0].detail).toEqual({ item: first, moved: false })
		expect(ends.count).toBe(1)
	} finally {
		drag.destroy()
		scope.destroy()
		root.remove()
	}
})

it('keeps an input value and focus through moveBefore and refuses unrelated keyboard input', async () => {
	const root = render(
		'<div data-vn-drag><div><input draggable="true" value="Original"></div><div>Second</div></div>',
	)
	document.body.append(root)
	const host = requireValue(root.querySelector<HTMLElement>('[data-vn-drag]'))
	const input = requireValue(host.querySelector('input'))
	const first = requireValue(input.parentElement)
	const scope = createVeneer(root, { plugins: [createDragPlugin()] })
	try {
		expect(typeof host.moveBefore).toBe('function')
		await userEvent.fill(input, 'Retained edit')
		await userEvent.keyboard('{ArrowDown}')
		expect(host.firstElementChild).toBe(first)
		await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}')
		expect(host.children[1]).toBe(first)
		expect(document.activeElement).toBe(input)
		expect(input.value).toBe('Retained edit')
		await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}')
		expect(host.children[1]).toBe(first)
		expect(root.querySelector('output')?.value).toBe('Moved to position 2 of 2')
	} finally {
		scope.destroy()
		root.remove()
	}
})

it('uses row-axis keys and stops at either end without wrapping', async () => {
	const root = render(
		'<div data-vn-drag style="display:flex;flex-direction:row"><div draggable="true" tabindex="0">First</div><div>Second</div></div>',
	)
	document.body.append(root)
	const host = requireValue(root.querySelector<HTMLElement>('[data-vn-drag]'))
	const first = requireValue(host.querySelector<HTMLElement>('[draggable]'))
	const scope = createVeneer(root, { plugins: [createDragPlugin()] })
	try {
		await userEvent.click(first)
		await userEvent.keyboard('{Alt>}{ArrowLeft}{ArrowDown}{/Alt}')
		expect(host.firstElementChild).toBe(first)
		await userEvent.keyboard('{Alt>}{ArrowRight}{ArrowRight}{/Alt}')
		expect(host.children[1]).toBe(first)
		expect(document.activeElement).toBe(first)
	} finally {
		scope.destroy()
		root.remove()
	}
})

it('ends a transfer without a controller move when a target listener renders the item itself', async () => {
	const root = renderDragGroup()
	document.body.append(root)
	const source = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
	const destination = requireValue(root.querySelector<HTMLElement>('#loading-dock'))
	const lamp = requireValue(source.querySelector<HTMLElement>(':scope > li'))
	const grip = requireValue(lamp.querySelector('[draggable]'))
	const ends = createRecorder<readonly [DragEventMap['end']]>()
	const scope = createVeneer(root, { plugins: [createDragPlugin()] })
	const drags = [source, destination].map((host) => createDrag(host, { on: { end: ends.handler } }))
	destination.addEventListener(DRAG_EVENTS.move, () => destination.append(lamp), { once: true })
	try {
		await userEvent.click(grip)
		await userEvent.keyboard('{Alt>}{ArrowRight}{/Alt}')
		expect(readDragNames(destination)).toEqual(['Garden hose', 'Book bundle', 'Desk lamp'])
		expect(ends.calls.map(([event]) => event.detail)).toEqual([{ item: lamp, moved: false }])
		expect(destination.nextElementSibling?.textContent).toBe('')
		// The listener's plain append drops focus, so the grip is focused again for the next key.
		await userEvent.click(grip)
		await userEvent.keyboard('{Alt>}{ArrowLeft}{/Alt}')
		expect(readDragNames(source)).toEqual(['Trail boots', 'Gift wrap', 'Desk lamp'])
		expect(ends.calls.map(([event]) => event.detail)).toEqual([
			{ item: lamp, moved: false },
			{ item: lamp, moved: true },
		])
		expect(source.nextElementSibling?.textContent).toBe('Moved to Packing queue, position 3 of 3')
	} finally {
		for (const drag of drags) drag.destroy()
		scope.destroy()
		root.remove()
	}
})

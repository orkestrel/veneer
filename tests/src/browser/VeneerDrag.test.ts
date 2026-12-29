import type {
	VeneerDragTransfer,
	VeneerDragEventMap,
	VeneerDragInterface,
	VeneerDragOptions,
	VeneerDragProposal,
} from '@src/browser'
import * as engines from '@src/browser'
import * as lifecycle from '../../setupBrowser.js'
import { attempt } from '@orkestrel/contract'
import {
	createRecorder,
	createTeardown,
	requireValue,
	waitForCondition,
	waitForDelay,
} from '@orkestrel/test'
import {
	adoptSheet,
	createDragEvent,
	createKeyboardEvent,
	createPointerEvent,
	parkPointer,
	readProtocolPoint,
	readStyle,
	render,
	sendProtocol,
	sendTouch,
} from '@orkestrel/test/browser'
import {
	VENEER_DRAG_EVENTS,
	VENEER_DRAG_SLOP,
	VeneerDrag,
	VeneerRegistry,
	createVeneerDrag,
	createVeneerDragPlugin,
	createVeneerTreePlugin,
	createVeneer,
	readDragKeys,
} from '@src/browser'
import { userEvent } from 'vitest/browser'
import { beforeAll, describe, expect, it } from 'vitest'
import bootstrap from '../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../dist/src/styles/index.css?raw'
import {
	DRAG_AXIS_CASES,
	DRAG_CLEANUP_CASES,
	DRAG_CROSS_ENDS,
	DRAG_SCROLL_CASES,
	DRAG_TOUCH_ACTIONS,
	DRAG_TOUCH_ITEMS,
	DragReaction,
	commitDragGroup,
	moveNativeDrag,
	moveTouchDrag,
	readCDPField,
	readDragListeners,
	readDragNames,
	recordWindowErrors,
	releaseMouse,
	releaseNativeDrag,
	releaseTouchDrag,
	renderDragGroup,
	renderDragReactions,
	renderTouchGroup,
	renderTouchList,
	renderTreeGrips,
	sendPen,
	startNativeDrag,
	startTouchDrag,
} from '../../setupBrowser.js'

// Each input grabs the grip, stands over the target, and drops on it through its own protocol path.
const DRAG_INPUT_ACTIONS = {
	mouse: {
		grab: async (grip: HTMLElement) => startNativeDrag(grip),
		hover: async (target: HTMLElement) => moveNativeDrag(target, { x: 10, y: 40 }),
		drop: async (target: HTMLElement) => {
			await moveNativeDrag(target, { x: 10, y: 40 })
			await sendProtocol('Input.dispatchMouseEvent', {
				type: 'mouseReleased',
				...readProtocolPoint(target, { x: 10, y: 40 }),
				button: 'left',
				buttons: 0,
			})
		},
	},
	touch: {
		grab: async (grip: HTMLElement) => startTouchDrag(grip),
		// The browser reports no touch move to the point the finger rests on, so the drop moves again.
		hover: async (target: HTMLElement) => moveTouchDrag(target, { x: 12, y: 38 }),
		drop: async (target: HTMLElement) => {
			await moveTouchDrag(target, { x: 10, y: 40 })
			await sendTouch('touchEnd')
		},
	},
	pen: {
		grab: async (grip: HTMLElement) => {
			await sendPen('mousePressed', grip)
			await sendPen('mouseMoved', grip, { x: 10, y: 32 })
		},
		hover: async (target: HTMLElement) => sendPen('mouseMoved', target, { x: 10, y: 40 }),
		drop: async (target: HTMLElement) => {
			await sendPen('mouseMoved', target, { x: 10, y: 40 })
			await sendPen('mouseReleased', target, { x: 10, y: 40 })
		},
	},
}

const DRAG_CROSS_ACTIONS = {
	touchCancel: async () => sendTouch('touchCancel'),
	Escape: async () => userEvent.keyboard('{Escape}'),
	destroy: (session: { readonly drag: VeneerDragInterface }) => session.drag.destroy(),
	capture: async (session: {
		readonly source: HTMLElement
		readonly target: HTMLElement
		readonly pointer: number
	}) => {
		session.source.releasePointerCapture(session.pointer)
		await moveTouchDrag(session.target, { x: 121, y: 30 })
	},
}

const DRAG_END_ACTIONS = [
	{ ending: 'Escape', release: async () => userEvent.keyboard('{Escape}') },
	{
		ending: 'capture',
		release: (host: HTMLElement, pointer: number) => host.releasePointerCapture(pointer),
	},
]

const DRAG_SCROLL_LAYOUTS = new Map([
	[
		'wrapper',
		(host: HTMLElement) => {
			const wrapper = document.createElement('div')
			wrapper.style.cssText = 'position:absolute;top:120px;left:0;width:100%;overflow-x:auto'
			host.before(wrapper)
			wrapper.append(host)
			host.style.cssText += ';position:relative;top:0;left:0;min-width:200vw'
		},
	],
	[
		'host',
		(host: HTMLElement) => {
			host.style.cssText += ';top:calc(20vh + 100px);height:80vh;max-height:80vh;overflow-y:auto'
			for (const child of host.children)
				if (child instanceof HTMLElement) child.style.height = '200px'
		},
	],
	[
		'body',
		() => {
			document.documentElement.style.cssText = 'overflow:hidden;height:100%'
			document.body.style.cssText = 'overflow:auto;height:100%;margin:0'
		},
	],
	['viewport', () => {}],
])

describe('VeneerDrag', () => {
	beforeAll(() => {
		if (!customElements.get('vn-drag-reaction'))
			customElements.define('vn-drag-reaction', DragReaction)
	})

	it('completes a touch scroll walk through 20000 native ancestors', async () => {
		const root = renderTouchList()
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-drag]'))
		const first = requireValue(host.querySelector<HTMLElement>('li'))
		const grip = requireValue(first.querySelector('button'))
		const ancestors = Array.from({ length: 20000 }, () => document.createElement('div'))
		// Every insertion walks its ancestors, so blocks of 100 build first and then join.
		for (const [index, ancestor] of [...ancestors.entries()].toSorted(
			([left], [right]) => Number(left % 100 === 0) - Number(right % 100 === 0),
		))
			ancestors[index - 1]?.append(ancestor)
		const bottom = requireValue(ancestors.at(-1))
		const errors = createRecorder<readonly [unknown]>()
		const stop = recordWindowErrors(window, (event) => errors.handler(event.error))
		const starts = createRecorder<readonly [Event]>()
		const drag = createVeneerDrag(host, {
			on: {
				start: (event) => {
					starts.handler(event)
					bottom.append(root)
				},
			},
		})
		host.addEventListener('pointerdown', (event) => drag.receive(event, first))
		await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 })
		try {
			await sendTouch('touchStart', grip)
			await sendTouch('touchMove', grip, { x: 20, y: 20 + VENEER_DRAG_SLOP + 1 })
			expect(starts.count).toBe(1)
			expect(root.parentElement).toBe(bottom)
			expect(errors.calls).toEqual([])
		} finally {
			await releaseTouchDrag()
			drag.destroy()
			stop()
			root.remove()
		}
	})

	it('clears before repeating a move sentence and describes the output and outcome', async () => {
		const root = render(
			'<ol data-vn-drag><li draggable="true" tabindex="0">First</li><li>Second</li></ol>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLElement>('ol'))
		const first = requireValue(host.querySelector<HTMLElement>('li'))
		const notices = createRecorder<readonly [unknown]>()
		const scope = createVeneer(root, {
			plugins: [
				createVeneerDragPlugin({
					describe: (move) => {
						notices.handler(move)
						return move ? `Place ${move.position}/${move.total}` : 'Ordre'
					},
				}),
			],
		})
		try {
			const output = requireValue(root.querySelector('output'))
			expect(output.getAttribute('aria-label')).toBe('Ordre')
			await userEvent.click(first)
			await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}')
			await expect.poll(() => output.value).toBe('Place 2/2')
			expect(notices.calls).toStrictEqual([
				[undefined],
				[{ count: 1, position: 2, total: 2, label: '' }],
			])
			await userEvent.keyboard('{Alt>}{ArrowUp}{/Alt}')
			await expect.poll(() => output.value).toBe('Place 1/2')
			const event = new KeyboardEvent('keydown', { bubbles: true, key: 'ArrowDown', altKey: true })
			first.dispatchEvent(event)
			expect(output.value).toBe('')
			await expect.poll(() => output.value).toBe('Place 2/2')
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	it('speaks a move beside a host that an end listener moves to another parent', async () => {
		const root = render(
			'<div><ol data-vn-drag><li draggable="true" tabindex="0">First</li><li>Second</li></ol></div><div></div>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLElement>('ol'))
		const first = requireValue(host.querySelector<HTMLElement>('li'))
		const aside = requireValue(root.lastElementChild)
		host.addEventListener('end.vn.drag', () => aside.append(host))
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
		try {
			await userEvent.click(first)
			await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}')
			await expect.poll(() => host.nextElementSibling?.textContent).toBe('Moved to position 2 of 2')
			expect(host.parentElement).toBe(aside)
			expect(document.querySelectorAll('output')).toHaveLength(1)
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	it('clears identical drag announcements and cancels a pending fill on destruction', async () => {
		const root = render(
			'<ol data-vn-drag><li draggable="true" tabindex="0">First</li><li>Second</li></ol>',
		)
		document.body.append(root)
		const scope = createVeneer(root, {
			plugins: [createVeneerDragPlugin({ describe: (move) => (move ? 'Moved' : 'Sort status') })],
		})
		const first = requireValue(root.querySelector<HTMLElement>('li'))
		try {
			const output = requireValue(root.querySelector('output'))
			await userEvent.click(first)
			await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}')
			await expect.poll(() => output.value).toBe('Moved')
			first.dispatchEvent(
				new KeyboardEvent('keydown', { bubbles: true, key: 'ArrowUp', altKey: true }),
			)
			expect(output.value).toBe('')
			await expect.poll(() => output.value).toBe('Moved')
			first.dispatchEvent(
				new KeyboardEvent('keydown', { bubbles: true, key: 'ArrowDown', altKey: true }),
			)
			expect(output.value).toBe('')
			scope.destroy()
			await waitForDelay(30)
			expect(output.value).toBe('')
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	it.each([false, true])(
		'retains the frozen model anchor after detached key change=%s',
		async (change) => {
			const root = renderDragGroup(undefined, '', true)
			document.body.append(root)
			const source = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
			const first = requireValue(source.children[0])
			const middle = requireValue(source.children[1])
			const last = requireValue(source.querySelector<HTMLElement>(':scope > li:last-child'))
			const starts = createRecorder<readonly [VeneerDragEventMap['start']]>()
			const ends = createRecorder<readonly [VeneerDragEventMap['end']]>()
			const proposals = createRecorder<readonly [VeneerDragProposal]>()
			const scope = createVeneer(root, {
				plugins: [
					createVeneerDragPlugin({
						selection: (host) =>
							Array.from(host.querySelectorAll<HTMLElement>(':scope > li')).filter(
								(child) => child !== middle,
							),
						commit: (proposal) => {
							proposals.handler(proposal)
							source.replaceChildren(
								...[middle, first, last].map((member) => member.cloneNode(true)),
							)
							if (change) last.setAttribute('data-vn-key', 'Trail boots')
							return true
						},
						on: { start: starts.handler, end: ends.handler },
					}),
				],
			})
			try {
				await userEvent.click(requireValue(last.querySelector('button[command="--last"]')))
				expect(starts.count).toBe(1)
				expect(proposals.count).toBe(1)
				expect(proposals.calls[0]?.[0].anchor).toBe('Gift wrap')
				expect(readDragKeys(source)).toEqual(['Trail boots', 'Desk lamp', 'Gift wrap'])
				expect(ends.calls.map(([event]) => event.detail.outcome)).toEqual(['moved'])
				expect(document.activeElement?.closest('[data-vn-key]')?.getAttribute('data-vn-key')).toBe(
					'Gift wrap',
				)
				expect(source.nextElementSibling?.textContent).toBe('Moved to 2 items, positions 2–3 of 3')
				expect(root.querySelector('[data-vn-grabbed], [data-vn-insert], [data-vn-over]')).toBeNull()
			} finally {
				scope.destroy()
				root.remove()
			}
		},
	)

	it.each([false, true])(
		'verifies group completion after paint cleanup interference=%s',
		async (interfere) => {
			const root = renderDragReactions()
			document.body.append(root)
			const source = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
			const first = requireValue(source.querySelector<HTMLElement>(':scope > :first-child'))
			const middle = requireValue(source.children[1])
			const last = requireValue(source.querySelector<HTMLElement>(':scope > :last-child'))
			const starts = createRecorder<readonly [VeneerDragEventMap['start']]>()
			const moves = createRecorder<readonly [VeneerDragEventMap['move']]>()
			const ends = createRecorder<readonly [VeneerDragEventMap['end']]>()
			const reactions = createRecorder<readonly [number, string | null | undefined]>()
			first.addEventListener(
				'cleanup',
				() => {
					reactions.handler(ends.count, source.nextElementSibling?.textContent)
					if (interfere) source.append(middle)
				},
				{ once: true },
			)
			const scope = createVeneer(root, {
				plugins: [
					createVeneerDragPlugin({
						selection: () => [first, last],
						on: { start: starts.handler, move: moves.handler, end: ends.handler },
					}),
				],
			})
			try {
				const button = requireValue(last.querySelector('button[command="--last"]'))
				await userEvent.click(button)
				expect(starts.count).toBe(1)
				expect(moves.count).toBe(1)
				expect(reactions.count).toBe(1)
				expect(Array.from(source.children)).toEqual(
					interfere ? [first, last, middle] : [middle, first, last],
				)
				expect(root.querySelector('[data-vn-grabbed], [data-vn-insert], [data-vn-over]')).toBeNull()
				expect(ends.calls.map(([event]) => event.detail.outcome)).toEqual([
					interfere ? 'interrupted' : 'moved',
				])
				expect(source.nextElementSibling?.textContent).toBe(
					interfere ? '' : 'Moved to 2 items, positions 2–3 of 3',
				)
				expect(reactions.calls).toEqual([[0, '']])
				expect(document.activeElement).toBe(button)
				await userEvent.click(
					requireValue(
						last.querySelector(
							interfere ? 'button[command="--last"]' : 'button[command="--first"]',
						),
					),
				)
				expect(ends.calls.map(([event]) => event.detail.outcome)).toEqual([
					interfere ? 'interrupted' : 'moved',
					'moved',
				])
				expect(Array.from(source.children)).toEqual(
					interfere ? [middle, first, last] : [first, last, middle],
				)
			} finally {
				scope.destroy()
				root.remove()
			}
		},
	)

	it.each([false, true])(
		'verifies keyed completion after cleanup replaces nodes with changed order=%s',
		async (interfere) => {
			const root = renderDragReactions(true)
			document.body.append(root)
			const source = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
			const first = requireValue(source.querySelector<HTMLElement>(':scope > :first-child'))
			const middle = requireValue(source.children[1])
			const last = requireValue(source.querySelector<HTMLElement>(':scope > :last-child'))
			const ends = createRecorder<readonly [VeneerDragEventMap['end']]>()
			const proposals = createRecorder<readonly [VeneerDragProposal]>()
			first.addEventListener(
				'cleanup',
				() => {
					source.replaceChildren(
						...(interfere ? [first, last, middle] : [middle, first, last]).map((child) =>
							child.cloneNode(true),
						),
					)
				},
				{ once: true },
			)
			const scope = createVeneer(root, {
				plugins: [
					createVeneerDragPlugin({
						selection: () => [first, last],
						commit: (proposal) => {
							proposals.handler(proposal)
							source.append(first, last)
							return true
						},
						on: { end: ends.handler },
					}),
				],
			})
			try {
				await userEvent.click(requireValue(last.querySelector('button[command="--last"]')))
				expect(proposals.count).toBe(1)
				expect(readDragKeys(source)).toEqual(
					interfere
						? ['Desk lamp', 'Gift wrap', 'Trail boots']
						: ['Trail boots', 'Desk lamp', 'Gift wrap'],
				)
				expect(ends.calls.map(([event]) => event.detail.outcome)).toEqual([
					interfere ? 'interrupted' : 'moved',
				])
				expect(source.nextElementSibling?.textContent).toBe(
					interfere ? '' : 'Moved to 2 items, positions 2–3 of 3',
				)
				expect(document.activeElement?.closest('[data-vn-key]')?.getAttribute('data-vn-key')).toBe(
					'Gift wrap',
				)
				expect(root.querySelector('[data-vn-grabbed], [data-vn-insert], [data-vn-over]')).toBeNull()
			} finally {
				scope.destroy()
				root.remove()
			}
		},
	)

	it.each(DRAG_CLEANUP_CASES)(
		'settles a transfer after target paint cleanup requests %s',
		async (reaction) => {
			const root = renderDragReactions()
			document.body.append(root)
			const source = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
			const target = requireValue(root.querySelector<HTMLElement>('#loading-dock'))
			const first = requireValue(source.querySelector<HTMLElement>(':scope > :first-child'))
			const middle = requireValue(source.children[1])
			const last = requireValue(source.querySelector<HTMLElement>(':scope > :last-child'))
			const original = Array.from(target.children)
			const grip = requireValue(last.querySelector<HTMLElement>('[draggable]'))
			const starts = createRecorder<readonly [VeneerDragEventMap['start']]>()
			const moves = createRecorder<readonly [VeneerDragEventMap['move']]>()
			const ends = createRecorder<readonly [VeneerDragEventMap['end']]>()
			const reactions = createRecorder<readonly [number, number, string | null | undefined]>()
			const releases = createRecorder<readonly [Element | null]>()
			const sourceController = createVeneerDrag(source, {
				selection: (host) =>
					Array.from(host.children).filter(
						(child): child is HTMLElement =>
							child instanceof HTMLElement && (child === first || child === last),
					),
				on: { start: starts.handler, end: ends.handler },
			})
			const targetController = createVeneerDrag(target, {
				on: { start: starts.handler, move: moves.handler },
			})
			const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
			target.addEventListener(
				'cleanup',
				() => {
					if (reaction === 'source order') source.append(first)
					else if (reaction === 'target order') target.append(first)
					else if (reaction === 'original orders') {
						source.replaceChildren(first, middle, last)
						target.replaceChildren(...original)
					} else if (reaction === 'end source') sourceController.abort()
					else if (reaction === 'end target') targetController.abort()
					else if (reaction === 'destroy source') sourceController.destroy()
					else if (reaction === 'destroy target') targetController.destroy()
					if (!sourceController.destroyed && !targetController.destroyed) {
						requireValue(middle.querySelector('[draggable]')).dispatchEvent(
							createDragEvent('dragstart'),
						)
						requireValue(last.querySelector('[draggable]')).dispatchEvent(
							createDragEvent('dragstart'),
						)
					}
					reactions.handler(starts.count, ends.count, target.nextElementSibling?.textContent)
					if (sourceController.destroyed)
						releases.handler(
							root.querySelector('[data-vn-grabbed], [data-vn-insert], [data-vn-over]'),
						)
				},
				{ once: true },
			)
			try {
				grip.focus()
				grip.dispatchEvent(createDragEvent('dragstart'))
				const box = target.getBoundingClientRect()
				target.dispatchEvent(
					createDragEvent('dragover', { clientX: box.left + 4, clientY: box.top + 4 }),
				)
				expect(target.hasAttribute('data-vn-over')).toBe(true)
				expect(root.querySelector('[data-vn-insert]')).not.toBeNull()
				target.dispatchEvent(
					createDragEvent('drop', { clientX: box.left + 4, clientY: box.top + 4 }),
				)
				expect(reactions.calls).toEqual([[1, 0, reaction === 'destroy target' ? undefined : '']])
				expect(releases.calls).toEqual(reaction === 'destroy source' ? [[null]] : [])
				expect(moves.count).toBe(1)
				expect(Array.from(source.children)).toEqual(
					reaction === 'original orders'
						? [first, middle, last]
						: reaction === 'source order'
							? [middle, first]
							: [middle],
				)
				expect(Array.from(target.children)).toEqual(
					reaction === 'original orders'
						? original
						: reaction === 'source order'
							? [last, ...original]
							: reaction === 'target order'
								? [last, ...original, first]
								: [first, last, ...original],
				)
				const accepted = ['inert', 'end source', 'end target'].includes(reaction)
				expect(ends.calls.map(([event]) => event.detail.outcome)).toEqual(
					reaction === 'destroy source'
						? []
						: [accepted ? 'moved' : reaction === 'original orders' ? 'unchanged' : 'interrupted'],
				)
				await expect
					.poll(() => target.nextElementSibling?.textContent ?? '')
					.toBe(accepted ? 'Moved to Loading dock, 2 items, positions 1–2 of 4' : '')
				expect(root.querySelector('[data-vn-grabbed], [data-vn-insert], [data-vn-over]')).toBeNull()
				expect(document.activeElement).toBe(grip)
				const available = !sourceController.destroyed && !targetController.destroyed
				const rearmed = available ? requireValue(middle.querySelector('[draggable]')) : undefined
				rearmed?.dispatchEvent(createDragEvent('dragstart'))
				expect(starts.count).toBe(available ? 2 : 1)
				sourceController.abort()
				expect(ends.count).toBe(available ? 2 : reaction === 'destroy source' ? 0 : 1)
				const peer = available ? requireValue(original[0]?.querySelector('[draggable]')) : undefined
				peer?.dispatchEvent(createDragEvent('dragstart'))
				expect(starts.count).toBe(available ? 3 : 1)
				targetController.abort()
			} finally {
				scope.destroy()
				sourceController.destroy()
				targetController.destroy()
				root.remove()
			}
		},
	)

	it('releases a hovered peer that ends during cancellation cleanup before its next move', async () => {
		const root = renderDragReactions()
		document.body.append(root)
		const source = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
		const target = requireValue(root.querySelector<HTMLElement>('#loading-dock'))
		const first = requireValue(source.querySelector<HTMLElement>(':scope > :first-child'))
		const last = requireValue(source.querySelector<HTMLElement>(':scope > :last-child'))
		const grip = requireValue(last.querySelector<HTMLElement>('[draggable]'))
		grip.style.touchAction = 'none'
		const originalSource = Array.from(source.children)
		const originalTarget = Array.from(target.children)
		const ends = createRecorder<readonly [VeneerDragEventMap['end']]>()
		const reactions = createRecorder<readonly [number]>()
		const sourceController = createVeneerDrag(source, {
			selection: () => [first, last],
			on: { end: ends.handler },
		})
		const targetController = createVeneerDrag(target, { on: { end: ends.handler } })
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
		target.addEventListener(
			'cleanup',
			() => {
				targetController.abort()
				reactions.handler(ends.count)
			},
			{ once: true },
		)
		try {
			await startTouchDrag(grip)
			await moveTouchDrag(target, { x: 10, y: 20 })
			expect(target.hasAttribute('data-vn-over')).toBe(true)
			await sendTouch('touchCancel')
			expect(reactions.calls).toEqual([[0]])
			expect(Array.from(source.children)).toEqual(originalSource)
			expect(Array.from(target.children)).toEqual(originalTarget)
			expect(ends.calls.map(([event]) => event.detail.outcome)).toEqual(['unchanged'])
			expect(root.querySelector('[data-vn-grabbed], [data-vn-insert], [data-vn-over]')).toBeNull()
			await userEvent.click(
				requireValue(originalTarget[0]?.querySelector('button[command="--last"]')),
			)
			expect(Array.from(target.children)).toEqual([originalTarget[1], originalTarget[0]])
			expect(ends.calls.map(([event]) => event.detail.outcome)).toEqual(['unchanged', 'moved'])
			await userEvent.click(requireValue(last.querySelector('button[command="--last"]')))
			expect(Array.from(source.children)).toEqual([originalSource[1], first, last])
			expect(ends.calls.map(([event]) => event.detail.outcome)).toEqual([
				'unchanged',
				'moved',
				'moved',
			])
		} finally {
			await releaseTouchDrag()
			scope.destroy()
			sourceController.destroy()
			targetController.destroy()
			root.remove()
		}
	})

	it('refuses the members of a touch over a host that holds an item of its own', async () => {
		const { root, source, target, grip } = renderTouchGroup()
		document.body.append(root)
		const orders = [readDragNames(source), readDragNames(target)]
		const ends = createRecorder<readonly [VeneerDragEventMap['end']]>()
		const targetController = createVeneerDrag(target)
		const sourceController = createVeneerDrag(source, { on: { end: ends.handler } })
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
		try {
			requireValue(target.querySelector('[draggable]')).dispatchEvent(createDragEvent('dragstart'))
			expect(target.querySelector('[data-vn-grabbed]')).not.toBeNull()
			await startTouchDrag(grip)
			await moveTouchDrag(target, { x: 10, y: 20 })
			expect(target.querySelector('[data-vn-insert]')).toBeNull()
			await sendTouch('touchEnd')
			expect(ends.calls.map(([event]) => event.detail.outcome)).toEqual(['unchanged'])
			expect([readDragNames(source), readDragNames(target)]).toEqual(orders)
		} finally {
			await releaseTouchDrag()
			scope.destroy()
			sourceController.destroy()
			targetController.destroy()
			root.remove()
		}
	})

	it('leaves no paint on a host whose refusal ends the source while a touch is over it', async () => {
		const { root, source, target, grip } = renderTouchGroup()
		document.body.append(root)
		const ends = createRecorder<readonly [VeneerDragEventMap['end']]>()
		const sourceController = createVeneerDrag(source, { on: { end: ends.handler } })
		const targetController = createVeneerDrag(target, {
			refuse: () => {
				sourceController.abort()
				return 'The dock is closed.'
			},
		})
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
		const { className } = target
		try {
			await startTouchDrag(grip)
			await moveTouchDrag(target, { x: 10, y: 20 })
			expect(ends.calls.map(([event]) => event.detail.outcome)).toEqual(['unchanged'])
			expect([target.hasAttribute('data-vn-over'), target.className]).toEqual([false, className])
			await sendTouch('touchEnd')
			expect(root.querySelector('[data-vn-grabbed], [data-vn-insert], [data-vn-over]')).toBeNull()
		} finally {
			await releaseTouchDrag()
			scope.destroy()
			sourceController.destroy()
			targetController.destroy()
			root.remove()
		}
	})

	it('clears the over state of a group host when the source ends inside a native drag', () => {
		const root = renderDragGroup()
		const source = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
		const target = requireValue(root.querySelector<HTMLElement>('#loading-dock'))
		const sourceController = createVeneerDrag(source)
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
		const box = target.getBoundingClientRect()
		try {
			source.querySelector('[draggable]')?.dispatchEvent(createDragEvent('dragstart'))
			target.dispatchEvent(
				createDragEvent('dragover', { clientX: box.left + 4, clientY: box.top + 4 }),
			)
			expect(target.hasAttribute('data-vn-over')).toBe(true)
			sourceController.abort()
			expect(root.querySelector('[data-vn-grabbed], [data-vn-insert], [data-vn-over]')).toBeNull()
		} finally {
			scope.destroy()
			sourceController.destroy()
			root.remove()
		}
	})

	it.each(['pointer', 'key'])(
		'sends no start from a controller its selection handler destroys inside a %s grab',
		(by) => {
			const root = renderDragGroup()
			const host = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
			const starts = createRecorder<readonly [Event]>()
			const controller = createVeneerDrag(host, {
				selection: () => {
					controller.destroy()
					return []
				},
			})
			const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
			host.addEventListener('start.vn.drag', starts.handler)
			try {
				host
					.querySelector('[draggable]')
					?.dispatchEvent(
						by === 'key'
							? createKeyboardEvent('keydown', { key: 'ArrowDown', altKey: true })
							: createDragEvent('dragstart'),
					)
				expect([controller.destroyed, starts.count]).toEqual([true, 0])
			} finally {
				scope.destroy()
				controller.destroy()
				root.remove()
			}
		},
	)

	it.each(['DOM', 'model'])(
		'leaves the focus where a move listener put it after a step of a %s-owned list',
		async (owner) => {
			const root = renderDragGroup(undefined, '', true)
			const host = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
			const grip = requireValue(host.querySelector<HTMLElement>('[draggable]'))
			const field = document.createElement('input')
			field.setAttribute('aria-label', 'Search parcels')
			root.append(field)
			const names = readDragNames(host)
			const controller = createVeneerDrag(host, {
				...(owner === 'model' ? { commit: commitDragGroup } : {}),
				on: { move: () => field.focus() },
			})
			const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
			try {
				grip.focus()
				await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}')
				expect(readDragNames(host)).toEqual([names[1], names[0], names[2]])
				expect(document.activeElement).toBe(field)
			} finally {
				scope.destroy()
				controller.destroy()
				root.remove()
			}
		},
	)

	it('moves the focus with the item when the model writes the new order into the rows that stand', async () => {
		const root = renderDragGroup(undefined, '', true)
		const host = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
		const grips = Array.from(host.querySelectorAll<HTMLElement>('[draggable]'))
		const rows = Array.from(host.children)
		const names = readDragNames(host)
		const controller = createVeneerDrag(host, {
			commit: () => {
				for (const [at, name] of [names[1], names[0]].entries()) {
					rows[at]?.setAttribute('data-vn-key', String(name))
					rows[at]?.setAttribute('aria-label', String(name))
				}
				return true
			},
		})
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
		try {
			grips[0]?.focus()
			await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}')
			expect(readDragNames(host)).toEqual([names[1], names[0], names[2]])
			expect(document.activeElement).toBe(grips[1])
		} finally {
			scope.destroy()
			controller.destroy()
			root.remove()
		}
	})

	it('ends a hovered peer that an end listener ends, so the next step of the peer moves its item', async () => {
		const { root, source, target, grip } = renderTouchGroup()
		document.body.append(root)
		const first = requireValue(target.firstElementChild)
		const order = readDragNames(target)
		const targetController = createVeneerDrag(target)
		const sourceController = createVeneerDrag(source, {
			on: { end: () => targetController.abort() },
		})
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
		try {
			await startTouchDrag(grip)
			await moveTouchDrag(target, { x: 10, y: 20 })
			expect(target.hasAttribute('data-vn-over')).toBe(true)
			await sendTouch('touchCancel')
			requireValue(first.querySelector<HTMLElement>('[draggable]')).focus()
			await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}')
			expect(readDragNames(target)).toEqual([order[1], order[0]])
		} finally {
			await releaseTouchDrag()
			scope.destroy()
			sourceController.destroy()
			targetController.destroy()
			root.remove()
		}
	})

	it('orders a reverse noncontiguous selection, compacts at the edge, and preserves the anchor focus', async () => {
		const root = renderDragGroup()
		document.body.append(root)
		const source = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
		const members = Array.from(source.querySelectorAll<HTMLElement>(':scope > li'))
		const first = requireValue(members[0])
		const middle = requireValue(members[1])
		const last = requireValue(members[2])
		const grip = requireValue(last.querySelector<HTMLElement>('[draggable]'))
		const starts = createRecorder<readonly [VeneerDragEventMap['start']]>()
		const ends = createRecorder<readonly [VeneerDragEventMap['end']]>()
		const resolutions = createRecorder<readonly [HTMLElement]>()
		const scope = createVeneer(root, {
			plugins: [
				createVeneerDragPlugin({
					selection: (host) => {
						resolutions.handler(host)
						return [last, first]
					},
					on: { start: starts.handler, end: ends.handler },
				}),
			],
		})
		try {
			await userEvent.click(grip)
			await userEvent.keyboard('{Alt>}{ArrowUp}{/Alt}')
			expect(starts.count).toBe(0)
			await userEvent.click(requireValue(last.querySelector('button[command="--first"]')))
			expect(Array.from(source.children)).toEqual([first, last, middle])
			expect(starts.calls[0]?.[0].detail).toEqual({ anchor: last, members: [first, last] })
			expect(Object.isFrozen(starts.calls[0]?.[0].detail.members)).toBe(true)
			expect(ends.calls[0]?.[0].detail.outcome).toBe('moved')
			expect(document.activeElement).toBe(last.querySelector('button[command="--first"]'))
			expect(root.querySelector('output')?.value).toBe('Moved to 2 items, positions 1–2 of 3')
			await userEvent.click(grip)
			await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}')
			expect(Array.from(source.children)).toEqual([middle, first, last])
			expect(document.activeElement).toBe(grip)
			expect(resolutions.count).toBe(3)
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	it('moves an anchor outside selection alone and refuses duplicate, foreign, and disabled membership before start', async () => {
		const root = renderDragGroup()
		document.body.append(root)
		const source = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
		const target = requireValue(root.querySelector<HTMLElement>('#loading-dock'))
		const members = Array.from(source.querySelectorAll<HTMLElement>(':scope > li'))
		const first = requireValue(members[0])
		const middle = requireValue(members[1])
		const last = requireValue(members[2])
		const starts = createRecorder<readonly [VeneerDragEventMap['start']]>()
		const hosts = createRecorder<readonly [HTMLElement]>()
		const scope = createVeneer(root, {
			plugins: [
				createVeneerDragPlugin({
					selection: (host) => {
						hosts.handler(host)
						return [first, last]
					},
					on: { start: starts.handler },
				}),
			],
		})
		try {
			await userEvent.click(requireValue(last.querySelector('button[command="--first"]')))
			expect(Array.from(source.children)).toEqual([first, last, middle])
			expect(starts.calls[0]?.[0].detail.members).toEqual([first, last])
			await userEvent.click(requireValue(middle.querySelector('button[command="--first"]')))
			expect(Array.from(source.children)).toEqual([middle, first, last])
			expect(starts.calls[1]?.[0].detail.members).toEqual([middle])
			expect(hosts.calls).toEqual([[source], [source]])
			starts.clear()
			scope.destroy()
			for (const { invalid, disabled } of [
				{ invalid: [first, first], disabled: [] },
				{ invalid: [requireValue(target.querySelector<HTMLElement>('li'))], disabled: [] },
				{ invalid: [first, last], disabled: [last] },
			]) {
				for (const member of disabled) member.setAttribute('aria-disabled', 'true')
				const refusing = createVeneer(root, {
					plugins: [
						createVeneerDragPlugin({ selection: () => invalid, on: { start: starts.handler } }),
					],
				})
				try {
					await userEvent.click(requireValue(first.querySelector('button[command="--last"]')))
					expect(starts.count).toBe(0)
					expect(Array.from(source.children)).toEqual([middle, first, last])
				} finally {
					refusing.destroy()
				}
			}
			expect(root.querySelector('[data-vn-grabbed], [data-vn-insert], [data-vn-over]')).toBeNull()
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	it.each(['mouse', 'touch', 'pen'] as const)(
		'transfers a frozen noncontiguous group into an empty peer by real %s input',
		async (input) => {
			const root = renderDragGroup()
			document.body.append(root)
			const source = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
			const target = requireValue(root.querySelector<HTMLElement>('#loading-dock'))
			target.replaceChildren()
			const members = Array.from(source.querySelectorAll<HTMLElement>(':scope > li'))
			const first = requireValue(members[0])
			const middle = requireValue(members[1])
			const last = requireValue(members[2])
			const grip = requireValue(last.querySelector<HTMLElement>('[draggable]'))
			for (const handle of root.querySelectorAll<HTMLElement>('[draggable]'))
				handle.style.touchAction = 'none'
			const reselected = new AbortController()
			const resolutions = createRecorder<readonly [HTMLElement]>()
			const ends = createRecorder<readonly [VeneerDragEventMap['end']]>()
			const moves = createRecorder<readonly [VeneerDragEventMap['move']]>()
			const scope = createVeneer(root, {
				plugins: [
					createVeneerDragPlugin({
						selection: (host) => {
							resolutions.handler(host)
							return reselected.signal.aborted ? [middle] : [last, first]
						},
						on: { move: moves.handler, end: ends.handler },
					}),
				],
			})
			try {
				await DRAG_INPUT_ACTIONS[input].grab(grip)
				await waitForCondition(
					'both group members are painted',
					() => root.querySelectorAll('[data-vn-grabbed]').length === 2,
				)
				reselected.abort()
				await DRAG_INPUT_ACTIONS[input].drop(target)
				await waitForCondition('the grouped gesture ends', () => ends.count === 1)
				expect(Array.from(source.children)).toEqual([middle])
				expect(Array.from(target.children)).toEqual([first, last])
				expect(resolutions.calls).toEqual([[source]])
				expect(moves.calls[0]?.[0].detail).toEqual({
					anchor: last,
					members: [first, last],
					source,
					from: [0, 2],
					to: 0,
					by: 'pointer',
				})
				expect(ends.calls[0]?.[0].detail.outcome).toBe('moved')
				expect(root.querySelector('[data-vn-grabbed], [data-vn-insert], [data-vn-over]')).toBeNull()
			} finally {
				await releaseNativeDrag()
				await releaseTouchDrag()
				scope.destroy()
				root.remove()
			}
		},
	)

	it('ends a drag with unchanged when the page replaces the held row of a model-owned list under its key', async () => {
		const { root, source, target, item, grip } = renderTouchGroup()
		document.body.append(root)
		for (const [index, row] of [...source.children, ...target.children].entries())
			row.setAttribute('data-vn-key', `row-${index}`)
		const fresh = item.cloneNode(true)
		const ends = createRecorder<readonly [VeneerDragEventMap['end']]>()
		const scope = createVeneer(root, {
			plugins: [createVeneerDragPlugin({ commit: () => true, on: { end: ends.handler } })],
		})
		try {
			await DRAG_INPUT_ACTIONS.mouse.grab(grip)
			await waitForCondition('the item is held', () => item.hasAttribute('data-vn-grabbed'))
			item.replaceWith(fresh)
			await Promise.resolve()
			expect(ends.calls.map(([{ detail }]) => detail.outcome)).toStrictEqual(['unchanged'])
			expect(root.querySelector('[data-vn-grabbed], [data-vn-insert], [data-vn-over]')).toBeNull()
		} finally {
			await releaseNativeDrag()
			scope.destroy()
			root.remove()
		}
	})

	// Proves drag-83.
	it.each(
		(['mouse', 'touch', 'pen'] as const).flatMap((input) => [
			{ input, way: 'removes', take: (item: Element) => item.remove() },
			{
				input,
				way: 'replaces',
				take: (item: Element, fresh: Node) => item.replaceWith(fresh),
			},
		]),
	)(
		'ends a $input drag one time when the page $way the held row, and then moves a row by key and by button',
		async ({ input, take }) => {
			const { root, source, target, item, grip } = renderTouchGroup()
			document.body.append(root)
			const last = requireValue(source.lastElementChild)
			const fresh = item.cloneNode(true)
			const ends = createRecorder<readonly [VeneerDragEventMap['end']]>()
			const scope = createVeneer(root, {
				plugins: [createVeneerDragPlugin({ on: { end: ends.handler } })],
			})
			try {
				await DRAG_INPUT_ACTIONS[input].grab(grip)
				await waitForCondition('the item is held', () => item.hasAttribute('data-vn-grabbed'))
				// A new place in the same list removes nothing.
				source.append(item)
				await Promise.resolve()
				expect([item.hasAttribute('data-vn-grabbed'), ends.count]).toStrictEqual([true, 0])
				await DRAG_INPUT_ACTIONS[input].hover(target)
				await waitForCondition('the drag is over the dock', () =>
					target.hasAttribute('data-vn-over'),
				)
				take(item, fresh)
				await Promise.resolve()
				expect(ends.calls.map(([{ detail }]) => detail)).toStrictEqual([
					{ anchor: item, members: [item], outcome: 'interrupted', reason: undefined },
				])
				expect(root.querySelector('[data-vn-grabbed], [data-vn-insert], [data-vn-over]')).toBeNull()
				expect(item.hasAttribute('data-vn-grabbed')).toBe(false)
				const orders = [readDragNames(source), readDragNames(target)]
				await DRAG_INPUT_ACTIONS[input].drop(target)
				await releaseNativeDrag()
				await releaseTouchDrag()
				expect([readDragNames(source), readDragNames(target), ends.count]).toStrictEqual([
					...orders,
					1,
				])
				requireValue(last.querySelector<HTMLElement>('[draggable]')).focus()
				await userEvent.keyboard('{Alt>}{ArrowUp}{/Alt}')
				expect(source.firstElementChild).toBe(last)
				await userEvent.click(requireValue(last.querySelector('[command="--next"]')))
				expect(source.children[1]).toBe(last)
				expect(ends.calls.map(([{ detail }]) => detail.outcome)).toStrictEqual([
					'interrupted',
					'moved',
					'moved',
				])
			} finally {
				await releaseNativeDrag()
				await releaseTouchDrag()
				scope.destroy()
				root.remove()
			}
		},
	)

	// Proves drag-83 for an item that leaves the page with its list.
	it.each(['mouse', 'touch', 'pen'] as const)(
		'ends a %s drag one time when the page replaces the list of the held row, and moves a row by key when that list returns',
		async (input) => {
			const { root, source, target, item, grip } = renderTouchGroup()
			document.body.append(root)
			const next = requireValue(item.nextElementSibling)
			const fresh = document.importNode(source, true)
			const ends = createRecorder<readonly [VeneerDragEventMap['end']]>()
			const scope = createVeneer(root, {
				plugins: [createVeneerDragPlugin({ on: { end: ends.handler } })],
			})
			try {
				await DRAG_INPUT_ACTIONS[input].grab(grip)
				await waitForCondition('the item is held', () => item.hasAttribute('data-vn-grabbed'))
				// A list that goes back to the page in the same task was not taken out.
				source.replaceWith(fresh)
				fresh.replaceWith(source)
				await Promise.resolve()
				expect([item.hasAttribute('data-vn-grabbed'), ends.count]).toStrictEqual([true, 0])
				await DRAG_INPUT_ACTIONS[input].hover(target)
				await waitForCondition(
					'the drag shows its place in the dock',
					() =>
						target.hasAttribute('data-vn-over') &&
						target.querySelector('[data-vn-insert]') !== null,
				)
				source.replaceWith(fresh)
				await Promise.resolve()
				expect(ends.calls.map(([{ detail }]) => detail)).toStrictEqual([
					{ anchor: item, members: [item], outcome: 'unchanged', reason: undefined },
				])
				expect(root.querySelector('[data-vn-grabbed], [data-vn-insert], [data-vn-over]')).toBeNull()
				expect(item.hasAttribute('data-vn-grabbed')).toBe(false)
				await releaseNativeDrag()
				await releaseTouchDrag()
				expect(ends.count).toBe(1)
				fresh.replaceWith(source)
				requireValue(next.querySelector<HTMLElement>('[draggable]')).focus()
				await userEvent.keyboard('{Alt>}{ArrowUp}{/Alt}')
				expect(source.firstElementChild).toBe(next)
				expect(ends.calls.map(([{ detail }]) => detail.outcome)).toStrictEqual([
					'unchanged',
					'moved',
				])
			} finally {
				await releaseNativeDrag()
				await releaseTouchDrag()
				scope.destroy()
				root.remove()
			}
		},
	)

	// Proves drag-9 where the page took the source of the native drag out of the held item.
	it('ends a mouse drag at a release outside every list after the page writes the content of the held row again, and then moves a row by key and by button', async () => {
		const { root, source, item, grip } = renderTouchGroup()
		document.body.append(root)
		const next = requireValue(item.nextElementSibling)
		const ends = createRecorder<readonly [VeneerDragEventMap['end']]>()
		const scope = createVeneer(root, {
			plugins: [createVeneerDragPlugin({ on: { end: ends.handler } })],
		})
		try {
			await startNativeDrag(grip)
			await waitForCondition('the item is held', () => item.hasAttribute('data-vn-grabbed'))
			item.replaceChildren(...Array.from(item.children, (child) => child.cloneNode(true)))
			await Promise.resolve()
			expect([grip.isConnected, item.hasAttribute('data-vn-grabbed'), ends.count]).toStrictEqual([
				false,
				true,
				0,
			])
			await moveNativeDrag(document.documentElement, { x: 500, y: 500 })
			await releaseMouse({ x: 500, y: 500 })
			await waitForCondition('the drag ends', () => ends.count > 0)
			expect(ends.calls.map(([{ detail }]) => detail)).toStrictEqual([
				{ anchor: item, members: [item], outcome: 'unchanged', reason: undefined },
			])
			expect(root.querySelector('[data-vn-grabbed], [data-vn-insert], [data-vn-over]')).toBeNull()
			requireValue(next.querySelector<HTMLElement>('[draggable]')).focus()
			await userEvent.keyboard('{Alt>}{ArrowUp}{/Alt}')
			expect(source.firstElementChild).toBe(next)
			await userEvent.click(requireValue(next.querySelector('[command="--next"]')))
			expect(source.children[1]).toBe(next)
		} finally {
			await releaseNativeDrag()
			scope.destroy()
			root.remove()
		}
	})

	it('refuses a stale source group after a real touch starts', async () => {
		const { root, source, target, grip } = renderTouchGroup()
		document.body.append(root)
		const members = Array.from(source.querySelectorAll<HTMLElement>(':scope > li'))
		const first = requireValue(members[0])
		const last = requireValue(members[2])
		const moves = createRecorder<readonly [VeneerDragEventMap['move']]>()
		const ends = createRecorder<readonly [VeneerDragEventMap['end']]>()
		const scope = createVeneer(root, {
			plugins: [
				createVeneerDragPlugin({
					selection: () => [last, first],
					on: { move: moves.handler, end: ends.handler },
				}),
			],
		})
		try {
			await startTouchDrag(grip)
			source.append(first)
			await moveTouchDrag(target, { x: 10, y: 40 })
			await sendTouch('touchEnd')
			await waitForCondition('the stale group ends', () => ends.count === 1)
			expect(moves.count).toBe(0)
			expect(ends.calls[0]?.[0].detail.outcome).toBe('interrupted')
			expect(root.querySelector('[data-vn-grabbed], [data-vn-insert], [data-vn-over]')).toBeNull()
		} finally {
			await releaseTouchDrag()
			scope.destroy()
			root.remove()
		}
	})

	it.each(['accept', 'veto', 'false', 'misrender', 'reentrant'])(
		'makes one frozen group proposal with truthful %s completion',
		async (behavior) => {
			const root = renderDragGroup(undefined, '', true)
			document.body.append(root)
			const source = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
			const target = requireValue(root.querySelector<HTMLElement>('#loading-dock'))
			const members = Array.from(source.querySelectorAll<HTMLElement>(':scope > li'))
			const first = requireValue(members[0])
			const middle = requireValue(members[1])
			const last = requireValue(members[2])
			const ends = createRecorder<readonly [VeneerDragEventMap['end']]>()
			const proposals = createRecorder<readonly [VeneerDragProposal]>()
			const reentrancy = createRecorder<readonly [number]>()
			const options = Object.freeze<VeneerDragOptions>({
				selection: () => [last, first],
				commit: (proposal) => {
					proposals.handler(proposal)
					expect(Object.isFrozen(proposal.keys)).toBe(true)
					expect(Object.isFrozen(proposal.from)).toBe(true)
					if (behavior === 'false') return false
					const reference = proposal.target.children[proposal.to] ?? null
					for (const member of [first, last]) proposal.target.insertBefore(member, reference)
					if (behavior === 'misrender') target.append(middle)
					if (behavior === 'reentrant') {
						for (const controller of controllers) controller.abort()
						reentrancy.handler(ends.count)
					}
					return true
				},
				on: {
					end: ends.handler,
					move: (event) => {
						if (behavior === 'veto') event.preventDefault()
					},
				},
			})
			const controllers: readonly VeneerDragInterface[] = [source, target].map((peer) =>
				createVeneerDrag(peer, options),
			)
			const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
			try {
				await userEvent.click(requireValue(last.querySelector('button[command="--forward"]')))
				expect(proposals.count).toBe(behavior === 'veto' ? 0 : 1)
				expect(proposals.calls[0]?.[0].from).toEqual(behavior === 'veto' ? undefined : [0, 2])
				expect(ends.count).toBe(1)
				expect(ends.calls[0]?.[0].detail.outcome).toBe(
					behavior === 'accept'
						? 'moved'
						: behavior === 'veto' || behavior === 'false'
							? 'unchanged'
							: 'interrupted',
				)
				expect(root.querySelector('[data-vn-grabbed], [data-vn-insert], [data-vn-over]')).toBeNull()
				expect(reentrancy.calls).toEqual(behavior === 'reentrant' ? [[0]] : [])
				expect(target.nextElementSibling?.textContent).toBe(
					behavior === 'accept' ? 'Moved to Loading dock, 2 items, positions 1–2 of 4' : '',
				)
			} finally {
				scope.destroy()
				for (const controller of controllers) controller.destroy()
				root.remove()
			}
		},
	)

	it.each(['mutate', 'end', 'destroy source', 'destroy target'])(
		'stops a group DOM move when a real custom element reaction requests %s',
		async (behavior) => {
			const root = renderDragGroup()
			document.body.append(root)
			const source = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
			const target = requireValue(root.querySelector<HTMLElement>('#loading-dock'))
			const members = Array.from(source.querySelectorAll<HTMLElement>(':scope > li'))
			const first = requireValue(members[0])
			const middle = requireValue(members[1])
			const last = requireValue(members[2])
			const ends = createRecorder<readonly [VeneerDragEventMap['end']]>()
			const reactions = createRecorder<readonly [number]>()
			const firstController = createVeneerDrag(source, {
				selection: () => [last, first],
				on: { end: ends.handler },
			})
			const secondController = createVeneerDrag(target)
			const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
			const reaction = document.createElement('vn-drag-reaction')
			first.append(reaction)
			reaction.addEventListener('reaction', () => {
				if (behavior === 'mutate') source.append(middle)
				else if (behavior === 'end') {
					firstController.abort()
					secondController.abort()
				} else if (behavior === 'destroy source') firstController.destroy()
				else secondController.destroy()
				reactions.handler(ends.count)
			})
			try {
				await userEvent.click(requireValue(last.querySelector('button[command="--forward"]')))
				expect(reactions.calls).toEqual([[0]])
				expect(first.parentElement).toBe(target)
				expect(last.parentElement).toBe(source)
				expect(ends.calls.map(([event]) => event.detail.outcome)).toEqual(
					behavior === 'destroy source' ? [] : ['interrupted'],
				)
				expect(root.querySelector('[data-vn-grabbed], [data-vn-insert], [data-vn-over]')).toBeNull()
				expect(target.nextElementSibling?.textContent ?? '').toBe('')
			} finally {
				scope.destroy()
				firstController.destroy()
				secondController.destroy()
				root.remove()
			}
		},
	)

	it.each(['source', 'destination'])(
		'refuses a model move when the move callback detaches its %s before commit and permits retry',
		async (host) => {
			const root = renderDragGroup(undefined, '', true)
			document.body.append(root)
			const source = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
			const target = requireValue(root.querySelector<HTMLElement>('#loading-dock'))
			const item = requireValue(source.firstElementChild)
			const detached = host === 'source' ? source : target
			const initial = readDragKeys(source)
			const proposals = createRecorder<readonly [VeneerDragProposal]>()
			const endings = createRecorder<readonly [VeneerDragEventMap['end']]>()
			const restored = new AbortController()
			const options = Object.freeze<VeneerDragOptions>({
				commit: (proposal) => {
					proposals.handler(proposal)
					proposal.target.insertBefore(item, proposal.target.children[proposal.to] ?? null)
					return true
				},
				on: { end: endings.handler },
			})
			const first = createVeneerDrag(source, options)
			const second = createVeneerDrag(target, {
				...options,
				on: {
					move: () => {
						if (!restored.signal.aborted) detached.remove()
					},
					end: endings.handler,
				},
			})
			const output = requireValue(detached.nextElementSibling)
			const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
			try {
				await userEvent.click(requireValue(item.querySelector('button[command="--forward"]')))
				expect(detached.isConnected).toBe(false)
				expect(proposals.count).toBe(0)
				expect(readDragKeys(source)).toEqual(initial)
				expect(item.parentElement).toBe(source)
				expect(endings.calls.map(([event]) => event.detail.outcome === 'moved')).toEqual([false])
				expect(Array.from(root.querySelectorAll('output'), (element) => element.value)).toEqual([
					'',
					'',
				])
				expect(root.querySelector('[data-vn-grabbed], [data-vn-insert], [data-vn-over]')).toBeNull()
				expect(item.hasAttribute('data-vn-grabbed')).toBe(false)
				root.insertBefore(detached, output)
				restored.abort()
				await userEvent.click(requireValue(item.querySelector('button[command="--forward"]')))
				expect(proposals.count).toBe(1)
				expect(item.parentElement).toBe(target)
				expect(endings.calls.map(([event]) => event.detail.outcome === 'moved')).toEqual([
					false,
					true,
				])
			} finally {
				scope.destroy()
				first.destroy()
				second.destroy()
				root.remove()
				detached.remove()
			}
		},
	)

	it.each(['source', 'destination'])(
		'refuses model success when the accepted commit detaches its %s without rolling back and permits retry',
		async (host) => {
			const root = renderDragGroup(undefined, '', true)
			document.body.append(root)
			const source = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
			const target = requireValue(root.querySelector<HTMLElement>('#loading-dock'))
			const item = requireValue(source.firstElementChild)
			const key = requireValue(item.getAttribute('data-vn-key'))
			const detached = host === 'source' ? source : target
			const initialSource = requireValue(readDragKeys(source))
			const initialTarget = requireValue(readDragKeys(target))
			const model = new Map([
				[source, [...initialSource]],
				[target, [...initialTarget]],
			])
			const proposals = createRecorder<readonly [VeneerDragProposal]>()
			const endings = createRecorder<readonly [VeneerDragEventMap['end']]>()
			const restored = new AbortController()
			const options = Object.freeze<VeneerDragOptions>({
				commit: (proposal) => {
					proposals.handler(proposal)
					requireValue(model.get(proposal.source)).splice(requireValue(proposal.from[0]), 1)
					requireValue(model.get(proposal.target)).splice(proposal.to, 0, proposal.anchor)
					proposal.target.insertBefore(item, proposal.target.children[proposal.to] ?? null)
					if (!restored.signal.aborted) detached.remove()
					return true
				},
				on: { end: endings.handler },
			})
			const first = createVeneerDrag(source, options)
			const second = createVeneerDrag(target, options)
			const output = requireValue(detached.nextElementSibling)
			const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
			try {
				await userEvent.click(requireValue(item.querySelector('button[command="--forward"]')))
				expect(detached.isConnected).toBe(false)
				expect(proposals.count).toBe(1)
				expect(model.get(source)).toEqual(initialSource.slice(1))
				expect(model.get(target)).toEqual([key, ...initialTarget])
				expect(readDragKeys(source)).toEqual(model.get(source))
				expect(readDragKeys(target)).toEqual(model.get(target))
				expect(item.parentElement).toBe(target)
				expect(endings.calls.map(([event]) => event.detail.outcome === 'moved')).toEqual([false])
				expect(Array.from(root.querySelectorAll('output'), (element) => element.value)).toEqual([
					'',
					'',
				])
				expect(root.querySelector('[data-vn-grabbed], [data-vn-insert], [data-vn-over]')).toBeNull()
				expect(item.hasAttribute('data-vn-grabbed')).toBe(false)
				root.insertBefore(detached, output)
				restored.abort()
				await userEvent.click(requireValue(item.querySelector('button[command="--backward"]')))
				expect(proposals.count).toBe(2)
				expect(readDragKeys(source)).toEqual(initialSource)
				expect(readDragKeys(target)).toEqual(initialTarget)
				expect(endings.calls.map(([event]) => event.detail.outcome === 'moved')).toEqual([
					false,
					true,
				])
			} finally {
				scope.destroy()
				first.destroy()
				second.destroy()
				root.remove()
				detached.remove()
			}
		},
	)

	it('constructs model peers before mounting and transfers connected standalone peers across routing scopes', async () => {
		const root = renderDragGroup(undefined, '', true)
		root.remove()
		const source = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
		const target = requireValue(root.querySelector<HTMLElement>('#loading-dock'))
		const item = requireValue(source.firstElementChild)
		const proposals = createRecorder<readonly [VeneerDragProposal]>()
		const endings = createRecorder<readonly [VeneerDragEventMap['end']]>()
		const options = Object.freeze<VeneerDragOptions>({
			commit: (proposal) => {
				proposals.handler(proposal)
				proposal.target.insertBefore(item, proposal.target.children[proposal.to] ?? null)
				return true
			},
			on: { end: endings.handler },
		})
		const first = createVeneerDrag(source, options)
		const second = createVeneerDrag(target, options)
		const connected = [source.isConnected, target.isConnected]
		document.body.append(root)
		const outer = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
		const inner = createVeneer(target, { plugins: [createVeneerDragPlugin()] })
		try {
			expect(connected).toEqual([false, false])
			expect(first.destroyed).toBe(false)
			expect(second.destroyed).toBe(false)
			await userEvent.click(requireValue(item.querySelector('button[command="--forward"]')))
			expect(proposals.count).toBe(1)
			expect(item.parentElement).toBe(target)
			await userEvent.click(requireValue(item.querySelector('button[command="--backward"]')))
			expect(proposals.count).toBe(2)
			expect(item.parentElement).toBe(source)
			expect(endings.calls.map(([event]) => event.detail.outcome === 'moved')).toEqual([true, true])
			inner.destroy()
			outer.destroy()
			expect(first.destroyed).toBe(false)
			expect(second.destroyed).toBe(false)
		} finally {
			inner.destroy()
			outer.destroy()
			first.destroy()
			second.destroy()
			root.remove()
		}
	})

	it('commits model-owned keyboard and command moves once and verifies the keyed projection', async () => {
		const root = renderDragGroup(undefined, '', true)
		document.body.append(root)
		const source = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
		const target = requireValue(root.querySelector<HTMLElement>('#loading-dock'))
		const item = requireValue(source.firstElementChild)
		const grip = requireValue(item.querySelector<HTMLElement>('[draggable]'))
		const key = requireValue(item.getAttribute('data-vn-key'))
		const model = new Map([
			[source, [...requireValue(readDragKeys(source))]],
			[target, [...requireValue(readDragKeys(target))]],
		])
		const proposals = createRecorder<readonly [VeneerDragProposal]>()
		const endings = createRecorder<readonly [VeneerDragEventMap['end']]>()
		const scope = createVeneer(root, {
			plugins: [
				createVeneerDragPlugin({
					commit: (proposal) => {
						proposals.handler(proposal)
						const from = requireValue(model.get(proposal.source))
						const to = requireValue(model.get(proposal.target))
						from.splice(requireValue(proposal.from[0]), 1)
						to.splice(proposal.to, 0, proposal.anchor)
						const moving = requireValue(
							Array.from(proposal.source.children).find(
								(child) => child.getAttribute('data-vn-key') === proposal.anchor,
							),
						)
						const before = Array.from(proposal.target.children).find(
							(child) => child.getAttribute('data-vn-key') === proposal.before,
						)
						proposal.target.insertBefore(moving, before ?? null)
						return true
					},
					on: { end: endings.handler },
				}),
			],
		})
		try {
			await userEvent.click(grip)
			await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}')
			expect(proposals.count).toBe(1)
			expect(proposals.calls[0]?.[0]).toMatchObject({
				anchor: key,
				keys: [key],
				source,
				target: source,
				before: source.lastElementChild?.getAttribute('data-vn-key'),
				from: [0],
				to: 1,
				by: 'keyboard',
			})
			expect(Object.isFrozen(proposals.calls[0]?.[0])).toBe(true)
			expect(readDragKeys(source)).toEqual(model.get(source))
			expect(document.activeElement).toBe(grip)
			await userEvent.click(requireValue(item.querySelector('button[command="--forward"]')))
			expect(proposals.count).toBe(2)
			expect(proposals.calls[1]?.[0]).toMatchObject({
				anchor: key,
				keys: [key],
				source,
				target,
				before: target.lastElementChild?.getAttribute('data-vn-key'),
				from: [1],
				to: 1,
				by: 'command',
			})
			expect(readDragKeys(source)).toEqual(model.get(source))
			expect(readDragKeys(target)).toEqual(model.get(target))
			expect(target.children[1]).toBe(item)
			expect(endings.calls.map(([event]) => event.detail.outcome === 'moved')).toEqual([true, true])
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	it('refuses a model-owned move when vetoed, rejected, or not rendered and permits retry', async () => {
		const root = renderDragGroup(undefined, '', true)
		document.body.append(root)
		const source = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
		const item = requireValue(source.firstElementChild)
		const grip = requireValue(item.querySelector<HTMLElement>('[draggable]'))
		const initial = readDragKeys(source)
		const lifted = new AbortController()
		const accepting = new AbortController()
		const rendering = new AbortController()
		const proposals = createRecorder<readonly [VeneerDragProposal]>()
		const endings = createRecorder<readonly [VeneerDragEventMap['end']]>()
		const scope = createVeneer(root, {
			plugins: [
				createVeneerDragPlugin({
					commit: (proposal) => {
						proposals.handler(proposal)
						if (rendering.signal.aborted)
							proposal.target.insertBefore(
								item,
								Array.from(proposal.target.children).filter((child) => child !== item)[
									proposal.to
								] ?? null,
							)
						return accepting.signal.aborted
					},
					on: {
						move: (event) => {
							if (!lifted.signal.aborted) event.preventDefault()
						},
						end: endings.handler,
					},
				}),
			],
		})
		try {
			await userEvent.click(grip)
			await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}')
			expect(proposals.count).toBe(0)
			lifted.abort()
			await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}')
			expect(proposals.count).toBe(1)
			accepting.abort()
			await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}')
			expect(proposals.count).toBe(2)
			expect(readDragKeys(source)).toEqual(initial)
			expect(endings.calls.map(([event]) => event.detail.outcome === 'moved')).toEqual([
				false,
				false,
				false,
			])
			rendering.abort()
			await userEvent.click(requireValue(item.querySelector('button[command="--next"]')))
			expect(endings.calls.at(-1)?.[0].detail.outcome === 'moved').toBe(true)
			expect(source.children[1]).toBe(item)
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	it('refuses model-owned key drift and duplicate keys before invoking the commit callback', async () => {
		const root = renderDragGroup(undefined, '', true)
		document.body.append(root)
		const source = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
		const first = requireValue(source.firstElementChild)
		const second = requireValue(first.nextElementSibling)
		const grip = requireValue(first.querySelector<HTMLElement>('[draggable]'))
		const original = requireValue(first.getAttribute('data-vn-key'))
		const proposals = createRecorder<readonly [VeneerDragProposal]>()
		const changing = new AbortController()
		const scope = createVeneer(root, {
			plugins: [
				createVeneerDragPlugin({
					commit: (proposal) => {
						proposals.handler(proposal)
						return true
					},
					on: {
						move: () => {
							if (changing.signal.aborted) first.setAttribute('data-vn-key', 'changed')
						},
					},
				}),
			],
		})
		try {
			await userEvent.click(grip)
			first.removeAttribute('data-vn-key')
			await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}')
			expect(proposals.count).toBe(0)
			first.setAttribute('data-vn-key', requireValue(second.getAttribute('data-vn-key')))
			await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}')
			expect(proposals.count).toBe(0)
			first.setAttribute('data-vn-key', original)
			changing.abort()
			await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}')
			expect(proposals.count).toBe(0)
			expect(source.firstElementChild).toBe(first)
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	it('keeps grouped drag peers inside the nearest live scope including an inert nested scope', async () => {
		const root = renderDragGroup()
		document.body.append(root)
		const source = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
		const target = requireValue(root.querySelector<HTMLElement>('#loading-dock'))
		const item = requireValue(source.firstElementChild)
		const grip = requireValue(item.querySelector<HTMLElement>('[draggable]'))
		const nested = createVeneer(target, { plugins: [] })
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
		try {
			await userEvent.click(grip)
			await userEvent.keyboard('{Alt>}{ArrowRight}{/Alt}')
			expect(item.parentElement).toBe(source)
			expect(root.querySelectorAll('output')).toHaveLength(1)
			nested.destroy()
			await userEvent.keyboard('{Alt>}{ArrowRight}{/Alt}')
			expect(item.parentElement).toBe(target)
		} finally {
			scope.destroy()
			nested.destroy()
			root.remove()
		}
	})

	it('contains a throwing model commit, releases the session and permits a later accepted move', async () => {
		const root = renderDragGroup(undefined, '', true)
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
		const item = requireValue(host.firstElementChild)
		const grip = requireValue(item.querySelector<HTMLElement>('[draggable]'))
		const failure = new Error('The application commit failed')
		const errors = createRecorder<readonly [unknown]>()
		const endings = createRecorder<readonly [VeneerDragEventMap['end']]>()
		const stop = recordWindowErrors(window, (event) => errors.handler(event.error))
		const accepting = new AbortController()
		const destroying = new AbortController()
		const scope = createVeneer(root, {
			plugins: [
				createVeneerDragPlugin({
					commit: (proposal) => {
						if (!accepting.signal.aborted) throw failure
						proposal.target.insertBefore(
							item,
							Array.from(proposal.target.children).filter((child) => child !== item)[proposal.to] ??
								null,
						)
						if (destroying.signal.aborted) scope.destroy()
						return true
					},
					on: { end: endings.handler },
				}),
			],
		})
		try {
			await userEvent.click(grip)
			await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}')
			expect(errors.calls).toEqual([[failure]])
			expect(host.firstElementChild).toBe(item)
			expect(endings.calls.map(([event]) => event.detail.outcome === 'moved')).toEqual([false])
			accepting.abort()
			await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}')
			expect(host.children[1]).toBe(item)
			expect(endings.calls.map(([event]) => event.detail.outcome === 'moved')).toEqual([
				false,
				true,
			])
			destroying.abort()
			await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}')
			expect(scope.destroyed).toBe(true)
			expect(root.querySelectorAll('output')).toHaveLength(0)
			expect(root.querySelector('[data-vn-grabbed], [data-vn-insert], [data-vn-over]')).toBeNull()
			expect(endings.calls.map(([event]) => event.detail.outcome === 'moved')).toEqual([
				false,
				true,
			])
		} finally {
			scope.destroy()
			stop()
			root.remove()
		}
	})

	it('refuses model transfers into a differently owned peer and duplicate cross-list keys', async () => {
		const root = renderDragGroup(undefined, '', true)
		document.body.append(root)
		const source = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
		const target = requireValue(root.querySelector<HTMLElement>('#loading-dock'))
		const item = requireValue(source.firstElementChild)
		const grip = requireValue(item.querySelector<HTMLElement>('[draggable]'))
		const proposals = createRecorder<readonly [VeneerDragProposal]>()
		const scope = createVeneer(root, {
			plugins: [
				createVeneerDragPlugin({
					commit: (proposal) => {
						proposals.handler(proposal)
						return true
					},
				}),
			],
		})
		const teardown = createTeardown()
		const unowned = createVeneerDrag(target)
		teardown.add(() => unowned.destroy())
		try {
			requireValue(target.firstElementChild).setAttribute(
				'data-vn-key',
				requireValue(item.getAttribute('data-vn-key')),
			)
			await userEvent.click(grip)
			await userEvent.keyboard('{Alt>}{ArrowRight}{/Alt}')
			expect(proposals.count).toBe(0)
			unowned.destroy()
			const duplicate = createVeneerDrag(target)
			teardown.add(() => duplicate.destroy())
			await userEvent.keyboard('{Alt>}{ArrowRight}{/Alt}')
			expect(proposals.count).toBe(0)
			expect(item.parentElement).toBe(source)
			duplicate.destroy()
			const foreign = createVeneerDrag(target, { commit: () => true })
			teardown.add(() => foreign.destroy())
			await userEvent.keyboard('{Alt>}{ArrowRight}{/Alt}')
			expect(proposals.count).toBe(0)
			expect(item.parentElement).toBe(source)
		} finally {
			await teardown.destroy()
			scope.destroy()
			root.remove()
		}
	})

	it('moves an item into a group host by touch with the native event contract', async () => {
		const { root, source, target, item, grip } = renderTouchGroup()
		document.body.append(root)
		const events = createRecorder<readonly [Event]>()
		const pointers = createRecorder<readonly [PointerEvent]>()
		for (const name of Object.values(VENEER_DRAG_EVENTS))
			root.addEventListener(name, events.handler)
		root.addEventListener('pointerdown', pointers.handler)
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
		try {
			await startTouchDrag(grip)
			await moveTouchDrag(target, { x: 120, y: 30 })
			await sendTouch('touchEnd')
			await waitForCondition('the source ends the crossing', () =>
				events.calls.some(([event]) => event.type === VENEER_DRAG_EVENTS.end),
			)
			expect(item.parentElement).toBe(target)
			expect(readDragNames(source)).toEqual(['Trail boots', 'Gift wrap'])
			expect(readDragNames(target)).toEqual(['Garden hose', 'Desk lamp', 'Book bundle'])
			expect(events.calls.map(([event]) => [event.type, event.target])).toEqual([
				[VENEER_DRAG_EVENTS.start, source],
				[VENEER_DRAG_EVENTS.move, target],
				[VENEER_DRAG_EVENTS.end, source],
			])
			expect(events.calls[1]?.[0]).toMatchObject({
				detail: { anchor: item, members: [item], source, from: [0], to: 1, by: 'pointer' },
			})
			expect(events.calls[2]?.[0]).toMatchObject({
				detail: { anchor: item, members: [item], outcome: 'moved', reason: undefined },
			})
			await expect
				.poll(() => target.nextElementSibling?.textContent)
				.toBe('Moved to Loading dock, position 2 of 3')
			expect(source.hasPointerCapture(requireValue(pointers.calls[0])[0].pointerId)).toBe(false)
			expect(root.querySelector('[data-vn-grabbed], [data-vn-insert], [data-vn-over]')).toBeNull()
		} finally {
			await releaseTouchDrag()
			scope.destroy()
			root.remove()
		}
	})

	it('moves the over state and insert edge to the group host under the touch and clears the host it left', async () => {
		const { root, source, target, grip } = renderTouchGroup()
		document.body.append(root)
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
		try {
			await startTouchDrag(grip)
			await moveTouchDrag(source, { x: 120, y: 110 })
			expect(Array.from(root.querySelectorAll('[data-vn-over]'))).toEqual([source])
			expect(source.lastElementChild?.getAttribute('data-vn-insert')).toBe('bottom')
			await moveTouchDrag(target, { x: 120, y: 30 })
			expect(Array.from(root.querySelectorAll('[data-vn-over]'))).toEqual([target])
			expect(source.querySelector('[data-vn-insert]')).toBeNull()
			expect(target.lastElementChild?.getAttribute('data-vn-insert')).toBe('top')
			await moveTouchDrag(source, { x: 120, y: 110 })
			expect(Array.from(root.querySelectorAll('[data-vn-over]'))).toEqual([source])
			expect(target.querySelector('[data-vn-insert]')).toBeNull()
			expect(source.lastElementChild?.getAttribute('data-vn-insert')).toBe('bottom')
		} finally {
			await releaseTouchDrag()
			scope.destroy()
			root.remove()
		}
	})

	it('drops by touch into an empty group host and names the target in the announcement', async () => {
		const { root, source, target, item, grip } = renderTouchGroup()
		target.replaceChildren()
		document.body.append(root)
		const moves = createRecorder<readonly [Event]>()
		root.addEventListener(VENEER_DRAG_EVENTS.move, moves.handler)
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
		try {
			await startTouchDrag(grip)
			await moveTouchDrag(target, { x: 120, y: 30 })
			expect(target.hasAttribute('data-vn-over')).toBe(true)
			expect(root.querySelector('[data-vn-insert]')).toBeNull()
			await sendTouch('touchEnd')
			expect(item.parentElement).toBe(target)
			expect(moves.calls[0]?.[0]).toMatchObject({
				target,
				detail: { anchor: item, members: [item], source, from: [0], to: 0, by: 'pointer' },
			})
			await expect
				.poll(() => target.nextElementSibling?.textContent)
				.toBe('Moved to Loading dock, position 1 of 1')
			expect(root.querySelector('[data-vn-grabbed], [data-vn-insert], [data-vn-over]')).toBeNull()
		} finally {
			await releaseTouchDrag()
			scope.destroy()
			root.remove()
		}
	})

	it.each(DRAG_CROSS_ENDS)(
		'ends a touch crossing by %s and clears the target host',
		async (ending) => {
			const { root, source, target, item, grip } = renderTouchGroup()
			document.body.append(root)
			const ends = createRecorder<readonly [Event]>()
			const pointers = createRecorder<readonly [PointerEvent]>()
			root.addEventListener(VENEER_DRAG_EVENTS.end, ends.handler)
			root.addEventListener('pointerdown', pointers.handler)
			const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
			const drag = createVeneerDrag(source)
			try {
				await startTouchDrag(grip)
				await moveTouchDrag(target, { x: 120, y: 30 })
				expect(target.hasAttribute('data-vn-over')).toBe(true)
				expect(target.querySelector('[data-vn-insert]')).not.toBeNull()
				const pointer = requireValue(pointers.calls[0])[0].pointerId
				await DRAG_CROSS_ACTIONS[ending]({ drag, source, target, pointer })
				await waitForCondition(
					'the list lets go of the finger',
					() => !source.hasPointerCapture(pointer),
				)
				expect(item.parentElement).toBe(source)
				expect(root.querySelector('[data-vn-grabbed], [data-vn-insert], [data-vn-over]')).toBeNull()
				expect(ends.calls.map(([event]) => event.target)).toEqual(
					ending === 'destroy' ? [] : [source],
				)
				expect(
					ends.calls.map(([event]) => (event instanceof CustomEvent ? event.detail : undefined)),
				).toEqual(
					ending === 'destroy'
						? []
						: [{ anchor: item, members: [item], outcome: 'unchanged', reason: undefined }],
				)
			} finally {
				await releaseTouchDrag()
				drag.destroy()
				scope.destroy()
				root.remove()
			}
		},
	)

	it('leaves both hosts unchanged when the target prevents a touch move and ends on the source', async () => {
		const { root, source, target, item, grip } = renderTouchGroup()
		document.body.append(root)
		const events = createRecorder<readonly [Event]>()
		const children = [...source.children, ...target.children]
		target.addEventListener(VENEER_DRAG_EVENTS.move, (event) => event.preventDefault())
		root.addEventListener(VENEER_DRAG_EVENTS.move, events.handler)
		root.addEventListener(VENEER_DRAG_EVENTS.end, events.handler)
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
		try {
			await startTouchDrag(grip)
			await moveTouchDrag(target, { x: 120, y: 30 })
			await sendTouch('touchEnd')
			expect(events.calls).toEqual([
				[
					expect.objectContaining({
						type: VENEER_DRAG_EVENTS.move,
						target,
						defaultPrevented: true,
					}),
				],
				[
					expect.objectContaining({
						type: VENEER_DRAG_EVENTS.end,
						target: source,
						detail: { anchor: item, members: [item], outcome: 'unchanged', reason: undefined },
					}),
				],
			])
			expect([...source.children, ...target.children]).toEqual(children)
			expect(root.querySelector('[data-vn-grabbed], [data-vn-insert], [data-vn-over]')).toBeNull()
		} finally {
			await releaseTouchDrag()
			scope.destroy()
			root.remove()
		}
	})

	it('scrolls the group host under the touch on each move in its edge zone', async () => {
		const { root, source, target, grip } = renderTouchGroup()
		target.style.cssText += ';min-height:0;max-height:50px;overflow:auto'
		document.body.append(root)
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
		try {
			expect(target.scrollHeight).toBeGreaterThan(target.clientHeight)
			const pageTop = scrollY
			await startTouchDrag(grip)
			await moveTouchDrag(target, { x: 120, y: 46 })
			expect(target.scrollTop).toBeGreaterThan(0)
			const stepped = target.scrollTop
			await moveTouchDrag(target, { x: 120, y: 47 })
			expect(target.scrollTop).toBeGreaterThan(stepped)
			expect(source.scrollTop).toBe(0)
			expect(scrollY).toBe(pageTop)
		} finally {
			await releaseTouchDrag()
			scope.destroy()
			root.remove()
		}
	})

	it('scrolls the page outside every host while a scrollable source column keeps still', async () => {
		const { root, source, grip } = renderTouchGroup()
		source.style.cssText += ';min-height:0;max-height:90px;overflow:auto'
		root.style.height = '200vh'
		document.body.append(root)
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
		try {
			scrollTo({ top: 0, behavior: 'instant' })
			expect(source.scrollHeight).toBeGreaterThan(source.clientHeight)
			await startTouchDrag(grip)
			const before = source.scrollTop
			const point = { x: innerWidth - 10, y: innerHeight - 4 }
			expect(document.elementFromPoint(point.x, point.y)?.closest('[data-vn-drag]')).toBeNull()
			await moveTouchDrag(source, {
				x: point.x - source.getBoundingClientRect().left,
				y: point.y - source.getBoundingClientRect().top,
			})
			expect(scrollY).toBeGreaterThan(0)
			expect(source.scrollTop).toBe(before)
			const held = scrollY
			await waitForDelay(100)
			expect(scrollY).toBe(held)
		} finally {
			await releaseTouchDrag()
			scope.destroy()
			root.remove()
			scrollTo({ top: 0, behavior: 'instant' })
		}
	})

	it('moves an item into another group host by pen and prevents a competing native dragstart', async () => {
		const { root, source, target, item, grip } = renderTouchGroup()
		document.body.append(root)
		const events = createRecorder<readonly [Event]>()
		const natives = createRecorder<readonly [DragEvent]>()
		const pointers = createRecorder<readonly [PointerEvent]>()
		for (const name of Object.values(VENEER_DRAG_EVENTS))
			root.addEventListener(name, events.handler)
		root.addEventListener('dragstart', natives.handler)
		root.addEventListener('pointerdown', pointers.handler)
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
		try {
			await sendPen('mousePressed', grip, { x: 10, y: 10 })
			// Chromium can deliver pen pointers without a native dragstart; exercise the collision explicitly.
			const native = createDragEvent('dragstart')
			grip.dispatchEvent(native)
			expect(native.defaultPrevented).toBe(true)
			for (const step of [4, 10, VENEER_DRAG_SLOP + 1])
				await sendPen('mouseMoved', grip, { x: 10, y: 10 + step })
			await sendPen('mouseMoved', target, { x: 120, y: 30 })
			await sendPen('mouseReleased', target, { x: 120, y: 30 })
			expect(item.parentElement).toBe(target)
			expect(readDragNames(source)).toEqual(['Trail boots', 'Gift wrap'])
			expect(readDragNames(target)).toEqual(['Garden hose', 'Desk lamp', 'Book bundle'])
			expect(events.calls.map(([event]) => [event.type, event.target])).toEqual([
				[VENEER_DRAG_EVENTS.start, source],
				[VENEER_DRAG_EVENTS.move, target],
				[VENEER_DRAG_EVENTS.end, source],
			])
			expect(events.calls[1]?.[0]).toMatchObject({
				detail: { anchor: item, members: [item], source, from: [0], to: 1, by: 'pointer' },
			})
			expect(events.calls[2]?.[0]).toMatchObject({
				detail: { anchor: item, members: [item], outcome: 'moved', reason: undefined },
			})
			expect(target.nextElementSibling?.textContent).toBe('Moved to Loading dock, position 2 of 3')
			expect(natives.count).toBeGreaterThan(0)
			expect(natives.calls.every(([event]) => event.defaultPrevented)).toBe(true)
			expect(source.hasPointerCapture(requireValue(pointers.calls[0])[0].pointerId)).toBe(false)
			expect(root.querySelector('[data-vn-grabbed], [data-vn-insert], [data-vn-over]')).toBeNull()
		} finally {
			await releaseNativeDrag()
			scope.destroy()
			root.remove()
		}
	})

	it('keeps a touch crossing and the target over state through an unrelated native drop', async () => {
		const { root, target, item, grip } = renderTouchGroup()
		document.body.append(root)
		const outside = document.createElement('div')
		root.append(outside)
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
		try {
			await startTouchDrag(grip)
			await moveTouchDrag(target, { x: 120, y: 30 })
			expect(target.hasAttribute('data-vn-over')).toBe(true)
			const adjacent = requireValue(target.querySelector('[data-vn-insert]'))
			outside.dispatchEvent(createDragEvent('drop'))
			expect(target.hasAttribute('data-vn-over')).toBe(true)
			expect(adjacent.getAttribute('data-vn-insert')).toBe('top')
			outside.dispatchEvent(createDragEvent('dragend'))
			expect(target.hasAttribute('data-vn-over')).toBe(true)
			expect(adjacent.getAttribute('data-vn-insert')).toBe('top')
			await sendTouch('touchEnd')
			expect(item.parentElement).toBe(target)
			expect(root.querySelector('[data-vn-grabbed], [data-vn-insert], [data-vn-over]')).toBeNull()
		} finally {
			await releaseTouchDrag()
			scope.destroy()
			root.remove()
		}
	})

	it('refuses a touch press that lands while another touch is down and a pen press with a non-zero button', async () => {
		const root = renderTouchList()
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-drag]'))
		const grip = requireValue(host.querySelector('button'))
		const beside = requireValue(root.querySelector('p'))
		const starts = createRecorder<readonly [Event]>()
		const pointers = createRecorder<readonly [PointerEvent]>()
		root.addEventListener(VENEER_DRAG_EVENTS.start, starts.handler)
		root.addEventListener('pointerdown', pointers.handler)
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
		try {
			await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 2 })
			const outside = { ...readProtocolPoint(beside, { x: 20, y: 20 }), id: 1 }
			await sendProtocol('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [outside] })
			await sendProtocol('Input.dispatchTouchEvent', {
				type: 'touchStart',
				touchPoints: [outside, { ...readProtocolPoint(grip, { x: 20, y: 20 }), id: 2 }],
			})
			await sendProtocol('Input.dispatchTouchEvent', {
				type: 'touchMove',
				touchPoints: [
					outside,
					{ ...readProtocolPoint(grip, { x: 20, y: 20 + VENEER_DRAG_SLOP + 1 }), id: 2 },
				],
			})
			await waitForCondition('the second touch reaches the grip', () =>
				pointers.calls.some(([event]) => event.target === grip),
			)
			const press = requireValue(pointers.calls.find(([event]) => event.target === grip))[0]
			expect(press.isPrimary).toBe(false)
			expect(host.hasPointerCapture(press.pointerId)).toBe(false)
			await sendTouch('touchEnd')
			expect(starts.count).toBe(0)
			expect(root.querySelector('[data-vn-grabbed]')).toBeNull()
			expect(readDragNames(host)).toEqual(DRAG_TOUCH_ITEMS)
			const before = await readDragListeners(host)
			const pen = createPointerEvent('pointerdown', {
				pointerType: 'pen',
				pointerId: 9,
				isPrimary: true,
				button: 5,
			})
			grip.dispatchEvent(pen)
			expect(await readDragListeners(host)).toEqual(before)
			grip.dispatchEvent(
				createPointerEvent('pointermove', { pointerType: 'pen', pointerId: 9, clientY: 40 }),
			)
			expect(starts.count).toBe(0)
			expect(root.querySelector('[data-vn-grabbed]')).toBeNull()
			expect(host.hasPointerCapture(pen.pointerId)).toBe(false)
			expect(readDragNames(host)).toEqual(DRAG_TOUCH_ITEMS)
		} finally {
			await releaseTouchDrag()
			scope.destroy()
			root.remove()
		}
	})

	it('refuses an external file drag over the host while a touch session holds an item', async () => {
		const root = renderTouchList()
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-drag]'))
		const first = requireValue(host.firstElementChild)
		const third = requireValue(host.children[2])
		const grip = requireValue(first.querySelector('button'))
		const pointers = createRecorder<readonly [PointerEvent]>()
		const events = createRecorder<readonly [Event]>()
		root.addEventListener('pointerdown', pointers.handler)
		root.addEventListener(VENEER_DRAG_EVENTS.move, events.handler)
		root.addEventListener(VENEER_DRAG_EVENTS.end, events.handler)
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
		try {
			await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 })
			await sendTouch('touchStart', grip)
			await sendTouch('touchMove', grip, { x: 20, y: 20 + VENEER_DRAG_SLOP + 1 })
			await waitForCondition('the touch session starts', () =>
				first.hasAttribute('data-vn-grabbed'),
			)
			const transfer = new DataTransfer()
			transfer.items.add(new File(['parcel'], 'parcel.txt'))
			const box = third.getBoundingClientRect()
			const enter = createDragEvent('dragenter', {
				dataTransfer: transfer,
				clientX: box.left + 120,
				clientY: box.bottom - 4,
			})
			const over = createDragEvent('dragover', {
				dataTransfer: transfer,
				clientX: box.left + 120,
				clientY: box.bottom - 4,
			})
			third.dispatchEvent(enter)
			third.dispatchEvent(over)
			expect.soft(over.defaultPrevented).toBe(false)
			expect.soft(root.querySelector('[data-vn-insert]')).toBeNull()
			expect(events.count).toBe(0)
			expect(host.hasPointerCapture(requireValue(pointers.calls[0])[0].pointerId)).toBe(true)
			third.dispatchEvent(
				createDragEvent('drop', {
					dataTransfer: transfer,
					clientX: box.left + 120,
					clientY: box.bottom - 4,
				}),
			)
			expect.soft(events.count).toBe(0)
			expect.soft(first.hasAttribute('data-vn-grabbed')).toBe(true)
			expect.soft(readDragNames(host)).toEqual(DRAG_TOUCH_ITEMS)
			expect.soft(host.hasPointerCapture(requireValue(pointers.calls[0])[0].pointerId)).toBe(true)
			third.dispatchEvent(createDragEvent('dragend', { dataTransfer: transfer }))
			expect.soft(events.count).toBe(0)
			expect.soft(first.hasAttribute('data-vn-grabbed')).toBe(true)
			expect.soft(host.hasPointerCapture(requireValue(pointers.calls[0])[0].pointerId)).toBe(true)
			await sendTouch('touchEnd')
			await waitForCondition('the finger release ends the session', () => events.count === 1)
			expect(events.calls[0]?.[0]).toMatchObject({
				type: VENEER_DRAG_EVENTS.end,
				detail: { outcome: 'unchanged' },
			})
			expect(first.hasAttribute('data-vn-grabbed')).toBe(false)
			expect(host.hasPointerCapture(requireValue(pointers.calls[0])[0].pointerId)).toBe(false)
		} finally {
			await releaseTouchDrag()
			scope.destroy()
			root.remove()
		}
	})

	it.each(
		DRAG_SCROLL_CASES.map(({ title, layout }) => [title.replace(/^scrolls /, ''), layout] as const),
	)('scrolls %s', async (_title, layout) => {
		const root = renderTouchList()
		const htmlStyle = document.documentElement.style.cssText
		const bodyStyle = document.body.style.cssText
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-drag]'))
		const first = requireValue(host.firstElementChild)
		const grip = requireValue(first.querySelector('button'))
		requireValue(DRAG_SCROLL_LAYOUTS.get(layout))(host)
		const target =
			layout === 'host'
				? host
				: layout === 'body'
					? document.body
					: requireValue(document.scrollingElement)
		const motions = createRecorder<readonly [PointerEvent]>()
		root.addEventListener('pointermove', motions.handler)
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
		try {
			scrollTo({ top: 0, behavior: 'instant' })
			expect(target.scrollHeight).toBeGreaterThan(target.clientHeight)
			await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 })
			await sendTouch('touchStart', grip)
			await sendTouch('touchMove', grip, { x: 20, y: 20 + VENEER_DRAG_SLOP + 1 })
			await waitForCondition('the touch session starts', () =>
				first.hasAttribute('data-vn-grabbed'),
			)
			for (const inset of [4, 3]) {
				const box = host.getBoundingClientRect()
				const before = motions.count
				await sendTouch('touchMove', host, { x: 120, y: innerHeight - inset - box.top })
				await waitForCondition('the edge-zone move reaches the page', () => motions.count > before)
			}
			await waitForCondition('the edge-zone move scrolls the target', () => target.scrollTop > 0)
			const stepped = target.scrollTop
			const before = motions.count
			await sendTouch('touchMove', host, {
				x: 120,
				y: innerHeight - 2 - host.getBoundingClientRect().top,
			})
			await waitForCondition(
				'the final edge-zone move reaches the page',
				() => motions.count > before,
			)
			await waitForCondition('the next move scrolls further', () => target.scrollTop > stepped)
			const held = target.scrollTop
			await waitForDelay(100)
			expect(target.scrollTop).toBe(held)
			await sendTouch('touchEnd')
		} finally {
			await releaseTouchDrag()
			scope.destroy()
			root.remove()
			document.documentElement.style.cssText = htmlStyle
			document.body.style.cssText = bodyStyle
			scrollTo({ top: 0, behavior: 'instant' })
		}
	})

	it('refuses aria-disabled pointer and keyboard grabs and retains the item as a slot neighbor', async () => {
		const root = render(
			'<div data-vn-drag><div aria-disabled="true" class="disabled" style="height:60px"><button draggable="true">First grip</button></div><div draggable="true" tabindex="0" style="height:60px">Second</div></div>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-drag]'))
		const first = requireValue(host.querySelector<HTMLElement>('[aria-disabled]'))
		const handle = requireValue(first.querySelector('button'))
		const second = requireValue(host.querySelector<HTMLElement>(':scope > [draggable]'))
		const starts = createRecorder<readonly [VeneerDragEventMap['start']]>()
		const moves = createRecorder<readonly [VeneerDragEventMap['move']]>()
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
		const drag = createVeneerDrag(host, { on: { start: starts.handler, move: moves.handler } })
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
				anchor: second,
				members: [second],
				source: host,
				from: [1],
				to: 0,
				by: 'pointer',
			})
			first.removeAttribute('aria-disabled')
			await userEvent.dragAndDrop(handle, second, { targetPosition: { x: 10, y: 5 } })
			expect(host.firstElementChild).toBe(first)
			await userEvent.click(handle)
			await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}')
			expect(host.lastElementChild).toBe(first)
			expect(document.activeElement).toBe(handle)
			expect(host.nextElementSibling?.matches('output')).toBe(true)
			expect(host.nextElementSibling?.textContent).toBe('Moved to position 2 of 2')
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
			const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
			try {
				await startNativeDrag(first)
				await moveNativeDrag(second, { x: 80 * x, y: 80 * y })
				await waitForCondition('native drag writes a physical edge', () =>
					second.hasAttribute('data-vn-insert'),
				)
				expect(second.getAttribute('data-vn-insert')).toBe(
					key === 'ArrowLeft' ? 'left' : key === 'ArrowUp' ? 'top' : 'bottom',
				)
				await sendProtocol('Input.dispatchMouseEvent', {
					type: 'mouseReleased',
					...readProtocolPoint(second, { x: 80 * x, y: 80 * y }),
					button: 'left',
					buttons: 0,
					clickCount: 1,
				})
				expect(host.lastElementChild).toBe(first)
			} finally {
				await releaseNativeDrag()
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
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
		try {
			await startNativeDrag(first)
			await moveNativeDrag(second, { x: 60, y: 40 })
			await waitForCondition(
				'row drag writes the right edge',
				() => second.getAttribute('data-vn-insert') === 'right',
			)
			host.style.flexDirection = 'column-reverse'
			await moveNativeDrag(second, { x: 40, y: 20 })
			expect(second.getAttribute('data-vn-insert')).toBe('top')
			await sendProtocol('Input.dispatchMouseEvent', {
				type: 'mouseReleased',
				...readProtocolPoint(second, { x: 40, y: 20 }),
				button: 'left',
				buttons: 0,
				clickCount: 1,
			})
			expect(host.lastElementChild).toBe(first)
		} finally {
			await releaseNativeDrag()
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
		const moves = createRecorder<readonly [VeneerDragEventMap['move']]>()
		const ends = createRecorder<readonly [VeneerDragEventMap['end']]>()
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
		const drag = createVeneerDrag(host, { on: { move: moves.handler, end: ends.handler } })
		const third = document.createElement('li')
		third.textContent = 'Third'
		third.style.padding = '20px'
		host.append(third)
		try {
			await userEvent.click(second)
			await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}')
			expect(host.lastElementChild).toBe(second)
			expect(moves.calls[0]?.[0].detail).toEqual({
				anchor: second,
				members: [second],
				source: host,
				from: [1],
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
				anchor: second,
				members: [second],
				source: host,
				from: [1],
				to: 2,
				by: 'pointer',
			})
			expect(ends.calls[0]?.[0].detail).toEqual({
				anchor: second,
				members: [second],
				outcome: 'moved',
				reason: undefined,
			})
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
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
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
		const ends = createRecorder<readonly [VeneerDragEventMap['end']]>()
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
		const drag = createVeneerDrag(host, { on: { end: ends.handler } })
		host.addEventListener(
			VENEER_DRAG_EVENTS.move,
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
			expect(ends.calls[0]?.[0].detail).toEqual({
				anchor: first,
				members: [first],
				outcome: 'moved',
				reason: undefined,
			})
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
			const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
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
		const starts = createRecorder<readonly [VeneerDragEventMap['start']]>()
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
		const drag = createVeneerDrag(host, { on: { start: starts.handler } })
		try {
			expect(first).not.toBe(second)
			first.dispatchEvent(createPointerEvent('pointerdown'))
			const event = createDragEvent('dragstart')
			second.dispatchEvent(event)
			expect(event.defaultPrevented).toBe(false)
			expect(starts.calls[0]?.[0].detail.anchor).toBe(second.parentElement)
			expect(second.parentElement?.hasAttribute('data-vn-grabbed')).toBe(true)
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
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
		const drag = createVeneerDrag(host, {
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
		const ends = createRecorder<readonly [VeneerDragEventMap['end']]>()
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
		const drag = createVeneerDrag(host, { on: { end: ends.handler } })
		host.addEventListener(VENEER_DRAG_EVENTS.move, () => host.append(first), { once: true })
		try {
			await userEvent.click(first)
			await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}')
			expect(host.lastElementChild).toBe(first)
			expect(ends.calls[0]?.[0].detail).toEqual({
				anchor: first,
				members: [first],
				outcome: 'interrupted',
				reason: undefined,
			})
			expect(root.querySelector('output')?.value).toBe('')
			await userEvent.click(first)
			await userEvent.keyboard('{Alt>}{ArrowUp}{/Alt}')
			expect(host.children[1]).toBe(first)
			expect(ends.calls[1]?.[0].detail).toEqual({
				anchor: first,
				members: [first],
				outcome: 'moved',
				reason: undefined,
			})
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
		const ends = createRecorder<readonly [VeneerDragEventMap['end']]>()
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
		const drag = createVeneerDrag(host, { on: { end: ends.handler } })
		host.addEventListener(VENEER_DRAG_EVENTS.move, () => drag.destroy(), { once: true })
		try {
			await userEvent.click(first)
			await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}')
			expect(drag.destroyed).toBe(true)
			expect(host.firstElementChild).toBe(first)
			expect(root.querySelector('output')).toBeNull()
			expect(host.querySelector('[data-vn-grabbed], [data-vn-insert]')).toBeNull()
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
		const moves = createRecorder<readonly [VeneerDragEventMap['move']]>()
		const ends = createRecorder<readonly [VeneerDragEventMap['end']]>()
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
		const drag = createVeneerDrag(host, {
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
				anchor: first,
				members: [first],
				source: host,
				from: [0],
				to: 1,
				by: 'pointer',
			})
			expect(ends.calls[0]?.[0].detail).toEqual({
				anchor: first,
				members: [first],
				outcome: 'moved',
				reason: undefined,
			})
			expect(root.querySelector('output')?.value).toBe('Moved to position 2 of 3')
			await userEvent.click(first)
			await userEvent.keyboard('{Alt>}{ArrowUp}{/Alt}')
			moves.clear()
			order.clear()
			await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}')
			expect(moves.calls[0]?.[0].detail).toEqual({
				anchor: first,
				members: [first],
				source: host,
				from: [0],
				to: 1,
				by: 'keyboard',
			})
			expect(order.calls).toEqual([['start'], ['move'], ['end']])
			expect(document.activeElement).toBe(first)
			expect(root.querySelector('output')?.value).toBe('Moved to position 2 of 3')
			expect(first.hasAttribute('data-vn-grabbed')).toBe(false)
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
		const ends = createRecorder<readonly [VeneerDragEventMap['end']]>()
		const moves = createRecorder<readonly [VeneerDragEventMap['move']]>()
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
		const drag = createVeneerDrag(host, {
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
			expect(ends.calls.map(([event]) => event.detail.outcome === 'moved')).toEqual([false, false])
			expect(root.querySelector('output')?.value).toBe('')
		} finally {
			drag.destroy()
			scope.destroy()
			root.remove()
		}
	})

	it('moves nothing on a chord another listener prevented', () => {
		const root = renderDragGroup()
		const host = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
		const grip = requireValue(host.querySelector<HTMLElement>('[draggable]'))
		const before = Array.from(host.children)
		const starts = createRecorder<readonly [VeneerDragEventMap['start']]>()
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
		const drag = createVeneerDrag(host, { on: { start: starts.handler } })
		const stop = new AbortController()
		try {
			window.addEventListener('keydown', (event) => event.preventDefault(), {
				capture: true,
				signal: stop.signal,
			})
			grip.dispatchEvent(createKeyboardEvent('keydown', { key: 'ArrowDown', altKey: true }))
			expect(starts.count).toBe(0)
			expect(Array.from(host.children)).toEqual(before)
			stop.abort()
			grip.dispatchEvent(createKeyboardEvent('keydown', { key: 'ArrowDown', altKey: true }))
			expect(starts.count).toBe(1)
			expect(host.children[1]).toBe(before[0])
		} finally {
			stop.abort()
			drag.destroy()
			scope.destroy()
			root.remove()
		}
	})

	it.each([
		{ guard: 'prevented', targets: [window], isComposing: false },
		{ guard: 'composing', targets: [], isComposing: true },
	])('keeps a held item when the received Escape is $guard', ({ targets, isComposing }) => {
		const root = renderDragGroup()
		const host = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
		const item = requireValue(host.querySelector<HTMLElement>('li'))
		const grip = requireValue(item.querySelector<HTMLElement>('[draggable]'))
		const drag = createVeneerDrag(host)
		const stop = new AbortController()
		try {
			for (const name of ['dragstart', 'keydown'])
				host.addEventListener(name, (event) => drag.receive(event, item))
			for (const target of targets)
				target.addEventListener('keydown', (event) => event.preventDefault(), {
					capture: true,
					signal: stop.signal,
				})
			grip.dispatchEvent(createDragEvent('dragstart', { clientX: 40, clientY: 40 }))
			expect(item.hasAttribute('data-vn-grabbed')).toBe(true)
			grip.dispatchEvent(createKeyboardEvent('keydown', { key: 'Escape', isComposing }))
			expect(item.hasAttribute('data-vn-grabbed')).toBe(true)
			stop.abort()
			grip.dispatchEvent(createKeyboardEvent('keydown', { key: 'Escape' }))
			expect(item.hasAttribute('data-vn-grabbed')).toBe(false)
		} finally {
			stop.abort()
			drag.destroy()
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
		const starts = createRecorder<readonly [VeneerDragEventMap['start']]>()
		const ends = createRecorder<readonly [VeneerDragEventMap['end']]>()
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
		const drag = createVeneerDrag(host, { on: { start: starts.handler, end: ends.handler } })
		try {
			await userEvent.dragAndDrop(outside, target)
			await userEvent.dragAndDrop(input, target)
			expect(starts.count).toBe(0)
			const inputStart = createDragEvent('dragstart')
			input.dispatchEvent(inputStart)
			expect(inputStart.defaultPrevented).toBe(true)
			expect(starts.count).toBe(0)
			host.addEventListener(VENEER_DRAG_EVENTS.start, (event) => event.preventDefault(), {
				once: true,
			})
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
		const ends = createRecorder<readonly [VeneerDragEventMap['end']]>()
		const types: string[][] = []
		root.addEventListener('dragstart', (event) => {
			types.push(Array.from(event.dataTransfer?.types ?? []))
		})
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
		const drag = createVeneerDrag(host, { on: { end: ends.handler } })
		try {
			await userEvent.dragAndDrop(first, outside)
			expect(types).toEqual([[]])
			expect(outside.value).toBe('')
			expect(host.firstElementChild).toBe(first)
			expect(ends.calls[0]?.[0].detail).toEqual({
				anchor: first,
				members: [first],
				outcome: 'unchanged',
				reason: undefined,
			})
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
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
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
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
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

	it('records one start, move, and end on the participating hosts for each keyboard and command step', async () => {
		const root = renderDragGroup()
		document.body.append(root)
		const source = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
		const target = requireValue(root.querySelector<HTMLElement>('#loading-dock'))
		const lamp = requireValue(source.firstElementChild)
		const events = createRecorder<readonly [Event]>()
		for (const name of Object.values(VENEER_DRAG_EVENTS))
			root.addEventListener(name, events.handler)
		const holders = createRecorder<readonly [Element | null]>()
		root.addEventListener(VENEER_DRAG_EVENTS.move, () => holders.handler(lamp.parentElement))
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
		try {
			await userEvent.click(requireValue(lamp.querySelector<HTMLElement>('[draggable]')))
			await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}')
			await userEvent.keyboard('{Alt>}{ArrowRight}{/Alt}')
			await userEvent.click(requireValue(lamp.querySelector('button[command="--previous"]')))
			await userEvent.click(requireValue(lamp.querySelector('button[command="--backward"]')))
			expect(events.calls.map(([event]) => [event.type, event.target])).toEqual([
				[VENEER_DRAG_EVENTS.start, source],
				[VENEER_DRAG_EVENTS.move, source],
				[VENEER_DRAG_EVENTS.end, source],
				[VENEER_DRAG_EVENTS.start, source],
				[VENEER_DRAG_EVENTS.move, target],
				[VENEER_DRAG_EVENTS.end, source],
				[VENEER_DRAG_EVENTS.start, target],
				[VENEER_DRAG_EVENTS.move, target],
				[VENEER_DRAG_EVENTS.end, target],
				[VENEER_DRAG_EVENTS.start, target],
				[VENEER_DRAG_EVENTS.move, source],
				[VENEER_DRAG_EVENTS.end, target],
			])
			expect(events.calls[1]?.[0]).toMatchObject({ detail: { by: 'keyboard' } })
			expect(events.calls[4]?.[0]).toMatchObject({ detail: { by: 'keyboard' } })
			expect(events.calls[7]?.[0]).toMatchObject({ detail: { by: 'command' } })
			expect(events.calls[10]?.[0]).toMatchObject({ detail: { by: 'command' } })
			expect(lamp.parentElement).toBe(source)
			events.clear()
			await DRAG_INPUT_ACTIONS.mouse.grab(
				requireValue(lamp.querySelector<HTMLElement>('[draggable]')),
			)
			await DRAG_INPUT_ACTIONS.mouse.drop(target)
			await waitForCondition('the pointer drop ends', () => events.count === 3)
			expect(events.calls.map(([event]) => [event.type, event.target])).toEqual([
				[VENEER_DRAG_EVENTS.start, source],
				[VENEER_DRAG_EVENTS.move, target],
				[VENEER_DRAG_EVENTS.end, source],
			])
			expect(events.calls[1]?.[0]).toMatchObject({ detail: { by: 'pointer' } })
			expect(lamp.parentElement).toBe(target)
			// Each proposal finds the row in the list it leaves, or stays in.
			expect(holders.calls).toEqual([[source], [source], [target], [target], [source]])
		} finally {
			await releaseNativeDrag()
			await parkPointer()
			scope.destroy()
			root.remove()
		}
	})

	it.each([
		{ name: 'first', host: 'packing-queue', key: 'ArrowLeft' },
		{ name: 'last', host: 'loading-dock', key: 'ArrowRight' },
	])('claims Alt+$key at the $name host of a group and emits nothing', async ({ host, key }) => {
		const root = renderDragGroup()
		document.body.append(root)
		const list = requireValue(root.querySelector<HTMLElement>(`#${host}`))
		const item = requireValue(list.firstElementChild)
		const order = Array.from(root.querySelectorAll('li'))
		const events = createRecorder<readonly [Event]>()
		const keys = createRecorder<readonly [KeyboardEvent]>()
		for (const name of Object.values(VENEER_DRAG_EVENTS))
			root.addEventListener(name, events.handler)
		root.addEventListener('keydown', keys.handler)
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
		try {
			await userEvent.click(requireValue(item.querySelector<HTMLElement>('[draggable]')))
			await userEvent.keyboard(`{Alt>}{${key}}{/Alt}`)
			const press = requireValue(keys.calls.find(([event]) => event.key === key))[0]
			expect(press.isTrusted).toBe(true)
			expect(press.defaultPrevented).toBe(true)
			expect(events.count).toBe(0)
			expect(Array.from(root.querySelectorAll('li'))).toEqual(order)
		} finally {
			await parkPointer()
			scope.destroy()
			root.remove()
		}
	})

	it.each(['ArrowDown', 'ArrowRight'])(
		'claims Alt+%s when a listener vetoes the step start',
		async (key) => {
			const root = renderDragGroup()
			document.body.append(root)
			const source = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
			const item = requireValue(source.firstElementChild)
			const order = Array.from(root.querySelectorAll('li'))
			const events = createRecorder<readonly [Event]>()
			const keys = createRecorder<readonly [KeyboardEvent]>()
			root.addEventListener(VENEER_DRAG_EVENTS.start, (event) => event.preventDefault())
			for (const name of Object.values(VENEER_DRAG_EVENTS))
				root.addEventListener(name, events.handler)
			root.addEventListener('keydown', keys.handler)
			const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
			try {
				await userEvent.click(requireValue(item.querySelector<HTMLElement>('[draggable]')))
				await userEvent.keyboard(`{Alt>}{${key}}{/Alt}`)
				const press = requireValue(keys.calls.find(([event]) => event.key === key))[0]
				expect(press.isTrusted).toBe(true)
				expect(press.defaultPrevented).toBe(true)
				expect(events.calls.map(([event]) => [event.type, event.defaultPrevented])).toEqual([
					[VENEER_DRAG_EVENTS.start, true],
				])
				expect(Array.from(root.querySelectorAll('li'))).toEqual(order)
			} finally {
				await parkPointer()
				scope.destroy()
				root.remove()
			}
		},
	)

	it.each(['ArrowDown', 'ArrowRight'])(
		'leaves the default of Alt+%s on an item whose session does not resolve',
		async (key) => {
			const root = renderDragGroup()
			document.body.append(root)
			const source = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
			const item = requireValue(source.querySelector<HTMLElement>(':scope > li'))
			const order = Array.from(root.querySelectorAll('li'))
			const events = createRecorder<readonly [Event]>()
			const keys = createRecorder<readonly [KeyboardEvent]>()
			for (const name of Object.values(VENEER_DRAG_EVENTS))
				root.addEventListener(name, events.handler)
			root.addEventListener('keydown', keys.handler)
			// A repeated member refuses preparation, so no session resolves for the anchor.
			const scope = createVeneer(root, {
				plugins: [createVeneerDragPlugin({ selection: () => [item, item] })],
			})
			try {
				await userEvent.click(requireValue(item.querySelector<HTMLElement>('[draggable]')))
				await userEvent.keyboard(`{Alt>}{${key}}{/Alt}`)
				const press = requireValue(keys.calls.find(([event]) => event.key === key))[0]
				expect(press.isTrusted).toBe(true)
				expect(press.defaultPrevented).toBe(false)
				expect(events.count).toBe(0)
				expect(Array.from(root.querySelectorAll('li'))).toEqual(order)
			} finally {
				await parkPointer()
				scope.destroy()
				root.remove()
			}
		},
	)

	it.each([
		{ name: 'start', cancelable: true },
		{ name: 'move', cancelable: true },
		{ name: 'end', cancelable: false },
	] as const)(
		'dispatches $name with cancelable $cancelable, frozen detail, and no own payload properties',
		async ({ name, cancelable }) => {
			const root = render(
				'<ul data-vn-drag><li draggable="true" tabindex="0">First</li><li>Second</li></ul>',
			)
			document.body.append(root)
			const host = requireValue(root.querySelector<HTMLElement>('ul'))
			const first = requireValue(host.querySelector<HTMLElement>('li'))
			const events = createRecorder<readonly [Event]>()
			host.addEventListener(VENEER_DRAG_EVENTS[name], events.handler)
			const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
			try {
				await userEvent.click(first)
				await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}')
				expect(host.children[1]).toBe(first)
				const event = requireValue(events.calls[0])[0]
				expect(event.cancelable).toBe(cancelable)
				expect(event instanceof CustomEvent && Object.isFrozen(event.detail)).toBe(true)
				expect(Object.hasOwn(event, 'anchor')).toBe(false)
			} finally {
				await parkPointer()
				scope.destroy()
				root.remove()
			}
		},
	)

	it('destroys the peers a plain-context controller constructed on its own destroy', async () => {
		const root = renderDragGroup()
		document.body.append(root)
		const source = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
		const target = requireValue(root.querySelector<HTMLElement>('#loading-dock'))
		const item = requireValue(source.querySelector<HTMLElement>(':scope > li'))
		const plugin = createVeneerDragPlugin()
		const registry = new VeneerRegistry(document)
		const drag = createVeneerDrag(source)
		// The plain context routes nothing, so the consumer hands the command click to the controller.
		source.addEventListener('click', (event) => drag.receive(event, item))
		try {
			expect(registry.component(plugin, target)).toBeUndefined()
			await userEvent.click(requireValue(item.querySelector('button[command="--forward"]')))
			expect(item.parentElement).toBe(target)
			const peer = requireValue(registry.component(plugin, target))
			expect(target.nextElementSibling?.tagName).toBe('OUTPUT')
			drag.destroy()
			expect(peer.destroyed).toBe(true)
			expect(registry.component(plugin, target)).toBeUndefined()
			expect(root.querySelectorAll('output')).toHaveLength(0)
		} finally {
			await parkPointer()
			drag.destroy()
			registry.component(plugin, target)?.destroy()
			root.remove()
		}
	})

	it('destroys a 16000-controller ownership chain built through public crossings without recursive teardown', () => {
		// A teardown that calls itself one time per controller overflows Chromium 161's stack here.
		const root = render('<div></div>')
		root.hidden = true
		const hosts = Array.from({ length: 16000 }, () => document.createElement('ol'))
		for (const host of hosts) host.setAttribute('data-vn-drag', 'teardown-chain')
		const first = requireValue(hosts[0])
		const item = document.createElement('li')
		item.draggable = true
		item.textContent = 'Receipt'
		const forward = document.createElement('button')
		forward.setAttribute('command', '--forward')
		forward.setAttribute('commandfor', 'teardown-chain')
		item.append(forward)
		first.append(item)
		root.append(first)
		const registry = new VeneerRegistry(document)
		const context = registry.context(createVeneerDragPlugin())
		const owned = createRecorder<readonly [VeneerDragInterface]>()
		const drag = new VeneerDrag(
			first,
			{
				...context,
				own: (component) => {
					context.own(component)
					owned.handler(component)
				},
			},
			registry.context(createVeneerTreePlugin()),
		)
		const crossed = createRecorder<readonly [boolean]>()
		const started = performance.now()
		try {
			for (const [index, host] of hosts.slice(1).entries()) {
				const previous = requireValue(hosts[index])
				root.append(host)
				const parent = requireValue(context.component(previous))
				previous.addEventListener('click', (event) => parent.receive(event, item), { once: true })
				forward.dispatchEvent(new MouseEvent('click', { bubbles: true }))
				crossed.handler(item.parentElement === host)
				previous.nextElementSibling?.remove()
				previous.remove()
			}
			const built = performance.now()
			expect(crossed.count).toBe(15999)
			expect(crossed.calls.every(([arrived]) => arrived)).toBe(true)
			expect(owned.count).toBe(16000)
			const result = attempt(() => drag.destroy())
			const elapsed = performance.now() - built
			expect(
				result.success,
				`depth=16000 build=${built - started}ms destroy=${elapsed}ms error=${String(result.success ? '' : result.error)}`,
			).toBe(true)
			expect(owned.calls.every(([component]) => component.destroyed)).toBe(true)
			expect(hosts.every((host) => context.component(host) === undefined)).toBe(true)
			expect(root.querySelectorAll('output')).toHaveLength(0)
		} finally {
			for (const [component] of owned.calls.toReversed()) {
				attempt(() => component.destroy())
				context.release(component)
			}
			root.remove()
		}
	}, 10000)

	it('destroys every constructed drag peer after a peer release throws and releases the creator last', async () => {
		const root = renderDragGroup()
		document.body.append(root)
		const source = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
		const target = requireValue(root.querySelector<HTMLElement>('#loading-dock'))
		const later = document.createElement('ul')
		later.setAttribute('data-vn-drag', requireValue(source.getAttribute('data-vn-drag')))
		root.append(later)
		const item = requireValue(source.querySelector<HTMLElement>(':scope > li'))
		const registry = new VeneerRegistry(document)
		const context = registry.context(createVeneerDragPlugin())
		const owned = createRecorder<readonly [VeneerDragInterface]>()
		const releases = createRecorder<readonly [HTMLElement]>()
		const failure = new Error('Peer release failed')
		const drag = new VeneerDrag(
			source,
			{
				...context,
				own: (component) => {
					context.own(component)
					owned.handler(component)
				},
				release: (component) => {
					releases.handler(component.element)
					context.release(component)
					if (component.element === target) throw failure
				},
			},
			registry.context(createVeneerTreePlugin()),
		)
		source.addEventListener('click', (event) => drag.receive(event, item))
		try {
			await userEvent.click(requireValue(item.querySelector('button[command="--forward"]')))
			expect(owned.calls.map(([component]) => component.element)).toEqual([source, target, later])
			expect(() => drag.destroy()).toThrow(failure)
			expect(owned.calls.map(([component]) => component.destroyed)).toEqual([true, true, true])
			expect(releases.calls).toEqual([[later], [target], [source]])
			expect(root.querySelectorAll('output')).toHaveLength(0)
			expect(context.component(source)).toBeUndefined()
			expect(context.component(target)).toBeUndefined()
			expect(context.component(later)).toBeUndefined()
		} finally {
			await parkPointer()
			for (const [component] of owned.calls) attempt(() => component.destroy())
			root.remove()
		}
	})

	it('releases a plain-context creator after destroying every constructed peer', async () => {
		const root = renderDragGroup()
		document.body.append(root)
		const source = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
		const target = requireValue(root.querySelector<HTMLElement>('#loading-dock'))
		const item = requireValue(source.querySelector<HTMLElement>(':scope > li'))
		const registry = new VeneerRegistry(document)
		const plugin = createVeneerDragPlugin()
		const context = registry.context(plugin)
		const owned = createRecorder<readonly [VeneerDragInterface]>()
		const releases = createRecorder<readonly [readonly boolean[], number]>()
		const drag = new VeneerDrag(
			source,
			{
				...context,
				own: (component) => {
					context.own(component)
					owned.handler(component)
				},
				release: (component) => {
					if (component.element === source)
						releases.handler(
							owned.calls
								.filter(([entry]) => entry !== component)
								.map(([entry]) => entry.destroyed),
							root.querySelectorAll('output').length,
						)
					context.release(component)
				},
			},
			registry.context(createVeneerTreePlugin()),
		)
		source.addEventListener('click', (event) => drag.receive(event, item))
		try {
			await userEvent.click(requireValue(item.querySelector('button[command="--forward"]')))
			const peer = requireValue(context.component(target))
			expect(item.parentElement).toBe(target)
			expect(peer.destroyed).toBe(false)
			drag.destroy()
			expect(releases.calls).toEqual([[[true], 0]])
			expect(peer.destroyed).toBe(true)
			expect(context.component(source)).toBeUndefined()
			expect(context.component(target)).toBeUndefined()
		} finally {
			await parkPointer()
			drag.destroy()
			context.component(target)?.destroy()
			root.remove()
		}
	})

	it('refuses a peer whose description destroys its creator and constructs no later peer', async () => {
		const root = renderDragGroup()
		document.body.append(root)
		const source = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
		const target = requireValue(root.querySelector<HTMLElement>('#loading-dock'))
		const later = document.createElement('ul')
		later.setAttribute('data-vn-drag', requireValue(source.getAttribute('data-vn-drag')))
		root.append(later)
		const item = requireValue(source.querySelector<HTMLElement>(':scope > li'))
		const plugin = createVeneerDragPlugin()
		const registry = new VeneerRegistry(document)
		const descriptions = createRecorder<readonly []>()
		const drag = createVeneerDrag(source, {
			describe: () => {
				descriptions.handler()
				registry.component(plugin, source)?.destroy()
				return 'Sort status'
			},
		})
		source.addEventListener('click', (event) => drag.receive(event, item))
		try {
			expect(descriptions.count).toBe(1)
			await userEvent.click(requireValue(item.querySelector('button[command="--forward"]')))
			expect(drag.destroyed).toBe(true)
			expect(registry.component(plugin, source)).toBeUndefined()
			expect(registry.component(plugin, target)).toBeUndefined()
			expect(registry.component(plugin, later)).toBeUndefined()
			expect(root.querySelectorAll('output')).toHaveLength(0)
			expect(descriptions.count).toBe(2)
			expect(item.parentElement).toBe(source)
		} finally {
			await parkPointer()
			drag.destroy()
			registry.component(plugin, target)?.destroy()
			registry.component(plugin, later)?.destroy()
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
		const ends = createRecorder<readonly [VeneerDragEventMap['end']]>()
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
		const drags = [source, destination].map((host) =>
			createVeneerDrag(host, { on: { end: ends.handler } }),
		)
		destination.addEventListener(VENEER_DRAG_EVENTS.move, () => destination.append(lamp), {
			once: true,
		})
		try {
			await userEvent.click(grip)
			await userEvent.keyboard('{Alt>}{ArrowRight}{/Alt}')
			expect(readDragNames(destination)).toEqual(['Garden hose', 'Book bundle', 'Desk lamp'])
			expect(ends.calls.map(([event]) => event.detail)).toEqual([
				{ anchor: lamp, members: [lamp], outcome: 'interrupted' },
			])
			expect(destination.nextElementSibling?.textContent).toBe('')
			// The listener's plain append drops focus, so the grip is focused again for the next key.
			await userEvent.click(grip)
			await userEvent.keyboard('{Alt>}{ArrowLeft}{/Alt}')
			expect(readDragNames(source)).toEqual(['Trail boots', 'Gift wrap', 'Desk lamp'])
			expect(ends.calls.map(([event]) => event.detail)).toEqual([
				{ anchor: lamp, members: [lamp], outcome: 'interrupted', reason: undefined },
				{ anchor: lamp, members: [lamp], outcome: 'moved', reason: undefined },
			])
			expect(source.nextElementSibling?.textContent).toBe('Moved to Packing queue, position 3 of 3')
		} finally {
			for (const drag of drags) drag.destroy()
			scope.destroy()
			root.remove()
		}
	})

	it('clears the source output after a move into another host and keeps its own sentence through a reorder', async () => {
		const root = renderDragGroup()
		document.body.append(root)
		const source = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
		const target = requireValue(root.querySelector<HTMLElement>('#loading-dock'))
		const hose = requireValue(target.firstElementChild)
		const lamp = requireValue(source.firstElementChild)
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
		try {
			await userEvent.click(requireValue(hose.querySelector('button[command="--backward"]')))
			expect(hose.parentElement).toBe(source)
			expect(source.nextElementSibling?.textContent).toBe(
				`Moved to Packing queue, position ${Array.from(source.children).indexOf(hose) + 1} of ${source.children.length}`,
			)
			expect(target.nextElementSibling?.textContent).toBe('')
			await userEvent.click(requireValue(lamp.querySelector('button[command="--forward"]')))
			expect(lamp.parentElement).toBe(target)
			expect(target.nextElementSibling?.textContent).toBe(
				`Moved to Loading dock, position ${Array.from(target.children).indexOf(lamp) + 1} of ${target.children.length}`,
			)
			// The source gave the lamp away, so its earlier sentence no longer describes it.
			expect(source.nextElementSibling?.textContent).toBe('')
			// Control: a reorder inside the target names its new place and leaves the source empty.
			await userEvent.click(requireValue(lamp.querySelector('button[command="--first"]')))
			expect(Array.from(target.children).indexOf(lamp)).toBe(0)
			expect(target.nextElementSibling?.textContent).toBe(
				`Moved to position 1 of ${target.children.length}`,
			)
			expect(source.nextElementSibling?.textContent).toBe('')
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	it('clears a host sentence when its children change outside the engine and keeps it through a same-order re-append', async () => {
		const root = renderDragGroup()
		document.body.append(root)
		const source = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
		const target = requireValue(root.querySelector<HTMLElement>('#loading-dock'))
		const lamp = requireValue(source.firstElementChild)
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
		try {
			await userEvent.click(requireValue(lamp.querySelector('button[command="--forward"]')))
			const sentence = `Moved to Loading dock, position ${Array.from(target.children).indexOf(lamp) + 1} of ${target.children.length}`
			expect(target.nextElementSibling?.textContent).toBe(sentence)
			// Control: the host's own nodes re-appended in their own order leave the positions it counted.
			target.append(...Array.from(target.children))
			await waitForDelay()
			expect(target.nextElementSibling?.textContent).toBe(sentence)
			// A child added outside the engine leaves the sentence counting a list that is gone.
			target.append(document.createElement('li'))
			await waitForCondition(
				'the sentence clears',
				() => target.nextElementSibling?.textContent === '',
			)
			// A reorder outside the engine does the same to the sentence of the move that followed.
			await userEvent.click(requireValue(lamp.querySelector('button[command="--last"]')))
			expect(target.lastElementChild).toBe(lamp)
			expect(target.nextElementSibling?.textContent).toBe(
				`Moved to position ${target.children.length} of ${target.children.length}`,
			)
			target.append(requireValue(target.firstElementChild))
			await waitForCondition(
				'the sentence clears after a reorder',
				() => target.nextElementSibling?.textContent === '',
			)
			// The source, emptied when the lamp left it, stays empty.
			expect(source.nextElementSibling?.textContent).toBe('')
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	it('reorders by touch with start, move, and end while the source keeps its place', async () => {
		const root = renderTouchList()
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-drag]'))
		const first = requireValue(host.children[0])
		const third = requireValue(host.children[2])
		const fourth = requireValue(host.children[3])
		const grip = requireValue(first.querySelector('button'))
		const order = createRecorder<readonly [string]>()
		const moves = createRecorder<readonly [VeneerDragEventMap['move']]>()
		const ends = createRecorder<readonly [VeneerDragEventMap['end']]>()
		const pointers = createRecorder<readonly [PointerEvent]>()
		root.addEventListener('pointerdown', pointers.handler)
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
		const drag = createVeneerDrag(host, {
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
		await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 })
		try {
			const box = first.getBoundingClientRect().toJSON()
			await sendTouch('touchStart', grip)
			await waitForCondition('the touch press arrives', () => pointers.count === 1)
			const press = requireValue(pointers.calls[0])[0]
			expect(press.pointerType).toBe('touch')
			await sendTouch('touchMove', grip, { x: 20, y: 20 + VENEER_DRAG_SLOP + 1 })
			await waitForCondition('a touch past the slop starts the session', () =>
				first.hasAttribute('data-vn-grabbed'),
			)
			expect(order.calls).toEqual([['start']])
			expect(host.hasPointerCapture(press.pointerId)).toBe(true)
			await sendTouch('touchMove', third, { x: 120, y: 36 })
			await waitForCondition(
				'the touch writes the slot edge',
				() => fourth.getAttribute('data-vn-insert') === 'top',
			)
			expect(host.hasAttribute('data-vn-over')).toBe(true)
			expect(first.getBoundingClientRect().toJSON()).toEqual(box)
			// A finger that rests before it lifts starts no fling, and a later touch press that cancels a fling loses its tap.
			await waitForDelay(150)
			await sendTouch('touchEnd')
			await waitForCondition('the touch release ends the session', () => ends.count === 1)
			expect(readDragNames(host)).toEqual([
				'Prepare labels',
				'Pack boxes',
				'Review orders',
				'Book courier',
				'Print invoices',
				'Notify buyers',
			])
			expect(order.calls).toEqual([['start'], ['move'], ['end']])
			expect(moves.calls[0]?.[0].detail).toEqual({
				anchor: first,
				members: [first],
				source: host,
				from: [0],
				to: 2,
				by: 'pointer',
			})
			expect(ends.calls[0]?.[0].detail).toEqual({
				anchor: first,
				members: [first],
				outcome: 'moved',
				reason: undefined,
			})
			expect(root.querySelector('[data-vn-grabbed], [data-vn-insert], [data-vn-over]')).toBeNull()
			expect(host.hasPointerCapture(press.pointerId)).toBe(false)
			await expect.poll(() => host.nextElementSibling?.textContent).toBe('Moved to position 3 of 6')
		} finally {
			await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: false })
			drag.destroy()
			scope.destroy()
			root.remove()
		}
	})

	it('keeps a pen tap and a touch tap within the slop as clicks on the grip with no session', async () => {
		const root = renderTouchList()
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-drag]'))
		const grip = requireValue(host.querySelector('button'))
		const clicks = createRecorder<readonly [MouseEvent]>()
		const starts = createRecorder<readonly [VeneerDragEventMap['start']]>()
		root.addEventListener('click', clicks.handler)
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
		const drag = createVeneerDrag(host, { on: { start: starts.handler } })
		try {
			await sendProtocol('Input.dispatchMouseEvent', {
				type: 'mouseMoved',
				...readProtocolPoint(grip, { x: 20, y: 20 }),
				pointerType: 'pen',
			})
			await sendPen('mousePressed', grip)
			await sendPen('mouseReleased', grip)
			await waitForCondition('the pen tap clicks', () => clicks.count === 1)
			await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 })
			await sendTouch('touchStart', grip)
			await sendTouch('touchMove', grip, { x: 20, y: 20 + VENEER_DRAG_SLOP - 1 })
			await sendTouch('touchEnd')
			await waitForCondition('the touch tap within the slop clicks', () => clicks.count === 2)
			expect(clicks.calls.map(([event]) => event.target)).toEqual([grip, grip])
			expect(starts.count).toBe(0)
			expect(readDragNames(host)).toEqual(DRAG_TOUCH_ITEMS)
			expect(root.querySelector('[data-vn-grabbed], [data-vn-insert], [data-vn-over]')).toBeNull()
			expect(host.nextElementSibling?.textContent).toBe('')
		} finally {
			await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: false })
			await releaseNativeDrag()
			drag.destroy()
			scope.destroy()
			root.remove()
		}
	})

	it('sets the slop at the touch click boundary of the browser in device-independent pixels', async () => {
		const root = renderTouchList()
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-drag]'))
		const grip = requireValue(host.children[0]?.querySelector('button'))
		const next = requireValue(host.children[1]?.querySelector('button'))
		const clicks = createRecorder<readonly [MouseEvent]>()
		root.addEventListener('click', clicks.handler)
		// The browser measures its tap slop in the top-level page, where the runner may scale this frame.
		const scale =
			readProtocolPoint(grip, { x: 0, y: 1 }).y - readProtocolPoint(grip, { x: 0, y: 0 }).y
		await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 })
		try {
			for (const distance of [VENEER_DRAG_SLOP - 0.5, VENEER_DRAG_SLOP + 1]) {
				await sendTouch('touchStart', grip, { x: 20, y: 2 })
				await sendTouch('touchMove', grip, { x: 20, y: 2 + distance / scale })
				await sendTouch('touchEnd')
			}
			await sendTouch('touchStart', next)
			await sendTouch('touchEnd')
			await waitForCondition('the taps deliver their clicks', () => clicks.count >= 2)
			// Input arrives in order, so a click from the gesture past the slop precedes the click on the next grip.
			expect(clicks.calls.map(([event]) => event.target)).toEqual([grip, next])
		} finally {
			await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: false })
			root.remove()
		}
	})

	it('ends a touch session on touchCancel with moved false and releases the capture', async () => {
		const root = renderTouchList()
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-drag]'))
		const first = requireValue(host.children[0])
		const third = requireValue(host.children[2])
		const fourth = requireValue(host.children[3])
		const grip = requireValue(first.querySelector('button'))
		const moves = createRecorder<readonly [VeneerDragEventMap['move']]>()
		const ends = createRecorder<readonly [VeneerDragEventMap['end']]>()
		const pointers = createRecorder<readonly [PointerEvent]>()
		root.addEventListener('pointerdown', pointers.handler)
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
		const drag = createVeneerDrag(host, { on: { move: moves.handler, end: ends.handler } })
		await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 })
		try {
			await sendTouch('touchStart', grip)
			await sendTouch('touchMove', grip, { x: 20, y: 20 + VENEER_DRAG_SLOP + 1 })
			await sendTouch('touchMove', third, { x: 120, y: 36 })
			await waitForCondition(
				'the touch writes the slot edge',
				() => fourth.getAttribute('data-vn-insert') === 'top',
			)
			const press = requireValue(pointers.calls[0])[0]
			expect(host.hasPointerCapture(press.pointerId)).toBe(true)
			await sendTouch('touchCancel')
			await waitForCondition('the touch cancel ends the session', () => ends.count === 1)
			expect(ends.calls[0]?.[0].detail).toEqual({
				anchor: first,
				members: [first],
				outcome: 'unchanged',
				reason: undefined,
			})
			expect(moves.count).toBe(0)
			expect(readDragNames(host)).toEqual(DRAG_TOUCH_ITEMS)
			expect(root.querySelector('[data-vn-grabbed], [data-vn-insert], [data-vn-over]')).toBeNull()
			expect(host.hasPointerCapture(press.pointerId)).toBe(false)
			expect(host.nextElementSibling?.textContent).toBe('')
		} finally {
			await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: false })
			drag.destroy()
			scope.destroy()
			root.remove()
		}
	})

	it('refuses a touch grab on an aria-disabled item or outside a handle and leaves a prevented start uncaptured', async () => {
		const root = renderTouchList('touch-action:none', 'touch-action:none')
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-drag]'))
		const first = requireValue(host.children[0])
		const second = requireValue(host.children[1])
		const grip = requireValue(first.querySelector('button'))
		const starts = createRecorder<readonly [VeneerDragEventMap['start']]>()
		const ends = createRecorder<readonly [VeneerDragEventMap['end']]>()
		const pointers = createRecorder<readonly [PointerEvent]>()
		const releases = createRecorder<readonly [PointerEvent]>()
		root.addEventListener('pointerdown', pointers.handler)
		root.addEventListener('pointerup', releases.handler)
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
		const drag = createVeneerDrag(host, { on: { start: starts.handler, end: ends.handler } })
		await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 })
		try {
			first.setAttribute('aria-disabled', 'true')
			for (const [target, point] of [
				[grip, { x: 20, y: 20 }],
				[second, { x: 160, y: 20 }],
			] as const) {
				await sendTouch('touchStart', target, point)
				await sendTouch('touchMove', target, { x: point.x, y: point.y + VENEER_DRAG_SLOP + 1 })
				await sendTouch('touchEnd')
			}
			await waitForCondition('both refused touches end', () => releases.count === 2)
			expect(starts.count).toBe(0)
			first.removeAttribute('aria-disabled')
			host.addEventListener(VENEER_DRAG_EVENTS.start, (event) => event.preventDefault(), {
				once: true,
			})
			await sendTouch('touchStart', grip)
			await sendTouch('touchMove', grip, { x: 20, y: 20 + VENEER_DRAG_SLOP + 1 })
			await waitForCondition('the admitted touch emits start', () => starts.count === 1)
			const press = requireValue(pointers.calls[2])[0]
			expect(host.hasPointerCapture(press.pointerId)).toBe(false)
			await sendTouch('touchMove', second, { x: 120, y: 36 })
			await sendTouch('touchEnd')
			await waitForCondition('the prevented touch ends', () => releases.count === 3)
			expect(starts.count).toBe(1)
			expect(ends.count).toBe(0)
			expect(readDragNames(host)).toEqual(DRAG_TOUCH_ITEMS)
			expect(root.querySelector('[data-vn-grabbed], [data-vn-insert], [data-vn-over]')).toBeNull()
		} finally {
			await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: false })
			drag.destroy()
			scope.destroy()
			root.remove()
		}
	})

	it('ends a touch session on Escape and on a lost host capture with moved false', async () => {
		const root = renderTouchList()
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-drag]'))
		const first = requireValue(host.children[0])
		const third = requireValue(host.children[2])
		const fourth = requireValue(host.children[3])
		const grip = requireValue(first.querySelector('button'))
		const moves = createRecorder<readonly [VeneerDragEventMap['move']]>()
		const ends = createRecorder<readonly [VeneerDragEventMap['end']]>()
		const pointers = createRecorder<readonly [PointerEvent]>()
		const releases = createRecorder<readonly [PointerEvent]>()
		root.addEventListener('pointerdown', pointers.handler)
		document.addEventListener('pointerup', releases.handler)
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
		const drag = createVeneerDrag(host, { on: { move: moves.handler, end: ends.handler } })
		await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 })
		try {
			for (const { ending, release } of DRAG_END_ACTIONS) {
				await sendTouch('touchStart', grip)
				await sendTouch('touchMove', grip, { x: 20, y: 20 + VENEER_DRAG_SLOP + 1 })
				await sendTouch('touchMove', third, { x: 120, y: 36 })
				await waitForCondition(
					'the touch writes the slot edge',
					() => fourth.getAttribute('data-vn-insert') === 'top',
				)
				const press = requireValue(pointers.calls.at(-1))[0]
				await release(host, press.pointerId)
				// The platform delivers a lost capture before the next pointer event.
				await sendTouch('touchMove', third, { x: 120, y: 30 })
				await waitForCondition(`${ending} ends the session`, () => ends.count === pointers.count)
				expect(host.hasPointerCapture(press.pointerId)).toBe(false)
				expect(root.querySelector('[data-vn-grabbed], [data-vn-insert], [data-vn-over]')).toBeNull()
				await sendTouch('touchEnd')
				await waitForCondition('the touch release arrives', () => releases.count === pointers.count)
			}
			expect(ends.calls.map(([event]) => event.detail)).toEqual([
				{ anchor: first, members: [first], outcome: 'unchanged', reason: undefined },
				{ anchor: first, members: [first], outcome: 'unchanged', reason: undefined },
			])
			expect(moves.count).toBe(0)
			expect(readDragNames(host)).toEqual(DRAG_TOUCH_ITEMS)
			expect(root.querySelector('[data-vn-grabbed], [data-vn-insert], [data-vn-over]')).toBeNull()
		} finally {
			document.removeEventListener('pointerup', releases.handler)
			await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: false })
			drag.destroy()
			scope.destroy()
			root.remove()
		}
	})

	it('releases the capture and removes the session attributes when destroyed during a touch drag', async () => {
		const root = renderTouchList()
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-drag]'))
		const first = requireValue(host.children[0])
		const second = requireValue(host.children[1])
		const third = requireValue(host.children[2])
		const fourth = requireValue(host.children[3])
		const grip = requireValue(first.querySelector('button'))
		const events = createRecorder<readonly [string]>()
		const pointers = createRecorder<readonly [PointerEvent]>()
		const releases = createRecorder<readonly [PointerEvent]>()
		root.addEventListener('pointerdown', pointers.handler)
		document.addEventListener('pointerup', releases.handler)
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
		const drag = createVeneerDrag(host, {
			on: {
				move: () => events.handler('move'),
				end: () => events.handler('end'),
			},
		})
		await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 })
		try {
			await sendTouch('touchStart', grip)
			await sendTouch('touchMove', grip, { x: 20, y: 20 + VENEER_DRAG_SLOP + 1 })
			await sendTouch('touchMove', third, { x: 120, y: 36 })
			await waitForCondition(
				'the touch writes the slot edge',
				() => fourth.getAttribute('data-vn-insert') === 'top',
			)
			const press = requireValue(pointers.calls[0])[0]
			expect(host.hasPointerCapture(press.pointerId)).toBe(true)
			drag.destroy()
			expect(host.hasPointerCapture(press.pointerId)).toBe(false)
			expect(root.querySelector('[data-vn-grabbed], [data-vn-insert], [data-vn-over]')).toBeNull()
			expect(root.querySelector('output')).toBeNull()
			await sendTouch('touchMove', second, { x: 120, y: 10 })
			await sendTouch('touchEnd')
			await waitForCondition('the touch release arrives', () => releases.count === 1)
			expect(events.count).toBe(0)
			expect(readDragNames(host)).toEqual(DRAG_TOUCH_ITEMS)
			expect(root.querySelector('[data-vn-grabbed], [data-vn-insert], [data-vn-over]')).toBeNull()
		} finally {
			document.removeEventListener('pointerup', releases.handler)
			await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: false })
			drag.destroy()
			scope.destroy()
			root.remove()
		}
	})

	it.each(DRAG_TOUCH_ACTIONS)(
		'reads the page scroll during a vertical touch drag from $name',
		async ({ grip: style, scrolled, names, moved }) => {
			const root = renderTouchList(style)
			document.body.append(root)
			const host = requireValue(root.querySelector<HTMLElement>('[data-vn-drag]'))
			const grip = requireValue(host.children[3]?.querySelector('button'))
			const ends = createRecorder<readonly [VeneerDragEventMap['end']]>()
			const touches = createRecorder<readonly [TouchEvent]>()
			root.addEventListener('touchend', touches.handler)
			const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
			const drag = createVeneerDrag(host, { on: { end: ends.handler } })
			scrollTo({ top: 0, behavior: 'instant' })
			await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 })
			try {
				expect(scrollY).toBe(0)
				await sendTouch('touchStart', grip)
				for (const step of [10, 20, 40, 80])
					await sendTouch('touchMove', grip, { x: 20, y: 20 - step })
				// A finger that rests before it lifts starts no fling, so no momentum scroll outlives the case.
				await waitForDelay(150)
				await sendTouch('touchEnd')
				await waitForCondition('the touch ends', () => touches.count === 1)
				await waitForCondition('the session ends', () => ends.count === moved.length)
				expect(scrollY > 0).toBe(scrolled)
				expect(readDragNames(host)).toEqual(names)
				expect(ends.calls.map(([event]) => event.detail.outcome === 'moved')).toEqual(moved)
				expect(root.querySelector('[data-vn-grabbed], [data-vn-insert], [data-vn-over]')).toBeNull()
			} finally {
				await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: false })
				scrollTo({ top: 0, behavior: 'instant' })
				drag.destroy()
				scope.destroy()
				root.remove()
			}
		},
	)

	it('scrolls a scrollable host on each touch move in its edge zone and holds still while the touch rests', async () => {
		const root = renderTouchList('touch-action:none', 'height:150px;overflow-y:auto')
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-drag]'))
		const first = requireValue(host.children[0])
		const grip = requireValue(first.querySelector('button'))
		const ends = createRecorder<readonly [VeneerDragEventMap['end']]>()
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
		const drag = createVeneerDrag(host, { on: { end: ends.handler } })
		scrollTo({ top: 0, behavior: 'instant' })
		await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 })
		try {
			expect(host.scrollHeight).toBeGreaterThan(host.clientHeight)
			await sendTouch('touchStart', grip)
			await sendTouch('touchMove', grip, { x: 20, y: 20 + VENEER_DRAG_SLOP + 1 })
			await waitForCondition('a touch past the slop starts the session', () =>
				first.hasAttribute('data-vn-grabbed'),
			)
			expect(host.scrollTop).toBe(0)
			await sendTouch('touchMove', host, { x: 120, y: 146 })
			await waitForCondition('an edge-zone move scrolls the host', () => host.scrollTop > 0)
			const stepped = host.scrollTop
			await sendTouch('touchMove', host, { x: 120, y: 147 })
			await waitForCondition(
				'the next edge-zone move scrolls further',
				() => host.scrollTop > stepped,
			)
			const held = host.scrollTop
			await waitForDelay(100)
			expect(host.scrollTop).toBe(held)
			expect(scrollY).toBe(0)
			await sendTouch('touchEnd')
			await waitForCondition('the touch release ends the session', () => ends.count === 1)
			expect(ends.calls[0]?.[0].detail).toEqual({
				anchor: first,
				members: [first],
				outcome: 'moved',
				reason: undefined,
			})
			expect(host.firstElementChild).not.toBe(first)
		} finally {
			await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: false })
			scrollTo({ top: 0, behavior: 'instant' })
			drag.destroy()
			scope.destroy()
			root.remove()
		}
	})

	it('keeps host capture and withholds pointer events from other elements when a listener re-renders the items', async () => {
		const root = renderTouchList()
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-drag]'))
		const first = requireValue(host.children[0])
		const beside = requireValue(root.querySelector('p'))
		const grip = requireValue(first.querySelector('button'))
		const ends = createRecorder<readonly [VeneerDragEventMap['end']]>()
		const pointers = createRecorder<readonly [PointerEvent]>()
		const hovers = createRecorder<readonly [PointerEvent]>()
		root.addEventListener('pointerdown', pointers.handler)
		beside.addEventListener('pointermove', hovers.handler)
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
		const drag = createVeneerDrag(host, { on: { end: ends.handler } })
		host.addEventListener(
			VENEER_DRAG_EVENTS.start,
			() => host.append(...Array.from(host.children)),
			{
				once: true,
			},
		)
		await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 })
		try {
			await sendTouch('touchStart', grip)
			await sendTouch('touchMove', grip, { x: 20, y: 20 + VENEER_DRAG_SLOP + 1 })
			await waitForCondition('the touch over the host marks it', () =>
				host.hasAttribute('data-vn-over'),
			)
			const press = requireValue(pointers.calls[0])[0]
			await sendTouch('touchMove', beside, { x: 40, y: 100 })
			await sendTouch('touchMove', beside, { x: 40, y: 120 })
			await waitForCondition(
				'the touch beside the host clears its over state',
				() => !host.hasAttribute('data-vn-over'),
			)
			expect(host.hasPointerCapture(press.pointerId)).toBe(true)
			expect(hovers.count).toBe(0)
			await sendTouch('touchEnd')
			await waitForCondition('the touch release ends the session', () => ends.count === 1)
			expect(ends.calls[0]?.[0].detail).toEqual({
				anchor: first,
				members: [first],
				outcome: 'unchanged',
				reason: undefined,
			})
			expect(readDragNames(host)).toEqual(DRAG_TOUCH_ITEMS)
			expect(host.hasPointerCapture(press.pointerId)).toBe(false)
		} finally {
			await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: false })
			drag.destroy()
			scope.destroy()
			root.remove()
		}
	})

	it('prevents a native dragstart while a touch session is armed and then completes the touch move', async () => {
		const root = renderTouchList()
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-drag]'))
		const first = requireValue(host.children[0])
		const third = requireValue(host.children[2])
		const grip = requireValue(first.querySelector('button'))
		const order = createRecorder<readonly [string]>()
		const pointers = createRecorder<readonly [PointerEvent]>()
		root.addEventListener('pointerdown', pointers.handler)
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
		const drag = createVeneerDrag(host, {
			on: {
				start: () => order.handler('start'),
				move: () => order.handler('move'),
				end: () => order.handler('end'),
			},
		})
		await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 })
		try {
			await sendTouch('touchStart', grip)
			await waitForCondition('the touch press arrives', () => pointers.count === 1)
			const native = createDragEvent('dragstart')
			grip.dispatchEvent(native)
			expect(native.defaultPrevented).toBe(true)
			expect(order.count).toBe(0)
			expect(first.hasAttribute('data-vn-grabbed')).toBe(false)
			await sendTouch('touchMove', grip, { x: 20, y: 20 + VENEER_DRAG_SLOP + 1 })
			await sendTouch('touchMove', third, { x: 120, y: 36 })
			await sendTouch('touchEnd')
			await waitForCondition('the touch release ends the session', () => order.count === 3)
			expect(order.calls).toEqual([['start'], ['move'], ['end']])
			expect(host.children[2]).toBe(first)
		} finally {
			await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: false })
			drag.destroy()
			scope.destroy()
			root.remove()
		}
	})

	it('reorders by pen and prevents a competing native dragstart', async () => {
		const root = renderTouchList()
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-drag]'))
		const first = requireValue(host.children[0])
		const third = requireValue(host.children[2])
		const fourth = requireValue(host.children[3])
		const grip = requireValue(first.querySelector('button'))
		const order = createRecorder<readonly [string]>()
		const moves = createRecorder<readonly [VeneerDragEventMap['move']]>()
		const natives = createRecorder<readonly [DragEvent]>()
		root.addEventListener('dragstart', natives.handler)
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
		const drag = createVeneerDrag(host, {
			on: {
				start: () => order.handler('start'),
				move: (event) => {
					order.handler('move')
					moves.handler(event)
				},
				end: () => order.handler('end'),
			},
		})
		try {
			await sendPen('mousePressed', grip)
			// Keep refusal non-vacuous on hosts whose pen gesture emits only pointer events.
			const native = createDragEvent('dragstart')
			grip.dispatchEvent(native)
			expect(native.defaultPrevented).toBe(true)
			for (const step of [4, 10, VENEER_DRAG_SLOP + 1])
				await sendPen('mouseMoved', grip, { x: 20, y: 20 + step })
			await waitForCondition('a pen past the slop starts the session', () =>
				first.hasAttribute('data-vn-grabbed'),
			)
			await sendPen('mouseMoved', third, { x: 120, y: 36 })
			await waitForCondition(
				'the pen writes the slot edge',
				() => fourth.getAttribute('data-vn-insert') === 'top',
			)
			await sendPen('mouseReleased', third, { x: 120, y: 36 })
			await waitForCondition('the pen release ends the session', () => order.count === 3)
			expect(order.calls).toEqual([['start'], ['move'], ['end']])
			expect(moves.calls[0]?.[0].detail).toEqual({
				anchor: first,
				members: [first],
				source: host,
				from: [0],
				to: 2,
				by: 'pointer',
			})
			expect(natives.count).toBeGreaterThan(0)
			expect(natives.calls.every(([event]) => event.defaultPrevented)).toBe(true)
			const browser = await sendProtocol('Browser.getVersion')
			console.info(
				'Pen dragstart reading',
				JSON.stringify({
					browser: readCDPField(browser, ['product']),
					trusted: natives.calls.filter(([event]) => event.isTrusted).length,
					competing: natives.calls.filter(([event]) => !event.isTrusted).length,
				}),
			)
			expect(root.querySelector('[data-vn-grabbed], [data-vn-insert], [data-vn-over]')).toBeNull()
		} finally {
			await releaseNativeDrag()
			drag.destroy()
			scope.destroy()
			root.remove()
		}
	})

	it('leaves the mouse on the native drag path without pointer capture', async () => {
		const root = renderTouchList()
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-drag]'))
		const first = requireValue(host.children[0])
		const third = requireValue(host.children[2])
		const fourth = requireValue(host.children[3])
		const grip = requireValue(first.querySelector('button'))
		const moves = createRecorder<readonly [VeneerDragEventMap['move']]>()
		const pointers = createRecorder<readonly [PointerEvent]>()
		const natives = createRecorder<readonly [DragEvent]>()
		root.addEventListener('pointerdown', pointers.handler)
		root.addEventListener('dragstart', natives.handler)
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
		const drag = createVeneerDrag(host, { on: { move: moves.handler } })
		try {
			await startNativeDrag(grip)
			await waitForCondition('the native drag marks the item', () =>
				first.hasAttribute('data-vn-grabbed'),
			)
			const press = requireValue(pointers.calls[0])[0]
			expect(press.pointerType).toBe('mouse')
			expect(host.hasPointerCapture(press.pointerId)).toBe(false)
			expect(natives.calls.map(([event]) => event.defaultPrevented)).toEqual([false])
			await moveNativeDrag(third, { x: 120, y: 36 })
			await waitForCondition(
				'the native drag writes the slot edge',
				() => fourth.getAttribute('data-vn-insert') === 'top',
			)
			await sendProtocol('Input.dispatchMouseEvent', {
				type: 'mouseReleased',
				...readProtocolPoint(third, { x: 120, y: 36 }),
				button: 'left',
				buttons: 0,
				clickCount: 1,
			})
			await waitForCondition('the native drop moves the item', () => moves.count === 1)
			expect(moves.calls[0]?.[0].detail.by).toBe('pointer')
			expect(host.children[2]).toBe(first)
		} finally {
			await releaseNativeDrag()
			drag.destroy()
			scope.destroy()
			root.remove()
		}
	})
	it.each(lifecycle.CONSTRUCTION_CLEANUP_CASES)(
		'rolls back drag hook getters and preserves the original error: cleanup=%s',
		(throwing) => {
			const root = render('<ol data-vn-drag><li>Parcel</li></ol>')
			const host = requireValue(root.querySelector<HTMLElement>('ol'))
			try {
				const result = lifecycle.exerciseConstructionRollback(
					host,
					engines.createVeneerDragPlugin(),
					(context, failure) =>
						new engines.VeneerDrag(
							host,
							context,
							new VeneerRegistry(document).context(createVeneerTreePlugin()),
							{
								on: {
									get start() {
										if (failure) throw failure
										return () => undefined
									},
								},
							},
						),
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
				root.remove()
			}
		},
	)

	it('serves availability across refreshes with no commit, start, move, or end, and commits once when a served command runs', async () => {
		const root = renderDragGroup(['', ''], '', true)
		const source = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
		const commits = createRecorder<readonly [VeneerDragProposal]>()
		const events = createRecorder<readonly [string]>()
		const plugin = createVeneerDragPlugin({
			limited: true,
			commit: (proposal) => {
				commits.handler(proposal)
				const before =
					proposal.before === undefined
						? null
						: proposal.target.querySelector(`:scope > [data-vn-key="${proposal.before}"]`)
				for (const key of proposal.keys)
					proposal.target.insertBefore(
						requireValue(proposal.source.querySelector(`:scope > [data-vn-key="${key}"]`)),
						before,
					)
				return true
			},
			on: {
				start: () => events.handler('start'),
				move: () => events.handler('move'),
				end: () => events.handler('end'),
			},
		})
		const scope = createVeneer(root, { plugins: [plugin] })
		try {
			const drag = requireValue(new VeneerRegistry(document).component(plugin, source))
			Array.from({ length: 5 }, () => drag.refresh())
			expect([commits.count, events.count]).toEqual([0, 0])
			expect(
				Array.from(source.querySelectorAll('button[command]:disabled'), (button) =>
					button.getAttribute('aria-label'),
				),
			).toEqual([
				'Desk lamp --previous',
				'Desk lamp --first',
				'Desk lamp --backward',
				'Desk lamp --forward',
				'Trail boots --backward',
				'Trail boots --forward',
				'Gift wrap --next',
				'Gift wrap --last',
				'Gift wrap --backward',
				'Gift wrap --forward',
			])
			await userEvent.click(
				requireValue(source.querySelector<HTMLElement>('[aria-label="Trail boots --next"]')),
			)
			expect(
				commits.calls.map(([proposal]) => [proposal.anchor, proposal.to, proposal.by]),
			).toEqual([['Trail boots', 2, 'command']])
			expect(events.calls.map(([name]) => name)).toEqual(['start', 'move', 'end'])
			expect(
				Array.from(source.querySelectorAll('button[command]:disabled'), (button) =>
					button.getAttribute('aria-label'),
				),
			).toEqual([
				'Desk lamp --previous',
				'Desk lamp --first',
				'Desk lamp --backward',
				'Desk lamp --forward',
				'Gift wrap --backward',
				'Gift wrap --forward',
				'Trail boots --next',
				'Trail boots --last',
				'Trail boots --backward',
				'Trail boots --forward',
			])
			drag.refresh()
			expect([commits.count, events.count]).toEqual([1, 3])
		} finally {
			await parkPointer()
			scope.destroy()
			root.remove()
		}
	})

	it('follows the selection at each refresh, so a selection at an edge disables its moves past that edge', () => {
		const root = renderDragGroup(['', ''])
		const source = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
		const selected: HTMLElement[] = []
		const drag = createVeneerDrag(source, { limited: true, selection: () => selected })
		try {
			expect(
				Array.from(
					source.querySelectorAll('button[command]:not([command$="ward"]):disabled'),
					(button) => button.getAttribute('aria-label'),
				),
			).toEqual([
				'Desk lamp --previous',
				'Desk lamp --first',
				'Gift wrap --next',
				'Gift wrap --last',
			])
			selected.push(
				requireValue(source.querySelector<HTMLElement>('[aria-label="Trail boots"]')),
				requireValue(source.querySelector<HTMLElement>('[aria-label="Gift wrap"]')),
			)
			// A selection change stays unreflected until the caller refreshes.
			expect(
				requireValue(source.querySelector<HTMLButtonElement>('[aria-label="Trail boots --next"]'))
					.disabled,
			).toBe(false)
			drag.refresh()
			expect(
				Array.from(
					source.querySelectorAll('button[command]:not([command$="ward"]):disabled'),
					(button) => button.getAttribute('aria-label'),
				),
			).toEqual([
				'Desk lamp --previous',
				'Desk lamp --first',
				'Trail boots --next',
				'Trail boots --last',
				'Gift wrap --next',
				'Gift wrap --last',
			])
			selected.splice(0)
			drag.refresh()
			expect(
				Array.from(
					source.querySelectorAll('button[command]:not([command$="ward"]):disabled'),
					(button) => button.getAttribute('aria-label'),
				),
			).toEqual([
				'Desk lamp --previous',
				'Desk lamp --first',
				'Gift wrap --next',
				'Gift wrap --last',
			])
		} finally {
			drag.destroy()
			root.remove()
		}
	})

	it('hands focus to the row grip before it disables the focused command and moves no other focus', async () => {
		const root = renderDragGroup(['', ''])
		const source = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
		const plugin = createVeneerDragPlugin({ limited: true })
		const scope = createVeneer(root, { plugins: [plugin] })
		const grip = requireValue(source.querySelector<HTMLElement>('[aria-label="Move Trail boots"]'))
		const up = requireValue(
			source.querySelector<HTMLButtonElement>('[aria-label="Trail boots --previous"]'),
		)
		const wrap = requireValue(
			source.querySelector<HTMLButtonElement>('[aria-label="Gift wrap --previous"]'),
		)
		const handoffs = createRecorder<readonly [boolean]>()
		grip.addEventListener('focus', () => handoffs.handler(up.disabled))
		try {
			await userEvent.click(up)
			expect(Array.from(source.children, (row) => row.getAttribute('aria-label'))).toEqual([
				'Trail boots',
				'Desk lamp',
				'Gift wrap',
			])
			expect(document.activeElement).toBe(grip)
			expect(handoffs.calls).toEqual([[false]])
			expect(up.disabled).toBe(true)
			// This press leaves its own command live and idles Desk lamp's, which holds no focus.
			await userEvent.click(wrap)
			expect(
				requireValue(source.querySelector<HTMLButtonElement>('[aria-label="Desk lamp --next"]'))
					.disabled,
			).toBe(true)
			expect(document.activeElement).toBe(wrap)
			requireValue(new VeneerRegistry(document).component(plugin, source)).refresh()
			expect(document.activeElement).toBe(wrap)
			expect(handoffs.count).toBe(1)
		} finally {
			await parkPointer()
			scope.destroy()
			root.remove()
		}
	})

	it('reads the previous list live after a cross-list move because one record per document travels with the row', async () => {
		const root = renderDragGroup()
		const source = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
		const target = requireValue(root.querySelector<HTMLElement>('#loading-dock'))
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin({ limited: true })] })
		const backward = requireValue(
			root.querySelector<HTMLButtonElement>('[aria-label="Desk lamp --backward"]'),
		)
		const forward = requireValue(
			root.querySelector<HTMLButtonElement>('[aria-label="Desk lamp --forward"]'),
		)
		const grip = requireValue(root.querySelector<HTMLElement>('[aria-label="Move Desk lamp"]'))
		try {
			expect([backward.disabled, forward.disabled]).toEqual([true, false])
			await userEvent.click(forward)
			expect(backward.closest('[data-vn-drag]')).toBe(target)
			expect([backward.disabled, forward.disabled]).toEqual([false, true])
			expect(document.activeElement).toBe(grip)
			expect(
				Array.from(
					source.querySelectorAll('button[command]:not([command$="ward"]):disabled'),
					(button) => button.getAttribute('aria-label'),
				),
			).toEqual([
				'Trail boots --previous',
				'Trail boots --first',
				'Gift wrap --next',
				'Gift wrap --last',
			])
			await userEvent.click(backward)
			expect(backward.closest('[data-vn-drag]')).toBe(source)
			expect([backward.disabled, forward.disabled]).toEqual([true, false])
			expect(document.activeElement).toBe(grip)
		} finally {
			await parkPointer()
			scope.destroy()
			root.remove()
		}
	})

	it('keeps an authored disabled command disabled while served and after destroy, and restores every engine write', async () => {
		const root = renderDragGroup(['', ''])
		const source = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
		const authored = requireValue(
			source.querySelector<HTMLButtonElement>('[aria-label="Trail boots --next"]'),
		)
		authored.disabled = true
		const plugin = createVeneerDragPlugin({ limited: true })
		const scope = createVeneer(root, { plugins: [plugin] })
		try {
			const drag = requireValue(new VeneerRegistry(document).component(plugin, source))
			await userEvent.click(
				requireValue(source.querySelector<HTMLElement>('[aria-label="Move Trail boots"]')),
			)
			await userEvent.keyboard('{Alt>}{ArrowUp}{/Alt}')
			expect(source.firstElementChild?.getAttribute('aria-label')).toBe('Trail boots')
			expect(
				Array.from(
					source.querySelectorAll('button[command]:not([command$="ward"]):disabled'),
					(button) => button.getAttribute('aria-label'),
				),
			).toEqual([
				'Trail boots --previous',
				'Trail boots --next',
				'Trail boots --first',
				'Gift wrap --next',
				'Gift wrap --last',
			])
			const order = Array.from(source.children)
			expect(source.nextElementSibling?.localName).toBe('output')
			drag.destroy()
			expect(source.nextElementSibling?.localName).not.toBe('output')
			expect(Array.from(source.children)).toEqual(order)
			expect(
				Array.from(source.querySelectorAll('button[command]:disabled'), (button) =>
					button.getAttribute('aria-label'),
				),
			).toEqual(['Trail boots --next'])
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	it('writes no button with availability off: refresh, a command, a key, and a crossing leave every disabled state alone', async () => {
		const root = renderDragGroup()
		const source = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
		const target = requireValue(root.querySelector<HTMLElement>('#loading-dock'))
		const plugin = createVeneerDragPlugin()
		const writes = createRecorder<readonly [number]>()
		const observer = new MutationObserver((records) => writes.handler(records.length))
		observer.observe(root, { subtree: true, attributes: true, attributeFilter: ['disabled'] })
		const scope = createVeneer(root, { plugins: [plugin] })
		try {
			const registry = new VeneerRegistry(document)
			requireValue(registry.component(plugin, source)).refresh()
			requireValue(registry.component(plugin, target)).refresh()
			await userEvent.click(
				requireValue(source.querySelector<HTMLElement>('[aria-label="Desk lamp --next"]')),
			)
			await userEvent.click(
				requireValue(source.querySelector<HTMLElement>('[aria-label="Desk lamp --forward"]')),
			)
			await userEvent.click(
				requireValue(source.querySelector<HTMLElement>('[aria-label="Move Trail boots"]')),
			)
			await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}')
			expect(Array.from(source.children, (row) => row.getAttribute('aria-label'))).toEqual([
				'Gift wrap',
				'Trail boots',
			])
			expect(Array.from(target.children, (row) => row.getAttribute('aria-label'))).toEqual([
				'Garden hose',
				'Desk lamp',
				'Book bundle',
			])
			scope.destroy()
			expect(writes.count + observer.takeRecords().length).toBe(0)
			expect(root.querySelectorAll('button:disabled')).toHaveLength(0)
		} finally {
			await parkPointer()
			observer.disconnect()
			scope.destroy()
			root.remove()
		}
	})

	it('resolves availability as default, plugin option, host markup, then factory option', () => {
		const root = renderDragGroup(['', ''])
		const source = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
		const target = requireValue(root.querySelector<HTMLElement>('#loading-dock'))
		source.setAttribute('data-vn-limited', '')
		const scope = createVeneer(root, {
			plugins: [createVeneerDragPlugin({ limited: false })],
		})
		const lamp = requireValue(
			source.querySelector<HTMLButtonElement>('[aria-label="Desk lamp --previous"]'),
		)
		const hose = requireValue(
			target.querySelector<HTMLButtonElement>('[aria-label="Garden hose --previous"]'),
		)
		const built: VeneerDragInterface[] = []
		try {
			expect([lamp.disabled, hose.disabled]).toEqual([true, false])
			built.push(createVeneerDrag(source, { limited: false }))
			expect(lamp.disabled).toBe(false)
			built.push(createVeneerDrag(target, { limited: true }))
			expect(hose.disabled).toBe(true)
			for (const drag of built) drag.refresh()
			expect([lamp.disabled, hose.disabled]).toEqual([false, true])
		} finally {
			for (const drag of built) drag.destroy()
			scope.destroy()
			root.remove()
		}
	})

	it('recomputes a model-owned peer when a later host of its group constructs and crosses into it', async () => {
		const root = renderDragGroup(undefined, '', true)
		const target = requireValue(root.querySelector<HTMLElement>('#loading-dock'))
		const commits = createRecorder<readonly [VeneerDragProposal]>()
		const scope = createVeneer(root, {
			plugins: [
				createVeneerDragPlugin({
					limited: true,
					commit: (proposal) => {
						commits.handler(proposal)
						proposal.target.insertBefore(
							requireValue(
								proposal.source.querySelector(`:scope > [data-vn-key="${proposal.anchor}"]`),
							),
							proposal.target.children[proposal.to] ?? null,
						)
						return true
					},
				}),
			],
		})
		const backward = requireValue(
			root.querySelector<HTMLButtonElement>('[aria-label="Desk lamp --backward"]'),
		)
		const forward = requireValue(
			root.querySelector<HTMLButtonElement>('[aria-label="Desk lamp --forward"]'),
		)
		try {
			expect([backward.disabled, forward.disabled]).toEqual([true, false])
			await userEvent.click(forward)
			expect(commits.count).toBe(1)
			expect(forward.closest('[data-vn-drag]')).toBe(target)
			expect([backward.disabled, forward.disabled]).toEqual([false, true])
		} finally {
			await parkPointer()
			scope.destroy()
			root.remove()
		}
	})

	it('constructs no peer to read availability and passes availability to the peer a crossing constructs', async () => {
		const root = renderDragGroup()
		const source = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
		const target = requireValue(root.querySelector<HTMLElement>('#loading-dock'))
		const item = requireValue(source.querySelector<HTMLElement>('[aria-label="Desk lamp"]'))
		const backward = requireValue(
			item.querySelector<HTMLButtonElement>('[aria-label="Desk lamp --backward"]'),
		)
		const forward = requireValue(
			item.querySelector<HTMLButtonElement>('[aria-label="Desk lamp --forward"]'),
		)
		const plugin = createVeneerDragPlugin()
		const registry = new VeneerRegistry(document)
		const drag = createVeneerDrag(source, { limited: true })
		// The plain context routes nothing, so the consumer hands the command click to the controller.
		source.addEventListener('click', (event) => drag.receive(event, item))
		try {
			expect(registry.component(plugin, target)).toBeUndefined()
			expect([backward.disabled, forward.disabled]).toEqual([true, false])
			await userEvent.click(forward)
			expect(item.parentElement).toBe(target)
			expect(registry.component(plugin, target)?.destroyed).toBe(false)
			expect([backward.disabled, forward.disabled]).toEqual([false, true])
			drag.destroy()
			expect(root.querySelectorAll('button:disabled')).toHaveLength(0)
		} finally {
			await parkPointer()
			drag.destroy()
			root.remove()
		}
	})

	it('resyncs a host when it mounts and its group peer with it', async () => {
		const root = renderDragGroup()
		const source = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
		const target = requireValue(root.querySelector<HTMLElement>('#loading-dock'))
		target.remove()
		const second = createVeneerDrag(target, { limited: true })
		const first = createVeneerDrag(source, { limited: true })
		const lamp = requireValue(
			source.querySelector<HTMLButtonElement>('[aria-label="Desk lamp --forward"]'),
		)
		const hose = requireValue(
			target.querySelector<HTMLButtonElement>('[aria-label="Garden hose --backward"]'),
		)
		try {
			expect([lamp.disabled, hose.disabled]).toEqual([true, true])
			root.append(target)
			await waitForCondition(
				'the mounted host and its peer resync',
				() => !lamp.disabled && !hose.disabled,
			)
			expect(
				Array.from(root.querySelectorAll('button[command$="ward"]:disabled'), (button) =>
					button.getAttribute('aria-label'),
				),
			).toEqual([
				'Desk lamp --backward',
				'Trail boots --backward',
				'Gift wrap --backward',
				'Garden hose --forward',
				'Book bundle --forward',
			])
		} finally {
			first.destroy()
			second.destroy()
			root.remove()
		}
	})

	it('keeps a second document independent: its group, its writes, and its teardown', () => {
		const root = renderDragGroup()
		const frame = document.createElement('iframe')
		document.body.append(frame)
		const other = requireValue(frame.contentDocument)
		other.body.innerHTML = root.innerHTML
		for (const host of other.querySelectorAll('[data-vn-drag]'))
			host.setAttribute('data-vn-limited', '')
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin({ limited: true })] })
		const nested = createVeneer(other, { plugins: [createVeneerDragPlugin()] })
		const forward = requireValue(
			other.querySelector<HTMLButtonElement>('[aria-label="Desk lamp --forward"]'),
		)
		try {
			expect(forward.disabled).toBe(false)
			forward.click()
			expect(forward.closest('[data-vn-drag]')?.id).toBe('loading-dock')
			expect(
				Array.from(other.querySelectorAll('button[command$="ward"]:disabled'), (button) =>
					button.getAttribute('aria-label'),
				),
			).toEqual([
				'Trail boots --backward',
				'Gift wrap --backward',
				'Desk lamp --forward',
				'Garden hose --forward',
				'Book bundle --forward',
			])
			expect(
				Array.from(root.querySelectorAll('button[command$="ward"]:disabled'), (button) =>
					button.getAttribute('aria-label'),
				),
			).toEqual([
				'Desk lamp --backward',
				'Trail boots --backward',
				'Gift wrap --backward',
				'Garden hose --forward',
				'Book bundle --forward',
			])
			nested.destroy()
			expect(other.querySelectorAll('button:disabled')).toHaveLength(0)
			expect(root.querySelectorAll('button:disabled')).toHaveLength(13)
			scope.destroy()
			expect(root.querySelectorAll('button:disabled')).toHaveLength(0)
		} finally {
			nested.destroy()
			scope.destroy()
			frame.remove()
			root.remove()
		}
	})

	it('writes no button after a grip focus listener destroys the controller during the handoff', () => {
		const root = renderDragGroup(['', ''])
		const source = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
		const selected: HTMLElement[] = []
		const drag = createVeneerDrag(source, { limited: true, selection: () => selected })
		const grip = requireValue(source.querySelector<HTMLElement>('[aria-label="Move Trail boots"]'))
		const next = requireValue(
			source.querySelector<HTMLButtonElement>('[aria-label="Trail boots --next"]'),
		)
		grip.addEventListener('focus', () => drag.destroy())
		try {
			next.focus()
			selected.push(
				...Array.from(source.children).filter((child): child is HTMLElement =>
					engines.isHTMLElement(child),
				),
			)
			drag.refresh()
			expect(drag.destroyed).toBe(true)
			expect(document.activeElement).toBe(grip)
			expect(root.querySelectorAll('button:disabled')).toHaveLength(0)
		} finally {
			drag.destroy()
			root.remove()
		}
	})

	it('returns a row to its authored state when it crosses into a host without availability, so destroying the source leaves no engine write', async () => {
		const root = renderDragGroup()
		const source = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
		source.setAttribute('data-vn-limited', '')
		requireValue(
			source.querySelector<HTMLButtonElement>('[aria-label="Desk lamp --last"]'),
		).disabled = true
		const plugin = createVeneerDragPlugin()
		const scope = createVeneer(root, { plugins: [plugin] })
		const forward = requireValue(
			source.querySelector<HTMLButtonElement>('[aria-label="Desk lamp --forward"]'),
		)
		try {
			expect(
				requireValue(root.querySelector<HTMLButtonElement>('[aria-label="Desk lamp --backward"]'))
					.disabled,
			).toBe(true)
			await userEvent.click(forward)
			expect(forward.closest('[data-vn-drag]')?.id).toBe('loading-dock')
			expect(
				Array.from(root.querySelectorAll('button:disabled'), (button) =>
					button.getAttribute('aria-label'),
				),
			).toEqual([
				'Trail boots --previous',
				'Trail boots --first',
				'Trail boots --backward',
				'Gift wrap --next',
				'Gift wrap --last',
				'Gift wrap --backward',
				'Desk lamp --last',
			])
			requireValue(new VeneerRegistry(document).component(plugin, source)).destroy()
			expect(
				Array.from(root.querySelectorAll('button:disabled'), (button) =>
					button.getAttribute('aria-label'),
				),
			).toEqual(['Desk lamp --last'])
		} finally {
			await parkPointer()
			scope.destroy()
			root.remove()
		}
	})

	it('recomputes no peer when a host without availability constructs or mounts, and recomputes it when a host with availability does', async () => {
		const root = renderDragGroup()
		const source = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
		const target = requireValue(root.querySelector<HTMLElement>('#loading-dock'))
		const reads = createRecorder<readonly [HTMLElement]>()
		const peer = createVeneerDrag(source, {
			limited: true,
			selection: (host) => {
				reads.handler(host)
				return []
			},
		})
		const baseline = reads.count
		target.remove()
		const built: VeneerDragInterface[] = [createVeneerDrag(target)]
		try {
			root.append(target)
			await waitForDelay(0)
			expect(reads.count).toBe(baseline)
			// Control: a host with availability that constructs, then mounts, recomputes its peer each time.
			for (const drag of built) drag.destroy()
			target.remove()
			built.push(createVeneerDrag(target, { limited: true }))
			expect(reads.count).toBe(baseline + 3)
			root.append(target)
			await waitForDelay(0)
			expect(reads.count).toBe(baseline + 6)
		} finally {
			for (const drag of built) drag.destroy()
			peer.destroy()
			root.remove()
		}
	})

	it('releases the document observer when a host is destroyed, so a later remount recomputes no peer', async () => {
		const root = renderDragGroup()
		const source = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
		const target = requireValue(root.querySelector<HTMLElement>('#loading-dock'))
		const reads = createRecorder<readonly [HTMLElement]>()
		const peer = createVeneerDrag(source, {
			limited: true,
			selection: (host) => {
				reads.handler(host)
				return []
			},
		})
		const drag = createVeneerDrag(target, { limited: true })
		const baseline = reads.count
		try {
			drag.destroy()
			expect(target.querySelectorAll('button:disabled')).toHaveLength(0)
			// Each step yields, so an observer would read the unmount and then the mount.
			target.remove()
			await waitForDelay(0)
			root.append(target)
			await waitForDelay(0)
			expect(reads.count).toBe(baseline)
		} finally {
			drag.destroy()
			peer.destroy()
			root.remove()
		}
	})

	it('releases the document observer when a scope is destroyed, so a later remount recomputes no peer', async () => {
		const root = renderDragGroup()
		const source = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
		const target = requireValue(root.querySelector<HTMLElement>('#loading-dock'))
		const reads = createRecorder<readonly [HTMLElement]>()
		const peer = createVeneerDrag(source, {
			limited: true,
			selection: (host) => {
				reads.handler(host)
				return []
			},
		})
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin({ limited: true })] })
		const baseline = reads.count
		try {
			expect(
				requireValue(
					target.querySelector<HTMLButtonElement>('[aria-label="Garden hose --forward"]'),
				).disabled,
			).toBe(true)
			scope.destroy()
			expect(peer.destroyed).toBe(false)
			expect(target.querySelectorAll('button:disabled')).toHaveLength(0)
			// Each step yields, so an observer would read the unmount and then the mount.
			target.remove()
			await waitForDelay(0)
			root.append(target)
			await waitForDelay(0)
			expect(reads.count).toBe(baseline)
		} finally {
			scope.destroy()
			peer.destroy()
			root.remove()
		}
	})

	it('lands ten of ten real pointer drops across the rows of a flex-wrap and a CSS grid host, the uneven last row included', async () => {
		// Seven 80 × 60 tiles sit four to a row with 10-pixel gaps, so the second row holds three and
		// leaves its fourth cell empty. Each point is relative to the host's top-left corner, and each
		// insert names the tile that carries the line and its edge.
		const drops = [
			{ source: 0, x: 110, y: 100, order: [2, 3, 4, 5, 1, 6, 7], insert: ['6', 'left'] },
			{ source: 6, x: 100, y: 30, order: [1, 7, 2, 3, 4, 5, 6], insert: ['2', 'left'] },
			{ source: 1, x: 310, y: 100, order: [1, 3, 4, 5, 6, 7, 2], insert: ['7', 'right'] },
			{ source: 5, x: 340, y: 30, order: [1, 2, 3, 4, 6, 5, 7], insert: ['4', 'right'] },
			{ source: 3, x: 150, y: 100, order: [1, 2, 3, 5, 6, 4, 7], insert: ['7', 'left'] },
		]
		const layouts = [
			'display:flex;flex-wrap:wrap;gap:10px',
			'display:grid;grid-template-columns:repeat(4,80px);gap:10px',
		]
		const results: Array<{ order: readonly number[]; insert: readonly string[] }> = []
		for (const layout of layouts) {
			for (const drop of drops) {
				const root = render(
					`<div data-vn-drag data-vn-layout="grid" style="position:fixed;top:20px;left:20px;width:355px;${layout}">${Array.from({ length: 7 }, (_, index) => `<div draggable="true" style="width:80px;height:60px">${index + 1}</div>`).join('')}</div>`,
				)
				const host = requireValue(root.querySelector<HTMLElement>('[data-vn-drag]'))
				const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
				try {
					await startNativeDrag(requireValue(host.children[drop.source]))
					await moveNativeDrag(host, { x: drop.x, y: drop.y })
					await waitForCondition(
						'the hover writes an insertion edge',
						() => host.querySelector('[data-vn-insert]') !== null,
					).catch(() => undefined)
					const marked = host.querySelector('[data-vn-insert]')
					const insert = [marked?.textContent ?? '', marked?.getAttribute('data-vn-insert') ?? '']
					await sendProtocol('Input.dispatchMouseEvent', {
						type: 'mouseReleased',
						...readProtocolPoint(host, { x: drop.x, y: drop.y }),
						button: 'left',
						buttons: 0,
						clickCount: 1,
					})
					results.push({
						order: Array.from(host.children, (child) => Number(child.textContent)),
						insert,
					})
				} finally {
					await releaseNativeDrag()
					scope.destroy()
					root.remove()
				}
			}
		}
		const expected = [...drops, ...drops].map(({ order, insert }) => ({ order, insert }))
		console.info(
			JSON.stringify({
				drops: results.length,
				landed: results.filter(({ order }, index) =>
					order.every((value, position) => value === expected[index]?.order[position]),
				).length,
			}),
		)
		expect(results).toEqual(expected)
	})

	it('drops by the mirrored slot and marks the row end from the right on an RTL grid host', async () => {
		// On an RTL host the rows fill from the right, so the empty cell of the uneven last row sits at
		// the left, past the last tile's trailing edge.
		const root = render(
			`<div data-vn-drag data-vn-layout="grid" style="position:fixed;top:20px;left:20px;width:355px;display:flex;flex-wrap:wrap;gap:10px;direction:rtl">${Array.from({ length: 7 }, (_, index) => `<div draggable="true" style="width:80px;height:60px">${index + 1}</div>`).join('')}</div>`,
		)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-drag]'))
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
		try {
			await startNativeDrag(requireValue(host.firstElementChild))
			await moveNativeDrag(host, { x: 60, y: 100 })
			await waitForCondition(
				'the hover writes an insertion edge',
				() => host.querySelector('[data-vn-insert]') !== null,
			).catch(() => undefined)
			const marked = host.querySelector('[data-vn-insert]')
			expect([marked?.textContent, marked?.getAttribute('data-vn-insert')]).toEqual(['7', 'left'])
			await sendProtocol('Input.dispatchMouseEvent', {
				type: 'mouseReleased',
				...readProtocolPoint(host, { x: 60, y: 100 }),
				button: 'left',
				buttons: 0,
				clickCount: 1,
			})
			expect(Array.from(host.children, (child) => Number(child.textContent))).toEqual([
				2, 3, 4, 5, 6, 7, 1,
			])
		} finally {
			await releaseNativeDrag()
			scope.destroy()
			root.remove()
		}
	})

	it('drops by the geometry after a resize during the drag, not the geometry the drag started on', async () => {
		const root = render(
			`<div data-vn-drag data-vn-layout="grid" style="position:fixed;top:20px;left:20px;width:355px;display:flex;flex-wrap:wrap;gap:10px">${Array.from({ length: 7 }, (_, index) => `<div draggable="true" style="width:80px;height:60px">${index + 1}</div>`).join('')}</div>`,
		)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-drag]'))
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
		try {
			await startNativeDrag(requireValue(host.lastElementChild))
			await moveNativeDrag(host, { x: 100, y: 30 })
			await waitForCondition(
				'the first hover marks the second tile',
				() => host.children[1]?.getAttribute('data-vn-insert') === 'left',
			)
			// Three tiles now fit a row, so the point below sits on the fifth tile, not the sixth.
			host.style.width = '265px'
			await moveNativeDrag(host, { x: 100, y: 100 })
			await sendProtocol('Input.dispatchMouseEvent', {
				type: 'mouseReleased',
				...readProtocolPoint(host, { x: 100, y: 100 }),
				button: 'left',
				buttons: 0,
				clickCount: 1,
			})
			expect(Array.from(host.children, (child) => Number(child.textContent))).toEqual([
				1, 2, 3, 4, 7, 5, 6,
			])
		} finally {
			await releaseNativeDrag()
			scope.destroy()
			root.remove()
		}
	})

	it('groups tiles of varied heights into one rendered row by vertical overlap under a real pointer drop', async () => {
		// Centered tiles of three heights share no top. The drop point lies below the two short tiles of
		// the first row and inside the tall tile's extent, nearer that row's center than the next row's.
		const heights = [40, 100, 60, 40, 40, 40, 40]
		const root = render(
			`<div data-vn-drag data-vn-layout="grid" style="position:fixed;top:20px;left:20px;width:265px;display:flex;flex-wrap:wrap;align-items:center;gap:10px">${heights.map((height, index) => `<div draggable="true" style="width:80px;height:${height}px">${index + 1}</div>`).join('')}</div>`,
		)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-drag]'))
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
		try {
			const origin = host.getBoundingClientRect()
			expect(
				Array.from(host.children, (child) => child.getBoundingClientRect().top - origin.top),
			).toEqual([30, 0, 20, 110, 110, 110, 160])
			await startNativeDrag(requireValue(host.lastElementChild))
			await moveNativeDrag(host, { x: 200, y: 85 })
			await sendProtocol('Input.dispatchMouseEvent', {
				type: 'mouseReleased',
				...readProtocolPoint(host, { x: 200, y: 85 }),
				button: 'left',
				buttons: 0,
				clickCount: 1,
			})
			expect(Array.from(host.children, (child) => Number(child.textContent))).toEqual([
				1, 2, 7, 3, 4, 5, 6,
			])
		} finally {
			await releaseNativeDrag()
			scope.destroy()
			root.remove()
		}
	})

	it('steps a grid tile one visual neighbor with Alt+ArrowLeft and Alt+ArrowRight, mirrored under RTL, and keeps its command buttons in DOM order', async () => {
		for (const direction of ['ltr', 'rtl']) {
			const root = render(
				`<div id="tiles" data-vn-drag data-vn-layout="grid" style="position:fixed;top:20px;left:20px;width:355px;display:flex;flex-wrap:wrap;gap:10px;direction:${direction}">${Array.from({ length: 7 }, (_, index) => `<div style="width:80px;height:60px"><span draggable="true" tabindex="0">${index + 1}</span><button type="button" command="--next" commandfor="tiles" aria-label="Move ${index + 1} next"></button></div>`).join('')}</div>`,
			)
			const host = requireValue(root.querySelector<HTMLElement>('[data-vn-drag]'))
			const moves = createRecorder<readonly [VeneerDragEventMap['move']]>()
			const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
			const drag = createVeneerDrag(host, { on: { move: moves.handler } })
			try {
				const grip = requireValue(host.children[1]?.querySelector<HTMLElement>('[draggable]'))
				const before = grip.getBoundingClientRect().left
				grip.focus()
				// The key toward the row's reading end moves the tile one place later in DOM order.
				await userEvent.keyboard(
					direction === 'rtl' ? '{Alt>}{ArrowLeft}{/Alt}' : '{Alt>}{ArrowRight}{/Alt}',
				)
				expect([
					direction,
					Array.from(host.children, (child) => Number(child.textContent)),
				]).toEqual([direction, [1, 3, 2, 4, 5, 6, 7]])
				// The tile moved toward the row's reading end: left on an RTL host, right otherwise.
				expect([direction, grip.getBoundingClientRect().left < before]).toEqual([
					direction,
					direction === 'rtl',
				])
				expect(document.activeElement).toBe(grip)
				await userEvent.keyboard(
					direction === 'rtl' ? '{Alt>}{ArrowRight}{/Alt}' : '{Alt>}{ArrowLeft}{/Alt}',
				)
				expect([
					direction,
					Array.from(host.children, (child) => Number(child.textContent)),
				]).toEqual([direction, [1, 2, 3, 4, 5, 6, 7]])
				expect(moves.calls.map(([event]) => [event.detail.to, event.detail.by])).toEqual([
					[2, 'keyboard'],
					[1, 'keyboard'],
				])
				// The fourth tile ends the first row; its next command takes the next tile in DOM order,
				// the first of the second row.
				await userEvent.click(
					requireValue(host.querySelector<HTMLButtonElement>('[aria-label="Move 4 next"]')),
				)
				expect([
					direction,
					Array.from(host.children, (child) => Number(child.textContent)),
				]).toEqual([direction, [1, 2, 3, 5, 4, 6, 7]])
			} finally {
				drag.destroy()
				scope.destroy()
				root.remove()
			}
		}
	})

	it('moves a grid tile into the place of the nearest center in the rendered row below or above, and claims the chord at the last and first rows without a move', async () => {
		const root = render(
			`<div data-vn-drag data-vn-layout="grid" style="position:fixed;top:20px;left:20px;width:355px;display:flex;flex-wrap:wrap;gap:10px">${Array.from({ length: 7 }, (_, index) => `<div style="width:80px;height:60px"><span draggable="true" tabindex="0">${index + 1}</span></div>`).join('')}</div>`,
		)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-drag]'))
		const moves = createRecorder<readonly [VeneerDragEventMap['move']]>()
		const keys = createRecorder<readonly [KeyboardEvent]>()
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
		const drag = createVeneerDrag(host, { on: { move: moves.handler } })
		document.addEventListener('keydown', keys.handler)
		try {
			const tile = requireValue(host.children[1])
			const grip = requireValue(tile.querySelector<HTMLElement>('[draggable]'))
			const origin = host.getBoundingClientRect()
			grip.focus()
			await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}')
			expect(Array.from(host.children, (child) => Number(child.textContent))).toEqual([
				1, 3, 4, 5, 6, 2, 7,
			])
			// The second tile now sits second in the second row.
			const below = tile.getBoundingClientRect()
			expect([below.left - origin.left, below.top - origin.top]).toEqual([90, 70])
			expect(document.activeElement).toBe(grip)
			await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}')
			await userEvent.keyboard('{Alt>}{ArrowUp}{/Alt}')
			expect(Array.from(host.children, (child) => Number(child.textContent))).toEqual([
				1, 2, 3, 4, 5, 6, 7,
			])
			await userEvent.keyboard('{Alt>}{ArrowUp}{/Alt}')
			expect(Array.from(host.children, (child) => Number(child.textContent))).toEqual([
				1, 2, 3, 4, 5, 6, 7,
			])
			expect(moves.calls.map(([event]) => [event.detail.from, event.detail.to])).toEqual([
				[[1], 5],
				[[5], 1],
			])
			// Each of the four chords was claimed, the two at the last and first rows included.
			expect(
				keys.calls.filter(([event]) => event.key.startsWith('Arrow') && event.defaultPrevented),
			).toHaveLength(4)
		} finally {
			document.removeEventListener('keydown', keys.handler)
			drag.destroy()
			scope.destroy()
			root.remove()
		}
	})

	it('keys a CSS grid host by its rendered rows, mirrored under RTL: Alt+ArrowLeft and Alt+ArrowRight step one tile in DOM order, and Alt+ArrowUp and Alt+ArrowDown move between rows', async () => {
		// A CSS grid host computes no flex axis, so its keys come from the grid layout alone.
		for (const direction of ['ltr', 'rtl']) {
			const root = render(
				`<div data-vn-drag data-vn-layout="grid" style="position:fixed;top:20px;left:20px;display:grid;grid-template-columns:repeat(4,80px);gap:10px;direction:${direction}">${Array.from({ length: 7 }, (_, index) => `<div style="height:60px"><span draggable="true" tabindex="0">${index + 1}</span></div>`).join('')}</div>`,
			)
			const host = requireValue(root.querySelector<HTMLElement>('[data-vn-drag]'))
			const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
			try {
				requireValue(host.children[1]?.querySelector<HTMLElement>('[draggable]')).focus()
				// The key toward the row's reading end steps the tile one place later in DOM order.
				await userEvent.keyboard(
					direction === 'rtl' ? '{Alt>}{ArrowLeft}{/Alt}' : '{Alt>}{ArrowRight}{/Alt}',
				)
				expect([
					direction,
					Array.from(host.children, (child) => Number(child.textContent)),
				]).toEqual([direction, [1, 3, 2, 4, 5, 6, 7]])
				await userEvent.keyboard(
					direction === 'rtl' ? '{Alt>}{ArrowRight}{/Alt}' : '{Alt>}{ArrowLeft}{/Alt}',
				)
				expect([
					direction,
					Array.from(host.children, (child) => Number(child.textContent)),
				]).toEqual([direction, [1, 2, 3, 4, 5, 6, 7]])
				// The second tile takes the second place of the row below, and back.
				await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}')
				expect([
					direction,
					Array.from(host.children, (child) => Number(child.textContent)),
				]).toEqual([direction, [1, 3, 4, 5, 6, 2, 7]])
				await userEvent.keyboard('{Alt>}{ArrowUp}{/Alt}')
				expect([
					direction,
					Array.from(host.children, (child) => Number(child.textContent)),
				]).toEqual([direction, [1, 2, 3, 4, 5, 6, 7]])
			} finally {
				scope.destroy()
				root.remove()
			}
		}
	})

	it('resolves layout as default, plugin option, host markup, then factory option, and reports it through the registry', () => {
		const root = render(
			['', ' data-vn-layout="linear"', ' data-vn-layout="grid"', ' data-vn-layout="masonry"']
				.map((markup) => `<ul data-vn-drag${markup}><li draggable="true">Item</li></ul>`)
				.join(''),
		)
		const hosts = Array.from(root.querySelectorAll<HTMLElement>('[data-vn-drag]'))
		const linear = requireValue(hosts[1])
		const grid = requireValue(hosts[2])
		const registry = new VeneerRegistry(document)
		const plugin = createVeneerDragPlugin()
		const built: VeneerDragInterface[] = []
		try {
			built.push(createVeneerDrag(requireValue(hosts[0])), createVeneerDrag(grid))
			expect(built.map((drag) => drag.layout)).toEqual(['linear', 'grid'])
			for (const drag of built.splice(0)) drag.destroy()
			for (const [layout, expected] of [
				['linear', ['linear', 'linear', 'grid', 'linear']],
				['grid', ['grid', 'linear', 'grid', 'grid']],
			] as const) {
				const scope = createVeneer(root, { plugins: [createVeneerDragPlugin({ layout })] })
				try {
					expect([layout, hosts.map((host) => registry.component(plugin, host)?.layout)]).toEqual([
						layout,
						expected,
					])
				} finally {
					scope.destroy()
				}
			}
			built.push(
				createVeneerDrag(grid, { layout: 'linear' }),
				createVeneerDrag(linear, { layout: 'grid' }),
			)
			expect(hosts.map((host) => registry.component(plugin, host)?.layout)).toEqual([
				undefined,
				'grid',
				'linear',
				undefined,
			])
		} finally {
			for (const drag of built) drag.destroy()
			root.remove()
		}
	})

	it("builds the peer a crossing constructs from its own host's layout markup, not from its creator's layout", async () => {
		for (const [creator, markup] of [
			['grid', 'linear'],
			['linear', 'grid'],
		] as const) {
			const root = renderDragGroup()
			const source = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
			const target = requireValue(root.querySelector<HTMLElement>('#loading-dock'))
			target.setAttribute('data-vn-layout', markup)
			const item = requireValue(source.querySelector<HTMLElement>('[aria-label="Desk lamp"]'))
			const forward = requireValue(
				item.querySelector<HTMLButtonElement>('[aria-label="Desk lamp --forward"]'),
			)
			const plugin = createVeneerDragPlugin()
			const registry = new VeneerRegistry(document)
			const drag = createVeneerDrag(source, { layout: creator })
			// The plain context routes nothing, so the consumer hands the command click to the controller.
			source.addEventListener('click', (event) => drag.receive(event, item))
			try {
				expect(registry.component(plugin, target)).toBeUndefined()
				await userEvent.click(forward)
				expect(item.parentElement).toBe(target)
				expect([drag.layout, registry.component(plugin, target)?.layout]).toEqual([creator, markup])
			} finally {
				await parkPointer()
				drag.destroy()
				root.remove()
			}
		}
	})

	it.each(['mouse', 'touch', 'pen'] as const)(
		'paints a host that refuses the members in danger while a %s drag is over it, and says the reason after the drop',
		async (input) => {
			const root = renderDragGroup()
			document.body.append(root)
			const source = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
			const target = requireValue(root.querySelector<HTMLElement>('#loading-dock'))
			target.classList.add('drag-success')
			for (const handle of root.querySelectorAll<HTMLElement>('[draggable]'))
				handle.style.touchAction = 'none'
			const item = requireValue(source.querySelector<HTMLElement>('li'))
			const grip = requireValue(item.querySelector<HTMLElement>('[draggable]'))
			const orders = [readDragNames(source), readDragNames(target)]
			const crossings = createRecorder<readonly [VeneerDragTransfer]>()
			const moves = createRecorder<readonly [VeneerDragEventMap['move']]>()
			const ends = createRecorder<readonly [VeneerDragEventMap['end']]>()
			const scope = createVeneer(root, {
				plugins: [
					createVeneerDragPlugin({
						refuse: (crossing) => {
							crossings.handler(crossing)
							return 'The dock is full.'
						},
						on: { move: moves.handler, end: ends.handler },
					}),
				],
			})
			try {
				await DRAG_INPUT_ACTIONS[input].grab(grip)
				await waitForCondition('the item is held', () => item.hasAttribute('data-vn-grabbed'))
				await DRAG_INPUT_ACTIONS[input].hover(target)
				await waitForCondition('the drag is over the dock', () =>
					target.hasAttribute('data-vn-over'),
				)
				expect([...target.classList]).toStrictEqual(['drag-danger'])
				expect(root.querySelector('[data-vn-insert]')).toBeNull()
				await DRAG_INPUT_ACTIONS[input].drop(target)
				await waitForCondition('the refused gesture ends', () => ends.count === 1)
				expect([readDragNames(source), readDragNames(target)]).toStrictEqual(orders)
				expect([...target.classList]).toStrictEqual(['drag-success'])
				expect(root.querySelector('[data-vn-grabbed], [data-vn-insert], [data-vn-over]')).toBeNull()
				expect(moves.count).toBe(0)
				expect(ends.calls[0]?.[0].detail.outcome).toBe('unchanged')
				await expect.poll(() => target.nextElementSibling?.textContent).toBe('The dock is full.')
				expect(source.nextElementSibling?.textContent).toBe('')
				const [crossing] = requireValue(crossings.calls[0])
				expect(crossing).toStrictEqual({ anchor: item, members: [item], source, target })
				expect(Object.isFrozen(crossing)).toBe(true)
			} finally {
				await releaseNativeDrag()
				await releaseTouchDrag()
				scope.destroy()
				root.remove()
			}
		},
	)

	it('returns the drag class of a host when refused members leave it for a host that admits them', async () => {
		const { root, source, target, item, grip } = renderTouchGroup()
		target.classList.add('drag-dark')
		document.body.append(root)
		const scope = createVeneer(root, {
			plugins: [
				createVeneerDragPlugin({
					refuse: ({ target: host }) => (host === target ? 'The dock is full.' : undefined),
				}),
			],
		})
		try {
			await startTouchDrag(grip)
			await moveTouchDrag(target, { x: 120, y: 30 })
			expect([...target.classList]).toStrictEqual(['drag-danger'])
			await moveTouchDrag(source, { x: 120, y: 110 })
			expect([...target.classList]).toStrictEqual(['drag-dark'])
			expect(target.hasAttribute('data-vn-over')).toBe(false)
			expect(source.hasAttribute('data-vn-over')).toBe(true)
			await sendTouch('touchEnd')
			await waitForCondition('the row lands in its own list', () => source.lastChild === item)
			expect(target.nextElementSibling?.textContent).toBe('')
		} finally {
			await releaseTouchDrag()
			scope.destroy()
			root.remove()
		}
	})

	it('refuses a crossing key and a transfer command with the reason, keeps the focus, and asks nothing about a step inside the list', async () => {
		const root = renderDragGroup()
		document.body.append(root)
		const source = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
		const target = requireValue(root.querySelector<HTMLElement>('#loading-dock'))
		const item = requireValue(source.querySelector<HTMLElement>('li'))
		const grip = requireValue(item.querySelector<HTMLElement>('[draggable]'))
		const forward = requireValue(
			item.querySelector<HTMLButtonElement>('[aria-label="Desk lamp --forward"]'),
		)
		const asks = createRecorder<readonly [VeneerDragTransfer]>()
		const events = createRecorder<readonly [Event]>()
		for (const name of Object.values(VENEER_DRAG_EVENTS))
			root.addEventListener(name, events.handler)
		const scope = createVeneer(root, {
			plugins: [
				createVeneerDragPlugin({
					refuse: (crossing) => {
						asks.handler(crossing)
						return 'The dock is full.'
					},
				}),
			],
		})
		try {
			// With availability off, the press stays open and its answer says why.
			expect(forward.disabled).toBe(false)
			expect(asks.count).toBe(0)
			grip.focus()
			await userEvent.keyboard('{Alt>}{ArrowRight}{/Alt}')
			await expect.poll(() => target.nextElementSibling?.textContent).toBe('The dock is full.')
			expect(document.activeElement).toBe(grip)
			await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}')
			expect(readDragNames(source)).toStrictEqual(['Trail boots', 'Desk lamp', 'Gift wrap'])
			await userEvent.click(forward)
			expect(document.activeElement).toBe(forward)
			expect(item.parentElement).toBe(source)
			expect(asks.count).toBe(2)
			expect(events.calls.map(([event]) => event.type)).toStrictEqual([
				VENEER_DRAG_EVENTS.start,
				VENEER_DRAG_EVENTS.end,
				VENEER_DRAG_EVENTS.start,
				VENEER_DRAG_EVENTS.move,
				VENEER_DRAG_EVENTS.end,
				VENEER_DRAG_EVENTS.start,
				VENEER_DRAG_EVENTS.end,
			])
			await expect.poll(() => target.nextElementSibling?.textContent).toBe('The dock is full.')
			// The reason counts the rows of the host, so it leaves with the first change to them.
			requireValue(target.lastElementChild).remove()
			await expect.poll(() => target.nextElementSibling?.textContent).toBe('')
			// The refusal of the plugin guards each list, so the way back is refused too.
			const hose = requireValue(target.querySelector<HTMLElement>('li'))
			await userEvent.click(requireValue(hose.querySelector('[command="--backward"]')))
			expect(hose.parentElement).toBe(target)
			expect(asks.calls.at(-1)?.[0]).toMatchObject({ source: target, target: source })
			await expect.poll(() => source.nextElementSibling?.textContent).toBe('The dock is full.')
		} finally {
			await parkPointer()
			scope.destroy()
			root.remove()
		}
	})

	it('hands the refusal to the peer a crossing constructs, and takes the members it admits', async () => {
		const root = renderDragGroup()
		document.body.append(root)
		const source = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
		const target = requireValue(root.querySelector<HTMLElement>('#loading-dock'))
		const items = [...source.querySelectorAll<HTMLElement>('li')]
		const registry = new VeneerRegistry(document)
		const plugin = createVeneerDragPlugin()
		const drag = createVeneerDrag(source, {
			refuse: ({ members, target: host }) =>
				host.children.length + members.length > 3 ? 'The dock holds 3 parcels at most.' : undefined,
		})
		source.addEventListener('click', (event) => {
			const row = items.find((item) => event.target instanceof Node && item.contains(event.target))
			drag.receive(event, requireValue(row))
		})
		try {
			expect(registry.component(plugin, target)).toBeUndefined()
			for (const item of items.slice(0, 2))
				await userEvent.click(requireValue(item.querySelector('[command="--forward"]')))
			expect(items.map((item) => item.parentElement)).toStrictEqual([target, source, source])
			await expect
				.poll(() => target.nextElementSibling?.textContent)
				.toBe('The dock holds 3 parcels at most.')
		} finally {
			await parkPointer()
			drag.destroy()
			root.remove()
		}
	})

	it('contains a throwing refusal, releases the session, and permits a later step', async () => {
		const root = renderDragGroup()
		document.body.append(root)
		const source = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
		const target = requireValue(root.querySelector<HTMLElement>('#loading-dock'))
		const item = requireValue(source.querySelector<HTMLElement>('li'))
		const failure = new Error('The dock did not answer')
		const errors = createRecorder<readonly [unknown]>()
		const ends = createRecorder<readonly [VeneerDragEventMap['end']]>()
		const answering = new AbortController()
		const stop = recordWindowErrors(window, (event) => errors.handler(event.error))
		const scope = createVeneer(root, {
			plugins: [
				createVeneerDragPlugin({
					refuse: () => {
						if (!answering.signal.aborted) throw failure
						return undefined
					},
					on: { end: ends.handler },
				}),
			],
		})
		try {
			requireValue(item.querySelector<HTMLElement>('[draggable]')).focus()
			await userEvent.keyboard('{Alt>}{ArrowRight}{/Alt}')
			expect(errors.calls).toStrictEqual([[failure]])
			expect(item.parentElement).toBe(source)
			expect(root.querySelector('[data-vn-grabbed], [data-vn-over]')).toBeNull()
			answering.abort()
			await userEvent.keyboard('{Alt>}{ArrowRight}{/Alt}')
			expect(item.parentElement).toBe(target)
			expect(ends.calls.map(([event]) => event.detail.outcome)).toStrictEqual([
				'unchanged',
				'moved',
			])
		} finally {
			scope.destroy()
			stop()
			root.remove()
		}
	})

	it.each(['mouse', 'touch', 'pen'] as const)(
		'moves a table row by a %s drag and by Alt+ArrowUp, and keeps its output after the table',
		async (input) => {
			const root = render(
				`<table style="position:fixed;top:20px;left:20px;width:300px;border-collapse:collapse"><thead><tr><th>Stop</th><th>Move</th></tr></thead><tbody data-vn-drag aria-label="Stops">${[
					'Harbor',
					'Depot',
					'Market',
				]
					.map(
						(name) =>
							`<tr aria-label="${name}" style="height:48px"><td>${name}</td><td><button type="button" draggable="true" style="touch-action:none;width:48px;height:44px">Grip</button></td></tr>`,
					)
					.join('')}</tbody></table>`,
			)
			document.body.append(root)
			const table = requireValue(root.querySelector('table'))
			const host = requireValue(table.tBodies[0])
			const row = requireValue(host.rows[0])
			const grip = requireValue(row.querySelector('button'))
			const ends = createRecorder<readonly [VeneerDragEventMap['end']]>()
			const scope = createVeneer(root, {
				plugins: [createVeneerDragPlugin({ on: { end: ends.handler } })],
			})
			try {
				const output = requireValue(root.querySelector('output'))
				expect(table.nextElementSibling).toBe(output)
				await DRAG_INPUT_ACTIONS[input].grab(grip)
				await waitForCondition('the row is held', () => row.hasAttribute('data-vn-grabbed'))
				await DRAG_INPUT_ACTIONS[input].hover(requireValue(host.rows[2]))
				await waitForCondition(
					'the line marks the last row',
					() => host.rows[2]?.getAttribute('data-vn-insert') === 'bottom',
				)
				await DRAG_INPUT_ACTIONS[input].drop(requireValue(host.rows[2]))
				await waitForCondition('the row lands', () => ends.count === 1)
				expect(readDragNames(host)).toStrictEqual(['Depot', 'Market', 'Harbor'])
				await expect.poll(() => output.value).toBe('Moved to position 3 of 3')
				grip.focus()
				await userEvent.keyboard('{Alt>}{ArrowUp}{/Alt}')
				expect(readDragNames(host)).toStrictEqual(['Depot', 'Harbor', 'Market'])
				expect(document.activeElement).toBe(grip)
				await expect.poll(() => output.value).toBe('Moved to position 2 of 3')
				expect(table.nextElementSibling).toBe(output)
				expect(table.querySelector('output')).toBeNull()
			} finally {
				await releaseNativeDrag()
				await releaseTouchDrag()
				scope.destroy()
				root.remove()
			}
			expect(root.querySelector('output')).toBeNull()
		},
	)

	it('stands its output after the table of a thead, a tbody, and a tfoot host', () => {
		const root = render(
			['thead', 'tbody', 'tfoot']
				.map(
					(section) =>
						`<table><${section} data-vn-drag aria-label="Stops"><tr draggable="true"><td>Harbor</td></tr></${section}></table>`,
				)
				.join(''),
		)
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
		try {
			expect(Array.from(root.children, ({ localName }) => localName)).toStrictEqual([
				'table',
				'output',
				'table',
				'output',
				'table',
				'output',
			])
			expect(root.querySelector('table output')).toBeNull()
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	it('names the edge of the drop top, right, bottom, or left on an item, in a column and in a row', () => {
		for (const [direction, first, last] of [
			['column', 'top', 'bottom'],
			['row', 'left', 'right'],
		] as const) {
			const root = render(
				`<div data-vn-drag style="position:fixed;top:20px;left:20px;display:flex;flex-direction:${direction}">${[
					'A',
					'B',
					'C',
				]
					.map(
						(name) =>
							`<div draggable="true" style="width:80px;height:80px;flex-shrink:0">${name}</div>`,
					)
					.join('')}</div>`,
			)
			const items = Array.from(root.querySelectorAll('[draggable]'))
			const [head, middle, tail] = items
			const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
			try {
				requireValue(head).dispatchEvent(createDragEvent('dragstart', { clientX: 40, clientY: 40 }))
				for (const [item, edges] of [
					[middle, [null, null, first]],
					[tail, [null, null, last]],
				] as const) {
					const box = requireValue(item).getBoundingClientRect()
					requireValue(item).dispatchEvent(
						createDragEvent('dragover', { clientX: box.right - 5, clientY: box.bottom - 5 }),
					)
					expect(items.map((each) => each.getAttribute('data-vn-insert'))).toStrictEqual(edges)
					expect(items.map((each) => each.hasAttribute('data-vn-grabbed'))).toStrictEqual([
						true,
						false,
						false,
					])
				}
			} finally {
				scope.destroy()
				root.remove()
			}
		}
	})

	it('refuses an option it does not take and a value of another form with DRAG_OPTIONS and leaves the host free', () => {
		const host = document.createElement('ul')
		for (const text of [
			'{"delay":80}',
			'{"limited":"yes"}',
			'{"layout":"masonry"}',
			'{"selection":[]}',
			'{"refuse":"Full"}',
			'{"commit":true}',
			'{"describe":"Moved"}',
			'{"on":true}',
		])
			expect(() => createVeneerDrag(host, JSON.parse(text))).toThrow(
				expect.objectContaining({ code: 'DRAG_OPTIONS' }),
			)
		const drag = createVeneerDrag(host)
		expect(drag.destroyed).toBe(false)
		drag.destroy()
	})

	it('refuses a grid layout with TREE_LAYOUT on a host whose tree moves rows, and takes it beside a tree that moves none', () => {
		const { root, host } = renderTreeGrips()
		const plain = renderTreeGrips()
		plain.host.removeAttribute('data-vn-reorder')
		const trees = [engines.createVeneerTree(host), engines.createVeneerTree(plain.host)]
		try {
			expect(() => createVeneerDrag(host, { layout: 'grid' })).toThrow(
				expect.objectContaining({ code: 'TREE_LAYOUT' }),
			)
			const drag = createVeneerDrag(plain.host, { layout: 'grid' })
			expect(drag.layout).toBe('grid')
			drag.destroy()
		} finally {
			for (const tree of trees) tree.destroy()
			root.remove()
			plain.root.remove()
		}
	})

	it.each([
		{ input: 'native', held: [false, false] },
		{ input: 'touch', held: [true, false] },
		{ input: 'pen', held: [true, false] },
	])(
		'ends a $input drag with no move by abort(native), whose true leaves a touch or a pen',
		({ input, held }) => {
			const root = renderDragGroup()
			const host = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
			const item = requireValue(host.firstElementChild)
			const grip = requireValue(item.querySelector<HTMLElement>('[draggable]'))
			const order = Array.from(host.children)
			const moves = createRecorder<readonly [Event]>()
			const ends = createRecorder<readonly [VeneerDragEventMap['end']]>()
			const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
			const drag = createVeneerDrag(host, { on: { move: moves.handler, end: ends.handler } })
			const point = { pointerType: input, clientX: 40, clientY: 40, button: 0 }
			try {
				for (const event of input === 'native'
					? [createDragEvent('dragstart', { clientX: 40, clientY: 40 })]
					: [
							createPointerEvent('pointerdown', point),
							createPointerEvent('pointermove', { ...point, clientY: 60 }),
						])
					grip.dispatchEvent(event)
				expect(item.hasAttribute('data-vn-grabbed')).toBe(true)
				expect(
					[true, false].map((native) => {
						drag.abort(native)
						return item.hasAttribute('data-vn-grabbed')
					}),
				).toStrictEqual(held)
				expect(ends.calls.map(([event]) => event.detail.outcome)).toStrictEqual(['unchanged'])
				expect(moves.count).toBe(0)
				expect(Array.from(host.children)).toStrictEqual(order)
			} finally {
				drag.destroy()
				scope.destroy()
				root.remove()
			}
		},
	)

	it('hears no pointer, key, or command from the factory alone, and hears each after the scope composes the plugin', () => {
		const root = renderDragGroup()
		const host = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
		const item = requireValue(host.firstElementChild)
		const grip = requireValue(item.querySelector<HTMLElement>('[draggable]'))
		const next = requireValue(item.querySelector<HTMLElement>('[command="--next"]'))
		const starts = createRecorder<readonly [Event]>()
		const drag = createVeneerDrag(host, { on: { start: starts.handler } })
		const teardown = createTeardown()
		const counts: number[] = []
		try {
			for (const plugins of [[], [createVeneerDragPlugin()]]) {
				const scope = createVeneer(root, { plugins })
				teardown.add(() => scope.destroy())
				grip.dispatchEvent(createKeyboardEvent('keydown', { key: 'ArrowDown', altKey: true }))
				counts.push(starts.count)
				next.click()
				counts.push(starts.count)
				grip.dispatchEvent(createDragEvent('dragstart', { clientX: 40, clientY: 40 }))
				counts.push(starts.count)
				drag.abort()
				scope.destroy()
			}
			expect(counts).toStrictEqual([0, 0, 0, 1, 2, 3])
		} finally {
			void teardown.destroy()
			drag.destroy()
			root.remove()
		}
	})

	it('shows the hint of an empty list, and the sentence of a refusal under the host that an ::after rule of the page misplaces', async () => {
		const sheets = [bootstrap, styles].map((text) => adoptSheet(text))
		const root = render(
			'<ul id="yard" class="list-group" data-vn-drag="crates" data-vn-hint="Drop crates here" aria-label="Yard"><li class="list-group-item" draggable="true" tabindex="0">Crate A</li><li class="list-group-item" draggable="true" tabindex="0">Crate B</li></ul><ul id="dock" class="list-group" data-vn-drag="crates" data-vn-hint="Drop crates here" aria-label="Dock" style="height:80px"></ul><p>Yard office</p>',
		)
		const yard = requireValue(root.querySelector<HTMLElement>('#yard'))
		const dock = requireValue(root.querySelector<HTMLElement>('#dock'))
		const after = requireValue(root.querySelector('p'))
		const item = requireValue(yard.querySelector<HTMLElement>('li'))
		const top = after.getBoundingClientRect().top
		const scope = createVeneer(root, {
			plugins: [createVeneerDragPlugin({ refuse: () => 'The dock is full.' })],
		})
		try {
			expect([yard, dock].map((host) => readStyle(host, 'content', '::before'))).toStrictEqual([
				'none',
				'"Drop crates here"',
			])
			const [own, line] = Array.from(root.querySelectorAll('output'))
			const spoken = requireValue(own)
			const shown = requireValue(line)
			expect(after.getBoundingClientRect().top).toBe(top)
			await userEvent.click(item)
			await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}')
			await expect.poll(() => spoken.value).toBe('Moved to position 2 of 2')
			expect(spoken.getBoundingClientRect().height).toBeLessThanOrEqual(1)
			await userEvent.keyboard('{Alt>}{ArrowRight}{/Alt}')
			await expect.poll(() => shown.value).toBe('The dock is full.')
			expect(shown.getBoundingClientRect().height).toBeGreaterThan(1)
			expect(
				Math.abs(shown.getBoundingClientRect().top - dock.getBoundingClientRect().bottom),
			).toBeLessThanOrEqual(8)
			expect(after.getBoundingClientRect().top).toBe(top)
			sheets.push(
				adoptSheet('#dock::after { position: absolute; inset: 0 0 auto auto; height: 8px }'),
			)
			expect(
				Math.abs(shown.getBoundingClientRect().top - dock.getBoundingClientRect().bottom),
			).toBeGreaterThan(8)
		} finally {
			await parkPointer()
			scope.destroy()
			root.remove()
			for (const sheet of sheets) sheet.release()
		}
	})

	it('drags by a swipe on a button grip or on a draggable item, and scrolls and ends the drag on an inline grip', async () => {
		const sheets = [bootstrap, styles].map((text) => adoptSheet(text))
		const root = render(
			`<ul class="list-group" data-vn-drag aria-label="Crates" style="position:absolute;top:0;left:0;width:300px;height:400px;overflow-y:auto">${[
				'<button type="button" draggable="true">Grip</button>',
				'<span draggable="true">Grip</span>',
				'Crate',
			]
				.map((content) => `<li class="list-group-item">${content}</li>`)
				.join('')
				.repeat(6)}</ul>`,
		)
		const host = requireValue(root.querySelector<HTMLElement>('ul'))
		const whole = requireValue(host.children[5])
		whole.setAttribute('draggable', 'true')
		const button = requireValue(host.querySelector('li:nth-child(4) button'))
		const inline = requireValue(host.querySelector('li:nth-child(5) span'))
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
		const seen = createRecorder<readonly [string]>()
		for (const name of [VENEER_DRAG_EVENTS.start, VENEER_DRAG_EVENTS.end])
			host.addEventListener(name, ({ type }) => seen.handler(type))
		await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 })
		try {
			for (const [part, scrolls, events] of [
				[whole, false, [VENEER_DRAG_EVENTS.start]],
				[button, false, [VENEER_DRAG_EVENTS.start]],
				[inline, true, [VENEER_DRAG_EVENTS.start, VENEER_DRAG_EVENTS.end]],
			] as const) {
				await sendTouch('touchStart', part, { x: 20, y: 10 })
				for (const y of [190, 175, 160]) await sendTouch('touchMove', host, { x: 60, y })
				// No event marks a pan that never starts.
				await waitForDelay(100)
				expect(host.scrollTop > 0).toBe(scrolls)
				expect(seen.calls.map(([type]) => type)).toStrictEqual(events)
				await sendTouch('touchEnd')
				seen.clear()
			}
		} finally {
			await releaseTouchDrag()
			scope.destroy()
			root.remove()
			for (const sheet of sheets) sheet.release()
		}
	})

	it('asks refuse with the frozen transfer under limited to disable refused transfer commands without writing a word or paint', async () => {
		const root = renderDragGroup()
		document.body.append(root)
		const source = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
		const target = requireValue(root.querySelector<HTMLElement>('#loading-dock'))
		const items = Array.from(source.querySelectorAll<HTMLElement>(':scope > li'))
		const first = requireValue(items[0])
		const second = requireValue(items[1])
		const authoredDisabled = requireValue(
			second.querySelector<HTMLButtonElement>('[aria-label="Trail boots --forward"]'),
		)
		authoredDisabled.disabled = true
		const blocked = new Set<HTMLElement>([first])
		const selected: HTMLElement[] = []
		const asks = createRecorder<readonly [VeneerDragTransfer]>()
		const targetController = createVeneerDrag(target, {
			limited: true,
			refuse: (transfer) => {
				asks.handler(transfer)
				return transfer.members.some((member) => blocked.has(member))
					? 'The parcel waits for clearance.'
					: undefined
			},
		})
		asks.clear()
		const sourceController = createVeneerDrag(source, {
			limited: true,
			selection: () => selected,
		})
		const firstForward = requireValue(
			first.querySelector<HTMLButtonElement>('[aria-label="Desk lamp --forward"]'),
		)
		const firstBackward = requireValue(
			first.querySelector<HTMLButtonElement>('[aria-label="Desk lamp --backward"]'),
		)
		const firstNext = requireValue(
			first.querySelector<HTMLButtonElement>('[aria-label="Desk lamp --next"]'),
		)
		const third = requireValue(items[2])
		const thirdForward = requireValue(
			third.querySelector<HTMLButtonElement>('[aria-label="Gift wrap --forward"]'),
		)
		const thirdGrip = requireValue(third.querySelector<HTMLElement>('[draggable="true"]'))
		try {
			expect([
				firstBackward.disabled,
				firstNext.disabled,
				firstForward.disabled,
				authoredDisabled.disabled,
				thirdForward.disabled,
			]).toStrictEqual([true, false, true, true, false])
			expect(
				asks.calls.map(([transfer]) => [
					transfer.anchor,
					transfer.members,
					transfer.source,
					transfer.target,
					Object.isFrozen(transfer),
					Object.isFrozen(transfer.members),
				]),
			).toStrictEqual([
				[first, [first], source, target, true, true],
				[third, [third], source, target, true, true],
			])
			expect(root.querySelectorAll('[data-vn-over], .drag-danger')).toHaveLength(0)
			await waitForDelay(20)
			expect(Array.from(root.querySelectorAll('output'), (output) => output.value)).toStrictEqual([
				'',
				'',
			])
			thirdForward.focus()
			selected.push(first, third)
			asks.clear()
			sourceController.refresh()
			expect(thirdForward.disabled).toBe(true)
			expect(document.activeElement).toBe(thirdGrip)
			expect(asks.calls.at(-1)?.[0]).toStrictEqual({
				anchor: third,
				members: [first, third],
				source,
				target,
			})
			blocked.clear()
			sourceController.refresh()
			expect([
				firstForward.disabled,
				authoredDisabled.disabled,
				thirdForward.disabled,
			]).toStrictEqual([false, true, false])
			expect(root.querySelectorAll('[data-vn-over], .drag-danger')).toHaveLength(0)
		} finally {
			sourceController.destroy()
			targetController.destroy()
			root.remove()
		}
	})

	it('reads refuse for an unconstructed DOM peer under limited without constructing it, and stops if refuse destroys the source', () => {
		const root = renderDragGroup()
		document.body.append(root)
		const source = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
		const target = requireValue(root.querySelector<HTMLElement>('#loading-dock'))
		const plugin = createVeneerDragPlugin()
		const registry = new VeneerRegistry(document)
		const asks = createRecorder<readonly [VeneerDragTransfer]>()
		const controller = createVeneerDrag(source, {
			limited: true,
			refuse: (transfer) => {
				asks.handler(transfer)
				return 'Dock closed.'
			},
		})
		const forward = requireValue(
			source.querySelector<HTMLButtonElement>('[aria-label="Desk lamp --forward"]'),
		)
		try {
			expect(registry.component(plugin, target)).toBeUndefined()
			expect(forward.disabled).toBe(true)
			expect(asks.count).toBe(3)
			controller.destroy()
			const holder: VeneerDragInterface[] = []
			holder.push(
				createVeneerDrag(source, {
					limited: true,
					refuse: () => {
						holder[0]?.destroy()
						return 'Destroyed.'
					},
				}),
			)
			const disposed = requireValue(holder[0])
			disposed.refresh()
			expect(disposed.destroyed).toBe(true)
			expect(source.querySelectorAll('button:disabled')).toHaveLength(0)
		} finally {
			controller.destroy()
			root.remove()
		}
	})

	it('reports the refusal sentence on end.vn.drag for native, pointer, key, and command refusals without asking refuse an extra time', async () => {
		const root = renderDragGroup()
		document.body.append(root)
		const source = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
		const target = requireValue(root.querySelector<HTMLElement>('#loading-dock'))
		for (const handle of root.querySelectorAll<HTMLElement>('[draggable]'))
			handle.style.touchAction = 'none'
		const item = requireValue(source.querySelector<HTMLElement>('li'))
		const grip = requireValue(item.querySelector<HTMLElement>('[draggable]'))
		const forward = requireValue(
			item.querySelector<HTMLButtonElement>('[aria-label="Desk lamp --forward"]'),
		)
		const asks = createRecorder<readonly [VeneerDragTransfer]>()
		const moves = createRecorder<readonly [VeneerDragEventMap['move']]>()
		const ends = createRecorder<readonly [VeneerDragEventMap['end']]>()
		const scope = createVeneer(root, {
			plugins: [
				createVeneerDragPlugin({
					// Each answer reads its own sentence, so the output shows no earlier one.
					refuse: (transfer) => {
						asks.handler(transfer)
						return `The dock is full at ask ${asks.count}.`
					},
					on: { move: moves.handler, end: ends.handler },
				}),
			],
		})
		const output = requireValue(target.nextElementSibling)
		try {
			// Each of the four routes carries the sentence of the last host (drag-68).
			// Native drop on a refusing host asks refuse once for the drop and reports that sentence.
			await DRAG_INPUT_ACTIONS.mouse.grab(grip)
			await waitForCondition('native drag grabs item', () => item.hasAttribute('data-vn-grabbed'))
			await DRAG_INPUT_ACTIONS.mouse.hover(target)
			await waitForCondition('native drag hovers target', () => target.hasAttribute('data-vn-over'))
			const beforeNativeDrop = asks.count
			await sendProtocol('Input.dispatchMouseEvent', {
				type: 'mouseReleased',
				...readProtocolPoint(target, { x: 10, y: 40 }),
				button: 'left',
				buttons: 0,
			})
			await waitForCondition('native refused drop ends', () => ends.count === 1)
			expect(asks.count).toBe(beforeNativeDrop + 1)
			expect(ends.calls[0]?.[0].detail).toStrictEqual({
				anchor: item,
				members: [item],
				outcome: 'unchanged',
				reason: `The dock is full at ask ${asks.count}.`,
			})
			await expect
				.poll(() => [output.textContent, output.classList.contains('visually-hidden')])
				.toStrictEqual([`The dock is full at ask ${asks.count}.`, false])
			// Pointer release over a refusing host asks refuse once for the release.
			await DRAG_INPUT_ACTIONS.touch.grab(grip)
			await waitForCondition('touch drag grabs item', () => item.hasAttribute('data-vn-grabbed'))
			await DRAG_INPUT_ACTIONS.touch.hover(target)
			await waitForCondition('touch drag hovers target', () => target.hasAttribute('data-vn-over'))
			const beforeTouchDrop = asks.count
			await sendTouch('touchEnd')
			await waitForCondition('touch refused release ends', () => ends.count === 2)
			expect(asks.count).toBe(beforeTouchDrop + 1)
			expect(ends.calls[1]?.[0].detail).toStrictEqual({
				anchor: item,
				members: [item],
				outcome: 'unchanged',
				reason: `The dock is full at ask ${asks.count}.`,
			})
			await expect
				.poll(() => [output.textContent, output.classList.contains('visually-hidden')])
				.toStrictEqual([`The dock is full at ask ${asks.count}.`, false])
			// Crossing key asks refuse once and reports that sentence.
			const beforeKey = asks.count
			grip.focus()
			await userEvent.keyboard('{Alt>}{ArrowRight}{/Alt}')
			expect(asks.count).toBe(beforeKey + 1)
			expect(ends.calls[2]?.[0].detail).toStrictEqual({
				anchor: item,
				members: [item],
				outcome: 'unchanged',
				reason: `The dock is full at ask ${asks.count}.`,
			})
			await expect
				.poll(() => [output.textContent, output.classList.contains('visually-hidden')])
				.toStrictEqual([`The dock is full at ask ${asks.count}.`, false])
			// Transfer command asks refuse once and reports that sentence.
			const beforeCommand = asks.count
			await userEvent.click(forward)
			expect(asks.count).toBe(beforeCommand + 1)
			expect(ends.calls[3]?.[0].detail).toStrictEqual({
				anchor: item,
				members: [item],
				outcome: 'unchanged',
				reason: `The dock is full at ask ${asks.count}.`,
			})
			await expect
				.poll(() => [output.textContent, output.classList.contains('visually-hidden')])
				.toStrictEqual([`The dock is full at ask ${asks.count}.`, false])
			expect(moves.count).toBe(0)
		} finally {
			await releaseNativeDrag()
			await releaseTouchDrag()
			await parkPointer()
			scope.destroy()
			root.remove()
		}
	})

	it('reports reason undefined after leaving a refusing host for home, outside, or Escape, and on moved or interrupted outcomes', async () => {
		const { root, source, target, item, grip } = renderTouchGroup()
		const outside = document.createElement('p')
		outside.textContent = 'Outside'
		outside.style.cssText = 'position:fixed;top:360px;left:20px;width:200px;height:60px'
		root.append(outside)
		document.body.append(root)
		const ends = createRecorder<readonly [VeneerDragEventMap['end']]>()
		const interrupt = new AbortController()
		const scope = createVeneer(root, {
			plugins: [
				createVeneerDragPlugin({
					refuse: ({ target: host }) => {
						const tamper = interrupt.signal.aborted && host === target
						if (tamper) source.prepend(item)
						return host === target ? 'The dock is full.' : undefined
					},
					on: { end: ends.handler },
				}),
			],
		})
		try {
			// No refusal ends any of these drags, so none carries a reason (drag-69, drag-70).
			// Native drag passes over refusing host, then drops at home same slot (unchanged) -> undefined.
			await startNativeDrag(grip)
			await moveNativeDrag(target, { x: 120, y: 30 })
			await waitForCondition('native hover marks danger', () =>
				target.classList.contains('drag-danger'),
			)
			await moveNativeDrag(source, { x: 120, y: 10 })
			await sendProtocol('Input.dispatchMouseEvent', {
				type: 'mouseReleased',
				...readProtocolPoint(source, { x: 120, y: 10 }),
				button: 'left',
				buttons: 0,
			})
			await waitForCondition('native home drop ends', () => ends.count === 1)
			expect(ends.calls[0]?.[0].detail).toStrictEqual({
				anchor: item,
				members: [item],
				outcome: 'unchanged',
				reason: undefined,
			})
			// Native drag passes over refusing host, then drops over outside element -> undefined.
			await startNativeDrag(grip)
			await moveNativeDrag(target, { x: 120, y: 30 })
			await waitForCondition('native hover marks danger again', () =>
				target.classList.contains('drag-danger'),
			)
			await moveNativeDrag(outside, { x: 40, y: 20 })
			await sendProtocol('Input.dispatchMouseEvent', {
				type: 'mouseReleased',
				...readProtocolPoint(outside, { x: 40, y: 20 }),
				button: 'left',
				buttons: 0,
			})
			await waitForCondition('native outside drop ends', () => ends.count === 2)
			expect(ends.calls[1]?.[0].detail).toStrictEqual({
				anchor: item,
				members: [item],
				outcome: 'unchanged',
				reason: undefined,
			})
			// Native drag passes over refusing host, then stops on Escape -> undefined.
			await startNativeDrag(grip)
			await moveNativeDrag(target, { x: 120, y: 30 })
			await waitForCondition('native hover marks danger before Escape', () =>
				target.classList.contains('drag-danger'),
			)
			item.dispatchEvent(createKeyboardEvent('keydown', { key: 'Escape' }))
			await releaseNativeDrag()
			await waitForCondition('native Escape ends', () => ends.count === 3)
			expect(ends.calls[2]?.[0].detail).toStrictEqual({
				anchor: item,
				members: [item],
				outcome: 'unchanged',
				reason: undefined,
			})
			// Touch drag passes over refusing host, then lifts at home same slot -> undefined.
			await startTouchDrag(grip)
			await moveTouchDrag(target, { x: 120, y: 30 })
			expect(target.classList.contains('drag-danger')).toBe(true)
			await moveTouchDrag(source, { x: 120, y: 10 })
			await sendTouch('touchEnd')
			await waitForCondition('touch home unchanged ends', () => ends.count === 4)
			expect(ends.calls[3]?.[0].detail).toStrictEqual({
				anchor: item,
				members: [item],
				outcome: 'unchanged',
				reason: undefined,
			})
			// Touch drag passes over refusing host, then lifts outside every host -> undefined.
			await startTouchDrag(grip)
			await moveTouchDrag(target, { x: 120, y: 30 })
			expect(target.classList.contains('drag-danger')).toBe(true)
			await moveTouchDrag(outside, { x: 40, y: 20 })
			await sendTouch('touchEnd')
			await waitForCondition('touch outside ends', () => ends.count === 5)
			expect(ends.calls[4]?.[0].detail).toStrictEqual({
				anchor: item,
				members: [item],
				outcome: 'unchanged',
				reason: undefined,
			})
			// Touch drag passes over refusing host, then stops at Escape -> undefined.
			await startTouchDrag(grip)
			await moveTouchDrag(target, { x: 120, y: 30 })
			expect(target.classList.contains('drag-danger')).toBe(true)
			await userEvent.keyboard('{Escape}')
			await sendTouch('touchEnd')
			await waitForCondition('touch Escape ends', () => ends.count === 6)
			expect(ends.calls[5]?.[0].detail).toStrictEqual({
				anchor: item,
				members: [item],
				outcome: 'unchanged',
				reason: undefined,
			})
			// Touch drag passes over refusing host, then moves at home -> outcome moved, reason undefined.
			await startTouchDrag(grip)
			await moveTouchDrag(target, { x: 120, y: 30 })
			await moveTouchDrag(source, { x: 120, y: 110 })
			await sendTouch('touchEnd')
			await waitForCondition('touch moved ends', () => ends.count === 7)
			expect(ends.calls[6]?.[0].detail).toStrictEqual({
				anchor: item,
				members: [item],
				outcome: 'moved',
				reason: undefined,
			})
			// A refusal whose handler mutates order ends interrupted with reason undefined.
			interrupt.abort()
			grip.focus()
			await userEvent.keyboard('{Alt>}{ArrowRight}{/Alt}')
			expect(ends.calls[7]?.[0].detail).toStrictEqual({
				anchor: item,
				members: [item],
				outcome: 'interrupted',
				reason: undefined,
			})
		} finally {
			await releaseNativeDrag()
			await releaseTouchDrag()
			scope.destroy()
			root.remove()
		}
	})

	// Proves drag-72.
	it('keeps a grid row unbroken around a hidden middle tile for pointer drops and Alt+ArrowDown', async () => {
		const markup = `<div data-vn-drag data-vn-layout="grid" style="position:fixed;top:20px;left:20px;width:270px;display:flex;flex-wrap:wrap;gap:10px"><div draggable="true" tabindex="0" style="width:80px;height:60px">A</div><div draggable="true" hidden style="width:80px;height:60px">H</div><div draggable="true" tabindex="0" style="width:80px;height:60px">B</div><div draggable="true" tabindex="0" style="width:80px;height:60px">C</div><div draggable="true" tabindex="0" style="width:80px;height:60px">D</div><div draggable="true" tabindex="0" style="width:80px;height:60px">E</div></div>`
		const dropRoot = render(markup)
		const dropHost = requireValue(dropRoot.querySelector<HTMLElement>('[data-vn-drag]'))
		const dropScope = createVeneer(dropRoot, { plugins: [createVeneerDragPlugin()] })
		try {
			await startNativeDrag(requireValue(dropHost.firstElementChild))
			await moveNativeDrag(dropHost, { x: 250, y: 30 })
			await sendProtocol('Input.dispatchMouseEvent', {
				type: 'mouseReleased',
				...readProtocolPoint(dropHost, { x: 250, y: 30 }),
				button: 'left',
				buttons: 0,
				clickCount: 1,
			})
			expect(Array.from(dropHost.children, (child) => child.textContent)).toEqual([
				'H',
				'B',
				'C',
				'A',
				'D',
				'E',
			])
		} finally {
			await releaseNativeDrag()
			dropScope.destroy()
			dropRoot.remove()
		}
		const keyRoot = render(markup)
		const keyHost = requireValue(keyRoot.querySelector<HTMLElement>('[data-vn-drag]'))
		const keyScope = createVeneer(keyRoot, { plugins: [createVeneerDragPlugin()] })
		try {
			requireValue(keyHost.querySelector<HTMLElement>(':scope > div')).focus()
			await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}')
			expect(Array.from(keyHost.children, (child) => child.textContent)).toEqual([
				'H',
				'B',
				'C',
				'D',
				'A',
				'E',
			])
		} finally {
			keyScope.destroy()
			keyRoot.remove()
		}
	})

	// Proves drag-73 and drag-74.
	it('marks the trailing edge of the last shown item past hidden trailing items and clears the line when every other item is hidden', async () => {
		const trailingRoot = render(
			'<div data-vn-drag style="position:fixed;top:20px;left:20px;width:240px"><div draggable="true" style="height:40px">Alpha</div><div draggable="true" style="height:40px">Beta</div><div draggable="true" hidden style="height:40px">Gamma</div><div draggable="true" hidden style="height:40px">Delta</div></div>',
		)
		const trailingHost = requireValue(trailingRoot.querySelector<HTMLElement>('[data-vn-drag]'))
		const trailingScope = createVeneer(trailingRoot, { plugins: [createVeneerDragPlugin()] })
		try {
			await startNativeDrag(requireValue(trailingHost.firstElementChild))
			await moveNativeDrag(trailingHost, { x: 120, y: 75 })
			await waitForCondition(
				'the hover writes an insertion edge',
				() => trailingHost.querySelector('[data-vn-insert]') !== null,
			).catch(() => undefined)
			const marked = trailingHost.querySelector('[data-vn-insert]')
			expect([marked?.textContent, marked?.getAttribute('data-vn-insert')]).toEqual([
				'Beta',
				'bottom',
			])
		} finally {
			await releaseNativeDrag()
			trailingScope.destroy()
			trailingRoot.remove()
		}
		const soleRoot = render(
			'<div data-vn-drag style="position:fixed;top:20px;left:20px;width:240px"><div draggable="true" style="height:40px">Alpha</div><div draggable="true" hidden style="height:40px">Beta</div><div draggable="true" hidden style="height:40px">Gamma</div></div>',
		)
		const soleHost = requireValue(soleRoot.querySelector<HTMLElement>('[data-vn-drag]'))
		const soleScope = createVeneer(soleRoot, { plugins: [createVeneerDragPlugin()] })
		try {
			await startNativeDrag(requireValue(soleHost.firstElementChild))
			await moveNativeDrag(soleHost, { x: 120, y: 75 })
			await waitForDelay(50)
			expect(soleHost.querySelector('[data-vn-insert]')).toBeNull()
		} finally {
			await releaseNativeDrag()
			soleScope.destroy()
			soleRoot.remove()
		}
	})

	// Proves drag-75.
	it('marks the trailing edge of the last shown item of an RTL row past a hidden item and drops after both', async () => {
		const root = render(
			'<div data-vn-drag style="position:fixed;top:20px;left:20px;width:300px;display:flex;direction:rtl"><div draggable="true" style="width:80px;height:40px">Alpha</div><div draggable="true" style="width:80px;height:40px">Beta</div><div draggable="true" hidden>Gamma</div></div>',
		)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-drag]'))
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
		try {
			await startNativeDrag(requireValue(host.firstElementChild))
			await moveNativeDrag(host, { x: 60, y: 20 })
			await waitForCondition(
				'the hover writes an insertion edge',
				() => host.querySelector('[data-vn-insert]') !== null,
			).catch(() => undefined)
			const marked = host.querySelector('[data-vn-insert]')
			expect([marked?.textContent, marked?.getAttribute('data-vn-insert')]).toEqual([
				'Beta',
				'left',
			])
			await releaseMouse(readProtocolPoint(host, { x: 60, y: 20 }))
			expect(Array.from(host.children, (child) => child.textContent)).toEqual([
				'Beta',
				'Gamma',
				'Alpha',
			])
		} finally {
			await releaseNativeDrag()
			scope.destroy()
			root.remove()
		}
	})

	// Proves drag-76.
	it('marks the last tile that stays in a grid row before a hidden tile and a held one, and drops after it', async () => {
		const root = render(
			`<div data-vn-drag data-vn-layout="grid" style="position:fixed;top:20px;left:20px;width:170px;display:flex;flex-wrap:wrap;gap:10px">${['A', 'H', 'B', 'C', 'D'].map((name) => `<div draggable="true"${name === 'H' ? ' hidden' : ''} style="width:80px;height:60px">${name}</div>`).join('')}</div>`,
		)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-drag]'))
		const tiles = Array.from(host.querySelectorAll<HTMLElement>('[draggable]'))
		const held = [requireValue(tiles[2]), requireValue(tiles[4])]
		const scope = createVeneer(root, {
			plugins: [createVeneerDragPlugin({ selection: () => held })],
		})
		try {
			await startNativeDrag(requireValue(held[0]))
			await moveNativeDrag(host, { x: 165, y: 30 })
			await waitForCondition(
				'the hover writes an insertion edge',
				() => host.querySelector('[data-vn-insert]') !== null,
			).catch(() => undefined)
			const marked = host.querySelector('[data-vn-insert]')
			expect([marked?.textContent, marked?.getAttribute('data-vn-insert')]).toEqual(['A', 'right'])
			await releaseMouse(readProtocolPoint(host, { x: 165, y: 30 }))
			expect(Array.from(host.children, (child) => child.textContent)).toEqual([
				'A',
				'B',
				'D',
				'H',
				'C',
			])
		} finally {
			await releaseNativeDrag()
			scope.destroy()
			root.remove()
		}
	})

	// Proves drag-79.
	it.each([
		{
			name: 'a grid tile after a hidden one',
			layout: 'grid',
			names: ['A', 'hidden', 'B'],
			index: 2,
			held: ['B'],
			point: { x: 40, y: 30 },
		},
		{
			name: 'a list item before a hidden one',
			layout: 'linear',
			names: ['A', 'B', 'hidden'],
			index: 1,
			held: ['B'],
			point: { x: 40, y: 50 },
		},
		{
			name: 'a list item selected with a hidden one',
			layout: 'linear',
			names: ['hidden', 'A', 'B'],
			index: 2,
			held: ['hidden', 'B'],
			point: { x: 40, y: 50 },
		},
		{
			name: 'a grid tile selected with a hidden one',
			layout: 'grid',
			names: ['hidden', 'A', 'B'],
			index: 2,
			held: ['hidden', 'B'],
			point: { x: 40, y: 30 },
		},
	])(
		'moves nothing and marks nothing for $name dropped in its own place',
		async ({ layout, names, index, held, point }) => {
			const root = render(
				`<div data-vn-drag data-vn-layout="${layout}" style="position:fixed;top:20px;left:20px;width:270px;display:flex;flex-direction:${layout === 'grid' ? 'row' : 'column'}">${names.map((name) => `<div draggable="true" data-vn-key="${name}"${name === 'hidden' ? ' hidden' : ''} style="width:80px;height:60px">${name}</div>`).join('')}</div>`,
			)
			const host = requireValue(root.querySelector<HTMLElement>('[data-vn-drag]'))
			const item = requireValue(host.children[index])
			const ends = createRecorder<readonly [VeneerDragEventMap['end']]>()
			const commits = createRecorder<readonly [VeneerDragProposal]>()
			const scope = createVeneer(root, {
				plugins: [
					createVeneerDragPlugin({
						commit: (proposal) => {
							commits.handler(proposal)
							return false
						},
						selection: () =>
							Array.from(host.querySelectorAll<HTMLElement>('[draggable]')).filter((child) =>
								held.includes(child.textContent),
							),
						on: { end: ends.handler },
					}),
				],
			})
			try {
				await startNativeDrag(item)
				await moveNativeDrag(item, point)
				await waitForCondition('the drag is over the host', () => host.hasAttribute('data-vn-over'))
				expect(host.querySelector('[data-vn-insert]')).toBeNull()
				await releaseMouse(readProtocolPoint(item, point))
				await waitForCondition('the drag ends', () => ends.count > 0)
				expect(ends.calls.map(([event]) => event.detail.outcome)).toEqual(['unchanged'])
				expect(commits.count).toBe(0)
				expect(Array.from(host.children, (child) => child.textContent)).toEqual(names)
			} finally {
				await releaseNativeDrag()
				scope.destroy()
				root.remove()
			}
		},
	)

	// Proves drag-80.
	it('marks the leading edge of the tile that a drop of two tiles moves past when a hidden tile leads the grid', async () => {
		const root = render(
			`<div data-vn-drag data-vn-layout="grid" style="position:fixed;top:20px;left:20px;width:80px">${['hidden', 'X', 'B', 'Y'].map((name) => `<div draggable="true"${name === 'hidden' ? ' hidden' : ''} style="height:60px">${name}</div>`).join('')}</div>`,
		)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-drag]'))
		const tiles = Array.from(host.querySelectorAll<HTMLElement>('[draggable]'))
		const held = [requireValue(tiles[1]), requireValue(tiles[3])]
		const scope = createVeneer(root, {
			plugins: [createVeneerDragPlugin({ selection: () => held })],
		})
		const point = { x: 40, y: 40 }
		try {
			await startNativeDrag(requireValue(held[0]))
			await moveNativeDrag(host, point)
			await waitForCondition('the drag is over the host', () => host.hasAttribute('data-vn-over'))
			const marked = host.querySelector('[data-vn-insert]')
			expect([marked?.textContent, marked?.getAttribute('data-vn-insert')]).toEqual(['B', 'left'])
			await releaseMouse(readProtocolPoint(host, point))
			await waitForCondition('the drag ends', () => !host.hasAttribute('data-vn-over'))
			expect(Array.from(host.children, (child) => child.textContent)).toEqual([
				'hidden',
				'X',
				'Y',
				'B',
			])
		} finally {
			await releaseNativeDrag()
			scope.destroy()
			root.remove()
		}
	})

	// Proves drag-81.
	it('moves an item that the page hides while the drag holds it', async () => {
		const root = render(
			`<div data-vn-drag style="position:fixed;top:20px;left:20px;width:80px;height:180px">${['A', 'B', 'C'].map((name) => `<div draggable="true" style="height:60px">${name}</div>`).join('')}</div>`,
		)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-drag]'))
		const item = requireValue(host.firstElementChild)
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
		const point = { x: 40, y: 110 }
		try {
			await startNativeDrag(item)
			await waitForCondition('the drag starts', () => host.hasAttribute('data-vn-over'))
			item.toggleAttribute('hidden', true)
			await moveNativeDrag(host, point)
			await waitForCondition(
				'the hover writes an insertion edge',
				() => host.querySelector('[data-vn-insert]') !== null,
			).catch(() => undefined)
			expect(host.querySelector('[data-vn-insert]')?.textContent).toBe('C')
			await releaseMouse(readProtocolPoint(host, point))
			await waitForCondition('the drag ends', () => !host.hasAttribute('data-vn-over'))
			expect(Array.from(host.children, (child) => child.textContent)).toEqual(['B', 'C', 'A'])
		} finally {
			await releaseNativeDrag()
			scope.destroy()
			root.remove()
		}
	})

	// Proves drag-82.
	it('steps an item past a hidden one with each key press', async () => {
		const root = render(
			`<div data-vn-drag>${['A', 'hidden', 'B'].map((name) => `<div draggable="true" tabindex="0"${name === 'hidden' ? ' hidden' : ''} style="height:40px">${name}</div>`).join('')}</div>`,
		)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-drag]'))
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
		try {
			requireValue(host.querySelector<HTMLElement>(':scope > :last-child')).focus()
			for (const order of [
				['A', 'B', 'hidden'],
				['B', 'A', 'hidden'],
			]) {
				await userEvent.keyboard('{Alt>}{ArrowUp}{/Alt}')
				expect(Array.from(host.children, (child) => child.textContent)).toEqual(order)
			}
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	// Proves drag-74 and drag-77.
	it.each([
		{ name: 'an RTL row', layout: 'linear', style: 'display:flex;direction:rtl' },
		{ name: 'a grid', layout: 'grid', style: 'display:flex;flex-wrap:wrap' },
		{ name: 'an RTL grid', layout: 'grid', style: 'display:flex;flex-wrap:wrap;direction:rtl' },
	])(
		'writes no insertion line in $name whose every other item is hidden',
		async ({ layout, style }) => {
			const root = render(
				`<div><div data-vn-drag="shipments" style="position:fixed;top:20px;left:20px;width:300px"><div draggable="true" style="width:80px;height:40px">Alpha</div></div><div data-vn-drag="shipments" data-vn-layout="${layout}" style="position:fixed;top:120px;left:20px;width:300px;height:60px;${style}"><div draggable="true" hidden>Beta</div><div draggable="true" hidden>Gamma</div></div></div>`,
			)
			const [source, target] = Array.from(root.querySelectorAll<HTMLElement>('[data-vn-drag]'))
			const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
			try {
				await startNativeDrag(requireValue(source?.firstElementChild))
				await moveNativeDrag(requireValue(target), { x: 120, y: 30 })
				await waitForCondition(
					'the hover reaches the target',
					() => target?.hasAttribute('data-vn-over') === true,
				)
				expect(root.querySelector('[data-vn-insert]')).toBeNull()
			} finally {
				await releaseNativeDrag()
				scope.destroy()
				root.remove()
			}
		},
	)

	it('refuses a click through receive on an aria-disabled command button', () => {
		const root = render(
			'<div id="drag-disabled" data-vn-drag><div draggable="true"><span>First</span><button type="button" command="--next" commandfor="drag-disabled">Down</button></div><div draggable="true"><span>Second</span></div></div>',
		)
		const host = requireValue(root.querySelector<HTMLElement>('#drag-disabled'))
		const first = requireValue(host.querySelector<HTMLElement>('[draggable="true"]'))
		const button = requireValue(first.querySelector('button'))
		const starts = createRecorder<readonly [Event]>()
		const drag = createVeneerDrag(host, { on: { start: starts.handler } })
		first.addEventListener('click', (event) => drag.receive(event, first))
		try {
			button.setAttribute('aria-disabled', 'true')
			button.click()
			expect([
				starts.count,
				Array.from(host.children, (child) => child.querySelector('span')?.textContent),
			]).toStrictEqual([0, ['First', 'Second']])
			// Control: the same click moves the item without aria-disabled.
			button.removeAttribute('aria-disabled')
			button.click()
			expect([
				starts.count,
				Array.from(host.children, (child) => child.querySelector('span')?.textContent),
			]).toStrictEqual([1, ['Second', 'First']])
		} finally {
			drag.destroy()
			root.remove()
		}
	})
})

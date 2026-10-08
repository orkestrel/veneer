import { DRAG_SCROLL, computeScroll, findSlot } from '@src/browser'
import { expect, it } from 'vitest'
import { DRAG_SLOT_BOXES, DRAG_SLOT_CASES } from '../../../setupBrowser.js'

it.each(DRAG_SLOT_CASES)(
	'resolves the $name slot without changing its inputs',
	({ horizontal, reversed, source, coordinate, expected }) => {
		const boxes = reversed ? Object.freeze([...DRAG_SLOT_BOXES].reverse()) : DRAG_SLOT_BOXES
		const input = Object.freeze({
			boxes,
			point: Object.freeze({ x: coordinate, y: coordinate }),
			axis: Object.freeze({ horizontal, reversed }),
			source,
		})
		expect(findSlot(input)).toEqual(expected)
		expect(input.boxes).toEqual(reversed ? [...DRAG_SLOT_BOXES].reverse() : DRAG_SLOT_BOXES)
	},
)

it('returns no slot without a source or another item', () => {
	expect(
		findSlot({
			boxes: [],
			point: { x: 0, y: 0 },
			axis: { horizontal: false, reversed: false },
			source: 0,
		}),
	).toBeUndefined()
	expect(
		findSlot({
			boxes: DRAG_SLOT_BOXES.slice(0, 1),
			point: { x: 100, y: 100 },
			axis: { horizontal: false, reversed: false },
			source: 0,
		}),
	).toBeUndefined()
})

it('counts every slot for a source from another list, including an empty list', () => {
	expect(
		findSlot({
			boxes: [],
			point: { x: 0, y: 0 },
			axis: { horizontal: false, reversed: false },
			source: undefined,
		}),
	).toEqual({ index: 0, edge: 'bottom' })
	expect(
		findSlot({
			boxes: DRAG_SLOT_BOXES.slice(0, 1),
			point: { x: 100, y: 100 },
			axis: { horizontal: false, reversed: false },
			source: undefined,
		}),
	).toEqual({ index: 1, edge: 'bottom' })
})

it('steps by the depth into each edge zone and holds still between the zones', () => {
	const { zone, step } = DRAG_SCROLL
	const box = Object.freeze({ top: 100, left: 50, width: 300, height: 400 })
	const point = Object.freeze({ x: 200, y: 300 })
	const input = Object.freeze({ box, point })
	expect(computeScroll(input)).toEqual({ x: 0, y: 0 })
	expect(input).toEqual({
		box: { top: 100, left: 50, width: 300, height: 400 },
		point: { x: 200, y: 300 },
	})
	expect(computeScroll({ box, point: { x: 200, y: 100 + zone } })).toEqual({ x: 0, y: 0 })
	expect(computeScroll({ box, point: { x: 200, y: 500 - zone } })).toEqual({ x: 0, y: 0 })
	expect(computeScroll({ box, point: { x: 200, y: 100 + zone - 1 } })).toEqual({ x: 0, y: -1 })
	expect(computeScroll({ box, point: { x: 350 - zone / 2, y: 300 } })).toEqual({
		x: step / 2,
		y: 0,
	})
	expect(computeScroll({ box, point: { x: 50, y: 100 } })).toEqual({ x: -step, y: -step })
	expect(computeScroll({ box, point: { x: 350, y: 500 } })).toEqual({ x: step, y: step })
})

it('takes the full step beyond an edge and splits an axis shorter than two zones', () => {
	const { zone, step } = DRAG_SCROLL
	const box = { top: 0, left: 0, width: 300, height: zone }
	expect(computeScroll({ box, point: { x: -40, y: zone / 2 } })).toEqual({ x: -step, y: 0 })
	expect(computeScroll({ box, point: { x: 900, y: zone * 3 } })).toEqual({ x: step, y: step })
	expect(computeScroll({ box, point: { x: 150, y: 0 } })).toEqual({ x: 0, y: -step })
	expect(computeScroll({ box, point: { x: 150, y: zone / 4 } })).toEqual({ x: 0, y: -step / 2 })
	expect(computeScroll({ box, point: { x: 150, y: (zone * 3) / 4 } })).toEqual({
		x: 0,
		y: step / 2,
	})
})

it('returns no step for an empty box or a coordinate that is not a number', () => {
	const result = computeScroll({
		box: { top: 0, left: 0, width: 0, height: Number.NaN },
		point: { x: 0, y: 0 },
	})
	expect(Object.is(result.x, 0) && Object.is(result.y, 0)).toBe(true)
	const unknown = computeScroll({
		box: { top: 0, left: 0, width: 300, height: 300 },
		point: { x: Number.NaN, y: -0 },
	})
	expect(Object.is(unknown.x, 0)).toBe(true)
	expect(unknown.y).toBe(-DRAG_SCROLL.step)
})

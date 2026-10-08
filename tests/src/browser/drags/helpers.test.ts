import { findSlot } from '@src/browser'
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

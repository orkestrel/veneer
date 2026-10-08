import type { DragScrollInput, DragScrollResult, DragSlotInput, DragSlotResult } from './types.js'
import { DRAG_SCROLL } from './constants.js'

/**
 * Resolves a pointer to an insertion index and a physical edge without reading the DOM.
 * @param input - Ordered rectangles, pointer coordinates, resolved axis, and source index.
 * @returns The slot among items without the source, or undefined for its own position or a source index outside the rectangles. A source from another list counts every slot, and an empty list resolves to index 0.
 * @example
 * findSlot({
 *   boxes: [{ top: 0, left: 0, width: 80, height: 40 }, { top: 60, left: 0, width: 80, height: 40 }],
 *   point: { x: 10, y: 110 },
 *   axis: { horizontal: false, reversed: false },
 *   source: 0,
 * }) // { index: 1, edge: 'bottom' }
 */
export function findSlot(input: DragSlotInput): DragSlotResult | undefined {
	const { source } = input
	if (source !== undefined && !input.boxes[source]) return undefined
	const { horizontal, reversed } = input.axis
	const remaining = input.boxes.filter((_, index) => index !== source)
	const coordinate = horizontal ? input.point.x : input.point.y
	const next = remaining.findIndex((box) => {
		const midpoint = horizontal ? box.left + box.width / 2 : box.top + box.height / 2
		return coordinate < midpoint !== reversed
	})
	const index = next === -1 ? remaining.length : next
	if (index === source) return undefined
	const leading = index < remaining.length !== reversed
	return { index, edge: horizontal ? (leading ? 'left' : 'right') : leading ? 'top' : 'bottom' }
}

/**
 * Computes one auto-scroll step from a pointer's depth into a container's edge zones.
 * @param input - The container's visible rectangle and the pointer.
 * @returns The step along each axis. It grows with the depth into an edge zone up to `DRAG_SCROLL.step` and is 0 outside both zones of that axis. A pointer beyond an edge takes the full step, and an axis shorter than two zones splits its extent between them.
 * @example
 * computeScroll({
 *   box: { top: 0, left: 0, width: 300, height: 400 },
 *   point: { x: 150, y: 388 },
 * }) // { x: 0, y: 18 }
 */
export function computeScroll(input: DragScrollInput): DragScrollResult {
	const { box, point } = input
	const [x = 0, y = 0] = [
		{ coordinate: point.x, start: box.left, size: box.width },
		{ coordinate: point.y, start: box.top, size: box.height },
	].map(({ coordinate, start, size }) => {
		const zone = Math.min(DRAG_SCROLL.zone, size / 2)
		const leading = zone - (coordinate - start)
		const trailing = zone - (start + size - coordinate)
		if (!(zone > 0)) return 0
		if (leading > 0) return -Math.ceil((DRAG_SCROLL.step * Math.min(leading, zone)) / zone)
		if (trailing > 0) return Math.ceil((DRAG_SCROLL.step * Math.min(trailing, zone)) / zone)
		return 0
	})
	return { x, y }
}

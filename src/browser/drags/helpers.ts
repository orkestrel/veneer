import type { DragSlotInput, DragSlotResult } from './types.js'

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

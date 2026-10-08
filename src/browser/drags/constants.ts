import type { DragEventMap, DragOptions } from './types.js'

/** Maps sortable-list hooks to their wire events. */
export const DRAG_EVENTS: Readonly<Record<keyof DragEventMap, string>> = Object.freeze({
	start: 'start.vn.drag',
	move: 'move.vn.drag',
	end: 'end.vn.drag',
})

/** Supplies sortable-list options with no initial hooks. */
export const DRAG_DEFAULTS: DragOptions = Object.freeze({})

/** Sets the CSS pixel distance that a touch or pen press travels before its drag starts. */
export const DRAG_SLOP = 15

/** Sets the auto-scroll edge-zone depth and the largest per-move step in CSS pixels. */
export const DRAG_SCROLL: Readonly<{ zone: number; step: number }> = Object.freeze({
	zone: 48,
	step: 24,
})

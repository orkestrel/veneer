import type { DragEventMap, DragOptions } from './types.js'

/** Maps sortable-list hooks to their wire events. */
export const DRAG_EVENTS: Readonly<Record<keyof DragEventMap, string>> = Object.freeze({
	start: 'start.vn.drag',
	move: 'move.vn.drag',
	end: 'end.vn.drag',
})

/** Supplies sortable-list options with no initial hooks. */
export const DRAG_DEFAULTS: DragOptions = Object.freeze({})

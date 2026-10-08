import type { ComponentEvent, ComponentHooks, ComponentInterface } from '../types.js'

/** Supplies ordered item geometry and a pointer for slot resolution. */
export interface DragSlotInput {
	/** Supplies item rectangles in DOM order, including the source. */
	readonly boxes: ReadonlyArray<{
		readonly top: number
		readonly left: number
		readonly width: number
		readonly height: number
	}>
	/** Supplies viewport coordinates in the rectangles' coordinate space. */
	readonly point: { readonly x: number; readonly y: number }
	/** Describes the physical axis and whether DOM order runs backward along it. */
	readonly axis: { readonly horizontal: boolean; readonly reversed: boolean }
	/** Identifies the source's zero-based index in the rectangles, or undefined for an item from another list. */
	readonly source: number | undefined
}

/** Describes an insertion among the remaining items and its adjacent physical edge. */
export interface DragSlotResult {
	/** Gives the insertion index after removing the source. */
	readonly index: number
	/** Names the next item's leading edge, or the last item's trailing edge at the end. */
	readonly edge: 'top' | 'right' | 'bottom' | 'left'
}

/** Supplies a scroll container's visible rectangle and a pointer for auto-scroll. */
export interface DragScrollInput {
	/** Supplies the container's visible rectangle in viewport coordinates. */
	readonly box: DragSlotInput['boxes'][number]
	/** Supplies the pointer in the rectangle's coordinate space. */
	readonly point: DragSlotInput['point']
}

/** Describes one auto-scroll step in CSS pixels along each physical axis. */
export interface DragScrollResult {
	/** Gives the horizontal step; a negative step scrolls toward the left edge. */
	readonly x: number
	/** Gives the vertical step; a negative step scrolls toward the top edge. */
	readonly y: number
}

/** Describes a list controller that receives native pointer and keyboard input. */
export interface DragInterface extends ComponentInterface {
	/** Routes native input for a direct child or drag target input for the host. */
	receive(event: Event, item: HTMLElement): void
	/**
	 * Ends an outstanding drag without moving its item.
	 * @param native - If `true`, leaves a touch or pen session active; if `false`, ends either session. Default: `false`.
	 */
	end(native?: boolean): void
}

/** Maps sortable-list notifications to their payloads. */
export interface DragEventMap {
	/** Carries the item before a grab; prevention refuses the grab. */
	readonly start: ComponentEvent<{ readonly item: HTMLElement }>
	/** Carries the source host, its index, and the target index before a move; prevention leaves the DOM unchanged. */
	readonly move: ComponentEvent<{
		readonly item: HTMLElement
		readonly source: HTMLElement
		readonly from: number
		readonly to: number
		readonly by: 'pointer' | 'keyboard' | 'command'
	}>
	/** Carries the item and whether the controller moved it. */
	readonly end: ComponentEvent<{ readonly item: HTMLElement; readonly moved: boolean }>
}

/** Configures the initial sortable-list hooks. */
export interface DragOptions {
	/** Supplies hooks for this component lifetime. Default: none. */
	readonly on?: ComponentHooks<DragEventMap>
}

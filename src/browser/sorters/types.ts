import type { TableDirection, TableOptions, TableOrder } from '@orkestrel/table'
import type { ComponentEvent, ComponentHooks, ComponentInterface } from '../types.js'

/** Describes a table's column sorting controller. */
export interface SorterInterface extends ComponentInterface {
	/** Returns the active column term, or undefined in store order. */
	readonly order: TableOrder | undefined
	/**
	 * Requests a column order through the cancelable sort event.
	 * @param column - Header cell index to sort.
	 * @param direction - Requested direction; omitted to restore store order.
	 */
	sort(column: number, direction?: TableDirection): void
	/** Releases the table document and restores authored header attributes. */
	destroy(): void
}

/** Describes the requested column and its optional direction. */
export interface SorterDetail {
	readonly column: number
	readonly direction?: TableDirection
}

/** Maps column sorting requests to their cancelable event. */
export interface SorterEventMap {
	readonly sort: ComponentEvent<SorterDetail>
}

/** Configures sorting hooks and table error reporting. */
export interface SorterOptions {
	/** Supplies hooks for this component lifetime. Default: none. */
	readonly on?: ComponentHooks<SorterEventMap>
	/** Receives table listener and reconciliation failures. Default: none. */
	readonly error?: TableOptions['error']
}

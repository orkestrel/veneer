import type { ComponentEvent, ComponentHooks, ComponentInterface } from '../types.js'

/** Describes a form's unsaved changes and document departure sentinel. */
export interface SentinelInterface extends ComponentInterface {
	/** Reports whether the form document differs from its baseline. */
	readonly dirty: boolean
	/** Adopts the controls' values as the saved baseline. */
	clean(): void
	/** Releases the form document, listeners, and registry ownership. */
	destroy(): void
}

/** Maps form dirtiness transitions to their notifications. */
export interface SentinelEventMap {
	/** Announces that the form document differs from its baseline. */
	readonly dirty: ComponentEvent
	/** Announces that the form document matches its baseline. */
	readonly clean: ComponentEvent
}

/** Configures the initial unsaved-changes hooks. */
export interface SentinelOptions {
	/** Supplies hooks for this component lifetime. Default: none. */
	readonly on?: ComponentHooks<SentinelEventMap>
}

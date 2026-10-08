import type { ComponentEvent, ComponentHooks, ComponentInterface } from '../types.js'

/** Describes a host's platform fullscreen session. */
export interface FullscreenInterface extends ComponentInterface {
	/** Reports whether this host is the document's fullscreen element. */
	readonly active: boolean
	/** Requests fullscreen after a cancelable notification and reports any rejection. */
	enter(): Promise<void>
	/** Exits this host's fullscreen session after a cancelable notification. */
	exit(): Promise<void>
	/** Enters or exits according to the platform's current fullscreen element. */
	toggle(): Promise<void>
}

/** Maps fullscreen notifications to their payloads. */
export interface FullscreenEventMap {
	/** Announces an entry request; prevention cancels it. */
	readonly enter: ComponentEvent
	/** Announces an exit request; prevention cancels it. */
	readonly exit: ComponentEvent
	/** Carries the host's active state after a platform change. */
	readonly change: ComponentEvent<{ readonly active: boolean }>
	/** Carries the unchanged rejection value, or undefined for an external native error event. */
	readonly error: ComponentEvent<{ readonly error: unknown }>
}

/** Configures the initial fullscreen hooks. */
export interface FullscreenOptions {
	/** Supplies hooks for this component lifetime. Default: none. */
	readonly on?: ComponentHooks<FullscreenEventMap>
}

import type { ComponentEvent, ComponentHooks, ComponentInterface } from '../types.js'

/** Describes a host's screen wake lock and retained intent. */
export interface WakeInterface extends ComponentInterface {
	/** Reports whether a live sentinel is held. */
	readonly active: boolean
	/** Reports whether the screen lock remains requested after a platform release. */
	readonly pressed: boolean
	/** Requests a screen wake lock after a cancelable notification. */
	acquire(): Promise<void>
	/** Clears the intent and releases a held sentinel after a cancelable notification. */
	release(): Promise<void>
	/** Acquires or releases according to the retained intent. */
	toggle(): Promise<void>
}

/** Maps screen wake lock notifications to their payloads. */
export interface WakeEventMap {
	/** Announces an acquisition request; prevention cancels it. */
	readonly acquire: ComponentEvent
	/** Announces a held sentinel's release request; prevention keeps it. */
	readonly release: ComponentEvent
	/** Carries the sentinel's active state after a platform change. */
	readonly change: ComponentEvent<{ readonly active: boolean }>
	/** Carries the unchanged platform rejection value, a `NotAllowedError` DOMException in an insecure context, or a `NotSupportedError` DOMException when a secure context has no wake lock API. */
	readonly error: ComponentEvent<{ readonly error: unknown }>
}

/** Configures the initial screen wake lock hooks. */
export interface WakeOptions {
	/** Supplies hooks for this component lifetime. Default: none. */
	readonly on?: ComponentHooks<WakeEventMap>
}

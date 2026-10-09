import type { ComponentEvent, ComponentHooks, ComponentInterface } from '../types.js'

/** Describes a host whose text can be copied to the clipboard. */
export interface CopierInterface extends ComponentInterface {
	/** Copies the current host text after a cancelable notification and reports the settled write. */
	copy(): Promise<void>
}

/** Maps copy notifications to their payloads. */
export interface CopierEventMap {
	/** Carries the text before the write; preventing the event cancels the operation. */
	readonly copy: ComponentEvent<{ readonly text: string }>
	/** Carries the attempted text and, only on failure, the platform rejection or the controller's `NotAllowedError`, `NotSupportedError`, or `UnknownError` DOMException. */
	readonly result: ComponentEvent<{ readonly text: string; readonly error?: DOMException }>
}

/** Configures the initial copy and result hooks. */
export interface CopierOptions {
	/** Supplies hooks for this component lifetime. Default: none. */
	readonly on?: ComponentHooks<CopierEventMap>
}

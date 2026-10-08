import type { ComponentEvent, ComponentHooks, ComponentInterface } from '../types.js'

/** Describes a host whose text follows its datetime attribute. */
export interface TimeInterface extends ComponentInterface {
	/** Reports whether a timeout is armed. */
	readonly active: boolean
	/** Re-reads the instant, writes relative text, and re-arms its timeout. */
	write(): void
}

/** Maps relative-time notifications to their payloads. */
export interface TimeEventMap {
	/** Carries the signed value and unit written to the host. */
	readonly change: ComponentEvent<{
		readonly value: number
		readonly unit: Intl.RelativeTimeFormatUnit
	}>
	/** Carries a refusal naming the datetime attribute. */
	readonly error: ComponentEvent<{ readonly error: RangeError }>
}

/** Configures the initial relative-time hooks. */
export interface TimeOptions {
	/** Supplies hooks for this component lifetime. Default: none. */
	readonly on?: ComponentHooks<TimeEventMap>
}

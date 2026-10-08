import type { TimeEventMap, TimeOptions } from './types.js'

/** Maps relative-time hooks to their wire events. */
export const TIME_EVENTS: Readonly<Record<keyof TimeEventMap, string>> = Object.freeze({
	change: 'change.vn.time',
	error: 'error.vn.time',
})

/** Supplies relative-time options with no initial hooks. */
export const TIME_DEFAULTS: TimeOptions = Object.freeze({})

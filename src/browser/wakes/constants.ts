import type { WakeEventMap, WakeOptions } from './types.js'

/** Maps screen wake lock hooks to their wire events. */
export const WAKE_EVENTS: Readonly<Record<keyof WakeEventMap, string>> = Object.freeze({
	acquire: 'acquire.vn.wake',
	release: 'release.vn.wake',
	change: 'change.vn.wake',
	error: 'error.vn.wake',
})

/** Supplies screen wake lock options with no initial hooks. */
export const WAKE_DEFAULTS: WakeOptions = Object.freeze({})

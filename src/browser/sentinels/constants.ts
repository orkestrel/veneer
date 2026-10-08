import type { SentinelEventMap, SentinelOptions } from './types.js'

/** Maps unsaved-changes hooks to their wire events. */
export const SENTINEL_EVENTS: Readonly<Record<keyof SentinelEventMap, string>> = Object.freeze({
	dirty: 'dirty.vn.sentinel',
	clean: 'clean.vn.sentinel',
})

/** Supplies unsaved-changes options with no initial hooks. */
export const SENTINEL_DEFAULTS: SentinelOptions = Object.freeze({})

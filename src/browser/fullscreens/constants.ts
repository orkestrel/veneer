import type { FullscreenEventMap, FullscreenOptions } from './types.js'

/** Maps fullscreen hooks to their wire events. */
export const FULLSCREEN_EVENTS: Readonly<Record<keyof FullscreenEventMap, string>> = Object.freeze({
	enter: 'enter.vn.fullscreen',
	exit: 'exit.vn.fullscreen',
	change: 'change.vn.fullscreen',
	error: 'error.vn.fullscreen',
})

/** Supplies fullscreen options with no initial hooks. */
export const FULLSCREEN_DEFAULTS: FullscreenOptions = Object.freeze({})

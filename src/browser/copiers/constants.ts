import type { CopierEventMap, CopierOptions } from './types.js'

/** Maps copy hooks to their wire events. */
export const COPIER_EVENTS: Readonly<Record<keyof CopierEventMap, string>> = Object.freeze({
	copy: 'copy.vn.copier',
	result: 'result.vn.copier',
})

/** Supplies copy options with no initial hooks. */
export const COPIER_DEFAULTS: CopierOptions = Object.freeze({})

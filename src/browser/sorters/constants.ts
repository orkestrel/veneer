import type { SorterEventMap, SorterOptions } from './types.js'

/** Maps column sorting hooks to their wire events. */
export const SORTER_EVENTS: Readonly<Record<keyof SorterEventMap, string>> = Object.freeze({
	sort: 'sort.vn.sorter',
})

/** Supplies column sorting options with no initial hooks. */
export const SORTER_DEFAULTS: SorterOptions = Object.freeze({})

/** Names the hidden column that holds minted row identities. */
export const SORTER_KEY = 'row'

/** Matches signed decimal integers and fractions without exponent notation. */
export const SORTER_DECIMAL = /^[+-]?\d+(?:\.\d+)?$/u

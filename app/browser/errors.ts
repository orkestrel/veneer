import type { PreferenceErrorOptions, PreferenceFailure } from './types.js'

/** Identifies a storage refusal without replacing its platform cause. */
export class PreferenceError extends Error {
	readonly code: PreferenceFailure

	constructor(message: string, options: PreferenceErrorOptions) {
		super(message, { cause: options.cause })
		this.name = 'PreferenceError'
		this.code = options.code
	}
}

import type { PreferenceFailure } from './types.js'

/** Identifies a storage refusal without replacing its platform cause. */
export class PreferenceError extends Error {
	readonly code: PreferenceFailure

	constructor(code: PreferenceFailure, cause?: unknown) {
		super(`Preferences: ${code}`, { cause })
		this.name = 'PreferenceError'
		this.code = code
	}
}

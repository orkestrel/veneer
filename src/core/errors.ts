import type { VeneerErrorCode } from './types.js'
import { isInstance } from '@orkestrel/contract'

/** Reports a browser engine failure with its machine-readable code and optional context. */
export class VeneerError extends Error {
	readonly code: VeneerErrorCode
	readonly context?: Readonly<Record<string, unknown>>

	/**
	 * Creates a coded browser failure.
	 * @param code - Failure callers can distinguish.
	 * @param message - Explanation of the failure.
	 * @param context - Details associated with the failure.
	 */
	constructor(code: VeneerErrorCode, message: string, context?: Readonly<Record<string, unknown>>) {
		super(message)
		this.name = 'VeneerError'
		this.code = code
		if (context !== undefined) this.context = context
	}
}

/**
 * Checks whether a caught value is an error instance created by this package.
 * @param value - Value to narrow, including a hostile proxy.
 * @returns True if the value is an instance of this package's error class; false otherwise.
 * @example
 * if (isVeneerError(error)) console.error(error.code)
 */
export function isVeneerError(value: unknown): value is VeneerError {
	return isInstance(value, VeneerError)
}

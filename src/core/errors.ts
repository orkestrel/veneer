import type { VeneerErrorCode, VeneerErrorOptions } from './types.js'
import { holds, INTRINSICS, isRecord } from '@orkestrel/contract'
import { VENEER_ERROR_BRAND, VENEER_ERROR_CODES } from './constants.js'

/**
 * Reports a browser engine failure with its machine-readable code and optional context.
 *
 * @remarks
 * The constructor stamps an own non-enumerable, non-writable `VENEER_ERROR_BRAND` property whose value is the error itself, which `isVeneerError` reads to recognize an error from any copy of the package.
 */
export class VeneerError extends Error {
	readonly code: VeneerErrorCode
	readonly context?: Readonly<Record<string, unknown>>

	/**
	 * Creates a coded browser failure.
	 * @param message - Explanation of the failure.
	 * @param options - Failure code callers can distinguish, and the details associated with the failure.
	 */
	constructor(message: string, options: VeneerErrorOptions) {
		super(message)
		this.name = 'VeneerError'
		this.code = options.code
		if (options.context !== undefined) this.context = options.context
		INTRINSICS.define(this, VENEER_ERROR_BRAND, { value: this })
	}
}

/**
 * Checks whether a caught value is a branded `VeneerError` from any copy of this package.
 * @param value - Value to narrow, including a hostile proxy.
 * @returns True if the value is an `Error` subclass instance whose own brand holds the value itself, whose code `VENEER_ERROR_CODES` declares, and whose context is absent or a plain record; false otherwise.
 * @remarks
 * The brand marks recognition, never proof that the constructor ran. A subclass instance passes; a transparent `Proxy` over a branded error, a same-code look-alike without the brand, and a plain object carrying the brand fail. An error from another realm fails, because the value must be an instance of this realm's `Error`.
 * @example
 * if (isVeneerError(error)) console.error(error.code)
 */
export function isVeneerError(value: unknown): value is VeneerError {
	return holds(() => {
		if (!(value instanceof INTRINSICS.error)) return false
		if (INTRINSICS.prototype(value) === INTRINSICS.error.prototype) return false
		if (INTRINSICS.describe(value, VENEER_ERROR_BRAND)?.value !== value) return false
		if (!('code' in value) || !VENEER_ERROR_CODES.some((code) => code === value.code)) return false
		return !('context' in value) || value.context === undefined || isRecord(value.context)
	})
}

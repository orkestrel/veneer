import type { VeneerErrorCode } from '@src/core'
import { isVeneerError, VeneerError } from '@src/core'
import { describe, expect, expectTypeOf, it } from 'vitest'

describe('VeneerError', () => {
	it('retains the code, message, and aggregate context', () => {
		const context = { errors: [new Error('Teardown failed')] }
		const error = new VeneerError('ENGINE_DESTROY', 'Component teardown failed', context)
		expect(error).toBeInstanceOf(Error)
		expect(error.name).toBe('VeneerError')
		expect(error.message).toBe('Component teardown failed')
		expect(error.code).toBe('ENGINE_DESTROY')
		expect(error.context).toBe(context)
		expectTypeOf(error.code).toEqualTypeOf<VeneerErrorCode>()
	})
	it('admits each failure code without context', () => {
		expect(new VeneerError('TIP_HIDDEN', 'Hidden').context).toBeUndefined()
		expect(new VeneerError('DROPDOWN_MENU', 'Missing').code).toBe('DROPDOWN_MENU')
	})
	it('narrows an error and refuses ordinary errors and matching records', () => {
		const caught: unknown = new VeneerError('TIP_HIDDEN', 'Hidden')
		expect(isVeneerError(caught)).toBe(true)
		if (!isVeneerError(caught)) throw new Error('Expected a coded failure')
		expectTypeOf(caught).toEqualTypeOf<VeneerError>()
		expect(caught.code).toBe('TIP_HIDDEN')
		expect(isVeneerError(new Error('Hidden'))).toBe(false)
		expect(isVeneerError({ name: 'VeneerError', code: 'TIP_HIDDEN' })).toBe(false)
		expect(isVeneerError(undefined)).toBe(false)
		expect(isVeneerError(null)).toBe(false)
	})
	it('refuses a hostile or revoked proxy without throwing', () => {
		expect(
			isVeneerError(
				new Proxy(
					{},
					{
						getPrototypeOf() {
							throw new Error('Refused')
						},
					},
				),
			),
		).toBe(false)
		const revoked = Proxy.revocable({}, {})
		revoked.revoke()
		expect(isVeneerError(revoked.proxy)).toBe(false)
	})
})

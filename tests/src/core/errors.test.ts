import type { VeneerErrorCode } from '@src/core'
import { isVeneerError, VENEER_ERROR_BRAND, VENEER_ERROR_CODES, VeneerError } from '@src/core'
import { describe, expect, expectTypeOf, it } from 'vitest'

describe('VeneerError', () => {
	it('retains the code, message, and aggregate context', () => {
		const context = { errors: [new Error('Teardown failed')] }
		const error = new VeneerError('VENEER_DESTROY', 'Component teardown failed', context)
		expect(error).toBeInstanceOf(Error)
		expect(error.name).toBe('VeneerError')
		expect(error.message).toBe('Component teardown failed')
		expect(error.code).toBe('VENEER_DESTROY')
		expect(error.context).toBe(context)
		expectTypeOf(error.code).toEqualTypeOf<VeneerErrorCode>()
	})
	it('admits each failure code without context', () => {
		expect(new VeneerError('TIP_HIDDEN', 'Hidden').context).toBeUndefined()
		expect(new VeneerError('DROPDOWN_MENU', 'Missing').code).toBe('DROPDOWN_MENU')
		expect(new VeneerError('INTAKE_INPUT', 'Missing input').code).toBe('INTAKE_INPUT')
		expect(new VeneerError('INTAKE_LIMIT', 'Invalid limit').code).toBe('INTAKE_LIMIT')
		expect(new VeneerError('INTAKE_OWNER', 'Owned input').code).toBe('INTAKE_OWNER')
		expect(new VeneerError('SPLITTER_ANATOMY', 'Missing pane').code).toBe('SPLITTER_ANATOMY')
		expect(new VeneerError('SPLITTER_ID', 'Missing id').code).toBe('SPLITTER_ID')
		expect(new VeneerError('SPLITTER_NAME', 'Missing name').code).toBe('SPLITTER_NAME')
		expect(new VeneerError('SPLITTER_OPTIONS', 'Invalid options').code).toBe('SPLITTER_OPTIONS')
		expect(new VeneerError('SPLITTER_SIZE', 'Invalid size').code).toBe('SPLITTER_SIZE')
	})
	it('declares every code in one frozen list that the code type derives from', () => {
		expect(VENEER_ERROR_CODES).toStrictEqual([
			'VENEER_DESTROY',
			'VENEER_DESTROYED',
			'VENEER_ROOT',
			'REGISTRY_COMPONENT',
			'REGISTRY_CONFLICT',
			'TIP_HIDDEN',
			'DROPDOWN_MENU',
			'INTAKE_INPUT',
			'INTAKE_LIMIT',
			'INTAKE_OWNER',
			'ATTACH_ANATOMY',
			'ATTACH_LIMIT',
			'SPLITTER_ANATOMY',
			'SPLITTER_ID',
			'SPLITTER_NAME',
			'SPLITTER_OPTIONS',
			'SPLITTER_SIZE',
			'RESIZER_ANATOMY',
			'RESIZER_NAME',
			'RESIZER_OPTIONS',
			'RESIZER_COLUMN',
			'RESIZER_SIZE',
			'LISTBOX_ANATOMY',
			'FOLLOW_ANATOMY',
			'CONFIRM_BUTTON',
			'TOASTER_OPTIONS',
			'AUTOCOMPLETE_MARKER',
			'AUTOCOMPLETE_PRESENTATION',
			'PALETTE_KEY',
			'PALETTE_MODAL',
			'PALETTE_MARKER',
			'PALETTE_PRESENTATION',
			'COMBOBOX_CONTROL',
			'COMBOBOX_MARKER',
			'COMBOBOX_PRESENTATION',
			'TAGGER_CONTROL',
			'TAGGER_LIMIT',
			'TAGGER_PARENT',
			'TAGGER_PRESENTATION',
			'TREE_ANATOMY',
			'TREE_LEVEL',
			'TREE_CHILDREN',
			'FORM_HOST',
			'FORM_BINDING',
			'FORM_DOCUMENT',
			'TABLE_HOST',
			'TABLE_BINDING',
			'TABLE_DOCUMENT',
		])
		expect(Object.isFrozen(VENEER_ERROR_CODES)).toBe(true)
		expectTypeOf<VeneerErrorCode>().toEqualTypeOf<(typeof VENEER_ERROR_CODES)[number]>()
	})
	it('stamps an own non-enumerable, non-writable brand that holds the error itself', () => {
		const error = new VeneerError('TIP_HIDDEN', 'Hidden')
		expect(VENEER_ERROR_BRAND).toBe(Symbol.for('@orkestrel/veneer.VeneerError'))
		expect(Object.getOwnPropertyDescriptor(error, VENEER_ERROR_BRAND)).toStrictEqual({
			value: error,
			enumerable: false,
			writable: false,
			configurable: false,
		})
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
	it('accepts a subclass instance, which holds its own identity under the brand', () => {
		const subclass: unknown = Reflect.construct(
			VeneerError,
			['TIP_HIDDEN', 'Hidden'],
			class Subclass extends VeneerError {},
		)
		expect(Object.getPrototypeOf(Object.getPrototypeOf(subclass))).toBe(VeneerError.prototype)
		expect(isVeneerError(subclass)).toBe(true)
	})
	it('refuses a same-code look-alike, a transparent proxy, and a plain object carrying the brand', () => {
		const lookalike: unknown = Object.assign(Object.create(VeneerError.prototype), {
			code: 'TIP_HIDDEN',
			message: 'Hidden',
		})
		expect(lookalike).toBeInstanceOf(VeneerError)
		expect(isVeneerError(lookalike)).toBe(false)
		const proxy = new Proxy(new VeneerError('TIP_HIDDEN', 'Hidden'), {})
		expect(proxy).toBeInstanceOf(VeneerError)
		expect(isVeneerError(proxy)).toBe(false)
		const plain = { code: 'TIP_HIDDEN' }
		Object.defineProperty(plain, VENEER_ERROR_BRAND, { value: plain })
		expect(isVeneerError(plain)).toBe(false)
	})
	it('refuses a branded base error, an undeclared code, and a context that is no record', () => {
		const base = Object.assign(new Error('Hidden'), { code: 'TIP_HIDDEN' })
		Object.defineProperty(base, VENEER_ERROR_BRAND, { value: base })
		expect(isVeneerError(base)).toBe(false)
		const undeclared = new VeneerError('TIP_HIDDEN', 'Hidden')
		Reflect.set(undeclared, 'code', 'TIP_UNDECLARED')
		expect(isVeneerError(undeclared)).toBe(false)
		const listed = new VeneerError('TIP_HIDDEN', 'Hidden', { trigger: 'button' })
		expect(isVeneerError(listed)).toBe(true)
		Reflect.set(listed, 'context', 'button')
		expect(isVeneerError(listed)).toBe(false)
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

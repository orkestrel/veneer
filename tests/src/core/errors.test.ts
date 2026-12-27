import type { VeneerErrorCode } from '@src/core'
import { isVeneerError, VENEER_ERROR_BRAND, VENEER_ERROR_CODES, VeneerError } from '@src/core'
import { describe, expect, expectTypeOf, it } from 'vitest'

describe('VeneerError', () => {
	it('retains the code, message, and aggregate context', () => {
		const context = { errors: [new Error('Teardown failed')] }
		const error = new VeneerError('Component teardown failed', { code: 'VENEER_DESTROY', context })
		expect(error).toBeInstanceOf(Error)
		expect(error.name).toBe('VeneerError')
		expect(error.message).toBe('Component teardown failed')
		expect(error.code).toBe('VENEER_DESTROY')
		expect(error.context).toBe(context)
		expectTypeOf(error.code).toEqualTypeOf<VeneerErrorCode>()
	})
	it('admits each failure code without context', () => {
		expect(new VeneerError('Hidden', { code: 'TIP_HIDDEN' }).context).toBeUndefined()
		expect(new VeneerError('Missing', { code: 'DROPDOWN_MENU' }).code).toBe('DROPDOWN_MENU')
		expect(new VeneerError('Missing input', { code: 'INTAKE_INPUT' }).code).toBe('INTAKE_INPUT')
		expect(new VeneerError('Invalid limit', { code: 'INTAKE_OPTIONS' }).code).toBe('INTAKE_OPTIONS')
		expect(new VeneerError('Owned input', { code: 'INTAKE_OWNER' }).code).toBe('INTAKE_OWNER')
		expect(new VeneerError('Missing pane', { code: 'SPLITTER_ANATOMY' }).code).toBe(
			'SPLITTER_ANATOMY',
		)
		expect(new VeneerError('Missing id', { code: 'SPLITTER_ID' }).code).toBe('SPLITTER_ID')
		expect(new VeneerError('Missing name', { code: 'SPLITTER_NAME' }).code).toBe('SPLITTER_NAME')
		expect(new VeneerError('Invalid options', { code: 'SPLITTER_OPTIONS' }).code).toBe(
			'SPLITTER_OPTIONS',
		)
		expect(new VeneerError('Invalid size', { code: 'SPLITTER_SIZE' }).code).toBe('SPLITTER_SIZE')
	})
	it('declares every code in one frozen list that the code type derives from', () => {
		expect(VENEER_ERROR_CODES).toStrictEqual([
			'COMPONENT_ELEMENT',
			'VENEER_DESTROY',
			'VENEER_DESTROYED',
			'VENEER_ROOT',
			'REGISTRY_COMPONENT',
			'REGISTRY_CONFLICT',
			'TIP_HIDDEN',
			'TIP_OPTIONS',
			'DROPDOWN_MENU',
			'INTAKE_INPUT',
			'INTAKE_OPTIONS',
			'INTAKE_OWNER',
			'ATTACH_ANATOMY',
			'ATTACH_OPTIONS',
			'SPLITTER_ANATOMY',
			'SPLITTER_ID',
			'SPLITTER_NAME',
			'SPLITTER_OPTIONS',
			'SPLITTER_SIZE',
			'FLOATER_ANATOMY',
			'FLOATER_NAME',
			'FLOATER_OPTIONS',
			'FLOATER_PLACE',
			'INTERVAL_ANATOMY',
			'INTERVAL_OPTIONS',
			'RESIZER_ANATOMY',
			'RESIZER_NAME',
			'RESIZER_OPTIONS',
			'RESIZER_COLUMN',
			'RESIZER_SIZE',
			'LISTBOX_ANATOMY',
			'LISTBOX_OPTIONS',
			'FOLLOW_ANATOMY',
			'FOLLOW_OPTIONS',
			'COPIER_OPTIONS',
			'CONFIRM_BUTTON',
			'CONFIRM_OPTIONS',
			'DRAG_OPTIONS',
			'FULLSCREEN_OPTIONS',
			'MODE_OPTIONS',
			'WAKE_OPTIONS',
			'POPOUT_OPTIONS',
			'TIME_OPTIONS',
			'CLOCK_OPTIONS',
			'TIMER_OPTIONS',
			'PASSWORD_ANATOMY',
			'PASSWORD_OPTIONS',
			'CALENDAR_OPTIONS',
			'WIZARD_ANATOMY',
			'WIZARD_OPTIONS',
			'PLAYER_ANATOMY',
			'PLAYER_OPTIONS',
			'TOASTER_ANATOMY',
			'TOASTER_OPTIONS',
			'AUTOCOMPLETE_MARKER',
			'AUTOCOMPLETE_PRESENTATION',
			'AUTOCOMPLETE_OPTIONS',
			'PALETTE_KEY',
			'PALETTE_MODAL',
			'PALETTE_MARKER',
			'PALETTE_PRESENTATION',
			'PALETTE_OPTIONS',
			'MENU_OPTIONS',
			'ROVE_ANATOMY',
			'ROVE_OPTIONS',
			'OVERFLOW_ANATOMY',
			'OVERFLOW_OPTIONS',
			'EDITOR_ANATOMY',
			'EDITOR_OPTIONS',
			'COMBOBOX_CONTROL',
			'COMBOBOX_MARKER',
			'COMBOBOX_PRESENTATION',
			'COMBOBOX_OPTIONS',
			'TAGGER_CONTROL',
			'TAGGER_OPTIONS',
			'TAGGER_PARENT',
			'TAGGER_PRESENTATION',
			'TREE_ANATOMY',
			'TREE_LEVEL',
			'TREE_CHILDREN',
			'TREE_LAYOUT',
			'TREE_OPTIONS',
			'FORM_HOST',
			'FORM_BINDING',
			'FORM_DOCUMENT',
			'FORM_MARKUP',
			'FORM_OPTIONS',
			'TABLE_HOST',
			'TABLE_BINDING',
			'TABLE_DOCUMENT',
			'TABLE_OPTIONS',
		])
		expect(Object.isFrozen(VENEER_ERROR_CODES)).toBe(true)
		expectTypeOf<VeneerErrorCode>().toEqualTypeOf<(typeof VENEER_ERROR_CODES)[number]>()
	})
	it('stamps an own non-enumerable, non-writable brand that holds the error itself', () => {
		const error = new VeneerError('Hidden', { code: 'TIP_HIDDEN' })
		expect(VENEER_ERROR_BRAND).toBe(Symbol.for('@orkestrel/veneer.VeneerError'))
		expect(Object.getOwnPropertyDescriptor(error, VENEER_ERROR_BRAND)).toStrictEqual({
			value: error,
			enumerable: false,
			writable: false,
			configurable: false,
		})
	})
	it('narrows an error and refuses ordinary errors and matching records', () => {
		const caught: unknown = new VeneerError('Hidden', { code: 'TIP_HIDDEN' })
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
			['Hidden', { code: 'TIP_HIDDEN' }],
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
		const proxy = new Proxy(new VeneerError('Hidden', { code: 'TIP_HIDDEN' }), {})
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
		const undeclared = new VeneerError('Hidden', { code: 'TIP_HIDDEN' })
		Reflect.set(undeclared, 'code', 'TIP_UNDECLARED')
		expect(isVeneerError(undeclared)).toBe(false)
		const listed = new VeneerError('Hidden', { code: 'TIP_HIDDEN', context: { trigger: 'button' } })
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

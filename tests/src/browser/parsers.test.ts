import {
	VENEER_INTAKE_MIME,
	parseBootstrapAttribute,
	parseIntakeAccept,
	parseMarkupNumber,
} from '@src/browser'
import { describe, expect, it } from 'vitest'

describe('markup number parsing', () => {
	it.each([
		['0', 0],
		['40', 40],
		['-5', -5],
		['-0.5', -0.5],
		['.5', 0.5],
		['2.5', 2.5],
		['4e1', 40],
		['4E+1', 40],
		['25e-1', 2.5],
		['1.5e1', 15],
	])('reads %j, a valid floating-point number, as %d', (text, expected) => {
		expect(parseMarkupNumber(text)).toBe(expected)
	})
	it.each([
		'',
		' ',
		'+40',
		'40.',
		'-.',
		'.',
		'0x1E',
		' 40',
		'40 ',
		'4e',
		'e4',
		'1,5',
		'Infinity',
		'-Infinity',
		'NaN',
		'1e999',
		'abc',
	])('refuses %j, which the HTML number grammar does not admit', (text) => {
		expect(parseMarkupNumber(text)).toBeUndefined()
	})
	it('reads an absent attribute as undefined', () => {
		expect(parseMarkupNumber(null)).toBeUndefined()
	})
})

describe('Bootstrap datum decoding', () => {
	it('decodes booleans, round-trip numbers, nulls, and encoded JSON', () => {
		expect(parseBootstrapAttribute('true')).toBe(true)
		expect(parseBootstrapAttribute('false')).toBe(false)
		expect(parseBootstrapAttribute('1.25')).toBe(1.25)
		expect(parseBootstrapAttribute('NaN')).toBeNaN()
		expect(parseBootstrapAttribute('Infinity')).toBe(Infinity)
		expect(parseBootstrapAttribute('')).toBeNull()
		expect(parseBootstrapAttribute('null')).toBeNull()
		expect(parseBootstrapAttribute('%7B%22delay%22%3A5%7D')).toEqual({ delay: 5 })
		expect(parseBootstrapAttribute('[1,2]')).toEqual([1, 2])
		expect(parseBootstrapAttribute('1e2')).toBe(100)
	})
	it('preserves non-strings and strings outside the decoding population', () => {
		const element = document.createElement('div')
		expect(parseBootstrapAttribute(element)).toBe(element)
		expect(parseBootstrapAttribute(undefined)).toBeUndefined()
		expect(parseBootstrapAttribute(Symbol.for('datum'))).toBe(Symbol.for('datum'))
		expect(parseBootstrapAttribute('01')).toBe('01')
		expect(parseBootstrapAttribute('%bad')).toBe('%bad')
		expect(parseBootstrapAttribute('True')).not.toBe(true)
	})
})

describe('native file accept parsing', () => {
	it('admits exact MIME token punctuation', () => {
		const mime = 'application/x-review~draft'
		expect(parseIntakeAccept(mime)).toEqual([mime])
	})
	it('admits the complete HTTP token punctuation population as normalized literal MIME spelling', () => {
		for (const punctuation of "!#$%&'*+-.^_`|~") {
			const mime = `X${punctuation}REVIEW/X${punctuation}DRAFT`
			expect(parseIntakeAccept(mime)).toEqual([mime.toLowerCase()])
			const leading = `${punctuation}REVIEW/DRAFT${punctuation}`
			expect(parseIntakeAccept(leading)).toEqual([leading.toLowerCase()])
			expect(VENEER_INTAKE_MIME.test(mime.toLowerCase())).toBe(true)
			expect(VENEER_INTAKE_MIME.test(mime.toLowerCase())).toBe(true)
		}
		expect(VENEER_INTAKE_MIME.global).toBe(false)
		expect(VENEER_INTAKE_MIME.sticky).toBe(false)
		for (const mime of [
			'application/x:review',
			'application/x@review',
			'application/x(review)',
			'application/x=review',
			'application/x[review]',
			'application/x\\review',
			'application/x"review',
			'application/x review',
			'application/x\treview',
			'application/x\nreview',
			'application/x-é',
			'application/x/review',
			'application/',
			'/review',
			'application/review;v=1',
			'*/review',
			'text/*',
			'*/*',
		]) {
			expect(parseIntakeAccept(mime)).toBeUndefined()
			expect(VENEER_INTAKE_MIME.test(mime)).toBe(false)
		}
		expect(VENEER_INTAKE_MIME.test('application/review\n')).toBe(false)
		expect(parseIntakeAccept('image/*,audio/*,video/*,.PDF')).toEqual([
			'image/*',
			'audio/*',
			'video/*',
			'.pdf',
		])
	})
	it('normalizes extension, exact MIME, and HTML wildcard tokens while ignoring empty segments', () => {
		expect(parseIntakeAccept(' .PDF, image/PNG, , AUDIO/*,video/*,.tar.gz ')).toEqual([
			'.pdf',
			'image/png',
			'audio/*',
			'video/*',
			'.tar.gz',
		])
		expect(Object.isFrozen(parseIntakeAccept('.txt'))).toBe(true)
		expect(parseIntakeAccept('')).toEqual([])
		expect(parseIntakeAccept('   ')).toEqual([])
	})
	it('fails closed for comma-only, parameterized, malformed, and unsupported wildcard restrictions', () => {
		expect(parseIntakeAccept(', ,')).toBeUndefined()
		expect(parseIntakeAccept('text/plain;charset=utf-8')).toBeUndefined()
		expect(parseIntakeAccept('text/*')).toBeUndefined()
		expect(parseIntakeAccept('*/*')).toBeUndefined()
		expect(parseIntakeAccept('.')).toBeUndefined()
		expect(parseIntakeAccept('image/')).toBeUndefined()
		expect(parseIntakeAccept('.pdf,broken')).toBeUndefined()
	})
})

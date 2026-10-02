import { parseDatum } from '../../../src/browser/parsers.js'
import { describe, expect, it } from 'vitest'

describe('Bootstrap datum decoding', () => {
	it('decodes booleans, round-trip numbers, nulls, and encoded JSON', () => {
		expect(parseDatum('true')).toBe(true)
		expect(parseDatum('false')).toBe(false)
		expect(parseDatum('1.25')).toBe(1.25)
		expect(parseDatum('NaN')).toBeNaN()
		expect(parseDatum('Infinity')).toBe(Infinity)
		expect(parseDatum('')).toBeNull()
		expect(parseDatum('null')).toBeNull()
		expect(parseDatum('%7B%22delay%22%3A5%7D')).toEqual({ delay: 5 })
		expect(parseDatum('[1,2]')).toEqual([1, 2])
		expect(parseDatum('1e2')).toBe(100)
	})
	it('preserves non-strings and strings outside the decoding population', () => {
		const element = document.createElement('div')
		expect(parseDatum(element)).toBe(element)
		expect(parseDatum(undefined)).toBeUndefined()
		expect(parseDatum(Symbol.for('datum'))).toBe(Symbol.for('datum'))
		expect(parseDatum('01')).toBe('01')
		expect(parseDatum('%bad')).toBe('%bad')
		expect(parseDatum('True')).not.toBe(true)
	})
})

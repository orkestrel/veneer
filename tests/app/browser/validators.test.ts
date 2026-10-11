import { describe, expect, it } from 'vitest'
import { parsePreferenceRecord } from '../../../app/browser/validators.js'

describe('parsePreferenceRecord', () => {
	it('accepts valid versioned preferences including an absent optional summary', () => {
		const values = {
			name: 'Delivery',
			email: 'team@example.com',
			cadence: 'weekly',
			notifications: ['mentions'],
		}
		const parsed = parsePreferenceRecord({ id: 'workspace', version: 1, revision: 3, values })
		expect(parsed).toEqual({ id: 'workspace', version: 1, revision: 3, values })
		expect(Object.isFrozen(parsed)).toBe(true)
		values.notifications.push('assignments')
		expect(parsed?.values.notifications).toEqual(['mentions'])
		expect(
			parsePreferenceRecord({
				id: 'workspace',
				version: 1,
				revision: 1,
				values: { ...values, summary: '  ' },
			})?.values,
		).not.toHaveProperty('summary')
	})

	it('refuses invalid envelopes and invalid field values without inventing defaults', () => {
		for (const input of [null, undefined, [], true, 'record', 1, Number.NaN, { id: 'workspace' }])
			expect(parsePreferenceRecord(input)).toBeUndefined()
		const values = {
			name: 'Delivery',
			email: 'team@example.com',
			summary: '',
			cadence: 'weekly',
			notifications: [],
		}
		for (const revision of [0, -1, -0, 1.5, Number.NaN, Infinity, Number.MAX_SAFE_INTEGER]) {
			expect(
				parsePreferenceRecord({ id: 'workspace', version: 1, revision, values }),
			).toBeUndefined()
		}
		for (const replacement of [
			{ name: '  ' },
			{ name: '' },
			{ email: 'invalid' },
			{ cadence: 'monthly' },
			{ notifications: ['unknown'] },
			{ summary: 'x'.repeat(501) },
		]) {
			expect(
				parsePreferenceRecord({
					id: 'workspace',
					version: 1,
					revision: 1,
					values: { ...values, ...replacement },
				}),
			).toBeUndefined()
		}
		expect(parsePreferenceRecord({ id: 'other', version: 1, revision: 1, values })).toBeUndefined()
		expect(
			parsePreferenceRecord({ id: 'workspace', version: 2, revision: 1, values }),
		).toBeUndefined()
		expect(
			parsePreferenceRecord({ id: 'workspace', version: 1, revision: 1, values: {} }),
		).toBeUndefined()
	})
})

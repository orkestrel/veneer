import * as entry from '@app/browser'
import { describe, expect, it } from 'vitest'

describe('app browser entry', () => {
	it('has no starter exports', () => {
		expect(Object.keys(entry)).toStrictEqual([])
	})
})

import * as entry from '@src/vue'
import { describe, expect, it } from 'vitest'

describe('src vue entry', () => {
	it('has no starter exports', () => {
		expect(Object.keys(entry)).toStrictEqual([])
	})
})

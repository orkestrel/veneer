import * as entry from '@app/core'
import { describe, expect, it } from 'vitest'

describe('app core entry', () => {
	it('has no starter exports', () => {
		expect(Object.keys(entry)).toStrictEqual([])
	})
})

import * as entry from '../../../app/vue/index.js'
import { describe, expect, it } from 'vitest'

describe('app vue entry', () => {
	it('has no starter exports', () => {
		expect(Object.keys(entry)).toStrictEqual([])
	})
})

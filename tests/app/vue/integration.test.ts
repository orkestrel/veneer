import * as entry from '../../../app/vue/index.js'
import { describe, expect, it } from 'vitest'

describe('app vue journey', () => {
	it('exposes an empty application barrel', () => {
		expect(Object.keys(entry)).toStrictEqual([])
	})
})

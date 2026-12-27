import * as entry from '@src/vue'
import { describe, expect, it } from 'vitest'

describe('src vue entry', () => {
	it('exports the two composables and nothing else at run time', () => {
		expect(Object.keys(entry).toSorted()).toStrictEqual(['useEngine', 'useEngineValue'])
	})
})

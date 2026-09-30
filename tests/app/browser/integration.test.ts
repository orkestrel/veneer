import * as entry from '@app/browser'
import { describe, expect, it } from 'vitest'

describe('app browser journey', () => {
	it('exposes an empty application barrel', () => {
		expect(Object.keys(entry)).toStrictEqual([])
	})
})

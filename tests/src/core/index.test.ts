import { TOKEN_NAMES } from '@src/core'
import * as entry from '@src/core'
import { describe, expect, it } from 'vitest'

describe('src core entry', () => {
	it('exports only the Bootstrap token registry with names keyed by their segments', () => {
		expect(Object.keys(entry).sort()).toStrictEqual(['TOKEN_NAMES'])
		expect(TOKEN_NAMES.bootstrap.primary.base).toBe('--bs-primary')
		expect(TOKEN_NAMES.bootstrap.primary.bg.subtle).toBe('--bs-primary-bg-subtle')
		expect(Object.keys(TOKEN_NAMES)).toStrictEqual(['bootstrap'])
	})
})

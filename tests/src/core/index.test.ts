import { TOKEN_NAMES } from '@src/core'
import * as entry from '@src/core'
import { describe, expect, it } from 'vitest'

describe('src core entry', () => {
	it('exports the token map with known veneer and bootstrap names', () => {
		expect(Object.keys(entry).sort()).toStrictEqual(['TOKEN_NAMES'])
		expect(TOKEN_NAMES.veneer.color.primary.base).toBe('--vn-color-primary-base')
		expect(TOKEN_NAMES.bootstrap.color.primary.base).toBe('--bs-primary')
	})
})

import inventory from '../../fixtures/bootstrap/oracle.json?raw'
import { isRecord } from '@orkestrel/contract'
import { requireValue } from '@orkestrel/test'
import { TOKEN_NAMES } from '@src/core'
import * as entry from '@src/core'
import { describe, expect, it } from 'vitest'
import { collectInventoryNames, collectLeaves, isInventoryRecord } from '../../setup.js'

describe('src core entry', () => {
	it('exports only the Bootstrap token registry with names keyed by their segments', () => {
		expect(Object.keys(entry).sort()).toStrictEqual(['TOKEN_NAMES'])
		expect(TOKEN_NAMES.bootstrap.primary.base).toBe('--bs-primary')
		expect(TOKEN_NAMES.bootstrap.primary.bg.subtle).toBe('--bs-primary-bg-subtle')
		expect(TOKEN_NAMES.bootstrap.breakpoint.md).toBe('--bs-breakpoint-md')
		expect(TOKEN_NAMES.bootstrap.btn.padding.x).toBe('--bs-btn-padding-x')
		expect(TOKEN_NAMES.bootstrap.carousel.caption.color).toBe('--bs-carousel-caption-color')
		expect(Object.keys(TOKEN_NAMES)).toStrictEqual(['bootstrap'])
	})

	it('freezes every group and matches the declared inventory population', () => {
		const parsed: unknown = JSON.parse(inventory)
		const record = requireValue(isInventoryRecord(parsed) ? parsed : undefined)
		expect(collectLeaves(TOKEN_NAMES.bootstrap)).toHaveLength(collectInventoryNames(record).length)
		const pending: unknown[] = [TOKEN_NAMES]
		while (pending.length > 0) {
			const group = requireValue(pending.pop())
			expect(Object.isFrozen(group)).toBe(true)
			if (isRecord(group)) pending.push(...Object.values(group).filter(isRecord))
		}
	})
})

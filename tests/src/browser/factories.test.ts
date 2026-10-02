import { build } from '@orkestrel/test/browser'
import { createEngine } from '../../../src/browser/factories.js'
import { describe, expect, it } from 'vitest'

describe('engine boot factory', () => {
	it('returns one scope per root and replaces a destroyed scope', () => {
		const root = build('section')
		const first = createEngine(root)
		const outside = createEngine(build('section'))
		try {
			expect(createEngine(root)).toBe(first)
			expect(outside).not.toBe(first)
			expect(first.root).toBe(root)
		} finally {
			first.destroy()
			outside.destroy()
		}
		expect(first.destroyed).toBe(true)
		const second = createEngine(root)
		try {
			expect(second).not.toBe(first)
		} finally {
			second.destroy()
		}
	})
})

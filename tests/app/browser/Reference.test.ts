import { createTime } from '@src/browser'
import { requireValue } from '@orkestrel/test'
import { afterEach, describe, expect, it } from 'vitest'
import { buildShowcase, destroyShowcase } from '../../setupBrowser.js'

afterEach(destroyShowcase)

describe('Reference', () => {
	it('uses the same reference lifetime for a test mount and production departure', async () => {
		await buildShowcase()
		const time = createTime(
			requireValue(document.querySelector<HTMLElement>('#relative-time time')),
		)
		window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }))
		expect(time.destroyed).toBe(false)
		window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: false }))
		expect(time.destroyed).toBe(true)
		expect(document.querySelector('main')).toBeNull()
	})
})

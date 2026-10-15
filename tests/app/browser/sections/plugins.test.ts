import { createRemotePlugin } from '@app/browser'
import { describe, expect, it } from 'vitest'

describe('remote plugin', () => {
	it('declares the remote specimen boot selector without touching the document', () => {
		const before = document.body.innerHTML
		const plugin = createRemotePlugin()
		expect(plugin.name).toBe('remote')
		expect(plugin.boot?.selector).toBe('[data-remote-suggestions]')
		expect(document.body.innerHTML).toBe(before)
	})
})

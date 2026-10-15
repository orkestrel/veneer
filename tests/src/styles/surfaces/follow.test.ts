import { requireValue, waitForCondition } from '@orkestrel/test'
import { render, readStyle, stageMedia, releaseMedia } from '@orkestrel/test/browser'
import { describe, expect, it } from 'vitest'
import styles from '../../../../dist/src/styles/index.css?raw'
import { adoptSheet } from '../../../setupStyles.js'

describe('follow surface', () => {
	it('opens at the end without script and confines anchoring to the sentinel', async () => {
		const sheet = adoptSheet(styles)
		const root = render(
			'<div data-vn-follow style="height:100px;overflow:auto"><p style="height:300px">Earlier entries</p><div data-vn-follow-end></div></div><div style="height:100px;overflow:auto"><p style="height:300px">Unmarked control</p><div data-vn-follow-end></div></div>',
		)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-follow]'))
		const sentinel = requireValue(host.lastElementChild)
		try {
			await waitForCondition('CSS initial target reaches the end', () => host.scrollTop > 0)
			expect(host.scrollHeight - host.clientHeight - host.scrollTop).toBeLessThanOrEqual(1)
			expect(readStyle(requireValue(host.firstElementChild), 'overflow-anchor')).toBe('none')
			expect(readStyle(sentinel, 'overflow-anchor')).toBe('auto')
			expect(readStyle(sentinel, 'block-size')).toBe('1px')
			expect(readStyle(sentinel, 'scroll-initial-target')).toBe('nearest')
			expect(requireValue(root.lastElementChild).scrollTop).toBe(0)
			expect(readStyle(host, 'scroll-behavior')).toBe('smooth')
			await stageMedia({ motion: false })
			expect(readStyle(host, 'scroll-behavior')).toBe('auto')
		} finally {
			await releaseMedia()
			root.remove()
			sheet.release()
		}
	})
})

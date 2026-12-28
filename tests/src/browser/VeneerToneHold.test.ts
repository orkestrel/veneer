import { VeneerToneHold } from '@src/browser'
import { build } from '@orkestrel/test/browser'
import { describe, expect, it } from 'vitest'

describe('VeneerToneHold', () => {
	it('restores the previous owner tone and then the authored tone when holds release in LIFO order', () => {
		const element = build('div')
		element.setAttribute('data-vn-tone', 'secondary')
		const first = new VeneerToneHold()
		const second = new VeneerToneHold()
		try {
			first.acquire(element, 'danger')
			expect(element.getAttribute('data-vn-tone')).toBe('danger')
			second.acquire(element, 'warning')
			expect(element.getAttribute('data-vn-tone')).toBe('warning')
			second.release()
			expect(element.getAttribute('data-vn-tone')).toBe('danger')
			second.release()
			expect(element.getAttribute('data-vn-tone')).toBe('danger')
			first.release()
			expect(element.getAttribute('data-vn-tone')).toBe('secondary')
			first.release()
			expect(element.getAttribute('data-vn-tone')).toBe('secondary')
		} finally {
			first.release()
			second.release()
		}
	})

	it('keeps the later owner tone and restores the authored tone when holds release in FIFO order', () => {
		const element = build('div')
		element.setAttribute('data-vn-tone', 'secondary')
		const first = new VeneerToneHold()
		const second = new VeneerToneHold()
		try {
			first.acquire(element, 'danger')
			second.acquire(element, 'warning')
			first.release()
			expect(element.getAttribute('data-vn-tone')).toBe('warning')
			second.release()
			expect(element.getAttribute('data-vn-tone')).toBe('secondary')
		} finally {
			first.release()
			second.release()
		}
	})

	it('replaces an owner tone and moves that owner to the top on a second acquire on the same element', () => {
		const element = build('div')
		element.setAttribute('data-vn-tone', 'secondary')
		const first = new VeneerToneHold()
		const second = new VeneerToneHold()
		const observer = new MutationObserver(() => undefined)
		observer.observe(element, { attributes: true, attributeFilter: ['data-vn-tone'] })
		try {
			first.acquire(element, 'danger')
			second.acquire(element, 'warning')
			observer.takeRecords()
			first.acquire(element, 'info')
			expect(element.getAttribute('data-vn-tone')).toBe('info')
			expect(observer.takeRecords()).toHaveLength(1)
			// Re-acquiring the same tone already on top writes nothing.
			first.acquire(element, 'info')
			expect(observer.takeRecords()).toEqual([])
			first.release()
			expect(element.getAttribute('data-vn-tone')).toBe('warning')
			second.release()
			expect(element.getAttribute('data-vn-tone')).toBe('secondary')
		} finally {
			observer.disconnect()
			first.release()
			second.release()
		}
	})

	it('ends every hold without writing when the page overwrites data-vn-tone', () => {
		const element = build('div')
		element.setAttribute('data-vn-tone', 'secondary')
		const first = new VeneerToneHold()
		const second = new VeneerToneHold()
		try {
			first.acquire(element, 'danger')
			second.acquire(element, 'warning')
			element.setAttribute('data-vn-tone', 'info')
			second.release()
			expect(element.getAttribute('data-vn-tone')).toBe('info')
			first.release()
			expect(element.getAttribute('data-vn-tone')).toBe('info')

			// A fresh acquire after a page overwrite snapshots the page value as the authored tone.
			first.acquire(element, 'danger')
			expect(element.getAttribute('data-vn-tone')).toBe('danger')
			first.release()
			expect(element.getAttribute('data-vn-tone')).toBe('info')
		} finally {
			first.release()
			second.release()
		}
	})

	it('removes an absent attribute on final release and releases every held element independently', () => {
		const bare = build('div')
		const toned = build('div')
		toned.setAttribute('data-vn-tone', 'primary')
		const hold = new VeneerToneHold()
		try {
			hold.acquire(bare, 'danger')
			hold.acquire(toned, 'warning')
			expect([bare.getAttribute('data-vn-tone'), toned.getAttribute('data-vn-tone')]).toStrictEqual(
				['danger', 'warning'],
			)
			hold.release()
			expect([bare.hasAttribute('data-vn-tone'), toned.getAttribute('data-vn-tone')]).toStrictEqual(
				[false, 'primary'],
			)
			// Acquiring again after release records fresh rest tones.
			hold.acquire(bare, 'info')
			expect(bare.getAttribute('data-vn-tone')).toBe('info')
			hold.release()
			expect(bare.hasAttribute('data-vn-tone')).toBe(false)
		} finally {
			hold.release()
		}
	})
})

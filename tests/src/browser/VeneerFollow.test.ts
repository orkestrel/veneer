import * as engines from '@src/browser'
import * as lifecycle from '../../setupBrowser.js'
import { createRecorder, requireValue, waitForCondition, waitForDelay } from '@orkestrel/test'
import { render, readAccessibilityNode, waitForFrame } from '@orkestrel/test/browser'
import * as entry from '@src/browser'
import { describe, expect, it } from 'vitest'
import { userEvent } from 'vitest/browser'
import styles from '../../../dist/src/styles/index.css?raw'
import { stageMedia, releaseMedia } from '@orkestrel/test/browser'

describe('following log', () => {
	it('exposes the follow hold used by parent cleanup', () => {
		const root = render('<div data-vn-follow><div data-vn-follow-end></div></div>')
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-follow]'))
		const follow = entry.createVeneerFollow(host)
		try {
			const hold = requireValue(follow.hold)
			expect(host.getAttribute('tabindex')).toBe('-1')
			hold.attributes.acquire(host, 'data-export-proof')
			host.setAttribute('data-export-proof', 'held')
			follow.destroy()
			expect(follow.hold).toBe(hold)
			expect(host.hasAttribute('tabindex')).toBe(false)
			expect(host.hasAttribute('data-export-proof')).toBe(false)
		} finally {
			follow.destroy()
			root.remove()
		}
	})

	it('retains committed following state after an external marker removal without another arrival', async () => {
		const root = render(
			'<div data-vn-follow style="height:100px;overflow:auto"><p>Short</p><div data-vn-follow-end></div></div>',
		)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-follow]'))
		const notices = createRecorder<readonly [Event]>()
		const follow = entry.createVeneerFollow(host, {
			on: { follow: notices.handler, leave: notices.handler },
		})
		try {
			await waitForCondition('the initial settled reading follows', () => follow.following)
			host.removeAttribute('data-vn-following')
			expect.soft(follow.following).toBe(true)
			host.dispatchEvent(new Event('scrollend'))
			expect(follow.following).toBe(true)
			expect(host.hasAttribute('data-vn-following')).toBe(true)
			expect(notices.calls).toEqual([])
			follow.destroy()
			expect(follow.following).toBe(true)
			expect(host.hasAttribute('data-vn-following')).toBe(false)
		} finally {
			follow.destroy()
			root.remove()
		}
	})

	it('matches every event cancelability to the settled scroll contract', async () => {
		await stageMedia({ motion: false })
		const root = render(
			`<style>${styles}</style><div data-vn-follow style="height:80px;overflow:auto"><p style="height:300px">Earlier activity</p><div data-vn-follow-end></div></div>`,
		)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-follow]'))
		const events = createRecorder<readonly [Event]>()
		const follow = entry.createVeneerFollow(host, {
			on: { follow: events.handler, leave: events.handler },
		})
		try {
			await waitForCondition('initial follow state settles', () => follow.following)
			events.clear()
			host.scrollTo({ top: 0, behavior: 'instant' })
			await waitForCondition('leave notification settles', () => events.count === 1)
			follow.jump()
			await waitForCondition('follow notification settles', () => events.count === 2)
			expect(events.calls.map(([event]) => [event.type, event.cancelable])).toEqual([
				['leave.vn.follow', false],
				['follow.vn.follow', false],
			])
		} finally {
			follow.destroy()
			root.remove()
			await releaseMedia()
		}
	})

	it('jumps instantly with reduced motion and restores borrowed attributes on destroy', async () => {
		await stageMedia({ motion: false })
		const root = render(
			`<style>${styles}</style><div id="reduced-log" role="log" aria-live="off" aria-busy="true" aria-label="Dispatch activity" data-vn-follow data-vn-following="authored" style="height:80px;overflow:auto"><p style="height:300px">Earlier</p><div data-vn-follow-end></div></div><button command="--follow" commandfor="reduced-log">Jump</button>`,
		)
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-follow]'))
		const button = requireValue(root.querySelector('button'))
		const follow = entry.createVeneerFollow(host)
		try {
			await waitForCondition('initial target settles', () => host.scrollTop > 0)
			host.scrollTo({ top: 0, behavior: 'instant' })
			await waitForCondition('departure settles', () => !follow.following)
			button.focus()
			follow.jump()
			expect(host.scrollHeight - host.clientHeight - host.scrollTop).toBeLessThanOrEqual(1)
			expect(document.activeElement).toBe(host)
			expect(button.hidden).toBe(true)
			expect((await readAccessibilityNode(host)).role).toBe('log')
			expect(host.getAttribute('aria-live')).toBe('off')
			expect(host.getAttribute('aria-busy')).toBe('true')
			follow.destroy()
			expect(host.getAttribute('data-vn-following')).toBe('authored')
			expect(host.hasAttribute('tabindex')).toBe(false)
			expect(button.hidden).toBe(false)
			button.focus()
			follow.jump()
			expect(document.activeElement).toBe(button)
		} finally {
			follow.destroy()
			root.remove()
			await releaseMedia()
		}
	})
	it('follows appended and streaming content and leaves a reader above the end alone', async () => {
		const root = render(
			`<style>${styles}</style><div id="follow-log" data-vn-follow tabindex="0" aria-label="Activity" style="height:120px;overflow:auto"><p style="height:300px">Earlier activity</p><p>Latest activity</p><div data-vn-follow-end></div></div><button command="--follow" commandfor="follow-log" hidden>Jump to newest</button>`,
		)
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-follow]'))
		const sentinel = requireValue(root.querySelector<HTMLElement>('[data-vn-follow-end]'))
		const button = requireValue(root.querySelector('button'))
		const scope = entry.createVeneer(root, { plugins: [entry.createVeneerFollowPlugin()] })
		const follow = entry.createVeneerFollow(host)
		const leaves = createRecorder<readonly [Event]>()
		const follows = createRecorder<readonly [Event]>()
		host.addEventListener('leave.vn.follow', leaves.handler)
		host.addEventListener('follow.vn.follow', follows.handler)
		try {
			await waitForCondition('log opens at its end', () => host.scrollTop > 0 && follow.following)
			expect(button.hidden).toBe(true)
			const addition = document.createElement('p')
			addition.textContent = 'Appended entry'
			sentinel.before(addition)
			await waitForCondition(
				'append stays anchored',
				() => host.scrollHeight - host.clientHeight - host.scrollTop <= 1,
			)
			addition.append(
				document.createElement('br'),
				'Streaming continuation',
				document.createElement('br'),
				'More text',
			)
			await waitForCondition(
				'stream stays anchored',
				() => host.scrollHeight - host.clientHeight - host.scrollTop <= 1,
			)
			host.scrollTo({ top: 0, behavior: 'instant' })
			await waitForCondition('reader leaves following', () => !follow.following && !button.hidden)
			addition.append(document.createElement('br'), 'Keep reading earlier activity')
			await waitForCondition('growth is laid out', () => addition.offsetHeight > 60)
			expect(host.scrollTop).toBe(0)
			expect(leaves.count).toBe(1)
			await userEvent.click(button)
			expect(document.activeElement).toBe(host)
			await waitForCondition(
				'jump returns to following',
				() => follow.following && button.hidden === true,
			)
			expect(follows.count).toBe(1)
			expect(host.getAttribute('role')).toBeNull()
			expect(host.getAttribute('aria-live')).toBeNull()
			expect(host.getAttribute('aria-busy')).toBeNull()
		} finally {
			scope.destroy()
			expect(button.hidden).toBe(true)
			expect(host.hasAttribute('data-vn-following')).toBe(false)
			root.remove()
		}
	})

	it('settles a log that shrinks to fit, and one that first overflows, where nothing scrolls', async () => {
		const root = render(
			`<style>${styles}</style><div id="fitting-log" data-vn-follow style="height:80px;overflow:auto;overflow-anchor:none"><p style="height:300px">Earlier activity</p><div data-vn-follow-end></div></div><button command="--follow" commandfor="fitting-log">Jump</button>`,
		)
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-follow]'))
		const row = requireValue(host.querySelector('p'))
		const button = requireValue(root.querySelector('button'))
		const events = createRecorder<readonly [Event]>()
		const scrolls = createRecorder<readonly [Event]>()
		const follow = engines.createVeneerFollow(host, {
			on: { follow: events.handler, leave: events.handler },
		})
		try {
			await waitForCondition('the log opens at its end', () => follow.following)
			host.scrollTo({ top: 0, behavior: 'instant' })
			await waitForCondition('the reader leaves', () => events.count === 1 && !button.hidden)
			await waitForFrame()
			host.addEventListener('scrollend', scrolls.handler)
			row.remove()
			await waitForCondition(
				'the cleared log follows',
				() => follow.following && button.hidden === true,
			)
			host.prepend(row)
			await waitForCondition('the filled log rests above its end', () => !follow.following)
			expect([host.scrollTop, button.hidden, scrolls.count]).toStrictEqual([0, false, 0])
			expect(events.calls.map(([{ type }]) => type)).toStrictEqual([
				'leave.vn.follow',
				'follow.vn.follow',
				'leave.vn.follow',
			])
		} finally {
			follow.destroy()
			root.remove()
		}
	})

	it('follows again when a log shrinks to fit in the frame of the scroll that left its end', async () => {
		const root = render(
			`<style>${styles}</style><div id="cleared-log" data-vn-follow style="height:80px;overflow:auto;overflow-anchor:none"><p style="height:300px">Earlier activity</p><div data-vn-follow-end></div></div><button command="--follow" commandfor="cleared-log">Jump</button>`,
		)
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-follow]'))
		const row = requireValue(host.querySelector('p'))
		const button = requireValue(root.querySelector('button'))
		const events = createRecorder<readonly [Event]>()
		const follow = engines.createVeneerFollow(host, {
			on: { follow: events.handler, leave: events.handler },
		})
		try {
			await waitForCondition('the log opens at its end', () => follow.following)
			// The observer measures the end in view before the scroll.
			await waitForDelay(100)
			host.addEventListener('scrollend', () => row.remove(), { once: true })
			host.scrollTo({ top: 0, behavior: 'instant' })
			await waitForCondition('the reader leaves', () => events.count >= 1)
			await waitForCondition('the cleared log follows', () => follow.following)
			expect(button.hidden).toBe(true)
			expect(events.calls.map(([{ type }]) => type)).toStrictEqual([
				'leave.vn.follow',
				'follow.vn.follow',
			])
		} finally {
			follow.destroy()
			root.remove()
		}
	})

	it('counts the bottom padding of its host as part of the end, at the start, after a jump, and in a log that shrinks to fit', async () => {
		const root = render(
			`<style>${styles}</style><div id="padded-log" data-vn-follow style="box-sizing:border-box;height:80px;overflow:auto;padding-bottom:24px;scroll-behavior:auto"><p style="height:300px;margin:0">Earlier activity</p><div data-vn-follow-end></div></div><button command="--follow" commandfor="padded-log">Jump</button>`,
		)
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-follow]'))
		const row = requireValue(host.querySelector('p'))
		const button = requireValue(root.querySelector('button'))
		const events = createRecorder<readonly [Event]>()
		const scrolls = createRecorder<readonly [Event]>()
		const follow = engines.createVeneerFollow(host, {
			on: { follow: events.handler, leave: events.handler },
		})
		host.addEventListener('scrollend', scrolls.handler)
		try {
			await waitForCondition(
				'the log opens at its end',
				() => follow.following && button.hidden === true,
			)
			host.scrollTo({ top: 0 })
			await waitForCondition('the reader leaves', () => !follow.following && scrolls.count === 1)
			follow.jump()
			expect([follow.following, button.hidden]).toStrictEqual([true, true])
			await waitForCondition('the jump settles', () => scrolls.count === 2)
			host.scrollTo({ top: 0 })
			await waitForCondition('the reader leaves again', () => !follow.following)
			// The end of the last entry stands in view, and the padding alone runs out of it.
			row.style.height = '67px'
			await waitForCondition('the shorter log follows', () => follow.following)
			expect(host.scrollHeight - host.clientHeight).toBe(12)
			row.style.height = '20px'
			await waitForFrame()
			await waitForFrame()
			expect([host.scrollTop, follow.following, button.hidden]).toStrictEqual([0, true, true])
			expect(events.calls.map(([{ type }]) => type)).toStrictEqual([
				'leave.vn.follow',
				'follow.vn.follow',
				'leave.vn.follow',
				'follow.vn.follow',
			])
		} finally {
			follow.destroy()
			root.remove()
		}
	})

	it('keeps its last reading and stays silent while the log renders no box, and after teardown', async () => {
		const root = render(
			`<style>${styles}</style><div data-vn-follow style="height:80px;overflow:auto"><p style="height:300px">Earlier activity</p><div data-vn-follow-end></div></div>`,
		)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-follow]'))
		const events = createRecorder<readonly [Event]>()
		const follow = entry.createVeneerFollow(host, {
			on: { follow: events.handler, leave: events.handler },
		})
		try {
			await waitForCondition('the log opens at its end', () => follow.following)
			host.scrollTo({ top: 0, behavior: 'instant' })
			await waitForCondition('the reader leaves', () => events.count === 1)
			host.style.display = 'none'
			// The observer reports in the frame of a change, so 100 ms holds any late report.
			await waitForDelay(100)
			expect([follow.following, events.count]).toStrictEqual([false, 1])
			host.style.display = 'block'
			await waitForDelay(100)
			follow.destroy()
			host.querySelector('p')?.remove()
			await waitForDelay(100)
			expect(events.count).toBe(1)
		} finally {
			follow.destroy()
			root.remove()
		}
	})

	it.each(lifecycle.CONSTRUCTION_CLEANUP_CASES)(
		'rolls back follow hook getters and preserves the original error: cleanup=%s',
		(throwing) => {
			const root = render('<div data-vn-follow><div data-vn-follow-end></div></div>')
			const host = requireValue(root.querySelector<HTMLElement>('[data-vn-follow]'))
			try {
				const result = lifecycle.exerciseConstructionRollback(
					host,
					engines.createVeneerFollowPlugin(),
					(context, failure) =>
						new engines.VeneerFollow(host, context, {
							on: {
								get follow() {
									if (failure) throw failure
									return () => undefined
								},
							},
						}),
					throwing,
				)
				expect(result).toEqual({
					original: true,
					destroyed: [true],
					released: [[true]],
					retained: undefined,
					restored: true,
					recovered: true,
				})
			} finally {
				root.remove()
			}
		},
	)
})

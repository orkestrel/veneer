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
			// The browser focuses a host that scrolls with no tabindex, and this one does not scroll.
			follow.jump()
			expect(document.activeElement).toBe(host)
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

	it('hides each --follow button outside the host and none inside it, and a release of the hold returns what it wrote', async () => {
		const root = render(
			'<div id="inside-log" data-vn-follow><button command="--follow" commandfor="inside-log">Inside</button><div data-vn-follow-end></div></div><button command="--follow" commandfor="inside-log">Before</button><button command="--follow" commandfor="inside-log">After</button><button command="--follow" commandfor="other-log">Other</button>',
		)
		const authored = root.innerHTML
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-follow]'))
		const follow = entry.createVeneerFollow(host)
		try {
			await waitForCondition('the log rests at its end', () =>
				host.hasAttribute('data-vn-anchored'),
			)
			expect([...root.querySelectorAll('button')].map(({ hidden }) => hidden)).toStrictEqual([
				false,
				true,
				true,
				false,
			])
			expect(host.getAttribute('tabindex')).toBe('-1')
			follow.hold.release()
			expect(root.innerHTML).toBe(authored)
		} finally {
			follow.destroy()
			root.remove()
		}
	})

	it('runs jump from a --follow button where the plugin stands in the scope, and answers no press without it', async () => {
		const root = render(
			`<style>${styles}</style><div id="command-log" data-vn-follow style="height:80px;overflow:auto;scroll-behavior:auto"><p style="height:300px">Earlier activity</p><div data-vn-follow-end></div></div><button command="--follow" commandfor="command-log">Jump</button>`,
		)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-follow]'))
		const button = requireValue(root.querySelector('button'))
		const follow = entry.createVeneerFollow(host)
		try {
			await waitForCondition('the log opens at its end', () => follow.anchored)
			for (const plugins of [[], [entry.createVeneerFollowPlugin()]]) {
				const scope = entry.createVeneer(root, { plugins })
				const answered = plugins.length > 0
				host.scrollTo({ top: 0 })
				await waitForCondition('the reader leaves', () => !follow.anchored && !button.hidden)
				await userEvent.click(button)
				// No event marks a press that nothing answers, so the wait outlasts one jump.
				await waitForDelay(100)
				expect([follow.anchored, document.activeElement === host]).toStrictEqual([
					answered,
					answered,
				])
				// The call leaves the log as the answered press does.
				follow.jump()
				expect([follow.anchored, document.activeElement === host]).toStrictEqual([true, true])
				scope.destroy()
			}
		} finally {
			follow.destroy()
			root.remove()
		}
	})

	it('leaves the focus in a field at a scroll of the page to the end, and takes it at a jump', async () => {
		const root = render(
			`<style>${styles}</style><div data-vn-follow style="height:80px;overflow:auto"><p style="height:300px">Earlier activity</p><div data-vn-follow-end></div></div><input aria-label="Message">`,
		)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-follow]'))
		const field = requireValue(root.querySelector('input'))
		const follow = entry.createVeneerFollow(host)
		try {
			await waitForCondition('the log opens at its end', () => follow.anchored)
			host.scrollTo({ top: 0, behavior: 'instant' })
			await waitForCondition('the reader leaves', () => !follow.anchored)
			field.focus()
			host.scrollTo({ top: host.scrollHeight })
			await waitForCondition('the log comes to its end', () => follow.anchored)
			expect(document.activeElement).toBe(field)
			follow.jump()
			expect(document.activeElement).toBe(host)
		} finally {
			follow.destroy()
			root.remove()
		}
	})

	it('refuses a host with no mark or no last end element with FOLLOW_ANATOMY', () => {
		const root = render(
			'<div><div data-vn-follow-end></div></div><div data-vn-follow></div><div data-vn-follow><p>Entry</p></div><div data-vn-follow><div data-vn-follow-end></div><p>Entry</p></div>',
		)
		const authored = root.innerHTML
		try {
			for (const host of root.querySelectorAll<HTMLElement>(':scope > div'))
				expect(() => entry.createVeneerFollow(host)).toThrow(
					expect.objectContaining({ code: 'FOLLOW_ANATOMY' }),
				)
			expect(root.children).toHaveLength(4)
			expect(root.innerHTML).toBe(authored)
		} finally {
			root.remove()
		}
	})

	it('refuses an option of another name or form with FOLLOW_OPTIONS', () => {
		const root = render('<div data-vn-follow><div data-vn-follow-end></div></div>')
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-follow]'))
		try {
			for (const options of [{ on: 'follow' }, { end: true }])
				expect(() => Reflect.apply(entry.createVeneerFollow, undefined, [host, options])).toThrow(
					expect.objectContaining({ code: 'FOLLOW_OPTIONS' }),
				)
		} finally {
			root.remove()
		}
	})

	it('retains committed anchored state after an external marker removal without another arrival', async () => {
		const root = render(
			'<div data-vn-follow style="height:100px;overflow:auto"><p>Short</p><div data-vn-follow-end></div></div>',
		)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-follow]'))
		const notices = createRecorder<readonly [Event]>()
		const follow = entry.createVeneerFollow(host, {
			on: { follow: notices.handler, leave: notices.handler },
		})
		try {
			await waitForCondition('the initial settled reading follows', () => follow.anchored)
			host.removeAttribute('data-vn-anchored')
			expect.soft(follow.anchored).toBe(true)
			host.dispatchEvent(new Event('scrollend'))
			expect(follow.anchored).toBe(true)
			expect(host.hasAttribute('data-vn-anchored')).toBe(true)
			expect(notices.calls).toEqual([])
			follow.destroy()
			expect(follow.anchored).toBe(true)
			expect(host.hasAttribute('data-vn-anchored')).toBe(false)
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
		const events = createRecorder<readonly [string, Event]>()
		const follow = entry.createVeneerFollow(host, {
			on: {
				follow: (event) => events.handler('follow', event),
				leave: (event) => events.handler('leave', event),
			},
		})
		try {
			await waitForCondition('initial follow state settles', () => follow.anchored)
			events.clear()
			host.scrollTo({ top: 0, behavior: 'instant' })
			await waitForCondition('leave notification settles', () => events.count === 1)
			follow.jump()
			await waitForCondition('follow notification settles', () => events.count === 2)
			expect(events.calls.map(([name, event]) => [name, event.type, event.cancelable])).toEqual([
				['leave', 'leave.vn.follow', false],
				['follow', 'follow.vn.follow', false],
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
			`<style>${styles}</style><div id="reduced-log" role="log" aria-live="off" aria-busy="true" aria-label="Dispatch activity" data-vn-follow data-vn-anchored="authored" style="height:80px;overflow:auto"><p style="height:300px">Earlier</p><div data-vn-follow-end></div></div><button command="--follow" commandfor="reduced-log">Jump</button>`,
		)
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-follow]'))
		const button = requireValue(root.querySelector('button'))
		const follow = entry.createVeneerFollow(host)
		try {
			await waitForCondition('initial target settles', () => host.scrollTop > 0)
			host.scrollTo({ top: 0, behavior: 'instant' })
			await waitForCondition('departure settles', () => !follow.anchored)
			button.focus()
			follow.jump()
			expect(host.scrollHeight - host.clientHeight - host.scrollTop).toBeLessThanOrEqual(1)
			expect(document.activeElement).toBe(host)
			expect(button.hidden).toBe(true)
			expect((await readAccessibilityNode(host)).role).toBe('log')
			expect(host.getAttribute('aria-live')).toBe('off')
			expect(host.getAttribute('aria-busy')).toBe('true')
			const { scrollTop } = host
			expect(scrollTop).toBeGreaterThan(0)
			follow.destroy()
			expect(host.scrollTop).toBe(scrollTop)
			expect(host.getAttribute('data-vn-anchored')).toBe('authored')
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
			await waitForCondition('log opens at its end', () => host.scrollTop > 0 && follow.anchored)
			expect(button.hidden).toBe(true)
			expect([host.getAttribute('tabindex'), host.hasAttribute('data-vn-anchored')]).toEqual([
				'0',
				true,
			])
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
			await waitForCondition('reader leaves following', () => !follow.anchored && !button.hidden)
			expect(host.hasAttribute('data-vn-anchored')).toBe(false)
			addition.append(document.createElement('br'), 'Keep reading earlier activity')
			await waitForCondition('growth is laid out', () => addition.offsetHeight > 60)
			expect(host.scrollTop).toBe(0)
			expect(leaves.count).toBe(1)
			await userEvent.click(button)
			expect(document.activeElement).toBe(host)
			await waitForCondition(
				'jump returns to following',
				() => follow.anchored && button.hidden === true,
			)
			expect(follows.count).toBe(1)
			expect(host.getAttribute('role')).toBeNull()
			expect(host.getAttribute('aria-live')).toBeNull()
			expect(host.getAttribute('aria-busy')).toBeNull()
		} finally {
			scope.destroy()
			expect(button.hidden).toBe(true)
			expect(host.hasAttribute('data-vn-anchored')).toBe(false)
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
			await waitForCondition('the log opens at its end', () => follow.anchored)
			host.scrollTo({ top: 0, behavior: 'instant' })
			await waitForCondition('the reader leaves', () => events.count === 1 && !button.hidden)
			await waitForFrame()
			host.addEventListener('scrollend', scrolls.handler)
			row.remove()
			await waitForCondition(
				'the cleared log follows',
				() => follow.anchored && button.hidden === true,
			)
			host.prepend(row)
			await waitForCondition('the filled log rests above its end', () => !follow.anchored)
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
			await waitForCondition('the log opens at its end', () => follow.anchored)
			// The observer measures the end in view before the scroll.
			await waitForDelay(100)
			host.addEventListener('scrollend', () => row.remove(), { once: true })
			host.scrollTo({ top: 0, behavior: 'instant' })
			await waitForCondition('the reader leaves', () => events.count >= 1)
			await waitForCondition('the cleared log follows', () => follow.anchored)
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
				() => follow.anchored && button.hidden === true,
			)
			host.scrollTo({ top: 0 })
			await waitForCondition('the reader leaves', () => !follow.anchored && scrolls.count === 1)
			follow.jump()
			expect([follow.anchored, button.hidden]).toStrictEqual([true, true])
			await waitForCondition('the jump settles', () => scrolls.count === 2)
			host.scrollTo({ top: 0 })
			await waitForCondition('the reader leaves again', () => !follow.anchored)
			// The end of the last entry stands in view, and the padding alone runs out of it.
			row.style.height = '67px'
			await waitForCondition('the shorter log follows', () => follow.anchored)
			expect(host.scrollHeight - host.clientHeight).toBe(12)
			row.style.height = '20px'
			await waitForFrame()
			await waitForFrame()
			expect([host.scrollTop, follow.anchored, button.hidden]).toStrictEqual([0, true, true])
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
			await waitForCondition('the log opens at its end', () => follow.anchored)
			host.scrollTo({ top: 0, behavior: 'instant' })
			await waitForCondition('the reader leaves', () => events.count === 1)
			host.style.display = 'none'
			// The end of the scroll can report after the log hides.
			host.dispatchEvent(new Event('scrollend'))
			// The observer reports in the frame of a change, so 100 ms holds any late report.
			await waitForDelay(100)
			expect([follow.anchored, events.count]).toStrictEqual([false, 1])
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

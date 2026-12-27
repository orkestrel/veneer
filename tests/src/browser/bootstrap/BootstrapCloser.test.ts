import { createRecorder, requireValue } from '@orkestrel/test'
import { createKeyboardEvent, pressKeys, render } from '@orkestrel/test/browser'
import { BootstrapCloser } from '@src/browser'
import { describe, expect, it } from 'vitest'

describe('BootstrapCloser', () => {
	it('watches between acquire and release and ends for good on destroy', () => {
		const host = render('<div></div>')
		const request = createRecorder<readonly []>()
		const closer = new BootstrapCloser(host, { request: request.handler })
		try {
			expect([closer.element, closer.isActive(), closer.watcher]).toStrictEqual([
				host,
				false,
				undefined,
			])
			closer.acquire()
			const watcher = requireValue(closer.watcher)
			expect(String(watcher)).toBe('[object CloseWatcher]')
			closer.acquire()
			expect([closer.isActive(), closer.watcher === watcher]).toStrictEqual([true, true])
			watcher.requestClose()
			expect(request.count).toBe(1)
			closer.release()
			closer.release()
			watcher.requestClose()
			expect([closer.isActive(), closer.watcher, request.count]).toStrictEqual([
				false,
				undefined,
				1,
			])
			closer.acquire()
			closer.dispose()
			closer.dispose()
			closer.acquire()
			expect([closer.isDisposed(), closer.isActive(), closer.watcher]).toStrictEqual([
				true,
				false,
				undefined,
			])
		} finally {
			closer.dispose()
			host.remove()
		}
	})

	it('asks the layer opened last through the watcher of any layer, in reverse order of opening', () => {
		const host = render('<div></div><div></div><div></div>')
		const order: number[] = []
		const closers = Array.from(host.querySelectorAll('div'), (element, index) => {
			const closer = new BootstrapCloser(element, {
				request: () => {
					order.push(index)
					closer.release()
				},
			})
			return closer
		})
		try {
			for (const closer of closers) closer.acquire()
			const [first] = closers
			for (let count = 0; count < 3; count += 1) first?.watcher?.requestClose()
			expect(order).toStrictEqual([2, 1, 0])
			expect(closers.map((closer) => closer.isActive())).toStrictEqual([false, false, false])
		} finally {
			for (const closer of closers) closer.dispose()
			host.remove()
		}
	})

	it('passes over an open layer that left the page', () => {
		const host = render('<div></div><div></div>')
		const [kept, gone] = host.querySelectorAll('div')
		const answered = createRecorder<readonly []>()
		const lost = createRecorder<readonly []>()
		const lower = new BootstrapCloser(requireValue(kept), { request: answered.handler })
		const upper = new BootstrapCloser(requireValue(gone), { request: lost.handler })
		try {
			lower.acquire()
			upper.acquire()
			upper.element.remove()
			upper.watcher?.requestClose()
			expect([answered.count, lost.count]).toStrictEqual([1, 0])
			lower.claim(createKeyboardEvent('keydown', { key: 'Escape' }), answered.handler)
			expect(answered.count).toBe(2)
		} finally {
			upper.dispose()
			lower.dispose()
			host.remove()
		}
	})

	it('keeps the layer under a refusing one open through every Escape, after the browser stops asking first', async () => {
		const host = render('<div></div><div></div><button type="button">Save</button>')
		const [under, over] = host.querySelectorAll('div')
		const lower = new BootstrapCloser(requireValue(under), { request: () => lower.release() })
		const asked = createRecorder<readonly []>()
		const upper = new BootstrapCloser(requireValue(over), { request: asked.handler })
		requireValue(host.querySelector('button')).focus()
		try {
			for (const closer of [lower, upper]) {
				await pressKeys('x')
				closer.acquire()
			}
			const watcher = upper.watcher
			for (let count = 0; count < 5; count += 1) await pressKeys('{Escape}')
			expect(asked.count).toBeGreaterThanOrEqual(5)
			expect([lower.isActive(), upper.isActive(), upper.watcher === undefined]).toStrictEqual([
				true,
				true,
				false,
			])
			// The browser ended the first watcher when it asked without a chance to refuse.
			expect(upper.watcher === watcher).toBe(false)
			upper.release()
			await pressKeys('{Escape}')
			expect(lower.isActive()).toBe(false)
		} finally {
			upper.dispose()
			lower.dispose()
			host.remove()
		}
	})

	it('gives one Escape to the first layer that claims it and leaves the platform nothing to close', async () => {
		const host = render('<div><div><button type="button">Save</button></div></div>')
		const [outer, inner] = host.querySelectorAll('div')
		const requests = createRecorder<readonly []>()
		const lower = new BootstrapCloser(requireValue(outer), { request: requests.handler })
		const upper = new BootstrapCloser(requireValue(inner), { request: requests.handler })
		const claims: string[] = []
		requireValue(host.querySelector('button')).focus()
		try {
			for (const closer of [lower, upper]) {
				await pressKeys('x')
				closer.acquire()
			}
			upper.element.addEventListener(
				'keydown',
				(event) =>
					upper.claim(event, () => {
						claims.push('upper')
						upper.release()
					}),
				{ once: true },
			)
			lower.element.addEventListener('keydown', (event) =>
				lower.claim(event, () => {
					claims.push('lower')
					lower.release()
				}),
			)
			const prevented: boolean[] = []
			host.addEventListener('keydown', (event) => prevented.push(event.defaultPrevented))
			await pressKeys('{Escape}')
			expect(claims).toStrictEqual(['upper'])
			expect([lower.isActive(), requests.count]).toStrictEqual([true, 0])
			await pressKeys('{Escape}')
			expect(claims).toStrictEqual(['upper', 'lower'])
			// The key that closes the last open layer keeps its default, as in Bootstrap.
			expect(prevented).toStrictEqual([true, false])
		} finally {
			upper.dispose()
			lower.dispose()
			host.remove()
		}
	})

	it('leaves an Escape of the person unclaimed under another open layer, and takes one a script sends', async () => {
		const host = render('<div><button type="button">Save</button></div><div></div>')
		const [under, over] = host.querySelectorAll('div')
		const upper = new BootstrapCloser(requireValue(over), { request: () => upper.release() })
		const lower = new BootstrapCloser(requireValue(under), { request: () => lower.release() })
		const claims: boolean[] = []
		const button = requireValue(host.querySelector('button'))
		button.focus()
		try {
			for (const closer of [lower, upper]) {
				await pressKeys('x')
				closer.acquire()
			}
			lower.element.addEventListener('keydown', (event) =>
				lower.claim(event, () => claims.push(event.isTrusted)),
			)
			button.dispatchEvent(createKeyboardEvent('keydown', { key: 'Escape' }))
			await pressKeys('{Escape}')
			expect(claims).toStrictEqual([false])
			expect([lower.isActive(), upper.isActive()]).toStrictEqual([true, false])
		} finally {
			upper.dispose()
			lower.dispose()
			host.remove()
		}
	})
})

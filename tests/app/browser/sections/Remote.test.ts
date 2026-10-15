import { requireValue, waitForCondition, waitForDelay } from '@orkestrel/test'
import { createVeneer, Registry } from '@src/browser'
import { createRemotePlugin } from '@app/browser'
import markup from '../../../../app/browser/sections/remote-suggestions.html?raw'
import { userEvent } from 'vitest/browser'
import { describe, expect, it } from 'vitest'

describe('Remote', () => {
	it('returns sample suggestions and cancels pending work when its scope is destroyed', async () => {
		const root = document.createElement('div')
		root.innerHTML = markup
		document.body.append(root)
		const scope = createVeneer(root, { plugins: [createRemotePlugin()] })
		const host = requireValue(root.querySelector<HTMLElement>('[data-remote-suggestions]'))
		const remote = requireValue(new Registry(document).component(createRemotePlugin(), host))
		const input = requireValue(host.querySelector('input'))
		const listbox = requireValue(host.querySelector('[role="listbox"]'))
		try {
			expect(remote.element).toBe(host)
			input.focus()
			await userEvent.keyboard('gd')
			await waitForCondition('sample directory responds', () => listbox.children.length === 2, {
				budget: 2500,
			})
			expect(host.getAttribute('aria-busy')).toBe('false')
			await userEvent.keyboard('{Backspace}')
			await waitForCondition(
				'sample directory starts again',
				() => host.querySelector('[data-remote-status]')?.textContent === 'Searching for “g”…',
			)
			scope.destroy()
			expect(remote.destroyed).toBe(true)
			await waitForDelay(1900)
			expect(listbox.children).toHaveLength(2)
			expect(new Registry(document).component(createRemotePlugin(), host)).toBeUndefined()
		} finally {
			scope.destroy()
			root.remove()
		}
	})
})

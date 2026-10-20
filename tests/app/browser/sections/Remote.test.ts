import { requireValue, waitForCondition, waitForDelay } from '@orkestrel/test'
import { createVeneer, VeneerRegistry } from '@src/browser'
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
		const remote = requireValue(new VeneerRegistry(document).component(createRemotePlugin(), host))
		const input = requireValue(host.querySelector('input'))
		const listbox = requireValue(host.querySelector('[role="listbox"]'))
		// The feedback sits beside the host, outside the box the popup anchors to.
		const status = requireValue(root.querySelector('[data-remote-status]'))
		expect(host.contains(status)).toBe(false)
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
				() => status.textContent === 'Searching for “g”…',
			)
			scope.destroy()
			expect(remote.destroyed).toBe(true)
			await waitForDelay(1900)
			expect(listbox.children).toHaveLength(2)
			expect(new VeneerRegistry(document).component(createRemotePlugin(), host)).toBeUndefined()
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	it('writes each specimen to its own following output when two share a parent', async () => {
		const root = document.createElement('div')
		root.innerHTML = markup
		const body = requireValue(root.querySelector('.card-body'))
		const first = requireValue(body.querySelector<HTMLElement>('[data-remote-suggestions]'))
		const planted = first.appendChild(document.createElement('output'))
		planted.setAttribute('data-remote-status', '')
		body.insertAdjacentHTML(
			'beforeend',
			body.innerHTML.replace(/(id|for|aria-describedby)="remote-/gu, '$1="second-remote-'),
		)
		document.body.append(root)
		const scope = createVeneer(root, { plugins: [createRemotePlugin()] })
		try {
			const hosts = [...body.querySelectorAll<HTMLElement>('[data-remote-suggestions]')]
			expect(hosts).toHaveLength(2)
			const outputs = [...body.querySelectorAll<HTMLOutputElement>(':scope > [data-remote-status]')]
			expect(outputs).toHaveLength(2)
			const second = requireValue(root.querySelector<HTMLInputElement>('#second-remote-port'))
			second.focus()
			await userEvent.keyboard('gd')
			await waitForCondition(
				'the second specimen reports its own result',
				() => outputs[1]?.value === '2 ports found.',
				{ budget: 2500 },
			)
			expect(outputs[0]?.value).toBe('Ready to search.')
			expect(planted.value).toBe('')
		} finally {
			scope.destroy()
			root.remove()
		}
	})
})

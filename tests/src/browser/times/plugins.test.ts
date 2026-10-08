import { createRecorder, requireValue, waitForCondition } from '@orkestrel/test'
import { createTimePlugin, createVeneer, Registry, TIME_EVENTS } from '@src/browser'
import { expect, it } from 'vitest'

it('boots time hosts and leaves unmarked time elements untouched', async () => {
	const root = document.createElement('section')
	root.innerHTML =
		'<time datetime="2020-01-01T00:00:00Z" data-vn-time></time><time datetime="2020-01-01T00:00:00Z">Author date</time>'
	document.body.append(root)
	const changes = createRecorder<readonly [Event]>()
	root.addEventListener(TIME_EVENTS.change, changes.handler)
	const plugin = createTimePlugin()
	const scope = createVeneer(root, { plugins: [plugin] })
	try {
		await waitForCondition('boot writes relative time', () => changes.count === 1)
		const marked = requireValue(root.querySelector<HTMLTimeElement>('time[data-vn-time]'))
		const unmarked = requireValue(root.querySelector<HTMLTimeElement>('time:not([data-vn-time])'))
		expect(new Registry(document).component(plugin, marked)?.active).toBe(true)
		expect(new Registry(document).component(plugin, unmarked)).toBeUndefined()
		expect(unmarked.textContent).toBe('Author date')
	} finally {
		scope.destroy()
		root.remove()
	}
})

import { createRecorder } from '@orkestrel/test'
import {
	FULLSCREEN_EVENTS,
	Fullscreen,
	createFullscreen,
	createFullscreenPlugin,
	Registry,
} from '@src/browser'
import { expect, it } from 'vitest'

it('settles one configured lifetime and replaces it after destruction', () => {
	const host = document.createElement('pre')
	const plugin = createFullscreenPlugin()
	const automatic = plugin.create(host, new Registry(document))
	const first = createRecorder<readonly [Event]>()
	const second = createRecorder<readonly [Event]>()
	const configured = createFullscreen(host, { on: { enter: first.handler } })
	try {
		expect(automatic.destroyed).toBe(true)
		expect(configured).toBeInstanceOf(Fullscreen)
		expect(createFullscreen(host)).toBe(configured)
		expect(createFullscreen(host, { on: { enter: second.handler } })).toBe(configured)
		host.dispatchEvent(new Event(FULLSCREEN_EVENTS.enter))
		expect(first.count).toBe(1)
		expect(second.count).toBe(0)
	} finally {
		configured.destroy()
	}
	const replacement = createFullscreen(host)
	expect(replacement).not.toBe(configured)
	replacement.destroy()
})

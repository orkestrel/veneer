import { createRecorder } from '@orkestrel/test'
import { WAKE_EVENTS, Wake, createWake, createWakePlugin, Registry } from '@src/browser'
import { expect, it } from 'vitest'

it('settles one configured lifetime and replaces it after destruction', () => {
	const host = document.createElement('pre')
	const plugin = createWakePlugin()
	const automatic = plugin.create(host, new Registry(document))
	const first = createRecorder<readonly [Event]>()
	const second = createRecorder<readonly [Event]>()
	const configured = createWake(host, { on: { acquire: first.handler } })
	try {
		expect(automatic.destroyed).toBe(true)
		expect(configured).toBeInstanceOf(Wake)
		expect(createWake(host)).toBe(configured)
		expect(createWake(host, { on: { acquire: second.handler } })).toBe(configured)
		host.dispatchEvent(new Event(WAKE_EVENTS.acquire))
		expect(first.count).toBe(1)
		expect(second.count).toBe(0)
	} finally {
		configured.destroy()
	}
	const replacement = createWake(host)
	expect(replacement).not.toBe(configured)
	replacement.destroy()
})

import { createRecorder } from '@orkestrel/test'
import { COPIER_EVENTS, Copier, createCopier, createCopierPlugin, Registry } from '@src/browser'
import { expect, it } from 'vitest'

it('settles one configured lifetime and replaces it after destruction', () => {
	const host = document.createElement('pre')
	const plugin = createCopierPlugin()
	const automatic = plugin.create(host, new Registry(document))
	const first = createRecorder<readonly [Event]>()
	const second = createRecorder<readonly [Event]>()
	const configured = createCopier(host, { on: { copy: first.handler } })
	try {
		expect(automatic.destroyed).toBe(true)
		expect(configured).toBeInstanceOf(Copier)
		expect(createCopier(host)).toBe(configured)
		expect(createCopier(host, { on: { copy: second.handler } })).toBe(configured)
		host.dispatchEvent(new Event(COPIER_EVENTS.copy))
		expect(first.count).toBe(1)
		expect(second.count).toBe(0)
	} finally {
		configured.destroy()
	}
	const replacement = createCopier(host)
	expect(replacement).not.toBe(configured)
	replacement.destroy()
})

import { createRecorder } from '@orkestrel/test'
import { Time, createTime, createTimePlugin, Registry } from '@src/browser'
import { expect, it } from 'vitest'

it('settles a configured lifetime and replaces it after destruction', () => {
	const host = document.createElement('time')
	host.dateTime = new Date().toISOString()
	const automatic = createTimePlugin().create(host, new Registry(document))
	const changes = createRecorder<readonly [Event]>()
	const configured = createTime(host, { on: { change: changes.handler } })
	try {
		expect(automatic.destroyed).toBe(true)
		expect(configured).toBeInstanceOf(Time)
		expect(createTime(host)).toBe(configured)
	} finally {
		configured.destroy()
	}
	const replacement = createTime(host)
	expect(replacement).not.toBe(configured)
	replacement.destroy()
})

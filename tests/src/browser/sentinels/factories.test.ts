import { createRecorder } from '@orkestrel/test'
import {
	Sentinel,
	SENTINEL_EVENTS,
	createSentinel,
	createSentinelPlugin,
	Registry,
} from '@src/browser'
import { expect, it } from 'vitest'

it('settles one configured lifetime and replaces it after destruction', () => {
	const host = document.createElement('form')
	const automatic = createSentinelPlugin().create(host, new Registry(document))
	const first = createRecorder<readonly [Event]>()
	const second = createRecorder<readonly [Event]>()
	const configured = createSentinel(host, { on: { dirty: first.handler } })
	try {
		expect(automatic.destroyed).toBe(true)
		expect(configured).toBeInstanceOf(Sentinel)
		expect(createSentinel(host)).toBe(configured)
		expect(createSentinel(host, { on: { dirty: second.handler } })).toBe(configured)
		host.dispatchEvent(new Event(SENTINEL_EVENTS.dirty))
		expect(first.count).toBe(1)
		expect(second.count).toBe(0)
	} finally {
		configured.destroy()
	}
	const replacement = createSentinel(host)
	expect(replacement).not.toBe(configured)
	replacement.destroy()
	expect(() =>
		createSentinelPlugin().create(document.createElement('div'), new Registry(document)),
	).toThrow('The sentinel host must be a form')
})

it.each(['names', 'choices'])('throws the form package refusal for too many %s', (kind) => {
	const host = document.createElement('form')
	if (kind === 'names') {
		for (let index = 0; index < 513; index += 1) {
			const input = document.createElement('input')
			input.name = `field${index}`
			host.append(input)
		}
	} else {
		const select = document.createElement('select')
		select.name = 'choices'
		for (let index = 0; index < 1025; index += 1)
			select.append(new Option(String(index), String(index)))
		host.append(select)
	}
	expect(() => createSentinel(host)).toThrow(expect.objectContaining({ code: 'SCHEMA' }))
})

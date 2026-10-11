import { STRING_LIMIT } from '@orkestrel/form'
import { createRecorder, requireValue, waitForCondition, waitForDelay } from '@orkestrel/test'
import { render } from '@orkestrel/test/browser'
import { createSentinel, SENTINEL_EVENTS } from '@src/browser'
import { userEvent } from 'vitest/browser'
import { expect, it } from 'vitest'

it('tracks a real text edit and its reversal with one notification per transition', async () => {
	const root = render('<form><input class="form-control" name="title" value="Dispatch"></form>')
	document.body.append(root)
	const host = requireValue(root.querySelector('form'))
	const input = requireValue(host.querySelector('input'))
	const dirty = createRecorder<readonly [Event]>()
	const clean = createRecorder<readonly [Event]>()
	const sentinel = createSentinel(host, { on: { dirty: dirty.handler, clean: clean.handler } })
	try {
		expect(sentinel.dirty).toBe(false)
		await userEvent.type(input, ' plan')
		expect(sentinel.dirty).toBe(true)
		expect(dirty.count).toBe(1)
		expect(dirty.calls[0]?.[0]).toMatchObject({ type: SENTINEL_EVENTS.dirty, detail: null })
		await userEvent.keyboard('{Control>}a{/Control}Dispatch')
		expect(input.value).toBe('Dispatch')
		expect(sentinel.dirty).toBe(false)
		expect(clean.count).toBe(1)
		expect(clean.calls[0]?.[0]).toMatchObject({ type: SENTINEL_EVENTS.clean, detail: null })
		input.dispatchEvent(new Event('change', { bubbles: true }))
		expect(clean.count).toBe(1)
		console.info(
			'sentinel-text',
			JSON.stringify({ browser: navigator.userAgent, dirty: dirty.count, clean: clean.count }),
		)
	} finally {
		sentinel.destroy()
		root.remove()
	}
})

it('binds checkboxes, radio groups, selects, multiple selects, and textareas through real input', async () => {
	const root = render(
		'<form><input type="checkbox" name="notify"><input type="checkbox" name="days" value="Monday" checked><input type="checkbox" name="days" value="Tuesday"><input type="radio" name="route" value="road" checked><input type="radio" name="route" value="sea"><select name="service"><option>Standard</option><option>Express</option></select><select name="ports" multiple><option selected>Rotterdam</option><option>Oslo</option></select><textarea name="note">Ready</textarea><button type="reset">Reset</button></form>',
	)
	document.body.append(root)
	const host = requireValue(root.querySelector('form'))
	const sentinel = createSentinel(host)
	try {
		for (const selector of [
			'input[name="notify"]',
			'input[value="Tuesday"]',
			'input[value="sea"]',
			'select[name="service"]',
			'select[name="ports"]',
			'textarea',
		]) {
			const control = requireValue(host.querySelector(selector))
			await userEvent.click(control)
			if (control instanceof HTMLSelectElement) await userEvent.keyboard('{ArrowDown}{Enter}')
			if (control instanceof HTMLTextAreaElement) await userEvent.keyboard(' revised')
			expect(sentinel.dirty).toBe(true)
			await userEvent.click(requireValue(host.querySelector('button')))
			await waitForCondition('reset restores the document baseline', () => !sentinel.dirty)
			console.info(
				'sentinel-control',
				JSON.stringify({
					browser: navigator.userAgent,
					control: selector,
					dirty: true,
					reset: false,
				}),
			)
		}
	} finally {
		sentinel.destroy()
		root.remove()
	}
})

it('defers reset until the browser restores controls and respects prevention and teardown', async () => {
	const root = render(
		'<form><input name="title" value="Dispatch"><button type="reset">Reset</button></form>',
	)
	document.body.append(root)
	const host = requireValue(root.querySelector('form'))
	const input = requireValue(host.querySelector('input'))
	const readings: string[] = []
	const sentinel = createSentinel(host, { on: { clean: () => readings.push(input.value) } })
	try {
		await userEvent.type(input, ' changed')
		const edited = input.value
		host.addEventListener('reset', () => readings.push(input.value), { once: true })
		await userEvent.click(requireValue(host.querySelector('button')))
		await waitForCondition('clean follows reset', () => readings.length === 2)
		expect(edited).not.toBe('Dispatch')
		expect(readings).toEqual([edited, 'Dispatch'])
		await userEvent.type(input, ' kept')
		const retained = input.value
		host.addEventListener('reset', (event) => event.preventDefault(), { once: true })
		await userEvent.click(requireValue(host.querySelector('button')))
		await waitForDelay()
		expect(sentinel.dirty).toBe(true)
		expect(input.value).toBe(retained)
		host.reset()
		host.addEventListener('reset', (event) => event.preventDefault(), { once: true })
		host.reset()
		await waitForCondition('script reset reads clean', () => !sentinel.dirty)
		expect(readings).toHaveLength(3)
		await userEvent.type(input, ' pending')
		host.reset()
		sentinel.destroy()
		await waitForDelay()
		expect(readings).toHaveLength(3)
	} finally {
		sentinel.destroy()
		root.remove()
	}
})

it('adopts a fetch save baseline through clean and removes the departure listener on destroy', async () => {
	const root = render('<form><input name="title" value="Dispatch"></form>')
	document.body.append(root)
	const host = requireValue(root.querySelector('form'))
	const input = requireValue(host.querySelector('input'))
	const clean = createRecorder<readonly [Event]>()
	const sentinel = createSentinel(host, { on: { clean: clean.handler } })
	try {
		const initial = new Event('beforeunload', { cancelable: true })
		window.dispatchEvent(initial)
		expect(initial.defaultPrevented).toBe(false)
		await userEvent.type(input, ' saved')
		const dirty = new Event('beforeunload', { cancelable: true })
		window.dispatchEvent(dirty)
		expect(dirty.defaultPrevented).toBe(true)
		sentinel.clean()
		sentinel.clean()
		expect(sentinel.dirty).toBe(false)
		expect(clean.count).toBe(1)
		await userEvent.keyboard('{Backspace}')
		expect(sentinel.dirty).toBe(true)
		await userEvent.keyboard('d')
		expect(sentinel.dirty).toBe(false)
		expect(clean.count).toBe(2)
		await userEvent.keyboard(' again')
		sentinel.destroy()
		sentinel.destroy()
		const destroyed = new Event('beforeunload', { cancelable: true })
		window.dispatchEvent(destroyed)
		expect(destroyed.defaultPrevented).toBe(false)
		sentinel.clean()
		expect(sentinel.dirty).toBe(true)
		await userEvent.keyboard(' ignored')
		expect(clean.count).toBe(2)
		console.info(
			'sentinel-lifetime',
			JSON.stringify({
				browser: navigator.userAgent,
				clean: clean.count,
				livePrevented: dirty.defaultPrevented,
				destroyedPrevented: destroyed.defaultPrevented,
			}),
		)
	} finally {
		sentinel.destroy()
		root.remove()
	}
})

it('filters membership before writes and preserves baselines across insertion and removal', async () => {
	const root = render(
		'<form><input name="title" value="Dispatch"><input name="attachment" type="file"><input name="action" type="button"><input name="send" type="submit"><input name="restore" type="reset"><input name="picture" type="image"><input name="token" type="hidden"><input type="search" aria-label="Search"><input id="title" name="different" value="Other"><input name="mixed"><input name="mixed" type="checkbox"><textarea name="title">Duplicate</textarea></form>',
	)
	document.body.append(root)
	const host = requireValue(root.querySelector('form'))
	const title = requireValue(host.querySelector<HTMLInputElement>('input[name="title"]'))
	const clean = createRecorder<readonly [Event]>()
	const sentinel = createSentinel(host, { on: { clean: clean.handler } })
	try {
		for (const control of host.querySelectorAll('input:not([name="title"])'))
			control.dispatchEvent(new Event('input', { bubbles: true }))
		await userEvent.type(requireValue(host.querySelector('input[type="search"]')), 'Oslo')
		expect(sentinel.dirty).toBe(false)
		await userEvent.type(requireValue(host.querySelector('input[name="mixed"]')), 'ignored')
		expect(sentinel.dirty).toBe(false)
		await userEvent.type(requireValue(host.querySelector('textarea')), ' ignored')
		expect(sentinel.dirty).toBe(false)
		await userEvent.type(title, ' revised')
		await userEvent.type(requireValue(host.querySelector('input[type="search"]')), ' ignored')
		expect(sentinel.dirty).toBe(true)
		expect(clean.count).toBe(0)
		const added = document.createElement('input')
		added.name = 'destination'
		added.defaultValue = 'Oslo'
		host.append(added)
		await userEvent.type(added, 'A')
		expect(sentinel.dirty).toBe(true)
		expect(clean.count).toBe(0)
		await userEvent.click(title)
		await userEvent.keyboard('{Control>}a{/Control}Dispatch')
		expect(sentinel.dirty).toBe(true)
		added.remove()
		title.dispatchEvent(new Event('input', { bubbles: true }))
		expect(sentinel.dirty).toBe(false)
		expect(clean.count).toBe(1)
		await userEvent.type(requireValue(host.querySelector('input[id="title"]')), 'changed')
		expect(sentinel.dirty).toBe(true)
	} finally {
		sentinel.destroy()
		root.remove()
	}
})

it('binds external members and ignores foreign controls and names beyond the package limit', async () => {
	const root = render(
		'<form id="sentinel-external"><input name="title" value="Dispatch"></form><input form="sentinel-external" name="destination" value="Oslo"><input name="foreign"><form id="sentinel-foreign"></form>',
	)
	document.body.append(root)
	const host = requireValue(root.querySelector('form'))
	const foreign = document.createElement('input')
	foreign.name = 'foreign'
	foreign.setAttribute('form', 'sentinel-foreign')
	host.append(foreign)
	const long = document.createElement('input')
	long.name = 'N'.repeat(129)
	host.append(long)
	const edge = document.createElement('input')
	edge.name = 'N'.repeat(128)
	host.append(edge)
	const dirty = createRecorder<readonly [Event]>()
	const sentinel = createSentinel(host, { on: { dirty: dirty.handler } })
	try {
		await userEvent.type(foreign, 'ignored')
		await userEvent.type(long, 'ignored')
		expect(sentinel.dirty).toBe(false)
		await userEvent.type(
			requireValue(root.querySelector('input[form="sentinel-external"]')),
			' revised',
		)
		expect(sentinel.dirty).toBe(true)
		expect(dirty.count).toBe(1)
		sentinel.clean()
		await userEvent.type(edge, 'accepted')
		expect(sentinel.dirty).toBe(true)
		sentinel.clean()
		sentinel.destroy()
		await userEvent.type(
			requireValue(root.querySelector('input[form="sentinel-external"]')),
			' detached',
		)
		expect(sentinel.dirty).toBe(false)
	} finally {
		sentinel.destroy()
		root.remove()
	}
})

it('projects an oversized pasted textarea value to absence without a listener refusal', async () => {
	const root = render('<form><textarea name="note">Ready</textarea></form>')
	document.body.append(root)
	const host = requireValue(root.querySelector('form'))
	const input = requireValue(host.querySelector('textarea'))
	const sentinel = createSentinel(host)
	try {
		await userEvent.click(input)
		await userEvent.keyboard('{Control>}a{/Control}')
		await navigator.clipboard.writeText('X'.repeat(STRING_LIMIT + 1))
		await userEvent.paste()
		expect(input.value.length).toBe(STRING_LIMIT + 1)
		expect(sentinel.dirty).toBe(true)
		await userEvent.keyboard('{Control>}a{/Control}Ready')
		expect(sentinel.dirty).toBe(false)
	} finally {
		sentinel.destroy()
		root.remove()
	}
})

it.each(['dirty', 'clean', 'legacy'])(
	'reads activated iframe departure with %s state',
	async (state) => {
		const frame = document.createElement('iframe')
		frame.srcdoc =
			'<!doctype html><html><body style="margin:0"><form><input name="title" value="Dispatch" style="box-sizing:border-box;width:100vw;height:100vh"></form></body></html>'
		document.body.append(frame)
		await waitForCondition(
			'sentinel frame loads',
			() =>
				frame.contentDocument?.querySelector('form') !== null &&
				frame.contentDocument?.querySelector('form') !== undefined,
		)
		const owner = requireValue(frame.contentDocument)
		const realm = requireValue(frame.contentWindow)
		const host = requireValue(owner.querySelector('form'))
		const input = requireValue(host.querySelector('input'))
		const sentinel = createSentinel(host)
		const unloads = createRecorder<readonly [Event]>()
		realm.addEventListener('beforeunload', unloads.handler)
		try {
			await userEvent.click(frame)
			await userEvent.keyboard(' edited')
			expect(input.value).not.toBe('Dispatch')
			expect(sentinel.dirty).toBe(true)
			expect(realm.navigator.userActivation.hasBeenActive).toBe(true)
			if (state === 'clean') sentinel.clean()
			if (state === 'legacy')
				realm.addEventListener(
					'beforeunload',
					(event) => {
						event.returnValue = ''
					},
					{ once: true },
				)
			realm.location.assign(`/tests/fixtures/bootstrap/pass.json?sentinel=${state}`)
			await waitForCondition('departure dispatches beforeunload', () => unloads.count > 0)
			await waitForDelay(250)
			const stayed = frame.contentDocument === owner
			expect(unloads.calls[0]?.[0].defaultPrevented).toBe(state !== 'clean')
			if (state === 'clean')
				await waitForCondition(
					'clean frame leaves',
					() => frame.contentDocument !== owner && frame.contentDocument?.readyState === 'complete',
				)
			console.info(
				'sentinel-departure',
				JSON.stringify({
					browser: navigator.userAgent,
					activated: true,
					state,
					stayed,
					dialog: stayed ? 'dismissed; document retained' : 'no blocking dialog observed',
					prevented: unloads.calls[0]?.[0].defaultPrevented,
					returnValueWritten: state === 'legacy',
				}),
			)
		} finally {
			sentinel.destroy()
			realm.removeEventListener('beforeunload', unloads.handler)
			frame.remove()
		}
	},
)

it('settles an unprevented submit before native navigation', async () => {
	const root = render(
		'<form><input name="title" value="Dispatch"><button type="submit">Save</button></form><iframe title="Submission destination"></iframe>',
	)
	const host = requireValue(root.querySelector('form'))
	const frame = requireValue(root.querySelector('iframe'))
	frame.name = crypto.randomUUID()
	host.target = frame.name
	host.action = '/tests/fixtures/bootstrap/pass.json'
	document.body.append(root)
	const input = requireValue(host.querySelector('input'))
	const clean = createRecorder<readonly [Event]>()
	const sentinel = createSentinel(host, { on: { clean: clean.handler } })
	try {
		await userEvent.type(input, ' saved')
		const saved = input.value
		await userEvent.click(requireValue(host.querySelector('button')))
		await waitForCondition('submit adopts its values', () => !sentinel.dirty)
		expect(input.value).toBe(saved)
		expect(clean.count).toBe(1)
		await userEvent.click(input)
		await userEvent.keyboard('{End}X')
		expect(sentinel.dirty).toBe(true)
		await userEvent.keyboard('{Backspace}')
		expect(sentinel.dirty).toBe(false)
		await userEvent.keyboard('X')
		host.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
		sentinel.destroy()
		await waitForDelay()
		expect(sentinel.dirty).toBe(false)
		expect(clean.count).toBe(3)
		console.info(
			'sentinel-submit',
			JSON.stringify({
				browser: navigator.userAgent,
				prevented: false,
				clean: true,
				saved,
				synchronous: true,
			}),
		)
	} finally {
		sentinel.destroy()
		root.remove()
	}
})

it('saves a prevented submit and reads reset against the submitted baseline', async () => {
	const root = render(
		'<form><input name="title" value="Dispatch"><button type="submit">Save</button><button type="reset">Reset</button></form>',
	)
	document.body.append(root)
	const host = requireValue(root.querySelector('form'))
	const input = requireValue(host.querySelector('input'))
	const clean = createRecorder<readonly [Event]>()
	const sentinel = createSentinel(host, { on: { clean: clean.handler } })
	host.addEventListener('submit', (event) => event.preventDefault())
	try {
		await userEvent.type(input, ' saved')
		const saved = input.value
		await userEvent.click(requireValue(host.querySelector('button[type="submit"]')))
		expect(sentinel.dirty).toBe(false)
		expect(clean.count).toBe(1)
		await userEvent.click(input)
		await userEvent.keyboard('{End}X{Backspace}')
		expect(input.value).toBe(saved)
		expect(sentinel.dirty).toBe(false)
		await userEvent.click(requireValue(host.querySelector('button[type="reset"]')))
		await waitForCondition('markup defaults differ from the saved baseline', () => sentinel.dirty)
		expect(input.value).toBe('Dispatch')
		console.info(
			'sentinel-prevented-submit',
			JSON.stringify({
				browser: navigator.userAgent,
				saved,
				clean: true,
				resetDirty: sentinel.dirty,
			}),
		)
	} finally {
		sentinel.destroy()
		root.remove()
	}
})

it('reads no submit event from the native submit method and requires an explicit clean', async () => {
	const root = render(
		'<form><input name="title" value="Dispatch"></form><iframe title="Native submission destination"></iframe>',
	)
	const host = requireValue(root.querySelector('form'))
	const frame = requireValue(root.querySelector('iframe'))
	frame.name = crypto.randomUUID()
	host.target = frame.name
	host.action = '/tests/fixtures/bootstrap/pass.json'
	document.body.append(root)
	const submits = createRecorder<readonly [Event]>()
	const entries = createRecorder<readonly [FormDataEvent]>()
	host.addEventListener('formdata', entries.handler)
	const sentinel = createSentinel(host)
	host.addEventListener('submit', submits.handler)
	try {
		await userEvent.type(requireValue(host.querySelector('input')), 'saved')
		expect(entries.count).toBe(0)
		host.submit()
		expect(entries.count).toBe(1)
		expect(entries.calls[0]?.[0].formData.get('title')).toBe(host.querySelector('input')?.value)
		expect(submits.count).toBe(0)
		expect(sentinel.dirty).toBe(true)
		const departure = new Event('beforeunload', { cancelable: true })
		window.dispatchEvent(departure)
		expect(departure.defaultPrevented).toBe(true)
		sentinel.clean()
		expect(sentinel.dirty).toBe(false)
		expect(entries.count).toBe(1)
		console.info(
			'sentinel-native-submit',
			JSON.stringify({
				browser: navigator.userAgent,
				entries: entries.count,
				submits: submits.count,
				dirtyBeforeClean: true,
				dirtyAfterClean: sentinel.dirty,
			}),
		)
	} finally {
		sentinel.destroy()
		root.remove()
	}
})

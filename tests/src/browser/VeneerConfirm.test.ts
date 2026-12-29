import type { MatrixCase } from '@orkestrel/test'
import type { VeneerConfirmEventMap } from '@src/browser'
import * as engines from '@src/browser'
import * as lifecycle from '../../setupBrowser.js'
import {
	buildMatrixSubjects,
	captureError,
	createRecorder,
	dropMatrixRow,
	filterMatrixRows,
	parseMatrix,
	replaceMatrixOutcome,
	requireValue,
	scanMatrix,
	scanMatrixCases,
	scanMatrixIdle,
	scanMatrixSilent,
	waitForCondition,
	waitForDelay,
} from '@orkestrel/test'
import {
	adoptSheet,
	createKeyboardEvent,
	parkPointer,
	readProtocolPoint,
	render,
	sendProtocol,
} from '@orkestrel/test/browser'
import {
	BOOTSTRAP_MODAL_EVENTS,
	VENEER_CONFIRM_EVENTS,
	VeneerRegistry,
	createBootstrapAlertPlugin,
	createBootstrapModal,
	createBootstrapOffcanvas,
	createBootstrapPlugins,
	createVeneer,
	createVeneerConfirm,
	createVeneerConfirmPlugin,
} from '@src/browser'
import { isVeneerError } from '@src/core'
import { userEvent } from 'vitest/browser'
import { describe, expect, it } from 'vitest'
import bootstrapSheet from '../../../dist/src/bootstrap/index.css?raw'
import confirmMatrix from '../../fixtures/matrices/confirm.md?raw'
import {
	driveConfirmGuard,
	driveConfirmOutput,
	driveConfirmPaint,
	driveConfirmPress,
	recordWindowErrors,
	resizeWindow,
} from '../../setupBrowser.js'

describe('Confirm', () => {
	it('exposes each armed confirmation hold and clears it on disarm and destroy', () => {
		const root = render('<button type="button" aria-label="Remove record">Remove</button>')
		document.body.append(root)
		const button = requireValue(root.querySelector('button'))
		const confirm = createVeneerConfirm(button, { duration: 0 })
		try {
			expect(confirm.hold).toBeUndefined()
			button.click()
			const first = requireValue(confirm.hold)
			expect(button.getAttribute('aria-label')).toBe('Confirm')
			first.attributes.acquire(button, 'data-export-proof')
			button.setAttribute('data-export-proof', 'held')
			button.click()
			expect(confirm.hold).toBeUndefined()
			expect(button.getAttribute('aria-label')).toBe('Remove record')
			expect(button.hasAttribute('data-export-proof')).toBe(false)
			button.click()
			const second = requireValue(confirm.hold)
			expect(second).not.toBe(first)
			second.attributes.acquire(button, 'data-export-proof')
			button.setAttribute('data-export-proof', 'held again')
			confirm.destroy()
			expect(confirm.hold).toBeUndefined()
			expect(button.getAttribute('aria-label')).toBe('Remove record')
			expect(button.hasAttribute('data-export-proof')).toBe(false)
		} finally {
			confirm.destroy()
			root.remove()
		}
	})

	it('keeps the construction-time describe callback after caller options change', () => {
		const root = render('<button type="button">Remove record</button>')
		const button = requireValue(root.querySelector('button'))
		const options = Object.seal({ duration: 0, describe: () => 'First' })
		const confirm = createVeneerConfirm(button, options)
		try {
			Object.assign(options, { describe: () => 'Second' })
			button.click()
			expect(confirm.armed).toBe(true)
			expect(button.textContent).toBe(' First')
			expect(options.describe()).toBe('Second')
		} finally {
			confirm.destroy()
			root.remove()
		}
	})

	it('matches every event cancelability and the default armed label to the confirmation contract', () => {
		const root = render('<button type="button">Remove record</button>')
		const button = requireValue(root.querySelector('button'))
		const events = createRecorder<readonly [Event]>()
		const confirm = createVeneerConfirm(button, {
			duration: 0,
			on: { arm: events.handler, disarm: events.handler },
		})
		try {
			button.click()
			expect(button.textContent).toBe(' Confirm')
			button.click()
			expect(button.textContent).toBe('Remove record')
			expect(events.calls.map(([event]) => [event.type, event.cancelable])).toEqual([
				['arm.vn.confirm', false],
				['disarm.vn.confirm', false],
			])
		} finally {
			confirm.destroy()
			root.remove()
		}
	})

	it('arms on the first click, holds the press back, and acts on the second click', async () => {
		const root = render(
			'<form><button type="submit" class="btn btn-outline-danger"><svg aria-hidden="true" width="16" height="16"></svg>Remove</button></form>',
		)
		document.body.append(root)
		const form = requireValue(root.querySelector('form'))
		const button = requireValue(root.querySelector('button'))
		const clicks = createRecorder<readonly [Event]>()
		const submits = createRecorder<readonly [Event]>()
		const arms = createRecorder<readonly [VeneerConfirmEventMap['arm']]>()
		const disarms = createRecorder<readonly [VeneerConfirmEventMap['disarm']]>()
		button.addEventListener('click', clicks.handler)
		form.addEventListener('submit', (event) => {
			event.preventDefault()
			submits.handler(event)
		})
		const resting = Array.from(button.childNodes)
		const width = button.getBoundingClientRect().width
		const confirm = createVeneerConfirm(button, {
			on: { arm: arms.handler, disarm: disarms.handler },
		})
		try {
			await userEvent.click(button)
			expect(confirm.armed).toBe(true)
			expect(clicks.count).toBe(0)
			expect(submits.count).toBe(0)
			expect(arms.count).toBe(1)
			expect(button.textContent).toBe(' Confirm')
			expect(button.hasAttribute('data-vn-armed')).toBe(true)
			expect(button.hasAttribute('aria-label')).toBe(false)
			expect(button.firstElementChild?.getAttribute('aria-hidden')).toBe('true')
			expect(button.firstElementChild?.querySelector('path')).not.toBeNull()
			expect(button.className).toBe('btn btn-outline-danger')
			expect(button.getBoundingClientRect().width).toBeGreaterThanOrEqual(width)
			expect(document.activeElement).toBe(button)
			await userEvent.click(button)
			expect(confirm.armed).toBe(false)
			expect(clicks.count).toBe(1)
			expect(submits.count).toBe(1)
			expect(disarms.count).toBe(1)
			expect(Array.from(button.childNodes)).toEqual(resting)
			expect(button.hasAttribute('data-vn-armed')).toBe(false)
			expect(button.hasAttribute('style')).toBe(false)
		} finally {
			confirm.destroy()
			root.remove()
			await parkPointer()
		}
	})

	it('holds a click, a command, and a form submission back on the first press and lets each act on the second', () => {
		const root = render(
			'<form><button type="submit">Send</button></form><div id="confirm-target"></div><button type="button" commandfor="confirm-target" command="--clear">Clear</button>',
		)
		const target = requireValue(root.querySelector('#confirm-target'))
		const buttons = Array.from(root.querySelectorAll('button'))
		const acts = createRecorder<readonly [string]>()
		root.addEventListener('click', ({ type }) => acts.handler(type))
		target.addEventListener('command', ({ type }) => acts.handler(type))
		requireValue(root.querySelector('form')).addEventListener('submit', (event) => {
			event.preventDefault()
			acts.handler(event.type)
		})
		const confirms = buttons.map((button) => createVeneerConfirm(button, { duration: 0 }))
		try {
			for (const button of buttons) {
				acts.clear()
				button.click()
				expect(acts.count).toBe(0)
				button.click()
				expect(acts.calls).toEqual([['click'], [button.form ? 'submit' : 'command']])
			}
		} finally {
			for (const confirm of confirms) confirm.destroy()
			root.remove()
		}
	})

	it('refuses an option it does not take and a value of another form with CONFIRM_OPTIONS and leaves the host free', () => {
		const button = document.createElement('button')
		for (const text of [
			'{"delay":80}',
			'{"describe":"Delete"}',
			'{"duration":"80"}',
			'{"guarded":"yes"}',
			'{"kept":1}',
			'{"when":true}',
			'{"on":true}',
		])
			expect(() => createVeneerConfirm(button, JSON.parse(text))).toThrow(
				expect.objectContaining({ code: 'CONFIRM_OPTIONS' }),
			)
		const confirm = createVeneerConfirm(button)
		expect(confirm.destroyed).toBe(false)
		confirm.destroy()
	})

	it('waits at a duration of 0 for the second press, Escape, or lost focus alone', async () => {
		const root = render('<button type="button">Remove</button><input aria-label="Elsewhere">')
		const button = requireValue(root.querySelector('button'))
		const input = requireValue(root.querySelector('input'))
		const confirm = createVeneerConfirm(button, { duration: 0 })
		try {
			for (const key of ['{Enter}', '{Escape}', '{Tab}']) {
				button.click()
				// No event marks a timer that never runs, and a delay of 0 runs at once.
				await waitForDelay(20)
				expect(confirm.armed).toBe(true)
				await userEvent.keyboard(key)
				expect(confirm.armed).toBe(false)
			}
			expect(document.activeElement).toBe(input)
		} finally {
			confirm.destroy()
			root.remove()
		}
	})

	it('gates an event one time, whether the page or the engine itself hands it to receive(event)', () => {
		const root = render('<button type="button">Remove</button>')
		const button = requireValue(root.querySelector('button'))
		const stop = new AbortController()
		const gates = createRecorder<readonly [boolean]>()
		const clicks = createRecorder<readonly [Event]>()
		button.addEventListener('click', clicks.handler)
		// The page hears the window ahead of the engine, whose own listeners read the same event after it.
		window.addEventListener(
			'click',
			(event) => {
				confirm.receive(event)
				gates.handler(confirm.armed)
			},
			{ capture: true, signal: stop.signal },
		)
		const confirm = createVeneerConfirm(button, { duration: 0 })
		try {
			button.click()
			expect([confirm.armed, clicks.count]).toStrictEqual([true, 0])
			button.click()
			expect([confirm.armed, clicks.count]).toStrictEqual([false, 1])
			expect(gates.calls).toStrictEqual([[true], [false]])
			stop.abort()
			button.click()
			expect([confirm.armed, clicks.count, gates.count]).toStrictEqual([true, 1, 2])
		} finally {
			stop.abort()
			confirm.destroy()
			root.remove()
		}
	})

	it('holds back the second click of a double click without acting', async () => {
		const root = render('<button type="button">Remove</button>')
		document.body.append(root)
		const button = requireValue(root.querySelector('button'))
		const clicks = createRecorder<readonly [MouseEvent]>()
		button.addEventListener('click', clicks.handler)
		const confirm = createVeneerConfirm(button)
		try {
			const point = readProtocolPoint(button, { x: 10, y: 10 })
			for (const count of [1, 2]) {
				await sendProtocol('Input.dispatchMouseEvent', {
					type: 'mousePressed',
					...point,
					button: 'left',
					buttons: 1,
					clickCount: count,
				})
				await sendProtocol('Input.dispatchMouseEvent', {
					type: 'mouseReleased',
					...point,
					button: 'left',
					buttons: 0,
					clickCount: count,
				})
			}
			expect(confirm.armed).toBe(true)
			expect(clicks.count).toBe(0)
			await userEvent.click(button)
			expect(confirm.armed).toBe(false)
			expect(clicks.count).toBe(1)
			expect(clicks.calls[0]?.[0].detail).toBe(1)
		} finally {
			confirm.destroy()
			root.remove()
			await sendProtocol('Input.dispatchMouseEvent', { type: 'mouseMoved', x: -1, y: -1 })
		}
	})

	it('acts through a delegated listener and a plugin route on a press of the armed glyph', async () => {
		const root = render(
			'<div class="alert"><button type="button" data-vn-confirm data-bs-dismiss="alert">Discard draft</button></div>',
		)
		const button = requireValue(root.querySelector('button'))
		const targets = createRecorder<readonly [Element | null]>()
		root.addEventListener('click', ({ target }) =>
			targets.handler(target instanceof Element ? target.closest('button') : null),
		)
		const scope = createVeneer(root, {
			plugins: [createVeneerConfirmPlugin(), createBootstrapAlertPlugin()],
		})
		try {
			await userEvent.click(button)
			const glyph = requireValue(button.querySelector('svg')).getBoundingClientRect()
			const box = button.getBoundingClientRect()
			await userEvent.click(button, {
				position: {
					x: glyph.left + glyph.width / 2 - box.left - button.clientLeft,
					y: glyph.top + glyph.height / 2 - box.top - button.clientTop,
				},
			})
			expect(targets.calls).toEqual([[button]])
			expect(button.isConnected).toBe(false)
		} finally {
			scope.destroy()
			root.remove()
			await parkPointer()
		}
	})

	it('arms by Enter and acts on a later Space with no timing demand', async () => {
		const root = render('<button type="button">Discard draft</button>')
		document.body.append(root)
		const button = requireValue(root.querySelector('button'))
		const clicks = createRecorder<readonly [Event]>()
		button.addEventListener('click', clicks.handler)
		const confirm = createVeneerConfirm(button, { describe: (target) => `Confirm ${target.id}` })
		button.id = 'draft'
		try {
			button.focus()
			await userEvent.keyboard('{Enter}')
			expect(confirm.armed).toBe(true)
			expect(button.textContent).toBe(' Confirm draft')
			expect(clicks.count).toBe(0)
			await waitForDelay(600)
			await userEvent.keyboard(' ')
			expect(confirm.armed).toBe(false)
			expect(clicks.count).toBe(1)
			expect(button.textContent).toBe('Discard draft')
		} finally {
			confirm.destroy()
			root.remove()
		}
	})

	it('arms one time on a held Enter and never acts on its repeats, each of which clicks a plain button', async () => {
		const root = render(
			'<button type="button">Refresh list</button><button type="button">Discard draft</button>',
		)
		document.body.append(root)
		const [plain, button] = Array.from(root.querySelectorAll('button'))
		const refreshes = createRecorder<readonly [Event]>()
		const clicks = createRecorder<readonly [Event]>()
		const arms = createRecorder<readonly [Event]>()
		const readings = createRecorder<readonly [string, number, number, number]>()
		const enter = { key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 }
		requireValue(plain).addEventListener('click', refreshes.handler)
		requireValue(button).addEventListener('click', clicks.handler)
		const confirm = createVeneerConfirm(requireValue(button), { on: { arm: arms.handler } })
		try {
			for (const [press, target, repeats] of [
				['a held key on a plain button', requireValue(plain), [false, true, true, true]],
				['a key held before focus reached the gate', requireValue(button), [true, true]],
				['a held key on the gate', requireValue(button), [false, true, true, true]],
			] as const) {
				target.focus()
				for (const autoRepeat of repeats)
					await sendProtocol('Input.dispatchKeyEvent', {
						...enter,
						type: 'keyDown',
						text: '\r',
						autoRepeat,
					})
				await sendProtocol('Input.dispatchKeyEvent', { ...enter, type: 'keyUp' })
				readings.handler(press, refreshes.count, arms.count, clicks.count)
			}
			expect(readings.calls).toEqual([
				['a held key on a plain button', 4, 0, 0],
				['a key held before focus reached the gate', 4, 0, 0],
				['a held key on the gate', 4, 1, 0],
			])
			expect(confirm.armed).toBe(true)
			await userEvent.keyboard('{Enter}')
			expect(clicks.count).toBe(1)
			expect(confirm.armed).toBe(false)
		} finally {
			confirm.destroy()
			root.remove()
		}
	})

	it('disarms on Escape without acting or reaching an enclosing listener', async () => {
		const root = render('<div><button type="button">Remove</button></div>')
		document.body.append(root)
		const button = requireValue(root.querySelector('button'))
		const clicks = createRecorder<readonly [Event]>()
		const keys = createRecorder<readonly [Event]>()
		const disarms = createRecorder<readonly [Event]>()
		button.addEventListener('click', clicks.handler)
		document.addEventListener('keydown', keys.handler)
		const confirm = createVeneerConfirm(button, { on: { disarm: disarms.handler } })
		try {
			button.focus()
			await userEvent.keyboard('{Enter}')
			expect(confirm.armed).toBe(true)
			expect(button.hasAttribute('data-vn-armed')).toBe(true)
			await userEvent.keyboard('{Escape}')
			expect(confirm.armed).toBe(false)
			expect(button.hasAttribute('data-vn-armed')).toBe(false)
			expect(button.textContent).toBe('Remove')
			expect(disarms.count).toBe(1)
			expect(keys.calls.map(([event]) => event instanceof KeyboardEvent && event.key)).toEqual([
				'Enter',
			])
			await userEvent.keyboard('{Escape}')
			expect(keys.count).toBe(2)
			expect(clicks.count).toBe(0)
		} finally {
			document.removeEventListener('keydown', keys.handler)
			confirm.destroy()
			root.remove()
		}
	})

	it.each([
		{ guard: 'composing', targets: [], disabled: false, isComposing: true, prevented: false },
		{ guard: 'prevented', targets: [window], disabled: false, isComposing: false, prevented: true },
		{
			guard: 'sent to a disabled button',
			targets: [],
			disabled: true,
			isComposing: false,
			prevented: false,
		},
	])(
		'keeps an armed button and passes on an Escape that is $guard',
		({ targets, disabled, isComposing, prevented }) => {
			const root = render('<button type="button">Remove</button>')
			const button = requireValue(root.querySelector('button'))
			const stop = new AbortController()
			const keys = createRecorder<readonly [Event]>()
			for (const target of targets)
				target.addEventListener('keydown', (event) => event.preventDefault(), {
					capture: true,
					signal: stop.signal,
				})
			const confirm = createVeneerConfirm(button, { duration: 0 })
			const event = createKeyboardEvent('keydown', { key: 'Escape', isComposing })
			button.addEventListener('keydown', keys.handler)
			try {
				button.click()
				expect(confirm.armed).toBe(true)
				button.setAttribute('aria-disabled', String(disabled))
				button.dispatchEvent(event)
				expect([confirm.armed, event.defaultPrevented, keys.count]).toEqual([true, prevented, 1])
			} finally {
				stop.abort()
				confirm.destroy()
				root.remove()
			}
		},
	)

	it('keeps an armed button through a duration past the timer limit', async () => {
		const root = render('<button type="button">Remove</button>')
		const button = requireValue(root.querySelector('button'))
		const confirm = createVeneerConfirm(button, { duration: 3_000_000_000 })
		try {
			button.click()
			expect(confirm.armed).toBe(true)
			// No event marks a timer that never runs, and an overflowing delay runs at once.
			await waitForDelay(40)
			expect(confirm.armed).toBe(true)
		} finally {
			confirm.destroy()
			root.remove()
		}
	})

	it.each(['when', 'describe'])(
		'leaves the resting label when the %s option destroys the confirmation',
		(name) => {
			const root = render('<button type="button">Remove</button>')
			const button = requireValue(root.querySelector('button'))
			const arms = createRecorder<readonly [Event]>()
			const confirm = createVeneerConfirm(button, {
				duration: 0,
				when: (host) => host.dispatchEvent(new Event('when')),
				describe: (host) => (host.dispatchEvent(new Event('describe')) ? 'Confirm' : 'Wait'),
			})
			button.addEventListener(name, () => confirm.destroy())
			button.addEventListener(VENEER_CONFIRM_EVENTS.arm, arms.handler)
			try {
				button.click()
				expect([confirm.destroyed, confirm.armed, arms.count]).toEqual([true, false, 0])
				expect(button.outerHTML).toBe('<button type="button">Remove</button>')
			} finally {
				confirm.destroy()
				root.remove()
			}
		},
	)

	it('disarms when focus leaves and when its window ends', async () => {
		const root = render('<button type="button">Remove</button><input aria-label="Elsewhere">')
		document.body.append(root)
		const button = requireValue(root.querySelector('button'))
		const input = requireValue(root.querySelector('input'))
		const clicks = createRecorder<readonly [Event]>()
		const arms = createRecorder<readonly [Event]>()
		const disarms = createRecorder<readonly [Event]>()
		button.addEventListener('click', clicks.handler)
		button.addEventListener(VENEER_CONFIRM_EVENTS.arm, arms.handler)
		button.addEventListener(VENEER_CONFIRM_EVENTS.disarm, disarms.handler)
		const lasting = createVeneerConfirm(button)
		try {
			await userEvent.click(button)
			expect(lasting.armed).toBe(true)
			await userEvent.click(input)
			expect(lasting.armed).toBe(false)
			expect(disarms.count).toBe(1)
			expect(button.textContent).toBe('Remove')
		} finally {
			lasting.destroy()
		}
		const brief = createVeneerConfirm(button, { duration: 40 })
		try {
			await userEvent.click(button)
			expect(arms.count).toBe(2)
			await waitForCondition('the confirmation window ends', () => disarms.count === 2)
			expect(brief.armed).toBe(false)
			expect(button.textContent).toBe('Remove')
			await userEvent.click(button)
			expect(arms.count).toBe(3)
			expect(clicks.count).toBe(0)
		} finally {
			brief.destroy()
			root.remove()
			await parkPointer()
		}
	})

	it('keeps an armed button at least as wide as its resting label', () => {
		const root = render(
			'<div class="d-flex"><button type="button" class="btn btn-danger" aria-label="Remove the drafts">Remove every saved document</button><button type="button">x</button></div>',
		)
		document.body.append(root)
		const [button, short] = Array.from(root.querySelectorAll('button')).map((each) => ({
			element: each,
			width: each.getBoundingClientRect().width,
			confirm: createVeneerConfirm(each),
		}))
		const long = requireValue(button)
		const brief = requireValue(short)
		try {
			long.element.click()
			expect(long.confirm.armed).toBe(true)
			expect(long.element.textContent).toBe(' Confirm')
			expect(long.element.getBoundingClientRect().width).toBeCloseTo(long.width, 1)
			expect(document.activeElement).toBe(long.element)
			expect(long.element.getAttribute('aria-label')).toBe('Confirm')
			brief.element.click()
			expect(brief.element.getBoundingClientRect().width).toBeGreaterThan(brief.width)
			expect(brief.element.hasAttribute('aria-label')).toBe(false)
		} finally {
			long.confirm.destroy()
			brief.confirm.destroy()
			root.remove()
		}
		expect(long.element.hasAttribute('style')).toBe(false)
	})

	it('ignores a disabled button and every event off its path', async () => {
		const root = render(
			'<button type="button" aria-disabled="true">Remove</button><button type="button">Other</button>',
		)
		document.body.append(root)
		const [button, other] = Array.from(root.querySelectorAll('button'))
		const target = requireValue(button)
		const clicks = createRecorder<readonly [Event]>()
		target.addEventListener('click', clicks.handler)
		const confirm = createVeneerConfirm(target)
		try {
			// Playwright refuses to click an aria-disabled control, and a person's click still lands.
			await userEvent.click(target, { force: true })
			expect(confirm.armed).toBe(false)
			expect(clicks.count).toBe(1)
			await userEvent.click(requireValue(other))
			expect(confirm.armed).toBe(false)
		} finally {
			confirm.destroy()
			root.remove()
			await parkPointer()
		}
	})

	it('restores the resting label on destroy and stays inert', async () => {
		const root = render('<button type="button">Remove</button>')
		document.body.append(root)
		const button = requireValue(root.querySelector('button'))
		const clicks = createRecorder<readonly [Event]>()
		const disarms = createRecorder<readonly [Event]>()
		button.addEventListener('click', clicks.handler)
		button.addEventListener(VENEER_CONFIRM_EVENTS.disarm, disarms.handler)
		const confirm = createVeneerConfirm(button)
		try {
			button.focus()
			expect(button.hasAttribute('style')).toBe(false)
			await userEvent.keyboard('{Enter}')
			expect(confirm.armed).toBe(true)
			expect(button.getAttribute('style')).toMatch(/^min-width: [\d.]+px$/u)
			confirm.destroy()
			confirm.destroy()
			expect(confirm.destroyed).toBe(true)
			expect(confirm.armed).toBe(false)
			expect(disarms.count).toBe(0)
			expect(button.textContent).toBe('Remove')
			expect(button.hasAttribute('data-vn-armed')).toBe(false)
			expect(button.hasAttribute('style')).toBe(false)
			expect(
				new VeneerRegistry(document).component(createVeneerConfirmPlugin(), button),
			).toBeUndefined()
			await userEvent.keyboard('{Enter}')
			expect(clicks.count).toBe(1)
		} finally {
			confirm.destroy()
			root.remove()
		}
	})

	it('arms only a press the when option accepts', async () => {
		const root = render('<button type="button">Remove</button>')
		document.body.append(root)
		const button = requireValue(root.querySelector('button'))
		const clicks = createRecorder<readonly [Event]>()
		button.addEventListener('click', clicks.handler)
		const asks = createRecorder<readonly [HTMLButtonElement]>()
		const confirm = createVeneerConfirm(button, {
			when: (host) => {
				asks.handler(host)
				return root.hasAttribute('data-gate')
			},
		})
		try {
			await userEvent.click(button)
			expect(asks.calls).toEqual([[button]])
			expect(confirm.armed).toBe(false)
			expect(clicks.count).toBe(1)
			expect(button.textContent).toBe('Remove')
			root.toggleAttribute('data-gate', true)
			await userEvent.click(button)
			expect(confirm.armed).toBe(true)
			expect(clicks.count).toBe(1)
			root.toggleAttribute('data-gate', false)
			await userEvent.click(button)
			expect(confirm.armed).toBe(false)
			expect(clicks.count).toBe(2)
		} finally {
			confirm.destroy()
			root.remove()
			await parkPointer()
		}
	})

	it('moves focus to the armed button so Escape disarms after an unfocused press', async () => {
		const root = render('<input aria-label="Elsewhere"><button type="button">Remove</button>')
		document.body.append(root)
		const button = requireValue(root.querySelector('button'))
		const input = requireValue(root.querySelector('input'))
		const confirm = createVeneerConfirm(button)
		try {
			input.focus()
			button.click()
			expect(confirm.armed).toBe(true)
			expect(document.activeElement).toBe(button)
			await userEvent.keyboard('{Escape}')
			expect(confirm.armed).toBe(false)
			expect(button.textContent).toBe('Remove')
			expect(document.activeElement).toBe(button)
		} finally {
			confirm.destroy()
			root.remove()
		}
	})

	it('reads the armed word as the accessible name of an aria-labelled host', async () => {
		const root = render('<button type="button" aria-label="Close compose">x</button>')
		document.body.append(root)
		const button = requireValue(root.querySelector('button'))
		const confirm = createVeneerConfirm(button)
		try {
			button.focus()
			await userEvent.keyboard('{Enter}')
			expect(confirm.armed).toBe(true)
			await expect.element(button).toHaveAccessibleName('Confirm')
			await userEvent.keyboard('{Escape}')
			expect(confirm.armed).toBe(false)
			await expect.element(button).toHaveAccessibleName('Close compose')
			await userEvent.keyboard('{Enter}')
			expect(confirm.armed).toBe(true)
			await expect.element(button).toHaveAccessibleName('Confirm')
			await userEvent.keyboard('{Enter}')
			expect(confirm.armed).toBe(false)
			await expect.element(button).toHaveAccessibleName('Close compose')
		} finally {
			confirm.destroy()
			root.remove()
		}
	})

	it('reads the armed word over an aria-labelledby name and restores it on disarm', async () => {
		const root = render(
			'<span id="confirm-name">Close compose</span><button type="button" aria-labelledby="confirm-name">x</button>',
		)
		document.body.append(root)
		const button = requireValue(root.querySelector('button'))
		const confirm = createVeneerConfirm(button)
		try {
			await expect.element(button).toHaveAccessibleName('Close compose')
			button.focus()
			await userEvent.keyboard('{Enter}')
			expect(confirm.armed).toBe(true)
			expect(button.hasAttribute('aria-labelledby')).toBe(false)
			await expect.element(button).toHaveAccessibleName('Confirm')
			await userEvent.keyboard('{Escape}')
			expect(confirm.armed).toBe(false)
			expect(button.getAttribute('aria-labelledby')).toBe('confirm-name')
			await expect.element(button).toHaveAccessibleName('Close compose')
		} finally {
			confirm.destroy()
			root.remove()
		}
	})

	it('holds the press back and rethrows when the when option throws', async () => {
		const root = render('<button type="button">Remove</button>')
		document.body.append(root)
		const button = requireValue(root.querySelector('button'))
		const clicks = createRecorder<readonly [Event]>()
		const errors = createRecorder<readonly [ErrorEvent]>()
		button.addEventListener('click', clicks.handler)
		const stop = recordWindowErrors(window, errors.handler)
		const confirm = createVeneerConfirm(button, {
			when: () => {
				throw new Error('when failed')
			},
		})
		try {
			await userEvent.click(button)
			expect(clicks.count).toBe(0)
			expect(confirm.armed).toBe(false)
			expect(errors.count).toBe(1)
		} finally {
			stop()
			confirm.destroy()
			root.remove()
			await parkPointer()
		}
	})

	it('has armed before the arm event moves focus', () => {
		const root = render('<input aria-label="Elsewhere"><button type="button">Remove</button>')
		document.body.append(root)
		const button = requireValue(root.querySelector('button'))
		const input = requireValue(root.querySelector('input'))
		const seen: boolean[] = []
		const confirm = createVeneerConfirm(button)
		button.addEventListener('focus', () => seen.push(confirm.armed))
		try {
			input.focus()
			button.click()
			expect(seen).toEqual([true])
		} finally {
			confirm.destroy()
			root.remove()
		}
	})

	it('holds back a real double click on an armed button whose when now declines', async () => {
		const root = render('<button type="button">Remove</button>')
		document.body.append(root)
		const button = requireValue(root.querySelector('button'))
		const clicks = createRecorder<readonly [MouseEvent]>()
		button.addEventListener('click', clicks.handler)
		root.toggleAttribute('data-gate', true)
		const confirm = createVeneerConfirm(button, { when: () => root.hasAttribute('data-gate') })
		try {
			button.click()
			expect(confirm.armed).toBe(true)
			root.toggleAttribute('data-gate', false)
			const point = readProtocolPoint(button, { x: 10, y: 10 })
			await sendProtocol('Input.dispatchMouseEvent', {
				type: 'mousePressed',
				...point,
				button: 'left',
				buttons: 1,
				clickCount: 2,
			})
			await sendProtocol('Input.dispatchMouseEvent', {
				type: 'mouseReleased',
				...point,
				button: 'left',
				buttons: 0,
				clickCount: 2,
			})
			expect(clicks.count).toBe(0)
			expect(confirm.armed).toBe(true)
		} finally {
			confirm.destroy()
			root.remove()
			await sendProtocol('Input.dispatchMouseEvent', { type: 'mouseMoved', x: -1, y: -1 })
		}
	})

	it('arms a button below the fold without scrolling', () => {
		const root = render(
			'<input aria-label="Top"><div style="height: 3000px"></div><button type="button">Remove</button>',
		)
		document.body.append(root)
		const button = requireValue(root.querySelector('button'))
		const input = requireValue(root.querySelector('input'))
		const confirm = createVeneerConfirm(button)
		try {
			window.scrollTo(0, 0)
			input.focus()
			button.click()
			expect(confirm.armed).toBe(true)
			expect(document.activeElement).toBe(button)
			expect(window.scrollY).toBe(0)
		} finally {
			confirm.destroy()
			root.remove()
		}
	})

	it('leaves nothing held when describe throws and arms on the next press', async () => {
		const root = render('<button type="button">Remove</button>')
		document.body.append(root)
		const button = requireValue(root.querySelector('button'))
		const errors = createRecorder<readonly [ErrorEvent]>()
		const stop = recordWindowErrors(window, errors.handler)
		const described = createRecorder<readonly []>()
		const confirm = createVeneerConfirm(button, {
			describe: () => {
				described.handler()
				if (described.count === 1) throw new Error('describe failed')
				return 'Confirm'
			},
		})
		try {
			await userEvent.click(button)
			expect(errors.count).toBe(1)
			expect(confirm.armed).toBe(false)
			expect(button.hasAttribute('data-vn-armed')).toBe(false)
			expect(button.hasAttribute('style')).toBe(false)
			await userEvent.click(button)
			expect(confirm.armed).toBe(true)
			expect(button.textContent).toBe(' Confirm')
		} finally {
			stop()
			confirm.destroy()
			root.remove()
			await parkPointer()
		}
	})

	it('writes only its armed marker on the button under keep, and arms, focuses, and acts as without it', async () => {
		const root = render(
			'<input aria-label="Elsewhere"><span id="keep-name">Remove record</span><button type="button" class="btn btn-danger" aria-label="Remove the Hamburg record" aria-labelledby="keep-name"><svg aria-hidden="true" width="16" height="16"></svg>Remove</button>',
		)
		document.body.append(root)
		const button = requireValue(root.querySelector('button'))
		const input = requireValue(root.querySelector('input'))
		const clicks = createRecorder<readonly [Event]>()
		const described = createRecorder<readonly []>()
		const arms = createRecorder<readonly [VeneerConfirmEventMap['arm']]>()
		const disarms = createRecorder<readonly [VeneerConfirmEventMap['disarm']]>()
		button.addEventListener('click', clicks.handler)
		const writes = new MutationObserver(() => undefined)
		const width = button.getBoundingClientRect().width
		const confirm = createVeneerConfirm(button, {
			kept: true,
			duration: 0,
			describe: () => {
				described.handler()
				return 'Confirm the removal'
			},
			on: { arm: arms.handler, disarm: disarms.handler },
		})
		writes.observe(button, {
			attributes: true,
			childList: true,
			characterData: true,
			subtree: true,
		})
		try {
			input.focus()
			button.click()
			expect([confirm.armed, clicks.count, arms.count]).toEqual([true, 0, 1])
			expect(button.getAttribute('data-vn-armed')).toBe('')
			expect(
				writes.takeRecords().map((write) => [write.type, write.attributeName, write.target]),
			).toEqual([['attributes', 'data-vn-armed', button]])
			expect(described.count).toBe(1)
			expect(document.activeElement).toBe(button)
			expect(button.getBoundingClientRect().width).toBe(width)
			await expect.element(button).toHaveAccessibleName('Remove record')
			button.click()
			expect([confirm.armed, clicks.count, disarms.count]).toEqual([false, 1, 1])
			expect(
				writes.takeRecords().map((write) => [write.type, write.attributeName, write.target]),
			).toEqual([['attributes', 'data-vn-armed', button]])
			expect(button.hasAttribute('data-vn-armed')).toBe(false)
		} finally {
			writes.disconnect()
			confirm.destroy()
			root.remove()
		}
	})

	it.each([
		{ end: 'a second press', duration: 0, keys: '{Enter}', clicks: 1 },
		{ end: 'Escape', duration: 0, keys: '{Escape}', clicks: 0 },
		{ end: 'focus leaving', duration: 0, keys: '{Tab}', clicks: 0 },
		{ end: 'its window', duration: 40, keys: '{Shift}', clicks: 0 },
	])(
		'holds the same child nodes under keep through an arming that ends by $end',
		async ({ duration, keys, clicks: expected }) => {
			const root = render(
				'<button type="button"><svg aria-hidden="true" width="16" height="16"></svg>Remove</button><input aria-label="Elsewhere">',
			)
			document.body.append(root)
			const button = requireValue(root.querySelector('button'))
			const clicks = createRecorder<readonly [Event]>()
			const arms = createRecorder<readonly [readonly ChildNode[]]>()
			const disarms = createRecorder<readonly [readonly ChildNode[]]>()
			button.addEventListener('click', clicks.handler)
			const resting = Array.from(button.childNodes)
			const confirm = createVeneerConfirm(button, {
				kept: true,
				duration,
				on: {
					arm: () => arms.handler(Array.from(button.childNodes)),
					disarm: () => disarms.handler(Array.from(button.childNodes)),
				},
			})
			try {
				button.focus()
				await userEvent.keyboard('{Enter}')
				expect(arms.count).toBe(1)
				await userEvent.keyboard(keys)
				await waitForCondition('the confirmation ends', () => disarms.count === 1)
				expect([confirm.armed, clicks.count]).toEqual([false, expected])
				for (const [nodes] of [...arms.calls, ...disarms.calls]) {
					expect(nodes).toHaveLength(resting.length)
					expect(nodes.every((node, index) => node === resting[index])).toBe(true)
				}
			} finally {
				confirm.destroy()
				root.remove()
			}
		},
	)

	it('holds the same child nodes under keep through a destroy while armed, with no event', () => {
		const root = render('<button type="button"><i></i>Remove</button>')
		const button = requireValue(root.querySelector('button'))
		const disarms = createRecorder<readonly [Event]>()
		const writes = new MutationObserver(() => undefined)
		const confirm = createVeneerConfirm(button, {
			kept: true,
			duration: 0,
			on: { disarm: disarms.handler },
		})
		writes.observe(button, { childList: true, subtree: true })
		try {
			button.click()
			expect(confirm.armed).toBe(true)
			confirm.destroy()
			expect([confirm.armed, disarms.count, writes.takeRecords().length]).toEqual([false, 0, 0])
			expect(button.outerHTML).toBe('<button type="button"><i></i>Remove</button>')
		} finally {
			writes.disconnect()
			confirm.destroy()
			root.remove()
		}
	})

	it.each([
		{ name: 'the default', markup: '', factory: {}, text: ' Confirm' },
		{ name: 'a factory option', markup: '', factory: { kept: true }, text: 'Remove' },
		{
			name: 'a factory option over the default registry',
			markup: '',
			factory: { ...engines.VENEER_CONFIRM_DEFAULTS, kept: true },
			text: 'Remove',
		},
		{
			name: 'the markup under a factory',
			markup: ' data-vn-confirm-kept',
			factory: {},
			text: 'Remove',
		},
		{
			name: 'the markup presence whatever its value',
			markup: ' data-vn-confirm-kept="false"',
			factory: {},
			text: 'Remove',
		},
		{
			name: 'a factory option over the markup',
			markup: ' data-vn-confirm-kept',
			factory: { kept: false },
			text: ' Confirm',
		},
		{
			name: 'a factory rebuild without the plugin option',
			plugin: { kept: true },
			markup: '',
			factory: { duration: 0 },
			text: ' Confirm',
		},
		{
			name: 'a plugin option',
			plugin: { kept: true },
			markup: '',
			factory: undefined,
			text: 'Remove',
		},
		{
			name: 'the markup over a plugin option',
			plugin: { kept: false },
			markup: ' data-vn-confirm-kept',
			factory: undefined,
			text: 'Remove',
		},
	])('resolves kept from $name', ({ plugin, markup, factory, text }) => {
		const root = render(`<button type="button" data-vn-confirm${markup}>Remove</button>`)
		document.body.append(root)
		const button = requireValue(root.querySelector('button'))
		const scope = engines.createVeneer(root, {
			plugins: plugin === undefined ? [] : [createVeneerConfirmPlugin(plugin)],
		})
		const confirm = createVeneerConfirm(button, factory)
		try {
			button.click()
			expect(confirm.armed).toBe(true)
			expect(button.textContent).toBe(text)
			confirm.destroy()
			expect(button.textContent).toBe('Remove')
		} finally {
			confirm.destroy()
			scope.destroy()
			root.remove()
		}
	})

	it('refuses a host that is not a native button', () => {
		const host = document.createElement('div')
		const caught = captureError(() =>
			createVeneerConfirmPlugin().create(host, new VeneerRegistry(document)),
		)
		expect(isVeneerError(caught) && caught.code).toBe('CONFIRM_BUTTON')
		expect(
			new VeneerRegistry(document).component(createVeneerConfirmPlugin(), host),
		).toBeUndefined()
	})

	it.each(lifecycle.CONSTRUCTION_CLEANUP_CASES)(
		'rolls back confirm hook getters and preserves the original error: cleanup=%s',
		(throwing) => {
			const host = document.createElement('button')
			try {
				const result = lifecycle.exerciseConstructionRollback(
					host,
					engines.createVeneerConfirmPlugin(),
					(context, failure) =>
						new engines.VeneerConfirm(host, context, {
							on: {
								get arm() {
									if (failure) throw failure
									return () => undefined
								},
							},
						}),
					throwing,
				)
				expect(result).toEqual({
					original: true,
					destroyed: [true],
					released: [[true]],
					retained: undefined,
					restored: true,
					recovered: true,
				})
			} finally {
				host.remove()
			}
		},
	)

	it('paints and restores kept button variants as confirm.md rules', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('confirm', confirmMatrix),
			(row) => row.section === 'Kept paint',
		)
		const subjects = [
			{ kept: 'off', variant: 'body', edited: false, ending: 'escape' },
			{ kept: 'option', variant: 'danger', edited: false, ending: 'escape' },
			{ kept: 'markup', variant: 'bare', edited: false, ending: 'press' },
			{ kept: 'option', variant: 'fill', edited: false, ending: 'press' },
			{ kept: 'markup', variant: 'outline', edited: false, ending: 'elapse' },
			{ kept: 'option', variant: 'body', edited: false, ending: 'leave' },
			{ kept: 'markup', variant: 'link', edited: false, ending: 'escape' },
			{ kept: 'option', variant: 'outline-danger', edited: false, ending: 'destroy' },
			{ kept: 'option', variant: 'plain', edited: false, ending: 'escape' },
			{ kept: 'markup', variant: 'unknown', edited: false, ending: 'press' },
			{ kept: 'option', variant: 'fill', edited: true, ending: 'escape' },
			{ kept: 'markup', variant: 'link', edited: true, ending: 'press' },
			{ kept: 'option', variant: 'plain', edited: true, ending: 'leave' },
			{ kept: 'markup', variant: 'unknown', edited: true, ending: 'destroy' },
		]
		const cases: MatrixCase[] = []
		for (const subject of subjects)
			cases.push({ subject, observed: await driveConfirmPaint(subject) })
		expect(scanMatrixIdle(matrix, subjects)).toStrictEqual([])
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
		expect(
			scanMatrixCases(
				replaceMatrixOutcome(matrix, 'confirm-32', 'armed-paint', 'untouched'),
				cases,
			),
		).not.toStrictEqual([])
	})

	it('writes and restores kept output sentences and tones as confirm.md rules', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('confirm', confirmMatrix),
			(row) => row.section === 'Kept output',
		)
		const subjects = [
			{
				kept: 'off',
				output: 'one',
				toned: 'ancestor',
				wording: 'sentence',
				written: false,
				ending: 'escape',
			},
			{
				kept: 'option',
				output: 'absent',
				toned: 'off',
				wording: 'sentence',
				written: false,
				ending: 'escape',
			},
			{
				kept: 'option',
				output: 'one',
				toned: 'ancestor',
				wording: 'absent',
				written: false,
				ending: 'escape',
			},
			{
				kept: 'markup',
				output: 'several',
				toned: 'self',
				wording: 'empty',
				written: false,
				ending: 'press',
			},
			{
				kept: 'option',
				output: 'shared-click',
				toned: 'ancestor',
				wording: 'throws',
				written: false,
				ending: 'leave',
			},
			{
				kept: 'option',
				output: 'one',
				toned: 'off',
				wording: 'sentence',
				written: false,
				ending: 'press',
			},
			{
				kept: 'markup',
				output: 'several',
				toned: 'off',
				wording: 'sentence',
				written: false,
				ending: 'elapse',
			},
			{
				kept: 'option',
				output: 'shared-click',
				toned: 'off',
				wording: 'sentence',
				written: false,
				ending: 'escape',
			},
			{
				kept: 'markup',
				output: 'one',
				toned: 'off',
				wording: 'sentence',
				written: true,
				ending: 'leave',
			},
			{
				kept: 'option',
				output: 'one',
				toned: 'ancestor',
				wording: 'sentence',
				written: false,
				ending: 'press',
			},
			{
				kept: 'markup',
				output: 'several',
				toned: 'self',
				wording: 'sentence',
				written: false,
				ending: 'destroy',
			},
			{
				kept: 'option',
				output: 'shared-click',
				toned: 'ancestor',
				wording: 'sentence',
				written: false,
				ending: 'escape',
			},
			{
				kept: 'option',
				output: 'one',
				toned: 'ancestor',
				wording: 'sentence',
				written: true,
				ending: 'press',
			},
			{
				kept: 'markup',
				output: 'several',
				toned: 'self',
				wording: 'sentence',
				written: true,
				ending: 'escape',
			},
		]
		const cases: MatrixCase[] = []
		for (const subject of subjects)
			cases.push({ subject, observed: await driveConfirmOutput(subject) })
		expect(scanMatrixIdle(matrix, subjects)).toStrictEqual([])
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
		expect(
			scanMatrixCases(replaceMatrixOutcome(matrix, 'confirm-41', 'tone-armed', 'untouched'), cases),
		).not.toStrictEqual([])
	})

	it('guards modal and offcanvas closes as confirm.md rules', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('confirm', confirmMatrix),
			(row) => row.section === 'Guarded close',
		)
		const subjects = [
			{
				guarded: 'option',
				surface: 'nested-modal',
				route: 'hide',
				host: 'resting',
				verdict: 'accepts',
			},
			{
				guarded: 'option',
				surface: 'nested-modal',
				route: 'hide',
				host: 'armed',
				verdict: 'accepts',
			},
			{
				guarded: 'option',
				surface: 'nested-modal',
				route: 'hide',
				host: 'destroyed',
				verdict: 'accepts',
			},
			{
				guarded: 'option',
				surface: 'responsive-inline',
				route: 'resize',
				host: 'resting',
				verdict: 'accepts',
			},
			{
				guarded: 'option',
				surface: 'responsive-inline',
				route: 'resize',
				host: 'destroyed',
				verdict: 'accepts',
			},
			{
				guarded: 'option',
				surface: 'modal',
				route: 'static-backdrop',
				host: 'resting',
				verdict: 'accepts',
			},
			{
				guarded: 'option',
				surface: 'offcanvas',
				route: 'static-backdrop',
				host: 'armed',
				verdict: 'accepts',
			},
			{
				guarded: 'option',
				surface: 'modal',
				route: 'static-backdrop',
				host: 'destroyed',
				verdict: 'accepts',
			},
			{ guarded: 'off', surface: 'modal', route: 'escape', host: 'resting', verdict: 'accepts' },
			{
				guarded: 'off',
				surface: 'offcanvas',
				route: 'backdrop',
				host: 'armed',
				verdict: 'accepts',
			},
			{ guarded: 'option', surface: 'modal', route: 'escape', host: 'armed', verdict: 'accepts' },
			{ guarded: 'option', surface: 'modal', route: 'hide', host: 'destroyed', verdict: 'accepts' },
			{ guarded: 'option', surface: 'modal', route: 'hide', host: 'disabled', verdict: 'accepts' },
			{ guarded: 'option', surface: 'modal', route: 'escape', host: 'inert', verdict: 'accepts' },
			{ guarded: 'off', surface: 'modal', route: 'hide', host: 'inert', verdict: 'accepts' },
			{
				guarded: 'option',
				surface: 'modal',
				route: 'static-backdrop',
				host: 'inert',
				verdict: 'accepts',
			},
			{
				guarded: 'option',
				surface: 'nested-modal',
				route: 'hide',
				host: 'inert',
				verdict: 'accepts',
			},
			{
				guarded: 'option',
				surface: 'responsive-inline',
				route: 'resize',
				host: 'inert',
				verdict: 'accepts',
			},
			{
				guarded: 'markup',
				surface: 'offcanvas',
				route: 'other',
				host: 'hidden',
				verdict: 'accepts',
			},
			{ guarded: 'option', surface: 'modal', route: 'escape', host: 'resting', verdict: 'accepts' },
			{
				guarded: 'markup',
				surface: 'offcanvas',
				route: 'backdrop',
				host: 'resting',
				verdict: 'accepts',
			},
			{
				guarded: 'option',
				surface: 'responsive-drawer',
				route: 'hide',
				host: 'resting',
				verdict: 'accepts',
			},
			...buildMatrixSubjects({
				guarded: ['option', 'markup'],
				surface: ['modal', 'offcanvas'],
				route: ['escape', 'backdrop', 'other', 'hide'],
				host: ['resting'],
				verdict: ['accepts'],
			}),
			{ guarded: 'option', surface: 'modal', route: 'other', host: 'resting', verdict: 'declines' },
			{ guarded: 'option', surface: 'modal', route: 'hide', host: 'resting', verdict: 'throws' },
			{ guarded: 'option', surface: 'modal', route: 'backdrop', host: 'armed', verdict: 'accepts' },
			{ guarded: 'markup', surface: 'modal', route: 'other', host: 'armed', verdict: 'throws' },
			{ guarded: 'option', surface: 'modal', route: 'hide', host: 'armed', verdict: 'declines' },
		]
		const cases: MatrixCase[] = []
		for (const subject of subjects)
			cases.push({ subject, observed: await driveConfirmGuard(subject) })
		expect(scanMatrixIdle(matrix, subjects)).toStrictEqual([])
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
		expect(
			scanMatrixCases(replaceMatrixOutcome(matrix, 'confirm-56', 'closes', 'yes'), cases),
		).not.toStrictEqual([])
	})

	it('passes armed host presses and holds resting or double clicks as confirm.md rules', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('confirm', confirmMatrix),
			(row) => row.section === 'Guarded host press',
		)
		const subjects = [
			{
				from: 'resting',
				surface: 'modal',
				'press-kind': 'click',
				peers: 'one',
				verdict: 'accepts',
			},
			{
				from: 'resting',
				surface: 'modal',
				'press-kind': 'script',
				peers: 'two',
				verdict: 'declines',
			},
			{ from: 'resting', surface: 'modal', 'press-kind': 'enter', peers: 'one', verdict: 'throws' },
			{ from: 'armed', surface: 'modal', 'press-kind': 'click', peers: 'one', verdict: 'accepts' },
			{ from: 'armed', surface: 'modal', 'press-kind': 'script', peers: 'two', verdict: 'accepts' },
			{ from: 'armed', surface: 'modal', 'press-kind': 'enter', peers: 'one', verdict: 'declines' },
			{ from: 'armed', surface: 'modal', 'press-kind': 'space', peers: 'two', verdict: 'throws' },
			{ from: 'armed', surface: 'modal', 'press-kind': 'run', peers: 'one', verdict: 'accepts' },
			...buildMatrixSubjects({
				from: ['resting', 'armed'],
				surface: ['offcanvas'],
				'press-kind': ['click', 'script', 'enter', 'space', 'run'],
				peers: ['one'],
				verdict: ['accepts'],
			}),
		]
		const cases: MatrixCase[] = []
		for (const subject of subjects)
			cases.push({ subject, observed: await driveConfirmPress(subject) })
		expect(scanMatrixIdle(matrix, subjects)).toStrictEqual([])
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
		expect(
			scanMatrixCases(replaceMatrixOutcome(matrix, 'confirm-64', 'press-closes', 'no'), cases),
		).not.toStrictEqual([])
	})

	it('trades btn-link and Bootstrap variants for btn-danger, keeps an unknown page class beside btn-danger, and leaves btn-danger or non-btn hosts untouched', () => {
		const root = render(`
			<div>
				<button id="v-primary" type="button" class="btn btn-primary">Primary</button>
				<button id="v-outline" type="button" class="btn btn-outline-danger">Outline</button>
				<button id="v-body" type="button" class="btn btn-body">Body</button>
				<button id="v-link" type="button" class="btn btn-link">Link</button>
				<button id="v-plain" type="button" class="btn">Plain</button>
				<button id="v-custom" type="button" class="btn btn-custom">Custom</button>
				<button id="v-danger" type="button" class="btn btn-danger">Danger</button>
				<button id="v-bare" type="button" class="btn-body">Bare</button>
			</div>
		`)
		document.body.append(root)
		const specs = [
			{ id: '#v-primary', armed: 'btn btn-danger', rest: 'btn btn-primary' },
			{ id: '#v-outline', armed: 'btn btn-danger', rest: 'btn btn-outline-danger' },
			{ id: '#v-body', armed: 'btn btn-danger', rest: 'btn btn-body' },
			{ id: '#v-link', armed: 'btn btn-danger', rest: 'btn btn-link' },
			{ id: '#v-plain', armed: 'btn btn-danger', rest: 'btn' },
			{ id: '#v-custom', armed: 'btn btn-custom btn-danger', rest: 'btn btn-custom' },
			{ id: '#v-danger', armed: 'btn btn-danger', rest: 'btn btn-danger' },
			{ id: '#v-bare', armed: 'btn-body', rest: 'btn-body' },
		]
		const confirms = specs.map(({ id }) =>
			createVeneerConfirm(requireValue(root.querySelector<HTMLButtonElement>(id)), {
				kept: true,
				duration: 0,
			}),
		)
		try {
			for (const { id, armed, rest } of specs) {
				const button = requireValue(root.querySelector<HTMLButtonElement>(id))
				button.click()
				expect(button.className).toBe(armed)
				button.dispatchEvent(createKeyboardEvent('keydown', { key: 'Escape' }))
				expect(button.className).toBe(rest)
			}
		} finally {
			for (const confirm of confirms) confirm.destroy()
			root.remove()
		}
	})

	it('restores kept class, output text, and tone before disarm and before the confirming click handler runs', () => {
		const root = render(`
			<div data-vn-tone="secondary">
				<button id="order-button" type="button" class="btn btn-body" aria-label="Reset the order" data-vn-confirm-kept>Reset</button>
				<output for="order-button">Ready.</output>
				<output for="other-button">Other.</output>
			</div>
		`)
		document.body.append(root)
		const strip = requireValue(root.querySelector<HTMLElement>('[data-vn-tone]'))
		const button = requireValue(root.querySelector<HTMLButtonElement>('#order-button'))
		const [first, other] = Array.from(root.querySelectorAll('output'))
		const output = requireValue(first)
		const log: string[] = []
		button.addEventListener('click', () => {
			log.push(`click:${button.className}|${output.textContent}|${strip.dataset.vnTone ?? ''}`)
			output.textContent = 'Reset complete.'
			strip.dataset.vnTone = 'success'
		})
		const confirm = createVeneerConfirm(button, {
			duration: 0,
			describe: () => 'Press Reset again to clear everything.',
			on: {
				disarm: () => {
					log.push(`disarm:${button.className}|${output.textContent}|${strip.dataset.vnTone ?? ''}`)
				},
			},
		})
		try {
			button.click()
			expect([button.className, output.textContent, strip.dataset.vnTone]).toStrictEqual([
				'btn btn-danger',
				'Press Reset again to clear everything.',
				'warning',
			])
			expect([button.textContent, button.getAttribute('aria-label')]).toStrictEqual([
				'Reset',
				'Reset the order',
			])
			expect(requireValue(other).textContent).toBe('Other.')
			button.dispatchEvent(createKeyboardEvent('keydown', { key: 'Escape' }))
			expect(log.splice(0)).toStrictEqual(['disarm:btn btn-body|Ready.|secondary'])
			button.click()
			button.click()
			expect(log).toStrictEqual([
				'disarm:btn btn-body|Ready.|secondary',
				'click:btn btn-body|Ready.|secondary',
			])
			expect([button.className, output.textContent, strip.dataset.vnTone]).toStrictEqual([
				'btn btn-body',
				'Reset complete.',
				'success',
			])
		} finally {
			confirm.destroy()
			root.remove()
		}
	})

	it('turns the tone of each output to warning while armed, or else that of its nearest ancestor alone', () => {
		const root = render(`
			<button id="tone-button" type="button" class="btn btn-body">Reset</button>
			<div data-vn-tone="secondary"><output for="tone-button" data-vn-tone="info">Own.</output></div>
			<div data-vn-tone="success"><p data-vn-tone="primary"><output for="tone-button">Near.</output></p></div>
		`)
		const button = requireValue(root.querySelector('button'))
		const tones = Array.from(root.querySelectorAll('[data-vn-tone]'))
		const confirm = createVeneerConfirm(button, {
			kept: true,
			duration: 0,
			describe: () => 'Press Reset again.',
		})
		try {
			button.click()
			expect(tones.map((each) => each.getAttribute('data-vn-tone'))).toStrictEqual([
				'secondary',
				'warning',
				'success',
				'warning',
			])
			button.click()
			expect(tones.map((each) => each.getAttribute('data-vn-tone'))).toStrictEqual([
				'secondary',
				'info',
				'success',
				'primary',
			])
		} finally {
			confirm.destroy()
			root.remove()
		}
	})

	it('preserves the pre-first resting text and tone across two kept hosts sharing one output when the second arms by button.click()', () => {
		const root = render(`
			<div data-vn-tone="secondary">
				<button id="shared-a" type="button" class="btn btn-body">Delete</button>
				<button id="shared-b" type="button" class="btn btn-outline-secondary">Archive</button>
				<output for="shared-a shared-b">Idle line.</output>
			</div>
		`)
		document.body.append(root)
		const strip = requireValue(root.querySelector<HTMLElement>('[data-vn-tone]'))
		const first = requireValue(root.querySelector<HTMLButtonElement>('#shared-a'))
		const second = requireValue(root.querySelector<HTMLButtonElement>('#shared-b'))
		const output = requireValue(root.querySelector<HTMLOutputElement>('output'))
		const firstConfirm = createVeneerConfirm(first, {
			kept: true,
			duration: 0,
			describe: () => 'Press Delete again.',
		})
		const secondConfirm = createVeneerConfirm(second, {
			kept: true,
			duration: 0,
			describe: () => 'Press Archive again.',
		})
		try {
			first.click()
			expect([firstConfirm.armed, output.textContent, strip.dataset.vnTone]).toStrictEqual([
				true,
				'Press Delete again.',
				'warning',
			])
			second.click()
			expect([
				firstConfirm.armed,
				secondConfirm.armed,
				output.textContent,
				strip.dataset.vnTone,
			]).toStrictEqual([false, true, 'Press Archive again.', 'warning'])
			second.dispatchEvent(createKeyboardEvent('keydown', { key: 'Escape' }))
			expect([secondConfirm.armed, output.textContent, strip.dataset.vnTone]).toStrictEqual([
				false,
				'Idle line.',
				'secondary',
			])
			first.click()
			output.textContent = 'Page note.'
			second.click()
			second.dispatchEvent(createKeyboardEvent('keydown', { key: 'Escape' }))
			expect(output.textContent).toBe('Page note.')
		} finally {
			firstConfirm.destroy()
			secondConfirm.destroy()
			root.remove()
		}
	})

	it('distinguishes an armed press of its own guarded host from every other close route for real clicks, button.click(), Enter, Space, and double clicks', async () => {
		const root = render(`
			<div id="u1-modal" class="modal" tabindex="-1">
				<div class="modal-dialog">
					<div class="modal-content">
						<button id="u1-x" type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
						<input id="u1-input" aria-label="Draft">
						<button id="u1-cancel" type="button" class="btn btn-body" data-bs-dismiss="modal" data-vn-confirm-kept data-vn-confirm-guarded>Cancel</button>
					</div>
				</div>
			</div>
		`)
		document.body.append(root)
		const scope = createVeneer(root, { plugins: createBootstrapPlugins() })
		const modalElement = requireValue(root.querySelector<HTMLElement>('#u1-modal'))
		const headerClose = requireValue(root.querySelector<HTMLButtonElement>('#u1-x'))
		const input = requireValue(root.querySelector<HTMLInputElement>('#u1-input'))
		const cancel = requireValue(root.querySelector<HTMLButtonElement>('#u1-cancel'))
		const modal = createBootstrapModal(modalElement, { focus: false })
		const arms = createRecorder<readonly [Event]>()
		const confirm = createVeneerConfirm(cancel, { duration: 0, on: { arm: arms.handler } })
		try {
			modal.show()
			await waitForCondition('u1 modal opens', () => modal.phase === 'shown')
			cancel.click()
			expect([modal.isShown(), confirm.armed, arms.count]).toStrictEqual([true, true, 1])
			cancel.dispatchEvent(createKeyboardEvent('keydown', { key: 'Escape' }))
			expect([modal.isShown(), confirm.armed]).toStrictEqual([true, false])
			input.focus()
			input.dispatchEvent(createKeyboardEvent('keydown', { key: 'Escape' }))
			expect([modal.isShown(), confirm.armed, document.activeElement === cancel]).toStrictEqual([
				true,
				true,
				true,
			])
			expect(arms.count).toBe(2)
			cancel.dispatchEvent(
				new PointerEvent('click', { bubbles: true, cancelable: true, composed: true, detail: 2 }),
			)
			expect([modal.isShown(), confirm.armed]).toStrictEqual([true, true])
			headerClose.click()
			expect([modal.isShown(), confirm.armed]).toStrictEqual([true, true])
			modalElement.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
			modalElement.dispatchEvent(new MouseEvent('click', { bubbles: true }))
			expect([modal.isShown(), confirm.armed]).toStrictEqual([true, true])
			modal.hide()
			expect([modal.isShown(), confirm.armed]).toStrictEqual([true, true])
			await userEvent.click(cancel)
			await waitForCondition('u1 modal closes on real click', () => modal.phase === 'hidden')
			expect([modal.isShown(), confirm.armed]).toStrictEqual([false, false])

			modal.show()
			await waitForCondition('u1 modal reopens for script click', () => modal.phase === 'shown')
			modal.hide()
			expect(confirm.armed).toBe(true)
			cancel.click()
			await waitForCondition('u1 modal closes on button.click()', () => modal.phase === 'hidden')
			expect(modal.isShown()).toBe(false)

			modal.show()
			await waitForCondition('u1 modal reopens for Enter', () => modal.phase === 'shown')
			modal.hide()
			await userEvent.keyboard('{Enter}')
			await waitForCondition('u1 modal closes on Enter', () => modal.phase === 'hidden')
			expect(modal.isShown()).toBe(false)

			modal.show()
			await waitForCondition('u1 modal reopens for Space', () => modal.phase === 'shown')
			modal.hide()
			await userEvent.keyboard(' ')
			await waitForCondition('u1 modal closes on Space', () => modal.phase === 'hidden')
			expect(modal.isShown()).toBe(false)
		} finally {
			confirm.destroy()
			modal.dispose()
			scope.destroy()
			root.remove()
			await parkPointer()
		}
	})

	it('ignores a nested modal hide, a responsive offcanvas resize past its breakpoint, and a static backdrop', async () => {
		const initialWidth = innerWidth
		const adopted = adoptSheet(bootstrapSheet)
		const root = render(`
			<div id="u3-outer" class="modal" tabindex="-1">
				<div class="modal-dialog"><div class="modal-content">
					<button id="u3-outer-cancel" type="button" class="btn btn-body" data-bs-dismiss="modal" data-vn-confirm-kept data-vn-confirm-guarded>Close</button>
					<div id="u3-inner" class="modal" tabindex="-1">
						<div class="modal-dialog"><div class="modal-content">
							<button type="button" data-bs-dismiss="modal">Inner</button>
						</div></div>
					</div>
				</div></div>
			</div>
			<div id="u3-drawer" class="offcanvas-lg offcanvas-start" tabindex="-1">
				<button id="u3-drawer-close" type="button" class="btn btn-body" data-bs-dismiss="offcanvas" data-bs-target="#u3-drawer" data-vn-confirm-kept data-vn-confirm-guarded>Close</button>
			</div>
			<div id="u3-static" class="modal" tabindex="-1">
				<div class="modal-dialog"><div class="modal-content">
					<input id="u3-static-input" aria-label="Note">
					<button id="u3-static-close" type="button" class="btn btn-body" data-bs-dismiss="modal" data-vn-confirm-kept data-vn-confirm-guarded>Close</button>
				</div></div>
			</div>
		`)
		document.body.append(root)
		const outerElement = requireValue(root.querySelector<HTMLElement>('#u3-outer'))
		const innerElement = requireValue(root.querySelector<HTMLElement>('#u3-inner'))
		const drawerElement = requireValue(root.querySelector<HTMLElement>('#u3-drawer'))
		const staticElement = requireValue(root.querySelector<HTMLElement>('#u3-static'))
		const outerButton = requireValue(root.querySelector<HTMLButtonElement>('#u3-outer-cancel'))
		const drawerButton = requireValue(root.querySelector<HTMLButtonElement>('#u3-drawer-close'))
		const staticButton = requireValue(root.querySelector<HTMLButtonElement>('#u3-static-close'))
		const staticInput = requireValue(root.querySelector<HTMLInputElement>('#u3-static-input'))
		const outer = createBootstrapModal(outerElement, { focus: false })
		const inner = createBootstrapModal(innerElement, { focus: false })
		const drawer = createBootstrapOffcanvas(drawerElement, { scroll: true })
		const staticModal = createBootstrapModal(staticElement, { backdrop: 'static', focus: false })
		const outerConfirm = createVeneerConfirm(outerButton, { duration: 0 })
		const drawerConfirm = createVeneerConfirm(drawerButton, { duration: 0 })
		const staticConfirm = createVeneerConfirm(staticButton, { duration: 0 })
		const prevented = createRecorder<readonly [Event]>()
		staticElement.addEventListener(BOOTSTRAP_MODAL_EVENTS.hidePrevented, prevented.handler)
		try {
			outer.show()
			await waitForCondition('outer modal opens', () => outer.phase === 'shown')
			inner.show()
			await waitForCondition('inner modal opens', () => inner.phase === 'shown')
			inner.hide()
			await waitForCondition('inner modal hides', () => inner.phase === 'hidden')
			expect([inner.isShown(), outer.isShown(), outerConfirm.armed]).toStrictEqual([
				false,
				true,
				false,
			])

			await resizeWindow(800)
			drawer.show()
			await waitForCondition('responsive offcanvas opens', () => drawer.phase === 'shown')
			drawer.hide()
			expect([drawer.isShown(), drawerConfirm.armed]).toStrictEqual([true, true])
			drawerButton.dispatchEvent(createKeyboardEvent('keydown', { key: 'Escape' }))
			expect(drawerConfirm.armed).toBe(false)
			await resizeWindow(1200)
			window.dispatchEvent(new Event('resize'))
			await waitForCondition(
				'responsive offcanvas clears above lg',
				() => drawer.phase === 'hidden',
			)
			expect([drawer.isShown(), drawerConfirm.armed]).toStrictEqual([false, false])

			staticModal.show()
			await waitForCondition('static modal opens', () => staticModal.phase === 'shown')
			staticElement.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
			staticElement.dispatchEvent(new MouseEvent('click', { bubbles: true }))
			expect([prevented.count, staticModal.isShown(), staticConfirm.armed]).toStrictEqual([
				1,
				true,
				false,
			])
			staticInput.focus()
			staticInput.dispatchEvent(createKeyboardEvent('keydown', { key: 'Escape' }))
			expect([staticModal.isShown(), staticConfirm.armed]).toStrictEqual([true, true])
		} finally {
			staticElement.removeEventListener(BOOTSTRAP_MODAL_EVENTS.hidePrevented, prevented.handler)
			outerConfirm.destroy()
			drawerConfirm.destroy()
			staticConfirm.destroy()
			outer.dispose()
			inner.dispose()
			drawer.dispose()
			staticModal.dispose()
			root.remove()
			adopted.release()
			await resizeWindow(initialWidth)
		}
	})

	it('never holds a person in a guarded surface when the host is disabled, aria-disabled, inside a disabled fieldset, inert, or hidden', async () => {
		const variants = [
			'<button type="button" class="btn btn-body" data-vn-confirm-kept data-vn-confirm-guarded>Close</button>',
			'<button type="button" class="btn btn-body" data-bs-dismiss="modal" data-vn-confirm-kept data-vn-confirm-guarded disabled>Close</button>',
			'<button type="button" class="btn btn-body" data-bs-dismiss="modal" data-vn-confirm-kept data-vn-confirm-guarded aria-disabled="true">Close</button>',
			'<button type="button" class="btn btn-body disabled" data-bs-dismiss="modal" data-vn-confirm-kept data-vn-confirm-guarded>Close</button>',
			'<fieldset disabled><button type="button" class="btn btn-body" data-bs-dismiss="modal" data-vn-confirm-kept data-vn-confirm-guarded>Close</button></fieldset>',
			'<button type="button" class="btn btn-body" data-bs-dismiss="modal" data-vn-confirm-kept data-vn-confirm-guarded inert>Close</button>',
			'<button type="button" class="btn btn-body" data-bs-dismiss="modal" data-vn-confirm-kept data-vn-confirm-guarded hidden>Close</button>',
			'<button type="button" class="btn btn-body" data-bs-dismiss="modal" data-vn-confirm-kept data-vn-confirm-guarded style="display: none">Close</button>',
		]
		for (const inner of variants) {
			const root = render(
				`<div class="modal" tabindex="-1"><div class="modal-dialog"><div class="modal-content">${inner}</div></div></div>`,
			)
			document.body.append(root)
			const modalElement = requireValue(root.querySelector<HTMLElement>('.modal'))
			const button = requireValue(root.querySelector<HTMLButtonElement>('button'))
			const modal = createBootstrapModal(modalElement, { focus: false })
			const confirm = createVeneerConfirm(button, { duration: 0 })
			try {
				modal.show()
				await waitForCondition('disabled-check modal opens', () => modal.phase === 'shown')
				modal.hide()
				await waitForCondition('disabled-check modal closes', () => modal.phase === 'hidden')
				expect([modal.isShown(), confirm.armed]).toStrictEqual([false, false])
			} finally {
				confirm.destroy()
				modal.dispose()
				root.remove()
			}
		}
	})

	it('closes a guarded surface with two guarded hosts on the armed press of either without arming the other', async () => {
		const root = render(`
			<div id="two-modal" class="modal" tabindex="-1">
				<div class="modal-dialog"><div class="modal-content">
					<button id="two-a" type="button" class="btn btn-body" data-bs-dismiss="modal" data-vn-confirm-kept data-vn-confirm-guarded>Cancel</button>
					<button id="two-b" type="button" class="btn btn-body" data-bs-dismiss="modal" data-vn-confirm-kept data-vn-confirm-guarded>Discard</button>
				</div></div>
			</div>
		`)
		document.body.append(root)
		const scope = createVeneer(root, { plugins: createBootstrapPlugins() })
		const modalElement = requireValue(root.querySelector<HTMLElement>('#two-modal'))
		const first = requireValue(root.querySelector<HTMLButtonElement>('#two-a'))
		const second = requireValue(root.querySelector<HTMLButtonElement>('#two-b'))
		const modal = createBootstrapModal(modalElement, { focus: false })
		const firstConfirm = createVeneerConfirm(first, { duration: 0 })
		const secondConfirm = createVeneerConfirm(second, { duration: 0 })
		try {
			modal.show()
			await waitForCondition('two-host modal opens', () => modal.phase === 'shown')
			modal.hide()
			expect([modal.isShown(), firstConfirm.armed, secondConfirm.armed]).toStrictEqual([
				true,
				true,
				false,
			])
			first.click()
			await waitForCondition('two-host modal closes on armed press', () => modal.phase === 'hidden')
			expect([modal.isShown(), firstConfirm.armed, secondConfirm.armed]).toStrictEqual([
				false,
				false,
				false,
			])
		} finally {
			firstConfirm.destroy()
			secondConfirm.destroy()
			modal.dispose()
			scope.destroy()
			root.remove()
		}
	})

	it('restores kept class, output, tone, and surface guard on destroy while armed without firing disarm', async () => {
		const root = render(`
			<div id="destroy-modal" class="modal" tabindex="-1">
				<div class="modal-dialog"><div class="modal-content" data-vn-tone="secondary">
					<button id="destroy-button" type="button" class="btn btn-body" data-bs-dismiss="modal" data-vn-confirm-kept data-vn-confirm-guarded>Close</button>
					<output for="destroy-button">Saved.</output>
				</div></div>
			</div>
			<button id="destroy-plain" type="button" class="btn btn-body" aria-label="Delete the file">Delete</button>
		`)
		document.body.append(root)
		const modalElement = requireValue(root.querySelector<HTMLElement>('#destroy-modal'))
		const strip = requireValue(root.querySelector<HTMLElement>('[data-vn-tone]'))
		const button = requireValue(root.querySelector<HTMLButtonElement>('#destroy-button'))
		const output = requireValue(root.querySelector<HTMLOutputElement>('output'))
		const modal = createBootstrapModal(modalElement, { focus: false })
		const disarms = createRecorder<readonly [Event]>()
		const confirm = createVeneerConfirm(button, {
			duration: 0,
			describe: () => 'Press Close again.',
			on: { disarm: disarms.handler },
		})
		const plain = requireValue(root.querySelector<HTMLButtonElement>('#destroy-plain'))
		const authored = plain.outerHTML
		const swapped = createVeneerConfirm(plain, { duration: 0, on: { disarm: disarms.handler } })
		try {
			plain.click()
			expect([plain.textContent, plain.getAttribute('aria-label')]).toStrictEqual([
				' Confirm',
				'Confirm',
			])
			swapped.destroy()
			expect(plain.outerHTML).toBe(authored)
			modal.show()
			await waitForCondition('destroy-check modal opens', () => modal.phase === 'shown')
			modal.hide()
			expect([button.className, output.textContent, strip.dataset.vnTone]).toStrictEqual([
				'btn btn-danger',
				'Press Close again.',
				'warning',
			])
			confirm.destroy()
			expect([
				disarms.count,
				button.className,
				output.textContent,
				strip.dataset.vnTone,
				button.hasAttribute('data-vn-armed'),
			]).toStrictEqual([0, 'btn btn-body', 'Saved.', 'secondary', false])
			modal.hide()
			await waitForCondition(
				'destroy-check modal closes after teardown',
				() => modal.phase === 'hidden',
			)
			expect(modal.isShown()).toBe(false)
		} finally {
			swapped.destroy()
			confirm.destroy()
			modal.dispose()
			root.remove()
		}
	})

	it.each([
		{ name: 'the default', markup: '', factory: {}, guards: false },
		{ name: 'a factory option', markup: '', factory: { guarded: true }, guards: true },
		{
			name: 'the markup under a factory',
			markup: ' data-vn-confirm-guarded',
			factory: {},
			guards: true,
		},
		{
			name: 'the markup presence whatever its value',
			markup: ' data-vn-confirm-guarded="false"',
			factory: {},
			guards: true,
		},
		{
			name: 'a factory option over the markup',
			markup: ' data-vn-confirm-guarded',
			factory: { guarded: false },
			guards: false,
		},
		{
			name: 'a plugin option',
			plugin: { guarded: true },
			markup: '',
			factory: undefined,
			guards: true,
		},
	])('resolves guarded from $name', async ({ plugin, markup, factory, guards }) => {
		const root = render(`
			<div class="modal" tabindex="-1"><div class="modal-dialog"><div class="modal-content">
				<button type="button" class="btn btn-body" data-bs-dismiss="modal" data-vn-confirm${markup}>Close</button>
			</div></div></div>
		`)
		document.body.append(root)
		const modalElement = requireValue(root.querySelector<HTMLElement>('.modal'))
		const button = requireValue(root.querySelector<HTMLButtonElement>('button'))
		const scope = engines.createVeneer(root, {
			plugins: plugin === undefined ? [] : [createVeneerConfirmPlugin(plugin)],
		})
		const confirm = createVeneerConfirm(button, factory)
		const modal = createBootstrapModal(modalElement, { focus: false })
		try {
			modal.show()
			await waitForCondition('option-resolution modal opens', () => modal.phase === 'shown')
			modal.hide()
			expect(modal.isShown()).toBe(guards)
			expect(confirm.armed).toBe(guards)
		} finally {
			confirm.destroy()
			modal.dispose()
			scope.destroy()
			root.remove()
		}
	})

	it('restores kept output child nodes, order, and listeners in one write across every disarm and teardown', async () => {
		const ends = ['press', 'elapse', 'leave', 'escape', 'destroy'] as const
		for (const end of ends) {
			const root = render(`
				<div data-vn-tone="secondary">
					<button id="nodes-btn" type="button" class="btn btn-body" data-vn-confirm-kept>Reset</button>
					<button id="nodes-elsewhere" type="button">Other</button>
					<output id="nodes-one" for="nodes-btn"><span class="badge">Hold</span> ready <ul><li><button type="button" class="nodes-item">File</button></li></ul></output>
					<output id="nodes-two" for="nodes-btn"><strong>Count</strong> 2</output>
				</div>
			`)
			document.body.append(root)
			const strip = requireValue(root.querySelector<HTMLElement>('[data-vn-tone]'))
			const button = requireValue(root.querySelector<HTMLButtonElement>('#nodes-btn'))
			const elsewhere = requireValue(root.querySelector<HTMLButtonElement>('#nodes-elsewhere'))
			const first = requireValue(root.querySelector<HTMLOutputElement>('#nodes-one'))
			const second = requireValue(root.querySelector<HTMLOutputElement>('#nodes-two'))
			const itemButton = requireValue(first.querySelector<HTMLButtonElement>('.nodes-item'))
			const firstNodes = Array.from(first.childNodes)
			const secondNodes = Array.from(second.childNodes)
			const itemClicks = createRecorder<readonly [Event]>()
			itemButton.addEventListener('click', itemClicks.handler)
			const records: MutationRecord[] = []
			const observer = new MutationObserver((list) => void records.push(...list))
			observer.observe(first, { childList: true, subtree: true, characterData: true })
			const reports = createRecorder<readonly [string, string, string | undefined, boolean]>()
			for (const name of [VENEER_CONFIRM_EVENTS.disarm, 'click'])
				button.addEventListener(name, ({ type }) =>
					reports.handler(
						type,
						button.className,
						strip.dataset.vnTone,
						firstNodes.every((node) => node.parentNode === first) &&
							secondNodes.every((node) => node.parentNode === second),
					),
				)
			const confirm = createVeneerConfirm(button, {
				duration: end === 'elapse' ? 30 : 0,
				describe: () => 'Press Reset again to clear.',
			})
			try {
				button.click()
				const armRecords = observer.takeRecords()
				expect(armRecords).toHaveLength(1)
				expect([
					first.textContent,
					first.childNodes.length,
					second.textContent,
					strip.dataset.vnTone,
				]).toStrictEqual([
					'Press Reset again to clear.',
					1,
					'Press Reset again to clear.',
					'warning',
				])
				await new Map<(typeof ends)[number], () => Promise<void> | void>([
					[
						'press',
						() => {
							button.click()
						},
					],
					[
						'elapse',
						async () => {
							await waitForCondition('kept nodes timer disarms', () => !confirm.armed)
						},
					],
					[
						'leave',
						() => {
							elsewhere.focus()
						},
					],
					[
						'escape',
						() => {
							button.dispatchEvent(createKeyboardEvent('keydown', { key: 'Escape' }))
						},
					],
					[
						'destroy',
						() => {
							confirm.destroy()
						},
					],
				]).get(end)?.()
				expect([...records, ...observer.takeRecords()]).toHaveLength(1)
				expect(Array.from(first.childNodes)).toStrictEqual(firstNodes)
				expect(Array.from(second.childNodes)).toStrictEqual(secondNodes)
				expect(firstNodes.every((node) => node.parentNode === first)).toBe(true)
				expect(button.className).toBe('btn btn-body')
				expect(strip.dataset.vnTone).toBe('secondary')
				expect(reports.calls).toStrictEqual(
					[
						...(end === 'destroy' ? [] : ['disarm.vn.confirm']),
						...(end === 'press' ? ['click'] : []),
					].map((type) => [type, 'btn btn-body', 'secondary', true]),
				)
				itemButton.click()
				expect(itemClicks.count).toBe(1)
			} finally {
				observer.disconnect()
				itemButton.removeEventListener('click', itemClicks.handler)
				confirm.destroy()
				root.remove()
			}
		}
	})

	it('keeps page text written into a kept output holding elements while armed', () => {
		const root = render(`
			<div data-vn-tone="secondary">
				<button id="nodes-text-btn" type="button" class="btn btn-body" data-vn-confirm-kept>Reset</button>
				<output for="nodes-text-btn"><span class="badge">Hold</span><ul><li>One</li></ul></output>
			</div>
		`)
		document.body.append(root)
		const button = requireValue(root.querySelector<HTMLButtonElement>('#nodes-text-btn'))
		const output = requireValue(root.querySelector<HTMLOutputElement>('output'))
		const confirm = createVeneerConfirm(button, {
			duration: 0,
			describe: () => 'Press Reset again to clear.',
		})
		try {
			button.click()
			expect(output.textContent).toBe('Press Reset again to clear.')
			output.textContent = 'Page update.'
			button.dispatchEvent(createKeyboardEvent('keydown', { key: 'Escape' }))
			expect(output.textContent).toBe('Page update.')
			expect(output.querySelector('ul')).toBeNull()
			button.click()
			output.textContent = 'Press Reset again to clear.'
			button.dispatchEvent(createKeyboardEvent('keydown', { key: 'Escape' }))
			expect(output.textContent).toBe('Press Reset again to clear.')
		} finally {
			confirm.destroy()
			root.remove()
		}
	})

	it('keeps page nodes written into a kept output while armed', () => {
		const root = render(`
			<div data-vn-tone="secondary">
				<button id="nodes-replace-btn" type="button" class="btn btn-body" data-vn-confirm-kept>Reset</button>
				<output for="nodes-replace-btn"><span>First</span><ul><li>Old</li></ul></output>
			</div>
		`)
		document.body.append(root)
		const strip = requireValue(root.querySelector<HTMLElement>('[data-vn-tone]'))
		const button = requireValue(root.querySelector<HTMLButtonElement>('#nodes-replace-btn'))
		const output = requireValue(root.querySelector<HTMLOutputElement>('output'))
		const confirm = createVeneerConfirm(button, {
			duration: 0,
			describe: () => 'Press Reset again to clear.',
		})
		try {
			button.click()
			const lead = document.createElement('span')
			lead.textContent = 'No files added.'
			const list = document.createElement('ul')
			const item = document.createElement('li')
			item.textContent = 'second.exe is refused.'
			list.append(item)
			output.replaceChildren(lead, list)
			button.dispatchEvent(createKeyboardEvent('keydown', { key: 'Escape' }))
			expect(Array.from(output.childNodes)).toStrictEqual([lead, list])
			expect([button.className, strip.dataset.vnTone]).toStrictEqual(['btn btn-body', 'secondary'])
			button.click()
			button.classList.add('btn-success')
			strip.dataset.vnTone = 'info'
			button.dispatchEvent(createKeyboardEvent('keydown', { key: 'Escape' }))
			expect(Array.from(output.childNodes)).toStrictEqual([lead, list])
			expect([button.className, strip.dataset.vnTone]).toStrictEqual([
				'btn btn-danger btn-success',
				'info',
			])
			button.click()
			const sentence = requireValue(output.firstChild)
			const note = document.createElement('small')
			output.append(note)
			button.dispatchEvent(createKeyboardEvent('keydown', { key: 'Escape' }))
			expect(Array.from(output.childNodes)).toStrictEqual([sentence, note])
		} finally {
			confirm.destroy()
			root.remove()
		}
	})

	it('passes resting output nodes to a second kept host arming over the same output', () => {
		const root = render(`
			<div data-vn-tone="secondary">
				<button id="nodes-share-a" type="button" class="btn btn-body" data-vn-confirm-kept>Delete</button>
				<button id="nodes-share-b" type="button" class="btn btn-outline-secondary" data-vn-confirm-kept>Archive</button>
				<output for="nodes-share-a nodes-share-b"><span>Hold</span><ul><li><button type="button" class="share-item">Entry</button></li></ul></output>
			</div>
		`)
		document.body.append(root)
		const first = requireValue(root.querySelector<HTMLButtonElement>('#nodes-share-a'))
		const second = requireValue(root.querySelector<HTMLButtonElement>('#nodes-share-b'))
		const output = requireValue(root.querySelector<HTMLOutputElement>('output'))
		const itemButton = requireValue(output.querySelector<HTMLButtonElement>('.share-item'))
		const restNodes = Array.from(output.childNodes)
		const clicks = createRecorder<readonly [Event]>()
		itemButton.addEventListener('click', clicks.handler)
		const firstConfirm = createVeneerConfirm(first, {
			duration: 0,
			describe: () => 'Press Delete again.',
		})
		const secondConfirm = createVeneerConfirm(second, {
			duration: 0,
			describe: () => 'Press Archive again.',
		})
		try {
			first.click()
			second.click()
			expect(output.textContent).toBe('Press Archive again.')
			second.dispatchEvent(createKeyboardEvent('keydown', { key: 'Escape' }))
			expect(Array.from(output.childNodes)).toStrictEqual(restNodes)
			itemButton.click()
			expect(clicks.count).toBe(1)

			first.click()
			output.textContent = 'Page text note.'
			second.click()
			second.dispatchEvent(createKeyboardEvent('keydown', { key: 'Escape' }))
			expect(output.textContent).toBe('Page text note.')

			first.click()
			const replacementLead = document.createElement('span')
			replacementLead.textContent = 'Updated.'
			const replacementList = document.createElement('ul')
			output.replaceChildren(replacementLead, replacementList)
			second.click()
			second.dispatchEvent(createKeyboardEvent('keydown', { key: 'Escape' }))
			expect(Array.from(output.childNodes)).toStrictEqual([replacementLead, replacementList])
		} finally {
			itemButton.removeEventListener('click', clicks.handler)
			firstConfirm.destroy()
			secondConfirm.destroy()
			root.remove()
		}
	})

	it('proves confirm.md kept output nodes rules without silent or idle rows', () => {
		const matrix = filterMatrixRows(
			parseMatrix('confirm', confirmMatrix),
			(row) => row.section === 'Kept output nodes',
		)
		const subjects = buildMatrixSubjects({
			held: ['elements'],
			output: ['one', 'several', 'shared-click'],
			'page-write': ['nothing', 'text', 'nodes'],
			ending: ['press', 'elapse', 'leave', 'escape', 'destroy'],
		})
		expect(scanMatrix(matrix)).toStrictEqual([])
		expect(scanMatrixIdle(matrix, subjects)).toStrictEqual([])
		for (const key of ['nodes-armed', 'nodes-after', 'proof'])
			expect(scanMatrixSilent(matrix, subjects, key)).toStrictEqual([])
		expect(
			scanMatrixSilent(dropMatrixRow(matrix, 'confirm-66'), subjects, 'nodes-after').length,
		).toBeGreaterThan(0)
	})
})

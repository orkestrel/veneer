import type { VeneerConfirmEventMap } from '@src/browser'
import * as engines from '@src/browser'
import * as lifecycle from '../../setupBrowser.js'
import {
	captureError,
	createRecorder,
	requireValue,
	waitForCondition,
	waitForDelay,
} from '@orkestrel/test'
import {
	createKeyboardEvent,
	parkPointer,
	readProtocolPoint,
	render,
	sendProtocol,
} from '@orkestrel/test/browser'
import {
	VENEER_CONFIRM_EVENTS,
	VeneerRegistry,
	createBootstrapAlertPlugin,
	createVeneer,
	createVeneerConfirm,
	createVeneerConfirmPlugin,
} from '@src/browser'
import { isVeneerError } from '@src/core'
import { userEvent } from 'vitest/browser'
import { describe, expect, it } from 'vitest'
import { recordWindowErrors } from '../../setupBrowser.js'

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
			await userEvent.keyboard('{Escape}')
			expect(confirm.armed).toBe(false)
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

	it('keeps an armed button at least as wide as its resting label', async () => {
		const root = render(
			'<div class="d-flex"><button type="button" class="btn btn-danger">Remove every saved document</button></div>',
		)
		document.body.append(root)
		const button = requireValue(root.querySelector('button'))
		const width = button.getBoundingClientRect().width
		const confirm = createVeneerConfirm(button)
		try {
			button.focus()
			await userEvent.keyboard('{Enter}')
			expect(confirm.armed).toBe(true)
			expect(button.textContent).toBe(' Confirm')
			expect(button.getBoundingClientRect().width).toBeCloseTo(width, 1)
		} finally {
			confirm.destroy()
			root.remove()
		}
		expect(button.hasAttribute('style')).toBe(false)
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
		const confirm = createVeneerConfirm(button, { when: () => root.hasAttribute('data-gate') })
		try {
			await userEvent.click(button)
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
			expect(described.count).toBe(0)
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
})

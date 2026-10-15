import type { ConfirmEventMap } from '@src/browser'
import { createRecorder, requireValue, waitForCondition, waitForDelay } from '@orkestrel/test'
import { render } from '@orkestrel/test/browser'
import { CONFIRM_EVENTS, Registry, createConfirm, createConfirmPlugin } from '@src/browser'
import { isVeneerError } from '@src/core'
import { cdp, userEvent } from 'vitest/browser'
import { describe, expect, it } from 'vitest'
import { isCDPSender, parkShowcasePointer, readCDPPoint } from '../../setupBrowser.js'

describe('Confirm', () => {
	it('arms on the first click, holds the press back, and acts on the second click', async () => {
		const root = render(
			'<form><button type="submit" class="btn btn-outline-danger"><svg aria-hidden="true" width="16" height="16"></svg>Remove</button></form>',
		)
		document.body.append(root)
		const form = requireValue(root.querySelector('form'))
		const button = requireValue(root.querySelector('button'))
		const clicks = createRecorder<readonly [Event]>()
		const submits = createRecorder<readonly [Event]>()
		const arms = createRecorder<readonly [ConfirmEventMap['arm']]>()
		const disarms = createRecorder<readonly [ConfirmEventMap['disarm']]>()
		button.addEventListener('click', clicks.handler)
		form.addEventListener('submit', (event) => {
			event.preventDefault()
			submits.handler(event)
		})
		const resting = Array.from(button.childNodes)
		const width = button.getBoundingClientRect().width
		const confirm = createConfirm(button, { on: { arm: arms.handler, disarm: disarms.handler } })
		try {
			await userEvent.click(button)
			expect(confirm.armed).toBe(true)
			expect(clicks.count).toBe(0)
			expect(submits.count).toBe(0)
			expect(arms.count).toBe(1)
			expect(button.textContent).toBe(' Confirm')
			expect(button.hasAttribute('data-vn-armed')).toBe(true)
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
			await parkShowcasePointer()
		}
	})

	it('holds back the second click of a double click without acting', async () => {
		const root = render('<button type="button">Remove</button>')
		document.body.append(root)
		const button = requireValue(root.querySelector('button'))
		const clicks = createRecorder<readonly [MouseEvent]>()
		button.addEventListener('click', clicks.handler)
		const confirm = createConfirm(button)
		const session: unknown = cdp()
		if (!isCDPSender(session)) throw new Error('Missing CDP sender')
		try {
			const point = readCDPPoint(button, { x: 10, y: 10 })
			for (const count of [1, 2]) {
				await session.send('Input.dispatchMouseEvent', {
					type: 'mousePressed',
					...point,
					button: 'left',
					buttons: 1,
					clickCount: count,
				})
				await session.send('Input.dispatchMouseEvent', {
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
			await session.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: -1, y: -1 })
		}
	})

	it('arms by Enter and acts on a later Space with no timing demand', async () => {
		const root = render('<button type="button">Discard draft</button>')
		document.body.append(root)
		const button = requireValue(root.querySelector('button'))
		const clicks = createRecorder<readonly [Event]>()
		button.addEventListener('click', clicks.handler)
		const confirm = createConfirm(button, { describe: (target) => `Confirm ${target.id}` })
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

	it('disarms on Escape without acting or reaching an enclosing listener', async () => {
		const root = render('<div><button type="button">Remove</button></div>')
		document.body.append(root)
		const button = requireValue(root.querySelector('button'))
		const clicks = createRecorder<readonly [Event]>()
		const keys = createRecorder<readonly [Event]>()
		const disarms = createRecorder<readonly [Event]>()
		button.addEventListener('click', clicks.handler)
		document.addEventListener('keydown', keys.handler)
		const confirm = createConfirm(button, { on: { disarm: disarms.handler } })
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

	it('disarms when focus leaves and when its window ends', async () => {
		const root = render('<button type="button">Remove</button><input aria-label="Elsewhere">')
		document.body.append(root)
		const button = requireValue(root.querySelector('button'))
		const input = requireValue(root.querySelector('input'))
		const clicks = createRecorder<readonly [Event]>()
		const arms = createRecorder<readonly [Event]>()
		const disarms = createRecorder<readonly [Event]>()
		button.addEventListener('click', clicks.handler)
		button.addEventListener(CONFIRM_EVENTS.arm, arms.handler)
		button.addEventListener(CONFIRM_EVENTS.disarm, disarms.handler)
		const lasting = createConfirm(button)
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
		const brief = createConfirm(button, { duration: 40 })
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
			await parkShowcasePointer()
		}
	})

	it('keeps an armed button at least as wide as its resting label', async () => {
		const root = render(
			'<div class="d-flex"><button type="button" class="btn btn-danger">Remove every saved document</button></div>',
		)
		document.body.append(root)
		const button = requireValue(root.querySelector('button'))
		const width = button.getBoundingClientRect().width
		const confirm = createConfirm(button)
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
		const confirm = createConfirm(target)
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
			await parkShowcasePointer()
		}
	})

	it('restores the resting label on destroy and stays inert', async () => {
		const root = render('<button type="button">Remove</button>')
		document.body.append(root)
		const button = requireValue(root.querySelector('button'))
		const clicks = createRecorder<readonly [Event]>()
		const disarms = createRecorder<readonly [Event]>()
		button.addEventListener('click', clicks.handler)
		button.addEventListener(CONFIRM_EVENTS.disarm, disarms.handler)
		const confirm = createConfirm(button)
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
			expect(new Registry(document).component(createConfirmPlugin(), button)).toBeUndefined()
			await userEvent.keyboard('{Enter}')
			expect(clicks.count).toBe(1)
		} finally {
			confirm.destroy()
			root.remove()
		}
	})

	it('refuses a host that is not a native button', () => {
		const host = document.createElement('div')
		let caught: unknown
		try {
			createConfirmPlugin().create(host, new Registry(document))
		} catch (error) {
			caught = error
		}
		expect(isVeneerError(caught) && caught.code).toBe('CONFIRM_BUTTON')
		expect(new Registry(document).component(createConfirmPlugin(), host)).toBeUndefined()
	})
})

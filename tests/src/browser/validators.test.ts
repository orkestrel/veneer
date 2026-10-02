import {
	isBrowserElement,
	isBrowserRecord,
	isFloatingPlacement,
	isFloatingSide,
	isInputAllowlist,
	isVisible,
	isDisabled,
	isTrigger,
} from '../../../src/browser/validators.js'
import { build } from '@orkestrel/test/browser'
import { describe, expect, it } from 'vitest'

describe('browser input guards', () => {
	it('accepts data records and refuses off-shape and hostile inputs without throwing', () => {
		expect(isBrowserRecord({ keyboard: true })).toBe(true)
		expect(isBrowserRecord(null)).toBe(false)
		expect(isBrowserRecord([])).toBe(false)
		expect(
			isBrowserRecord({
				get keyboard() {
					throw new Error('accessor')
				},
			}),
		).toBe(false)
		expect(
			isBrowserRecord(
				new Proxy(
					{},
					{
						getPrototypeOf() {
							throw new Error('prototype')
						},
					},
				),
			),
		).toBe(false)
		const revoked = Proxy.revocable({}, {})
		revoked.revoke()
		expect(isBrowserRecord(revoked.proxy)).toBe(false)
		expect(isBrowserElement(revoked.proxy)).toBe(false)
		expect(isBrowserElement({})).toBe(false)
		expect(isBrowserElement(document.body)).toBe(true)
	})
	it('distinguishes sides from aligned placements and unrelated strings', () => {
		expect(isFloatingSide('auto')).toBe(true)
		expect(isFloatingSide('bottom-end')).toBe(false)
		expect(isFloatingPlacement('bottom-end')).toBe(true)
		expect(isFloatingPlacement('auto-end')).toBe(false)
		expect(isFloatingPlacement({})).toBe(false)
		expect(isInputAllowlist({ a: ['href'] })).toBe(true)
		expect(isInputAllowlist({ a: [() => 'href'] })).toBe(false)
		expect(isInputAllowlist({ a: 'href' })).toBe(false)
	})
	it('reads visibility, disabled states, and anchor tags from real DOM', () => {
		const details = build('details')
		const summary = build('summary', { text: 'Summary' })
		const button = build('button', { text: 'Child' })
		details.append(summary, button)
		document.body.append(details)
		try {
			expect(isVisible(summary)).toBe(true)
			expect(isVisible(button)).toBe(false)
			details.open = true
			expect(isVisible(button)).toBe(true)
			button.style.visibility = 'hidden'
			expect(isVisible(button)).toBe(false)
			button.disabled = true
			expect(isDisabled(button)).toBe(true)
			expect(isDisabled(summary)).toBe(false)
			summary.setAttribute('disabled', 'false')
			expect(isDisabled(summary)).toBe(false)
			summary.classList.add('disabled')
			expect(isDisabled(summary)).toBe(true)
			expect(isTrigger(build('a'), 'A')).toBe(true)
			expect(isTrigger(button, 'A')).toBe(false)
			expect(isVisible(null)).toBe(false)
		} finally {
			details.remove()
		}
	})
})

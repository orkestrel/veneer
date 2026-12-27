import { requireValue } from '@orkestrel/test'
import { render } from '@orkestrel/test/browser'
import { Checklist } from '@app/browser'
import { VENEER_WAKE_EVENTS } from '@src/browser'
import { describe, expect, it } from 'vitest'
import markup from '../../../../app/browser/sections/wake-lock.html?raw'

describe('Checklist', () => {
	it('says that the screen stays on or can sleep, names a refusal with its facts, and says nothing after its end', () => {
		const host = render(markup)
		const figure = requireValue(host.querySelector('#dispatch-screen-lock')?.closest('figure'))
		const line = requireValue(figure.querySelector<HTMLElement>('[data-tone]'))
		const detail = requireValue(figure.querySelector('details'))
		const checklist = new Checklist(host)
		const page = requireValue(figure.querySelector('#dispatch-screen-lock'))
		expect(page.matches(':checked')).toBe(false)
		figure.dispatchEvent(new CustomEvent(VENEER_WAKE_EVENTS.acquire))
		figure.dispatchEvent(
			new CustomEvent(VENEER_WAKE_EVENTS.error, { detail: { error: new Error('Refused') } }),
		)
		expect([line.dataset.tone, detail.classList.contains('d-none')]).toStrictEqual([
			'danger',
			false,
		])
		expect(detail.querySelectorAll('li').length).toBeGreaterThan(0)
		figure.dispatchEvent(new CustomEvent(VENEER_WAKE_EVENTS.change, { detail: { active: true } }))
		expect([
			line.dataset.tone,
			detail.classList.contains('d-none'),
			detail.querySelectorAll('li').length,
		]).toStrictEqual(['success', true, 0])
		checklist.destroy()
		figure.dispatchEvent(new CustomEvent(VENEER_WAKE_EVENTS.change, { detail: { active: false } }))
		expect([line.dataset.tone, checklist.destroyed, checklist.element]).toStrictEqual([
			'success',
			true,
			host,
		])
	})
})

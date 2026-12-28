import { requireValue, waitForCondition } from '@orkestrel/test'
import { render } from '@orkestrel/test/browser'
import { LogTail } from '@app/browser'
import { describe, expect, it } from 'vitest'
import markup from '../../../../app/browser/sections/log-tail.html?raw'

describe('LogTail', () => {
	it('writes one entry word by word for a press, ignores a press during it, and rests the button after it', async () => {
		const host = render(markup)
		const button = requireValue(host.querySelector<HTMLButtonElement>('[data-follow-start]'))
		const log = requireValue(button.parentElement?.querySelector('[data-vn-follow]'))
		const count = log.querySelectorAll('article').length
		const tail = new LogTail(host)
		expect(log.querySelectorAll('article')).toHaveLength(count)
		button.focus()
		button.click()
		button.click()
		expect([
			log.ariaBusy,
			button.disabled,
			document.activeElement,
			log.querySelectorAll('article').length,
		]).toStrictEqual(['true', true, log, count + 1])
		await waitForCondition('the entry ends', () => log.ariaBusy === null, { budget: 5000 })
		expect(button.disabled).toBe(false)
		expect(log.textContent).toContain('ready to depart from the north terminal.')
		tail.destroy()
		expect([tail.destroyed, tail.element]).toStrictEqual([true, host])
	})

	it('rests a log that is busy at its end, and answers no press after it', () => {
		const host = render(markup)
		const button = requireValue(host.querySelector<HTMLButtonElement>('[data-follow-start]'))
		const log = requireValue(button.parentElement?.querySelector('[data-vn-follow]'))
		const tail = new LogTail(host)
		button.click()
		tail.destroy()
		const count = log.querySelectorAll('article').length
		button.click()
		expect([log.ariaBusy, log.querySelectorAll('article').length]).toStrictEqual([null, count])
	})
})

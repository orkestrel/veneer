import { requireValue } from '@orkestrel/test'
import { render } from '@orkestrel/test/browser'
import { ColorModes } from '@app/browser'
import { describe, expect, it } from 'vitest'
import markup from '../../../../app/browser/sections/color-modes.html?raw'

describe('ColorModes', () => {
	it('chooses the mode of the frame for each button, marks the button, names both, and stops at its end', () => {
		const host = render(markup)
		const frame = requireValue(host.querySelector<HTMLElement>('[data-vn-mode]'))
		const output = requireValue(frame.querySelector('output'))
		const buttons = [...frame.querySelectorAll<HTMLButtonElement>('button[value]')]
		expect(
			buttons.map((button) => [
				button.getAttribute('command'),
				button.getAttribute('commandfor'),
				button.value,
			]),
		).toStrictEqual([
			['--mode', 'color-modes-choice', 'light'],
			['--mode', 'color-modes-choice', 'dark'],
			['--mode', 'color-modes-choice', 'system'],
		])
		const options = requireValue(
			host.querySelector('[aria-labelledby="color-modes-options-title"]'),
		)
		expect(options.textContent).toContain('command="--mode"')
		const modes = new ColorModes(host)
		for (const choice of ['dark', 'light']) {
			requireValue(frame.querySelector<HTMLElement>(`button[value="${choice}"]`)).click()
			expect([
				frame.dataset.bsTheme,
				output.value,
				frame.querySelector('[aria-pressed="true"]')?.getAttribute('value'),
				frame.querySelectorAll('.active').length,
			]).toStrictEqual([choice, `Choice: ${choice}. Mode: ${choice}.`, choice, 1])
		}
		modes.destroy()
		const last = output.value
		requireValue(frame.querySelector<HTMLElement>('button[value="dark"]')).click()
		expect([output.value, modes.destroyed, modes.element]).toStrictEqual([last, true, host])
	})
})

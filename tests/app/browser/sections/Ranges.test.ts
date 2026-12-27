import { requireValue } from '@orkestrel/test'
import { render } from '@orkestrel/test/browser'
import { Ranges } from '@app/browser'
import { describe, expect, it } from 'vitest'
import markup from '../../../../app/browser/sections/range.html?raw'

describe('Ranges', () => {
	it('writes the value of a range into the output beside it at the start and on each input, and stops at its end', () => {
		const host = render(markup)
		const input = requireValue(
			host.querySelector<HTMLInputElement>('input[type="range"]:has(+ output)'),
		)
		const output = requireValue(input.parentElement?.querySelector('output'))
		output.value = ''
		const ranges = new Ranges(host)
		expect(output.value).toBe(input.value)
		input.value = input.min
		input.dispatchEvent(new InputEvent('input'))
		expect(output.value).toBe(input.min)
		ranges.destroy()
		input.value = input.max
		input.dispatchEvent(new InputEvent('input'))
		expect([output.value, ranges.destroyed, ranges.element]).toStrictEqual([input.min, true, host])
	})
})

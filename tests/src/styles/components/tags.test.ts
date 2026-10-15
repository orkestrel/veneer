import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import { createTeardown, requireValue, waitForCondition } from '@orkestrel/test'
import { render, readStyle, waitForFrame } from '@orkestrel/test/browser'
import { afterEach, describe, expect, it } from 'vitest'
import { adoptSheet } from '../../../setupStyles.js'

const teardown = createTeardown()
afterEach(() => teardown.destroy())

describe('input tags paint', () => {
	it('paints the form-control wrapper from the focus token when its input or a chip holds focus', async () => {
		for (const text of [bootstrap, styles]) {
			const sheet = adoptSheet(text)
			teardown.add(() => sheet.release())
		}
		const fixture = render(
			'<div class="form-control tags" style="--vn-form-focus-border:rgb(123,45,67)"><span class="chip">Desk<button class="chip-remove" type="button">×</button></span><input class="tags-input" aria-label="Tags" autocomplete="off"></div><div class="form-control"><input aria-label="Control" autocomplete="off"></div>',
		)
		teardown.add(() => fixture.remove())
		const wrapper = requireValue(fixture.querySelector('.tags'))
		requireValue(fixture.querySelector('input')).focus()
		await waitForFrame()
		await waitForCondition(
			'the wrapper focus transition settles',
			() => readStyle(wrapper, 'border-top-color') === 'rgb(123, 45, 67)',
		)
		expect(readStyle(wrapper, 'border-top-color')).toBe('rgb(123, 45, 67)')
		requireValue(fixture.querySelector('button')).focus()
		await waitForFrame()
		expect(readStyle(wrapper, 'border-top-color')).toBe('rgb(123, 45, 67)')
		expect(readStyle(requireValue(wrapper.nextElementSibling), 'border-top-color')).not.toBe(
			'rgb(123, 45, 67)',
		)
	})
})

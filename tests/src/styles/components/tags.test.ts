import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import { createTeardown, requireValue, waitForCondition } from '@orkestrel/test'
import { adoptSheet, readStyle, render, waitForFrame } from '@orkestrel/test/browser'
import { afterEach, describe, expect, it } from 'vitest'

const teardown = createTeardown()
describe('input tags paint', () => {
	afterEach(() => teardown.destroy())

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

	it('stands as high as a stock field beside it, empty and with a chip', () => {
		for (const text of [bootstrap, styles]) {
			const sheet = adoptSheet(text)
			teardown.add(() => sheet.release())
		}
		const fixture = render(
			'<input class="form-control" aria-label="Stock"><div class="form-control tags"><input class="tags-input" aria-label="Empty"></div><div class="form-control tags"><span class="chip">Desk</span><input class="tags-input" aria-label="Held"></div><div class="form-control tags"><input aria-label="Bare"></div>',
		)
		teardown.add(() => fixture.remove())
		const [stock, empty, held, bare] = Array.from(
			fixture.querySelectorAll('.form-control'),
			(field) => field.getBoundingClientRect().height,
		)
		expect([empty, held]).toStrictEqual([stock, stock])
		// Control: a field without the class keeps the height of a stock field inside the frame.
		expect(bare).toBeGreaterThan(requireValue(stock))
	})
})

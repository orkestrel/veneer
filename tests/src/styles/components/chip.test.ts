import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import { createTeardown, requireValue } from '@orkestrel/test'
import { render, readStyle, readToken } from '@orkestrel/test/browser'
import { afterEach, describe, expect, it } from 'vitest'
import { adoptSheet } from '../../../setupStyles.js'

const teardown = createTeardown()
afterEach(() => teardown.destroy())

describe('chip', () => {
	it('draws the chip remove as btn-close with a 24 px hit area, Bootstrap ring, and Bootstrap disabled opacity', () => {
		for (const text of [bootstrap, styles]) {
			const sheet = adoptSheet(text)
			teardown.add(() => sheet.release())
		}
		const fixture = render(
			'<span class="chip"><span>Harbor desk</span><button class="btn-close chip-remove" type="button" aria-label="Remove Harbor desk"></button><button class="btn-close chip-remove" type="button" disabled aria-label="Remove Dock"></button></span><span class="badge"><button class="btn-close" aria-label="Control"></button></span>',
		)
		teardown.add(() => fixture.remove())
		const chip = requireValue(fixture.querySelector('.chip'))
		const [button, disabled] = Array.from(chip.querySelectorAll('button'))
		const target = requireValue(button)
		expect(readStyle(chip, 'font-size')).toBe('14px')
		expect(target.textContent).toBe('')
		expect(readStyle(target, 'position')).toBe('relative')
		const hit = getComputedStyle(target, '::before')
		expect(hit.position).toBe('absolute')
		expect(hit.width).toBe('24px')
		expect(hit.height).toBe('24px')
		target.focus()
		expect(readStyle(target, 'box-shadow')).not.toBe('none')
		const off = requireValue(disabled)
		expect(readStyle(off, 'opacity')).toBe(readToken(off, '--bs-btn-close-disabled-opacity'))
	})
})

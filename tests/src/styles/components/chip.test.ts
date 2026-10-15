import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import { createTeardown, requireValue } from '@orkestrel/test'
import { render, readStyle } from '@orkestrel/test/browser'
import { afterEach, describe, expect, it } from 'vitest'
import { adoptSheet } from '../../../setupStyles.js'

const teardown = createTeardown()
afterEach(() => teardown.destroy())

describe('chip', () => {
	it('gives each chip remove button a 24 px target and a visible keyboard focus treatment', () => {
		for (const text of [bootstrap, styles]) {
			const sheet = adoptSheet(text)
			teardown.add(() => sheet.release())
		}
		const fixture = render(
			'<span class="chip"><span>Harbor desk</span><button class="chip-remove" type="button" aria-label="Remove Harbor desk">×</button></span><span class="badge"><button class="btn-close" aria-label="Control"></button></span>',
		)
		teardown.add(() => fixture.remove())
		const button = requireValue(fixture.querySelector('button'))
		const control = requireValue(fixture.querySelector('.btn-close'))
		expect(button.getBoundingClientRect().width).toBeGreaterThanOrEqual(24)
		expect(button.getBoundingClientRect().height).toBeGreaterThanOrEqual(24)
		expect(control.getBoundingClientRect().width).toBeLessThan(24)
		button.focus()
		expect(readStyle(button, 'outline-style')).toBe('solid')
		expect(readStyle(button, 'outline-width')).toBe('2px')
	})
})

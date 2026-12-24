import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import themes from '../../../../dist/src/styles/themes/index.css?raw'
import partial from '../../../../src/styles/composables/_toaster.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import {
	adoptSheet,
	matchesColor,
	measureContrast,
	parseCSSColor,
	readStyle,
	readToken,
} from '@orkestrel/test/browser'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { CONTRAST_LOOKS, renderContrastLook } from '../../../setupBrowser.js'
import { readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()
const TOASTS =
	'<div data-vn-toaster><div class="toast show" data-vn-severity="alert"><div class="toast-body">Dock 4 closes in ten minutes.</div></div><div class="toast show" data-vn-severity="status"><div class="toast-body">Receipt saved.</div></div></div>'

describe('toaster composables', () => {
	afterEach(() => teardown.destroy())

	beforeEach(() => {
		for (const text of [bootstrap, styles, themes]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
	})

	it('places the severity paint in composables and scopes it to the toaster host', () => {
		const adopted = adoptSheet(partial)
		teardown.add(() => adopted.release())
		expect(
			readPlacement(adopted.sheet).every(
				({ layer, selector }) =>
					layer === 'composables' && selector.startsWith('[data-vn-toaster]'),
			),
		).toBe(true)
	})

	it.each(CONTRAST_LOOKS)(
		'paints an alert toast with the danger subtle triad and leaves a status toast on Bootstrap values in $name',
		(look) => {
			const fixture = renderContrastLook(look, '', TOASTS)
			teardown.add(() => fixture.remove())
			const alert = requireValue(fixture.querySelector('[data-vn-severity="alert"]'))
			const status = requireValue(fixture.querySelector('[data-vn-severity="status"]'))
			expect(
				matchesColor(readStyle(alert, 'color'), readToken(alert, '--bs-danger-text-emphasis')),
			).toBe(true)
			expect(
				matchesColor(
					readStyle(alert, 'background-color'),
					readToken(alert, '--bs-danger-bg-subtle'),
				),
			).toBe(true)
			expect(
				matchesColor(
					readStyle(alert, 'border-top-color'),
					readToken(alert, '--bs-danger-border-subtle'),
				),
			).toBe(true)
			expect(readStyle(status, 'color')).not.toBe(readStyle(alert, 'color'))
			expect(readStyle(status, 'background-color')).not.toBe(readStyle(alert, 'background-color'))
			expect(matchesColor(readStyle(status, 'color'), readToken(status, '--bs-body-color'))).toBe(
				true,
			)
			expect(
				measureContrast(
					requireValue(parseCSSColor(readStyle(alert, 'color'))),
					requireValue(parseCSSColor(readStyle(alert, 'background-color'))),
				),
			).toBeGreaterThanOrEqual(4.5)
		},
	)
})

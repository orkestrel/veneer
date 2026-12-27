import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import themes from '../../../../dist/src/styles/themes/index.css?raw'
import onehalf from '../../../../dist/src/onehalf/index.css?raw'
import partial from '../../../../src/styles/components/_check.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import { adoptSheet, readStyle, render } from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()
const LOOKS = [
	{ name: 'the default pack in light', pack: 'default', mode: 'light' },
	{ name: 'the default pack in dark', pack: 'default', mode: 'dark' },
	{ name: 'One Half in light', pack: 'onehalf', mode: 'light' },
	{ name: 'One Half in dark', pack: 'onehalf', mode: 'dark' },
] as const
// The second choice of the group and the second box start checked, so each family holds one default.
const GROUP = (['radio', 'checkbox'] as const)
	.flatMap((type) =>
		['Standard', 'Express', 'Priority'].map(
			(service, index) =>
				`<div class="form-check"><input class="form-check-input" type="${type}" name="${type}" id="${type}-${index}"${index === 1 ? ' checked' : ''}><label class="form-check-label" for="${type}-${index}">${service} <span class="badge form-check-default">Default</span></label></div>`,
		),
	)
	.join('')

describe('check components', () => {
	afterEach(() => teardown.destroy())

	it('names the default mark and writes the check component partial in one components block, beside a planted bootstrap control', () => {
		expect(CLASS_NAMES.veneer.components.form.check.default).toBe('form-check-default')
		const control = partial.replace('@layer components', '@layer bootstrap')
		expect(control).not.toBe(partial)
		const readings = [partial, control].map((text) => {
			const adopted = adoptSheet(text)
			try {
				return {
					blocks: readAtPlacement(adopted.sheet),
					layers: [...new Set(readPlacement(adopted.sheet).map(({ layer }) => layer))],
					selectors: [...new Set(readPlacement(adopted.sheet).map(({ selector }) => selector))],
				}
			} finally {
				adopted.release()
			}
		})
		expect(readings).toEqual(
			['components', 'bootstrap'].map((name) => ({
				blocks: [{ keyword: '@layer', name, layer: undefined }],
				layers: [name],
				selectors: ['.form-check:not(:has(.form-check-input:default)) .form-check-default'],
			})),
		)
	})

	it.each(LOOKS)(
		'marks the choice a form starts with alone, keeps the mark through another choice, and stands where a reset returns, in $name',
		({ pack, mode }) => {
			const fixture = render(
				`<form data-vn-theme="${pack}" data-bs-theme="${mode}">${GROUP}</form>`,
			)
			teardown.add(() => fixture.remove())
			const form = requireValue(fixture.querySelector('form'))
			const marks = [...form.querySelectorAll('.form-check-default')]
			const stock = [bootstrap, themes, onehalf].map((text) => adoptSheet(text))
			for (const sheet of stock) teardown.add(() => sheet.release())
			// Without the styles sheet, every choice shows the badge.
			expect(marks.map((mark) => readStyle(mark, 'display'))).toEqual(
				marks.map(() => 'inline-block'),
			)
			const added = adoptSheet(styles)
			teardown.add(() => added.release())
			const marked = ['none', 'inline-block', 'none', 'none', 'inline-block', 'none']
			expect(marks.map((mark) => readStyle(mark, 'display'))).toEqual(marked)
			const inputs = [...form.querySelectorAll('input')]
			for (const index of [2, 3, 4]) requireValue(inputs[index]).click()
			expect(inputs.map(({ checked }) => checked)).toEqual([false, false, true, true, false, false])
			expect(marks.map((mark) => readStyle(mark, 'display'))).toEqual(marked)
			form.reset()
			expect(inputs.map(({ checked }) => checked)).toEqual(
				marked.map((display) => display === 'inline-block'),
			)
		},
	)
})

import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import themes from '../../../../dist/src/styles/themes/index.css?raw'
import partial from '../../../../src/styles/components/_touch.scss?inline'
import { createTeardown } from '@orkestrel/test'
import { adoptSheet, readStyle, releaseMedia, render, stageMedia } from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()
const TOUCH = CLASS_NAMES.veneer.components.form.touch
const FIELDS =
	'<input class="form-control form-control-sm" aria-label="Berth">' +
	'<textarea class="form-control form-control-sm" aria-label="Note"></textarea>' +
	'<select class="form-select form-select-sm" aria-label="Rows"><option>10</option></select>' +
	'<div class="input-group input-group-sm"><span class="input-group-text">kg</span><input class="form-control" aria-label="Weight"></div>'

describe('touch components', () => {
	afterEach(async () => {
		await releaseMedia()
		return teardown.destroy()
	})

	it('writes the touch component partial in one components block, beside a planted bootstrap control', () => {
		const control = partial.replace('@layer components', '@layer bootstrap')
		expect(control).not.toBe(partial)
		const readings = [partial, control].map((text) => {
			const adopted = adoptSheet(text)
			try {
				return {
					blocks: readAtPlacement(adopted.sheet),
					layers: [...new Set(readPlacement(adopted.sheet).map(({ layer }) => layer))],
				}
			} finally {
				adopted.release()
			}
		})
		expect(readings).toEqual(
			['components', 'bootstrap'].map((name) => ({
				blocks: [{ keyword: '@layer', name, layer: undefined }],
				layers: [name],
			})),
		)
	})

	it.each([
		{ pointer: 'coarse', size: '16px' },
		{ pointer: 'fine', size: '14px' },
	] as const)(
		'gives each small field of a form-touch host $size under a $pointer pointer, where a field outside it keeps 14px',
		async ({ pointer, size }) => {
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			await stageMedia({ pointer })
			const surface = render(`<div class="${TOUCH}">${FIELDS}</div><div data-stock>${FIELDS}</div>`)
			teardown.add(() => surface.remove())
			const sizes = [
				`.${TOUCH} :is(input, textarea, select)`,
				'[data-stock] :is(input, textarea, select)',
				'.input-group-text',
			].map((selector) =>
				Array.from(surface.querySelectorAll(selector), (part) => readStyle(part, 'font-size')),
			)
			expect(sizes).toEqual([
				[size, size, size, size],
				['14px', '14px', '14px', '14px'],
				['14px', '14px'],
			])
		},
	)
})

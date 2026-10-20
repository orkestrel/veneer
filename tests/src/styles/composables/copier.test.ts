import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import themes from '../../../../dist/src/styles/themes/index.css?raw'
import partial from '../../../../src/styles/composables/_copier.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import {
	adoptSheet,
	matchesColor,
	readContrast,
	readStyle,
	readToken,
	releaseMedia,
	render,
	stageMedia,
} from '@orkestrel/test/browser'
import { afterEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { CONTRAST_LOOKS } from '../../../setupBrowser.js'
import { readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()
afterEach(() => teardown.destroy())

describe('copier composables', () => {
	it('places only copied-state chrome in composables', () => {
		const adopted = adoptSheet(partial)
		teardown.add(() => adopted.release())
		expect(readAtPlacement(adopted.sheet)).toContainEqual({
			keyword: '@layer',
			name: 'composables',
			layer: undefined,
		})
		const rules = readPlacement(adopted.sheet)
		expect(rules.length).toBeGreaterThan(0)
		expect(
			rules.every(
				({ layer, selector }) => layer === 'composables' && selector.includes('[data-vn-copied]'),
			),
		).toBe(true)
	})

	it.each(CONTRAST_LOOKS)(
		'paints a copied outline button on the success surface at 4.5:1, under the pointer too, in $name',
		async (look) => {
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			// Bootstrap eases a button's fill, so each reading waits on no transition.
			await stageMedia({ motion: false })
			teardown.add(() => releaseMedia())
			for (const scope of ['', 'contrast-outline']) {
				for (const surface of ['bg-body', 'bg-body-tertiary']) {
					const fixture = render(
						`<section data-bs-theme="${look.mode}" data-vn-theme="${look.pack ? 'one-half' : 'default'}" class="bg-body text-body"><span>Park pointer</span><div class="${surface} ${scope} p-3"><button type="button" class="btn btn-outline-success" data-vn-copied>Copied</button><button type="button" class="btn btn-outline-success">Resting</button></div></section>`,
					)
					try {
						const [copied, resting] = Array.from(fixture.querySelectorAll('button'))
						const button = requireValue(copied)
						const label = `${look.name} ${surface} ${scope || 'plain'}`
						for (const state of ['rest', 'hover']) {
							if (state === 'hover')
								await page.getByRole('button', { name: 'Copied', exact: true }).hover()
							expect(
								matchesColor(
									readStyle(button, 'background-color'),
									readToken(button, '--bs-success-bg-subtle'),
								),
								`${label} ${state} success surface`,
							).toBe(true)
							expect(readContrast(button), `${label} ${state} label`).toBeGreaterThanOrEqual(4.5)
						}
						await page.getByText('Park pointer', { exact: true }).hover()
						expect(readStyle(requireValue(resting), 'background-color'), `${label} rest`).toBe(
							'rgba(0, 0, 0, 0)',
						)
						button.classList.add('active')
						expect(
							matchesColor(
								readStyle(button, 'background-color'),
								readToken(button, '--bs-success-bg-subtle'),
							),
							`${label} press keeps the variant paint`,
						).toBe(false)
					} finally {
						fixture.remove()
					}
				}
			}
		},
	)
})

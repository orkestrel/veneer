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
describe('copier composables', () => {
	afterEach(() => teardown.destroy())

	it('places only copied-state and failed-state chrome in composables', () => {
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
				({ layer, selector }) =>
					layer === 'composables' &&
					(selector.includes('.btn-outline-success[data-vn-copied]') ||
						selector.includes('.btn-outline-danger[data-vn-failed]')),
			),
		).toBe(true)
		// Each result keys its own surface: neither attribute pairs with the other result's class.
		expect(rules.some(({ selector }) => selector.includes('[data-vn-failed]'))).toBe(true)
		expect(rules.some(({ selector }) => selector.includes('[data-vn-copied]'))).toBe(true)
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
						const hovered = page.getByRole('button', { name: 'Copied', exact: true })
						for (const { state, target } of [
							{ state: 'rest', target: undefined },
							{ state: 'hover', target: hovered },
						]) {
							await target?.hover()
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

	it.each(CONTRAST_LOOKS)(
		'paints a failed outline button on the danger surface at 4.5:1, under the pointer too, in $name',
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
						`<section data-bs-theme="${look.mode}" data-vn-theme="${look.pack ? 'one-half' : 'default'}" class="bg-body text-body"><span>Park pointer</span><div class="${surface} ${scope} p-3"><button type="button" class="btn btn-outline-danger" data-vn-failed>Failed</button><button type="button" class="btn btn-outline-danger">Resting</button></div></section>`,
					)
					try {
						const [failed, resting] = Array.from(fixture.querySelectorAll('button'))
						const button = requireValue(failed)
						const label = `${look.name} ${surface} ${scope || 'plain'}`
						const hovered = page.getByRole('button', { name: 'Failed', exact: true })
						for (const { state, target } of [
							{ state: 'rest', target: undefined },
							{ state: 'hover', target: hovered },
						]) {
							await target?.hover()
							expect(
								matchesColor(
									readStyle(button, 'background-color'),
									readToken(button, '--bs-danger-bg-subtle'),
								),
								`${label} ${state} danger surface`,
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
								readToken(button, '--bs-danger-bg-subtle'),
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

	it.each(CONTRAST_LOOKS)(
		'reads a failed danger fill at 4.5:1, under the pointer too, in $name',
		async (look) => {
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			await stageMedia({ motion: false })
			teardown.add(() => releaseMedia())
			for (const surface of ['bg-body', 'bg-body-tertiary']) {
				const fixture = render(
					`<section data-bs-theme="${look.mode}" data-vn-theme="${look.pack ? 'one-half' : 'default'}" class="bg-body text-body"><span>Park pointer</span><div class="${surface} p-3"><button type="button" class="btn btn-danger" data-vn-failed>Failed</button></div></section>`,
				)
				try {
					const button = requireValue(fixture.querySelector('button'))
					const hovered = page.getByRole('button', { name: 'Failed', exact: true })
					for (const { state, target } of [
						{ state: 'rest', target: undefined },
						{ state: 'hover', target: hovered },
					]) {
						await target?.hover()
						expect(
							readContrast(button),
							`${look.name} ${surface} ${state} fill label`,
						).toBeGreaterThanOrEqual(4.5)
					}
					await page.getByText('Park pointer', { exact: true }).hover()
				} finally {
					fixture.remove()
				}
			}
		},
	)

	it('paints a button that carries the failed attribute without the danger outline class as stock, in every look', async () => {
		for (const text of [bootstrap, styles, themes]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		await stageMedia({ motion: false })
		teardown.add(() => releaseMedia())
		for (const look of CONTRAST_LOOKS) {
			// The fixture carries no copier engine and no host attribute: the attribute is set by hand.
			const fixture = render(
				`<section data-bs-theme="${look.mode}" data-vn-theme="${look.pack ? 'one-half' : 'default'}" class="bg-body text-body p-3"><button type="button" class="btn btn-outline-primary" data-vn-failed>Failed outline</button><button type="button" class="btn btn-outline-primary">Stock outline</button><button type="button" class="btn btn-outline-success" data-vn-failed>Failed success</button><button type="button" class="btn btn-outline-success">Stock success</button><button type="button" class="btn btn-danger" data-vn-failed>Failed fill</button><button type="button" class="btn btn-danger">Stock fill</button></section>`,
			)
			try {
				for (const variant of ['btn-outline-primary', 'btn-outline-success', 'btn-danger']) {
					const failed = requireValue(fixture.querySelector(`.${variant}[data-vn-failed]`))
					const stock = requireValue(fixture.querySelector(`.${variant}:not([data-vn-failed])`))
					for (const property of ['color', 'background-color', 'border-top-color'])
						expect(readStyle(failed, property), `${look.name} ${variant} ${property}`).toBe(
							readStyle(stock, property),
						)
				}
			} finally {
				fixture.remove()
			}
		}
	})

	it('paints a button that carries the copied attribute without the success outline class as stock, in every look', async () => {
		for (const text of [bootstrap, styles, themes]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		await stageMedia({ motion: false })
		teardown.add(() => releaseMedia())
		for (const look of CONTRAST_LOOKS) {
			// The fixture carries no copier engine and no host attribute: the attribute is set by hand.
			const fixture = render(
				`<section data-bs-theme="${look.mode}" data-vn-theme="${look.pack ? 'one-half' : 'default'}" class="bg-body text-body p-3"><button type="button" class="btn btn-outline-primary" data-vn-copied>Copied outline</button><button type="button" class="btn btn-outline-primary">Stock outline</button><button type="button" class="btn btn-primary" data-vn-copied>Copied fill</button><button type="button" class="btn btn-primary">Stock fill</button></section>`,
			)
			try {
				for (const variant of ['btn-outline-primary', 'btn-primary']) {
					const copied = requireValue(fixture.querySelector(`.${variant}[data-vn-copied]`))
					const stock = requireValue(fixture.querySelector(`.${variant}:not([data-vn-copied])`))
					for (const property of ['color', 'background-color', 'border-top-color'])
						expect(readStyle(copied, property), `${look.name} ${variant} ${property}`).toBe(
							readStyle(stock, property),
						)
				}
			} finally {
				fixture.remove()
			}
		}
	})
})

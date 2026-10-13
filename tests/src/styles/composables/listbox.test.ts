import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import themes from '../../../../dist/src/styles/themes/index.css?raw'
import partial from '../../../../src/styles/composables/_listbox.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import {
	matchesColor,
	measureContrast,
	parseColor,
	parseCSSColor,
	readStyle,
	readToken,
	releaseMedia,
	render,
	stageMedia,
} from '@orkestrel/test/browser'
import { afterEach, describe, expect, it } from 'vitest'
import { adoptSheet, readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()
afterEach(() => teardown.destroy())

describe('listbox composables', () => {
	it('writes the listbox composable partial in one composables block, beside a planted bootstrap control', () => {
		const control = partial.replace('@layer composables', '@layer bootstrap')
		expect(control).not.toBe(partial)
		const readings = [partial, control].map((text) => {
			const adopted = adoptSheet(text)
			try {
				return {
					blocks: readAtPlacement(adopted.sheet).filter(({ keyword }) => keyword === '@layer'),
					layers: [...new Set(readPlacement(adopted.sheet).map(({ layer }) => layer))],
				}
			} finally {
				adopted.release()
			}
		})
		expect(readings).toEqual([
			{
				blocks: [{ keyword: '@layer', name: 'composables', layer: undefined }],
				layers: ['composables'],
			},
			{
				blocks: [{ keyword: '@layer', name: 'bootstrap', layer: undefined }],
				layers: ['bootstrap'],
			},
		])
	})

	it('paints the active option and matched text at 4.5:1 in light, dark, One Half light, and One Half dark', () => {
		for (const text of [bootstrap, styles, themes]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			'<section><div data-vn-autocomplete><div class="dropdown-menu d-block position-static"><div role="option" class="dropdown-item" data-vn-active>Gdańsk</div><div role="option" class="dropdown-item" aria-selected="true">Gdynia</div></div></div><div class="dropdown-menu d-block position-static"><div role="option" class="dropdown-item" data-vn-active>Outside</div></div></section>',
		)
		teardown.add(() => fixture.remove())
		const surface = requireValue(fixture.firstElementChild)
		const [active, selected, outside] = Array.from(
			fixture.querySelectorAll<HTMLElement>('[role="option"]'),
		)
		const readings: unknown[] = []
		for (const pack of ['', 'one-half']) {
			surface.setAttribute('data-vn-theme', pack === '' ? 'default' : pack)
			for (const mode of ['light', 'dark']) {
				surface.setAttribute('data-bs-theme', mode)
				const option = requireValue(active)
				const ink = requireValue(parseColor(readStyle(option, 'color')))
				const fill = requireValue(parseColor(readStyle(option, 'background-color')))
				const mark = requireValue(parseColor(readStyle(option, 'color', '::highlight(vn-match)')))
				const back = requireValue(
					parseColor(readStyle(option, 'background-color', '::highlight(vn-match)')),
				)
				readings.push([
					pack,
					mode,
					matchesColor(ink, readToken(option, '--bs-dropdown-link-active-color')),
					matchesColor(fill, readToken(option, '--bs-dropdown-link-active-bg')),
					matchesColor(fill, readToken(option, '--bs-primary')),
					matchesColor(mark, readToken(option, '--bs-highlight-color')),
					matchesColor(back, readToken(option, '--bs-highlight-bg')),
					measureContrast(ink, fill) >= 4.5,
					measureContrast(mark, back) >= 4.5,
					readStyle(requireValue(selected), 'background-color'),
					readStyle(requireValue(outside), 'background-color'),
					readStyle(requireValue(outside), 'background-color', '::highlight(vn-match)'),
				])
			}
		}
		expect(readings).toEqual(
			['', 'one-half'].flatMap((pack) =>
				['light', 'dark'].map((mode) => [
					pack,
					mode,
					true,
					true,
					true,
					true,
					true,
					true,
					true,
					'rgba(0, 0, 0, 0)',
					'rgba(0, 0, 0, 0)',
					'rgba(0, 0, 0, 0)',
				]),
			),
		)
	})

	it('paints the active option in Highlight under forced colors while a background-only control loses its mark', async () => {
		teardown.add(() => releaseMedia())
		const dependency = adoptSheet(bootstrap)
		teardown.add(() => dependency.release())
		const control = partial.replace(/@media \(forced-colors: active\) \{[\s\S]*\}\s*\}\s*$/u, '}\n')
		expect(control).not.toBe(partial)
		const changed = adoptSheet(control)
		teardown.add(() => changed.release())
		const fixture = render(
			'<div data-vn-autocomplete><div class="dropdown-menu d-block position-static"><div role="option" class="dropdown-item" data-vn-active>Gdańsk</div></div></div>',
		)
		teardown.add(() => fixture.remove())
		const option = requireValue(fixture.querySelector<HTMLElement>('[data-vn-active]'))
		await stageMedia({ forced: true })
		expect(parseColor(readStyle(option, 'background-color'))).not.toEqual(
			parseCSSColor('Highlight'),
		)
		changed.release()
		const correct = adoptSheet(styles)
		teardown.add(() => correct.release())
		expect(parseColor(readStyle(option, 'background-color'))).toEqual(parseCSSColor('Highlight'))
		expect(parseColor(readStyle(option, 'color'))).toEqual(parseCSSColor('HighlightText'))
	})
})

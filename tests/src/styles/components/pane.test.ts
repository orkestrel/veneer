import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import partial from '../../../../src/styles/components/_pane.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import { adoptSheet, readStyle, render } from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { flattenRules, readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()
const COLUMNS = 'row-cols-1 row-cols-pane-sm-2 row-cols-pane-md-3 row-cols-pane-lg-4'
const CELLS = '<div>LF-2041</div>'.repeat(12)

describe('pane components', () => {
	afterEach(() => teardown.destroy())

	it('names the pane and its three column classes and writes the pane component partial in one components block, beside a planted bootstrap control', () => {
		expect(CLASS_NAMES.veneer.components.pane).toBe('pane')
		expect(CLASS_NAMES.veneer.components.row.cols.pane).toStrictEqual({
			sm: { '2': 'row-cols-pane-sm-2' },
			md: { '3': 'row-cols-pane-md-3' },
			lg: { '4': 'row-cols-pane-lg-4' },
		})
		const control = partial.replace('@layer components', '@layer bootstrap')
		expect(control).not.toBe(partial)
		const readings = [partial, control].map((text) => {
			const adopted = adoptSheet(text)
			try {
				return {
					blocks: readAtPlacement(adopted.sheet),
					layers: [...new Set(readPlacement(adopted.sheet).map(({ layer }) => layer))],
					rules: flattenRules(adopted.sheet).map(({ selector, context }) => [selector, context]),
				}
			} finally {
				adopted.release()
			}
		})
		expect(readings).toEqual(
			['components', 'bootstrap'].map((name) => ({
				blocks: [{ keyword: '@layer', name, layer: undefined }],
				layers: [name],
				rules: [
					['.pane', ''],
					['.row-cols-pane-sm-2 > *', '@container vn-pane (min-width: 576px)'],
					['.row-cols-pane-md-3 > *', '@container vn-pane (min-width: 768px)'],
					['.row-cols-pane-lg-4 > *', '@container vn-pane (min-width: 992px)'],
				],
			})),
		)
	})

	it('steps a row through one, two, three, and four columns at the edges of the breakpoints of its pane in one window, takes the nearest pane, and keeps one column outside any pane', () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const row = `<div class="row ${COLUMNS}">${CELLS}</div>`
		const widths = [575, 576, 767, 768, 991, 992]
		const fixture = render(
			widths
				.map((width) => `<div class="pane" style="inline-size: ${width}px">${row}</div>`)
				.join('') +
				`<div class="pane" style="inline-size: 1200px"><div class="pane" style="inline-size: 600px">${row}</div></div>` +
				`<div style="inline-size: 1200px">${row}</div>`,
		)
		teardown.add(() => fixture.remove())
		expect(
			[...fixture.querySelectorAll('.row')].map((host) => {
				const top = requireValue(host.firstElementChild).getBoundingClientRect().top
				return [...host.children].filter((cell) => cell.getBoundingClientRect().top === top).length
			}),
		).toStrictEqual([1, 2, 2, 3, 3, 4, 2, 1])
		expect(readStyle(requireValue(fixture.querySelector('.pane')), 'container-name')).toBe(
			'vn-pane',
		)
	})
})

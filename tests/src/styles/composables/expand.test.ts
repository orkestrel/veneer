import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import partial from '../../../../src/styles/composables/_expand.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import {
	adoptSheet,
	matchesColor,
	readStyle,
	readToken,
	releaseMedia,
	releasePointer,
	render,
	stageMedia,
} from '@orkestrel/test/browser'
import { afterEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { readAtPlacement, readPlacement, readSortMark } from '../../../setupStyles.js'

const teardown = createTeardown()
// One record with its row Details toggle, and a page toggle in the table's caption.
const MARKUP =
	'<table class="table caption-top" data-vn-table><caption><button type="button" class="btn btn-sm btn-outline-secondary" data-table-expand="page" aria-expanded="false">Open all</button></caption><thead><tr><th scope="col">Title</th><th scope="col">Open</th></tr></thead><tbody><tr data-table-key="WK-101"><th scope="row">Navigation labels</th><td><button type="button" class="btn btn-sm btn-outline-secondary" data-table-expand aria-expanded="false">Details</button></td></tr></tbody></table>'

describe('expand composables', () => {
	afterEach(() => teardown.destroy())

	it('writes the expand partial in one composables block scoped to the table', () => {
		const adopted = adoptSheet(partial)
		teardown.add(() => adopted.release())
		expect(readAtPlacement(adopted.sheet)).toEqual([
			{ keyword: '@layer', name: 'composables', layer: undefined },
		])
		expect(
			readPlacement(adopted.sheet).every(
				({ layer, selector }) => layer === 'composables' && selector.startsWith('[data-vn-table]'),
			),
		).toBe(true)
	})

	it('points a row toggle chevron toward the reading direction and down while open, in the button text color', async () => {
		// Reduced motion settles each turn at once, so the reading takes the end state.
		teardown.add(() => releaseMedia())
		await stageMedia({ motion: false })
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(MARKUP)
		teardown.add(() => fixture.remove())
		const table = requireValue(fixture.querySelector('table'))
		const toggle = requireValue(table.querySelector<HTMLElement>('tbody button'))
		const readings: unknown[] = []
		for (const direction of ['ltr', 'rtl'])
			for (const expanded of ['false', 'true']) {
				table.dir = direction
				toggle.setAttribute('aria-expanded', expanded)
				const { content, current, vertex } = readSortMark(toggle)
				readings.push([direction, expanded, content !== 'none', current, vertex])
			}
		expect(readings).toEqual([
			['ltr', 'false', true, true, 'right'],
			['ltr', 'true', true, true, 'down'],
			['rtl', 'false', true, true, 'left'],
			['rtl', 'true', true, true, 'down'],
		])
		// The page toggle draws no row chevron, and the row toggle keeps its text as its name.
		expect(
			readStyle(requireValue(table.querySelector('caption button')), 'content', '::after'),
		).toBe('none')
		expect(
			page.getByRole('button', { name: 'Details', exact: true }).elements().includes(toggle),
		).toBe(true)
	})

	it('paints a detail cell on the tertiary surface, which neither a hover nor a stripe paints over, beside a keyed row that takes both', async () => {
		teardown.add(() => releasePointer())
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		for (const theme of ['light', 'dark']) {
			// The detail row is the third row, so `table-striped` would stripe it.
			const fixture = render(
				`<table class="table table-striped table-hover" data-vn-table data-bs-theme="${theme}"><tbody><tr data-table-key="WK-101"><th scope="row">Navigation labels</th><td>Open</td></tr><tr data-table-key="WK-102"><th scope="row">Pier lighting</th><td>Open</td></tr><tr><td colspan="2"><div class="collapse show">Filed by the harbor office.</div></td></tr></tbody></table>`,
			)
			try {
				const [first, , detail] = requireValue(fixture.querySelector('table')).rows
				const cell = requireValue(detail?.cells[0])
				const keyed = requireValue(first?.cells[0])
				const surface = readToken(cell, '--bs-tertiary-bg')
				// Bootstrap paints a cell's stripe and hover as an inset shadow over its fill, so each
				// keyed reading takes the shadow's color, which leads the resolved value. At rest, over the
				// detail cell, and over the keyed row, the detail cell keeps its fill and paints no shadow,
				// while the keyed row takes the stripe and then the hover.
				const shades: string[] = []
				const targets = [undefined, cell, first?.cells[1]].map(
					(element) => element && page.elementLocator(element),
				)
				for (const target of targets) {
					await target?.hover()
					expect(matchesColor(readStyle(cell, 'background-color'), surface), `${theme}`).toBe(true)
					expect(readStyle(cell, 'box-shadow'), `${theme}`).toBe('none')
					const shadow = readStyle(keyed, 'box-shadow')
					shades.push(shadow.slice(0, shadow.indexOf(')') + 1))
				}
				const stripe = readToken(keyed, '--bs-table-striped-bg')
				const hover = readToken(keyed, '--bs-table-hover-bg')
				expect(
					[stripe, stripe, hover].map((shade, index) => matchesColor(shades[index] ?? '', shade)),
					`${theme}`,
				).toEqual([true, true, true])
			} finally {
				fixture.remove()
			}
		}
	})

	it('turns the chevron over the accordion transition and leaves it still under reduced motion', async () => {
		teardown.add(() => releaseMedia())
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(MARKUP)
		teardown.add(() => fixture.remove())
		const toggle = requireValue(fixture.querySelector<HTMLElement>('tbody button'))
		const readings: unknown[] = []
		for (const motion of [true, false]) {
			await stageMedia({ motion })
			readings.push([
				motion,
				readStyle(toggle, 'transition-property', '::after'),
				readStyle(toggle, 'transition-duration', '::after'),
				readStyle(toggle, 'transition-timing-function', '::after'),
			])
		}
		expect(readings).toEqual([
			[true, 'transform', '0.2s', 'ease-in-out'],
			[false, 'none', '0s', 'ease'],
		])
	})
})

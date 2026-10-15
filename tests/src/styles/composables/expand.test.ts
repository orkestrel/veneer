import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import partial from '../../../../src/styles/composables/_expand.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import { readStyle, releaseMedia, render, stageMedia } from '@orkestrel/test/browser'
import { afterEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { adoptSheet, readAtPlacement, readPlacement, readSortMark } from '../../../setupStyles.js'

const teardown = createTeardown()
afterEach(() => teardown.destroy())

// One record with its row Details toggle, and a page toggle in the table's caption.
const MARKUP =
	'<table class="table caption-top" data-vn-table><caption><button type="button" class="btn btn-sm btn-outline-secondary" data-table-expand="page" aria-expanded="false">Open all</button></caption><thead><tr><th scope="col">Title</th><th scope="col">Open</th></tr></thead><tbody><tr data-table-key="WK-101"><th scope="row">Navigation labels</th><td><button type="button" class="btn btn-sm btn-outline-secondary" data-table-expand aria-expanded="false">Details</button></td></tr></tbody></table>'

describe('expand composables', () => {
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

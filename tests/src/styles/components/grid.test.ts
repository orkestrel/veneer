import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import partial from '../../../../src/styles/components/_grid.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import { adoptSheet, readStyle, readToken, render } from '@orkestrel/test/browser'
import { CLASS_NAMES, TOKEN_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()
const FIT = CLASS_NAMES.veneer.components.row.cols.fit
const MINIMUM = TOKEN_NAMES.veneer.row.cols.min

describe('grid components', () => {
	afterEach(() => teardown.destroy())

	it('writes the grid partial in one components block keyed on the opt-in class, beside a planted bootstrap control', () => {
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
				selectors: [`.${FIT}`],
			})),
		)
	})

	it.each([
		{ width: 200, columns: 1 },
		{ width: 520, columns: 1 },
		{ width: 540, columns: 2 },
		{ width: 820, columns: 3 },
		{ width: 1400, columns: 5 },
	])(
		'fits $columns columns of 16rem or more in a container $width px wide, fills the row, and keeps the stock gutters',
		({ width, columns }) => {
			for (const text of [bootstrap, styles]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const cells = '<div class="col"><div class="card">Lane</div></div>'.repeat(10)
			const fixture = render(
				`<div class="p-3"><div class="row ${FIT} g-3">${cells}</div><div class="row row-cols-${columns} g-3">${cells}</div></div>`,
			)
			teardown.add(() => fixture.remove())
			const holder = requireValue(fixture.querySelector<HTMLElement>('.p-3'))
			holder.style.width = `${width + 32}px`
			const [fluid, stock] = [...holder.children].map((row) => {
				const box = row.getBoundingClientRect()
				return [...row.querySelectorAll('.card')].map((card) => {
					const rect = card.getBoundingClientRect()
					return [rect.left - box.left, rect.top - box.top, rect.width, rect.height].map((length) =>
						Math.round(length),
					)
				})
			})
			// A stock row of the same number of columns stands beside it, so the gutters and edges match.
			expect(fluid).toStrictEqual(stock)
			expect(new Set(fluid?.map(([left]) => left)).size).toBe(columns)
		},
	)

	it('stretches two cards over the whole row and takes another minimum from its token, where an unclassed row keeps one column', () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const cells = '<div class="col-12"><div class="card">Lane</div></div>'.repeat(2)
		const fixture = render(
			`<div><div class="row ${FIT} g-3">${cells}</div><div class="row g-3">${cells}</div></div>`,
		)
		teardown.add(() => fixture.remove())
		const holder = requireValue(fixture.querySelector<HTMLElement>('div'))
		holder.style.width = '1200px'
		const [fluid, plain] = [...holder.querySelectorAll<HTMLElement>('.row')]
		const row = requireValue(fluid)
		expect(readToken(row, MINIMUM)).toBe('16rem')
		for (const { minimum, width } of [
			{ minimum: '16rem', width: 608 },
			{ minimum: '40rem', width: 1216 },
		]) {
			row.style.setProperty(MINIMUM, minimum)
			expect(
				[...row.children].map((cell) => Math.round(cell.getBoundingClientRect().width)),
			).toStrictEqual([width, width])
		}
		expect(readStyle(requireValue(plain), 'display')).toBe('flex')
	})
})

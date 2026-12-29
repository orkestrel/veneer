import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import partial from '../../../../src/styles/components/_aligned.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import { adoptSheet, render } from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()
const LONG = 'Refrigerated loads from Gdańsk to Lisbon through the winter closure of the coast road'
// Each card holds its longest row in another place, and the last card holds no footer.
const CARDS = [
	['Solo', ['Ten lanes', LONG, 'Email'], 'Choose'],
	['Team', [LONG, 'Two desks', 'Phone'], 'Choose'],
	[LONG, ['Every lane', 'Five desks', LONG], undefined],
] as const

describe('aligned components', () => {
	afterEach(() => teardown.destroy())

	it('names the class and writes the aligned component partial in one components block, beside a planted bootstrap control', () => {
		expect(CLASS_NAMES.veneer.components.list.group.subgrid).toBe('list-group-subgrid')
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
				selectors: [
					'.card-subgrid:has(> .list-group-subgrid), .row-cols-fit > :has(> .card-subgrid > .list-group-subgrid)',
					'.card-subgrid > .list-group-subgrid',
					'.card-subgrid > .list-group-subgrid ~ .card-footer',
				],
			})),
		)
	})

	it('stands each list row level with the same row of every card in the line, with the header over them and the footer under them, where a list with no class stands apart', () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const rows = ['list-group-subgrid', ''].map((name) => {
			const cells = CARDS.map(
				([header, entries, footer]) =>
					`<div class="col"><div class="card card-subgrid"><div class="card-header">${header}</div><ul class="list-group list-group-flush ${name}">${entries.map((entry) => `<li class="list-group-item">${entry}</li>`).join('')}</ul>${footer === undefined ? '' : `<div class="card-footer">${footer}</div>`}</div></div>`,
			).join('')
			return `<div class="row row-cols-fit g-3">${cells}</div>`
		})
		const fixture = render(`<div>${rows.join('')}</div>`)
		teardown.add(() => fixture.remove())
		const holder = requireValue(fixture.querySelector<HTMLElement>('div'))
		holder.style.width = '900px'
		const readings = [...holder.children].map((row) =>
			['.card', 'li:nth-child(1)', 'li:nth-child(2)', 'li:nth-child(3)', '.card-footer'].map(
				(selector) =>
					new Set(
						[...row.querySelectorAll(selector)].map((part) => {
							const box = part.getBoundingClientRect()
							return `${Math.round(box.top)} ${Math.round(box.height)}`
						}),
					).size,
			),
		)
		expect(readings[0]).toStrictEqual([1, 1, 1, 1, 1])
		// Control: the rows of a plain list follow the text of their own card.
		expect(requireValue(readings[1]).slice(1, 4)).not.toContain(1)

		// Each part meets the next, so the tracks no row takes add no space.
		const card = requireValue(holder.querySelector('.card'))
		const parts = [...card.querySelectorAll('.card-header, li, .card-footer')].map((part) =>
			part.getBoundingClientRect(),
		)
		expect(parts).toHaveLength(5)
		expect(
			parts.slice(1).filter((box, index) => Math.abs(box.top - (parts[index]?.bottom ?? 0)) > 1),
		).toStrictEqual([])

		// One column leaves each card at its own height, with the gutter between the cards.
		holder.style.width = '320px'
		const cards = [...requireValue(holder.firstElementChild).querySelectorAll('.card')].map(
			(entry) => entry.getBoundingClientRect(),
		)
		expect(
			cards.slice(1).map((box, index) => Math.round(box.top - (cards[index]?.bottom ?? 0))),
		).toStrictEqual([16, 16])
		expect(
			[...holder.querySelectorAll('li')].filter((entry) => entry.scrollWidth > entry.clientWidth),
		).toStrictEqual([])
	})

	it('holds ten rows between the header and the footer with no row over another, where an eleventh row lies over its neighbor', () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const readings = [10, 11].map((count) => {
			const fixture = render(
				`<div class="row row-cols-fit g-3"><div class="col"><div class="card card-subgrid"><div class="card-header">Team</div><ul class="list-group list-group-flush list-group-subgrid">${Array.from({ length: count }, (_, index) => `<li class="list-group-item">Lane ${index + 1}</li>`).join('')}</ul><div class="card-footer">Choose</div></div></div></div>`,
			)
			teardown.add(() => fixture.remove())
			const parts = [...fixture.querySelectorAll('.card-header, li, .card-footer')]
			const boxes = parts.map((part) => part.getBoundingClientRect())
			const strays = parts.slice(1).filter((_, index) => {
				const box = boxes[index + 1]
				return !box || box.height < 20 || box.top < (boxes[index]?.bottom ?? 0) - 1
			})
			return [parts.length, strays.map((part) => part.textContent)]
		})
		expect(readings).toStrictEqual([
			[12, []],
			[13, ['Lane 11']],
		])
	})
})

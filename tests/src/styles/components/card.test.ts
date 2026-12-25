import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import partial from '../../../../src/styles/components/_card.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import { adoptSheet, readStyle, render } from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()
const FIT = CLASS_NAMES.veneer.components.row.cols.fit
const SUBGRID = CLASS_NAMES.veneer.components.card.subgrid
const LONG = 'Refrigerated loads from Gdańsk to Lisbon through the winter closure of the coast road'
// A long header, a long body, and a card with no footer, so every section has a tallest card.
const CARDS = [
	[LONG, 'One stop.', '148.00'],
	[
		'Oslo',
		`${LONG}. ${LONG}.`,
		'162.20 with the ferry crossing and one night of storage at the quay',
	],
	['Kiel', 'Two stops.', undefined],
] as const

describe('card components', () => {
	afterEach(() => teardown.destroy())

	it('writes the card partial in one components block keyed on the opt-in class, beside a planted bootstrap control', () => {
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
					`.${SUBGRID}, .${FIT} > :has(> .${SUBGRID})`,
					`.${SUBGRID} > .card-header`,
					`.${SUBGRID} > .card-body`,
					`.${SUBGRID} > .card-footer`,
				],
			})),
		)
	})

	it('lines up the header, body, and footer of the cards in each line of a fitted row, a card with no footer included, where cards without the class stand apart', () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const rows = [SUBGRID, 'h-100'].map((name) => {
			const cells = CARDS.map(
				([header, body, footer]) =>
					`<div class="col"><div class="card ${name}"><div class="card-header">${header}</div><div class="card-body">${body}</div>${footer === undefined ? '' : `<div class="card-footer">${footer}</div>`}</div></div>`,
			).join('')
			return `<div class="row ${FIT} g-3">${cells}</div>`
		})
		const fixture = render(`<div>${rows.join('')}</div>`)
		teardown.add(() => fixture.remove())
		const holder = requireValue(fixture.querySelector<HTMLElement>('div'))
		holder.style.width = '900px'
		const readings = [...holder.children].map((row) =>
			['.card', '.card-header', '.card-body', '.card-footer'].map((selector) => [
				...new Set(
					[...row.querySelectorAll(selector)].map((part) => {
						const box = part.getBoundingClientRect()
						return `${Math.round(box.top)} ${Math.round(box.height)}`
					}),
				),
			]),
		)
		expect(readings[0]?.map((boxes) => boxes.length)).toStrictEqual([1, 1, 1, 1])
		// Control: a card without the class sizes its own header and body.
		expect(readings[1]?.map((boxes) => boxes.length)).toStrictEqual([1, 2, 3, 2])

		// Each part meets the next, so the shared rows add no space inside a card.
		const card = requireValue(holder.querySelector(`.${SUBGRID}`))
		const parts = [...card.children].map((part) => part.getBoundingClientRect())
		expect(
			parts.slice(1).map((box, index) => Math.round(box.top - (parts[index]?.bottom ?? 0))),
		).toStrictEqual([0, 0])
		expect(Math.round(card.getBoundingClientRect().height)).toBe(
			Math.round(parts.reduce((sum, box) => sum + box.height, 0)) + 2,
		)

		// One column leaves each card at its own height, with the gutter between the cards.
		holder.style.width = '320px'
		const cards = [...holder.querySelectorAll(`.${SUBGRID}`)].map((entry) =>
			entry.getBoundingClientRect(),
		)
		expect(new Set(cards.map((box) => Math.round(box.height))).size).toBe(3)
		expect(
			cards.slice(1).map((box, index) => Math.round(box.top - (cards[index]?.bottom ?? 0))),
		).toStrictEqual([16, 16])
		expect(readStyle(card, 'display')).toBe('grid')
	})
})

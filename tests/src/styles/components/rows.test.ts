import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import partial from '../../../../src/styles/components/_rows.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import { adoptSheet, readStyle, render } from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()
const ROWS = CLASS_NAMES.veneer.components.list.group.rows
const FLUSH = CLASS_NAMES.bootstrap.components.list.group.flush
const ACTIVE = CLASS_NAMES.bootstrap.composables.active
const LABELS = Object.freeze(['Charter party', 'Bill of lading', 'Survey report', 'Invoice'])
// The properties Bootstrap's sibling, edge, active, and flush rules set on a row.
const PROPERTIES = Object.freeze([
	'border-top-width',
	'border-right-width',
	'border-bottom-width',
	'border-left-width',
	'border-top-color',
	'border-top-left-radius',
	'border-top-right-radius',
	'border-bottom-right-radius',
	'border-bottom-left-radius',
	'margin-top',
	'margin-bottom',
	'z-index',
	'background-color',
])

describe('list group rows components', () => {
	afterEach(() => teardown.destroy())

	it('writes the rows partial in one components block keyed on the opt-in class, beside a planted bootstrap control', () => {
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
		const selectors = [
			`.${ROWS} > li`,
			`.${ROWS} > li:first-child`,
			`.${ROWS} > li:last-child`,
			`.${ROWS} > li + li > .list-group-item`,
			`.${ROWS} > li + li > .list-group-item.active, .${ROWS} > li + li > .list-group-item[aria-current]:not([aria-current="false"], [aria-current=""], .disabled, :disabled, .active)`,
			`.${ROWS}.${FLUSH} > li > .list-group-item`,
			`.${ROWS}.${FLUSH} > li:last-child > .list-group-item`,
		]
		expect(readings).toEqual([
			{
				blocks: [{ keyword: '@layer', name: 'components', layer: undefined }],
				layers: ['components'],
				selectors,
			},
			{
				blocks: [{ keyword: '@layer', name: 'bootstrap', layer: undefined }],
				layers: ['bootstrap'],
				selectors,
			},
		])
	})

	it.each(['plain', FLUSH])(
		'matches a stock group row for row in border, radius, margin, z-index, and box, at rest, with an active row, with a current row beside the stock active one, and with a focused row, in a %s group',
		(variant) => {
			for (const text of [bootstrap, styles]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const modifier = variant === FLUSH ? FLUSH : ''
			const buttons = LABELS.map(
				(label) =>
					`<button type="button" class="list-group-item list-group-item-action" aria-pressed="false">${label}</button>`,
			)
			const fixture = render(
				`<div class="p-3"><div class="list-group ${modifier}" role="group" aria-label="Stock documents">${buttons.join('')}</div><ul class="list-group ${ROWS} ${modifier} mt-3" aria-label="Documents">${buttons.map((button) => `<li>${button}</li>`).join('')}</ul></div>`,
			)
			teardown.add(() => fixture.remove())
			const groups = Array.from(requireValue(fixture.firstElementChild).children)
			const readings = ['rest', 'active', 'current', 'focused'].map((state) => {
				for (const [index, group] of groups.entries()) {
					const current = state === 'current' && index === 1
					const item = requireValue(group.querySelectorAll<HTMLElement>('.list-group-item')[2])
					item.classList.toggle(ACTIVE, state === 'active' || (state === 'current' && !current))
					item.setAttribute('aria-current', String(current))
					item.setAttribute('aria-pressed', String(state === 'active'))
				}
				// Each group reads while its own second row holds focus.
				return groups.map((group) => {
					const items = Array.from(group.querySelectorAll<HTMLElement>('.list-group-item'))
					if (state === 'focused') requireValue(items[1]).focus()
					const box = group.getBoundingClientRect()
					return [
						`${state} group ${box.width} ${box.height}`,
						...items.map((item) => {
							const rect = item.getBoundingClientRect()
							return [
								...PROPERTIES.map((property) => readStyle(item, property)),
								rect.left - box.left,
								rect.top - box.top,
								rect.width,
								rect.height,
							].join(' ')
						}),
					]
				})
			})
			for (const [stock, rows] of readings) expect(rows, `${variant}`).toEqual(stock)
			// The current row reads as the active row, and the other states read differently.
			expect(new Set(readings.map(([stock]) => stock?.slice(1).join('|'))).size).toBe(3)
			expect(readStyle(requireValue(fixture.querySelector('li')), 'display')).toBe('block')
		},
	)

	it('leaves a wrapped group without the class to Bootstrap alone', () => {
		const stock = adoptSheet(bootstrap)
		teardown.add(() => stock.release())
		const fixture = render(
			`<ul class="list-group" aria-label="Plain"><li><button type="button" class="list-group-item list-group-item-action">One</button></li><li><button type="button" class="list-group-item list-group-item-action active">Two</button></li><li><button type="button" class="list-group-item list-group-item-action">Three</button></li></ul><ul class="list-group ${FLUSH}" aria-label="Flush"><li><button type="button" class="list-group-item list-group-item-action">One</button></li><li><button type="button" class="list-group-item list-group-item-action">Two</button></li></ul>`,
		)
		teardown.add(() => fixture.remove())
		const [alone, added] = [false, true].map((loaded) => {
			if (loaded) {
				const adopted = adoptSheet(styles)
				teardown.add(() => adopted.release())
			}
			return Array.from(fixture.querySelectorAll<HTMLElement>('li, .list-group-item')).map(
				(element) => {
					const rect = element.getBoundingClientRect()
					return [
						...['display', ...PROPERTIES].map((property) => readStyle(element, property)),
						rect.top,
						rect.height,
					].join(' ')
				},
			)
		})
		expect(added).toEqual(alone)
		expect(alone?.[0]).toContain('list-item')
	})
})

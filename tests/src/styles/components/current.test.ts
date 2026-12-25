import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import themes from '../../../../dist/src/styles/themes/index.css?raw'
import { createTeardown, requireValue } from '@orkestrel/test'
import { adoptSheet, readStyle, render } from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { CONTRAST_LOOKS } from '../../../setupBrowser.js'

const teardown = createTeardown()
const STEPS = CLASS_NAMES.veneer.components.steps
const TIMELINE = CLASS_NAMES.veneer.components.timeline.base
const ACTIVE = CLASS_NAMES.bootstrap.composables.active
// The paint and geometry Bootstrap's `.active` rule and its sibling rules set on a row.
const PROPERTIES = Object.freeze([
	'color',
	'background-color',
	'border-top-color',
	'border-left-color',
	'border-top-width',
	'border-right-width',
	'border-bottom-width',
	'border-left-width',
	'margin-top',
	'margin-left',
	'font-weight',
	'z-index',
])

describe('current item components', () => {
	afterEach(() => teardown.destroy())

	it.each(CONTRAST_LOOKS)(
		'paints the current step equal to an .active control in color, fill, border, margin, weight, and row size, vertical at 390 and horizontal at 1280, in $name',
		async (look) => {
			const original = { width: innerWidth, height: innerHeight }
			teardown.add(() => page.viewport(original.width, original.height))
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const pack = look.pack ? ' data-vn-theme="one-half"' : ''
			// The control's middle step carries Bootstrap's `active` class alone, so no current-step rule
			// reaches it.
			const fixture = render(
				`<div data-bs-theme="${look.mode}"${pack} class="bg-body text-body p-3">${[
					'class="list-group-item" aria-current="step"',
					`class="list-group-item ${ACTIVE}"`,
				]
					.map(
						(middle) =>
							`<ol class="list-group list-group-numbered list-group-horizontal-sm ${STEPS} mb-3" aria-label="Shipment steps"><li class="list-group-item">Booked</li><li ${middle}>Loading</li><li class="list-group-item">Delivered</li></ol>`,
					)
					.join('')}</div>`,
			)
			teardown.add(() => fixture.remove())
			const lists = Array.from(fixture.querySelectorAll('ol'))
			const readings: Array<readonly string[]> = []
			for (const width of [390, 1280]) {
				await page.viewport(width, 800)
				expect(innerWidth).toBe(width)
				// The overlap reads the item against the step before it along the list's axis, so the earlier
				// step's derived check, which only the current list draws, moves no reading.
				readings.push(
					lists.map((list) => {
						const direction = readStyle(list, 'flex-direction')
						const before = requireValue(list.children[0]).getBoundingClientRect()
						const item = requireValue(list.children[1])
						const rect = item.getBoundingClientRect()
						return [
							width,
							direction,
							...PROPERTIES.map((property) => readStyle(item, property)),
							direction === 'row' ? rect.left - before.right : rect.top - before.bottom,
							rect.width,
							rect.height,
						].join(' ')
					}),
				)
			}
			console.info(`steps ${look.name}: ${JSON.stringify(readings)}`)
			// The current step reads as its control, in the vertical and the horizontal layout.
			for (const [current, control] of readings) expect(current).toEqual(control)
			expect(readings.map(([current]) => current?.split(' ').slice(0, 2).join(' '))).toEqual([
				'390 column',
				'1280 row',
			])
		},
	)

	it.each(CONTRAST_LOOKS)(
		"paints the Timeline's current row equal to an .active control, marker included, in $name",
		(look) => {
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const pack = look.pack ? ' data-vn-theme="one-half"' : ''
			const fixture = render(
				`<div data-bs-theme="${look.mode}"${pack} class="bg-body text-body p-3">${[
					'class="list-group-item" aria-current="step"',
					`class="list-group-item ${ACTIVE}"`,
				]
					.map(
						(middle) =>
							`<ol class="list-group list-group-flush ${TIMELINE} mb-3" aria-label="Shipment history"><li class="list-group-item"><strong>Booking confirmed</strong></li><li ${middle}><strong>Loading started</strong></li><li class="list-group-item"><strong>Sailed</strong></li></ol>`,
					)
					.join('')}</div>`,
			)
			teardown.add(() => fixture.remove())
			const [current, control] = Array.from(fixture.querySelectorAll('ol'), (list) => {
				const box = list.getBoundingClientRect()
				return Array.from(list.children, (item) => {
					const rect = item.getBoundingClientRect()
					return [
						...PROPERTIES.map((property) => readStyle(item, property)),
						readStyle(item, 'background-color', '::before'),
						rect.top - box.top,
						rect.height,
					].join(' ')
				})
			})
			console.info(`timeline ${look.name}: ${JSON.stringify(current?.[1])}`)
			expect(current).toEqual(control)
		},
	)
})

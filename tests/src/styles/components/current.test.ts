import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import themes from '../../../../dist/src/onehalf/index.css?raw'
import partial from '../../../../src/styles/components/_current.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import { adoptSheet, readStyle, render } from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { CONTRAST_LOOKS } from '../../../setupBrowser.js'
import { readRedeclarations } from '../../../setupStyles.js'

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
			const pack = look.pack ? ' data-vn-theme="onehalf"' : ''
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
			const pack = look.pack ? ' data-vn-theme="onehalf"' : ''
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

	it.each(CONTRAST_LOOKS)(
		'paints a current dropdown item equal to an .active control in color and fill, and keeps false, empty, disabled, and active items on their own paint, in $name',
		(look) => {
			for (const text of [bootstrap, styles, partial, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const pack = look.pack ? ' data-vn-theme="onehalf"' : ''
			const fixture = render(
				`<div data-bs-theme="${look.mode}"${pack} class="bg-body text-body p-3"><div class="dropdown-menu d-block position-static">` +
					'<a class="dropdown-item" href="#a" aria-current="page" data-case="page">Page</a>' +
					'<a class="dropdown-item" href="#b" aria-current="true" data-case="true">True</a>' +
					`<a class="dropdown-item ${ACTIVE}" href="#c" data-case="control">Control</a>` +
					'<a class="dropdown-item" href="#d" data-case="plain">Plain</a>' +
					'<a class="dropdown-item" href="#e" aria-current="false" data-case="false">False</a>' +
					'<a class="dropdown-item" href="#f" aria-current="" data-case="empty">Empty</a>' +
					'<a class="dropdown-item disabled" href="#g" aria-current="page" data-case="disabled-class">Disabled class</a>' +
					'<a class="dropdown-item disabled" href="#h" data-case="disabled-class-control">Disabled class control</a>' +
					'<button type="button" class="dropdown-item" disabled aria-current="page" data-case="disabled-attr">Disabled attr</button>' +
					'<button type="button" class="dropdown-item" disabled data-case="disabled-attr-control">Disabled attr control</button>' +
					`<a class="dropdown-item ${ACTIVE}" href="#i" aria-current="page" data-case="active">Active</a>` +
					'</div></div>',
			)
			teardown.add(() => fixture.remove())
			const painted = Object.fromEntries(
				Array.from(fixture.querySelectorAll<HTMLElement>('[data-case]'), (item) => [
					requireValue(item.dataset.case),
					['color', 'background-color'].map((property) => readStyle(item, property)),
				]),
			)
			expect(painted.page).toEqual(painted.control)
			expect(painted.true).toEqual(painted.control)
			expect(painted.page).not.toEqual(painted.plain)
			expect(painted.false).toEqual(painted.plain)
			expect(painted.empty).toEqual(painted.plain)
			expect(painted['disabled-class']).toEqual(painted['disabled-class-control'])
			expect(painted['disabled-attr']).toEqual(painted['disabled-attr-control'])
			expect(painted.active).toEqual(painted.control)
		},
	)

	it('admits the current dropdown item rule as a state addition in components with zero refusals', () => {
		const stock = adoptSheet(bootstrap)
		const owned = adoptSheet(partial)
		teardown.add(() => owned.release())
		teardown.add(() => stock.release())
		const entry = readRedeclarations(owned.sheet, stock.sheet).find(({ selector }) =>
			selector.startsWith('.dropdown-item'),
		)
		expect(entry).toMatchObject({
			selector:
				'.dropdown-item[aria-current]:not([aria-current="false"], [aria-current=""], .disabled, :disabled, .active)',
			layer: 'components',
			condition: 'all',
			admission: 'state',
			refusals: [],
		})
	})
})

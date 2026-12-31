import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import themes from '../../../../dist/src/onehalf/index.css?raw'
import highcontrast from '../../../../dist/src/highcontrast/index.css?raw'
import partial from '../../../../src/styles/components/_current.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import {
	adoptSheet,
	measureContrast,
	parseCSSColor,
	parseColor,
	readStyle,
	releaseMedia,
	render,
	stageMedia,
} from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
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

// Each pack draws the ring at its own width and opacity: the Default pack keeps Bootstrap's.
const RINGS = Object.freeze(
	['light', 'dark'].flatMap((mode) => [
		{ name: `Default ${mode}`, mode, theme: 'default', width: '4px', opacity: 0.5 },
		{ name: `One Half ${mode}`, mode, theme: 'onehalf', width: '2px', opacity: 1 },
		{ name: `High contrast ${mode}`, mode, theme: 'highcontrast', width: '2px', opacity: 1 },
	]),
)

describe('current item components', () => {
	afterEach(async () => {
		teardown.destroy()
		await releaseMedia()
	})

	it.each(RINGS)(
		'rings a button, a close button, and a link on an active and a current row in the white of the row, and leaves a contextual row, an open menu, and a resting row alone, in $name',
		async ({ mode, theme, width, opacity }) => {
			// The ring of a button fades in, so a reading at once sees no ring.
			for (const text of [
				bootstrap,
				styles,
				themes,
				highcontrast,
				'* { transition: none !important; }',
			]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const controls = Object.fromEntries(
				['active', 'current', 'menu', 'contextual', 'resting'].map((name) => [
					name,
					`<button class="btn btn-danger" type="button" data-ring="${name} button">Delete</button><button class="btn-close" type="button" aria-label="Close" data-ring="${name} close"></button><a href="#harbor" data-ring="${name} link">Pier</a>`,
				]),
			)
			const fixture = render(
				`<div data-bs-theme="${mode}" data-vn-theme="${theme}" class="bg-body text-body"><button type="button" data-start>Start</button><ul class="list-group"><li class="list-group-item active">${controls.active}</li><li class="list-group-item" aria-current="true">${controls.current}<div class="dropdown-menu show position-static">${controls.menu}</div></li><li class="list-group-item list-group-item-danger" aria-current="true">${controls.contextual}</li><li class="list-group-item">${controls.resting}</li></ul></div>`,
			)
			teardown.add(() => fixture.remove())
			requireValue(fixture.querySelector<HTMLElement>('[data-start]')).focus()
			const readings: string[] = []
			const contrasts: Array<{ readonly white: boolean; readonly ratio: number }> = []
			for (const target of fixture.querySelectorAll<HTMLElement>('[data-ring]')) {
				await userEvent.tab()
				expect(document.activeElement).toBe(target)
				const shadow = readStyle(target, 'box-shadow')
				const drawn = shadow === 'none' ? readStyle(target, 'outline-color') : shadow
				const color = requireValue(/^(?:rgba?|color)\([^)]*\)/u.exec(drawn))[0]
				const channels = requireValue(parseCSSColor(color, target))
				const white = channels.slice(0, 3).every((channel) => Math.round(channel) === 255)
				const drawnWidth =
					shadow === 'none'
						? readStyle(target, 'outline-width')
						: requireValue(shadow.slice(color.length).trim().split(' ')[3])
				readings.push(
					`${target.dataset.ring}: ${white ? `white ${channels[3].toFixed(1)}` : 'own'} ${drawnWidth}`,
				)
				const row = requireValue(target.closest('li'))
				contrasts.push({
					white,
					ratio: measureContrast(
						channels,
						parseColor(readStyle(row, 'background-color')) ?? [0, 0, 0, 1],
					),
				})
			}
			expect(readings).toStrictEqual(
				['active', 'current', 'menu', 'contextual', 'resting'].flatMap((name) =>
					['button', 'close', 'link'].map(
						(kind) =>
							`${name} ${kind}: ${name === 'active' || name === 'current' ? `white ${opacity.toFixed(1)}` : 'own'} ${width}`,
					),
				),
			)

			// Bootstrap's half opacity reads under 3:1, and the Default pack keeps Bootstrap's value.
			expect(
				contrasts
					.filter((reading) => reading.white)
					.map(({ ratio }) => ratio >= (theme === 'default' ? 1 : 3)),
			).toStrictEqual(Array.from({ length: 6 }, () => true))
		},
	)

	it.each(CONTRAST_LOOKS)(
		'paints each selected option equal to an .active item and each refused option equal to a .disabled one, in a menu, a column, and a row, with no engine, in $name',
		(look) => {
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const pack = look.pack ? ' data-vn-theme="onehalf"' : ''
			const fixture = render(
				`<div data-bs-theme="${look.mode}"${pack} class="bg-body text-body">${[
					['dropdown-menu show position-static', 'dropdown-item'],
					['list-group', 'list-group-item'],
					['list-group list-group-horizontal', 'list-group-item'],
				]
					.flatMap(([box = '', item = '']) =>
						[
							['" aria-selected="true', '" aria-disabled="true'],
							[` ${ACTIVE}`, ' disabled'],
						].map(
							([chosen = '', refused = '']) =>
								`<div class="${box}" role="listbox" aria-label="Ports" aria-multiselectable="true">${['', chosen, chosen, refused, ''].map((mark) => `<div role="option" class="${item}${mark}">Kiel</div>`).join('')}</div>`,
						),
					)
					.join('')}</div>`,
			)
			teardown.add(() => fixture.remove())
			const lists = Array.from(fixture.querySelectorAll('[role="listbox"]'), (box) =>
				Array.from(box.children, (item) =>
					PROPERTIES.map((property) => readStyle(item, property)).join(' '),
				),
			)
			for (const at of [0, 2, 4]) {
				expect(lists[at]).toStrictEqual(lists[at + 1])
				expect(new Set(lists[at]).size).toBeGreaterThan(2)
			}
		},
	)

	it('paints a selected option in Highlight and a refused one in GrayText under forced colors, where a selected option alone keeps the page fill', async () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			['dropdown-item', 'list-group-item']
				.map(
					(item) =>
						`<div role="listbox" aria-label="Ports"><div role="option" class="${item}" aria-selected="true">Kiel</div><div role="option" class="${item}" aria-disabled="true">Lagos</div><div role="option" aria-selected="true">Porto</div></div>`,
				)
				.join(''),
		)
		teardown.add(() => fixture.remove())
		await stageMedia({ forced: true })
		for (const box of fixture.children) {
			const [chosen, refused, bare] = Array.from(box.children)
			expect([
				parseColor(readStyle(requireValue(chosen), 'background-color')),
				parseColor(readStyle(requireValue(chosen), 'color')),
				parseColor(readStyle(requireValue(refused), 'color')),
			]).toStrictEqual(
				['Highlight', 'HighlightText', 'GrayText'].map((name) => parseCSSColor(name)),
			)
			expect(parseColor(readStyle(requireValue(bare), 'background-color'))).not.toStrictEqual(
				parseCSSColor('Highlight'),
			)
		}
	})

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

	it.each(RINGS)(
		'rings controls of a solid row inside a card, offcanvas, modal-content, popover, page-class row, or selected option in white, and leaves nested surfaces, contextual action rows, disabled current rows, and checked options alone, in $name',
		async ({ mode, theme, width, opacity }) => {
			for (const text of [
				bootstrap,
				styles,
				themes,
				highcontrast,
				'* { transition: none !important; }',
			]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const controlTemplate =
				'<button class="btn btn-danger" type="button" data-ring="%n% button">Delete</button><button class="btn-close" type="button" aria-label="Close" data-ring="%n% close"></button><a href="#harbor" data-ring="%n% link">Pier</a>'
			const outerSurfaces = [
				['card', 'card'],
				['offcanvas', 'offcanvas show position-static'],
				['modal-content', 'modal-content'],
				['popover', 'popover show position-static'],
			] as const
			const innerSurfaces = [
				['list-group', '<ul class="list-group"><li class="list-group-item">%c%</li></ul>'],
				['alert', '<div class="alert alert-info">%c%</div>'],
				['table', '<table class="table"><tbody><tr><td>%c%</td></tr></tbody></table>'],
				['bg-body', '<div class="bg-body">%c%</div>'],
				['bg-body-secondary', '<div class="bg-body-secondary">%c%</div>'],
				['bg-body-tertiary', '<div class="bg-body-tertiary">%c%</div>'],
				['bg-white', '<div class="bg-white">%c%</div>'],
				['bg-light', '<div class="bg-light">%c%</div>'],
			] as const
			const contextualKeys = [
				'primary',
				'secondary',
				'success',
				'info',
				'warning',
				'danger',
				'light',
				'dark',
			]
			const cases: ReadonlyArray<readonly [string, string, boolean]> = [
				...outerSurfaces.map(
					([name, classes]) =>
						[
							`in-${name}`,
							`<div class="${classes}"><ul class="list-group"><li class="list-group-item" aria-current="true">${controlTemplate.replaceAll('%n%', `in-${name}`)}</li></ul></div>`,
							true,
						] as const,
				),
				...innerSurfaces.map(
					([name, box]) =>
						[
							`nested-${name}`,
							`<ul class="list-group"><li class="list-group-item active">${box.replace('%c%', controlTemplate.replaceAll('%n%', `nested-${name}`))}</li></ul>`,
							false,
						] as const,
				),
				...contextualKeys.map(
					(key) =>
						[
							`contextual-action-${key}`,
							`<ul class="list-group"><li class="list-group-item list-group-item-action list-group-item-${key} active">${controlTemplate.replaceAll('%n%', `contextual-action-${key}`)}</li></ul>`,
							false,
						] as const,
				),
				[
					'page-class-row',
					`<ul class="list-group"><li class="list-group-item list-group-item-row active">${controlTemplate.replaceAll('%n%', 'page-class-row')}</li></ul>`,
					true,
				],
				[
					'disabled-current-class',
					`<ul class="list-group"><li class="list-group-item disabled" aria-current="true">${controlTemplate.replaceAll('%n%', 'disabled-current-class')}</li></ul>`,
					false,
				],
				[
					'disabled-current-fieldset',
					`<div class="list-group"><fieldset class="list-group-item" disabled aria-current="true"><legend>${controlTemplate.replaceAll('%n%', 'disabled-current-fieldset')}</legend></fieldset></div>`,
					false,
				],
				[
					'disabled-active',
					`<ul class="list-group"><li class="list-group-item active disabled">${controlTemplate.replaceAll('%n%', 'disabled-active')}</li></ul>`,
					true,
				],
				[
					'selected-option',
					`<div class="list-group" role="listbox"><div class="list-group-item" role="option" aria-selected="true">${controlTemplate.replaceAll('%n%', 'selected-option')}</div></div>`,
					true,
				],
				[
					'selected-disabled-option',
					`<div class="list-group" role="listbox"><div class="list-group-item" role="option" aria-selected="true" aria-disabled="true">${controlTemplate.replaceAll('%n%', 'selected-disabled-option')}</div></div>`,
					false,
				],
				[
					'checked-selected-option',
					`<div class="list-group" role="listbox"><div class="list-group-item" role="option" aria-selected="true" aria-checked="true">${controlTemplate.replaceAll('%n%', 'checked-selected-option')}</div></div>`,
					false,
				],
				[
					'inner-solid-in-card',
					`<ul class="list-group"><li class="list-group-item active"><div class="card"><ul class="list-group"><li class="list-group-item active">${controlTemplate.replaceAll('%n%', 'inner-solid-in-card')}</li></ul></div></li></ul>`,
					true,
				],
				[
					'inner-solid-in-bg-body',
					`<ul class="list-group"><li class="list-group-item active"><div class="bg-body"><ul class="list-group"><li class="list-group-item" aria-current="true">${controlTemplate.replaceAll('%n%', 'inner-solid-in-bg-body')}</li></ul></div></li></ul>`,
					true,
				],
				[
					'inner-solid-in-nested-list',
					`<ul class="list-group"><li class="list-group-item active"><ul class="list-group"><li class="list-group-item active">${controlTemplate.replaceAll('%n%', 'inner-solid-in-nested-list')}</li></ul></li></ul>`,
					true,
				],
				[
					'surface-in-inner-solid',
					`<ul class="list-group"><li class="list-group-item active"><div class="card"><ul class="list-group"><li class="list-group-item active"><div class="bg-body">${controlTemplate.replaceAll('%n%', 'surface-in-inner-solid')}</div></li></ul></div></li></ul>`,
					false,
				],
				[
					'transparent-card',
					`<ul class="list-group"><li class="list-group-item active"><div class="card bg-transparent">${controlTemplate.replaceAll('%n%', 'transparent-card')}</div></li></ul>`,
					true,
				],
				[
					'translucent-bg-body',
					`<ul class="list-group"><li class="list-group-item active"><div class="bg-body bg-opacity-25">${controlTemplate.replaceAll('%n%', 'translucent-bg-body')}</div></li></ul>`,
					true,
				],
				[
					'row-in-transparent-list',
					`<ul class="list-group"><li class="list-group-item active"><div class="list-group bg-transparent"><div class="list-group-item">${controlTemplate.replaceAll('%n%', 'row-in-transparent-list')}</div></div></li></ul>`,
					false,
				],
				[
					'transparent-row-in-list',
					`<ul class="list-group"><li class="list-group-item active"><ul class="list-group"><li class="list-group-item bg-transparent">${controlTemplate.replaceAll('%n%', 'transparent-row-in-list')}</li></ul></li></ul>`,
					true,
				],
				[
					'light-fill',
					`<ul class="list-group"><li class="list-group-item active"><div class="text-bg-light">${controlTemplate.replaceAll('%n%', 'light-fill')}</div></li></ul>`,
					false,
				],
				[
					'subtle-fill',
					`<ul class="list-group"><li class="list-group-item active"><div class="bg-warning-subtle">${controlTemplate.replaceAll('%n%', 'subtle-fill')}</div></li></ul>`,
					false,
				],
				[
					'strong-bg-body',
					`<ul class="list-group"><li class="list-group-item active"><div class="bg-body bg-opacity-75">${controlTemplate.replaceAll('%n%', 'strong-bg-body')}</div></li></ul>`,
					false,
				],
				[
					'strong-subtle-fill',
					`<ul class="list-group"><li class="list-group-item active"><div class="bg-warning-subtle bg-opacity-10">${controlTemplate.replaceAll('%n%', 'strong-subtle-fill')}</div></li></ul>`,
					false,
				],
				[
					'translucent-card',
					`<ul class="list-group"><li class="list-group-item active"><div class="card bg-body bg-opacity-10">${controlTemplate.replaceAll('%n%', 'translucent-card')}</div></li></ul>`,
					true,
				],
			]
			const fixture = render(
				`<div data-bs-theme="${mode}" data-vn-theme="${theme}" class="bg-body text-body"><button type="button" data-start>Start</button>${cases.map(([, html]) => html).join('')}</div>`,
			)
			teardown.add(() => fixture.remove())
			requireValue(fixture.querySelector<HTMLElement>('[data-start]')).focus()
			const results: string[] = []
			for (const target of fixture.querySelectorAll<HTMLElement>('[data-ring]')) {
				await userEvent.tab()
				expect(document.activeElement).toBe(target)
				const shadow = readStyle(target, 'box-shadow')
				const drawn = shadow === 'none' ? readStyle(target, 'outline-color') : shadow
				const color = requireValue(/^(?:rgba?|color)\([^)]*\)/u.exec(drawn))[0]
				const channels = requireValue(parseCSSColor(color, target))
				const white = channels.slice(0, 3).every((channel) => Math.round(channel) === 255)
				const drawnWidth =
					shadow === 'none'
						? readStyle(target, 'outline-width')
						: requireValue(shadow.slice(color.length).trim().split(' ')[3])
				results.push(
					`${target.dataset.ring}: ${white ? `white ${channels[3].toFixed(1)}` : 'own'} ${drawnWidth}`,
				)
			}
			expect(results).toStrictEqual(
				cases.flatMap(([name, , solid]) =>
					['button', 'close', 'link'].map(
						(kind) => `${name} ${kind}: ${solid ? `white ${opacity.toFixed(1)}` : 'own'} ${width}`,
					),
				),
			)
		},
	)

	it.each(CONTRAST_LOOKS)(
		'leaves an option that carries aria-checked on its plain paint outside an engine, in $name',
		(look) => {
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const pack = look.pack ? ' data-vn-theme="onehalf"' : ''
			const fixture = render(
				`<div data-bs-theme="${look.mode}"${pack} class="bg-body text-body">${[
					['dropdown-menu show position-static', 'dropdown-item'],
					['list-group', 'list-group-item'],
				]
					.map(
						([box, item]) =>
							`<div class="${box}" role="listbox" aria-label="Ports">` +
							`<div role="option" class="${item}" data-case="${item}-plain">Plain</div>` +
							`<div role="option" class="${item}" aria-selected="true" data-case="${item}-selected">Selected</div>` +
							`<div role="option" class="${item}" aria-selected="true" aria-checked="true" data-case="${item}-checked-true">Checked</div>` +
							`<div role="option" class="${item}" aria-selected="true" aria-checked="false" data-case="${item}-checked-false">Unchecked</div>` +
							'</div>',
					)
					.join('')}</div>`,
			)
			teardown.add(() => fixture.remove())
			const painted = Object.fromEntries(
				Array.from(fixture.querySelectorAll<HTMLElement>('[data-case]'), (element) => [
					requireValue(element.dataset.case),
					['color', 'background-color', 'border-top-color'].map((property) =>
						readStyle(element, property),
					),
				]),
			)
			for (const item of ['dropdown-item', 'list-group-item']) {
				expect(painted[`${item}-selected`]).not.toEqual(painted[`${item}-plain`])
				expect(painted[`${item}-checked-true`]).toEqual(painted[`${item}-plain`])
				expect(painted[`${item}-checked-false`]).toEqual(painted[`${item}-plain`])
			}
		},
	)

	it.each(CONTRAST_LOOKS)(
		'draws no shared-edge overlap on a selected option after a hidden sibling in vertical and horizontal lists, and keeps overlap after a visible sibling and for aria-current, in $name',
		async (look) => {
			const original = { width: innerWidth, height: innerHeight }
			teardown.add(() => page.viewport(original.width, original.height))
			await page.viewport(1280, 800)
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const pack = look.pack ? ' data-vn-theme="onehalf"' : ''
			const groups = [
				['vertical', 'list-group', 'margin-top', 'top'],
				['horizontal', 'list-group list-group-horizontal', 'margin-left', 'left'],
				['responsive', 'list-group list-group-horizontal-sm', 'margin-left', 'left'],
			] as const
			const fixture = render(
				`<div data-bs-theme="${look.mode}"${pack} class="bg-body text-body p-3">${groups
					.map(
						([name, classes]) =>
							`<div class="${classes}" role="listbox" data-list="${name}-opt-hidden"><div class="list-group-item" role="option" hidden>Alpha</div><div class="list-group-item" role="option" aria-selected="true" data-target="${name}-opt-hidden">Beta</div></div>` +
							`<div class="${classes}" role="listbox" data-list="${name}-opt-visible"><div class="list-group-item" role="option">Alpha</div><div class="list-group-item" role="option" aria-selected="true" data-target="${name}-opt-visible">Beta</div></div>` +
							`<div class="${classes}" data-list="${name}-cur-hidden"><div class="list-group-item" hidden>Alpha</div><div class="list-group-item" aria-current="true" data-target="${name}-cur-hidden">Beta</div></div>`,
					)
					.join('')}</div>`,
			)
			teardown.add(() => fixture.remove())
			for (const [name, , margin, edge] of groups) {
				const optHidden = requireValue(fixture.querySelector(`[data-target="${name}-opt-hidden"]`))
				const listHidden = requireValue(fixture.querySelector(`[data-list="${name}-opt-hidden"]`))
				const optVisible = requireValue(
					fixture.querySelector(`[data-target="${name}-opt-visible"]`),
				)
				const curHidden = requireValue(fixture.querySelector(`[data-target="${name}-cur-hidden"]`))
				expect(readStyle(optHidden, margin), `${look.name} ${name} opt-hidden`).toBe('0px')
				expect(
					optHidden.getBoundingClientRect()[edge],
					`${look.name} ${name} inside list`,
				).toBeGreaterThanOrEqual(listHidden.getBoundingClientRect()[edge])
				expect(readStyle(optVisible, margin), `${look.name} ${name} opt-visible`).toBe('-1px')
				expect(readStyle(curHidden, margin), `${look.name} ${name} cur-hidden`).toBe('-1px')
			}
		},
	)
})

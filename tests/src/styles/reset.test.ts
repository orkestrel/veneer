import bootstrap from '../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../dist/src/styles/index.css?raw'
import themes from '../../../dist/src/styles/themes/index.css?raw'
import onehalf from '../../../dist/src/onehalf/index.css?raw'
import partial from '../../../src/styles/_reset.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import {
	adoptSheet,
	matchesColor,
	parseColor,
	parseCSSColor,
	readPixels,
	readStyle,
	readToken,
	releaseMedia,
	render,
	stageMedia,
} from '@orkestrel/test/browser'
import { afterEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { countDarkPixels, readPickerOutline } from '../../setupBrowser.js'
import { THEME_KEYS, readAtPlacement, readPlacement } from '../../setupStyles.js'

const teardown = createTeardown()
const MODES: readonly string[] = ['light', 'dark']
// Each look names the sheets it adopts, the pack scope it renders under, and the ring width in pixels
// its pack declares: Bootstrap alone has no ring, the Default pack keeps Bootstrap's 0.25rem, and One
// Half draws 0.125rem.
const LOOKS: ReadonlyArray<readonly [string, readonly string[], string, number]> = [
	['alone', [bootstrap], '', 0],
	['default', [bootstrap, styles, themes], 'data-vn-theme="default"', 4],
	['onehalf', [bootstrap, styles, onehalf], 'data-vn-theme="onehalf"', 2],
]
// The Veneer looks, which draw the pack's ring.
const PACKS = LOOKS.filter(([look]) => look !== 'alone')
// One focusable per kind of focus Bootstrap leaves to the browser, in Tab order.
const FLOOR: ReadonlyArray<readonly [string, string]> = [
	['link', '<a href="#harbor" data-floor="link">Berths</a>'],
	[
		'dropdown-item',
		'<div class="dropdown-menu show position-static"><a class="dropdown-item" href="#harbor" data-floor="dropdown-item">Kiel</a></div>',
	],
	[
		'list-group-item-action',
		'<div class="list-group"><a class="list-group-item list-group-item-action" href="#harbor" data-floor="list-group-item-action">Pier</a></div>',
	],
	[
		'summary',
		'<details><summary data-floor="summary">Delivery</summary><p>Check the seal.</p></details>',
	],
	[
		'carousel indicator',
		'<div class="carousel slide"><div class="carousel-indicators"><button type="button" data-bs-target="#harbor" data-bs-slide-to="0" aria-label="Slide 1" data-floor="carousel indicator"></button></div></div>',
	],
	['checkbox', '<input type="checkbox" aria-label="Ready" data-floor="checkbox">'],
	['region', '<div role="region" aria-label="Pane" tabindex="0" data-floor="region">Pane</div>'],
]
// The kinds that draw the whole ring inside the box, then the ones that draw it across the edge. The
// menu item is a link, which takes focus with no `tabindex`, and the scroller takes focus natively.
const SEATS: ReadonlyArray<readonly [string, string, boolean]> = [
	[
		'menu item',
		'<div role="menu" aria-label="Actions"><a href="#harbor" role="menuitem" data-seat="menu item">Open</a></div>',
		true,
	],
	[
		'option',
		'<div role="listbox" aria-label="Ports"><div role="option" aria-selected="false" tabindex="0" data-seat="option">Kiel</div></div>',
		true,
	],
	[
		'dropdown-item',
		'<div class="dropdown-menu show position-static"><a class="dropdown-item" href="#harbor" data-seat="dropdown-item">Kiel</a></div>',
		true,
	],
	[
		'list-group-item-action',
		'<div class="list-group"><a class="list-group-item list-group-item-action" href="#harbor" data-seat="list-group-item-action">Pier</a></div>',
		true,
	],
	[
		'region',
		'<div role="region" aria-label="Pane" tabindex="0" data-seat="region">Pane</div>',
		false,
	],
	[
		'scroller',
		'<div class="overflow-auto" style="height: 2rem" data-seat="scroller"><div style="height: 8rem">Log</div></div>',
		false,
	],
	['link', '<a href="#harbor" data-seat="link">Berths</a>', false],
	['button', '<button type="button" data-bs-slide-to="0" data-seat="button">Send</button>', false],
]
// The four that script focuses and draw no ring, then the ones that keep one at a negative tabindex:
// the floor's outline on an option, a menu item, a carousel-indicator button, a link, and a row a
// person drags, and the controls partial's shadow on a bare tab button.
const PLACES: ReadonlyArray<readonly [string, string, 'none' | 'solid' | 'shadow']> = [
	['heading', '<h2 tabindex="-1" data-place="heading">Delivery</h2>', 'none'],
	[
		'region',
		'<div role="region" aria-label="Pane" tabindex="-1" data-place="region">Pane</div>',
		'none',
	],
	[
		'dialog',
		'<div role="dialog" aria-label="Contact" tabindex="-1" data-place="dialog">Contact</div>',
		'none',
	],
	['status', '<div role="status" tabindex="-1" data-place="status">Sent</div>', 'none'],
	[
		'roving tab',
		'<div role="tablist" aria-label="Docks"><button type="button" role="tab" aria-selected="false" tabindex="-1" data-place="roving tab">Docks</button></div>',
		'shadow',
	],
	[
		'option',
		'<div role="listbox" aria-label="Ports"><div role="option" aria-selected="false" tabindex="-1" data-place="option">Kiel</div></div>',
		'solid',
	],
	[
		'menu item',
		'<div role="menu" aria-label="Actions"><div role="menuitem" tabindex="-1" data-place="menu item">Open</div></div>',
		'solid',
	],
	[
		'button',
		'<button type="button" data-bs-slide-to="0" tabindex="-1" data-place="button">Send</button>',
		'solid',
	],
	['link', '<a href="#harbor" tabindex="-1" data-place="link">Berths</a>', 'solid'],
	[
		'draggable row',
		'<ul class="list-group"><li class="list-group-item" draggable="true" tabindex="-1" data-place="draggable row">Kiel</li></ul>',
		'solid',
	],
]

describe('reset layer', () => {
	afterEach(() => teardown.destroy())

	it('writes the reset partial in one reset block of zero-specificity rules, beside a planted bootstrap control', () => {
		const control = partial.replace('@layer reset', '@layer bootstrap')
		expect(control).not.toBe(partial)
		const readings = [partial, control].map((text) => {
			const adopted = adoptSheet(text)
			try {
				return {
					blocks: readAtPlacement(adopted.sheet),
					layers: [...new Set(readPlacement(adopted.sheet).map(({ layer }) => layer))],
					important: readPlacement(adopted.sheet).some(({ important }) => important),
					properties: [
						...new Set(readPlacement(adopted.sheet).map(({ property }) => property)),
					].sort(),
					wheres: readPlacement(adopted.sheet).every(({ selector }) =>
						selector.startsWith(':where('),
					),
				}
			} finally {
				adopted.release()
			}
		})
		expect(readings).toEqual([
			{
				blocks: [{ keyword: '@layer', name: 'reset', layer: undefined }],
				layers: ['reset'],
				important: false,
				properties: [
					'clip-path',
					'color-scheme',
					'outline-color',
					'outline-offset',
					'outline-style',
					'outline-width',
				],
				wheres: true,
			},
			{
				blocks: [{ keyword: '@layer', name: 'bootstrap', layer: undefined }],
				layers: ['bootstrap'],
				important: false,
				properties: [
					'clip-path',
					'color-scheme',
					'outline-color',
					'outline-offset',
					'outline-style',
					'outline-width',
				],
				wheres: true,
			},
		])
	})

	it("replaces the browser's outline with the pack's ring on every focus Bootstrap leaves to it, in light, dark, and both packs, beside Bootstrap alone", async () => {
		const rootSize = Number.parseFloat(readStyle(document.documentElement, 'font-size'))
		const readings: string[] = []
		const expected: string[] = []
		for (const [look, texts, scope, width] of LOOKS) {
			for (const text of texts) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const fixture = render(
				`<button type="button" data-start>Start</button>${MODES.map(
					(mode) =>
						`<div data-bs-theme="${mode}" ${scope} class="bg-body text-body">${FLOOR.map(([, html]) => html).join('')}</div>`,
				).join('')}`,
			)
			teardown.add(() => fixture.remove())
			requireValue(fixture.querySelector<HTMLElement>('[data-start]')).focus()
			for (const mode of MODES) {
				for (const [name] of FLOOR) {
					await userEvent.tab()
					const active = requireValue(document.activeElement)
					expect(active.getAttribute('data-floor'), `${look} ${mode}`).toBe(name)
					const style = readStyle(active, 'outline-style')
					// The token's own rem against the root font size is a second mechanism to the resolved outline.
					const ring = Number.parseFloat(readToken(active, '--bs-focus-ring-width')) * rootSize
					const colored = matchesColor(
						readStyle(active, 'outline-color'),
						readToken(active, '--bs-focus-ring-color'),
					)
					readings.push(
						`${look} ${mode} ${name}: ${look === 'alone' ? style : `${style} ${readPixels(active, 'outline-width')}px of ${ring}px ${colored}`}`,
					)
					expected.push(
						`${look} ${mode} ${name}: ${look === 'alone' ? 'auto' : `solid ${width}px of ${width}px true`}`,
					)
				}
			}
			fixture.remove()
		}
		expect(readings).toEqual(expected)
	})

	it('draws the whole ring inside an item and a Bootstrap row, and half of it inside the edge of every other element', async () => {
		const readings: string[] = []
		const expected: string[] = []
		for (const [look, texts, scope, width] of PACKS) {
			for (const text of texts) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const fixture = render(
				`<button type="button" data-start>Start</button>${MODES.map(
					(mode) =>
						`<div data-bs-theme="${mode}" ${scope} class="bg-body text-body">${SEATS.map(([, html]) => html).join('')}</div>`,
				).join('')}`,
			)
			teardown.add(() => fixture.remove())
			requireValue(fixture.querySelector<HTMLElement>('[data-start]')).focus()
			for (const mode of MODES) {
				for (const [name, , inside] of SEATS) {
					await userEvent.tab()
					const active = requireValue(document.activeElement)
					expect(active.getAttribute('data-seat'), `${look} ${mode}`).toBe(name)
					readings.push(`${look} ${mode} ${name}: ${readStyle(active, 'outline-offset')}`)
					expected.push(`${look} ${mode} ${name}: -${inside ? width : width / 2}px`)
				}
			}
			fixture.remove()
		}
		expect(readings).toEqual(expected)
	})

	it('draws no ring on a heading, a region, a dialog, and a status that script focuses, and keeps it on a roving tab, option, menu item, button, link, and draggable row', async () => {
		const readings: string[] = []
		const expected: string[] = []
		for (const [look, texts, scope, width] of PACKS) {
			for (const text of texts) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const fixture = render(
				`<button type="button" data-start>Start</button><button type="button" data-next>Next</button>${MODES.map(
					(mode) =>
						`<div data-bs-theme="${mode}" ${scope} class="bg-body text-body">${PLACES.map(([, html]) => html).join('')}</div>`,
				).join('')}`,
			)
			teardown.add(() => fixture.remove())
			requireValue(fixture.querySelector<HTMLElement>('[data-start]')).focus()
			// A key press makes the keyboard the last input, so each script focus that follows matches `:focus-visible`.
			await userEvent.tab()
			expect(document.activeElement, 'Tab reaches the next button').toBe(
				fixture.querySelector('[data-next]'),
			)
			for (const mode of MODES) {
				for (const [name, , drawn] of PLACES) {
					const place = requireValue(
						fixture.querySelector<HTMLElement>(`[data-bs-theme="${mode}"] [data-place="${name}"]`),
					)
					place.focus({ preventScroll: true })
					expect(document.activeElement, `${look} ${mode} ${name}`).toBe(place)
					expect(place.matches(':focus-visible'), `${look} ${mode} ${name}`).toBe(true)
					const outlined = readStyle(place, 'outline-style') === 'solid'
					const shadowed = readStyle(place, 'box-shadow') !== 'none'
					readings.push(
						`${look} ${mode} ${name}: ${outlined ? 'solid' : shadowed ? 'shadow' : 'none'} ${readPixels(place, 'outline-width')}px`,
					)
					expected.push(`${look} ${mode} ${name}: ${drawn} ${drawn === 'solid' ? width : 0}px`)
				}
			}
			fixture.remove()
		}
		expect(readings).toEqual(expected)
	})

	it.each([
		{ named: 'an active', mark: ' active' },
		{ named: 'a current', mark: '" aria-current="true' },
	])(
		"rings $named row in white at the button ring's opacity and inside its edge, and a contextual one in the pack's ring across its edge, beside a resting row",
		async ({ mark }) => {
			const readings: string[] = []
			const expected: string[] = []
			const rows = THEME_KEYS.map(
				(key) =>
					`<a class="list-group-item list-group-item-action list-group-item-${key}${mark}" href="#harbor" data-row="${key}">Pier</a>`,
			).join('')
			for (const [look, texts, scope, width, opacity] of [
				['default', [bootstrap, styles, themes], 'data-vn-theme="default"', 4, 0.5],
				['onehalf', [bootstrap, styles, onehalf], 'data-vn-theme="onehalf"', 2, 1],
			] as const) {
				for (const text of texts) {
					const adopted = adoptSheet(text)
					teardown.add(() => adopted.release())
				}
				const fixture = render(
					`<button type="button" data-start>Start</button>${MODES.map(
						(mode) =>
							`<div data-bs-theme="${mode}" ${scope} class="bg-body text-body"><div class="dropdown-menu show position-static"><a class="dropdown-item${mark}" href="#harbor" data-row="dropdown-item">Kiel</a></div><div class="list-group"><a class="list-group-item list-group-item-action${mark}" href="#harbor" data-row="list-group-item-action">Pier</a>${rows}</div><div class="list-group"><a class="list-group-item list-group-item-action" href="#harbor" data-row="resting row">Dock</a></div></div>`,
					).join('')}`,
				)
				teardown.add(() => fixture.remove())
				requireValue(fixture.querySelector<HTMLElement>('[data-start]')).focus()
				for (const mode of MODES) {
					for (const name of [
						'dropdown-item',
						'list-group-item-action',
						...THEME_KEYS,
						'resting row',
					]) {
						await userEvent.tab()
						const active = requireValue(document.activeElement)
						expect(active.getAttribute('data-row'), `${look} ${mode}`).toBe(name)
						const ring = requireValue(parseCSSColor(readStyle(active, 'outline-color'), active))
						const white = name === 'dropdown-item' || name === 'list-group-item-action'
						const contextual = THEME_KEYS.includes(name)
						// The resting row is the control: its ring keeps the pack's ring color, inside its edge.
						readings.push(
							`${look} ${mode} ${name}: ${white ? ring.slice(0, 3).join(',') : matchesColor(ring, readToken(active, '--bs-focus-ring-color'))} ${white ? Number(ring[3].toFixed(2)) : 'ring'} ${readStyle(active, 'outline-offset')}`,
						)
						expected.push(
							`${look} ${mode} ${name}: ${white ? '255,255,255' : true} ${white ? opacity : 'ring'} -${contextual ? width / 2 : width}px`,
						)
					}
				}
				fixture.remove()
			}
			expect(readings).toEqual(expected)
		},
	)

	it("replaces the browser's near-black outline on the picker button inside a date, time, month, and week field, beside Bootstrap alone", async () => {
		const readings: string[] = []
		const expected: string[] = []
		for (const [look, texts, scope] of LOOKS) {
			for (const text of texts) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			for (const mode of MODES) {
				const types = ['date', 'time', 'month', 'week']
				const fixture = render(
					`<div data-bs-theme="${mode}" ${scope} class="bg-body text-body">${types.map((type) => `<input type="${type}" aria-label="Pick" data-picker="${type}"><button type="button" data-after="${type}">After</button>`).join('')}</div>`,
				)
				teardown.add(() => fixture.remove())
				for (const type of types) {
					const field = requireValue(
						fixture.querySelector<HTMLInputElement>(`[data-picker="${type}"]`),
					)
					requireValue(fixture.querySelector<HTMLElement>(`[data-after="${type}"]`)).focus()
					// The picker button is the field's last stop, so one Shift+Tab from the button after the field
					// lands on it. It paints an outline only while it holds focus.
					await userEvent.tab({ shift: true })
					const reached = requireValue(await readPickerOutline(field))
					expect(document.activeElement, `${look} ${mode} ${type}`).toBe(field)
					const channels = requireValue(parseColor(reached.color)).slice(0, 3)
					const name = `${look} ${mode} ${type}`
					// The browser's own outline is near black under a light color scheme, and a light ink under a dark one.
					readings.push(
						`${name}: ${look === 'alone' ? `${reached.style !== 'none'} ${channels.every((channel) => channel < 64)}` : `${reached.style} ${matchesColor(reached.color, readToken(field, '--bs-focus-ring-color'))}`}`,
					)
					expected.push(`${name}: ${look === 'alone' ? `true ${mode === 'light'}` : 'solid true'}`)
				}
			}
		}
		expect(readings).toEqual(expected)
	})

	it("gives the pack's ring color to the option a list-box select moves to, beside the browser's near-black outline under Bootstrap alone", async () => {
		const readings: string[] = []
		const expected: string[] = []
		for (const [look, texts, scope] of LOOKS) {
			for (const text of texts) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			for (const mode of MODES) {
				const fixture = render(
					`<button type="button" data-start>Start</button><div data-bs-theme="${mode}" ${scope} class="bg-body text-body"><select multiple class="form-select" aria-label="Ports"><option>Kiel</option><option>Riga</option><option>Oslo</option></select></div>`,
				)
				teardown.add(() => fixture.remove())
				const options = [...fixture.querySelectorAll('option')]
				requireValue(fixture.querySelector<HTMLElement>('[data-start]')).focus()
				await userEvent.tab()
				expect(
					options.map((option) => readStyle(option, 'outline-style')),
					`${look} ${mode}`,
				).toEqual(['none', 'none', 'none'])
				await userEvent.keyboard('{ArrowDown}{Control>}{ArrowDown}{/Control}')
				const held = options.filter((option) => readStyle(option, 'outline-style') !== 'none')
				expect(held, `${look} ${mode}`).toHaveLength(1)
				const option = requireValue(held[0])
				const channels = requireValue(parseColor(readStyle(option, 'outline-color'))).slice(0, 3)
				const name = `${look} ${mode}`
				// The browser's own outline is near black under a light color scheme, and a light ink under a dark one.
				readings.push(
					`${name}: ${look === 'alone' ? channels.every((channel) => channel < 64) : matchesColor(readStyle(option, 'outline-color'), readToken(option, '--bs-focus-ring-color'))}`,
				)
				expected.push(`${name}: ${look !== 'alone' || mode === 'light'}`)
				fixture.remove()
			}
		}
		expect(readings).toEqual(expected)
	})

	it("paints no near-black pixel around the option a list-box select moves to in dark, beside the same option with the browser's own offset and no clip", async () => {
		// The frame is not scaled at this width, so the rim's own pixels are the ones read.
		const original = { width: innerWidth, height: innerHeight }
		await page.viewport(390, 844)
		teardown.add(() => page.viewport(original.width, original.height))
		for (const text of [bootstrap, styles, themes, onehalf]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const readings: string[] = []
		for (const [look, , scope] of PACKS) {
			const fixture = render(
				`<div data-bs-theme="dark" ${scope} class="bg-body text-body p-3"><button type="button" data-start>Start</button><select multiple class="form-select" aria-label="Ports"><option>Kiel</option><option>Riga</option><option>Oslo</option></select></div>`,
			)
			teardown.add(() => fixture.remove())
			const select = requireValue(fixture.querySelector('select'))
			requireValue(fixture.querySelector<HTMLElement>('[data-start]')).focus()
			await userEvent.tab()
			await userEvent.keyboard('{ArrowDown}{Control>}{ArrowDown}{/Control}')
			const painted = await countDarkPixels(select)
			const planted = adoptSheet('option { clip-path: none; outline-offset: -1px; }')
			readings.push(`${look}: ${painted} ${(await countDarkPixels(select)) > 0}`)
			planted.release()
			fixture.remove()
		}
		expect(readings).toEqual(['default: 0 true', 'onehalf: 0 true'])
	})

	it("draws the picker button's and a list-box option's ring in Highlight under forced colors", async () => {
		teardown.add(() => releaseMedia())
		for (const text of [bootstrap, styles, themes]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			'<div data-vn-theme="default" data-bs-theme="light" class="bg-body text-body"><input type="date" aria-label="Pick"><select multiple class="form-select" aria-label="Ports"><option>Kiel</option><option>Riga</option></select></div>',
		)
		teardown.add(() => fixture.remove())
		const field = requireValue(fixture.querySelector<HTMLInputElement>('input'))
		const select = requireValue(fixture.querySelector<HTMLSelectElement>('select'))
		const readings: string[] = []
		for (const forced of [true, false]) {
			await stageMedia({ forced })
			const highlight = requireValue(parseCSSColor('Highlight', requireValue(field.parentElement)))
			select.focus()
			await userEvent.tab({ shift: true })
			const picker = requireValue(await readPickerOutline(field))
			readings.push(
				`${forced} picker: ${picker.style} ${picker.width} ${matchesColor(requireValue(parseColor(picker.color)), highlight)}`,
			)
			select.focus()
			await userEvent.keyboard('{ArrowDown}{Control>}{ArrowDown}{/Control}')
			const option = requireValue(
				[...select.options].find((entry) => readStyle(entry, 'outline-style') !== 'none'),
			)
			readings.push(
				`${forced} option: ${matchesColor(requireValue(parseColor(readStyle(option, 'outline-color'))), highlight)}`,
			)
		}
		expect(readings).toEqual([
			'true picker: solid 2px true',
			'true option: true',
			'false picker: solid 4px false',
			'false option: false',
		])
	})

	it("returns the floor's ring as a Highlight outline under forced colors", async () => {
		teardown.add(() => releaseMedia())
		for (const text of [bootstrap, styles, themes]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			`<button type="button" data-start>Start</button>${MODES.map(
				(mode) =>
					`<div data-bs-theme="${mode}" data-vn-theme="default" class="bg-body text-body">${FLOOR.slice(
						0,
						2,
					)
						.map(([, html]) => html)
						.join('')}</div>`,
			).join('')}`,
		)
		teardown.add(() => fixture.remove())
		const readings: string[] = []
		const expected: string[] = []
		for (const forced of [true, false]) {
			await stageMedia({ forced })
			requireValue(fixture.querySelector<HTMLElement>('[data-start]')).focus()
			for (const mode of MODES) {
				for (const [name] of FLOOR.slice(0, 2)) {
					await userEvent.tab()
					const active = requireValue(document.activeElement)
					expect(active.getAttribute('data-floor'), `${forced} ${mode}`).toBe(name)
					const highlight = requireValue(
						parseCSSColor('Highlight', requireValue(active.closest('[data-bs-theme]'))),
					)
					readings.push(
						`${forced} ${mode} ${name}: ${readStyle(active, 'outline-style')} ${readPixels(active, 'outline-width')}px ${matchesColor(requireValue(parseColor(readStyle(active, 'outline-color'))), highlight)}`,
					)
					// Under forced colors the ring is two border widths of Highlight; at rest it is the Default pack's 0.25rem ring.
					expected.push(`${forced} ${mode} ${name}: solid ${forced ? '2px true' : '4px false'}`)
				}
			}
		}
		expect(readings).toEqual(expected)
	})

	it('names the scheme of each mode, so a light part of a dark page keeps light native controls, where Bootstrap alone keeps them dark', () => {
		const readings = [[bootstrap], [bootstrap, styles, themes]].map((sheets) => {
			const adopted = sheets.map((text) => adoptSheet(text))
			const fixture = render(
				MODES.map(
					(outer) =>
						`<div data-bs-theme="${outer}">${MODES.map(
							(inner) =>
								`<div data-bs-theme="${inner}"><p data-scheme="${inner} in ${outer}">Quay</p></div>`,
						).join('')}</div>`,
				).join(''),
			)
			const schemes = Array.from(
				fixture.querySelectorAll('[data-scheme]'),
				(part) => `${part.getAttribute('data-scheme')}: ${readStyle(part, 'color-scheme')}`,
			)
			const root = readStyle(document.documentElement, 'color-scheme')
			fixture.remove()
			for (const sheet of adopted) sheet.release()
			return [...schemes, `root: ${root}`]
		})
		expect(readings).toStrictEqual([
			[
				'light in light: normal',
				'dark in light: dark',
				'light in dark: dark',
				'dark in dark: dark',
				'root: normal',
			],
			[
				'light in light: light',
				'dark in light: dark',
				'light in dark: light',
				'dark in dark: dark',
				'root: light',
			],
		])
	})

	it('leaves a disabled current row and a checked selected option in the pack ring, and rings an active page-class row in white inside its edge, in light and dark', async () => {
		const results: string[] = []
		const expected: string[] = []
		for (const [look, texts, scope, width, opacity] of [
			['default', [bootstrap, styles, themes], 'data-vn-theme="default"', 4, 0.5],
			['onehalf', [bootstrap, styles, onehalf], 'data-vn-theme="onehalf"', 2, 1],
		] as const) {
			for (const text of texts) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const rows = [
				[
					'disabled-current-list',
					'<div class="list-group"><a class="list-group-item list-group-item-action disabled" aria-current="true" href="#harbor" data-case="disabled-current-list">Pier</a></div>',
					false,
					true,
				],
				[
					'disabled-current-menu',
					'<div class="dropdown-menu show position-static"><a class="dropdown-item disabled" aria-current="true" href="#harbor" data-case="disabled-current-menu">Kiel</a></div>',
					false,
					true,
				],
				[
					'disabled-active-list',
					'<div class="list-group"><a class="list-group-item list-group-item-action active disabled" href="#harbor" data-case="disabled-active-list">Berth</a></div>',
					true,
					true,
				],
				[
					'checked-option-true',
					'<div class="list-group" role="listbox"><div class="list-group-item" role="option" aria-selected="true" aria-checked="true" tabindex="0" data-case="checked-option-true">Oslo</div></div>',
					false,
					true,
				],
				[
					'checked-option-false',
					'<div class="list-group" role="listbox"><div class="list-group-item" role="option" aria-selected="true" aria-checked="false" tabindex="0" data-case="checked-option-false">Riga</div></div>',
					false,
					true,
				],
				[
					'checked-menu-option',
					'<div class="dropdown-menu show position-static" role="listbox"><div class="dropdown-item" role="option" aria-selected="true" aria-checked="true" tabindex="0" data-case="checked-menu-option">Bergen</div></div>',
					false,
					true,
				],
				[
					'selected-option',
					'<div class="list-group" role="listbox"><div class="list-group-item" role="option" aria-selected="true" tabindex="0" data-case="selected-option">Gdansk</div></div>',
					true,
					true,
				],
				[
					'page-class-row',
					'<div class="list-group"><a class="list-group-item list-group-item-row active" href="#harbor" data-case="page-class-row">Dock</a></div>',
					true,
					true,
				],
				[
					'contextual-action-row',
					'<div class="list-group"><a class="list-group-item list-group-item-action list-group-item-warning active" href="#harbor" data-case="contextual-action-row">Warn</a></div>',
					false,
					false,
				],
			] as const
			const fixture = render(
				`<button type="button" data-start>Start</button>${MODES.map(
					(mode) =>
						`<div data-bs-theme="${mode}" ${scope} class="bg-body text-body">${rows.map(([, html]) => html).join('')}</div>`,
				).join('')}`,
			)
			teardown.add(() => fixture.remove())
			requireValue(fixture.querySelector<HTMLElement>('[data-start]')).focus()
			for (const mode of MODES) {
				for (const [name, , white, inset] of rows) {
					await userEvent.tab()
					const active = requireValue(document.activeElement)
					expect(active.getAttribute('data-case'), `${look} ${mode}`).toBe(name)
					const ring = requireValue(parseCSSColor(readStyle(active, 'outline-color'), active))
					results.push(
						`${look} ${mode} ${name}: ${white ? ring.slice(0, 3).join(',') : matchesColor(ring, readToken(active, '--bs-focus-ring-color'))} ${white ? Number(ring[3].toFixed(2)) : 'ring'} ${readStyle(active, 'outline-offset')}`,
					)
					expected.push(
						`${look} ${mode} ${name}: ${white ? '255,255,255' : true} ${white ? opacity : 'ring'} -${inset ? width : width / 2}px`,
					)
				}
			}
			fixture.remove()
		}
		expect(results).toEqual(expected)
	})

	it('rings a link inside an inner solid row or a transparent surface of a solid row in white, and restores the pack ring in a nested opaque surface, in light and dark', async () => {
		const results: string[] = []
		const expected: string[] = []
		for (const [look, texts, scope, opacity] of [
			['default', [bootstrap, styles, themes], 'data-vn-theme="default"', 0.5],
			['onehalf', [bootstrap, styles, onehalf], 'data-vn-theme="onehalf"', 1],
		] as const) {
			for (const text of texts) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const rows = [
				[
					'inner-solid-card',
					'<ul class="list-group"><li class="list-group-item active"><div class="card"><ul class="list-group"><li class="list-group-item active"><a href="#harbor" data-link="inner-solid-card">Pier</a></li></ul></div></li></ul>',
					true,
				],
				[
					'inner-solid-bg-body',
					'<ul class="list-group"><li class="list-group-item active"><div class="bg-body"><ul class="list-group"><li class="list-group-item" aria-current="true"><a href="#harbor" data-link="inner-solid-bg-body">Pier</a></li></ul></div></li></ul>',
					true,
				],
				[
					'inner-solid-list',
					'<ul class="list-group"><li class="list-group-item active"><ul class="list-group"><li class="list-group-item active"><a href="#harbor" data-link="inner-solid-list">Pier</a></li></ul></li></ul>',
					true,
				],
				[
					'nested-opaque-surface',
					'<ul class="list-group"><li class="list-group-item active"><div class="card"><ul class="list-group"><li class="list-group-item active"><div class="bg-body"><a href="#harbor" data-link="nested-opaque-surface">Pier</a></div></li></ul></div></li></ul>',
					false,
				],
				[
					'transparent-card',
					'<ul class="list-group"><li class="list-group-item active"><div class="card bg-transparent"><a href="#harbor" data-link="transparent-card">Pier</a></div></li></ul>',
					true,
				],
				[
					'row-in-transparent-list',
					'<ul class="list-group"><li class="list-group-item active"><div class="list-group bg-transparent"><div class="list-group-item"><a href="#harbor" data-link="row-in-transparent-list">Pier</a></div></div></li></ul>',
					false,
				],
				[
					'light-fill',
					'<ul class="list-group"><li class="list-group-item active"><div class="text-bg-light"><a href="#harbor" data-link="light-fill">Pier</a></div></li></ul>',
					false,
				],
				[
					'translucent-bg-body',
					'<ul class="list-group"><li class="list-group-item active"><div class="bg-body bg-opacity-25"><a href="#harbor" data-link="translucent-bg-body">Pier</a></div></li></ul>',
					true,
				],
			] as const
			const fixture = render(
				`<button type="button" data-start>Start</button>${MODES.map(
					(mode) =>
						`<div data-bs-theme="${mode}" ${scope} class="bg-body text-body">${rows.map(([, html]) => html).join('')}</div>`,
				).join('')}`,
			)
			teardown.add(() => fixture.remove())
			requireValue(fixture.querySelector<HTMLElement>('[data-start]')).focus()
			for (const mode of MODES) {
				for (const [name, , white] of rows) {
					await userEvent.tab()
					const active = requireValue(document.activeElement)
					expect(active.getAttribute('data-link'), `${look} ${mode}`).toBe(name)
					const ring = requireValue(parseCSSColor(readStyle(active, 'outline-color'), active))
					results.push(
						`${look} ${mode} ${name}: ${white ? `${ring.slice(0, 3).join(',')} ${Number(ring[3].toFixed(2))}` : matchesColor(ring, readToken(active, '--bs-focus-ring-color'))}`,
					)
					expected.push(`${look} ${mode} ${name}: ${white ? `255,255,255 ${opacity}` : true}`)
				}
			}
			fixture.remove()
		}
		expect(results).toEqual(expected)
	})
})

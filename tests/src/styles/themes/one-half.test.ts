import upstream from 'bootstrap/dist/css/bootstrap.css?raw'
import variables from 'bootstrap/scss/_variables.scss?raw'
import sheet from '../../../../dist/src/styles/themes/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import stock from '../../../../dist/src/bootstrap/index.css?raw'
import { createTeardown, requireValue } from '@orkestrel/test'
import { adoptSheet, parseCSSColor, readContrast, readToken, render } from '@orkestrel/test/browser'
import { afterEach, describe, expect, it } from 'vitest'
import { THEME_KEYS, flattenRules } from '../../../setupStyles.js'

const teardown = createTeardown()
// Each button state Bootstrap 5.3.8 moves toward black or white, under its `_variables.scss` amount
// name, beside the property its `.btn-KEY` declares.
const BUTTON = Object.freeze([
	['hover-bg', '--bs-btn-hover-bg'],
	['hover-border', '--bs-btn-hover-border-color'],
	['active-bg', '--bs-btn-active-bg'],
	['active-border', '--bs-btn-active-border-color'],
] as const)
// Each table state Bootstrap mixes its ink into its surface by, under its `_variables.scss` factor
// name, beside the property its `.table-KEY` declares.
const TABLE = Object.freeze([
	['striped-bg', '--bs-table-striped-bg'],
	['active-bg', '--bs-table-active-bg'],
	['hover-bg', '--bs-table-hover-bg'],
	['border', '--bs-table-border-color'],
] as const)
const PROPERTIES = Object.freeze([
	'--bs-btn-bg',
	...BUTTON.map(([, property]) => property),
	'--bs-table-color',
	'--bs-table-bg',
	...TABLE.map(([, property]) => property),
])
// A navbar link and navbar text on each text surface of a light root, a dark island in it, a dark
// root, and a light island in it, each surface named by its look and its fill.
const NAVBAR =
	'<nav class="navbar"><ul class="navbar-nav"><li class="nav-item"><a class="nav-link" href="#harbor">Harbor</a></li></ul><span class="navbar-text">Docked</span></nav>'
const SURFACES = ['bg-body', 'bg-body-tertiary', 'bg-body-secondary']
	.map((fill) => `<div class="${fill}" data-surface="${fill}">${NAVBAR}</div>`)
	.join('')
const NAVBAR_LOOKS = `<div data-vn-theme="one-half" data-bs-theme="light" data-look="light">${SURFACES}<div data-bs-theme="dark" data-look="dark island">${SURFACES}</div></div><div data-vn-theme="one-half" data-bs-theme="dark" data-look="dark">${SURFACES}<div data-bs-theme="light" data-look="light island">${SURFACES}</div></div>`

describe('One Half pack', () => {
	afterEach(() => teardown.destroy())

	it("derives every button and table hover, active, and stripe value in light and dark by Bootstrap's own amounts over the pack's own fills, beside a planted value (I-3)", () => {
		// Bootstrap's amounts, read from its own Sass variables as percents.
		const shades = BUTTON.map(([state]) =>
			Number(
				requireValue(
					new RegExp(`^\\$btn-${state}-shade-amount:\\s*([\\d.]+)%`, 'mu').exec(variables),
				)[1],
			),
		)
		const tints = BUTTON.map(([state]) =>
			Number(
				requireValue(
					new RegExp(`^\\$btn-${state}-tint-amount:\\s*([\\d.]+)%`, 'mu').exec(variables),
				)[1],
			),
		)
		const factors = TABLE.map(
			([state]) =>
				Math.round(
					Number(
						requireValue(
							new RegExp(`^\\$table-${state}-factor:\\s*([\\d.]+)`, 'mu').exec(variables),
						)[1],
					) * 1000,
				) / 10,
		)
		expect([shades, tints, factors]).toEqual([
			[15, 20, 20, 25],
			[15, 10, 20, 10],
			[5, 10, 7.5, 20],
		])
		const black = requireValue(parseCSSColor('#000'))
		const white = requireValue(parseCSSColor('#fff'))
		// Bootstrap's own compile, which the same arithmetic must reproduce, and which names each key's direction.
		const compiled = adoptSheet(upstream)
		const rules = flattenRules(compiled.sheet)
		compiled.release()
		const declared = THEME_KEYS.map((key) => {
			const values = Object.fromEntries(
				rules
					.filter(({ selector }) => selector === `.btn-${key}` || selector === `.table-${key}`)
					.flatMap(({ declarations }) => declarations)
					.map(({ property, value }) => [property, value.trim()]),
			)
			return PROPERTIES.map((property) => values[property] ?? '')
		})
		const directions = THEME_KEYS.map((key, index) => {
			const [fill, hover] = requireValue(declared[index]).map((value) =>
				requireValue(parseCSSColor(value)).slice(0, 3),
			)
			const sums = [fill, hover].map((color) =>
				requireValue(color).reduce((total, channel) => total + channel, 0),
			)
			return `${key} ${requireValue(sums[1]) < requireValue(sums[0]) ? 'shade' : 'tint'}`
		})
		expect(directions).toEqual([
			'primary shade',
			'secondary shade',
			'success shade',
			'info tint',
			'warning tint',
			'danger shade',
			'light shade',
			'dark tint',
		])
		for (const text of [stock, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const subjects = THEME_KEYS.map(
			(key) =>
				`<button type="button" class="btn btn-${key}">Go</button><table class="table table-${key}"><tbody><tr><td>One</td></tr></tbody></table>`,
		).join('')
		const fixture = render(
			`<div data-vn-theme="one-half" data-bs-theme="light">${subjects}</div><div data-vn-theme="one-half" data-bs-theme="dark">${subjects}</div>`,
		)
		teardown.add(() => fixture.remove())
		const planted = `${sheet}\n@layer theme { @scope ([data-vn-theme='one-half']) to ([data-vn-theme]) { :scope[data-bs-theme='light'] { --vn-btn-primary-hover-bg: #010203; } } }`
		const readings = [sheet, planted].map((text) => {
			const adopted = adoptSheet(text)
			try {
				// Each source's values, in property order: Bootstrap's compile, then the pack in each mode.
				const sources = [
					...THEME_KEYS.map(
						(key, index) => [`stock ${key}`, key, requireValue(declared[index])] as const,
					),
					...Array.from(fixture.children).flatMap((root) =>
						THEME_KEYS.map(
							(key, index) =>
								[
									`${root.getAttribute('data-bs-theme')} ${key}`,
									key,
									PROPERTIES.map((property) =>
										readToken(
											requireValue(
												root.children[index * 2 + (property.startsWith('--bs-btn') ? 0 : 1)],
											),
											property,
										),
									),
								] as const,
						),
					),
				]
				// Each row: its label, the color it moves toward, the color it moves, the percent, and the value.
				const rows = sources.flatMap(([label, key, values]) => {
					const colors = values.map((value) => requireValue(parseCSSColor(value)))
					const toward = directions.includes(`${key} shade`) ? black : white
					const fill = requireValue(colors[0])
					const ink = requireValue(colors[5])
					const surface = requireValue(colors[6])
					return [
						...BUTTON.map(
							([state], index) =>
								[
									`${label} btn ${state}`,
									toward,
									fill,
									requireValue((toward === black ? shades : tints)[index]),
									requireValue(colors[index + 1]),
								] as const,
						),
						...TABLE.map(
							([state], index) =>
								[
									`${label} table ${state}`,
									ink,
									surface,
									requireValue(factors[index]),
									requireValue(colors[index + 7]),
								] as const,
						),
					]
				})
				expect(rows).toHaveLength(3 * THEME_KEYS.length * (BUTTON.length + TABLE.length))
				return {
					misses: rows
						.filter(([, toward, base, percent, value]) =>
							base
								.slice(0, 3)
								.some(
									(channel, index) =>
										Math.round(
											(requireValue(toward[index]) * percent + channel * (100 - percent)) / 100,
										) !== value[index],
								),
						)
						.map(([label]) => label),
					hover: rows
						.filter(([label]) => label.endsWith(' primary btn hover-bg'))
						.map(([label, , , , value]) => `${label} ${value.join(',')}`),
				}
			} finally {
				adopted.release()
			}
		})
		const { misses, hover } = requireValue(readings[0])
		expect(misses).toEqual([])
		// The pack is in force: its light hover is the derived one, and its dark hover is neither that nor Bootstrap's.
		expect(hover.slice(0, 2)).toEqual([
			'stock primary btn hover-bg 11,94,215,1',
			'light primary btn hover-bg 1,101,144,1',
		])
		expect(new Set(hover.map((entry) => entry.split(' ').at(-1))).size).toBe(3)
		expect(requireValue(readings[1]).misses).toEqual(['light primary btn hover-bg'])
	})

	it("reads the navbar link and text at 4.5:1 on the body, tertiary, and secondary surfaces in light and in nested opposite-mode islands, where Bootstrap's 0.65 falls under it on each light surface", () => {
		for (const text of [stock, styles, sheet]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		// The control restores Bootstrap's opacity everywhere; each reading mounts its own nodes, because
		// Chromium can keep a link's resolved color when a custom property it reads changes in place.
		const control = '[data-surface] { --vn-navbar-opacity: 0.65; }'
		const readings = [[], [control]].map((texts) => {
			const sheets = texts.map((text) => adoptSheet(text))
			const fixture = render(NAVBAR_LOOKS)
			try {
				return Array.from(
					fixture.querySelectorAll<HTMLElement>('.nav-link, .navbar-text'),
					(element) => ({
						surface: `${requireValue(element.closest<HTMLElement>('[data-look]')).dataset.look} ${requireValue(element.closest<HTMLElement>('[data-surface]')).dataset.surface}`,
						ratio: readContrast(element),
					}),
				)
			} finally {
				fixture.remove()
				for (const adopted of sheets) adopted.release()
			}
		})
		const painted = requireValue(readings[0])
		const controlled = requireValue(readings[1])
		// A link and a text on three surfaces of each of four looks.
		expect(painted).toHaveLength(24)
		expect(painted.filter(({ ratio }) => ratio < 4.5)).toEqual([])
		const light = painted.flatMap(({ surface }, index) =>
			surface.startsWith('light') ? [index] : [],
		)
		expect(light).toHaveLength(12)
		expect(controlled.flatMap(({ ratio }, index) => (ratio < 4.5 ? [index] : []))).toEqual(light)
	})
})

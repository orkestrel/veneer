import sheet from '../../../dist/src/highcontrast/index.css?raw'
import onehalfSheet from '../../../dist/src/onehalf/index.css?raw'
import themes from '../../../dist/src/styles/themes/index.css?raw'
import styles from '../../../dist/src/styles/index.css?raw'
import stock from '../../../dist/src/bootstrap/index.css?raw'
import compiled from 'bootstrap/dist/css/bootstrap.css?raw'
import variables from 'bootstrap/scss/_variables.scss?raw'
import { createTeardown, requireValue } from '@orkestrel/test'
import {
	adoptSheet,
	buildContrast,
	matchesColor,
	parseCSSColor,
	pressKeys,
	readColorContrast,
	readContrast,
	readLayerNames,
	releaseMedia,
	readStyle,
	readToken,
	render,
	stageMedia,
} from '@orkestrel/test/browser'
import { TOKEN_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import derived from '../../fixtures/styles/highcontrast.json'
import onehalf from '../../fixtures/styles/onehalf.json'
import { LAYER_ORDER, LAYER_STATEMENT, collectLeaves } from '../../setup.js'
import {
	collectLiteralTokens,
	collectTokenMisses,
	readIconColor,
	resolveColor,
} from '../../setupBrowser.js'
import {
	buildPackBars,
	THEME_KEYS,
	flattenRules,
	readScopes,
	scanSheetRules,
} from '../../setupStyles.js'

const teardown = createTeardown()
const LIGHT = ':scope, [data-bs-theme="light"]'
const DARK = ':scope[data-bs-theme="dark"], [data-bs-theme="dark"]'
const FIXTURE: Readonly<Record<'light' | 'dark', Readonly<Record<string, string>>>> = derived
const PACK_BARS = Object.freeze({
	text: 7,
	label: { light: 7, dark: 4.5 },
	tertiary: { light: 4.5, dark: 4.5 },
	border: 3,
} as const)
const BUTTON = Object.freeze([
	['hover-bg', '--bs-btn-hover-bg'],
	['hover-border', '--bs-btn-hover-border-color'],
	['active-bg', '--bs-btn-active-bg'],
	['active-border', '--bs-btn-active-border-color'],
] as const)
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
const NAVBAR =
	'<nav class="navbar"><ul class="navbar-nav"><li class="nav-item"><a class="nav-link" href="#harbor">Harbor</a></li></ul><span class="navbar-text">Docked</span></nav>'
const SURFACES = ['bg-body', 'bg-body-tertiary', 'bg-body-secondary']
	.map((fill) => `<div class="${fill}" data-surface="${fill}">${NAVBAR}</div>`)
	.join('')
const NAVBAR_LOOKS = `<div data-vn-theme="highcontrast" data-bs-theme="light" data-look="light">${SURFACES}<div data-bs-theme="dark" data-look="dark island">${SURFACES}</div></div><div data-vn-theme="highcontrast" data-bs-theme="dark" data-look="dark">${SURFACES}<div data-bs-theme="light" data-look="light island">${SURFACES}</div></div>`
const NESTED_PROBE =
	'<div class="text-body border" data-part="card">Harbor</div><button type="button" class="btn btn-primary" data-part="action">Book</button>'
const NESTED_CASES = Object.freeze(
	(
		[
			{ outer: 'onehalf', outerSheet: onehalfSheet },
			{ outer: 'default', outerSheet: themes },
		] as const
	).flatMap((pack) => (['light', 'dark'] as const).map((mode) => Object.freeze({ ...pack, mode }))),
)

describe('High contrast pack', () => {
	afterEach(() => teardown.destroy())

	it('ships the shared order with only the High contrast scope, literal token declarations, and the exact One Half key set', () => {
		expect(sheet.trimStart().startsWith(LAYER_STATEMENT)).toBe(true)
		expect(sheet).not.toContain(':root')
		expect(sheet).not.toContain('default')
		expect(sheet).not.toContain('onehalf')
		const adopted = adoptSheet(sheet)
		teardown.add(() => adopted.release())
		expect(requireValue(adopted.sheet.cssRules[0]).cssText).toBe(LAYER_STATEMENT)
		expect(readLayerNames(adopted.sheet)).toEqual([...LAYER_ORDER, 'theme'])
		expect(
			scanSheetRules(adopted.sheet)
				.filter(({ rule }) => rule instanceof CSSLayerBlockRule)
				.map(({ rule }) => rule.cssText.split('{')[0]?.trim()),
		).toEqual(['@layer theme'])
		expect(
			readScopes(adopted.sheet).map(({ start, end, layer, rules }) => ({
				start,
				end,
				layer,
				selectors: rules.map(({ selector }) => selector),
			})),
		).toEqual([
			{
				start: '[data-vn-theme="highcontrast"]',
				end: '[data-vn-theme]',
				layer: 'theme',
				selectors: [LIGHT, DARK],
			},
		])
		const tokens = new Set([
			'color-scheme',
			...collectLeaves(TOKEN_NAMES.bootstrap).map(([, name]) => name),
			...collectLeaves(TOKEN_NAMES.veneer).map(([, name]) => name),
		])
		expect(collectLiteralTokens(flattenRules(adopted.sheet), [LIGHT, DARK], tokens)).toEqual([])
		const [light, dark] = flattenRules(adopted.sheet).map(({ declarations }) =>
			declarations.map(({ property }) => property).sort(),
		)
		expect(dark).toEqual(light)
		expect(light).toEqual(Object.keys(onehalf.light).sort())
		expect(requireValue(light).filter((property) => property.startsWith('--vn-'))).toEqual(
			collectLeaves(TOKEN_NAMES.veneer)
				.filter(
					([path]) =>
						['btn', 'carousel', 'form', 'navbar', 'page', 'purple', 'table'].includes(
							path[0] ?? '',
						) ||
						(path[0] === 'syntax' && path[1] !== 'gutter') ||
						path.join('.') === 'toast.bg',
				)
				.map(([, name]) => name)
				.sort(),
		)
		const scope = requireValue(
			Array.from(adopted.sheet.cssRules).findLast((rule) => rule instanceof CSSLayerBlockRule),
		)
		if (!(scope instanceof CSSLayerBlockRule)) throw new Error('The sheet ends in no layer block')
		const inner = requireValue(scope.cssRules[0])
		if (!(inner instanceof CSSScopeRule)) throw new Error('The layer holds no scope')
		inner.insertRule('.btn-primary { color: red; }', inner.cssRules.length)
		expect(collectLiteralTokens(flattenRules(adopted.sheet), [LIGHT, DARK], tokens)).toEqual([
			'.btn-primary color',
		])
	})

	it("applies High contrast's light and dark maps from the derived fixture, beside an element outside the pack", () => {
		const adopted = adoptSheet(sheet)
		teardown.add(() => adopted.release())
		const pair = readScopes(adopted.sheet).find(
			({ start }) => start === '[data-vn-theme="highcontrast"]',
		)
		expect(
			requireValue(pair).rules.map(({ declarations }) =>
				Object.fromEntries(declarations.map(({ property, value }) => [property, value.trim()])),
			),
		).toEqual([FIXTURE.light, FIXTURE.dark])
		for (const text of [stock, styles]) {
			const added = adoptSheet(text)
			teardown.add(() => added.release())
		}
		const fixture = render(`
			<div data-vn-theme="highcontrast"><div data-bs-theme="dark"></div></div>
			<div data-vn-theme="highcontrast" data-bs-theme="dark"></div>
			<div data-bs-theme="light"></div>
		`)
		teardown.add(() => fixture.remove())
		const [root, darkRoot, outside] = Array.from(fixture.children)
		const island = requireValue(requireValue(root).firstElementChild)
		expect(collectTokenMisses(requireValue(root), FIXTURE.light)).toEqual([])
		expect(collectTokenMisses(island, FIXTURE.dark)).toEqual([])
		expect(collectTokenMisses(requireValue(darkRoot), FIXTURE.dark)).toEqual([])
		expect(readStyle(requireValue(root), 'color-scheme')).toBe('light')
		expect(readStyle(island, 'color-scheme')).toBe('dark')
		expect(readToken(requireValue(outside), '--bs-primary')).toBe('#0d6efd')
		expect(readToken(requireValue(outside), '--vn-btn-primary-hover-bg')).toBe('#0b5ed7')
		expect(collectTokenMisses(requireValue(outside), FIXTURE.light).length).toBeGreaterThan(150)
	})

	it('holds every High contrast bar at or above its ratio in light and dark, beside focus-ring black and buildContrast controls', () => {
		for (const text of [stock, styles, sheet]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const rows = buildPackBars(PACK_BARS)
		const fixture = render(
			'<div data-vn-theme="highcontrast"></div><div data-vn-theme="highcontrast" data-bs-theme="dark"></div>',
		)
		teardown.add(() => fixture.remove())
		const results = []
		const ratios: number[] = []
		for (const [index, mode] of (['light', 'dark'] as const).entries()) {
			const root = requireValue(fixture.children[index])
			for (const { foreground, ink, background, bar } of rows.filter(({ modes }) =>
				modes.includes(mode),
			)) {
				const probe = render(
					`<span style="color: ${ink}; background-color: var(${background})">Harbor</span>`,
				)
				root.append(probe)
				const ratio = readContrast(requireValue(probe.firstElementChild))
				probe.remove()
				ratios.push(ratio)
				results.push({
					label: `${mode} ${foreground} as ${ink} on ${background}: ${ratio.toFixed(2)} (< ${bar})`,
					ratio,
					bar,
				})
			}
			const blackProbe = render(
				'<span style="color: var(--bs-focus-ring-color); background-color: #000000">Harbor</span>',
			)
			root.append(blackProbe)
			const blackRatio = readContrast(requireValue(blackProbe.firstElementChild))
			blackProbe.remove()
			expect(blackRatio, `${mode} focus ring against black`).toBeGreaterThanOrEqual(3)
			for (const bar of [7, 4.5, 3]) {
				const control = buildContrast(bar)
				root.append(control.root)
				expect(readContrast(control.refused)).toBeLessThan(bar)
				expect(readContrast(control.accepted)).toBeGreaterThanOrEqual(bar)
				control.root.remove()
			}
		}
		const missed = results.filter(({ ratio, bar }) => ratio < bar).map(({ label }) => label)
		expect(missed).toEqual([])
		expect(ratios.length).toBe(
			rows.filter(({ modes }) => modes.includes('light')).length +
				rows.filter(({ modes }) => modes.includes('dark')).length,
		)
	})

	it('refuses a planted light secondary ink that drops below 7:1, where the committed sheet clears the bar', () => {
		for (const text of [stock, styles, sheet]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const row = requireValue(
			buildPackBars(PACK_BARS).find(
				({ modes, foreground, background, bar }) =>
					modes.includes('light') &&
					foreground === '--bs-secondary-color' &&
					background === '--bs-secondary-bg' &&
					bar === 7,
			),
		)
		const fixture = render('<div data-vn-theme="highcontrast" data-bs-theme="light"></div>')
		teardown.add(() => fixture.remove())
		const root = requireValue(fixture.firstElementChild)
		const probe = render(
			`<span style="color: ${row.ink}; background-color: var(${row.background})">Harbor</span>`,
		)
		root.append(probe)
		const subject = requireValue(probe.firstElementChild)
		expect(readContrast(subject)).toBeGreaterThanOrEqual(row.bar)
		const planted = adoptSheet(
			"@layer theme { @scope ([data-vn-theme='highcontrast']) to ([data-vn-theme]) { :scope, [data-bs-theme='light'] { --bs-secondary-color: #666666; } } }",
		)
		teardown.add(() => planted.release())
		expect(readContrast(subject)).toBeLessThan(row.bar)
	})

	it('refuses a planted dark border color that drops below 3:1 on the secondary surface, where the committed sheet clears the bar', () => {
		for (const text of [stock, styles, sheet]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const row = requireValue(
			buildPackBars(PACK_BARS).find(
				({ modes, foreground, background, bar }) =>
					modes.includes('dark') &&
					foreground === '--bs-border-color' &&
					background === '--bs-secondary-bg' &&
					bar === 3,
			),
		)
		const fixture = render('<div data-vn-theme="highcontrast" data-bs-theme="dark"></div>')
		teardown.add(() => fixture.remove())
		const root = requireValue(fixture.firstElementChild)
		const probe = render(
			`<span style="color: ${row.ink}; background-color: var(${row.background})">Harbor</span>`,
		)
		root.append(probe)
		const subject = requireValue(probe.firstElementChild)
		expect(readContrast(subject)).toBeGreaterThanOrEqual(row.bar)
		const planted = adoptSheet(
			"@layer theme { @scope ([data-vn-theme='highcontrast']) to ([data-vn-theme]) { :scope[data-bs-theme='dark'], [data-bs-theme='dark'] { --bs-border-color: #666666; } } }",
		)
		teardown.add(() => planted.release())
		expect(readContrast(subject)).toBeLessThan(row.bar)
	})

	it('refuses a planted focus ring color that drops below 3:1 against black, where the committed sheet clears the bar', () => {
		for (const text of [stock, styles, sheet]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render('<div data-vn-theme="highcontrast" data-bs-theme="light"></div>')
		teardown.add(() => fixture.remove())
		const root = requireValue(fixture.firstElementChild)
		const probe = render(
			'<span style="color: var(--bs-focus-ring-color); background-color: #000000">Harbor</span>',
		)
		root.append(probe)
		const subject = requireValue(probe.firstElementChild)
		expect(readContrast(subject)).toBeGreaterThanOrEqual(3)
		const planted = adoptSheet(
			"@layer theme { @scope ([data-vn-theme='highcontrast']) to ([data-vn-theme]) { :scope, [data-bs-theme='light'] { --bs-focus-ring-color: #113388; } } }",
		)
		teardown.add(() => planted.release())
		expect(readContrast(subject)).toBeLessThan(3)
	})

	it.each(['light', 'dark'] as const)(
		"draws the High contrast valid and invalid icons in the pack's feedback colors in %s",
		(mode) => {
			for (const text of [stock, styles, sheet]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const controls =
				'<input class="form-control is-valid" aria-label="Valid"><input class="form-control is-invalid" aria-label="Invalid"><select class="form-select is-valid" aria-label="Chosen"><option>One</option></select><select class="form-select is-invalid" aria-label="Refused"><option>One</option></select>'
			const fixture = render(
				`<div data-vn-theme="highcontrast" data-bs-theme="${mode}">${controls}</div><div data-bs-theme="${mode}">${controls}</div>`,
			)
			teardown.add(() => fixture.remove())
			const [rooted, stockRoot] = Array.from(fixture.children)
			const [valid, invalid, chosen, refused] = Array.from(requireValue(rooted).children)
			for (const [element, token] of [
				[valid, '--bs-form-valid-color'],
				[invalid, '--bs-form-invalid-color'],
				[chosen, '--bs-form-valid-color'],
				[refused, '--bs-form-invalid-color'],
			] as const) {
				expect(
					matchesColor(
						`#${readIconColor(requireValue(element))}`,
						readToken(requireValue(element), token),
					),
					`${mode} ${element?.getAttribute('aria-label')}`,
				).toBe(true)
			}
			const [plain] = Array.from(requireValue(stockRoot).children)
			expect(readIconColor(requireValue(plain))).toBe('198754')
		},
	)

	it("draws the High contrast ring 0.125rem wide and opaque in the pack's focus blue on a field, every button variant, and the navbar toggler", async () => {
		const markup = `<input class="form-control" aria-label="Berth" data-kind="field">${THEME_KEYS.map(
			(key) =>
				`<button type="button" class="btn btn-${key}" data-kind="btn-${key}">Go</button><button type="button" class="btn btn-outline-${key}" data-kind="btn-outline-${key}">Go</button>`,
		).join(
			'',
		)}<nav class="navbar"><button type="button" class="navbar-toggler" aria-label="Menu" data-kind="toggler"><span class="navbar-toggler-icon"></span></button></nav>`
		const kinds = Array.from(markup.matchAll(/data-kind="([^"]+)"/gu), ([, kind]) =>
			requireValue(kind),
		)
		const spread = /^(.+) 0px 0px 0px ([0-9]+)px$/u
		teardown.add(() => releaseMedia())
		await stageMedia({ motion: false })
		const adopted = [stock, styles, sheet].map((text) => adoptSheet(text))
		for (const entry of adopted) teardown.add(() => entry.release())
		const fixture = render(
			['light', 'dark']
				.map(
					(mode) =>
						`<div data-vn-theme="highcontrast" data-bs-theme="${mode}" class="bg-body text-body">${markup}</div>`,
				)
				.join(''),
		)
		teardown.add(() => fixture.remove())
		requireValue(fixture.querySelector<HTMLElement>('[data-kind="field"]')).focus()
		await pressKeys('{Tab}')
		const samples = Array.from(fixture.children).map((root) =>
			kinds.map((kind) => {
				const control = requireValue(root.querySelector<HTMLElement>(`[data-kind="${kind}"]`))
				control.focus()
				const sample = {
					kind,
					shadow: readStyle(control, 'box-shadow'),
					border: readStyle(control, 'border-color'),
					ring: readToken(control, '--bs-focus-ring-color'),
				}
				control.blur()
				return sample
			}),
		)
		for (const [index, mode] of (['light', 'dark'] as const).entries()) {
			const ringColor = requireValue(FIXTURE[mode]['--bs-focus-ring-color'])
			for (const { kind, shadow, ring } of requireValue(samples[index])) {
				const parts = spread.exec(shadow ?? '')
				expect(parts, `${mode} ${kind}: ${shadow}`).not.toBeNull()
				expect(parts?.[2], `${mode} ${kind} ring width`).toBe('2')
				expect(
					matchesColor(requireValue(parts?.[1]), ringColor),
					`${mode} ${kind} ring color: ${shadow}`,
				).toBe(true)
				expect(ring).toBe(ringColor)
			}
			const field = requireValue(samples[index]?.find(({ kind }) => kind === 'field'))
			expect(matchesColor(requireValue(field.border), ringColor)).toBe(true)
			expect(FIXTURE[mode]['--vn-form-focus-border']).toBe(ringColor)
			expect(FIXTURE[mode]['--vn-navbar-toggler-focus-ring']).toBe(ringColor)
		}
		const roots = render(
			'<div data-vn-theme="highcontrast" data-bs-theme="light"></div><div data-vn-theme="highcontrast" data-bs-theme="dark"></div>',
		)
		teardown.add(() => roots.remove())
		for (const root of Array.from(roots.children)) {
			expect(readToken(root, '--bs-focus-ring-width')).toBe('0.125rem')
			expect(resolveColor(root, '--bs-focus-ring-color')[3]).toBe(1)
			expect(readToken(root, '--vn-btn-primary-focus-rgb')).toBe(
				resolveColor(root, '--bs-focus-ring-color').slice(0, 3).join(', '),
			)
		}
	})

	it.each(['light', 'dark'] as const)(
		"draws the ring of a focused field under validation at High contrast's ring width, opaque, in its state color, and at 3:1 or more on the body in %s",
		async (mode) => {
			teardown.add(() => releaseMedia())
			await stageMedia({ motion: false })
			const fields =
				'<input class="form-control is-valid"><select class="form-select is-valid"><option>Pier</option></select><input type="checkbox" class="form-check-input is-valid"><form class="was-validated"><input class="form-control" value="x" required></form><input class="form-control is-invalid"><select class="form-select is-invalid"><option>Pier</option></select><input type="checkbox" class="form-check-input is-invalid"><form class="was-validated"><input class="form-control" required></form>'
			const fixture = render(
				`<div data-vn-theme="highcontrast" data-bs-theme="${mode}" class="bg-body">${fields}</div>`,
			)
			teardown.add(() => fixture.remove())
			const root = requireValue(fixture.firstElementChild)
			const [halos, rings] = [[stock], [stock, styles, sheet]].map((texts) => {
				const adopted = texts.map((text) => adoptSheet(text))
				try {
					return Array.from(
						root.querySelectorAll<HTMLElement>('.form-control, .form-select, .form-check-input'),
						(field) => {
							field.focus()
							const parts = /^(.+) 0px 0px 0px ([0-9]+)px$/u.exec(readStyle(field, 'box-shadow'))
							const color = requireValue(parseCSSColor(requireValue(parts?.[1])))
							return {
								width: requireValue(parts?.[2]),
								alpha: color[3],
								states: (['valid', 'invalid'] as const).filter((state) =>
									matchesColor(color, requireValue(FIXTURE[mode][`--bs-form-${state}-color`])),
								),
								passes: readColorContrast(root, requireValue(parts?.[1])) >= 3,
							}
						},
					)
				} finally {
					for (const entry of adopted) entry.release()
				}
			})
			expect(rings).toEqual(
				['valid', 'invalid'].flatMap((state) =>
					Array.from({ length: 4 }, () => ({
						width: '2',
						alpha: 1,
						states: [state],
						passes: true,
					})),
				),
			)
			expect(halos?.map(({ width, alpha, passes }) => ({ width, alpha, passes }))).toEqual(
				Array.from({ length: 8 }, () => ({ width: '4', alpha: 0.25, passes: false })),
			)
		},
	)

	it.each([false, true])(
		'wins over the styles roots on the document root in both sheet orders (highcontrast first: %s)',
		(first) => {
			for (const text of first ? [stock, sheet, styles] : [stock, styles, sheet]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const root = document.documentElement
			const prior = root.getAttribute('data-vn-theme')
			root.setAttribute('data-vn-theme', 'highcontrast')
			teardown.add(() =>
				prior === null
					? root.removeAttribute('data-vn-theme')
					: root.setAttribute('data-vn-theme', prior),
			)
			const fixture = render('<button type="button" class="btn btn-primary">Primary</button>')
			teardown.add(() => fixture.remove())
			expect(readToken(root, '--vn-btn-primary-hover-bg')).toBe(
				FIXTURE.light['--vn-btn-primary-hover-bg'],
			)
			expect(readToken(root, '--bs-primary')).toBe(FIXTURE.light['--bs-primary'])
			expect(
				matchesColor(
					readStyle(requireValue(fixture.firstElementChild), 'background-color'),
					requireValue(FIXTURE.light['--bs-primary']),
				),
			).toBe(true)
			root.removeAttribute('data-vn-theme')
			expect(readToken(root, '--vn-btn-primary-hover-bg')).toBe('#0b5ed7')
		},
	)

	it.each([false, true])(
		'lets an unlayered consumer token beat the High contrast value (consumer first: %s)',
		(first) => {
			const consumer = "[data-vn-theme='highcontrast'] { --bs-primary: #123456; }"
			const reset =
				"@layer reset { [data-vn-theme='highcontrast'] [data-bs-theme='dark'] { --bs-primary: #654321; } }"
			for (const text of first
				? [consumer, reset, stock, sheet]
				: [stock, sheet, reset, consumer]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const fixture = render(
				'<div data-vn-theme="highcontrast"><div data-bs-theme="dark"></div></div>',
			)
			teardown.add(() => fixture.remove())
			const root = requireValue(fixture.firstElementChild)
			expect(readToken(root, '--bs-primary')).toBe('#123456')
			expect(readToken(requireValue(root.firstElementChild), '--bs-primary')).toBe(
				FIXTURE.dark['--bs-primary'],
			)
		},
	)

	it("paints a toast with High contrast's opaque body color, beside Bootstrap's translucent toast in the Default pack", () => {
		for (const text of [stock, styles, themes, sheet]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const toast =
			'<div class="toast show"><div class="toast-header">Receipt</div><div class="toast-body">Saved</div></div>'
		const modes = `<div data-bs-theme="light">${toast}</div><div data-bs-theme="dark">${toast}</div>`
		const fixture = render(
			`<div>${toast}${modes}</div><div data-vn-theme="default">${toast}${modes}</div><div data-vn-theme="highcontrast">${toast}${modes}</div>`,
		)
		teardown.add(() => fixture.remove())
		const paints = Array.from(fixture.children).map((frame) =>
			Array.from(frame.querySelectorAll('.toast'), (node) => readStyle(node, 'background-color')),
		)
		const upstream = [
			'rgba(255, 255, 255, 0.85)',
			'rgba(255, 255, 255, 0.85)',
			'rgba(33, 37, 41, 0.85)',
		]
		expect(paints).toEqual([
			upstream,
			upstream,
			['rgb(255, 255, 255)', 'rgb(255, 255, 255)', 'rgb(30, 30, 30)'],
		])
	})

	it("derives every button and table hover, active, and stripe value in light and dark by Bootstrap's own amounts over High contrast's fills, beside a planted value", () => {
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
		const black = requireValue(parseCSSColor('#000'))
		const white = requireValue(parseCSSColor('#fff'))
		const upstreamSheet = adoptSheet(compiled)
		const rules = flattenRules(upstreamSheet.sheet)
		upstreamSheet.release()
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
		for (const text of [stock, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const subjects = THEME_KEYS.map(
			(key) =>
				`<button type="button" class="btn btn-${key}">Go</button><table class="table table-${key}"><tbody><tr><td>One</td></tr></tbody></table>`,
		).join('')
		const fixture = render(
			`<div data-vn-theme="highcontrast" data-bs-theme="light">${subjects}</div><div data-vn-theme="highcontrast" data-bs-theme="dark">${subjects}</div>`,
		)
		teardown.add(() => fixture.remove())
		const planted = `${sheet}\n@layer theme { @scope ([data-vn-theme='highcontrast']) to ([data-vn-theme]) { :scope[data-bs-theme='light'] { --vn-btn-primary-hover-bg: #010203; } } }`
		const samples = [sheet, planted].map((text) => {
			const adopted = adoptSheet(text)
			try {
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
				}
			} finally {
				adopted.release()
			}
		})
		expect(requireValue(samples[0]).misses).toEqual([])
		expect(requireValue(samples[1]).misses).toEqual(['light primary btn hover-bg'])
	})

	it('reads the navbar link and text at 7:1 on the body, tertiary, and secondary surfaces in light, dark, and nested opposite-mode islands', () => {
		for (const text of [stock, styles, sheet]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const control = '[data-surface] { --vn-navbar-opacity: 0.65; }'
		const samples = [[], [control]].map((texts) => {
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
		const painted = requireValue(samples[0])
		const controlled = requireValue(samples[1])
		expect(painted).toHaveLength(24)
		expect(painted.filter(({ ratio }) => ratio < 7)).toEqual([])
		expect(controlled.filter(({ ratio }) => ratio < 7).length).toBeGreaterThan(0)
	})

	it.for(NESTED_CASES)(
		'equals standalone High contrast text, border, primary button, and token values inside $outer in $mode across sheet orders',
		({ outer, outerSheet, mode }) => {
			const tokens = Object.keys(FIXTURE.light)
			for (const texts of [
				[stock, styles, outerSheet, sheet],
				[stock, styles, sheet, outerSheet],
			]) {
				const adopted = texts.map((text) => adoptSheet(text))
				const fixture = render(`
					<div data-vn-theme="highcontrast" data-bs-theme="${mode}" data-sample="alone">${NESTED_PROBE}</div>
					<div data-vn-theme="${outer}" data-bs-theme="light" data-outer="light">${NESTED_PROBE}<div data-vn-theme="highcontrast" data-bs-theme="${mode}" data-sample="nested">${NESTED_PROBE}</div></div>
					<div data-vn-theme="${outer}" data-bs-theme="dark" data-outer="dark">${NESTED_PROBE}<div data-vn-theme="highcontrast" data-bs-theme="${mode}" data-sample="nested">${NESTED_PROBE}</div></div>
				`)
				try {
					const alone = requireValue(fixture.querySelector('[data-sample="alone"]'))
					const aloneCard = requireValue(alone.querySelector('[data-part="card"]'))
					const aloneAction = requireValue(alone.querySelector('[data-part="action"]'))
					const aloneColors = [
						readStyle(aloneCard, 'color'),
						readStyle(aloneCard, 'border-top-color'),
						readStyle(aloneAction, 'background-color'),
						readStyle(aloneAction, 'color'),
					]
					for (const frame of fixture.querySelectorAll('[data-outer]')) {
						const outerCard = requireValue(frame.querySelector(':scope > [data-part="card"]'))
						const outerAction = requireValue(frame.querySelector(':scope > [data-part="action"]'))
						const nested = requireValue(frame.querySelector('[data-sample="nested"]'))
						const nestedCard = requireValue(nested.querySelector('[data-part="card"]'))
						const nestedAction = requireValue(nested.querySelector('[data-part="action"]'))
						const outerColors = [
							readStyle(outerCard, 'color'),
							readStyle(outerCard, 'border-top-color'),
							readStyle(outerAction, 'background-color'),
							readStyle(outerAction, 'color'),
						]
						const nestedColors = [
							readStyle(nestedCard, 'color'),
							readStyle(nestedCard, 'border-top-color'),
							readStyle(nestedAction, 'background-color'),
							readStyle(nestedAction, 'color'),
						]
						expect(outerColors, `${outer} ${frame.getAttribute('data-outer')}`).not.toStrictEqual(
							aloneColors,
						)
						expect(nestedColors, `${outer} ${frame.getAttribute('data-outer')}`).toStrictEqual(
							aloneColors,
						)
						expect(
							tokens.filter((name) => readStyle(nested, name) !== readStyle(alone, name)),
							`${outer} ${frame.getAttribute('data-outer')} token leaks`,
						).toEqual([])
					}
				} finally {
					fixture.remove()
					for (const entry of adopted) entry.release()
				}
			}
		},
	)
})

import sheet from '../../../dist/src/onehalf/index.css?raw'
import live from '../../../src/onehalf/index.scss?inline'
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
import derived from '../../fixtures/styles/onehalf.json'
import { LAYER_ORDER, LAYER_STATEMENT, collectLeaves } from '../../setup.js'
import {
	collectLiteralTokens,
	collectTokenMisses,
	readIconColor,
	readTokens,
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
const NAVBAR_LOOKS = `<div data-vn-theme="onehalf" data-bs-theme="light" data-look="light">${SURFACES}<div data-bs-theme="dark" data-look="dark island">${SURFACES}</div></div><div data-vn-theme="onehalf" data-bs-theme="dark" data-look="dark">${SURFACES}<div data-bs-theme="light" data-look="light island">${SURFACES}</div></div>`

describe('One Half pack', () => {
	afterEach(() => teardown.destroy())

	it('ships the shared order with only the One Half scope, literal token declarations, and no fabricated defaults', () => {
		expect(sheet.trimStart().startsWith(LAYER_STATEMENT)).toBe(true)
		expect(sheet).not.toContain(':root')
		expect(sheet).not.toContain('default')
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
				start: '[data-vn-theme="onehalf"]',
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
		// Light and dark declare the same names, covering every registered paint, purple, page, syntax,
		// and toast background token.
		const [light, dark] = flattenRules(adopted.sheet).map(({ declarations }) =>
			declarations.map(({ property }) => property).sort(),
		)
		expect(dark).toEqual(light)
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

	it("applies One Half's light and dark maps from the derived fixture, beside an element outside the pack", () => {
		const adopted = adoptSheet(sheet)
		teardown.add(() => adopted.release())
		const pair = readScopes(adopted.sheet).find(
			({ start }) => start === '[data-vn-theme="onehalf"]',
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
			<div data-vn-theme="onehalf"><div data-bs-theme="dark"></div></div>
			<div data-vn-theme="onehalf" data-bs-theme="dark"></div>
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

	it.each(['light', 'dark'] as const)(
		"draws the One Half valid and invalid icons in the pack's feedback colors in %s, where Bootstrap's fixed fills differ from them in dark",
		(mode) => {
			for (const text of [stock, styles, sheet]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const controls =
				'<input class="form-control is-valid" aria-label="Valid"><input class="form-control is-invalid" aria-label="Invalid"><select class="form-select is-valid" aria-label="Chosen"><option>One</option></select><select class="form-select is-invalid" aria-label="Refused"><option>One</option></select>'
			const fixture = render(
				`<div data-vn-theme="onehalf" data-bs-theme="${mode}">${controls}</div><div data-bs-theme="${mode}">${controls}</div>`,
			)
			teardown.add(() => fixture.remove())
			// The icon's color is written in the image, so the reading takes it from the resolved image.
			// A select paints its chevron first and the icon after it, so the last color is the icon's.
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
			// Control: outside the pack, Bootstrap's own icon keeps its fixed fill, which is not the feedback color in dark.
			const [plain] = Array.from(requireValue(stockRoot).children)
			expect(readIconColor(requireValue(plain))).toBe('198754')
			expect(
				matchesColor(
					`#${readIconColor(requireValue(plain))}`,
					readToken(requireValue(plain), '--bs-form-valid-color'),
				),
			).toBe(mode === 'light')
		},
	)

	it('holds every One Half bar at or above its ratio in light and dark, beside buildContrast controls', () => {
		for (const text of [stock, styles, sheet]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const rows = buildPackBars()
		const fixture = render(
			`<div data-vn-theme="onehalf"></div><div data-vn-theme="onehalf" data-bs-theme="dark"></div>`,
		)
		teardown.add(() => fixture.remove())
		const readings = []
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
				readings.push({
					label: `${mode} ${foreground} as ${ink} on ${background}: ${ratio.toFixed(2)}`,
					ratio,
					bar,
				})
			}
			for (const bar of [4.5, 3]) {
				const control = buildContrast(bar)
				root.append(control.root)
				expect(readContrast(control.refused)).toBeLessThan(bar)
				expect(readContrast(control.accepted)).toBeGreaterThanOrEqual(bar)
				control.root.remove()
			}
		}
		const missed = readings.filter(({ ratio, bar }) => ratio < bar).map(({ label }) => label)
		expect(missed).toEqual([])
		expect(ratios.length).toBe(
			rows.filter(({ modes }) => modes.includes('light')).length +
				rows.filter(({ modes }) => modes.includes('dark')).length,
		)
		const raw = render(
			'<span style="color: #0184bc; background-color: var(--bs-body-bg)">Harbor</span>',
		)
		requireValue(fixture.firstElementChild).append(raw)
		expect(readContrast(requireValue(raw.firstElementChild))).toBeLessThan(4.5)
		raw.remove()
		// The foreground as the navbar's ink and the pre-bar code color on the dark info surface fall
		// under the bar, where the same foreground painted opaque clears it.
		const [lightRoot, darkRoot] = Array.from(fixture.children)
		const controls = render(`
			<span style="color: rgba(56, 58, 66, 0.65); background-color: var(--bs-tertiary-bg)">Harbor</span>
			<span style="color: #383a42; background-color: var(--bs-tertiary-bg)">Harbor</span>
		`)
		requireValue(lightRoot).append(controls)
		const [translucent, opaque] = Array.from(controls.children)
		expect(readContrast(requireValue(translucent))).toBeLessThan(4.5)
		expect(readContrast(requireValue(opaque))).toBeGreaterThanOrEqual(4.5)
		controls.remove()
		const code = render(
			'<span style="color: #d193e4; background-color: var(--bs-info-bg-subtle)">Harbor</span>',
		)
		requireValue(darkRoot).append(code)
		expect(readContrast(requireValue(code.firstElementChild))).toBeLessThan(4.5)
		code.remove()
	})

	it('refuses a planted dark body surface that drops One Half primary below 3:1, where the committed sheet clears the bar', () => {
		for (const text of [stock, styles, sheet]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const row = requireValue(
			buildPackBars().find(
				({ modes, foreground, background, bar }) =>
					modes.includes('dark') &&
					foreground === '--bs-primary' &&
					background === '--bs-body-bg' &&
					bar === 3,
			),
		)
		const fixture = render('<div data-vn-theme="onehalf" data-bs-theme="dark"></div>')
		teardown.add(() => fixture.remove())
		const root = requireValue(fixture.firstElementChild)
		const probe = render(
			`<span style="color: ${row.ink}; background-color: var(${row.background})">Harbor</span>`,
		)
		root.append(probe)
		const subject = requireValue(probe.firstElementChild)
		expect(readContrast(subject)).toBeGreaterThanOrEqual(row.bar)
		const planted = adoptSheet(
			"@layer theme { @scope ([data-vn-theme='onehalf']) to ([data-vn-theme]) { :scope[data-bs-theme='dark'], [data-bs-theme='dark'] { --bs-body-bg: #3a3f4b; } } }",
		)
		teardown.add(() => planted.release())
		expect(readContrast(subject)).toBeLessThan(row.bar)
	})

	it('refuses a planted light page surface in the gutter gray that drops One Half floating label opacity below 4.5:1, where the committed page clears the bar', () => {
		for (const text of [stock, styles, sheet]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const row = requireValue(
			buildPackBars().find(
				({ modes, ink, background, bar }) =>
					modes.includes('light') &&
					ink.includes('--vn-form-floating-label-opacity') &&
					background === '--vn-page-bg' &&
					bar === 4.5,
			),
		)
		const fixture = render('<div data-vn-theme="onehalf" data-bs-theme="light"></div>')
		teardown.add(() => fixture.remove())
		const root = requireValue(fixture.firstElementChild)
		const probe = render(
			`<span style="color: ${row.ink}; background-color: var(${row.background})">Harbor</span>`,
		)
		root.append(probe)
		const subject = requireValue(probe.firstElementChild)
		expect(readContrast(subject)).toBeGreaterThanOrEqual(row.bar)
		const planted = adoptSheet(
			"@layer theme { @scope ([data-vn-theme='onehalf']) to ([data-vn-theme]) { :scope, [data-bs-theme='light'] { --vn-page-bg: #d4d4d4; } } }",
		)
		teardown.add(() => planted.release())
		expect(readContrast(subject)).toBeLessThan(row.bar)
	})

	it('refuses a planted light carousel opacity of 0.5 that drops One Half below 3:1, where the committed 0.6 clears every carousel bar', () => {
		for (const text of [stock, styles, sheet]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const rows = buildPackBars().filter(
			({ modes, ink }) => modes.includes('light') && ink.includes('--vn-carousel-opacity'),
		)
		expect(rows.map(({ background }) => background)).toEqual([
			'--bs-body-bg',
			'--bs-tertiary-bg',
			'--vn-page-bg',
		])
		const fixture = render('<div data-vn-theme="onehalf" data-bs-theme="light"></div>')
		teardown.add(() => fixture.remove())
		const root = requireValue(fixture.firstElementChild)
		const probes = rows.map(({ ink, background, bar }) => {
			const probe = render(
				`<span style="color: ${ink}; background-color: var(${background})">Harbor</span>`,
			)
			root.append(probe)
			return { subject: requireValue(probe.firstElementChild), bar }
		})
		expect(probes.every(({ subject, bar }) => readContrast(subject) >= bar)).toBe(true)
		const planted = adoptSheet(
			"@layer theme { @scope ([data-vn-theme='onehalf']) to ([data-vn-theme]) { :scope, [data-bs-theme='light'] { --vn-carousel-opacity: 0.5; } } }",
		)
		teardown.add(() => planted.release())
		expect(probes.every(({ subject, bar }) => readContrast(subject) < bar)).toBe(true)
	})

	it.each([
		['light', '#f0f0f0'],
		['dark', '#22252c'],
	] as const)(
		'paints bg-page in the page color, darker than a card, and over a body fill on the same element, in the One Half pack in %s',
		(mode, expected) => {
			for (const text of [stock, styles, sheet]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const fixture = render(
				`<div data-vn-theme="onehalf" data-bs-theme="${mode}"><div class="bg-page">Quay</div><div class="bg-page bg-body-secondary">Quay</div><div class="card">Quay</div></div>`,
			)
			teardown.add(() => fixture.remove())
			const scope = requireValue(fixture.firstElementChild)
			const [page, beside, card] = Array.from(scope.children, (element) =>
				readStyle(element, 'background-color'),
			)
			expect([page, beside].map((color) => matchesColor(requireValue(color), expected))).toEqual([
				true,
				true,
			])
			expect(parseCSSColor('var(--vn-page-bg)', scope)).toEqual(parseCSSColor(expected))
			const channels = [page, card].map((color) => requireValue(parseCSSColor(requireValue(color))))
			for (const channel of [0, 1, 2])
				expect(channels[0]?.[channel]).toBeLessThan(requireValue(channels[1]?.[channel]))
		},
	)

	it("holds a label on One Half dark's success, danger, and secondary fills, and reads each one as ink on the body under 3:1, where its emphasis color reads at 4.5:1", () => {
		for (const text of [stock, styles, sheet]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const words = ['success', 'danger', 'secondary']
			.map(
				(key) =>
					`<p><span class="text-bg-${key}">Quay</span><span class="text-${key}">Quay</span><span class="text-${key}-emphasis">Quay</span></p>`,
			)
			.join('')
		const fixture = render(
			['dark', 'light']
				.map(
					(mode) =>
						`<div class="bg-body" data-vn-theme="onehalf" data-bs-theme="${mode}">${words}</div>`,
				)
				.join(''),
		)
		teardown.add(() => fixture.remove())
		const [dark, light] = Array.from(fixture.children, (scope) =>
			Array.from(scope.children, (row) =>
				Array.from(row.children, (word) => readContrast(word)),
			).map(([label = 0, ink = 0, emphasis = 0]) => [label >= 4.5, ink < 3, emphasis >= 4.5]),
		)
		expect(dark).toEqual([
			[true, true, true],
			[true, true, true],
			[true, true, true],
		])
		// One Half light holds the same fills at 4.5:1 as ink, so the reading tells the modes apart.
		expect(light).toEqual([
			[true, false, true],
			[true, false, true],
			[true, false, true],
		])
	})

	it.each(['light', 'dark'] as const)(
		'holds every One Half text, link, ring, opacity, and primary fill bar of the body on the page color, but for the bars the light tertiary surface leaves unheld, and every purple bar, in %s',
		(mode) => {
			for (const text of [stock, styles, sheet]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const fixture = render(`<div data-vn-theme="onehalf" data-bs-theme="${mode}"></div>`)
			teardown.add(() => fixture.remove())
			const root = requireValue(fixture.firstElementChild)
			// Each bar the pack holds on its body, read on the page color.
			const page = buildPackBars()
				.filter(({ modes, background }) => modes.includes(mode) && background === '--bs-body-bg')
				.map((row) => ({ ...row, background: '--vn-page-bg' }))
			const names = page.map(({ foreground }) => foreground)
			expect(names).toEqual(
				expect.arrayContaining([
					'--bs-body-color',
					'--bs-link-color',
					'--bs-focus-ring-color',
					'--bs-primary',
				]),
			)
			const text = ['--bs-body-bg', '--bs-tertiary-bg', '--bs-secondary-bg', '--vn-page-bg']
			const purple = [
				...[...text, '--vn-purple-bg-subtle'].map((background) => ({
					ink: 'var(--vn-purple-text-emphasis)',
					background,
					bar: 4.5,
				})),
				{ ink: 'var(--bs-emphasis-color)', background: '--vn-purple-border-subtle', bar: 4.5 },
			]
			// Light's page is the tertiary surface, where the body's fill, tertiary ink, and validation bars
			// were never held; dark's page holds every bar.
			const unheld = [
				'var(--bs-primary) at 4.5',
				'var(--bs-secondary) at 4.5',
				'var(--bs-success) at 4.5',
				'var(--bs-danger) at 4.5',
				'var(--bs-tertiary-color) at 3.12',
				'var(--bs-form-valid-color) at 4.5',
			].filter(() => mode === 'light')
			const readings = [...page, ...purple].map(({ ink, background, bar }) => {
				const probe = render(
					`<span style="color: ${ink}; background-color: var(${background})">Quay</span>`,
				)
				root.append(probe)
				const ratio = readContrast(requireValue(probe.firstElementChild))
				probe.remove()
				return {
					label: `${ink} on ${background}: ${ratio.toFixed(2)}`,
					name: `${ink} at ${bar}`,
					ratio,
					bar,
				}
			})
			console.info(
				`One Half ${mode} page and purple`,
				readings.map(({ label }) => label).join('; '),
			)
			expect(
				readings
					.filter(({ ratio, bar }) => ratio < bar)
					.map(({ name }) => name)
					.sort(),
			).toEqual(unheld.sort())
			for (const bar of [4.5, 3]) {
				const control = buildContrast(bar)
				root.append(control.root)
				expect(readContrast(control.refused)).toBeLessThan(bar)
				expect(readContrast(control.accepted)).toBeGreaterThanOrEqual(bar)
				control.root.remove()
			}
		},
	)

	it("draws the One Half ring 0.125rem wide and opaque in the pack's own blue, with the focus border in that blue, on a field, every button variant, and the navbar toggler, beside the default pack's halo", async () => {
		// Each control kind is one focusable: the field, a solid and an outline button per theme color, and the toggler.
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
		// Reduced motion drops each shadow transition, so a reading takes the settled ring.
		teardown.add(() => releaseMedia())
		await stageMedia({ motion: false })
		// Each look reads both modes: Bootstrap's own page is the control, and the default pack must read each of its marks.
		const looks = {
			alone: [[compiled], ''],
			default: [[stock, styles, themes], 'data-vn-theme="default"'],
			onehalf: [[stock, styles, sheet], 'data-vn-theme="onehalf"'],
		} as const
		const readings: Record<string, ReadonlyArray<ReadonlyArray<Record<string, string>>>> = {}
		for (const [look, [texts, scope]] of Object.entries(looks)) {
			const adopted = texts.map((text) => adoptSheet(text))
			const fixture = render(
				['light', 'dark']
					.map(
						(mode) =>
							`<div ${scope} data-bs-theme="${mode}" class="bg-body text-body">${markup}</div>`,
					)
					.join(''),
			)
			try {
				// A key press opens the keyboard modality, so each control that script then focuses matches `:focus-visible`.
				requireValue(fixture.querySelector<HTMLElement>('[data-kind="field"]')).focus()
				await pressKeys('{Tab}')
				readings[look] = Array.from(fixture.children).map((root) =>
					kinds.map((kind) => {
						const control = requireValue(root.querySelector<HTMLElement>(`[data-kind="${kind}"]`))
						control.focus()
						const reading = {
							kind,
							shadow: readStyle(control, 'box-shadow'),
							border: readStyle(control, 'border-color'),
							ring: readToken(control, '--bs-focus-ring-color'),
						}
						control.blur()
						return reading
					}),
				)
			} finally {
				fixture.remove()
				for (const entry of adopted) entry.release()
			}
		}
		const [bootstrapAlone, defaults, halves] = ['alone', 'default', 'onehalf'].map((look) =>
			requireValue(readings[look]),
		)
		expect(
			requireValue(defaults).map((root) => root.map(({ kind, shadow }) => [kind, shadow])),
		).toEqual(
			requireValue(bootstrapAlone).map((root) => root.map(({ kind, shadow }) => [kind, shadow])),
		)
		expect(
			requireValue(bootstrapAlone)
				.flat()
				.map(({ shadow }) => spread.exec(shadow ?? '')?.[2]),
			'Bootstrap draws its 0.25rem ring on every control',
		).toEqual(
			requireValue(bootstrapAlone)
				.flat()
				.map(() => '4'),
		)
		expect(requireValue(defaults)[0]?.map(({ kind, border }) => [kind, border])).toEqual(
			requireValue(bootstrapAlone)[0]?.map(({ kind, border }) => [kind, border]),
		)
		for (const [index, mode] of (['light', 'dark'] as const).entries()) {
			const ringColor = requireValue(FIXTURE[mode]['--bs-focus-ring-color'])
			for (const { kind, shadow, ring } of requireValue(requireValue(halves)[index])) {
				const parts = spread.exec(shadow ?? '')
				expect(parts, `${mode} ${kind}: ${shadow}`).not.toBeNull()
				expect(parts?.[2], `${mode} ${kind} ring width`).toBe('2')
				expect(
					matchesColor(requireValue(parts?.[1]), ringColor),
					`${mode} ${kind} ring color: ${shadow}`,
				).toBe(true)
				expect(ring).toBe(ringColor)
			}
			// The focus border is the ring's blue, so border and ring read as one mark.
			const field = requireValue(requireValue(halves)[index]?.find(({ kind }) => kind === 'field'))
			expect(matchesColor(requireValue(field.border), ringColor)).toBe(true)
			expect(FIXTURE[mode]['--vn-form-focus-border']).toBe(ringColor)
			expect(FIXTURE[mode]['--vn-navbar-toggler-focus-ring']).toBe(ringColor)
		}
		// The pack's tokens: a 0.125rem ring whose own color carries no opacity.
		for (const text of [stock, styles, sheet]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const roots = render(
			`<div data-vn-theme="onehalf" data-bs-theme="light"></div><div data-vn-theme="onehalf" data-bs-theme="dark"></div>`,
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
		"draws the ring of a focused field under validation at One Half's ring width, opaque, in its state color, and at 3:1 or more on the body in %s, beside Bootstrap's translucent halo",
		async (mode) => {
			teardown.add(() => releaseMedia())
			await stageMedia({ motion: false })
			const fields =
				'<input class="form-control is-valid"><select class="form-select is-valid"><option>Pier</option></select><input type="checkbox" class="form-check-input is-valid"><form class="was-validated"><input class="form-control" value="x" required></form><input class="form-control is-invalid"><select class="form-select is-invalid"><option>Pier</option></select><input type="checkbox" class="form-check-input is-invalid"><form class="was-validated"><input class="form-control" required></form>'
			const fixture = render(
				`<div data-vn-theme="onehalf" data-bs-theme="${mode}" class="bg-body">${fields}</div>`,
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
								reads: readColorContrast(root, requireValue(parts?.[1])) >= 3,
							}
						},
					)
				} finally {
					for (const entry of adopted) entry.release()
				}
			})
			expect(rings).toEqual(
				['valid', 'invalid'].flatMap((state) =>
					Array.from({ length: 4 }, () => ({ width: '2', alpha: 1, states: [state], reads: true })),
				),
			)
			expect(halos?.map(({ width, alpha, reads }) => ({ width, alpha, reads }))).toEqual(
				Array.from({ length: 8 }, () => ({ width: '4', alpha: 0.25, reads: false })),
			)
		},
	)

	it("keeps One Half's focus-ring-dark helper from drawing a near-black ring", () => {
		for (const text of [stock, styles, sheet]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		// The second root plants an opaque ring opacity, the control that shows the reading can tell a dark ring.
		const fixture = render(
			`<div data-vn-theme="onehalf" data-bs-theme="light" class="bg-body"><a class="focus-ring focus-ring-dark" href="#harbor">Berths</a></div><div data-vn-theme="onehalf" data-bs-theme="light" class="bg-body" style="--bs-focus-ring-opacity: 1"><a class="focus-ring focus-ring-dark" href="#harbor">Berths</a></div>`,
		)
		teardown.add(() => fixture.remove())
		const ratios = Array.from(fixture.querySelectorAll<HTMLElement>('a')).map((link) => {
			link.focus()
			const shadow = readStyle(link, 'box-shadow')
			const color = /^(.+) 0px 0px 0px [0-9]+px$/u.exec(shadow)?.[1]
			expect(color, `the helper paints a ring: ${shadow}`).toBeDefined()
			const ratio = readColorContrast(link, requireValue(color))
			link.blur()
			return ratio
		})
		expect(requireValue(ratios[0]), 'the pack opacity paints a half ring').toBeLessThan(4.5)
		expect(requireValue(ratios[1]), 'an opaque ring reads dark').toBeGreaterThanOrEqual(4.5)
	})

	it.each([false, true])(
		'wins over the styles roots on the document root in both sheet orders (onehalf first: %s)',
		(first) => {
			for (const text of first ? [stock, sheet, styles] : [stock, styles, sheet]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const root = document.documentElement
			const prior = root.getAttribute('data-vn-theme')
			root.setAttribute('data-vn-theme', 'onehalf')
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

	it("resolves a dark island inside One Half, a light island inside that, and a nested Default pack at Bootstrap's values", () => {
		for (const text of [stock, styles, themes, sheet]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(`
			<div data-vn-theme="onehalf">
				<div data-bs-theme="dark"><div data-bs-theme="light"></div></div>
				<div data-vn-theme="default"></div>
			</div>
			<div data-vn-theme="default"></div>
		`)
		teardown.add(() => fixture.remove())
		const root = requireValue(fixture.firstElementChild)
		const dark = requireValue(root.querySelector('[data-bs-theme="dark"]'))
		const light = requireValue(dark.firstElementChild)
		const nested = requireValue(root.querySelector('[data-vn-theme="default"]'))
		const outside = requireValue(fixture.lastElementChild)
		const names = [
			'--bs-body-bg',
			'--bs-primary',
			'--vn-btn-primary-hover-bg',
			'--vn-table-dark-bg',
		]
		expect(readTokens(root, names)).toEqual(names.map((name) => FIXTURE.light[name]))
		expect(readTokens(dark, names)).toEqual(names.map((name) => FIXTURE.dark[name]))
		expect(readTokens(light, names)).toEqual(names.map((name) => FIXTURE.light[name]))
		// The Default pack declares Bootstrap's value for every name One Half retunes, so its root
		// inside One Half reads as a Default root outside any other pack.
		expect(readTokens(nested, names)).toEqual(['#fff', '#0d6efd', '#0b5ed7', '#212529'])
		expect(readTokens(outside, names)).toEqual(['#fff', '#0d6efd', '#0b5ed7', '#212529'])
	})

	it("paints a toast with One Half's opaque body color, and with Bootstrap's see-through color in the Default pack and outside any pack, in each color mode", () => {
		for (const text of [stock, styles, themes, sheet]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const toast =
			'<div class="toast show"><div class="toast-header">Receipt</div><div class="toast-body">Saved</div></div>'
		const modes = `<div data-bs-theme="light">${toast}</div><div data-bs-theme="dark">${toast}</div>`
		const fixture = render(
			`<div>${toast}${modes}</div><div data-vn-theme="default">${toast}${modes}</div><div data-vn-theme="onehalf">${toast}${modes}</div>`,
		)
		teardown.add(() => fixture.remove())
		const paints = Array.from(fixture.children).map((frame) =>
			Array.from(frame.querySelectorAll('.toast'), (node) => readStyle(node, 'background-color')),
		)
		// The readings of Bootstrap's own compiled toast, whose alpha is 0.85.
		const upstream = [
			'rgba(255, 255, 255, 0.85)',
			'rgba(255, 255, 255, 0.85)',
			'rgba(33, 37, 41, 0.85)',
		]
		expect(paints).toEqual([
			upstream,
			upstream,
			['rgb(250, 250, 250)', 'rgb(250, 250, 250)', 'rgb(40, 44, 52)'],
		])
	})

	it.each([false, true])(
		'lets an unlayered consumer token beat the One Half value (consumer first: %s)',
		(first) => {
			const consumer = "[data-vn-theme='onehalf'] { --bs-primary: #123456; }"
			const reset =
				"@layer reset { [data-vn-theme='onehalf'] [data-bs-theme='dark'] { --bs-primary: #654321; } }"
			for (const text of first
				? [consumer, reset, stock, sheet]
				: [stock, sheet, reset, consumer]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const fixture = render('<div data-vn-theme="onehalf"><div data-bs-theme="dark"></div></div>')
			teardown.add(() => fixture.remove())
			const root = requireValue(fixture.firstElementChild)
			expect(readToken(root, '--bs-primary')).toBe('#123456')
			// The reset-layer control loses to the pack, and the dark island takes the pack again.
			expect(readToken(requireValue(root.firstElementChild), '--bs-primary')).toBe(
				FIXTURE.dark['--bs-primary'],
			)
		},
	)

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
			`<div data-vn-theme="onehalf" data-bs-theme="light">${subjects}</div><div data-vn-theme="onehalf" data-bs-theme="dark">${subjects}</div>`,
		)
		teardown.add(() => fixture.remove())
		const planted = `${sheet}\n@layer theme { @scope ([data-vn-theme='onehalf']) to ([data-vn-theme]) { :scope[data-bs-theme='light'] { --vn-btn-primary-hover-bg: #010203; } } }`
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

	it.each(['light', 'dark'] as const)(
		'holds One Half --bs-form-invalid-color at 4.5:1 on body, tertiary, and page surfaces with no contrast class and matches border, icon, and focus ring in %s',
		(mode) => {
			for (const text of [stock, styles, live]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const fixture = render(
				`<div data-vn-theme="onehalf" data-bs-theme="${mode}">` +
					['bg-body', 'bg-body-tertiary', 'bg-page']
						.map(
							(surface) =>
								`<div class="${surface} p-2"><div class="invalid-feedback d-block" data-line>Refused</div></div>`,
						)
						.join('') +
					'<input class="form-control is-invalid" aria-label="Refused">' +
					'</div>',
			)
			teardown.add(() => fixture.remove())
			const root = requireValue(fixture.firstElementChild)
			const ink = readToken(root, '--bs-form-invalid-color')
			for (const line of fixture.querySelectorAll<HTMLElement>('[data-line]')) {
				expect(matchesColor(readStyle(line, 'color'), ink)).toBe(true)
				expect(readContrast(line), `${mode} invalid feedback`).toBeGreaterThanOrEqual(4.5)
			}
			const input = requireValue(fixture.querySelector('input'))
			expect(readToken(root, '--bs-form-invalid-border-color')).toBe(ink)
			expect(readToken(root, '--vn-form-invalid-focus-ring')).toBe(ink)
			expect(matchesColor(`#${readIconColor(input)}`, ink)).toBe(true)
		},
	)
})

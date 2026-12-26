import sheet from '../../../../dist/src/styles/themes/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import stock from '../../../../dist/src/bootstrap/index.css?raw'
import compiled from 'bootstrap/dist/css/bootstrap.css?raw'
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
import bootstrap from '../../../fixtures/styles/bootstrap.scss?inline'
import pack from '../../../fixtures/styles/pack.scss?inline'
import other from '../../../fixtures/styles/other.scss?inline'
import early from '../../../fixtures/styles/early.scss?inline'
import derived from '../../../fixtures/styles/one-half.json'
import { LAYER_ORDER, LAYER_STATEMENT, collectLeaves } from '../../../setup.js'
import {
	collectLiteralTokens,
	collectTokenMisses,
	readIconColor,
	readTokens,
	resolveColor,
} from '../../../setupBrowser.js'
import {
	buildPackBars,
	THEME_KEYS,
	flattenRules,
	readPlacement,
	readScopes,
	scanSheetRules,
} from '../../../setupStyles.js'

const teardown = createTeardown()
const LIGHT = ':scope, [data-bs-theme="light"]'
const DARK = ':scope[data-bs-theme="dark"], [data-bs-theme="dark"]'
const FIXTURE: Readonly<Record<'light' | 'dark', Readonly<Record<string, string>>>> = derived

describe('theme packs', () => {
	afterEach(() => teardown.destroy())

	it('ships the shared order with only pack scopes, token declarations, and no fabricated defaults', () => {
		expect(sheet.trimStart().startsWith(LAYER_STATEMENT)).toBe(true)
		expect(styles.trimStart().startsWith(LAYER_STATEMENT)).toBe(true)
		expect(styles).not.toContain('data-vn-theme')
		expect(sheet).not.toContain(':root')
		const adopted = adoptSheet(sheet)
		teardown.add(() => adopted.release())
		expect(requireValue(adopted.sheet.cssRules[0]).cssText).toBe(LAYER_STATEMENT)
		expect(readLayerNames(adopted.sheet)).toEqual([...LAYER_ORDER, 'theme', 'theme'])
		expect(
			scanSheetRules(adopted.sheet)
				.filter(({ rule }) => rule instanceof CSSLayerBlockRule)
				.map(({ rule }) => rule.cssText.split('{')[0]?.trim()),
		).toEqual(['@layer theme', '@layer theme'])
		expect(
			readScopes(adopted.sheet).map(({ start, end, layer, rules }) => ({
				start,
				end,
				layer,
				selectors: rules.map(({ selector }) => selector),
			})),
		).toEqual([
			{
				start: '[data-vn-theme="default"]',
				end: '[data-vn-theme]',
				layer: 'theme',
				selectors: [LIGHT, DARK],
			},
			{
				start: '[data-vn-theme="one-half"]',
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
		// The Default pack's light page color reads its tertiary token. Its toast background and its two
		// validation rings read the body and the state channels, as Bootstrap's own rules do. Its comments,
		// variables, and punctuation in code read the secondary and the body ink.
		const rings = ['--vn-form-valid-focus-ring', '--vn-form-invalid-focus-ring']
		const inks = ['--vn-syntax-comment', '--vn-syntax-variable', '--vn-syntax-punctuation']
		const references = [
			...rings.map((name) => `${LIGHT} ${name}`),
			...inks.map((name) => `${LIGHT} ${name}`),
			`${LIGHT} --vn-page-bg`,
			`${LIGHT} --vn-toast-bg`,
			...rings.map((name) => `${DARK} ${name}`),
			...inks.map((name) => `${DARK} ${name}`),
			`${DARK} --vn-toast-bg`,
		]
		expect(collectLiteralTokens(flattenRules(adopted.sheet), [LIGHT, DARK], tokens)).toEqual(
			references,
		)
		// Each pack declares the same names in light and dark, and the Default pack One Half's names.
		const [light, ...others] = flattenRules(adopted.sheet).map(({ declarations }) =>
			declarations.map(({ property }) => property).sort(),
		)
		expect(others).toEqual([light, light, light])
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
			...references,
			'.btn-primary color',
		])
	})

	it("applies One Half's light and dark maps from the derived fixture, beside an element outside the pack", () => {
		const adopted = adoptSheet(sheet)
		teardown.add(() => adopted.release())
		const pair = readScopes(adopted.sheet).find(
			({ start }) => start === '[data-vn-theme="one-half"]',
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
			<div data-vn-theme="one-half"><div data-bs-theme="dark"></div></div>
			<div data-vn-theme="one-half" data-bs-theme="dark"></div>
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
				`<div data-vn-theme="one-half" data-bs-theme="${mode}">${controls}</div><div data-bs-theme="${mode}">${controls}</div>`,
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
			`<div data-vn-theme="one-half"></div><div data-vn-theme="one-half" data-bs-theme="dark"></div>`,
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

	it.each([
		['default', 'light', '#f8f9fa'],
		['default', 'dark', '#1c1f23'],
		['one-half', 'light', '#f0f0f0'],
		['one-half', 'dark', '#22252c'],
	] as const)(
		'paints bg-page in the page color, darker than a card, and over a body fill on the same element, in the %s pack in %s',
		(theme, mode, expected) => {
			for (const text of [stock, styles, sheet]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const fixture = render(
				`<div data-vn-theme="${theme}" data-bs-theme="${mode}"><div class="bg-page">Quay</div><div class="bg-page bg-body-secondary">Quay</div><div class="card">Quay</div></div>`,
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
						`<div class="bg-body" data-vn-theme="one-half" data-bs-theme="${mode}">${words}</div>`,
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
			const fixture = render(`<div data-vn-theme="one-half" data-bs-theme="${mode}"></div>`)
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
				'var(--bs-form-invalid-color) at 4.5',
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
			default: [[stock, styles, sheet], 'data-vn-theme="default"'],
			'one-half': [[stock, styles, sheet], 'data-vn-theme="one-half"'],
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
		const [bootstrapAlone, defaults, halves] = ['alone', 'default', 'one-half'].map((look) =>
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
			`<div data-vn-theme="one-half" data-bs-theme="light"></div><div data-vn-theme="one-half" data-bs-theme="dark"></div>`,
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
				`<div data-vn-theme="one-half" data-bs-theme="${mode}" class="bg-body">${fields}</div>`,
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
			`<div data-vn-theme="one-half" data-bs-theme="light" class="bg-body"><a class="focus-ring focus-ring-dark" href="#harbor">Berths</a></div><div data-vn-theme="one-half" data-bs-theme="light" class="bg-body" style="--bs-focus-ring-opacity: 1"><a class="focus-ring focus-ring-dark" href="#harbor">Berths</a></div>`,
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
		'wins over the styles roots on the document root in both sheet orders (themes first: %s)',
		(first) => {
			for (const text of first ? [stock, sheet, styles] : [stock, styles, sheet]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const root = document.documentElement
			const prior = root.getAttribute('data-vn-theme')
			root.setAttribute('data-vn-theme', 'one-half')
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
		for (const text of [stock, styles, sheet]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(`
			<div data-vn-theme="one-half">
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

	it.each(['light', 'dark'] as const)(
		"resolves every name One Half's maps declare to Bootstrap's value in Default light and dark frames inside a One Half %s page",
		(page) => {
			for (const text of [stock, styles]) {
				const added = adoptSheet(text)
				teardown.add(() => added.release())
			}
			const adopted = adoptSheet(sheet)
			teardown.add(() => adopted.release())
			const fixture = render(`
				<div data-vn-theme="one-half" data-bs-theme="${page}">
					<div data-vn-theme="default" data-bs-theme="light"></div>
					<div data-vn-theme="default" data-bs-theme="dark"></div>
				</div>
				<div data-bs-theme="light"></div>
				<div data-bs-theme="dark"></div>
			`)
			teardown.add(() => fixture.remove())
			const [packed, light, dark] = Array.from(fixture.children)
			const [nestedLight, nestedDark] = Array.from(requireValue(packed).children)
			const names = Object.keys(FIXTURE.light)
			expect(collectTokenMisses(requireValue(packed), FIXTURE[page])).toEqual([])
			// Each Default frame reads every name as a Bootstrap frame of its mode outside any pack.
			expect(
				names.filter(
					(name) =>
						readStyle(requireValue(nestedLight), name) !== readStyle(requireValue(light), name),
				),
			).toEqual([])
			expect(
				names.filter(
					(name) =>
						readStyle(requireValue(nestedDark), name) !== readStyle(requireValue(dark), name),
				),
			).toEqual([])
			// Control: a name removed from the Default light map reads One Half's value again.
			const scope = requireValue(
				scanSheetRules(adopted.sheet)
					.map(({ rule }) => rule)
					.find(
						(rule): rule is CSSScopeRule =>
							rule instanceof CSSScopeRule && rule.start === '[data-vn-theme="default"]',
					),
			)
			const rule = scope.cssRules[0]
			if (!(rule instanceof CSSStyleRule)) throw new Error('The Default pack holds no light rule')
			rule.style.removeProperty('--vn-btn-primary-hover-bg')
			expect(
				names.filter(
					(name) =>
						readStyle(requireValue(nestedLight), name) !== readStyle(requireValue(light), name),
				),
			).toEqual(['--vn-btn-primary-hover-bg'])
			expect(readToken(requireValue(nestedLight), '--vn-btn-primary-hover-bg')).toBe(
				FIXTURE[page]['--vn-btn-primary-hover-bg'],
			)
		},
	)

	it("paints a toast with One Half's opaque body color, and with Bootstrap's see-through color in the Default pack and outside any pack, in each color mode", () => {
		for (const text of [stock, styles, sheet]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const toast =
			'<div class="toast show"><div class="toast-header">Receipt</div><div class="toast-body">Saved</div></div>'
		const modes = `<div data-bs-theme="light">${toast}</div><div data-bs-theme="dark">${toast}</div>`
		const fixture = render(
			`<div>${toast}${modes}</div><div data-vn-theme="default">${toast}${modes}</div><div data-vn-theme="one-half">${toast}${modes}</div>`,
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

	it("declares Bootstrap's compiled mode values and the styles sheet's root defaults in the Default pack's light and dark maps, for every name One Half's maps declare", () => {
		const handles = [sheet, compiled, styles].map((text) => adoptSheet(text))
		for (const handle of handles) teardown.add(() => handle.release())
		const [themes, upstream, root] = handles.map((handle) => handle.sheet)
		const [light, dark] = requireValue(
			readScopes(requireValue(themes)).find(({ start }) => start === '[data-vn-theme="default"]'),
		).rules.map(({ declarations }) =>
			Object.fromEntries(declarations.map(({ property, value }) => [property, value.trim()])),
		)
		const rules = flattenRules(requireValue(upstream))
		const [bootstrapLight, bootstrapDark] = [
			':root, [data-bs-theme="light"]',
			'[data-bs-theme="dark"]',
		].map((selector) =>
			Object.fromEntries(
				requireValue(rules.find((entry) => entry.selector === selector)).declarations.map(
					({ property, value }) => [property, value.trim()],
				),
			),
		)
		const [defaults, lightDefaults, darkDefaults] = [
			':where(:root)',
			':where(:root), :where([data-bs-theme="light"])',
			':where([data-bs-theme="dark"])',
		].map((selector): Readonly<Record<string, string>> =>
			Object.fromEntries(
				flattenRules(requireValue(root))
					.filter((entry) => entry.selector === selector)
					.flatMap(({ declarations }) =>
						declarations.map(({ property, value }) => [property, value.trim()]),
					),
			),
		)
		if (defaults === undefined) throw new Error('The styles sheet declares no root default')
		// Bootstrap's light rule declares no color scheme, so its root keeps the initial `normal`; its
		// dark rule redeclares a subset, and every other name keeps the root value.
		const expected: Readonly<Record<string, string>> = {
			'color-scheme': 'normal',
			...bootstrapLight,
			...defaults,
			...lightDefaults,
		}
		const expectedDark: Readonly<Record<string, string>> = {
			...expected,
			...bootstrapDark,
			...darkDefaults,
		}
		const names = Object.keys(FIXTURE.light)
		expect(names.filter((name) => !(name in expected))).toEqual([])
		expect(light).toStrictEqual(Object.fromEntries(names.map((name) => [name, expected[name]])))
		expect(dark).toStrictEqual(Object.fromEntries(names.map((name) => [name, expectedDark[name]])))
		// The Default pack's paint values equal the root defaults the styles sheet ships, in both modes. The
		// caret gap is no paint, so no pack declares it and a value on the root holds under each pack.
		const paint = Object.fromEntries(
			Object.entries(defaults).filter(([name]) => name !== TOKEN_NAMES.veneer.caret.gap),
		)
		expect(Object.keys(defaults).length - Object.keys(paint).length).toBe(1)
		expect(Object.keys(paint).length).toBeGreaterThan(0)
		for (const map of [light, dark]) {
			expect(
				Object.fromEntries(Object.keys(paint).map((name) => [name, map?.[name]])),
			).toStrictEqual(paint)
			expect(map).not.toHaveProperty([TOKEN_NAMES.veneer.caret.gap])
		}
	})

	it.each([false, true])(
		'lets an unlayered consumer token beat the One Half value (consumer first: %s)',
		(first) => {
			const consumer = "[data-vn-theme='one-half'] { --bs-primary: #123456; }"
			const reset =
				"@layer reset { [data-vn-theme='one-half'] [data-bs-theme='dark'] { --bs-primary: #654321; } }"
			for (const text of first
				? [consumer, reset, stock, sheet]
				: [stock, sheet, reset, consumer]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const fixture = render('<div data-vn-theme="one-half"><div data-bs-theme="dark"></div></div>')
			teardown.add(() => fixture.remove())
			const root = requireValue(fixture.firstElementChild)
			expect(readToken(root, '--bs-primary')).toBe('#123456')
			// The reset-layer control loses to the pack, and the dark island takes the pack again.
			expect(readToken(requireValue(root.firstElementChild), '--bs-primary')).toBe(
				FIXTURE.dark['--bs-primary'],
			)
		},
	)

	it.each([false, true])(
		'resolves light, dark, and nested light islands (pack first: %s)',
		(first) => {
			for (const text of first ? [sheet, pack, bootstrap] : [bootstrap, sheet, pack]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const fixture = render(`
			<div data-vn-theme="fixture">
				<div data-bs-theme="dark"><div data-bs-theme="light"></div></div>
			</div>
		`)
			teardown.add(() => fixture.remove())
			const root = requireValue(fixture.querySelector('[data-vn-theme]'))
			const dark = requireValue(root.querySelector('[data-bs-theme="dark"]'))
			const light = requireValue(dark.querySelector('[data-bs-theme="light"]'))
			expect(readToken(root, '--bs-body-bg')).toBe('#f0f0f0')
			expect(readToken(root, '--vn-probe')).toBe('light')
			expect(readToken(dark, '--bs-body-bg')).toBe('#101010')
			expect(readToken(dark, '--vn-probe')).toBe('dark')
			expect(readToken(light, '--bs-body-bg')).toBe('#f0f0f0')
			expect(readToken(light, '--vn-probe')).toBe('light')
		},
	)

	it.each([false, true])(
		'beats Bootstrap on a dark pack root by layer (pack first: %s)',
		(first) => {
			for (const text of first ? [sheet, pack, bootstrap] : [bootstrap, sheet, pack]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const fixture = render('<div data-vn-theme="fixture" data-bs-theme="dark"></div>')
			teardown.add(() => fixture.remove())
			const root = requireValue(fixture.firstElementChild)
			expect(readToken(root, '--bs-body-bg')).toBe('#101010')
			expect(readToken(root, '--vn-probe')).toBe('dark')
		},
	)

	it.each([false, true])(
		'requires dark on the pack root inside a dark ancestor (pack first: %s)',
		(first) => {
			for (const text of first ? [sheet, pack, bootstrap] : [bootstrap, sheet, pack]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const fixture = render(`
				<div data-bs-theme="dark">
					<div data-vn-theme="fixture"><span></span></div>
					<div data-vn-theme="fixture" data-bs-theme="dark"><span></span></div>
				</div>
			`)
			teardown.add(() => fixture.remove())
			const light = requireValue(fixture.querySelector('[data-vn-theme]:not([data-bs-theme])'))
			const dark = requireValue(fixture.querySelector('[data-vn-theme][data-bs-theme="dark"]'))
			expect(readToken(light, '--vn-probe')).toBe('light')
			expect(readToken(requireValue(light.querySelector('span')), '--vn-probe')).toBe('light')
			expect(readToken(dark, '--vn-probe')).toBe('dark')
			expect(readToken(requireValue(dark.querySelector('span')), '--vn-probe')).toBe('dark')
		},
	)

	it.each([false, true])('requires a pack opt-in (pack first: %s)', (first) => {
		for (const text of first ? [sheet, pack, bootstrap] : [bootstrap, sheet, pack]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render('<div data-bs-theme="dark"></div>')
		teardown.add(() => fixture.remove())
		const outside = requireValue(fixture.firstElementChild)
		expect(readToken(outside, '--bs-body-bg')).toBe('#212529')
		expect(readToken(outside, '--vn-probe')).toBe('')
	})

	it.each([false, true])(
		'stops selectors at a nested pack but keeps inheritance (pack first: %s)',
		(first) => {
			for (const text of first
				? [sheet, pack, other, bootstrap]
				: [bootstrap, sheet, pack, other]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const fixture = render(`
			<div data-vn-theme="fixture" data-bs-theme="dark">
				<div data-vn-theme="other"><div data-bs-theme="dark"></div></div>
			</div>
		`)
			teardown.add(() => fixture.remove())
			const nested = requireValue(fixture.querySelector('[data-vn-theme="other"]'))
			expect(readToken(nested, '--vn-probe')).toBe('other')
			// The lower boundary stops selectors, not inherited values omitted by the inner pack.
			expect(readToken(nested, '--bs-body-bg')).toBe('#101010')
			const dark = requireValue(nested.firstElementChild)
			expect(readToken(dark, '--vn-probe')).toBe('other')
			// Bootstrap declares this token on the child; the outer pack must not reach it.
			expect(readToken(dark, '--bs-body-bg')).toBe('#212529')
		},
	)

	it.each([false, true])(
		'loses to Bootstrap when the pack uses reset (pack first: %s)',
		(first) => {
			for (const text of first ? [sheet, early, bootstrap] : [bootstrap, sheet, early]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const fixture = render('<div data-vn-theme="fixture" data-bs-theme="dark"></div>')
			teardown.add(() => fixture.remove())
			const root = requireValue(fixture.firstElementChild)
			expect(readToken(root, '--bs-body-bg')).toBe('#212529')
			expect(readToken(root, '--vn-probe')).toBe('dark')
		},
	)

	it('keeps the control declarations equal while changing their layer', () => {
		const adopted = adoptSheet(pack)
		teardown.add(() => adopted.release())
		const control = adoptSheet(early)
		teardown.add(() => control.release())
		expect(flattenRules(adopted.sheet)).toEqual(flattenRules(control.sheet))
		expect(readPlacement(adopted.sheet).map(({ layer }) => layer)).toEqual([
			'theme',
			'theme',
			'theme',
			'theme',
		])
		expect(readPlacement(control.sheet).map(({ layer }) => layer)).toEqual([
			'reset',
			'reset',
			'reset',
			'reset',
		])
	})
})

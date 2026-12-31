import sheet from '../../../../dist/src/styles/themes/index.css?raw'
import onehalf from '../../../../dist/src/onehalf/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import stock from '../../../../dist/src/bootstrap/index.css?raw'
import compiled from 'bootstrap/dist/css/bootstrap.css?raw'
import { createTeardown, requireValue } from '@orkestrel/test'
import {
	adoptSheet,
	matchesColor,
	parseCSSColor,
	readLayerNames,
	readStyle,
	readToken,
	render,
} from '@orkestrel/test/browser'
import { TOKEN_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import bootstrap from '../../../fixtures/styles/bootstrap.scss?inline'
import pack from '../../../fixtures/styles/pack.scss?inline'
import other from '../../../fixtures/styles/other.scss?inline'
import early from '../../../fixtures/styles/early.scss?inline'
import contrast from '../../../fixtures/styles/highcontrast.json'
import derived from '../../../fixtures/styles/onehalf.json'
import manifest from '../../../../package.json'
import { LAYER_ORDER, LAYER_STATEMENT, collectLeaves } from '../../../setup.js'
import { collectLiteralTokens, collectTokenMisses } from '../../../setupBrowser.js'
import { flattenRules, readPlacement, readScopes, scanSheetRules } from '../../../setupStyles.js'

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
				start: '[data-vn-theme="default"]',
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
			`${LIGHT} --vn-form-contrast-focus-border`,
			...rings.map((name) => `${DARK} ${name}`),
			...inks.map((name) => `${DARK} ${name}`),
			`${DARK} --vn-toast-bg`,
			`${DARK} --vn-form-contrast-focus-border`,
		]
		expect(collectLiteralTokens(flattenRules(adopted.sheet), [LIGHT, DARK], tokens)).toEqual(
			references,
		)
		// The Default pack declares the same names in light and dark, covering One Half's names.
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
			...references,
			'.btn-primary color',
		])
	})

	it.each([
		['default', 'light', '#f8f9fa'],
		['default', 'dark', '#1c1f23'],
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

	it.each(['light', 'dark'] as const)(
		"resolves every name One Half's maps declare to Bootstrap's value in Default light and dark frames inside a One Half %s page",
		(page) => {
			for (const text of [stock, styles, onehalf]) {
				const added = adoptSheet(text)
				teardown.add(() => added.release())
			}
			const adopted = adoptSheet(sheet)
			teardown.add(() => adopted.release())
			const fixture = render(`
				<div data-vn-theme="onehalf" data-bs-theme="${page}">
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

	it.each(['light', 'dark'] as const)(
		"gives each name its look in %s from the sheet of its package route alone, Bootstrap's look to no name, and the look of no pack to two names in one attribute",
		(mode) => {
			const sheets = import.meta.glob<string>('../../../../dist/src/**/index.css', {
				query: '?raw',
				import: 'default',
				eager: true,
			})
			for (const text of [stock, styles]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const fixture = render(`
				<div data-bs-theme="${mode}" data-part></div>
				<div data-vn-theme="onehalf highcontrast" data-bs-theme="${mode}" data-part></div>
				<div data-vn-theme="onehalf" data-bs-theme="${mode}" data-part>
					<div data-vn-theme="default" data-bs-theme="${mode}" data-part></div>
					<div data-vn-theme="onehalf highcontrast" data-bs-theme="${mode}" data-part></div>
				</div>
				<div data-vn-theme="highcontrast" data-bs-theme="${mode}" data-part>
					<div data-vn-theme="default" data-bs-theme="${mode}" data-part></div>
				</div>
			`)
			teardown.add(() => fixture.remove())
			const parts = Array.from(fixture.querySelectorAll('[data-part]'))
			const plain = requireValue(parts[0])
			const looks = Object.entries({
				bootstrap: Object.fromEntries(
					Object.keys(FIXTURE.light).map((name) => [name, readToken(plain, name)]),
				),
				onehalf: FIXTURE[mode],
				highcontrast: contrast[mode],
			})
			const readings = (['./onehalf', './highcontrast', './styles/themes'] as const).map(
				(route) => {
					const adopted = adoptSheet(
						requireValue(sheets[`../../../../${manifest.exports[route].slice(2)}`]),
					)
					teardown.add(() => adopted.release())
					return parts.map(
						(part) => looks.find(([, look]) => collectTokenMisses(part, look).length === 0)?.[0],
					)
				},
			)
			expect(readings).toEqual([
				['bootstrap', 'bootstrap', 'onehalf', undefined, undefined, 'bootstrap', 'bootstrap'],
				['bootstrap', 'bootstrap', 'onehalf', undefined, undefined, 'highcontrast', undefined],
				['bootstrap', 'bootstrap', 'onehalf', 'bootstrap', undefined, 'highcontrast', 'bootstrap'],
			])
		},
	)

	it('shows the light map on a part of a dark page that names a pack and no mode, and paints neither the surface nor the ink of a part until it wears bg-body text-body', () => {
		const sheets = import.meta.glob<string>(
			'../../../../dist/src/{highcontrast,onehalf}/index.css',
			{
				query: '?raw',
				import: 'default',
				eager: true,
			},
		)
		for (const text of [stock, styles, sheet, ...Object.values(sheets)]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		// The attributes of a part, and the fill and the ink that its classes paint.
		const parts = [
			['data-vn-theme="default"', '#fff', '#212529'],
			['data-vn-theme="default" data-bs-theme="dark"', '#212529', '#dee2e6'],
			...(
				[
					['onehalf', FIXTURE],
					['highcontrast', contrast],
				] as const
			).flatMap(([name, maps]) => [
				[`data-vn-theme="${name}"`, maps.light['--bs-body-bg'], maps.light['--bs-body-color']],
				[
					`data-vn-theme="${name}" data-bs-theme="dark"`,
					maps.dark['--bs-body-bg'],
					maps.dark['--bs-body-color'],
				],
			]),
			['data-bs-theme="light"', '#fff', '#212529'],
		]
		const fixture = render(
			`<div class="bg-body text-body" data-bs-theme="dark">${parts.map(([attributes]) => `<div ${attributes}>Quay</div><div ${attributes} class="bg-body text-body">Quay</div>`).join('')}</div>`,
		)
		teardown.add(() => fixture.remove())
		const page = requireValue(fixture.firstElementChild)
		for (const [index, [attributes, fill, ink]] of parts.entries()) {
			const [bare, worn] = [0, 1].map((step) => requireValue(page.children[index * 2 + step]))
			expect(readStyle(requireValue(bare), 'background-color'), `${attributes}`).toBe(
				'rgba(0, 0, 0, 0)',
			)
			expect(readStyle(requireValue(bare), 'color'), `${attributes}`).toBe(readStyle(page, 'color'))
			expect(
				matchesColor(readStyle(requireValue(worn), 'background-color'), requireValue(fill)),
				`${attributes}`,
			).toBe(true)
			expect(
				matchesColor(readStyle(requireValue(worn), 'color'), requireValue(ink)),
				`${attributes}`,
			).toBe(true)
		}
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
			'color-scheme': 'light',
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
			const light = requireValue(dark.firstElementChild)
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

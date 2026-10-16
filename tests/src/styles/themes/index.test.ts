import sheet from '../../../../dist/src/styles/themes/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import stock from '../../../../dist/src/bootstrap/index.css?raw'
import { createTeardown, requireValue } from '@orkestrel/test'
import {
	buildContrast,
	matchesColor,
	parseColor,
	readContrast,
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
import derived from '../../../fixtures/styles/one-half.json'
import { LAYER_ORDER, LAYER_STATEMENT, collectLeaves } from '../../../setup.js'
import {
	adoptSheet,
	buildPackBars,
	flattenRules,
	readLayerNames,
	readPlacement,
	readScopes,
	scanSheetRules,
} from '../../../setupStyles.js'

const teardown = createTeardown()
afterEach(() => teardown.destroy())

const LIGHT = ':scope, [data-bs-theme="light"]'
const DARK = ':scope[data-bs-theme="dark"], [data-bs-theme="dark"]'
const FIXTURE: Readonly<Record<'light' | 'dark', Readonly<Record<string, string>>>> = derived

describe('theme packs', () => {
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
			{ start: '[data-vn-theme="default"]', end: '[data-vn-theme]', layer: 'theme', selectors: [] },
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
		const report = () =>
			flattenRules(adopted.sheet).flatMap(({ selector, declarations }) =>
				declarations
					.filter(
						({ property, value, important }) =>
							![LIGHT, DARK].includes(selector) ||
							!tokens.has(property) ||
							important ||
							value.includes('var(') ||
							value.includes('color-mix('),
					)
					.map(({ property }) => `${selector} ${property}`),
			)
		expect(report()).toEqual([])
		const [light, dark] = flattenRules(adopted.sheet).map(({ declarations }) =>
			declarations.map(({ property }) => property).sort(),
		)
		expect(light).toEqual(dark)
		expect(requireValue(light).filter((property) => property.startsWith('--vn-'))).toEqual(
			collectLeaves(TOKEN_NAMES.veneer)
				.filter(([path]) => ['btn', 'form', 'table'].includes(path[0] ?? ''))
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
		expect(report()).toEqual(['.btn-primary color'])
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
		const read = (element: Element, mode: 'light' | 'dark') =>
			Object.keys(FIXTURE[mode]).filter(
				(name) => name !== 'color-scheme' && readToken(element, name) !== FIXTURE[mode][name],
			)
		expect(read(requireValue(root), 'light')).toEqual([])
		expect(read(island, 'dark')).toEqual([])
		expect(read(requireValue(darkRoot), 'dark')).toEqual([])
		expect(readStyle(requireValue(root), 'color-scheme')).toBe('light')
		expect(readStyle(island, 'color-scheme')).toBe('dark')
		expect(readToken(requireValue(outside), '--bs-primary')).toBe('#0d6efd')
		expect(readToken(requireValue(outside), '--vn-btn-primary-hover-bg')).toBe('#0b5ed7')
		expect(read(requireValue(outside), 'light').length).toBeGreaterThan(150)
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
			const read = (element: Element): string =>
				requireValue(
					[
						...readStyle(element, 'background-image').matchAll(
							/(?:fill|stroke)='%23([0-9a-f]{6})'/giu,
						),
					].at(-1)?.[1],
				)
			const [rooted, stockRoot] = Array.from(fixture.children)
			const [valid, invalid, chosen, refused] = Array.from(requireValue(rooted).children)
			for (const [element, token] of [
				[valid, '--bs-form-valid-color'],
				[invalid, '--bs-form-invalid-color'],
				[chosen, '--bs-form-valid-color'],
				[refused, '--bs-form-invalid-color'],
			] as const) {
				expect(
					matchesColor(`#${read(requireValue(element))}`, readToken(requireValue(element), token)),
					`${mode} ${element?.getAttribute('aria-label')}`,
				).toBe(true)
			}
			// Control: outside the pack, Bootstrap's own icon keeps its fixed fill, which is not the feedback color in dark.
			const [plain] = Array.from(requireValue(stockRoot).children)
			expect(read(requireValue(plain))).toBe('198754')
			expect(
				matchesColor(
					`#${read(requireValue(plain))}`,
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
		const missed = []
		let measured = 0
		for (const [index, mode] of (['light', 'dark'] as const).entries()) {
			const root = requireValue(fixture.children[index])
			for (const { modes, foreground, ink, background, bar } of rows) {
				if (!modes.includes(mode)) continue
				const probe = render(
					`<span style="color: ${ink}; background-color: var(${background})">Harbor</span>`,
				)
				root.append(probe)
				const ratio = readContrast(requireValue(probe.firstElementChild))
				probe.remove()
				measured += 1
				if (ratio < bar)
					missed.push(`${mode} ${foreground} as ${ink} on ${background}: ${ratio.toFixed(2)}`)
			}
			for (const bar of [4.5, 3]) {
				const control = buildContrast(bar)
				root.append(control.root)
				expect(readContrast(control.refused)).toBeLessThan(bar)
				expect(readContrast(control.accepted)).toBeGreaterThanOrEqual(bar)
				control.root.remove()
			}
		}
		expect(missed).toEqual([])
		expect(measured).toBe(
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

	it("draws the One Half focus ring and focus border by Bootstrap's formula over the pack's primary in light and dark", () => {
		for (const text of [stock, styles, sheet]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			`<div data-vn-theme="one-half" data-bs-theme="light"><input class="form-control" /><button type="button" class="btn btn-primary">Go</button></div><div data-vn-theme="one-half" data-bs-theme="dark"><input class="form-control" /><button type="button" class="btn btn-primary">Go</button></div>`,
		)
		teardown.add(() => fixture.remove())
		const tint = (channel: number): number => Math.round((255 + channel) / 2)
		for (const root of Array.from(fixture.children)) {
			// A span resolves each token through the browser, so a hex and an rgba token read alike.
			const resolve = (token: string) => {
				const probe = render(`<span style="color: var(${token})">Probe</span>`)
				root.append(probe)
				const color = requireValue(
					parseColor(readStyle(requireValue(probe.firstElementChild), 'color')),
				)
				probe.remove()
				return color
			}
			const primary = resolve('--bs-primary')
			// Bootstrap's ring is the primary at its quarter focus-ring opacity.
			expect(resolve('--bs-focus-ring-color')).toEqual([primary[0], primary[1], primary[2], 0.25])
			const border = resolve('--vn-form-focus-border')
			// Bootstrap's focus border is the primary tinted halfway to white.
			expect(border.slice(0, 3)).toEqual([tint(primary[0]), tint(primary[1]), tint(primary[2])])
			// A focused field and a focused button still show a ring.
			for (const control of Array.from(root.children)) {
				if (!(control instanceof HTMLElement)) continue
				control.focus()
				expect(readStyle(control, 'box-shadow')).not.toBe('none')
				control.blur()
			}
		}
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

	it('resolves a dark island inside One Half, a light island inside that, and a nested default pack by inheritance', () => {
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
		const read = (element: Element) => names.map((name) => readToken(element, name))
		const expected = (mode: 'light' | 'dark') => names.map((name) => FIXTURE[mode][name])
		expect(read(root)).toEqual(expected('light'))
		expect(read(dark)).toEqual(expected('dark'))
		expect(read(light)).toEqual(expected('light'))
		// The default pack declares nothing, so its root inherits One Half's computed values.
		expect(read(nested)).toEqual(expected('light'))
		expect(read(outside)).toEqual(['#fff', '#0d6efd', '#0b5ed7', '#212529'])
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

import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import partial from '../../../../src/styles/elements/_controls.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import {
	adoptSheet,
	matchesColor,
	parseCSSColor,
	parseColor,
	readContrast,
	readName,
	readStyle,
	readToken,
	releaseMedia,
	render,
	stageMedia,
	waitForAnimations,
} from '@orkestrel/test/browser'
import { afterEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { CLASS_NAMES } from '@src/core'
import { LAYER_STATEMENT, collectLeaves } from '../../../setup.js'
import {
	CONTROL_EXCLUDED_INPUTS,
	CONTROL_INPUTS,
	THEME_KEYS,
	buildControlComponents,
	readAtPlacement,
	readControlStyles,
	readPlacement,
	scanSheetRules,
} from '../../../setupStyles.js'

const teardown = createTeardown()
describe('element-local controls', () => {
	afterEach(() => teardown.destroy())

	it('writes only zero-specificity element admission in the elements layer with registered exact exclusions', () => {
		const adopted = adoptSheet(partial)
		teardown.add(() => adopted.release())
		expect(readAtPlacement(adopted.sheet)).toEqual([
			{ keyword: '@layer', name: 'elements', layer: undefined },
		])
		expect(
			readPlacement(adopted.sheet).every(
				({ layer, important }) => layer === 'elements' && !important,
			),
		).toBe(true)
		const names = [CLASS_NAMES.bootstrap, CLASS_NAMES.veneer].flatMap((group) =>
			collectLeaves(group).map(([, name]) => name),
		)
		const selectors = scanSheetRules(adopted.sheet).flatMap(({ rule }) =>
			rule instanceof CSSStyleRule ? [rule.selectorText] : [],
		)
		expect(selectors.length).toBeGreaterThan(0)
		const exclusions: string[] = []
		for (const selector of selectors) {
			expect(selector).toMatch(/^:where\(/u)
			expect(selector).not.toContain(':not([class])')
			for (const match of selector.matchAll(/\[class~=["']([^"']+)["']\]/gu)) {
				const name = requireValue(match[1])
				exclusions.push(name)
				expect(names).toContain(name)
			}
		}
		expect(exclusions).toContain('btn-close')
		expect(exclusions).toContain('form-control')
	})

	it.each([false, true])(
		'keeps admission at zero specificity with the styles sheet first: %s',
		(first) => {
			const override = adoptSheet(
				`${LAYER_STATEMENT} @layer elements { button { border-radius: 11px } input { border-radius: 13px } }`,
			)
			teardown.add(() => override.release())
			for (const text of first ? [styles, bootstrap] : [bootstrap, styles]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const fixture = render(
				'<button>Action</button><input><button class="btn btn-primary">Explicit</button>',
			)
			teardown.add(() => fixture.remove())
			expect(readStyle(requireValue(fixture.querySelector('button')), 'border-radius')).toBe('11px')
			expect(readStyle(requireValue(fixture.querySelector('input')), 'border-radius')).toBe('13px')
			expect(readStyle(requireValue(fixture.querySelector('button')), 'padding')).toBe('6px 12px')
			const broken = adoptSheet('@layer elements { button:not([class]) { border-radius: 17px } }')
			teardown.add(() => broken.release())
			expect(readStyle(requireValue(fixture.querySelector('button')), 'border-radius')).toBe('17px')
		},
	)

	it.each(['light', 'dark'])(
		'gives ordinary controls adaptive neutral defaults and leaves excluded input anatomy alone in %s',
		(theme) => {
			const base = adoptSheet(bootstrap)
			teardown.add(() => base.release())
			const fixture = render(
				`<div data-bs-theme="${theme}" class="bg-body text-body"><button>Action</button><input><input type=""><input type="TEXT">${CONTROL_INPUTS.map((type) => `<input type="${type}">`).join('')}<textarea rows="3"></textarea><select><option>Choice</option></select>${CONTROL_EXCLUDED_INPUTS.map((type) => `<input data-excluded type="${type}">`).join('')}</div>`,
			)
			teardown.add(() => fixture.remove())
			const excluded = Array.from(fixture.querySelectorAll('[data-excluded]'))
			const before = excluded.map(readControlStyles)
			const sheet = adoptSheet(styles)
			teardown.add(() => sheet.release())
			expect(excluded.map(readControlStyles)).toEqual(before)
			for (const control of fixture.querySelectorAll(
				'button, input:not([data-excluded]), textarea, select',
			)) {
				expect(readStyle(control, 'padding')).toBe('6px 12px')
				expect(readStyle(control, 'border-width')).toBe('1px')
				expect(readStyle(control, 'border-radius')).toBe('6px')
				expect(
					matchesColor(readStyle(control, 'color'), readToken(control, '--bs-body-color')),
				).toBe(true)
				expect(
					matchesColor(
						readStyle(control, 'background-color'),
						readToken(control, control.tagName === 'BUTTON' ? '--bs-tertiary-bg' : '--bs-body-bg'),
					),
				).toBe(true)
				expect(readContrast(control)).toBeGreaterThanOrEqual(4.5)
			}
			expect(readStyle(requireValue(fixture.querySelector('select')), 'appearance')).toBe('auto')
		},
	)

	it.each(['light', 'dark'])(
		'preserves Bootstrap components, variants, and compound controls in %s beside an admission mutation',
		async (theme) => {
			await stageMedia({ motion: false })
			teardown.add(() => releaseMedia())
			const base = adoptSheet(bootstrap)
			teardown.add(() => base.release())
			for (const markup of buildControlComponents()) {
				// The sheet widens Bootstrap's caret space, and the token gives Bootstrap's own space back.
				const fixture = render(
					`<div data-bs-theme="${theme}" style="--vn-caret-gap: 0.255em">${markup}</div>`,
				)
				try {
					const control = requireValue(fixture.querySelector('[data-control]'))
					const before = readControlStyles(control)
					const sheet = adoptSheet(styles)
					try {
						expect({ markup, styles: readControlStyles(control) }).toEqual({
							markup,
							styles: before,
						})
					} finally {
						sheet.release()
					}
				} finally {
					fixture.remove()
				}
			}
			const fixture = render(
				`<div data-bs-theme="${theme}"><button class="btn-close" aria-label="Close"></button></div>`,
			)
			teardown.add(() => fixture.remove())
			const close = requireValue(fixture.querySelector('button'))
			const before = readControlStyles(close)
			const control = partial.replaceAll('[class~=btn-close]', '[class~=vn-missing-close]')
			expect(control).not.toBe(partial)
			const broken = adoptSheet(control)
			teardown.add(() => broken.release())
			expect(readControlStyles(close)).not.toEqual(before)
			expect(readStyle(close, 'padding')).toBe('6px 12px')
		},
	)

	it('keeps every component class the guide lists on its own skin, and names one the exclusion list leaves out', () => {
		// The list is the guide's § Element-local control defaults, kept apart from the partial so a
		// class dropped from the partial cannot also drop out of the reading.
		const listed = [
			'btn',
			'btn-sm',
			'btn-lg',
			'btn-link',
			'btn-check',
			'btn-close',
			'btn-close-white',
			'navbar-toggler',
			'accordion-button',
			'page-link',
			'nav-link',
			'dropdown-item',
			'dropdown-toggle',
			'dropdown-toggle-split',
			'list-group-item',
			'list-group-item-action',
			'carousel-control-prev',
			'carousel-control-next',
			'form-control',
			'form-control-sm',
			'form-control-lg',
			'form-control-plaintext',
			'form-control-color',
			'form-select',
			'form-select-sm',
			'form-select-lg',
			'form-check-input',
			'form-range',
			...THEME_KEYS.flatMap((key) => [
				`btn-${key}`,
				`btn-outline-${key}`,
				`list-group-item-${key}`,
			]),
			'btn-body',
		]
		expect(new Set(listed).size).toBe(listed.length)
		const base = adoptSheet(bootstrap)
		teardown.add(() => base.release())
		// Each class rides every element kind the skin admits, so an exclusion is read wherever it applies.
		const fixture = render(
			listed
				.map(
					(name) =>
						`<div data-name="${name}"><button class="${name}">Action</button><input class="${name}"><textarea class="${name}"></textarea><select class="${name}"><option>Choice</option></select></div>`,
				)
				.join(''),
		)
		teardown.add(() => fixture.remove())
		const groups = Array.from(fixture.querySelectorAll('[data-name]'))
		const before = groups.map((group) =>
			JSON.stringify(Array.from(group.children).map(readControlStyles)),
		)
		// A copy of the partial that leaves one class out admits that class, which the reading names.
		const dropped = partial.replaceAll('[class~=form-range]', '[class~=vn-missing-range]')
		expect(dropped).not.toBe(partial)
		// Every listed class keeps the Bootstrap reading it had before the element sheet loaded; the copy that drops one names it.
		for (const [text, expected] of [
			[partial, []],
			[dropped, ['form-range']],
		] as const) {
			const sheet = adoptSheet(`${LAYER_STATEMENT} ${text}`)
			teardown.add(() => sheet.release())
			const changed = groups.flatMap((group, index) =>
				JSON.stringify(Array.from(group.children).map(readControlStyles)) === before[index]
					? []
					: [group.getAttribute('data-name')],
			)
			expect(changed).toEqual(expected)
		}
	})

	it('keeps base treatment with utility-only or unrelated classes and lets each utility win', () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			'<div><button class="mb-3 w-100 text-start bg-primary-subtle text-primary-emphasis">Action</button><input class="mb-2 w-50 d-inline-block"><textarea class="p-3 rounded-0"></textarea><select class="project-field btn-extra"><option>Choice</option></select><button data-bs-target="#panel" data-bs-toggle="collapse">Panel</button></div>',
		)
		teardown.add(() => fixture.remove())
		const button = requireValue(fixture.querySelector('button'))
		expect(readStyle(button, 'padding')).toBe('6px 12px')
		expect(readStyle(button, 'margin-bottom')).toBe('16px')
		expect(readStyle(button, 'text-align')).toBe('left')
		expect(
			matchesColor(readStyle(button, 'color'), readToken(button, '--bs-primary-text-emphasis')),
		).toBe(true)
		expect(
			matchesColor(
				readStyle(button, 'background-color'),
				readToken(button, '--bs-primary-bg-subtle'),
			),
		).toBe(true)
		const input = requireValue(fixture.querySelector('input'))
		expect(readStyle(input, 'display')).toBe('inline-block')
		expect(readStyle(input, 'padding')).toBe('6px 12px')
		expect(readStyle(input, 'margin-bottom')).toBe('8px')
		expect(input.getBoundingClientRect().width).toBeCloseTo(
			button.getBoundingClientRect().width / 2,
		)
		const area = requireValue(fixture.querySelector('textarea'))
		expect(readStyle(area, 'padding')).toBe('16px')
		expect(readStyle(area, 'border-radius')).toBe('0px')
		expect(readStyle(requireValue(fixture.querySelector('select')), 'padding')).toBe('6px 12px')
		expect(readStyle(requireValue(fixture.querySelector('[data-bs-target]')), 'padding')).toBe(
			'6px 12px',
		)
		const classless = adoptSheet(
			'@layer elements { :where(button[class], input[class], textarea[class], select[class]) { padding: revert-layer; } }',
		)
		teardown.add(() => classless.release())
		expect(readStyle(input, 'padding')).not.toBe('6px 12px')
	})

	it.each(['light', 'dark'])(
		'paints disabled, read-only, native invalid and keyboard focus states in %s',
		async (theme) => {
			for (const text of [bootstrap, styles]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const fixture = render(
				`<form data-bs-theme="${theme}" class="bg-body text-body"><label>Email<input type="email" required></label><textarea readonly>Locked</textarea><input disabled><select disabled><option>Disabled</option></select><fieldset disabled><button>Disabled action</button><input></fieldset><button type="submit">Submit</button></form>`,
			)
			teardown.add(() => fixture.remove())
			for (const control of fixture.querySelectorAll(
				'button:disabled, input:disabled, textarea:disabled, select:disabled',
			)) {
				expect(
					matchesColor(
						readStyle(control, 'background-color'),
						readToken(control, '--bs-secondary-bg'),
					),
				).toBe(true)
				expect(
					matchesColor(readStyle(control, 'color'), readToken(control, '--bs-secondary-color')),
				).toBe(true)
			}
			const locked = requireValue(fixture.querySelector('textarea'))
			expect(
				matchesColor(readStyle(locked, 'background-color'), readToken(locked, '--bs-tertiary-bg')),
			).toBe(true)
			expect(readStyle(locked, 'padding')).toBe('6px 12px')
			const input = requireValue(fixture.querySelector('input[type=email]'))
			expect(input.matches(':invalid')).toBe(true)
			expect(input.matches(':user-invalid')).toBe(false)
			// The rest border is Bootstrap's form-control border.
			expect(
				matchesColor(readStyle(input, 'border-color'), readToken(input, '--bs-border-color')),
			).toBe(true)
			await page.getByRole('button', { name: 'Submit', exact: true }).click()
			expect(input.matches(':user-invalid')).toBe(true)
			// The refused submission focuses the field, which keeps its invalid border beside the ring.
			expect(input.matches(':focus-visible')).toBe(true)
			expect(
				matchesColor(readStyle(input, 'border-color'), readToken(input, '--bs-form-invalid-color')),
			).toBe(true)
			expect(readStyle(input, 'box-shadow')).toBe(
				`${readToken(input, '--bs-focus-ring-color')} 0px 0px 0px 4px`,
			)
			await page.getByRole('textbox', { name: 'Email', exact: true }).fill('valid@example.com')
			await userEvent.tab()
			expect(locked.matches(':focus-visible')).toBe(true)
			// Bootstrap's focus: no outline, the ring shadow in the ring color, and the focus border.
			expect(readStyle(locked, 'outline-style')).toBe('none')
			expect(readStyle(locked, 'box-shadow')).toBe(
				`${readToken(locked, '--bs-focus-ring-color')} 0px 0px 0px 4px`,
			)
			expect(
				matchesColor(
					readStyle(locked, 'border-color'),
					readToken(locked, '--vn-form-focus-border'),
				),
			).toBe(true)
			expect(
				matchesColor(readStyle(input, 'border-color'), readToken(input, '--bs-border-color')),
			).toBe(true)
			// A button takes the same ring and keeps its border.
			await userEvent.tab()
			const submit = requireValue(fixture.querySelector('button[type=submit]'))
			expect(submit.matches(':focus-visible')).toBe(true)
			expect(readStyle(submit, 'outline-style')).toBe('none')
			expect(readStyle(submit, 'box-shadow')).toBe(
				`${readToken(submit, '--bs-focus-ring-color')} 0px 0px 0px 4px`,
			)
			expect(
				matchesColor(readStyle(submit, 'border-color'), readToken(submit, '--bs-border-color')),
			).toBe(true)
		},
	)

	it('returns the ring as a Highlight outline under forced colors, which drop every shadow', async () => {
		teardown.add(() => releaseMedia())
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			'<div class="bg-body text-body"><button type="button" data-start>Start</button><input aria-label="Dock"><button type="button">Details</button></div>',
		)
		teardown.add(() => fixture.remove())
		await stageMedia({ forced: true })
		requireValue(fixture.querySelector<HTMLElement>('[data-start]')).focus()
		for (const name of ['Dock', 'Details']) {
			await userEvent.tab()
			const control = requireValue(document.activeElement)
			expect(readName(control)).toBe(name)
			expect(
				[readStyle(control, 'outline-style'), readStyle(control, 'outline-width')],
				`${name}`,
			).toEqual(['solid', '2px'])
			expect(parseColor(readStyle(control, 'outline-color')), `${name}`).toEqual(
				parseCSSColor('Highlight'),
			)
		}
	})

	it('draws the native ring at the width of a focused .btn ring, in Bootstrap focus ring color at 0.25, as stage B identity I-4 chose', async () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			'<div class="bg-body text-body"><button type="button" data-start>Start</button><button type="button">Native</button><input aria-label="Field"><button type="button" class="btn btn-primary">Stock</button></div>',
		)
		teardown.add(() => fixture.remove())
		requireValue(fixture.querySelector<HTMLElement>('[data-start]')).focus()
		const readings: Array<{ name: string; color: string; spread: string; token: string }> = []
		for (const name of ['Native', 'Field', 'Stock']) {
			await userEvent.tab()
			const control = requireValue(document.activeElement)
			expect(readName(control)).toBe(name)
			// A `.btn` eases its shadow in, so the ring reads once its transition settles.
			await waitForAnimations(control)
			// The computed shadow reads as its color, then the x, y, blur, and spread lengths.
			const ring = /^(rgba?\([^)]*\))(?: -?[\d.]+px){3} ([\d.]+px)$/u.exec(
				readStyle(control, 'box-shadow'),
			)
			readings.push({
				name,
				color: ring?.[1] ?? '',
				spread: ring?.[2] ?? '',
				token: readToken(control, '--bs-focus-ring-color'),
			})
		}
		const stock = requireValue(readings.at(-1))
		const native = readings.slice(0, 2)
		// Bootstrap's own `.btn:focus-visible` ring spreads 0.25rem; the native ring matches it, where
		// Elements' alternative spread 0.1875rem at 0.45.
		expect(stock.spread).toBe('4px')
		expect(native.map(({ spread }) => spread)).toEqual([stock.spread, stock.spread])
		expect(native.map(({ color, token }) => matchesColor(color, token))).toEqual([true, true])
		expect(native.map(({ color }) => parseColor(color)?.[3])).toEqual([0.25, 0.25])
	})

	it('keeps nested semantics and unclassed table cells on Reboot without inheriting a compound skin', () => {
		const base = adoptSheet(bootstrap)
		teardown.add(() => base.release())
		const fixture = render(
			'<main><article><nav><a href="#plain">Link</a><button>Action</button></nav><aside><form><label>Label<input></label><fieldset><legend>Group</legend><select><option>Choice</option></select></fieldset></form><table><thead><tr><th>Name</th></tr></thead><tbody><tr><td>Value</td></tr></tbody></table><ul><li>Item</li></ul></aside></article></main>',
		)
		teardown.add(() => fixture.remove())
		const elements = Array.from(
			fixture.querySelectorAll(
				'main, article, nav, a, aside, form, label, fieldset, legend, table, th, td, tr, ul, li',
			),
		)
		const before = elements.map((element) => [
			readStyle(element, 'display'),
			readStyle(element, 'padding'),
			readStyle(element, 'border-width'),
			readStyle(element, 'background-color'),
		])
		const sheet = adoptSheet(styles)
		teardown.add(() => sheet.release())
		expect(
			elements.map((element) => [
				readStyle(element, 'display'),
				readStyle(element, 'padding'),
				readStyle(element, 'border-width'),
				readStyle(element, 'background-color'),
			]),
		).toEqual(before)
		for (const control of fixture.querySelectorAll('button, input, select'))
			expect(readStyle(control, 'padding')).toBe('6px 12px')
	})

	it.each([320, 390])(
		'fits long fields in a narrow %s pixel layout and nested color modes',
		async (width) => {
			await page.viewport(width, 800)
			teardown.add(() => page.viewport(1280, 720))
			for (const text of [bootstrap, styles]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const fixture = render(
				'<section data-bs-theme="light" class="bg-body text-body p-2"><input value="A long field value that must not widen the viewport"><div data-bs-theme="dark" class="bg-body text-body p-2"><select><option>A long option that must not widen the viewport or hide its affordance</option></select><textarea rows="3">A long value</textarea><button class="w-100">Save these settings</button></div></section>',
			)
			teardown.add(() => fixture.remove())
			for (const control of fixture.querySelectorAll('input, select, textarea, button')) {
				const box = control.getBoundingClientRect()
				expect(box.left).toBeGreaterThanOrEqual(0)
				expect(box.right).toBeLessThanOrEqual(width)
				expect(box.height).toBeGreaterThanOrEqual(38)
				expect(readContrast(control)).toBeGreaterThanOrEqual(4.5)
				expect(
					matchesColor(readStyle(control, 'color'), readToken(control, '--bs-body-color')),
				).toBe(true)
			}
		},
	)
})

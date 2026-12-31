import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import themes from '../../../../dist/src/styles/themes/index.css?raw'
import onehalf from '../../../../dist/src/onehalf/index.css?raw'
import partial from '../../../../src/styles/composables/_listbox.scss?inline'
import listboxMatrix from '../../../fixtures/matrices/listbox.md?raw'
import type { MatrixCase } from '@orkestrel/test'
import {
	buildMatrixSubjects,
	createTeardown,
	filterMatrixRows,
	parseMatrix,
	replaceMatrixOutcome,
	requireValue,
	scanMatrixCases,
} from '@orkestrel/test'
import {
	adoptSheet,
	matchesColor,
	measureContrast,
	parseCSSColor,
	parseColor,
	readStyle,
	readToken,
	releaseMedia,
	render,
	stageMedia,
} from '@orkestrel/test/browser'
import { afterEach, describe, expect, it } from 'vitest'
import { userEvent } from 'vitest/browser'
import { readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()
describe('listbox composables', () => {
	afterEach(() => teardown.destroy())

	it('writes the listbox composable partial in one composables block, beside a planted bootstrap control', () => {
		const control = partial.replace('@layer composables', '@layer bootstrap')
		expect(control).not.toBe(partial)
		const readings = [partial, control].map((text) => {
			const adopted = adoptSheet(text)
			try {
				return {
					blocks: readAtPlacement(adopted.sheet).filter(({ keyword }) => keyword === '@layer'),
					layers: [...new Set(readPlacement(adopted.sheet).map(({ layer }) => layer))],
				}
			} finally {
				adopted.release()
			}
		})
		expect(readings).toEqual([
			{
				blocks: [{ keyword: '@layer', name: 'composables', layer: undefined }],
				layers: ['composables'],
			},
			{
				blocks: [{ keyword: '@layer', name: 'bootstrap', layer: undefined }],
				layers: ['bootstrap'],
			},
		])
	})

	it('paints the active option and matched text at 4.5:1 in light, dark, One Half light, and One Half dark', () => {
		for (const text of [bootstrap, styles, themes, onehalf]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			'<section><div data-vn-autocomplete><div class="dropdown-menu d-block position-static"><div role="option" class="dropdown-item" aria-selected="true">Gdańsk</div><div role="option" class="dropdown-item" aria-selected="false" data-vn-current>Gdynia</div></div></div><div class="dropdown-menu d-block position-static"><div role="option" class="dropdown-item" aria-selected="true">Outside</div></div><div data-vn-combobox><div class="dropdown-menu d-block position-static"><div role="option" class="dropdown-item" aria-selected="true">Kiel</div></div></div></section>',
		)
		teardown.add(() => fixture.remove())
		const surface = requireValue(fixture.firstElementChild)
		const [active, selected, outside, chosen] = Array.from(
			fixture.querySelectorAll<HTMLElement>('[role="option"]'),
		)
		const readings: unknown[] = []
		for (const pack of ['', 'onehalf']) {
			surface.setAttribute('data-vn-theme', pack === '' ? 'default' : pack)
			for (const mode of ['light', 'dark']) {
				surface.setAttribute('data-bs-theme', mode)
				const option = requireValue(active)
				const ink = requireValue(parseColor(readStyle(option, 'color')))
				const fill = requireValue(parseColor(readStyle(option, 'background-color')))
				const mark = requireValue(parseColor(readStyle(option, 'color', '::highlight(vn-match)')))
				const back = requireValue(
					parseColor(readStyle(option, 'background-color', '::highlight(vn-match)')),
				)
				readings.push([
					pack,
					mode,
					matchesColor(ink, readToken(option, '--bs-dropdown-link-active-color')),
					matchesColor(fill, readToken(option, '--bs-dropdown-link-active-bg')),
					matchesColor(fill, readToken(option, '--bs-primary')),
					matchesColor(mark, ink),
					matchesColor(back, 'transparent'),
					measureContrast(ink, fill) >= 4.5,
					measureContrast(mark, fill) >= 4.5,
					readStyle(requireValue(selected), 'background-color'),
					// An option outside an engine takes the same paint and no match highlight.
					['color', 'background-color'].every(
						(property) =>
							readStyle(requireValue(outside), property) === readStyle(option, property),
					),
					readStyle(requireValue(outside), 'background-color', '::highlight(vn-match)'),
					['color', 'background-color'].every(
						(property) => readStyle(requireValue(chosen), property) === readStyle(option, property),
					),
					// The fill changes no weight, so the active label keeps its rest neighbour's width.
					readStyle(option, 'font-weight') === readStyle(requireValue(selected), 'font-weight'),
				])
			}
		}
		expect(readings).toEqual(
			['', 'onehalf'].flatMap((pack) =>
				['light', 'dark'].map((mode) => [
					pack,
					mode,
					true,
					true,
					true,
					true,
					true,
					true,
					true,
					'rgba(0, 0, 0, 0)',
					true,
					'rgba(0, 0, 0, 0)',
					true,
					true,
				]),
			),
		)
	})

	it('paints a palette option with the active tokens of its dropdown menu or list group at 4.5:1 in light, dark, One Half light, and One Half dark', () => {
		for (const text of [bootstrap, styles, themes, onehalf]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			'<section><div data-vn-palette><div class="dropdown-menu d-block position-static"><div role="option" class="dropdown-item" aria-selected="true">Board</div></div><div class="list-group"><div role="option" class="list-group-item" aria-selected="true">Files</div><div role="option" class="list-group-item" aria-selected="false" data-vn-current>Records</div></div></div><div class="list-group"><div role="option" class="list-group-item" aria-selected="true">Outside</div></div></section>',
		)
		teardown.add(() => fixture.remove())
		const surface = requireValue(fixture.firstElementChild)
		const [menu, list, idle, outside] = Array.from(
			fixture.querySelectorAll<HTMLElement>('[role="option"]'),
		)
		const readings: unknown[] = []
		for (const pack of ['', 'onehalf']) {
			surface.setAttribute('data-vn-theme', pack === '' ? 'default' : pack)
			for (const mode of ['light', 'dark']) {
				surface.setAttribute('data-bs-theme', mode)
				const reading: unknown[] = [pack, mode]
				for (const [option, prefix] of [
					[requireValue(menu), '--bs-dropdown-link-active'],
					[requireValue(list), '--bs-list-group-active'],
				] as const) {
					const ink = requireValue(parseColor(readStyle(option, 'color')))
					const fill = requireValue(parseColor(readStyle(option, 'background-color')))
					reading.push(
						matchesColor(ink, readToken(option, `${prefix}-color`)),
						matchesColor(fill, readToken(option, `${prefix}-bg`)),
						matchesColor(fill, readToken(option, '--bs-primary')),
						measureContrast(ink, fill) >= 4.5,
					)
				}
				const border = requireValue(parseColor(readStyle(requireValue(list), 'border-top-color')))
				const rest = requireValue(parseColor(readStyle(requireValue(idle), 'background-color')))
				const bare = requireValue(parseColor(readStyle(requireValue(outside), 'background-color')))
				reading.push(
					matchesColor(
						border,
						readToken(requireValue(list), '--bs-list-group-active-border-color'),
					),
					matchesColor(rest, readToken(requireValue(idle), '--bs-list-group-bg')),
					matchesColor(bare, readToken(requireValue(outside), '--bs-list-group-bg')),
					matchesColor(bare, readToken(requireValue(outside), '--bs-list-group-active-bg')),
				)
				readings.push(reading)
			}
		}
		expect(readings).toEqual(
			['', 'onehalf'].flatMap((pack) =>
				['light', 'dark'].map((mode) => [
					pack,
					mode,
					...[true, true, true, true],
					...[true, true, true, true],
					true,
					true,
					false,
					true,
				]),
			),
		)
	})

	it('marks one row of a palette: an option under a resting pointer keeps its rest paint, beside an autocomplete option that takes the hover fill', async () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const menu =
			'<div class="dropdown-menu d-block position-static"><div role="option" class="dropdown-item" aria-selected="true">Board</div><div role="option" class="dropdown-item" aria-selected="false">Files</div></div>'
		const fixture = render(
			`<div><div data-vn-palette>${menu}<div class="list-group"><button type="button" role="option" class="list-group-item list-group-item-action" aria-selected="false">Records</button></div></div><div data-vn-autocomplete>${menu}</div></div>`,
		)
		teardown.add(() => fixture.remove())
		const [active, row, listed, , other] = Array.from(
			fixture.querySelectorAll<HTMLElement>('[role="option"]'),
		)
		for (const option of [requireValue(row), requireValue(listed)]) {
			const rest = [readStyle(option, 'color'), readStyle(option, 'background-color')]
			await userEvent.hover(option)
			expect(option.matches(':hover')).toBe(true)
			expect([readStyle(option, 'color'), readStyle(option, 'background-color')]).toEqual(rest)
		}
		const fill = readStyle(requireValue(active), 'background-color')
		await userEvent.hover(requireValue(active))
		expect(readStyle(requireValue(active), 'background-color')).toBe(fill)
		await userEvent.hover(requireValue(other))
		expect(readStyle(requireValue(other), 'background-color')).not.toBe('rgba(0, 0, 0, 0)')
	})

	it('reads a plain small hint in the ink of its palette row at 4.5:1 at rest and active, beside a muted hint that takes a color of its own', () => {
		for (const text of [bootstrap, styles, themes, onehalf]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const rows = [true, false].map(
			(active) =>
				`<div role="option" class="dropdown-item" aria-selected="${active}">Archive the run<small class="d-block" data-vn-aside>Press again to run</small><small class="text-body-secondary">Enter</small></div>`,
		)
		const fixture = render(
			`<section><div data-vn-palette><div class="dropdown-menu d-block position-static">${rows.join('')}</div></div></section>`,
		)
		teardown.add(() => fixture.remove())
		const surface = requireValue(fixture.firstElementChild)
		const menu = requireValue(fixture.querySelector('.dropdown-menu'))
		const active = requireValue(fixture.querySelector('[aria-selected="true"]'))
		const muted: number[] = []
		for (const pack of ['default', 'onehalf'])
			for (const mode of ['light', 'dark']) {
				surface.setAttribute('data-vn-theme', pack)
				surface.setAttribute('data-bs-theme', mode)
				for (const [option, ground] of [
					[active, active],
					[requireValue(active.nextElementSibling), menu],
				] as const) {
					const hint = requireValue(option.querySelector('[data-vn-aside]'))
					const ink = requireValue(parseColor(readStyle(hint, 'color')))
					const fill = requireValue(parseColor(readStyle(ground, 'background-color')))
					expect(readStyle(hint, 'color')).toBe(readStyle(option, 'color'))
					expect(measureContrast(ink, fill)).toBeGreaterThanOrEqual(4.5)
				}
				const hint = requireValue(active.querySelector('.text-body-secondary'))
				expect(readStyle(hint, 'color')).not.toBe(readStyle(active, 'color'))
				muted.push(
					measureContrast(
						requireValue(parseColor(readStyle(hint, 'color'))),
						requireValue(parseColor(readStyle(active, 'background-color'))),
					),
				)
			}
		expect(Math.min(...muted)).toBeLessThan(4.5)
	})

	it('reads the plain second line of a combobox option in the ink of its row at 4.5:1 at rest and active, where a muted line stays gray on the active fill', () => {
		for (const text of [bootstrap, styles, themes, onehalf]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const rows = [true, false].map(
			(active) =>
				`<div role="option" class="dropdown-item" aria-selected="${active}"><span class="d-block">Harbor survey</span><span class="d-block small" data-vn-aside>Oslo</span></div>`,
		)
		const fixture = render(
			`<section><div data-vn-combobox><div class="dropdown-menu d-block position-static">${rows.join('')}</div></div></section>`,
		)
		teardown.add(() => fixture.remove())
		const surface = requireValue(fixture.firstElementChild)
		const menu = requireValue(fixture.querySelector('.dropdown-menu'))
		const active = requireValue(fixture.querySelector('[aria-selected="true"]'))
		for (const pack of ['default', 'onehalf'])
			for (const mode of ['light', 'dark']) {
				surface.setAttribute('data-vn-theme', pack)
				surface.setAttribute('data-bs-theme', mode)
				for (const [option, ground] of [
					[active, active],
					[requireValue(active.nextElementSibling), menu],
				] as const) {
					const line = requireValue(option.querySelector('[data-vn-aside]'))
					const fill = requireValue(parseColor(readStyle(ground, 'background-color')))
					expect(readStyle(line, 'color')).toBe(readStyle(option, 'color'))
					expect(
						measureContrast(requireValue(parseColor(readStyle(line, 'color'))), fill),
					).toBeGreaterThanOrEqual(4.5)
				}
				const line = requireValue(active.querySelector('[data-vn-aside]'))
				const fill = requireValue(parseColor(readStyle(active, 'background-color')))
				line.classList.add('text-body-secondary')
				expect(
					measureContrast(requireValue(parseColor(readStyle(line, 'color'))), fill),
				).toBeLessThan(4.5)
				line.classList.remove('text-body-secondary')
			}
	})

	it("paints a disabled option in Bootstrap's disabled link color, at rest and under the pointer, and in GrayText under forced colors", async () => {
		teardown.add(() => releaseMedia())
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			'<div><div data-vn-autocomplete><div class="dropdown-menu d-block position-static"><div role="option" class="dropdown-item" aria-disabled="true">Oslo</div><button type="button" role="option" class="dropdown-item" disabled>Bergen</button><div role="option" class="dropdown-item">Kiel</div></div></div><div data-vn-palette><div class="list-group"><div role="option" class="list-group-item" aria-disabled="true">Archive</div></div></div></div>',
		)
		teardown.add(() => fixture.remove())
		const options = fixture.querySelectorAll<HTMLElement>('[role="option"]')
		const authored = requireValue(options[0])
		const native = requireValue(options[1])
		const plain = requireValue(options[2])
		const listed = requireValue(options[3])
		const disabled = readToken(authored, '--bs-dropdown-link-disabled-color')
		for (const option of [authored, native])
			expect(matchesColor(requireValue(parseColor(readStyle(option, 'color'))), disabled)).toBe(
				true,
			)
		expect(matchesColor(requireValue(parseColor(readStyle(plain, 'color'))), disabled)).toBe(false)
		expect(
			matchesColor(
				requireValue(parseColor(readStyle(listed, 'color'))),
				readToken(listed, '--bs-list-group-disabled-color'),
			),
		).toBe(true)
		await userEvent.hover(authored)
		expect(readStyle(authored, 'background-color')).toBe('rgba(0, 0, 0, 0)')
		await stageMedia({ forced: true })
		for (const option of [authored, native, listed])
			expect(parseColor(readStyle(option, 'color'))).toEqual(parseCSSColor('GrayText'))
		expect(parseColor(readStyle(plain, 'color'))).not.toEqual(parseCSSColor('GrayText'))
	})

	it("paints a check at the end of the chosen option of a combobox alone, in the option's own ink, at rest, active, right to left, and under forced colors", async () => {
		teardown.add(() => releaseMedia())
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			'<div style="inline-size: 12rem"><div data-vn-combobox><div class="dropdown-menu d-block position-static"><div role="option" class="dropdown-item text-wrap" data-vn-chosen>A port whose name is too long for one line of its menu</div><div role="option" class="dropdown-item" data-vn-chosen aria-selected="true">Gdynia</div><div role="option" class="dropdown-item">Kiel</div></div></div><div data-vn-combobox dir="rtl"><div class="dropdown-menu d-block position-static"><div role="option" class="dropdown-item" data-vn-chosen>Haifa</div></div></div><div data-vn-autocomplete><div class="dropdown-menu d-block position-static"><div role="option" class="dropdown-item" data-vn-chosen>Oslo</div></div></div></div>',
		)
		teardown.add(() => fixture.remove())
		const [wrapped, active, plain, rtl, outside] = Array.from(
			fixture.querySelectorAll<HTMLElement>('[role="option"]'),
		).map((option) => requireValue(option))
		for (const option of [plain, outside])
			expect(getComputedStyle(requireValue(option), '::after').content).toBe('none')
		for (const option of [wrapped, active, rtl]) {
			const check = getComputedStyle(requireValue(option), '::after')
			expect([
				check.content,
				check.position,
				check.maskImage.startsWith('url("data:image/svg'),
			]).toEqual(['""', 'absolute', true])
			expect(check.backgroundColor).toBe(readStyle(requireValue(option), 'color'))
			expect(Number.parseFloat(check.inlineSize)).toBeGreaterThan(0)
			// The end padding holds the check, so no line of a wrapped label runs under it.
			expect(
				Number.parseFloat(readStyle(requireValue(option), 'padding-inline-end')),
			).toBeGreaterThan(
				Number.parseFloat(check.insetInlineEnd) + Number.parseFloat(check.inlineSize),
			)
		}
		expect(getComputedStyle(requireValue(rtl), '::after').left).toBe(
			getComputedStyle(requireValue(active), '::after').right,
		)
		await stageMedia({ forced: true })
		requireValue(rtl).setAttribute('aria-disabled', 'true')
		for (const [option, ink] of [
			[active, 'HighlightText'],
			[wrapped, 'CanvasText'],
			[rtl, 'GrayText'],
		] as const) {
			const check = getComputedStyle(requireValue(option), '::after')
			expect([ink, check.forcedColorAdjust, parseColor(check.backgroundColor)]).toEqual([
				ink,
				'none',
				parseCSSColor(ink),
			])
		}
	})

	it('paints the active option in Highlight under forced colors while a background-only control loses its mark', async () => {
		teardown.add(() => releaseMedia())
		const dependency = adoptSheet(bootstrap)
		teardown.add(() => dependency.release())
		const control = partial.replace(/@media \(forced-colors: active\) \{[\s\S]*\}\s*\}\s*$/u, '}\n')
		expect(control).not.toBe(partial)
		const changed = adoptSheet(control)
		teardown.add(() => changed.release())
		const fixture = render(
			'<div><div data-vn-autocomplete><div class="dropdown-menu d-block position-static"><div role="option" class="dropdown-item" aria-selected="true">Gdańsk</div></div><div role="option" aria-selected="true">Oslo</div></div><div data-vn-palette><div class="list-group"><div role="option" class="list-group-item" aria-selected="true">Files</div></div></div><div data-vn-combobox><div class="dropdown-menu d-block position-static"><div role="option" class="dropdown-item" aria-selected="true">Kiel</div></div></div></div>',
		)
		teardown.add(() => fixture.remove())
		const options = Array.from(fixture.querySelectorAll<HTMLElement>('[aria-selected="true"]'))
		expect(options).toHaveLength(4)
		await stageMedia({ forced: true })
		for (const option of options)
			expect(parseColor(readStyle(option, 'background-color'))).not.toEqual(
				parseCSSColor('Highlight'),
			)
		changed.release()
		const correct = adoptSheet(styles)
		teardown.add(() => correct.release())
		for (const option of options) {
			expect(parseColor(readStyle(option, 'background-color'))).toEqual(parseCSSColor('Highlight'))
			expect(parseColor(readStyle(option, 'color'))).toEqual(parseCSSColor('HighlightText'))
		}
	})

	it("places the combobox chosen check inside a list-group option using list-group padding and keeps an active dropdown option's border transparent", () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			'<div><div data-vn-combobox><div class="list-group"><div role="option" class="list-group-item" data-vn-chosen>Gdynia</div></div></div><div data-vn-autocomplete><div class="dropdown-menu d-block position-static"><div role="option" class="dropdown-item" aria-selected="true">Gdańsk</div></div></div></div>',
		)
		teardown.add(() => fixture.remove())
		const chosen = requireValue(fixture.querySelector('[data-vn-chosen]'))
		const active = requireValue(fixture.querySelector('[aria-selected="true"]'))
		const check = getComputedStyle(chosen, '::after')
		const pad = Number.parseFloat(readStyle(chosen, 'padding-inline-end'))
		const inset = Number.parseFloat(check.insetInlineEnd)
		const size = Number.parseFloat(check.inlineSize)
		expect(inset).toBe(Number.parseFloat(readStyle(chosen, 'padding-inline-start')))
		expect(pad).toBeGreaterThan(inset + size)
		expect(readStyle(active, 'border-top-color')).toBe('rgba(0, 0, 0, 0)')
	})

	it('draws the check mark as listbox.md rules for each role, checked state, and svg', () => {
		const matrix = filterMatrixRows(
			parseMatrix('listbox', listboxMatrix),
			(row) => row.section === 'Check mark',
		)
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const cases = buildMatrixSubjects({
			role: ['menuitemcheckbox', 'menuitemradio', 'menuitem', 'option'],
			checked: ['on', 'off', 'absent'],
			svg: [true, false],
		}).map((subject): MatrixCase => {
			const [home, item] =
				subject.role === 'option'
					? ['data-vn-palette', 'list-group-item']
					: ['class="dropdown-menu d-block position-static"', 'dropdown-item']
			const state =
				subject.checked === 'absent' ? '' : ` aria-checked="${subject.checked === 'on'}"`
			const icon =
				subject.svg === true ? '<svg width="16" height="16" aria-hidden="true"></svg>' : ''
			const fixture = render(
				`<div ${home}><div class="${item}" role="${subject.role}"${state}>${icon}Berth</div><div class="${item}">Pier</div></div>`,
			)
			teardown.add(() => fixture.remove())
			const [element, plain] = fixture.querySelectorAll(`.${item}`)
			const mark = getComputedStyle(requireValue(element), '::before')
			return {
				subject,
				observed: {
					glyph: mark.content === 'none' ? 'absent' : mark.visibility,
					gutter:
						readStyle(requireValue(element), 'padding-inline-start') ===
						readStyle(requireValue(plain), 'padding-inline-start')
							? 'bootstrap'
							: 'reserved',
				},
			}
		})
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
		expect(
			scanMatrixCases(replaceMatrixOutcome(matrix, 'listbox-143', 'glyph', 'hidden'), cases),
		).toHaveLength(1)
	})

	it('paints a start check mark for menuitemcheckbox, menuitemradio, and checked options, aligns unchecked siblings, leaves plain and svg items alone, mirrors in RTL, and stays visible under forced colors', async () => {
		teardown.add(() => releaseMedia())
		for (const text of [bootstrap, styles, partial]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			'<div class="dropdown-menu d-block position-static" role="menu">' +
				'<button type="button" class="dropdown-item" role="menuitemcheckbox" aria-checked="true" data-case="cb-on">Wrap</button>' +
				'<button type="button" class="dropdown-item" role="menuitemcheckbox" aria-checked="false" data-case="cb-off">Numbers</button>' +
				'<button type="button" class="dropdown-item" role="menuitemradio" aria-checked="true" data-case="rd-on">Light</button>' +
				'<button type="button" class="dropdown-item" role="menuitemradio" aria-checked="false" data-case="rd-off">Dark</button>' +
				'<button type="button" class="dropdown-item" role="menuitem" data-case="plain-menu">Print</button>' +
				'<button type="button" class="dropdown-item" role="menuitemcheckbox" aria-checked="true" data-case="svg-menu"><svg width="16" height="16" aria-hidden="true"></svg>Own icon</button>' +
				'<button type="button" class="dropdown-item" role="menuitemcheckbox" aria-checked="true" disabled data-case="disabled-menu">Locked</button>' +
				'</div>' +
				'<div data-vn-palette><div class="list-group" role="listbox">' +
				'<div class="list-group-item" role="option" aria-checked="true" data-case="opt-on">Grid</div>' +
				'<div class="list-group-item" role="option" aria-checked="false" data-case="opt-off">List</div>' +
				'<div class="list-group-item" role="option" aria-checked="true" aria-selected="true" data-case="opt-active">Active</div>' +
				'<div class="list-group-item" role="option" data-case="opt-plain">Plain</div>' +
				'<div class="list-group-item" role="option" aria-checked="true" data-case="opt-svg"><svg width="16" height="16" aria-hidden="true"></svg>Own</div>' +
				'</div></div>' +
				'<div dir="rtl" class="dropdown-menu d-block position-static" role="menu">' +
				'<button type="button" class="dropdown-item" role="menuitemcheckbox" aria-checked="true" data-case="rtl-on">RTL</button>' +
				'</div>',
		)
		teardown.add(() => fixture.remove())
		const items = Object.fromEntries(
			Array.from(fixture.querySelectorAll<HTMLElement>('[data-case]'), (element) => [
				requireValue(element.dataset.case),
				element,
			]),
		)
		const plainMenuPad = Number.parseFloat(
			readStyle(requireValue(items['plain-menu']), 'padding-inline-start'),
		)
		const plainOptPad = Number.parseFloat(
			readStyle(requireValue(items['opt-plain']), 'padding-inline-start'),
		)
		// Checked items show the check2 mask glyph in currentcolor and reserve start space.
		for (const key of ['cb-on', 'rd-on', 'opt-on', 'opt-active', 'rtl-on'] as const) {
			const item = requireValue(items[key])
			const mark = getComputedStyle(item, '::before')
			expect([
				key,
				mark.content,
				mark.visibility,
				mark.position,
				mark.maskImage.startsWith('url("data:image/svg'),
			]).toEqual([key, '""', 'visible', 'absolute', true])
			expect(mark.backgroundColor).toBe(readStyle(item, 'color'))
			expect(Number.parseFloat(readStyle(item, 'padding-inline-start'))).toBeGreaterThan(
				Number.parseFloat(mark.insetInlineStart) + Number.parseFloat(mark.inlineSize),
			)
		}
		// Unchecked checkable siblings hide the mark while holding the same start padding.
		for (const [off, on] of [
			['cb-off', 'cb-on'],
			['rd-off', 'rd-on'],
			['opt-off', 'opt-on'],
		] as const) {
			const offItem = requireValue(items[off])
			const onItem = requireValue(items[on])
			const mark = getComputedStyle(offItem, '::before')
			expect([off, mark.content, mark.visibility]).toEqual([off, '""', 'hidden'])
			expect(readStyle(offItem, 'padding-inline-start')).toBe(
				readStyle(onItem, 'padding-inline-start'),
			)
		}
		// Plain items and items carrying an application svg take no check mark and no extra padding.
		for (const [key, baseline] of [
			['plain-menu', plainMenuPad],
			['svg-menu', plainMenuPad],
			['opt-plain', plainOptPad],
			['opt-svg', plainOptPad],
		] as const) {
			const item = requireValue(items[key])
			expect([key, getComputedStyle(item, '::before').content]).toEqual([key, 'none'])
			expect([key, Number.parseFloat(readStyle(item, 'padding-inline-start'))]).toEqual([
				key,
				baseline,
			])
		}
		// RTL places the check at the right edge matching LTR's left edge.
		expect(getComputedStyle(requireValue(items['rtl-on']), '::before').right).toBe(
			getComputedStyle(requireValue(items['cb-on']), '::before').left,
		)
		// Forced colors keep the check visible in CanvasText, HighlightText, and GrayText.
		await stageMedia({ forced: true })
		for (const [key, ink] of [
			['cb-on', 'CanvasText'],
			['opt-active', 'HighlightText'],
			['disabled-menu', 'GrayText'],
		] as const) {
			const mark = getComputedStyle(requireValue(items[key]), '::before')
			expect([key, mark.forcedColorAdjust, parseColor(mark.backgroundColor)]).toEqual([
				key,
				'none',
				parseCSSColor(ink),
			])
		}
	})

	it('keeps the active fill and Highlight paint on an engine option that carries both aria-checked and aria-selected, in light and dark', async () => {
		teardown.add(() => releaseMedia())
		for (const text of [bootstrap, styles, themes, onehalf]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const hosts = ['data-vn-autocomplete', 'data-vn-combobox', 'data-vn-palette', 'data-vn-tagger']
		const fixture = render(
			`<section>${hosts
				.map(
					(host) =>
						`<div ${host}><div class="list-group" role="listbox"><div role="option" class="list-group-item" aria-checked="true" aria-selected="true" data-engine="${host}">Grid</div></div></div>`,
				)
				.join('')}</section>`,
		)
		teardown.add(() => fixture.remove())
		const surface = requireValue(fixture.firstElementChild)
		const options = Array.from(fixture.querySelectorAll<HTMLElement>('[data-engine]'))
		for (const pack of ['default', 'onehalf']) {
			surface.setAttribute('data-vn-theme', pack)
			for (const mode of ['light', 'dark']) {
				surface.setAttribute('data-bs-theme', mode)
				for (const option of options) {
					expect(
						matchesColor(
							readStyle(option, 'background-color'),
							readToken(option, '--bs-list-group-active-bg'),
						),
						`${pack} ${mode} ${option.dataset.engine}`,
					).toBe(true)
					expect(
						matchesColor(
							readStyle(option, 'color'),
							readToken(option, '--bs-list-group-active-color'),
						),
						`${pack} ${mode} ${option.dataset.engine} ink`,
					).toBe(true)
				}
			}
		}
		await stageMedia({ forced: true })
		const highlight = parseCSSColor('Highlight')
		const highlightText = parseCSSColor('HighlightText')
		for (const option of options) {
			expect(parseColor(readStyle(option, 'background-color'))).toStrictEqual(highlight)
			expect(parseColor(readStyle(option, 'color'))).toStrictEqual(highlightText)
		}
	})
})

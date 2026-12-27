import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import themes from '../../../../dist/src/styles/themes/index.css?raw'
import onehalf from '../../../../dist/src/onehalf/index.css?raw'
import partial from '../../../../src/styles/composables/_listbox.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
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
					readStyle(requireValue(outside), 'background-color'),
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
					'rgba(0, 0, 0, 0)',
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
					true,
					false,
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
			'<div><div data-vn-autocomplete><div class="dropdown-menu d-block position-static"><div role="option" class="dropdown-item" aria-selected="true">Gdańsk</div></div></div><div data-vn-palette><div class="list-group"><div role="option" class="list-group-item" aria-selected="true">Files</div></div></div><div data-vn-combobox><div class="dropdown-menu d-block position-static"><div role="option" class="dropdown-item" aria-selected="true">Kiel</div></div></div></div>',
		)
		teardown.add(() => fixture.remove())
		const options = Array.from(fixture.querySelectorAll<HTMLElement>('[aria-selected="true"]'))
		expect(options).toHaveLength(3)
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
})

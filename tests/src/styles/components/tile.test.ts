import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import onehalf from '../../../../dist/src/onehalf/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import themes from '../../../../dist/src/styles/themes/index.css?raw'
import partial from '../../../../src/styles/components/_tile.scss?inline'
import tileMatrix from '../../../fixtures/matrices/tile.md?raw'
import type { MatrixCase } from '@orkestrel/test'
import {
	buildMatrixSubjects,
	createTeardown,
	filterMatrixRows,
	parseMatrix,
	replaceMatrixOutcome,
	requireValue,
	scanMatrixCases,
	waitForCondition,
} from '@orkestrel/test'
import {
	adoptSheet,
	matchesColor,
	pressKeys,
	readStyle,
	readToken,
	releaseMedia,
	render,
	sendProtocol,
	stageMedia,
} from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { userEvent } from 'vitest/browser'
import {
	CONTRAST_LOOKS,
	readPaintedContrast,
	renderContrastLook,
	waitForPaint,
} from '../../../setupBrowser.js'
import { readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()
const CONTROLS = ['radio', 'checkbox'] as const
const STRUCTURE_MARKUP = [
	'<form class="vstack gap-2">',
	...CONTROLS.flatMap((type) => [
		`<input type="${type}" class="btn-check" name="after-${type}" id="after-${type}-off" autocomplete="off">`,
		`<label class="btn btn-body text-start tile" for="after-${type}-off" data-tile="after-${type}-off"><span>Unchecked ${type}</span></label>`,
		`<input type="${type}" class="btn-check" name="after-${type}" id="after-${type}-on" autocomplete="off" checked>`,
		`<label class="btn btn-body text-start tile" for="after-${type}-on" data-tile="after-${type}-on"><span>Checked ${type}</span></label>`,
		`<input type="${type}" class="btn-check" name="after-${type}-dis" id="after-${type}-dis" autocomplete="off" checked disabled>`,
		`<label class="btn btn-body text-start tile" for="after-${type}-dis" data-tile="after-${type}-dis"><span>Disabled ${type}</span></label>`,
		`<label class="card tile d-flex flex-row align-items-start gap-2 px-3 py-2" data-tile="around-${type}-off"><input class="form-check-input flex-shrink-0 mt-1" type="${type}" name="around-${type}"><span>Card off ${type}</span></label>`,
		`<label class="card tile d-flex flex-row align-items-start gap-2 px-3 py-2" data-tile="around-${type}-on"><input class="form-check-input flex-shrink-0 mt-1" type="${type}" name="around-${type}" checked><span>Card on ${type}</span></label>`,
		`<label class="card tile d-flex flex-row align-items-start gap-2 px-3 py-2" data-tile="around-${type}-dis"><input class="form-check-input flex-shrink-0 mt-1" type="${type}" name="around-${type}-dis" checked disabled><span>Card disabled ${type}</span></label>`,
	]),
	'</form>',
].join('')
const FLEX_MARKUP = [
	'<div class="vstack gap-2">',
	'<input type="checkbox" class="btn-check" id="tile-inline">',
	'<label class="btn btn-body tile" for="tile-inline" data-tile="inline"><span data-words>Inline label</span></label>',
	'<input type="checkbox" class="btn-check" id="tile-flex">',
	'<label class="btn btn-body text-start d-flex align-items-start gap-2 tile" for="tile-flex" data-tile="flex"><span class="min-w-0" data-words><span class="d-block fw-semibold">Dry van</span><span class="d-block small">Boxed goods, up to 26 pallets.</span></span></label>',
	'</div>',
].join('')
const SCOPE_MARKUP = [
	'<div class="vstack gap-2">',
	'<input type="checkbox" class="btn-check" id="scope-body-off"><label class="btn btn-body tile" for="scope-body-off" data-tile="body-off">Body off</label>',
	'<input type="checkbox" class="btn-check" id="scope-body-on" checked><label class="btn btn-body tile" for="scope-body-on" data-tile="body-on">Body on</label>',
	'<input type="checkbox" class="btn-check" id="scope-body-dis" checked disabled><label class="btn btn-body tile" for="scope-body-dis" data-tile="body-dis">Body disabled</label>',
	'<input type="checkbox" class="btn-check" id="scope-outline-off"><label class="btn btn-outline-primary tile" for="scope-outline-off" data-tile="outline-off">Outline off</label>',
	'<input type="checkbox" class="btn-check" id="scope-outline-on" checked><label class="btn btn-outline-primary tile" for="scope-outline-on" data-tile="outline-on">Outline on</label>',
	'<input type="checkbox" class="btn-check" id="scope-outline-dis" checked disabled><label class="btn btn-outline-primary tile" for="scope-outline-dis" data-tile="outline-dis">Outline disabled</label>',
	'<label class="card tile px-3 py-2" data-tile="card-off"><input class="form-check-input" type="checkbox">Card off</label>',
	'<label class="card tile px-3 py-2" data-tile="card-on"><input class="form-check-input" type="checkbox" checked>Card on</label>',
	'<label class="card tile px-3 py-2" data-tile="card-dis"><input class="form-check-input" type="checkbox" checked disabled>Card disabled</label>',
	'</div>',
].join('')

// The colors that tile.md names, each on a part that forced colors leave as written.
const TILE_COLORS = Object.entries({
	subtle: 'var(--bs-primary-bg-subtle)',
	primary: 'var(--bs-primary)',
	lifted: 'var(--bs-secondary-color)',
	paper: 'var(--bs-body-bg)',
	danger: 'var(--bs-form-invalid-border-color)',
	highlight: 'Highlight',
})
	.map(
		([name, color]) =>
			`<i data-color="${name}" style="color: ${color}; forced-color-adjust: none"></i>`,
	)
	.join('')

describe('tile component', () => {
	afterEach(async () => {
		await releaseMedia()
		teardown.destroy()
	})

	it('names tile beside level and writes the tile partial in one components block, beside a planted bootstrap control', () => {
		expect(CLASS_NAMES.veneer.modifiers.tile).toBe('tile')
		const control = partial.replace('@layer components', '@layer bootstrap')
		expect(control).not.toBe(partial)
		const readings = [partial, control].map((text) => {
			const adopted = adoptSheet(text)
			try {
				return {
					blocks: readAtPlacement(adopted.sheet),
					layers: [...new Set(readPlacement(adopted.sheet).map(({ layer }) => layer))],
				}
			} finally {
				adopted.release()
			}
		})
		expect(readings).toEqual(
			['components', 'bootstrap'].map((name) => ({
				blocks: [{ keyword: '@layer', name, layer: undefined }],
				layers: [name],
			})),
		)
	})

	it('writes the validation border on a refused tile of both structures, by the class and by the browser, on a page and in a scope for fields', async () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			['plain', 'contrast-field']
				.flatMap((scope) =>
					[
						['class', '', 'is-invalid'],
						['validated', 'was-validated', ''],
						['absent', '', ''],
					].map(([refusal = '', form = '', mark = '']) =>
						[
							`<div class="${scope}"><form class="${form}">`,
							`<input type="radio" class="btn-check ${mark}" id="${scope}-${refusal}" name="after" required>`,
							`<label class="btn btn-body tile" for="${scope}-${refusal}" data-refusal="${scope} ${refusal} after">Baltic</label>`,
							`<label class="card tile px-3 py-2" data-refusal="${scope} ${refusal} around"><input class="form-check-input ${mark}" type="radio" name="around" required>Rhine</label>`,
							'</form></div>',
						].join(''),
					),
				)
				.join(''),
		)
		teardown.add(() => fixture.remove())
		await waitForPaint()
		const read = Array.from(fixture.querySelectorAll<HTMLElement>('[data-refusal]'), (tile) => [
			tile.dataset.refusal,
			matchesColor(
				readStyle(tile, 'border-top-color'),
				readToken(tile, '--bs-form-invalid-border-color'),
			),
		])
		expect(read).toHaveLength(12)
		expect(read.filter(([, marked]) => marked).map(([name]) => name)).toEqual(
			['plain', 'contrast-field'].flatMap((scope) =>
				['class', 'validated'].flatMap((refusal) =>
					['after', 'around'].map((structure) => `${scope} ${refusal} ${structure}`),
				),
			),
		)
	})

	it('dashes the edge of a refused tile of both structures under forced colors, by the class and by the browser, in the box of the accepted twin, and leaves it solid without them', async () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			[
				['', 'is-invalid'],
				['was-validated', ''],
				['', ''],
			]
				.map(
					([form = '', mark = '']) =>
						`<form class="${form}"><input type="checkbox" class="btn-check ${mark}" required><label class="btn btn-body tile">Baltic</label><label class="card tile px-3 py-2"><input class="form-check-input ${mark}" type="checkbox" required>Baltic</label></form>`,
				)
				.join(''),
		)
		teardown.add(() => fixture.remove())
		const readings = []
		for (const forced of [false, true]) {
			await stageMedia({ forced })
			await waitForPaint()
			readings.push(
				Array.from(fixture.querySelectorAll<HTMLElement>('.tile'), (tile) => {
					const { width, height } = tile.getBoundingClientRect()
					return { style: readStyle(tile, 'border-style'), width, height }
				}),
			)
		}
		const [plain, forced] = readings.map((tiles) => tiles.map(({ style }) => style))
		expect(plain).toEqual(['solid', 'solid', 'solid', 'solid', 'solid', 'solid'])
		expect(forced).toEqual(['dashed', 'dashed', 'dashed', 'dashed', 'solid', 'solid'])
		const boxes = readings.map((tiles) => tiles.map(({ width, height }) => [width, height]))
		expect(boxes[1]).toEqual(boxes[0])
		expect(boxes[1]?.slice(0, 2)).toEqual(boxes[1]?.slice(4))
	})

	it.each(CONTRAST_LOOKS)(
		'paints checked tiles of both structures over hover, keeps words at 4.5:1, and beats the btn-body emphasis edge in $name',
		async (look) => {
			for (const text of [bootstrap, styles, themes, onehalf]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const fixture = renderContrastLook(look, '', STRUCTURE_MARKUP)
			teardown.add(() => fixture.remove())
			const surface = requireValue(fixture.querySelector('[data-surface="body"]'))
			await waitForPaint()

			for (const type of CONTROLS) {
				const afterOff = requireValue(
					surface.querySelector<HTMLElement>(`[data-tile="after-${type}-off"]`),
				)
				const afterOn = requireValue(
					surface.querySelector<HTMLElement>(`[data-tile="after-${type}-on"]`),
				)
				const afterDis = requireValue(
					surface.querySelector<HTMLElement>(`[data-tile="after-${type}-dis"]`),
				)
				const aroundOff = requireValue(
					surface.querySelector<HTMLElement>(`[data-tile="around-${type}-off"]`),
				)
				const aroundOn = requireValue(
					surface.querySelector<HTMLElement>(`[data-tile="around-${type}-on"]`),
				)
				const aroundDis = requireValue(
					surface.querySelector<HTMLElement>(`[data-tile="around-${type}-dis"]`),
				)
				const subtle = readToken(afterOn, '--bs-primary-bg-subtle')
				const primary = readToken(afterOn, '--bs-primary')
				const emphasis = readToken(afterOn, '--bs-emphasis-color')

				expect(matchesColor(readStyle(afterOff, 'background-color'), subtle)).toBe(false)
				expect(readStyle(afterOff, 'visibility', '::before')).toBe('hidden')
				expect(matchesColor(readStyle(afterOn, 'background-color'), subtle)).toBe(true)
				expect(matchesColor(readStyle(afterOn, 'border-top-color'), primary)).toBe(true)
				expect(matchesColor(readStyle(afterOn, 'border-top-color'), emphasis)).toBe(false)
				expect(readStyle(afterOn, 'visibility', '::before')).toBe('visible')
				expect(readStyle(afterOn, 'mask-image', '::before')).toContain('svg')
				expect(
					readPaintedContrast(requireValue(afterOn.querySelector('span'))),
				).toBeGreaterThanOrEqual(4.5)

				// Checked tile holds its subtle fill and primary border under the pointer.
				await userEvent.hover(afterOn)
				await waitForPaint()
				expect(matchesColor(readStyle(afterOn, 'background-color'), subtle)).toBe(true)
				expect(matchesColor(readStyle(afterOn, 'border-top-color'), primary)).toBe(true)
				await userEvent.unhover(afterOn)

				// Checked disabled button tile keeps the subtle fill, primary border, and Bootstrap opacity.
				expect(matchesColor(readStyle(afterDis, 'background-color'), subtle)).toBe(true)
				expect(matchesColor(readStyle(afterDis, 'border-top-color'), primary)).toBe(true)
				expect(Number(readStyle(afterDis, 'opacity'))).toBeCloseTo(0.65, 2)
				expect(readStyle(afterDis, 'visibility', '::before')).toBe('visible')

				// Card tile around visible control paints subtle fill and primary border with no drawn check.
				expect(matchesColor(readStyle(aroundOff, 'background-color'), subtle)).toBe(false)
				expect(readStyle(aroundOff, 'content', '::before')).toBe('none')
				expect(matchesColor(readStyle(aroundOn, 'background-color'), subtle)).toBe(true)
				expect(matchesColor(readStyle(aroundOn, 'border-top-color'), primary)).toBe(true)
				expect(readStyle(aroundOn, 'content', '::before')).toBe('none')
				expect(
					readPaintedContrast(requireValue(aroundOn.querySelector('span'))),
				).toBeGreaterThanOrEqual(4.5)
				expect(matchesColor(readStyle(aroundDis, 'background-color'), subtle)).toBe(true)
				expect(matchesColor(readStyle(aroundDis, 'border-top-color'), primary)).toBe(true)
			}

			// Keyboard focus rings the checked button tile label.
			const start = requireValue(fixture.querySelector<HTMLElement>('[data-start]'))
			const radioOn = requireValue(surface.querySelector<HTMLInputElement>('#after-radio-on'))
			const labelOn = requireValue(
				surface.querySelector<HTMLElement>('[data-tile="after-radio-on"]'),
			)
			start.focus()
			await pressKeys('{Tab}')
			radioOn.focus()
			await waitForPaint()
			expect(radioOn.matches(':focus-visible')).toBe(true)
			expect(readStyle(labelOn, 'box-shadow')).not.toBe('none')
		},
	)

	it('keeps words still when the drawn check appears, never doubles an authored flex gap, and mirrors in right-to-left text', async () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const ltr = render(`<div class="bg-body text-body p-3" dir="ltr">${FLEX_MARKUP}</div>`)
		const rtl = render(
			`<div class="bg-body text-body p-3" dir="rtl">${FLEX_MARKUP.replaceAll('tile-', 'rtl-tile-')}</div>`,
		)
		teardown.add(() => ltr.remove())
		teardown.add(() => rtl.remove())
		await waitForPaint()

		for (const host of [ltr, rtl]) {
			for (const name of ['inline', 'flex'] as const) {
				const tile = requireValue(host.querySelector<HTMLElement>(`[data-tile="${name}"]`))
				const input = requireValue(document.getElementById(requireValue(tile.getAttribute('for'))))
				const words = requireValue(tile.querySelector<HTMLElement>('[data-words]'))
				const before = words.getBoundingClientRect()
				expect(readStyle(tile, 'visibility', '::before')).toBe('hidden')
				expect(readStyle(tile, 'margin-inline-end', '::before')).toBe('0px')
				input.click()
				await waitForPaint()
				const after = words.getBoundingClientRect()
				expect(readStyle(tile, 'visibility', '::before')).toBe('visible')
				expect([after.top, after.left, after.width, after.height]).toEqual([
					before.top,
					before.left,
					before.width,
					before.height,
				])
			}
		}

		// Flex label with gap-2 keeps one 8 px gap between check and words, never doubled.
		const ltrFlex = requireValue(ltr.querySelector<HTMLElement>('[data-tile="flex"]'))
		const ltrWords = requireValue(ltrFlex.querySelector<HTMLElement>('[data-words]'))
		const ltrPad = Number.parseFloat(readStyle(ltrFlex, 'padding-left'))
		const ltrBorder = Number.parseFloat(readStyle(ltrFlex, 'border-left-width'))
		const ltrCheck = Number.parseFloat(readStyle(ltrFlex, 'width', '::before'))
		const ltrGap =
			ltrWords.getBoundingClientRect().left -
			ltrFlex.getBoundingClientRect().left -
			ltrBorder -
			ltrPad -
			ltrCheck
		expect(ltrGap).toBeCloseTo(8, 0)

		// In RTL, the drawn check sits on the right (inline-start) edge with the same single 8 px gap.
		const rtlFlex = requireValue(rtl.querySelector<HTMLElement>('[data-tile="flex"]'))
		const rtlWords = requireValue(rtlFlex.querySelector<HTMLElement>('[data-words]'))
		const rtlPad = Number.parseFloat(readStyle(rtlFlex, 'padding-right'))
		const rtlBorder = Number.parseFloat(readStyle(rtlFlex, 'border-right-width'))
		const rtlCheck = Number.parseFloat(readStyle(rtlFlex, 'width', '::before'))
		const rtlGap =
			rtlFlex.getBoundingClientRect().right -
			rtlWords.getBoundingClientRect().right -
			rtlBorder -
			rtlPad -
			rtlCheck
		expect(rtlGap).toBeCloseTo(8, 0)
	})

	it(
		'paints a tile as tile.md rules for each control, structure, phase, mode, contrast scope, and forced colors',
		{ timeout: 60_000 },
		async () => {
			const matrix = parseMatrix('tile', tileMatrix)
			for (const text of [bootstrap, styles]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			teardown.add(async () => {
				await sendProtocol('Emulation.setEmulatedMedia', { features: [] })
			})
			const phases = ['unchecked', 'checked', 'checked-disabled']
			const paints: MatrixCase[] = []
			const scopes: MatrixCase[] = []
			for (const [contrast, forced] of [
				['plain', 'off'],
				['plain', 'active'],
				['field', 'off'],
				['outline', 'off'],
				['disabled', 'off'],
				['more', 'off'],
			] as const) {
				await stageMedia({ motion: false, forced: forced === 'active' })
				await sendProtocol('Emulation.setEmulatedMedia', {
					features: [
						{ name: 'prefers-reduced-motion', value: 'reduce' },
						{ name: 'forced-colors', value: forced === 'active' ? 'active' : 'none' },
						{ name: 'prefers-contrast', value: contrast === 'more' ? 'more' : 'no-preference' },
					],
				})
				await waitForCondition(
					'the page reads the contrast preference',
					() => matchMedia('(prefers-contrast: more)').matches === (contrast === 'more'),
				)
				const axes = {
					control: CONTROLS,
					phase: contrast === 'plain' ? [...phases, 'hover', 'focus-visible', 'disabled'] : phases,
					mode: ['light', 'dark'],
					contrast: [contrast],
					forced: [forced],
				}
				for (const subject of [
					...buildMatrixSubjects({ ...axes, structure: ['after'], variant: ['btn-body'] }),
					...buildMatrixSubjects({ ...axes, structure: ['around'], variant: ['card'] }),
					...buildMatrixSubjects({
						...axes,
						phase: forced === 'off' ? phases : [],
						structure: ['after'],
						variant: ['btn-outline'],
					}),
				]) {
					const rest = ['unchecked', 'disabled'].includes(String(subject.phase))
					const [state, plain] = [
						`${rest ? '' : ' checked'}${String(subject.phase).endsWith('disabled') ? ' disabled' : ''}`,
						'',
					].map((value, index) =>
						subject.structure === 'after'
							? `<input type="${subject.control}" class="btn-check" id="ruled-${index}"${value}><label class="btn ${subject.variant === 'btn-body' ? 'btn-body' : 'btn-outline-secondary'} tile" for="ruled-${index}" data-tile><span>Load</span></label>`
							: `<label class="card tile px-3 py-2" data-tile><input type="${subject.control}" class="form-check-input"${value}><span>Load</span></label>`,
					)
					const fixture = render(
						`<div data-bs-theme="${subject.mode}" class="bg-body text-body p-3"><button type="button">Start</button><div${contrast === 'plain' || contrast === 'more' ? '' : ` class="contrast-${contrast}"`}>${state}</div><div class="contrast-none">${requireValue(plain).replace(' tile"', '"')}${requireValue(plain)}</div>${TILE_COLORS}</div>`,
					)
					const [tile, bare, twin] = fixture.querySelectorAll<HTMLElement>('[data-tile]')
					requireValue(fixture.querySelector('button')).focus()
					await (subject.phase === 'hover'
						? userEvent.hover(requireValue(tile))
						: subject.phase === 'focus-visible'
							? pressKeys('{Tab}')
							: waitForPaint())
					const label = requireValue(tile)
					expect([
						label.matches(':hover'),
						requireValue(fixture.querySelector('input')).matches(':focus-visible'),
					]).toStrictEqual([subject.phase === 'hover', subject.phase === 'focus-visible'])
					const colors = Object.fromEntries(
						Array.from(fixture.querySelectorAll<HTMLElement>('[data-color]'), (color) => [
							requireValue(color.dataset.color),
							readStyle(color, 'color'),
						]),
					)
					const fill = readStyle(label, 'background-color')
					const edge = readStyle(label, 'border-top-color')
					const ink = readStyle(label, 'color')
					const drawn = getComputedStyle(label, '::before')
					const observed = {
						fill:
							fill === colors.subtle
								? 'subtle'
								: fill === colors.highlight
									? 'highlight'
									: forced === 'active'
										? 'system'
										: fill === readStyle(requireValue(bare), 'background-color')
											? 'rest'
											: ink === colors.paper
												? 'inverted'
												: fill,
						edge:
							edge === fill && edge !== colors.highlight && ink === colors.paper
								? 'inverted'
								: edge === readStyle(requireValue(bare), 'border-top-color')
									? 'rest'
									: // An outline tile lifts its edge to the ink of its words.
										(['primary', 'lifted', 'highlight'].find((name) => colors[name] === edge) ??
										(edge === ink ? 'lifted' : edge)),
					}
					const words = [label, requireValue(twin)].map(
						(part) =>
							requireValue(part.querySelector('span')).getBoundingClientRect().left -
							part.getBoundingClientRect().left,
					)
					paints.push({
						subject,
						observed: {
							...observed,
							check:
								drawn.content === 'none'
									? 'absent'
									: drawn.visibility === 'visible' && drawn.forcedColorAdjust === 'none'
										? 'forced'
										: drawn.visibility,
							shift: words[0] === words[1] ? 'zero' : requireValue(words[0]),
						},
					})
					scopes.push({ subject, observed })
					await (subject.phase === 'hover' ? userEvent.unhover(label) : Promise.resolve())
					fixture.remove()
				}
			}
			for (const [section, cases, planted, key] of [
				[
					'Paint and check',
					paints.filter(
						({ subject }) => subject.contrast === 'plain' && subject.variant !== 'btn-outline',
					),
					'tile-2',
					'check',
				],
				[
					'Contrast scopes',
					scopes.filter(
						({ subject }) => subject.contrast !== 'plain' || subject.variant === 'btn-outline',
					),
					'tile-19',
					'fill',
				],
			] as const) {
				const rows = filterMatrixRows(matrix, (row) => row.section === section)
				expect(scanMatrixCases(rows, cases)).toStrictEqual([])
				expect(
					scanMatrixCases(replaceMatrixOutcome(rows, planted, key, 'highlight'), cases),
				).not.toHaveLength(0)
			}
		},
	)

	it('places the check of a tile, and writes the edge of a refused one, as tile.md rules for each structure, layout, direction, scope, and refusal', async () => {
		const matrix = parseMatrix('tile', tileMatrix)
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		await stageMedia({ motion: false })
		const places = buildMatrixSubjects({
			structure: ['after', 'around'],
			layout: ['inline', 'flex-gap'],
			dir: ['ltr', 'rtl'],
		}).map((subject): MatrixCase => {
			const flow = subject.layout === 'inline' ? '' : 'd-flex align-items-start gap-2 '
			const [checked, rest] = [' checked', ''].map((state, index) => {
				const fixture = render(
					`<div dir="${subject.dir}">${
						subject.structure === 'after'
							? `<input type="checkbox" class="btn-check" id="placed-${index}"${state}><label class="btn btn-body ${flow}tile" for="placed-${index}" data-tile><span>Load</span></label>`
							: `<label class="card ${flow}tile px-3 py-2" data-tile><input type="checkbox" class="form-check-input"${state}><span>Load</span></label>`
					}</div>`,
				)
				teardown.add(() => fixture.remove())
				const tile = requireValue(fixture.querySelector<HTMLElement>('[data-tile]'))
				const box = tile.getBoundingClientRect()
				const words = requireValue(tile.querySelector('span')).getBoundingClientRect()
				const drawn = getComputedStyle(tile, '::before')
				const edge = ['padding-inline-start', 'border-inline-start-width'].map((property) =>
					Number.parseFloat(readStyle(tile, property)),
				)
				return {
					drawn: drawn.content !== 'none',
					// The part of the line between the start edge of the content and the words.
					lead:
						(subject.dir === 'ltr' ? words.left - box.left : box.right - words.right) -
						edge.reduce((sum, size) => sum + size, 0),
					mark: Number.parseFloat(drawn.inlineSize),
					gap: Number.parseFloat(readStyle(tile, 'column-gap')),
				}
			})
			const { drawn, lead, mark, gap } = requireValue(checked)
			return {
				subject,
				observed: {
					gap: !drawn ? 'control' : Math.abs(lead - mark - gap) < 1 ? 'single' : lead,
					side: !drawn ? 'control' : lead > mark ? 'start' : 'end',
					shift: lead === requireValue(rest).lead ? 'zero' : lead,
				},
			}
		})
		const marks = buildMatrixSubjects({
			structure: ['after', 'around'],
			contrast: ['plain', 'field'],
			refusal: ['class', 'validated', 'absent'],
		}).map((subject): MatrixCase => {
			const [refused, rest] = [subject.refusal, 'absent'].map((refusal, index) => {
				const name = refusal === 'class' ? ' is-invalid' : ''
				const fixture = render(
					`<form class="${subject.contrast === 'field' ? 'contrast-field ' : ''}${refusal === 'validated' ? 'was-validated' : ''}">${
						subject.structure === 'after'
							? `<input type="checkbox" class="btn-check${name}" id="refused-${index}" required><label class="btn btn-body tile" for="refused-${index}" data-tile>Load</label>`
							: `<label class="card tile px-3 py-2" data-tile><input type="checkbox" class="form-check-input${name}" required>Load</label>`
					}${TILE_COLORS}</form>`,
				)
				teardown.add(() => fixture.remove())
				return {
					edge: readStyle(requireValue(fixture.querySelector('[data-tile]')), 'border-top-color'),
					danger: readStyle(requireValue(fixture.querySelector('[data-color="danger"]')), 'color'),
				}
			})
			const { edge, danger } = requireValue(refused)
			return {
				subject,
				observed: {
					mark: edge === danger ? 'danger' : edge === requireValue(rest).edge ? 'nothing' : edge,
				},
			}
		})
		for (const [section, cases, planted, key] of [
			['Layout and direction', places, 'tile-23', 'side'],
			['Refusal', marks, 'tile-30', 'mark'],
		] as const) {
			const rows = filterMatrixRows(matrix, (row) => row.section === section)
			expect(scanMatrixCases(rows, cases)).toStrictEqual([])
			expect(
				scanMatrixCases(replaceMatrixOutcome(rows, planted, key, 'nothing'), cases),
			).not.toHaveLength(0)
		}
	})

	it('resolves contrast scopes and prefers-contrast: more against tile surfaces and borders', async () => {
		for (const text of [bootstrap, styles, themes, onehalf]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const look = requireValue(CONTRAST_LOOKS[0])
		const fieldHost = renderContrastLook(
			look,
			'contrast-field',
			SCOPE_MARKUP.replaceAll('scope-', 'field-'),
		)
		const outlineHost = renderContrastLook(
			look,
			'contrast-outline',
			SCOPE_MARKUP.replaceAll('scope-', 'outline-'),
		)
		const disabledHost = renderContrastLook(
			look,
			'contrast-disabled',
			SCOPE_MARKUP.replaceAll('scope-', 'disabled-'),
		)
		for (const host of [fieldHost, outlineHost, disabledHost]) teardown.add(() => host.remove())
		await waitForPaint()

		// contrast-field lifts unchecked btn-body border and leaves checked btn-body tile primary.
		const fieldBodyOff = requireValue(
			fieldHost.querySelector<HTMLElement>('[data-surface="body"] [data-tile="body-off"]'),
		)
		const fieldBodyOn = requireValue(
			fieldHost.querySelector<HTMLElement>('[data-surface="body"] [data-tile="body-on"]'),
		)
		const fieldCardOn = requireValue(
			fieldHost.querySelector<HTMLElement>('[data-surface="body"] [data-tile="card-on"]'),
		)
		expect(
			matchesColor(
				readStyle(fieldBodyOff, 'border-top-color'),
				readToken(fieldBodyOff, '--bs-secondary-color'),
			),
		).toBe(true)
		expect(
			matchesColor(
				readStyle(fieldBodyOn, 'border-top-color'),
				readToken(fieldBodyOn, '--bs-primary'),
			),
		).toBe(true)
		expect(
			matchesColor(
				readStyle(fieldBodyOn, 'background-color'),
				readToken(fieldBodyOn, '--bs-primary-bg-subtle'),
			),
		).toBe(true)
		expect(
			matchesColor(
				readStyle(fieldCardOn, 'border-top-color'),
				readToken(fieldCardOn, '--bs-primary'),
			),
		).toBe(true)

		// contrast-outline leaves checked btn-body tile on subtle/primary and inverts checked btn-outline-primary.
		const outlineBodyOn = requireValue(
			outlineHost.querySelector<HTMLElement>('[data-surface="body"] [data-tile="body-on"]'),
		)
		const outlineOn = requireValue(
			outlineHost.querySelector<HTMLElement>('[data-surface="body"] [data-tile="outline-on"]'),
		)
		const outlineDis = requireValue(
			outlineHost.querySelector<HTMLElement>('[data-surface="body"] [data-tile="outline-dis"]'),
		)
		expect(
			matchesColor(
				readStyle(outlineBodyOn, 'background-color'),
				readToken(outlineBodyOn, '--bs-primary-bg-subtle'),
			),
		).toBe(true)
		expect(matchesColor(readStyle(outlineOn, 'color'), readToken(outlineOn, '--bs-body-bg'))).toBe(
			true,
		)
		expect(
			matchesColor(
				readStyle(outlineDis, 'border-top-color'),
				readToken(outlineDis, '--bs-secondary-color'),
			),
		).toBe(true)

		// contrast-disabled inverts checked disabled toggles at full opacity and keeps card tiles on subtle/primary.
		const disBody = requireValue(
			disabledHost.querySelector<HTMLElement>('[data-surface="body"] [data-tile="body-dis"]'),
		)
		const disCard = requireValue(
			disabledHost.querySelector<HTMLElement>('[data-surface="body"] [data-tile="card-dis"]'),
		)
		expect(readStyle(disBody, 'opacity')).toBe('1')
		expect(
			matchesColor(
				readStyle(disBody, 'background-color'),
				readToken(disBody, '--bs-secondary-color'),
			),
		).toBe(true)
		expect(readPaintedContrast(disBody)).toBeGreaterThanOrEqual(4.5)
		expect(
			matchesColor(
				readStyle(disCard, 'background-color'),
				readToken(disCard, '--bs-primary-bg-subtle'),
			),
		).toBe(true)

		// prefers-contrast: more activates every contrast scope without an opt-in class.
		teardown.add(async () => {
			await sendProtocol('Emulation.setEmulatedMedia', { features: [] })
		})
		await sendProtocol('Emulation.setEmulatedMedia', {
			features: [{ name: 'prefers-contrast', value: 'more' }],
		})
		await waitForCondition(
			'the page reads prefers-contrast: more',
			() => matchMedia('(prefers-contrast: more)').matches,
		)
		const moreHost = renderContrastLook(look, '', SCOPE_MARKUP.replaceAll('scope-', 'more-'))
		teardown.add(() => moreHost.remove())
		await waitForPaint()
		const moreBodyOn = requireValue(
			moreHost.querySelector<HTMLElement>('[data-surface="body"] [data-tile="body-on"]'),
		)
		const moreBodyDis = requireValue(
			moreHost.querySelector<HTMLElement>('[data-surface="body"] [data-tile="body-dis"]'),
		)
		expect(
			matchesColor(
				readStyle(moreBodyOn, 'background-color'),
				readToken(moreBodyOn, '--bs-primary-bg-subtle'),
			),
		).toBe(true)
		expect(readStyle(moreBodyDis, 'opacity')).toBe('1')
	})

	it('paints checked button tiles in Highlight with an unadjusted check and outlines checked card tiles in Highlight under forced colors', async () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		await stageMedia({ forced: true })
		const fixture = render(
			[
				'<div class="p-3">',
				'<span data-probe="highlight" style="color: Highlight; background-color: HighlightText; forced-color-adjust: none"></span>',
				'<span data-probe="canvas-text" style="color: CanvasText; forced-color-adjust: none"></span>',
				'<input type="radio" class="btn-check" name="fc" id="fc-btn" checked>',
				'<label class="btn btn-body tile" for="fc-btn" data-tile="btn">Button tile</label>',
				'<input type="checkbox" class="btn-check" id="fc-bare" checked>',
				'<label class="tile" for="fc-bare" data-tile="bare">Bare tile</label>',
				'<label class="card tile px-3 py-2" data-tile="card"><input class="form-check-input" type="checkbox" checked>Card tile</label>',
				'</div>',
			].join(''),
		)
		teardown.add(() => fixture.remove())
		await waitForPaint()

		const highlight = readStyle(
			requireValue(fixture.querySelector('[data-probe="highlight"]')),
			'color',
		)
		const highlightText = readStyle(
			requireValue(fixture.querySelector('[data-probe="highlight"]')),
			'background-color',
		)
		const canvasText = readStyle(
			requireValue(fixture.querySelector('[data-probe="canvas-text"]')),
			'color',
		)
		const btnTile = requireValue(fixture.querySelector<HTMLElement>('[data-tile="btn"]'))
		const bareTile = requireValue(fixture.querySelector<HTMLElement>('[data-tile="bare"]'))
		const cardTile = requireValue(fixture.querySelector<HTMLElement>('[data-tile="card"]'))

		expect(matchesColor(readStyle(btnTile, 'background-color'), highlight)).toBe(true)
		expect(matchesColor(readStyle(btnTile, 'color'), highlightText)).toBe(true)
		expect(readStyle(btnTile, 'forced-color-adjust', '::before')).toBe('none')
		expect(matchesColor(readStyle(btnTile, 'background-color', '::before'), highlightText)).toBe(
			true,
		)
		expect(readStyle(bareTile, 'forced-color-adjust', '::before')).toBe('none')
		expect(matchesColor(readStyle(bareTile, 'background-color', '::before'), canvasText)).toBe(true)
		expect(matchesColor(readStyle(cardTile, 'border-top-color'), highlight)).toBe(true)
	})
})

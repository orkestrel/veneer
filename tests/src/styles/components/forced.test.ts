import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import partial from '../../../../src/styles/components/_forced.scss?inline'
import { createTeardown, requireValue, waitForCondition } from '@orkestrel/test'
import {
	adoptSheet,
	matchesColor,
	parseCSSColor,
	parseColor,
	readColorContrast,
	readStyle,
	releaseMedia,
	render,
	sendProtocol,
	stageMedia,
} from '@orkestrel/test/browser'
import { afterEach, describe, expect, it } from 'vitest'
import { userEvent } from 'vitest/browser'
import { readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()
// Bootstrap stays adopted in both arrangements, so the added one reads only what `./styles` layers
// over it.
const ARRANGEMENTS: ReadonlyArray<readonly [string, readonly string[]]> = [
	['alone', [bootstrap]],
	['added', [bootstrap, styles]],
]
const MODES: readonly string[] = ['light', 'dark']
// The three fills Bootstrap draws in `currentcolor`, then a placeholder whose unlayered `bg-primary`
// utility outranks the fill. The rule sits in a stretched flex row so the vertical rule has a height.
const FILLS =
	'<span class="placeholder col-4" data-fill="placeholder"></span><div class="spinner-grow" role="status" data-fill="spinner-grow"></div><div class="d-flex"><span>Pier</span><div class="vr" data-fill="vr"></div><span>Quay</span></div><span class="placeholder bg-primary col-4" data-fill="bg-primary"></span>'
// One focusable per selector the ring rule restores, in Tab order. A `btn-check` takes focus and its
// label draws the ring; `MODE` keeps each root's check id its own.
const RINGS: ReadonlyArray<readonly [string, string]> = [
	['.form-control:focus', '<input class="form-control" aria-label="Berth">'],
	[
		'.form-select:focus',
		'<select class="form-select" aria-label="Pier"><option>Pier</option></select>',
	],
	[
		'.form-check-input:focus',
		'<input type="checkbox" class="form-check-input" aria-label="Ready">',
	],
	['.form-range:focus', '<input type="range" class="form-range" aria-label="Draft">'],
	['.btn:focus-visible', '<button type="button" class="btn btn-primary">Send</button>'],
	[
		'.btn-check:focus-visible + .btn',
		'<input type="checkbox" class="btn-check" id="forced-hold-MODE" autocomplete="off"><label class="btn btn-outline-primary" for="forced-hold-MODE">Hold</label>',
	],
	['.nav-link:focus-visible', '<a class="nav-link" href="#forced">Docks</a>'],
	[
		'.navbar-toggler:focus',
		'<button type="button" class="navbar-toggler" aria-label="Menu"><span class="navbar-toggler-icon"></span></button>',
	],
	['.accordion-button:focus', '<button type="button" class="accordion-button">Manifest</button>'],
	['.page-link:focus', '<a class="page-link" href="#forced">2</a>'],
	['.btn-close:focus', '<button type="button" class="btn-close" aria-label="Close"></button>'],
	['.focus-ring:focus', '<a class="focus-ring" href="#forced">Ring</a>'],
]
// Control: a dropdown item declares no zero outline, so Bootstrap alone leaves it the browser's own
// ring and the reset floor draws it.
const CONTROLS: ReadonlyArray<readonly [string, string]> = [
	['.dropdown-item:focus', '<a class="dropdown-item" href="#forced">Kiel</a>'],
]
// Controls whose outline Bootstrap clears without drawing a shadow, which the paint partial rings
// through the `ring` mixin, inset on the carousel arrows.
const ADDED_RINGS: ReadonlyArray<readonly [string, string]> = [
	[
		'.carousel-control-prev',
		'<div class="carousel slide"><div class="carousel-inner"><div class="carousel-item active">Slide</div></div><button class="carousel-control-prev" type="button" data-ring=".carousel-control-prev"><span class="carousel-control-prev-icon" aria-hidden="true"></span><span class="visually-hidden">Previous</span></button></div>',
	],
	[
		'.carousel-control-next',
		'<div class="carousel slide"><div class="carousel-inner"><div class="carousel-item active">Slide</div></div><button class="carousel-control-next" type="button" data-ring=".carousel-control-next"><span class="carousel-control-next-icon" aria-hidden="true"></span><span class="visually-hidden">Next</span></button></div>',
	],
	[
		'.form-control-plaintext',
		'<input class="form-control-plaintext" readonly value="Kiel" aria-label="Port" data-ring=".form-control-plaintext">',
	],
]

describe('forced components', () => {
	afterEach(() => teardown.destroy())

	it('writes the forced component partial in one components block, beside a planted bootstrap control', () => {
		const control = partial.replace('@layer components', '@layer bootstrap')
		expect(control).not.toBe(partial)
		const readings = [partial, control].map((text) => {
			const adopted = adoptSheet(text)
			try {
				return {
					blocks: readAtPlacement(adopted.sheet),
					layers: [...new Set(readPlacement(adopted.sheet).map(({ layer }) => layer))],
					selectors: [...new Set(readPlacement(adopted.sheet).map(({ selector }) => selector))],
				}
			} finally {
				adopted.release()
			}
		})
		const selectors = [
			'.placeholder, .spinner-grow',
			'.vr',
			'.popover-arrow',
			'.tooltip-arrow',
			RINGS.map(([selector]) => selector).join(', '),
			':is([class~="dropdown-item"], [class~="list-group-item"])[role="option"][aria-selected="true"]:not([aria-checked], [aria-disabled="true"], :disabled)',
			':is([class~="dropdown-item"], [class~="list-group-item"])[role="option"]:is([aria-disabled="true"], :disabled):not([class~="disabled"])',
			'[class~="btn-check"]:checked + [class~="btn"], [class~="btn"][class~="btn"][class~="active"]',
			'[class~="btn-check"]:checked:focus-visible + [class~="btn"], [class~="btn"][class~="active"]:focus-visible',
		]
		expect(readings).toEqual([
			{
				blocks: [{ keyword: '@layer', name: 'components', layer: undefined }],
				layers: ['components'],
				selectors,
			},
			{
				blocks: [{ keyword: '@layer', name: 'bootstrap', layer: undefined }],
				layers: ['bootstrap'],
				selectors,
			},
		])
	})

	it('fills each placeholder, grow spinner, and vertical rule in the text color under forced colors, where Bootstrap alone fills them with the canvas, and keeps a bg-KEY placeholder its utility color', async () => {
		teardown.add(() => releaseMedia())
		const readings: Record<string, string[]> = {}
		for (const forced of [true, false]) {
			await stageMedia({ forced })
			for (const [arrangement, texts] of ARRANGEMENTS) {
				const sheets = texts.map((text) => adoptSheet(text))
				const fixture = render(
					MODES.map((mode) => `<div data-bs-theme="${mode}">${FILLS}</div>`).join(''),
				)
				const key = `${forced ? 'forced' : 'rest'} ${arrangement}`
				try {
					readings[key] = Array.from(fixture.children).flatMap((root) => {
						const text = requireValue(parseCSSColor('CanvasText', root))
						const canvas = requireValue(parseCSSColor('Canvas', root))
						return Array.from(root.querySelectorAll('[data-fill]'), (fill) => {
							const value = readStyle(fill, 'background-color')
							const color = requireValue(parseColor(value))
							const name = matchesColor(color, text)
								? 'CanvasText'
								: matchesColor(color, canvas)
									? 'Canvas'
									: value
							return `${root.getAttribute('data-bs-theme')} ${fill.getAttribute('data-fill')} ${name} ${readStyle(fill, 'forced-color-adjust')}`
						})
					})
				} finally {
					fixture.remove()
					for (const adopted of sheets) adopted.release()
				}
			}
		}
		const [alone, added, rest] = ['forced alone', 'forced added', 'rest added'].map((key) =>
			requireValue(readings[key]),
		)
		// The defect control: Bootstrap alone fills both marks with the canvas under forced colors.
		expect(requireValue(alone).filter((reading) => !reading.includes(' bg-primary '))).toEqual([
			'light placeholder Canvas auto',
			'light spinner-grow Canvas auto',
			'light vr Canvas auto',
			'dark placeholder Canvas auto',
			'dark spinner-grow Canvas auto',
			'dark vr Canvas auto',
		])
		expect(requireValue(added).filter((reading) => !reading.includes(' bg-primary '))).toEqual([
			'light placeholder CanvasText none',
			'light spinner-grow CanvasText none',
			'light vr CanvasText none',
			'dark placeholder CanvasText none',
			'dark spinner-grow CanvasText none',
			'dark vr CanvasText none',
		])
		// Away from forced colors both arrangements read alike.
		expect(rest).toEqual(readings['rest alone'])
		// The boundary: Bootstrap's unlayered `!important` utility outranks the fill, and with the forced
		// repaint off the placeholder keeps the utility's color.
		expect(requireValue(added).filter((reading) => reading.includes(' bg-primary '))).toEqual(
			requireValue(rest)
				.filter((reading) => reading.includes(' bg-primary '))
				.map((reading) => reading.replace(/ auto$/u, ' none')),
		)
	})

	it("reads the vertical rule at 3:1 or more against its surface under forced colors, where Bootstrap's opacity of 0.25 would leave the restored fill below it, and leaves the placeholder and the grow spinner their Bootstrap opacity", async () => {
		teardown.add(() => releaseMedia())
		await stageMedia({ forced: true })
		const readings: Record<string, ReadonlyArray<readonly [string, string, number, number]>> = {}
		for (const [arrangement, texts] of ARRANGEMENTS) {
			const sheets = texts.map((text) => adoptSheet(text))
			const fixture = render(
				MODES.map(
					(mode) => `<div data-bs-theme="${mode}" class="bg-body text-body">${FILLS}</div>`,
				).join(''),
			)
			try {
				readings[arrangement] = Array.from(fixture.children).flatMap((root) =>
					// The surface is the root, because the mark's own fill would otherwise be its backdrop.
					Array.from(root.querySelectorAll('[data-fill]'), (fill) => {
						const opacity = readStyle(fill, 'opacity')
						return [
							`${root.getAttribute('data-bs-theme')} ${fill.getAttribute('data-fill')}`,
							opacity,
							readColorContrast(root, readStyle(fill, 'background-color'), {
								opacity: Number(opacity),
							}),
							// The control: the same fill at Bootstrap's own opacity.
							readColorContrast(root, readStyle(fill, 'background-color'), { opacity: 0.25 }),
						] as const
					}),
				)
			} finally {
				fixture.remove()
				for (const adopted of sheets) adopted.release()
			}
		}
		const [alone, added] = ['alone', 'added'].map((key) => requireValue(readings[key]))
		const rules = [alone, added].map((entries) =>
			requireValue(entries).filter(([name]) => name.endsWith(' vr')),
		)
		const marks = [alone, added].map((entries) =>
			requireValue(entries)
				.filter(([name]) => !name.endsWith(' vr'))
				.map(([name, opacity]) => [name, opacity]),
		)
		// The defect control: Bootstrap alone paints the rule in the canvas at its own opacity.
		expect(requireValue(rules[0]).map(([name, opacity]) => [name, opacity])).toEqual([
			['light vr', '0.25'],
			['dark vr', '0.25'],
		])
		expect(requireValue(rules[0]).every(([, , ratio]) => ratio < 3)).toBe(true)
		expect(requireValue(rules[1]).map(([name, opacity]) => [name, opacity])).toEqual([
			['light vr', '1'],
			['dark vr', '1'],
		])
		expect(
			requireValue(rules[1]).every(([, , ratio]) => ratio >= 3),
			`vr contrast ${requireValue(rules[1])
				.map(([, , ratio]) => ratio.toFixed(2))
				.join(', ')}`,
		).toBe(true)
		expect(requireValue(rules[1]).every(([, , , lowered]) => lowered < 3)).toBe(true)
		// The restored fill lifts the opacity of the vertical rule alone.
		expect(marks[1]).toEqual(marks[0])
	})

	it('draws each arrow as one point in the text color under forced colors, where Bootstrap alone paints its transparent borders too, and leaves the arrow as Bootstrap draws it otherwise', async () => {
		teardown.add(() => releaseMedia())
		const tips = [
			['popover', 'top', '::before'],
			['popover', 'top', '::after'],
			['popover', 'bottom', '::before'],
			['popover', 'bottom', '::after'],
			['popover', 'left', '::before'],
			['popover', 'right', '::before'],
			['tooltip', 'top', '::before'],
			['tooltip', 'bottom', '::before'],
			['tooltip', 'left', '::before'],
			['tooltip', 'right', '::before'],
		] as const
		// The side whose border forms the point is the side the panel stands on.
		const readings: Record<string, string[]> = {}
		for (const forced of [true, false]) {
			await stageMedia({ forced })
			for (const [arrangement, texts] of ARRANGEMENTS) {
				const sheets = texts.map((text) => adoptSheet(text))
				const fixture = render(
					MODES.map(
						(mode) =>
							`<div data-bs-theme="${mode}">${tips
								.map(
									([kind, side]) =>
										`<div class="${kind} bs-${kind}-auto show" data-popper-placement="${side}"><div class="${kind}-arrow"></div></div>`,
								)
								.join('')}</div>`,
					).join(''),
				)
				try {
					readings[`${forced ? 'forced' : 'rest'} ${arrangement}`] = Array.from(
						fixture.children,
					).flatMap((root) => {
						const names = ['CanvasText', 'Canvas'].map(
							(name) => [name, requireValue(parseCSSColor(name, root))] as const,
						)
						return tips.map(([kind, side, pseudo], index) => {
							const arrow = requireValue(root.children[index]?.firstElementChild)
							const drawn = ['top', 'right', 'bottom', 'left'].map((edge) => {
								const value = readStyle(arrow, `border-${edge}-color`, pseudo)
								const color = requireValue(parseColor(value))
								return color[3] === 0
									? 'clear'
									: (names.find(([, entry]) => matchesColor(color, entry))?.[0] ?? value)
							})
							return `${root.getAttribute('data-bs-theme')} ${kind} ${side} ${pseudo} ${drawn.join(' ')}`
						})
					})
				} finally {
					fixture.remove()
					for (const adopted of sheets) adopted.release()
				}
			}
		}
		const edges = ['top', 'right', 'bottom', 'left']
		expect(readings['forced added']).toEqual(
			MODES.flatMap((mode) =>
				tips.map(
					([kind, side, pseudo]) =>
						`${mode} ${kind} ${side} ${pseudo} ${edges
							.map((edge) =>
								edge !== side ? 'clear' : pseudo === '::after' ? 'Canvas' : 'CanvasText',
							)
							.join(' ')}`,
				),
			),
		)
		// The defect control: Bootstrap alone leaves no edge of an arrow clear.
		expect(requireValue(readings['forced alone']).filter((entry) => / clear/u.test(entry))).toEqual(
			[],
		)
		expect(readings['rest added']).toEqual(readings['rest alone'])
	})

	it('fills the label of a checked btn-check in Highlight under forced colors, apart from an unchecked one, with its focus ring apart from the fill, where Bootstrap alone paints both labels alike, and leaves them as Bootstrap paints them otherwise', async () => {
		teardown.add(() => releaseMedia())
		// Each reading holds the ink, the fill, and the border of a label, then the offset of its ring.
		const readings: Record<string, ReadonlyArray<readonly unknown[]>> = {}
		const systems: Array<readonly unknown[]> = []
		for (const forced of [true, false]) {
			await stageMedia({ forced })
			for (const [arrangement, texts] of ARRANGEMENTS) {
				const sheets = texts.map((text) => adoptSheet(text))
				const fixture = render(
					MODES.map(
						(mode) =>
							`<div data-bs-theme="${mode}" class="bg-body text-body">${['checked', '']
								.map(
									(state, index) =>
										`<input type="checkbox" class="btn-check" id="forced-${mode}-${index}" autocomplete="off" ${state}><label class="btn btn-outline-primary" for="forced-${mode}-${index}">Dock ${index}</label>`,
								)
								.join('')}</div>`,
					).join(''),
				)
				try {
					readings[`${forced ? 'forced' : 'rest'} ${arrangement}`] = Array.from(
						fixture.querySelectorAll('input'),
						(input) => {
							const label = requireValue(input.nextElementSibling)
							input.focus({ focusVisible: true })
							return [
								parseColor(readStyle(label, 'color')),
								parseColor(readStyle(label, 'background-color')),
								parseColor(readStyle(label, 'border-top-color')),
								readStyle(label, 'outline-style'),
								parseColor(readStyle(label, 'outline-color')),
								readStyle(label, 'outline-offset'),
							]
						},
					)
					systems.push(
						['HighlightText', 'Highlight', 'Canvas'].map((name) =>
							requireValue(parseCSSColor(name, requireValue(fixture.firstElementChild))),
						),
					)
				} finally {
					fixture.remove()
					for (const adopted of sheets) adopted.release()
				}
			}
		}
		const [alone, added] = ['forced alone', 'forced added'].map((key) =>
			requireValue(readings[key]),
		)
		const [ink, fill, canvas] = requireValue(systems[1])
		// The defect control: Bootstrap alone gives a checked label the ink and the border of an unchecked
		// one, and fills it in the canvas that shows through the other.
		const [marked, plain] = requireValue(alone)
		expect([marked?.[0], marked?.[1], marked?.[2]]).toStrictEqual([plain?.[0], canvas, plain?.[2]])
		expect(plain?.[1]).toStrictEqual([255, 255, 255, 0])
		const checked = [ink, fill, fill, 'solid', fill, '2px']
		for (const index of [0, 2]) {
			expect(requireValue(added)[index]).toStrictEqual(checked)
			// The unchecked label beside it keeps the paint and the ring that stand without the rule.
			expect(requireValue(added)[index + 1]?.slice(0, 3)).toStrictEqual(
				requireValue(alone)[index + 1]?.slice(0, 3),
			)
			expect(requireValue(added)[index + 1]?.[5]).toBe('0px')
		}
		expect(readings['rest added']).toStrictEqual(readings['rest alone'])
	})

	it('fills a pressed .btn.active in Highlight under forced colors, apart from a plain button, with its focus ring apart from the fill, where Bootstrap alone paints both buttons alike, and leaves them as Bootstrap paints them otherwise', async () => {
		teardown.add(() => releaseMedia())
		const samples: Record<string, ReadonlyArray<readonly unknown[]>> = {}
		const systems: Array<readonly unknown[]> = []
		for (const forced of [true, false]) {
			await stageMedia({ forced })
			for (const [arrangement, texts] of ARRANGEMENTS) {
				const sheets = texts.map((text) => adoptSheet(text))
				const fixture = render(
					MODES.map(
						(mode) =>
							`<div data-bs-theme="${mode}" class="bg-body text-body"><button type="button" class="btn btn-outline-primary active" aria-pressed="true">Week</button><button type="button" class="btn btn-outline-primary">Month</button></div>`,
					).join(''),
				)
				try {
					samples[`${forced ? 'forced' : 'rest'} ${arrangement}`] = Array.from(
						fixture.querySelectorAll('button'),
						(button) => {
							button.focus({ focusVisible: true })
							return [
								parseColor(readStyle(button, 'color')),
								parseColor(readStyle(button, 'background-color')),
								parseColor(readStyle(button, 'border-top-color')),
								readStyle(button, 'outline-style'),
								parseColor(readStyle(button, 'outline-color')),
								readStyle(button, 'outline-offset'),
							]
						},
					)
					systems.push(
						['HighlightText', 'Highlight'].map((name) =>
							requireValue(parseCSSColor(name, requireValue(fixture.firstElementChild))),
						),
					)
				} finally {
					fixture.remove()
					for (const adopted of sheets) adopted.release()
				}
			}
		}
		const [alone, added] = ['forced alone', 'forced added'].map((key) => requireValue(samples[key]))
		const [ink, fill] = requireValue(systems[1])
		const pressed = [ink, fill, fill, 'solid', fill, '2px']
		for (const index of [0, 2]) {
			// The defect control: Bootstrap alone never fills the pressed button in Highlight.
			expect(requireValue(alone)[index]?.[1]).not.toStrictEqual(fill)
			expect(requireValue(added)[index]).toStrictEqual(pressed)
			expect(requireValue(added)[index + 1]?.slice(0, 3)).toStrictEqual(
				requireValue(alone)[index + 1]?.slice(0, 3),
			)
			expect(requireValue(added)[index + 1]?.[5]).toBe('-2px')
		}
		expect(requireValue(samples['rest added']).map((entry) => entry.slice(0, 5))).toStrictEqual(
			requireValue(samples['rest alone']).map((entry) => entry.slice(0, 5)),
		)
		expect(requireValue(samples['rest added']).map((entry) => entry[3])).toStrictEqual([
			'none',
			'none',
			'none',
			'none',
		])
	})

	it.each(
		MODES.flatMap((mode) => ['no-preference', 'more'].map((contrast) => ({ mode, contrast }))),
	)(
		'keeps the Highlight fill of a pressed button and a checked label, dimmed, while each is disabled under forced colors, alone and in a group, apart from an unpressed twin, in $mode with prefers-contrast: $contrast',
		async ({ mode, contrast }) => {
			for (const text of [bootstrap, styles]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			teardown.add(async () => {
				await sendProtocol('Emulation.setEmulatedMedia', { features: [] })
			})
			await sendProtocol('Emulation.setEmulatedMedia', {
				features: [
					{ name: 'forced-colors', value: 'active' },
					{ name: 'prefers-contrast', value: contrast },
				],
			})
			const query = `(forced-colors: active) and (prefers-contrast: ${contrast})`
			await waitForCondition(query, () => matchMedia(query).matches)
			// Each pair holds the pressed control first.
			const pairs = ['btn-body', 'btn-primary', 'btn-outline-primary'].flatMap((look) => [
				...['aria-busy="true"', 'aria-disabled="true"', 'disabled'].map(
					(state) =>
						`<button type="button" class="btn ${look} active" aria-pressed="true" ${state}>Bold</button><button type="button" class="btn ${look}" aria-pressed="false" ${state}>Italic</button>`,
				),
				...['aria-busy="true"', 'aria-disabled="true"'].map(
					(state) =>
						`<input type="checkbox" class="btn-check" checked><label class="btn ${look}" ${state}>Bold</label><input type="checkbox" class="btn-check"><label class="btn ${look}" ${state}>Italic</label>`,
				),
				`<input type="checkbox" class="btn-check" checked disabled><label class="btn ${look}">Bold</label><input type="checkbox" class="btn-check" disabled><label class="btn ${look}">Italic</label>`,
			])
			const fixture = render(
				`<div data-bs-theme="${mode}" class="bg-body text-body">${['d-flex', 'btn-group']
					.flatMap((group) => pairs.map((pair) => `<div class="${group}">${pair}</div>`))
					.join('')}</div>`,
			)
			teardown.add(() => fixture.remove())
			const [ink, fill] = ['HighlightText', 'Highlight'].map((name) =>
				JSON.stringify(parseCSSColor(name, fixture)),
			)
			const readings = Array.from(fixture.querySelectorAll('.btn'), (button) => ({
				button: `${requireValue(button.parentElement).className} ${button.outerHTML}`,
				paint: ['color', 'background-color', 'border-top-color'].map((property) =>
					JSON.stringify(parseColor(readStyle(button, property))),
				),
				opacity: readStyle(button, 'opacity'),
			}))
			expect(readings).toHaveLength(72)
			expect(
				readings.filter(({ opacity }, index) => index % 2 === 0 && opacity !== '0.65'),
			).toEqual([])
			expect(
				readings.filter(
					({ paint }, index) => index % 2 === 0 && paint.join() !== [ink, fill, fill].join(),
				),
			).toEqual([])
			expect(readings.filter(({ paint }, index) => index % 2 === 1 && paint[1] === fill)).toEqual(
				[],
			)
		},
	)

	it('draws a Highlight outline on each Bootstrap focus that rings by shadow under forced colors, reached by Tab, where Bootstrap alone draws none', async () => {
		teardown.add(() => releaseMedia())
		const subjects = [...RINGS, ...CONTROLS]
		const markup = MODES.map(
			(mode) =>
				`<div data-bs-theme="${mode}" class="bg-body text-body">${subjects
					.map(([selector, html]) =>
						html.replace(/^<(\w+)/u, `<$1 data-ring="${selector}"`).replaceAll('MODE', mode),
					)
					.join('')}</div>`,
		).join('')
		// Each reading holds the mode, the selector, the outline style, width, and color, and the shadow.
		const readings: Record<string, string[][]> = {}
		for (const forced of [true, false]) {
			await stageMedia({ forced })
			for (const [arrangement, texts] of ARRANGEMENTS) {
				const sheets = texts.map((text) => adoptSheet(text))
				const fixture = render(`<button type="button" data-start>Start</button>${markup}`)
				const key = `${forced ? 'forced' : 'rest'} ${arrangement}`
				const entries: string[][] = []
				readings[key] = entries
				try {
					requireValue(fixture.querySelector<HTMLElement>('[data-start]')).focus()
					for (const mode of MODES) {
						for (const [selector] of subjects) {
							await userEvent.tab()
							const active = requireValue(document.activeElement)
							expect(active.getAttribute('data-ring'), `${key} ${mode}`).toBe(selector)
							const subject = active.matches('.btn-check')
								? requireValue(active.nextElementSibling)
								: active
							const highlight = requireValue(
								parseCSSColor('Highlight', requireValue(active.closest('[data-bs-theme]'))),
							)
							const color = readStyle(subject, 'outline-color')
							entries.push([
								mode,
								selector,
								readStyle(subject, 'outline-style'),
								readStyle(subject, 'outline-width'),
								matchesColor(requireValue(parseColor(color)), highlight) ? 'Highlight' : color,
								readStyle(subject, 'box-shadow'),
							])
						}
					}
				} finally {
					fixture.remove()
					for (const adopted of sheets) adopted.release()
				}
			}
		}
		const selectors = RINGS.map(([selector]) => selector)
		const [alone, added, rest] = ['forced alone', 'forced added', 'rest added'].map((key) =>
			requireValue(readings[key]),
		)
		const pairs = MODES.flatMap((mode) => selectors.map((selector) => [mode, selector]))
		// The defect control: Bootstrap alone draws neither its zero outline nor its shadow ring.
		expect(
			requireValue(alone)
				.filter((reading) => selectors.includes(requireValue(reading[1])))
				.map((reading) => [reading[0], reading[1], reading[2], reading[5]]),
		).toEqual(pairs.map((pair) => [...pair, 'none', 'none']))
		expect(
			requireValue(added)
				.filter((reading) => selectors.includes(requireValue(reading[1])))
				.map((reading) => reading.slice(0, 5)),
		).toEqual(pairs.map((pair) => [...pair, 'solid', '2px', 'Highlight']))
		// Away from forced colors the rule draws no outline.
		expect(
			requireValue(rest)
				.filter((reading) => selectors.includes(requireValue(reading[1])))
				.map((reading) => reading.slice(0, 3)),
		).toEqual(pairs.map((pair) => [...pair, 'none']))
		// The dropdown item reads the browser's ring in Bootstrap alone and the floor's Highlight ring added.
		expect(
			requireValue(alone)
				.filter((reading) => reading[1] === '.dropdown-item:focus')
				.map((reading) => reading[2]),
		).toEqual(['auto', 'auto'])
		expect(
			requireValue(added)
				.filter((reading) => reading[1] === '.dropdown-item:focus')
				.map((reading) => reading.slice(0, 5)),
		).toEqual(MODES.map((mode) => [mode, '.dropdown-item:focus', 'solid', '2px', 'Highlight']))
	})

	it('draws a Highlight outline on keyboard-focused carousel arrows and form-control-plaintext under forced colors, inset on the arrows, where Bootstrap alone draws none', async () => {
		teardown.add(() => releaseMedia())
		const markup = MODES.map(
			(mode) =>
				`<div data-bs-theme="${mode}" class="bg-body text-body">${ADDED_RINGS.map(([, html]) => html).join('')}</div>`,
		).join('')
		const samples: Record<string, string[][]> = {}
		for (const forced of [true, false]) {
			await stageMedia({ forced })
			for (const [arrangement, texts] of ARRANGEMENTS) {
				const sheets = texts.map((text) => adoptSheet(text))
				const fixture = render(`<button type="button" data-start>Start</button>${markup}`)
				const key = `${forced ? 'forced' : 'rest'} ${arrangement}`
				const entries: string[][] = []
				samples[key] = entries
				try {
					requireValue(fixture.querySelector<HTMLElement>('[data-start]')).focus()
					for (const mode of MODES) {
						for (const [name] of ADDED_RINGS) {
							await userEvent.tab()
							const active = requireValue(document.activeElement)
							expect(active.getAttribute('data-ring'), `${key} ${mode}`).toBe(name)
							expect(active.matches(':focus-visible'), `${key} ${mode} ${name}`).toBe(true)
							const highlight = requireValue(
								parseCSSColor('Highlight', requireValue(active.closest('[data-bs-theme]'))),
							)
							const color = readStyle(active, 'outline-color')
							entries.push([
								mode,
								name,
								readStyle(active, 'outline-style'),
								readStyle(active, 'outline-width'),
								matchesColor(requireValue(parseColor(color)), highlight) ? 'Highlight' : color,
								readStyle(active, 'outline-offset'),
								readStyle(active, 'box-shadow'),
							])
						}
					}
				} finally {
					fixture.remove()
					for (const adopted of sheets) adopted.release()
				}
			}
		}
		const [alone, added, rest] = ['forced alone', 'forced added', 'rest added'].map((key) =>
			requireValue(samples[key]),
		)
		const expectedAlone = MODES.flatMap((mode) =>
			ADDED_RINGS.map(([name]) => [mode, name, 'none', 'none']),
		)
		const expectedAdded = MODES.flatMap((mode) =>
			ADDED_RINGS.map(([name]) => [mode, name, 'solid', '2px', 'Highlight']),
		)
		const expectedInset = MODES.flatMap((mode) => [
			[mode, '.carousel-control-prev', '-2px'],
			[mode, '.carousel-control-next', '-2px'],
		])
		const expectedRest = MODES.flatMap((mode) => ADDED_RINGS.map(([name]) => [mode, name, 'none']))
		expect(
			requireValue(alone).map((entry) => [entry[0], entry[1], entry[2], entry[6]]),
		).toStrictEqual(expectedAlone)
		expect(requireValue(added).map((entry) => entry.slice(0, 5))).toStrictEqual(expectedAdded)
		expect(
			requireValue(added)
				.filter((entry) => entry[1] !== '.form-control-plaintext')
				.map((entry) => [entry[0], entry[1], entry[5]]),
		).toStrictEqual(expectedInset)
		expect(requireValue(rest).map((entry) => entry.slice(0, 3))).toStrictEqual(expectedRest)
	})

	it('leaves a selected option that carries aria-checked off the Highlight fill under forced colors outside an engine, in light and dark', async () => {
		teardown.add(() => releaseMedia())
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			MODES.map((mode) =>
				['dropdown-item', 'list-group-item']
					.map(
						(item) =>
							`<div data-bs-theme="${mode}" role="listbox" aria-label="Ports">` +
							`<div role="option" class="${item}" aria-selected="true" data-kind="selected">Kiel</div>` +
							`<div role="option" class="${item}" aria-selected="true" aria-checked="true" data-kind="checked-true">Oslo</div>` +
							`<div role="option" class="${item}" aria-selected="true" aria-checked="false" data-kind="checked-false">Riga</div>` +
							'</div>',
					)
					.join(''),
			).join(''),
		)
		teardown.add(() => fixture.remove())
		await stageMedia({ forced: true })
		const highlight = parseCSSColor('Highlight')
		for (const box of fixture.children) {
			const selected = requireValue(box.querySelector('[data-kind="selected"]'))
			const checkedTrue = requireValue(box.querySelector('[data-kind="checked-true"]'))
			const checkedFalse = requireValue(box.querySelector('[data-kind="checked-false"]'))
			expect(parseColor(readStyle(selected, 'background-color'))).toStrictEqual(highlight)
			expect(parseColor(readStyle(checkedTrue, 'background-color'))).not.toStrictEqual(highlight)
			expect(parseColor(readStyle(checkedFalse, 'background-color'))).not.toStrictEqual(highlight)
		}
	})
})

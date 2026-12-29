import bootstrap from '../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../dist/src/styles/index.css?raw'
import themes from '../../../dist/src/styles/themes/index.css?raw'
import onehalf from '../../../dist/src/onehalf/index.css?raw'
import caretMatrix from '../../fixtures/matrices/caret.md?raw'
import statusMatrix from '../../fixtures/matrices/status.md?raw'
import proof from '../../../skills/enterprise-veneer/references/proof.md?raw'
import type { MatrixCase } from '@orkestrel/test'
import {
	createRecorder,
	createTeardown,
	filterMatrixRows,
	parseMatrix,
	requireValue,
	scanMatrixCases,
	waitForDelay,
} from '@orkestrel/test'
import {
	CANVAS_COLOR,
	adoptSheet,
	blendColor,
	createKeyboardEvent,
	driveHold,
	matchesColor,
	measureContrast,
	paintImage,
	parkPointer,
	parseCSSColor,
	parseColor,
	pressKeys,
	readAccessibilityNode,
	readBackdrop,
	readContrast,
	readStyle,
	readText,
	readToken,
	releaseMedia,
	releasePointer,
	render,
	stageMedia,
	waitForAnimations,
	waitForFrame,
} from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import {
	UNDECLARED_CLASS_NAMES,
	VENEER_LISTBOX_STATUS_DELAY,
	createVeneer,
	createVeneerAutocomplete,
	createVeneerCombobox,
	createVeneerDragPlugin,
	createVeneerPalette,
	createVeneerTagger,
	createVeneerTaggerPlugin,
	createVeneerTreePlugin,
	readListboxAnatomy,
} from '@src/browser'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import {
	CONTRAST_LOOKS,
	matchesTokenColor,
	readInlineShortfall,
	readMarkContrast,
	renderComboboxFixture,
	renderContrastLook,
	renderListboxFixture,
	renderPaletteFixture,
	renderSurfaceLook,
	renderTagsFixture,
} from '../../setupBrowser.js'
import { collectLeaves, readSkillFences } from '../../setup.js'
import {
	CARET_CONTROLS,
	THEME_KEYS,
	buildSortTable,
	measureCaretOffset,
	measureCaretSpace,
	readSequences,
	readSortMark,
} from '../../setupStyles.js'

const teardown = createTeardown()
// The ink a badge of each key wears, for the keys whose status glyph holds a sign.
const MARK_INKS: ReadonlyMap<string, string> = new Map([
	['secondary', '--bs-white'],
	['success', '--bs-white'],
	['info', '--bs-black'],
	['warning', '--bs-black'],
	['danger', '--bs-white'],
])
const NEUTRAL_MARKS: ReadonlySet<string> = new Set(['light', 'dark'])
// The picture of Bootstrap Icons that each key draws, and the one of the shape under its sign. The disc
// is a `circle` element there, so it stands as the outline that opens `dash-circle-fill`.
const MARK_DISC = 'M16 8A8 8 0 1 1 0 8a8 8 0 0 1 16 0'
const MARK_PICTURES: Readonly<Record<string, readonly [icon: string, shape?: string]>> = {
	primary: ['circle-fill'],
	secondary: ['dash-circle-fill', 'circle-fill'],
	success: ['check-circle-fill', 'circle-fill'],
	info: ['info-circle-fill', 'circle-fill'],
	warning: ['exclamation-triangle-fill', 'triangle-fill'],
	danger: ['exclamation-octagon-fill', 'octagon-fill'],
	light: ['circle'],
	dark: ['pause-circle-fill'],
}

// The selector and the declaration of a consumer rule, the markup in its scope, a property of the part
// to read, and whether the rule moves it.
const TOKEN_SCOPES: ReadonlyArray<
	readonly [selector: string, declaration: string, markup: string, property: string, moves: boolean]
> = [
	[
		'[data-depot]',
		'--bs-card-bg: #010203',
		'<div class="card" %part%></div>',
		'background-color',
		false,
	],
	[
		'[data-depot] .card',
		'--bs-card-bg: #010203',
		'<div class="card" %part%></div>',
		'background-color',
		true,
	],
	[
		'[data-depot]',
		'--bs-btn-padding-x: 3rem',
		'<a class="btn btn-body" %part%>Go</a>',
		'padding-left',
		false,
	],
	[
		'[data-depot] .btn',
		'--bs-btn-padding-x: 3rem',
		'<a class="btn btn-body" %part%>Go</a>',
		'padding-left',
		true,
	],
	...THEME_KEYS.flatMap((key) =>
		(
			[
				[`bg-${key}`, 'background-color'],
				[`text-${key}`, 'color'],
				[`link-${key}`, 'color'],
			] as const
		).flatMap(([name, property]) =>
			(
				[
					['#010203', '', false],
					['1, 2, 3', '-rgb', true],
				] as const
			).map(
				([value, twin, moves]) =>
					[
						'[data-depot]',
						`--bs-${key}${twin}: ${value}`,
						`<a class="${name}" %part%>Go</a>`,
						property,
						moves,
					] as const,
			),
		),
	),
	...THEME_KEYS.flatMap((key) =>
		(
			[
				[`text-bg-${key}`, 'color', false],
				[`text-bg-${key}`, 'background-color', true],
				[`btn btn-${key}`, 'color', false],
				[`btn btn-${key}`, 'background-color', true],
			] as const
		).map(
			([name, property, moves]) =>
				[
					'[data-depot]',
					`--bs-${key}: #010203; --bs-${key}-rgb: 1, 2, 3`,
					`<a class="${name}" %part%>Go</a>`,
					property,
					moves,
				] as const,
		),
	),
	...['body', 'body-secondary', 'body-tertiary'].flatMap((name) => {
		const token = `--bs-${name === 'body' ? 'body' : name.slice(5)}-bg`
		return [
			[
				'[data-depot]',
				`${token}: #010203`,
				`<i class="bg-${name}" %part%></i>`,
				'background-color',
				false,
			],
			[
				'[data-depot]',
				`${token}-rgb: 1, 2, 3`,
				`<i class="bg-${name}" %part%></i>`,
				'background-color',
				true,
			],
		] as const
	}),
	['[data-depot]', '--bs-link-color: #010203', '<a href="#dock" %part%>Go</a>', 'color', false],
	['[data-depot]', '--bs-link-color-rgb: 1, 2, 3', '<a href="#dock" %part%>Go</a>', 'color', true],
	...['light', 'dark'].flatMap((mode) =>
		(
			[
				['[data-depot]', false],
				['[data-depot] [data-bs-theme]', true],
			] as const
		).map(
			([selector, moves]) =>
				[
					selector,
					'--bs-tertiary-bg-rgb: 1, 2, 3',
					`<div data-bs-theme="${mode}"><i class="bg-body-tertiary" %part%></i></div>`,
					'background-color',
					moves,
				] as const,
		),
	),
]

// The class of the box that holds two hosts of an engine and the element after them.
const STATUS_PARENTS: Readonly<Record<string, string>> = {
	block: '',
	vstack: 'vstack gap-3',
	row: 'd-flex gap-3',
	table: '',
}

// The input that a step sends to its element.
const STATUS_ACTS: Readonly<Record<string, (element: HTMLElement, value: string) => unknown>> = {
	key: (element, key) => element.dispatchEvent(createKeyboardEvent('keydown', { key })),
	move: (element, key) =>
		element.dispatchEvent(createKeyboardEvent('keydown', { key, altKey: true })),
	text: (element, value) => element instanceof HTMLInputElement && element.setRangeText(value),
	press: (element) => element.click(),
}

// The state that a row of tokens reads its part in.
const TOKEN_ACTS: Readonly<Record<string, (part: HTMLElement) => unknown>> = {
	rest: () => undefined,
	open: (part) => part.showPopover(),
	hover: (part) => userEvent.hover(part),
	press: (part) => driveHold(() => part, 'the part'),
	// A focus that a script moves shows its ring where the last input was a key.
	focus: (part) => userEvent.tab().then(() => part.focus()),
	// No attribute holds the state between checked and empty.
	mixed: (part) => userEvent.tab().then(() => Object.assign(part, { indeterminate: true }).focus()),
}

// The markup of one host of each engine, and the steps that lead to each sentence: the act, the
// place of its element among the rows, or the fields and chip buttons, of both hosts, and its value.
// The second host sends its item, so the first one refuses while a later host stands beside it.
const STATUS_ENGINES: Readonly<
	Record<
		string,
		{
			readonly markup: Readonly<Record<string, string>>
			readonly settle: number
			readonly steps: Readonly<
				Record<string, ReadonlyArray<readonly [act: string, place: number, value: string]>>
			>
		}
	>
> = {
	drag: {
		markup: {
			block:
				'<ul class="list-group" style="flex:0 0 7rem" data-vn-drag="crates" aria-label="Dock"><li class="list-group-item" draggable="true" tabindex="0" data-step>Lamps</li><li class="list-group-item" draggable="true" tabindex="0" data-step>Boots</li></ul>',
			table:
				'<table class="table mb-0"><tbody data-vn-drag="crates" aria-label="Dock"><tr draggable="true" tabindex="0" data-step><td>Lamps</td></tr><tr draggable="true" tabindex="0" data-step><td>Boots</td></tr></tbody></table>',
		},
		settle: 60,
		steps: {
			empty: [],
			seen: [['move', 0, 'ArrowDown']],
			refusal: [['move', 3, 'ArrowLeft']],
			spent: [
				['move', 3, 'ArrowLeft'],
				['key', 0, 'Shift'],
			],
			retried: [
				['move', 3, 'ArrowLeft'],
				['key', 3, 'Shift'],
			],
		},
	},
	tree: {
		markup: {
			block:
				'<div class="list-group" style="flex:0 0 7rem" role="tree" aria-label="Dock" data-vn-tree data-vn-reorder><div class="list-group-item" role="treeitem" aria-level="1" data-step>Lamps</div><div class="list-group-item" role="treeitem" aria-level="1" data-step>Boots</div></div>',
		},
		settle: 60,
		steps: {
			empty: [],
			seen: [['move', 0, 'ArrowDown']],
			refusal: [['move', 1, 'ArrowRight']],
			spent: [
				['move', 1, 'ArrowRight'],
				['key', 1, 'Shift'],
			],
		},
	},
	tagger: {
		markup: {
			block:
				'<div style="flex:0 0 7rem" data-vn-tagger><select aria-label="Dock" multiple autocomplete="off"><option value="Lamps" selected>Lamps</option></select><div class="form-control tags"><ul class="d-flex flex-wrap gap-1 list-unstyled m-0" data-vn-tokens aria-label="Dock"></ul><input class="tags-input" aria-label="Dock" autocomplete="off" type="text" data-step></div><div class="dropdown-menu" popover="manual"><div role="listbox" aria-label="Crates"><div role="option" class="dropdown-item" data-vn-value="Crew">Crew</div></div></div></div>',
		},
		settle: VENEER_LISTBOX_STATUS_DELAY + 60,
		steps: {
			empty: [],
			seen: [
				['text', 1, 'Boots'],
				['key', 1, 'Enter'],
			],
			removed: [['press', 0, '']],
			refusal: [
				['text', 1, 'Lamps'],
				['key', 1, 'Enter'],
			],
			spent: [
				['text', 1, 'Lamps'],
				['key', 1, 'Enter'],
				['key', 1, 'Shift'],
			],
		},
	},
}

describe('design library integration', () => {
	afterEach(() => teardown.destroy())

	beforeEach(async () => {
		for (const text of [bootstrap, styles, themes, onehalf]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		await stageMedia({ motion: false })
		teardown.add(() => releaseMedia())
	})

	it('keeps the space caret.md rules between a text and its caret, at each size, in each direction, and under a host with a wider gap', () => {
		const spaces: Readonly<Record<string, string>> = { '12': 'even', '24': 'given', '0': 'zero' }
		const cases: MatrixCase[] = []
		for (const [control, { markup, caret }] of Object.entries(CARET_CONTROLS)) {
			for (const dir of ['ltr', 'rtl']) {
				for (const size of ['14', '16', '20']) {
					for (const [gap, host] of Object.entries({
						default: '',
						wide: '--vn-caret-gap: 24px',
					})) {
						const fixture = render(`<div dir="${dir}" style="${host}">${markup}</div>`)
						teardown.add(() => fixture.remove())
						const subject = requireValue(fixture.querySelector<HTMLElement>('[data-subject]'))
						subject.style.fontSize = `${size}px`
						const space = measureCaretSpace(subject, caret)
						cases.push({
							subject: { control, dir, size, gap },
							observed: { space: spaces[String(space)] ?? `${space}px` },
						})
					}
				}
			}
		}
		const matrix = filterMatrixRows(
			parseMatrix('caret', caretMatrix),
			(row) => row.section === 'Space',
		)
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
		// Control: Bootstrap alone sets a caret of its own space, so each default case differs.
		const stock = adoptSheet(
			'@layer utilities { .dropdown-toggle.dropdown-toggle::after { margin-inline: 0.255em 0 } }',
		)
		teardown.add(() => stock.release())
		const planted = render(requireValue(CARET_CONTROLS['dropdown']).markup)
		teardown.add(() => planted.remove())
		expect(
			measureCaretSpace(requireValue(planted.querySelector('[data-subject]')), '::after'),
		).toBeCloseTo(4.08, 1)
	})

	it('stands the status line of a sortable list, a tree, and a token field where status.md rules, inside 320 px', async () => {
		const [width, height] = [innerWidth, innerHeight]
		teardown.add(() => page.viewport(width, height))
		await page.viewport(320, 720)
		const cases: MatrixCase[] = []
		for (const [engine, { markup, settle, steps }] of Object.entries(STATUS_ENGINES))
			for (const [parent, box] of Object.entries(STATUS_PARENTS).filter(
				([name]) => name !== 'table' || markup.table,
			))
				for (const [sentence, path] of Object.entries(steps)) {
					const host = markup[parent] ?? markup.block ?? ''
					const root = render(`<div class="${box}">${host}${host}<p class="m-0">Yard</p></div>`)
					const scope = createVeneer(root, {
						plugins: [
							createVeneerDragPlugin({
								refuse: () =>
									'The dock is full until the crane leaves, so it takes no crate today.',
							}),
							createVeneerTreePlugin({ reorder: { refuse: ({ level }) => level !== 1 } }),
							createVeneerTaggerPlugin(),
						],
					})
					const written = createRecorder<readonly [readonly MutationRecord[]]>()
					const observer = new MutationObserver((records) => written.handler(records))
					try {
						const outputs = [...root.querySelectorAll<HTMLElement>(':scope > div > output')]
						const line = requireValue(outputs[0])
						const own = requireValue(line.previousElementSibling)
						const after = requireValue(root.querySelector('p'))
						observer.observe(line, { childList: true })
						for (const [act, place, value] of path) {
							const element = [
								...root.querySelectorAll<HTMLElement>('[data-step], [data-vn-tokens] button'),
							][place]
							STATUS_ACTS[act]?.(requireValue(element), value)
							await waitForDelay(settle)
						}
						const shown = line.getBoundingClientRect()
						const anchor = own.getBoundingClientRect()
						const stood = after.getBoundingClientRect()
						for (const output of outputs) output.style.setProperty('display', 'none', 'important')
						const bare = after.getBoundingClientRect()
						const count = written.calls
							.flat(2)
							.filter(({ addedNodes }) => addedNodes.length > 0).length
						const under =
							Math.abs(shown.left - anchor.left) < 1 &&
							shown.top >= anchor.bottom - 0.5 &&
							shown.top <= anchor.bottom + 8 &&
							shown.right <= innerWidth
						const line320 = shown.height > 1 ? 'shown' : 'hidden'
						cases.push({
							subject: { engine, parent, sentence },
							observed: {
								line: line320,
								next: stood.top === bare.top && stood.left === bare.left ? 'kept' : 'moved',
								...(line320 === 'shown' ? { place: under ? 'under' : 'away' } : {}),
								said: ['nothing', 'once'][count] ?? 'repeated',
							},
						})
					} finally {
						observer.disconnect()
						scope.destroy()
						root.remove()
					}
				}
		expect(cases).toHaveLength(47)
		expect(
			scanMatrixCases(
				filterMatrixRows(parseMatrix('status', statusMatrix), ({ section }) => section === 'Lines'),
				cases,
			),
		).toStrictEqual([])
	}, 120_000)

	it('turns each chevron in place as caret.md rules, beside one that turns with no shift', () => {
		const cases: MatrixCase[] = []
		const loose: number[] = []
		for (const control of ['summary', 'tree', 'expand']) {
			const { markup, caret } = requireValue(CARET_CONTROLS[control])
			for (const dir of ['ltr', 'rtl']) {
				for (const [turn, turned] of Object.entries({
					closed: markup,
					open: markup
						.replace('<details>', '<details open>')
						.replace('aria-expanded="false"', 'aria-expanded="true"'),
				})) {
					const fixture = render(`<div dir="${dir}">${turned}</div>`)
					teardown.add(() => fixture.remove())
					const subject = requireValue(fixture.querySelector('[data-subject]'))
					cases.push({
						subject: { control, dir, turn },
						observed: { ink: measureCaretOffset(subject, caret) < 0.1 ? 'centered' : 'aside' },
					})
				}
			}
			const planted = render(`<div class="planted">${markup}</div>`)
			teardown.add(() => planted.remove())
			const bare = adoptSheet(
				'.planted [data-subject]::before, .planted [data-subject]::after { transform: rotate(-45deg) !important }',
			)
			loose.push(measureCaretOffset(requireValue(planted.querySelector('[data-subject]')), caret))
			bare.release()
		}
		const matrix = filterMatrixRows(
			parseMatrix('caret', caretMatrix),
			(row) => row.section === 'Turn',
		)
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
		expect(loose.every((offset) => offset > 2)).toBe(true)
	})

	it.each(CONTRAST_LOOKS)(
		'lifts a danger outline button to 4.5:1 on the light and dark alerts at rest, hover, press, and focus, in $name',
		async (look) => {
			for (const surface of ['alert alert-light', 'alert alert-dark']) {
				const fixture = render(
					`<section data-bs-theme="${look.mode}" data-vn-theme="${look.pack ? 'onehalf' : 'default'}" class="bg-body text-body"><span tabindex="0">Park pointer</span><div class="${surface} contrast-outline"><button class="btn btn-outline-danger">Enabled</button><button class="btn btn-outline-danger" disabled>Disabled</button></div></section>`,
				)
				try {
					const button = requireValue(fixture.querySelector('button'))
					const disabled = requireValue(fixture.querySelector('button:disabled'))
					const backdrop = requireValue(
						parseCSSColor(readStyle(requireValue(button.parentElement), 'background-color')),
					)
					const label = `${look.name} ${surface}`
					expect.soft(readContrast(button), `${label} rest`).toBeGreaterThanOrEqual(4.5)
					expect
						.soft(
							measureContrast(
								requireValue(parseCSSColor(readStyle(button, 'border-top-color'))),
								backdrop,
							),
							`${label} boundary`,
						)
						.toBeGreaterThanOrEqual(3)
					const rest = readStyle(button, 'background-color')
					await page.getByRole('button', { name: 'Enabled', exact: true }).hover()
					const hover = readStyle(button, 'background-color')
					expect.soft(hover, `${label} hover fill`).not.toBe(rest)
					expect.soft(matchesColor(hover, backdrop), `${label} visible hover`).toBe(false)
					expect.soft(readContrast(button), `${label} hover`).toBeGreaterThanOrEqual(4.5)
					button.classList.add('active')
					expect.soft(readStyle(button, 'background-color'), `${label} active fill`).not.toBe(hover)
					expect.soft(readContrast(button), `${label} active`).toBeGreaterThanOrEqual(4.5)
					button.classList.remove('active')
					await page.getByText('Park pointer', { exact: true }).hover()
					requireValue(fixture.querySelector<HTMLElement>('span')).focus()
					await pressKeys('Tab')
					button.focus()
					expect.soft(readContrast(button), `${label} focus`).toBeGreaterThanOrEqual(4.5)
					expect
						.soft(readStyle(disabled, 'color'), `${label} disabled ink`)
						.not.toBe(readStyle(button, 'color'))
					expect
						.soft(Number(readStyle(disabled, 'opacity')), `${label} disabled opacity`)
						.toBeLessThan(1)
					button.blur()
				} finally {
					fixture.remove()
				}
			}
		},
	)

	it('lifts scoped outline ink and borders in every look and distinguishes interactive and disabled states', async () => {
		const fixture = render(
			'<section class="bg-body text-body"><span>Park pointer</span><div class="contrast-outline"><button class="btn btn-outline-secondary">Enabled</button><button class="btn btn-outline-secondary" disabled>Disabled</button></div><button class="btn btn-outline-secondary">Stock</button></section>',
		)
		teardown.add(() => fixture.remove())
		const surface = requireValue(fixture.firstElementChild)
		const [enabled, disabled, stock] = Array.from(fixture.querySelectorAll('button'))
		const button = requireValue(enabled)
		for (const pack of ['default', 'onehalf']) {
			surface.setAttribute('data-vn-theme', pack)
			for (const mode of ['light', 'dark']) {
				surface.setAttribute('data-bs-theme', mode)
				const ink = readContrast(button)
				const border = measureContrast(
					requireValue(parseCSSColor(readStyle(button, 'border-top-color'))),
					requireValue(parseCSSColor(readStyle(surface, 'background-color'))),
				)
				expect(ink, `${pack} ${mode} ink`).toBeGreaterThanOrEqual(4.5)
				expect(border, `${pack} ${mode} border`).toBeGreaterThanOrEqual(4.5)
				expect(readStyle(requireValue(disabled), 'color')).not.toBe(readStyle(button, 'color'))
				expect(Number(readStyle(requireValue(disabled), 'opacity'))).toBeLessThan(1)
				expect(
					matchesColor(
						readStyle(requireValue(stock), 'color'),
						readToken(requireValue(stock), '--vn-btn-outline-secondary-ink'),
					),
				).toBe(true)
				const rest = readStyle(button, 'background-color')
				await page.getByRole('button', { name: 'Enabled', exact: true }).hover()
				const hover = readStyle(button, 'background-color')
				expect(hover).not.toBe(rest)
				const hoverRatio = readContrast(button)
				expect(hoverRatio).toBeGreaterThanOrEqual(4.5)
				button.classList.add('active')
				expect(readStyle(button, 'background-color')).not.toBe(hover)
				const activeRatio = readContrast(button)
				expect(activeRatio).toBeGreaterThanOrEqual(4.5)
				button.classList.remove('active')
				await page.getByText('Park pointer', { exact: true }).hover()
				button.focus()
				// The scope lifts ink and borders only; focus keeps Bootstrap's own button shadow.
				expect(readStyle(button, 'outline-style')).toBe('none')
				expect(readStyle(button, 'box-shadow')).not.toBe('none')
				const [red, green, blue, alpha] = requireValue(
					parseCSSColor(readStyle(requireValue(disabled), 'color')),
				)
				const backdrop = requireValue(parseCSSColor(readStyle(surface, 'background-color')))
				const disabledRatio = measureContrast(
					blendColor(
						[red, green, blue, alpha * Number(readStyle(requireValue(disabled), 'opacity'))],
						backdrop,
					),
					backdrop,
				)
				console.info(
					'Outline ratios',
					JSON.stringify({
						pack,
						mode,
						ink,
						border,
						hover: hoverRatio,
						active: activeRatio,
						focus: readContrast(button),
						disabled: disabledRatio,
						stock: readContrast(requireValue(stock)),
					}),
				)
				button.blur()
			}
		}
	})

	it('moves a component by its own token on its element alone, a palette color by its -rgb twin, and a part with a mode of its own by a rule for the part, and keeps the ink of a role', () => {
		const readings = TOKEN_SCOPES.map(([selector, declaration, markup, property]) => {
			const adopted = adoptSheet(`${selector} { ${declaration}; }`)
			const part = markup.replace('%part%', 'data-part')
			const fixture = render(`<div data-depot>${part}</div><div>${part}</div>`)
			try {
				const [scoped, plain] = Array.from(fixture.querySelectorAll('[data-part]'), (element) =>
					readStyle(element, property),
				)
				return [selector, declaration, markup, property, scoped !== plain]
			} finally {
				fixture.remove()
				adopted.release()
			}
		})
		expect(readings).toStrictEqual(TOKEN_SCOPES.map((row) => [...row]))
	})

	it('reads each planted fault in its own list of the readPage fence of proof.md, and the classes that no sheet holds', async () => {
		const sheet = document.createElement('style')
		sheet.textContent = bootstrap + styles
		document.head.append(sheet)
		teardown.add(() => sheet.remove())
		const fence = requireValue(readSkillFences(proof).find(({ language }) => language === 'ts'))
		const address = URL.createObjectURL(new Blob([fence.code], { type: 'text/javascript' }))
		teardown.add(() => URL.revokeObjectURL(address))
		const { readPage }: { readonly readPage: () => string } = await import(
			/* @vite-ignore */ address
		)
		const clean =
			'<p>Dispatch</p><input class="form-control" aria-label="Vessel" autocomplete="off">'
		const fixture = render(clean)
		fixture.className = 'contrast-field'
		teardown.add(() => fixture.remove())
		const readings: Record<string, readonly string[]> = {}
		for (const [fault, markup] of Object.entries({
			none: '',
			class: '<p class="mood">Gate</p>',
			autocomplete: '<input class="form-control" aria-label="Port">',
			width: '<div style="width: 300vw">Wide</div>',
			region:
				'<div style="height: 40px; overflow: auto"><div style="height: 60px; overflow: auto"><div style="height: 200px">Tall</div></div></div>',
			ink: '<p style="color: #ddd; background: #fff">Pale</p>',
		})) {
			fixture.innerHTML = clean + markup
			const lists: Readonly<Record<string, unknown>> = JSON.parse(readPage())
			readings[fault] = Object.entries(lists)
				.filter(([, value]) => value !== 0 && !(Array.isArray(value) && value.length === 0))
				.map(([list]) => list)
		}
		expect(readings).toEqual({
			none: [],
			class: ['classes'],
			autocomplete: ['fields'],
			width: ['overflow'],
			region: ['scrollers', 'nested'],
			ink: ['faint'],
		})
		const names = [CLASS_NAMES, UNDECLARED_CLASS_NAMES].flatMap((tree) =>
			collectLeaves(tree).map(([, name]) => name),
		)
		fixture.innerHTML = `<div hidden class="${names.join(' ')}"></div>`
		const { classes }: { readonly classes: readonly string[] } = JSON.parse(readPage())
		expect(new Set(classes)).toEqual(new Set(['hide', 'modal-open', 'slide']))
	})

	it('applies responsive svh scales only from each Bootstrap breakpoint', async () => {
		teardown.add(() => page.viewport(1280, 720))
		for (const [breakpoint, width] of [
			['sm', 576],
			['md', 768],
			['lg', 992],
			['xl', 1200],
			['xxl', 1400],
		] as const) {
			const fixture = render(
				[25, 50, 75, 100]
					.map(
						(height) =>
							`<div class="svh-${breakpoint}-${height}"><div class="p-2">Natural</div></div>`,
					)
					.join('') + '<div><div class="p-2">Natural</div></div>',
			)
			try {
				for (const viewport of [width - 1, width, width + 1]) {
					await page.viewport(viewport, 800)
					const natural = requireValue(fixture.lastElementChild).getBoundingClientRect().height
					for (const [index, height] of [25, 50, 75, 100].entries()) {
						const part = requireValue(fixture.children[index])
						// No item, one item, and more items than the part holds.
						for (const count of [0, 1, 60]) {
							part.innerHTML = '<div class="p-2">Natural</div>'.repeat(count)
							expect(
								part.getBoundingClientRect().height,
								`${breakpoint} ${viewport} ${height} ${count}`,
							).toBe(viewport < width ? natural * count : height * 8)
						}
					}
				}
			} finally {
				fixture.remove()
			}
		}
	})

	it('lets flex children shrink only with the zero minimum utilities', () => {
		const fixture = render(
			'<div class="d-flex" style="width: 80px"><div class="min-w-0"><span class="text-nowrap">Long unbroken content</span></div></div><div class="d-flex flex-column" style="height: 20px"><div class="min-h-0"><div class="p-5">Tall</div></div></div>',
		)
		teardown.add(() => fixture.remove())
		for (const [name, property] of [
			['min-w-0', 'min-width'],
			['min-h-0', 'min-height'],
		]) {
			const child = requireValue(fixture.querySelector(`.${name}`))
			expect(readStyle(child, requireValue(property))).toBe('0px')
			const held =
				name === 'min-w-0'
					? child.getBoundingClientRect().width
					: child.getBoundingClientRect().height
			expect(held).toBe(name === 'min-w-0' ? 80 : 20)
			child.classList.remove(requireValue(name))
			expect(readStyle(child, requireValue(property))).toBe('auto')
			expect(
				name === 'min-w-0'
					? child.getBoundingClientRect().width
					: child.getBoundingClientRect().height,
			).toBeGreaterThan(held)
		}
	})

	it('floors a table-cell select at its widest option only with min-w-max and moves no cell of a table without one', () => {
		const options = ['Hardware', 'Software', 'Services', 'Protection', 'Other']
		const head = '<thead><tr><th class="w-100">Product</th><th>Type</th></tr></thead>'
		const fixture = render(
			`<table class="table" style="width: 600px">${head}<tbody><tr><td>Anvil</td><td><select class="form-select form-select-sm min-w-max">${options.map((option) => `<option>${option}</option>`).join('')}</select></td></tr></tbody></table>` +
				`<table class="table" style="width: 600px">${head}<tbody><tr><td>Anvil</td><td>Tools</td></tr></tbody></table>`,
		)
		teardown.add(() => fixture.remove())
		const select = requireValue(fixture.querySelector('select'))
		const cells = Array.from(
			requireValue(fixture.querySelectorAll('table')[1]).querySelectorAll('th, td'),
		)
		// The class floors the select at its widest option, whichever option is selected.
		const floored = options.map((option) => {
			select.value = option
			return select.getBoundingClientRect().width
		})
		expect(Math.min(...floored)).toBe(Math.max(...floored))
		expect(readInlineShortfall(select)).toBeLessThanOrEqual(0.5)
		const held = cells.map((cell) => cell.getBoundingClientRect().width)
		// Control: a sheet that neutralizes the rule leaves the select cut and moves no cell of the
		// table without a control.
		const neutral = adoptSheet('.min-w-max { min-width: auto }')
		try {
			expect(readInlineShortfall(select)).toBeGreaterThan(0.5)
			expect(cells.map((cell) => cell.getBoundingClientRect().width)).toEqual(held)
		} finally {
			neutral.release()
		}
		// Control: without the class the select falls to the header's width and cuts its widest option.
		select.classList.remove('min-w-max')
		expect(readInlineShortfall(select)).toBeGreaterThan(0.5)
		const cut = options.map((option) => {
			select.value = option
			return select.getBoundingClientRect().width
		})
		expect(Math.max(...cut)).toBeLessThan(requireValue(floored[0]))
		expect(cells.map((cell) => cell.getBoundingClientRect().width)).toEqual(held)
	})

	it('skins native progress with Bootstrap track geometry and mode tokens with a native forced-colors fallback', async () => {
		const fixture = render(
			'<section><progress value="35" max="100" aria-label="Route"></progress><div class="progress"><div class="progress-bar"></div></div></section>',
		)
		teardown.add(() => fixture.remove())
		const surface = requireValue(fixture.firstElementChild)
		const progress = requireValue(fixture.querySelector('progress'))
		const stock = requireValue(fixture.querySelector('.progress'))
		for (const pack of ['default', 'onehalf']) {
			surface.setAttribute('data-vn-theme', pack)
			for (const mode of ['light', 'dark']) {
				surface.setAttribute('data-bs-theme', mode)
				for (const property of ['height', 'border-radius', 'background-color'])
					expect(readStyle(progress, property), `${pack} ${mode} ${property}`).toBe(
						readStyle(stock, property),
					)
				expect(readStyle(progress, 'appearance')).toBe('none')
				expect(progress.position).toBe(0.35)
			}
		}
		await stageMedia({ forced: true })
		expect(readStyle(progress, 'appearance')).toBe('none')
		expect(readStyle(progress, 'forced-color-adjust')).toBe('none')
		expect(readStyle(progress, 'border-top-style')).toBe('solid')
		expect(readStyle(progress, 'border-top-width')).toBe('1px')
		expect(
			matchesColor(
				readStyle(progress, 'border-top-color'),
				requireValue(parseCSSColor('CanvasText')),
			),
		).toBe(true)
	})

	it('keeps a quiet both-ways sort cue at rest and a stable header width across sort states', () => {
		const fixture = render(buildSortTable('light'))
		teardown.add(() => fixture.remove())
		const header = requireValue(fixture.querySelector('th'))
		const button = requireValue(header.querySelector('button'))
		const width = button.getBoundingClientRect().width
		expect(readSortMark(button).content).toBe('""')
		expect(readStyle(button, 'border-top-width', '::after')).not.toBe('0px')
		expect(readStyle(button, 'border-bottom-width', '::after')).not.toBe('0px')
		for (const value of ['ascending', 'descending', 'none']) {
			header.setAttribute('aria-sort', value)
			expect(button.getBoundingClientRect().width).toBe(width)
			expect(readSortMark(button).vertex).toBe(
				value === 'ascending' ? 'up' : value === 'descending' ? 'down' : undefined,
			)
		}
		requireValue(fixture.querySelector('table')).removeAttribute('data-vn-table')
		expect(readSortMark(button).content).toBe('none')
	})

	it('presents every listbox kind by its anatomy: a popup under its field at its width that stays there below 36rem while three rows fit, and the palette list in flow', async () => {
		// The presenting kinds are the engines whose code, outside comments, constructs the listbox.
		const sources = import.meta.glob<string>('../../../src/browser/Veneer*.ts', {
			query: '?raw',
			import: 'default',
			eager: true,
		})
		const kinds = Object.entries(sources)
			.filter(([, source]) =>
				source.replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//gu, '').includes('new VeneerListbox('),
			)
			.map(([path]) => path.slice(path.lastIndexOf('/Veneer') + 7, -3).toLowerCase())
			.sort()
		expect(kinds).toStrictEqual(['autocomplete', 'combobox', 'palette', 'tagger'])
		// Control: the engine's own example constructs it inside a comment, which the census skips.
		expect(sources['../../../src/browser/VeneerListbox.ts']).toContain('new VeneerListbox(')
		const width = innerWidth
		const height = innerHeight
		teardown.add(() => page.viewport(width, height))
		const readings: string[] = []
		// At 844 the field sits 380 px down, with the list's room below it. At 580 and at 574 the
		// field leaves 150 px beneath it, which holds three touch rows and no whole list. Only the
		// short-viewport rule, under 36rem (576 px), keeps the popup there and shrinks it; at 580, its
		// control, a list taller than that room flips above its field, and the tagger's shorter list stays.
		for (const room of [844, 580, 574]) {
			await page.viewport(390, room)
			// Control: a planted host the sheet does not name holds an anatomy the contract accepts.
			for (const kind of [...kinds, 'planted']) {
				const fixture =
					kind === 'combobox'
						? renderComboboxFixture()
						: kind === 'tagger'
							? renderTagsFixture()
							: kind === 'palette'
								? renderPaletteFixture()
								: renderListboxFixture(kind === 'planted' ? { marker: 'data-vn-planted' } : {})
				fixture.root.setAttribute('style', 'position:absolute;top:0;left:16px;width:358px')
				const engine =
					kind === 'combobox'
						? createVeneerCombobox(fixture.host)
						: kind === 'tagger'
							? createVeneerTagger(fixture.host)
							: kind === 'palette'
								? createVeneerPalette(fixture.host)
								: kind === 'autocomplete'
									? createVeneerAutocomplete(fixture.host)
									: undefined
				try {
					const offset = fixture.host.getBoundingClientRect()
					fixture.root.style.top = `${room === 844 ? 380 : room - 152 - Math.ceil(offset.bottom)}px`
					const anatomy = readListboxAnatomy(fixture.host)
					const unhosted = engine === undefined ? fixture.frame : undefined
					unhosted?.showPopover()
					const shown = engine !== undefined && 'show' in engine ? engine : undefined
					shown?.show()
					await waitForFrame()
					await waitForFrame()
					const field = fixture.host.getBoundingClientRect()
					const box = fixture.frame.getBoundingClientRect()
					const bounded = box.height > 0 && box.height <= 256
					const aligned = box.left === field.left && box.width === field.width
					const side = !fixture.frame.matches(':popover-open')
						? 'closed'
						: aligned && bounded && box.top === field.bottom + 2
							? 'below'
							: aligned && bounded && box.bottom === field.top - 2
								? 'above'
								: 'detached'
					readings.push(
						`${room} ${kind} ${anatomy.frame.hasAttribute('popover') ? 'popover' : 'list'} ${anatomy.frame === fixture.frame} ${readStyle(fixture.frame, 'position')} ${side}`,
					)
				} finally {
					engine?.destroy()
					fixture.root.remove()
				}
			}
		}
		expect(readings).toStrictEqual([
			'844 autocomplete popover true fixed below',
			'844 combobox popover true fixed below',
			'844 palette list true static closed',
			'844 tagger popover true fixed below',
			'844 planted popover true absolute detached',
			'580 autocomplete popover true fixed above',
			'580 combobox popover true fixed above',
			'580 palette list true static closed',
			'580 tagger popover true fixed below',
			'580 planted popover true absolute detached',
			'574 autocomplete popover true fixed below',
			'574 combobox popover true fixed below',
			'574 palette list true static closed',
			'574 tagger popover true fixed below',
			'574 planted popover true absolute detached',
		])
	})
})

describe('style additions in the published cascade', () => {
	afterEach(() => teardown.destroy())

	beforeEach(() => {
		for (const text of [bootstrap, styles, themes]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
	})

	// S15
	it('keeps flush geometry, a contrasting rest edge, focus paint, text states, and a dashed changed edge that yields to focus, read-only, and disabled', async () => {
		await stageMedia({ motion: false })
		teardown.add(() => releaseMedia())
		for (const look of CONTRAST_LOOKS) {
			const fixture = renderContrastLook(
				look,
				'',
				'<input class="form-control form-control-flush" aria-label="Route" value="North pier"><input class="form-control" aria-label="Stock" value="North pier">',
			)
			teardown.add(() => fixture.remove())
			const input = requireValue(fixture.querySelector('input'))
			const stock = requireValue(fixture.querySelectorAll('input')[1])
			const surface = requireValue(parseCSSColor(readToken(input, '--bs-body-bg')))
			const edge = requireValue(parseCSSColor(readStyle(input, 'border-bottom-color')))
			expect(
				measureContrast(blendColor(edge, surface), surface),
				`${look.name}`,
			).toBeGreaterThanOrEqual(3)
			expect(readStyle(input, 'padding')).toBe(readStyle(stock, 'padding'))
			const height = input.getBoundingClientRect().height
			expect(readStyle(input, 'border-top-left-radius'), `${look.name} rest radius`).toBe('0px')
			await page.elementLocator(input).hover()
			expect(readStyle(input, 'border-top-left-radius'), `${look.name} hover radius`).toBe(
				readStyle(stock, 'border-top-left-radius'),
			)
			expect(
				matchesColor(readStyle(input, 'border-top-color'), readToken(input, '--bs-border-color')),
				`${look.name} hover box`,
			).toBe(true)
			input.focus()
			expect(readStyle(input, 'border-top-left-radius'), `${look.name} focus radius`).toBe(
				readStyle(stock, 'border-top-left-radius'),
			)
			expect(
				matchesColor(
					readStyle(input, 'border-top-color'),
					readToken(input, '--vn-form-focus-border'),
				),
				`${look.name} focus box`,
			).toBe(true)
			expect(
				matchesColor(
					readStyle(input, 'border-bottom-color'),
					readToken(input, '--vn-form-focus-border'),
				),
			).toBe(true)
			expect(readStyle(input, 'box-shadow')).not.toBe('none')
			input.blur()
			for (const attribute of ['readonly', 'disabled']) {
				input.setAttribute(attribute, '')
				expect(input.getBoundingClientRect().height).toBe(height)
				expect(readStyle(input, 'background-color')).toBe('rgba(0, 0, 0, 0)')
				expect(readStyle(input, 'border-bottom-color')).toBe('rgba(0, 0, 0, 0)')
				input.removeAttribute(attribute)
			}
		}
		// The changed mark is set by hand on fixtures that carry no form engine and no `data-vn-form`
		// host, so the rule must key on the marked control itself. A plain field carrying the attribute
		// paints as stock.
		await parkPointer()
		const changed =
			'<input class="form-control form-control-flush" data-state="changed" data-vn-changed value="NP-16" aria-label="Changed berth"><input class="form-control form-control-flush" data-state="saved" value="NP-14" aria-label="Saved berth"><table class="table"><tbody><tr><td><input class="form-control form-control-flush" data-state="cell" data-vn-changed value="0.95" aria-label="Changed price"></td></tr></tbody></table><input class="form-control" data-state="plain" data-vn-changed value="NP-16" aria-label="Plain changed berth"><input class="form-control" data-state="stock" value="NP-14" aria-label="Plain saved berth">'
		for (const look of CONTRAST_LOOKS) {
			const fixture = renderSurfaceLook(look, '', changed)
			teardown.add(() => fixture.remove())
			for (const surface of fixture.querySelectorAll<HTMLElement>('[data-surface]')) {
				const saved = requireValue(surface.querySelector('[data-state="saved"]'))
				for (const input of surface.querySelectorAll<HTMLElement>(
					'.form-control-flush[data-vn-changed]',
				)) {
					const label = `${look.name} ${surface.dataset.surface} ${input.dataset.state}`
					expect
						.soft(
							matchesColor(
								readStyle(input, 'border-bottom-color'),
								readToken(input, '--bs-warning-text-emphasis'),
							),
							`${label} changed edge color`,
						)
						.toBe(true)
					expect
						.soft(readStyle(input, 'border-bottom-style'), `${label} changed edge style`)
						.toBe('dashed')
					const backdrop = readBackdrop(input, CANVAS_COLOR)
					const edge = requireValue(parseCSSColor(readStyle(input, 'border-bottom-color')))
					expect
						.soft(
							measureContrast(blendColor(edge, backdrop), backdrop),
							`${label} changed edge contrast`,
						)
						.toBeGreaterThanOrEqual(3)
					for (const property of ['padding', 'border-bottom-width', 'box-shadow'])
						expect
							.soft(readStyle(input, property), `${label} ${property}`)
							.toBe(readStyle(saved, property))
					expect
						.soft(input.getBoundingClientRect().height, `${label} height`)
						.toBe(saved.getBoundingClientRect().height)
				}
				const plain = requireValue(surface.querySelector('[data-state="plain"]'))
				const stock = requireValue(surface.querySelector('[data-state="stock"]'))
				for (const property of ['border-bottom-color', 'border-bottom-style', 'border-top-color'])
					expect
						.soft(
							readStyle(plain, property),
							`${look.name} ${surface.dataset.surface} plain ${property}`,
						)
						.toBe(readStyle(stock, property))
			}
			const input = requireValue(
				fixture.querySelector<HTMLInputElement>('[data-surface="body"] [data-state="changed"]'),
			)
			try {
				await page.elementLocator(input).hover()
				expect
					.soft(readStyle(input, 'border-bottom-style'), `${look.name} hover edge style`)
					.toBe('dashed')
				expect
					.soft(
						matchesColor(
							readStyle(input, 'border-bottom-color'),
							readToken(input, '--bs-warning-text-emphasis'),
						),
						`${look.name} hover edge color`,
					)
					.toBe(true)
				expect
					.soft(
						matchesColor(
							readStyle(input, 'border-top-color'),
							readToken(input, '--bs-border-color'),
						),
						`${look.name} hover box`,
					)
					.toBe(true)
			} finally {
				await parkPointer()
			}
			input.focus()
			expect
				.soft(readStyle(input, 'border-bottom-style'), `${look.name} focus edge style`)
				.toBe('solid')
			for (const side of ['top', 'right', 'bottom', 'left'])
				expect
					.soft(
						matchesColor(
							readStyle(input, `border-${side}-color`),
							readToken(input, '--vn-form-focus-border'),
						),
						`${look.name} focus ${side}`,
					)
					.toBe(true)
			expect.soft(readStyle(input, 'box-shadow'), `${look.name} focus ring`).not.toBe('none')
			input.blur()
			expect
				.soft(readStyle(input, 'border-bottom-style'), `${look.name} blur edge style`)
				.toBe('dashed')
			for (const attribute of ['readonly', 'disabled']) {
				input.setAttribute(attribute, '')
				expect
					.soft(readStyle(input, 'border-bottom-color'), `${look.name} ${attribute} edge`)
					.toBe('rgba(0, 0, 0, 0)')
				input.removeAttribute(attribute)
			}
			// A control inside a disabled fieldset is disabled without carrying the attribute itself.
			const held = renderContrastLook(
				look,
				'',
				'<fieldset disabled><input class="form-control form-control-flush" data-vn-changed value="NP-16" aria-label="Held changed berth"></fieldset>',
			)
			teardown.add(() => held.remove())
			const fieldset = requireValue(held.querySelector('input'))
			expect([fieldset.matches(':disabled'), fieldset.hasAttribute('disabled')]).toEqual([
				true,
				false,
			])
			expect
				.soft(readStyle(fieldset, 'border-bottom-color'), `${look.name} disabled fieldset edge`)
				.toBe('rgba(0, 0, 0, 0)')
		}
		// Forced colors replace every color, so the dashed style alone tells a changed field apart.
		await stageMedia({ forced: true })
		const forced = render(changed)
		teardown.add(() => forced.remove())
		expect
			.soft(
				readStyle(
					requireValue(forced.querySelector('[data-state="changed"]')),
					'border-bottom-style',
				),
				'forced changed edge style',
			)
			.toBe('dashed')
		expect
			.soft(
				readStyle(
					requireValue(forced.querySelector('[data-state="saved"]')),
					'border-bottom-style',
				),
				'forced rest edge style',
			)
			.toBe('solid')
	})

	// S6
	it('draws one chevron for a summary, a tree row, and a table detail toggle, turning over 0.2s and not at all under reduced motion', async () => {
		teardown.add(() => releaseMedia())
		const fixture = render(
			'<details><summary>Departure</summary><p>North pier</p></details><div class="list-group" role="tree" aria-label="Folders" data-vn-tree><div class="list-group-item" role="treeitem" aria-level="1" aria-expanded="false">Projects</div></div><table data-vn-table><tbody><tr data-table-key="a"><td><button type="button" data-table-expand aria-expanded="false">Details</button></td></tr></tbody></table>',
		)
		teardown.add(() => fixture.remove())
		const details = requireValue(fixture.querySelector('details'))
		const row = requireValue(fixture.querySelector<HTMLElement>('[role="treeitem"]'))
		const toggle = requireValue(fixture.querySelector<HTMLElement>('button[data-table-expand]'))
		const marks = [
			[requireValue(details.querySelector('summary')), '::before'],
			[row, '::before'],
			[toggle, '::after'],
		] as const
		const geometry = [
			'inline-size',
			'block-size',
			'border-top-width',
			'border-right-width',
			'border-bottom-width',
			'border-left-width',
			'border-right-style',
			'border-bottom-style',
		]
		for (const [element, pseudo] of marks) {
			expect(geometry.map((property) => readStyle(element, property, pseudo))).toEqual([
				'7px',
				'7px',
				'0px',
				'2px',
				'2px',
				'0px',
				'solid',
				'solid',
			])
			// The stroke takes the text color of the control it marks.
			expect(
				matchesColor(readStyle(element, 'border-right-color', pseudo), readStyle(element, 'color')),
			).toBe(true)
		}
		await stageMedia({ motion: true })
		for (const [element, pseudo] of marks)
			expect(
				['transition-property', 'transition-duration', 'transition-timing-function'].map(
					(property) => readStyle(element, property, pseudo),
				),
			).toEqual(['transform', '0.2s', 'ease-in-out'])
		const content = getComputedStyle(details, '::details-content')
		expect([content.transitionDuration, content.transitionTimingFunction]).toEqual([
			'0.35s, 0.35s',
			'ease, ease',
		])
		await stageMedia({ motion: false })
		for (const [element, pseudo] of marks)
			expect(readStyle(element, 'transition-duration', pseudo)).toBe('0s')
		expect(getComputedStyle(details, '::details-content').transitionDuration).toBe('0s')
		// Control: opening turns each chevron away from its closed transform, at once without motion.
		const closed = marks.map(([element, pseudo]) => readStyle(element, 'transform', pseudo))
		details.open = true
		row.setAttribute('aria-expanded', 'true')
		toggle.setAttribute('aria-expanded', 'true')
		for (const [index, [element, pseudo]] of marks.entries())
			expect(readStyle(element, 'transform', pseudo)).not.toBe(closed[index])
		await stageMedia({ forced: true })
		// Forced colors keep the border stroke, which the system text color paints.
		for (const [element, pseudo] of marks) {
			expect(readStyle(element, 'border-right-style', pseudo)).toBe('solid')
			expect(readStyle(element, 'border-right-width', pseudo)).toBe('2px')
		}
	})

	// S7
	it('gives native meters progress tokens and semantic emphasis paints in every look', async () => {
		const sheet = adoptSheet(styles)
		teardown.add(() => sheet.release())
		for (const look of CONTRAST_LOOKS) {
			const fixture = renderContrastLook(
				look,
				'',
				'<meter min="0" max="100" low="30" high="70" optimum="90" value="80" aria-label="Capacity">80%</meter>',
			)
			teardown.add(() => fixture.remove())
			const meter = requireValue(fixture.querySelector('meter'))
			expect(readStyle(meter, 'appearance')).toBe('none')
			expect(readToken(meter, '--bs-progress-height')).toBe('1rem')
			expect((await readAccessibilityNode(meter)).role).toBe('meter')
			const surface = requireValue(parseCSSColor(readToken(meter, '--bs-secondary-bg')))
			for (const [state, key] of Object.entries({
				optimum: 'success',
				suboptimum: 'warning',
				'even-less-good': 'danger',
			})) {
				const declared = readSequences(sheet.sheet).normal.filter(
					({ selector, property }) =>
						selector.includes(`::-webkit-meter-${state}-value`) &&
						!selector.includes('.rating') &&
						property === 'background-color',
				)
				const own =
					look.mode === 'light'
						? declared.filter(({ selector }) => !selector.includes('dark'))
						: declared.filter(
								({ selector }) => selector.includes('dark') && !selector.includes('light'),
							)
				const fill = requireValue(own.at(-1)).value
				const token = requireValue(/var\((--[a-z-]+)\)/u.exec(fill)?.at(1))
				const color = requireValue(parseCSSColor(readToken(meter, token)))
				expect(
					measureContrast(color, surface),
					`${look.name} ${key} ${token}`,
				).toBeGreaterThanOrEqual(3)
				const solid = look.mode === 'light' ? ['success', 'danger'] : ['warning']
				expect(token, `${look.name} ${key}`).toBe(
					solid.includes(key) ? `--bs-${key}` : `--bs-${key}-text-emphasis`,
				)
			}
			expect(getComputedStyle(meter).boxShadow, `${look.name} track`).toBe('none')
			expect(getComputedStyle(meter, '::-webkit-meter-bar').boxShadow, `${look.name} bar`).toBe(
				'none',
			)
		}
		for (const state of ['optimum', 'suboptimum', 'even-less-good']) {
			expect(
				readSequences(sheet.sheet).normal.some(
					({ selector, property, value }) =>
						selector.includes(`::-webkit-meter-${state}-value`) &&
						property === 'background-image' &&
						value === 'none',
				),
			).toBe(true)
		}
		expect(
			readSequences(sheet.sheet).normal.some(
				({ selector, property }) =>
					selector.includes('meter') &&
					(property === 'box-shadow' || property === '--bs-progress-box-shadow'),
			),
		).toBe(false)
	})

	// S7
	it('paints each native meter fill down the full height of its track in light and dark at native scale', async () => {
		// The bounds put each value in a range of its own, and the range picks the color.
		const ranges = [
			[80, '--bs-success', '--bs-success-text-emphasis'],
			[50, '--bs-warning-text-emphasis', '--bs-warning'],
			[10, '--bs-danger', '--bs-danger-text-emphasis'],
		] as const
		for (const [look, [value, light, dark]] of CONTRAST_LOOKS.filter(({ pack }) => !pack).flatMap(
			(each) => ranges.map((range) => [each, range] as const),
		)) {
			const fixture = renderContrastLook(
				look,
				'',
				// A flex item sits on a whole pixel; an inline meter sits on its host font's baseline.
				`<div class="d-flex"><meter min="0" max="100" low="30" high="70" optimum="90" value="${value}" aria-label="Capacity">${value}%</meter></div>`,
			)
			teardown.add(() => fixture.remove())
			const meter = requireValue(fixture.querySelector('meter'))
			// Chromium exposes no geometry for a meter pseudo-element, so the shot's pixels are read.
			const shot = requireValue(
				await paintImage(await page.screenshot({ element: meter, save: false })),
			)
			const { width, height } = shot.canvas
			// Native scale: the shot holds the meter's box at one device pixel per CSS pixel.
			expect(height, `${look.name} scale`).toBe(
				meter.getBoundingClientRect().height * devicePixelRatio,
			)
			// The value paints the fill across its share of the width; the track shows past it. Each height
			// counts the rows of one column that paint its color.
			const fill = readToken(meter, look.mode === 'light' ? light : dark)
			const track = readStyle(meter, 'background-color')
			const filled = shot.getImageData(Math.floor((width * value) / 200), 0, 1, height).data
			const bare = shot.getImageData(Math.floor(width * 0.95), 0, 1, height).data
			const rows = Array.from({ length: height }, (_, row) => row * 4)
			expect(
				{
					track: rows.filter((index) =>
						matchesColor(`rgb(${Array.from(bare.subarray(index, index + 3)).join(', ')})`, track),
					).length,
					fill: rows.filter((index) =>
						matchesColor(`rgb(${Array.from(filled.subarray(index, index + 3)).join(', ')})`, fill),
					).length,
				},
				`${look.name} heights at ${value}`,
			).toStrictEqual({ track: height, fill: height })
		}
	})

	// N4
	it('paints current navigation, pages, and list items like active while false and empty stay at rest', () => {
		for (const [parent, child, tag] of [
			['nav nav-pills', 'nav-link', 'a'],
			['nav nav-tabs', 'nav-link', 'a'],
			['nav nav-underline', 'nav-link', 'a'],
			['pagination', 'page-link', 'a'],
			['list-group', 'list-group-item', 'li'],
			['navbar navbar-nav', 'nav-link', 'a'],
			['dropdown-menu d-block position-static', 'dropdown-item', 'a'],
		]) {
			const fixture = render(
				`<div class="${parent}"><${tag} class="${child}" aria-current="step">Current</${tag}><${tag} class="${child} active">Active</${tag}><${tag} class="${child}" aria-current="false">False</${tag}><${tag} class="${child}" aria-current="">Empty</${tag}><${tag} class="${child}">Rest</${tag}></div>`,
			)
			teardown.add(() => fixture.remove())
			const [current, active, falseItem, empty, rest] = Array.from(
				requireValue(fixture.firstElementChild).children,
			).map((element) =>
				['color', 'background-color', 'border-bottom-color', 'font-weight'].map((property) =>
					readStyle(element, property),
				),
			)
			expect(current, `${parent}`).toEqual(active)
			expect(falseItem, `${parent}`).toEqual(rest)
			expect(empty, `${parent}`).toEqual(rest)
			expect(current, `${parent}`).not.toEqual(rest)
		}
	})

	// S5
	it('derives completed steps from the current step and keeps authored state text', async () => {
		const fixture = render(
			'<ol class="list-group list-group-numbered list-group-horizontal-sm steps"><li class="list-group-item">Booked<span class="visually-hidden"> Completed</span></li><li class="list-group-item" aria-current="step">Loading</li><li class="list-group-item">Delivered</li></ol>',
		)
		teardown.add(() => fixture.remove())
		const [done, current, future] = Array.from(fixture.querySelectorAll('li'))
		const doneItem = requireValue(done)
		const currentItem = requireValue(current)
		const futureItem = requireValue(future)
		// The current step takes the solid current paint Bootstrap's `.active` draws, at the rest weight.
		expect(matchesTokenColor(currentItem, 'color', '--bs-list-group-active-color')).toBe(true)
		expect(matchesTokenColor(currentItem, 'background-color', '--bs-list-group-active-bg')).toBe(
			true,
		)
		expect(
			matchesTokenColor(currentItem, 'border-top-color', '--bs-list-group-active-border-color'),
		).toBe(true)
		expect(readStyle(currentItem, 'font-weight')).toBe(readStyle(doneItem, 'font-weight'))
		// A completed step keeps body ink, no fill, and a success check mask beside its hidden word.
		expect(matchesTokenColor(doneItem, 'color', '--bs-body-color')).toBe(true)
		expect(readStyle(doneItem, 'background-color')).toBe(readStyle(futureItem, 'background-color'))
		const check = getComputedStyle(doneItem, '::after')
		expect(check.content).toBe('""')
		expect(check.maskImage).toContain('data:image/svg+xml')
		expect(
			matchesColor(check.backgroundColor, readToken(doneItem, '--bs-success-text-emphasis')),
		).toBe(true)
		expect(check.width).toBe(readStyle(doneItem, 'font-size'))
		expect(readText(doneItem)).toContain('Completed')
		// A later step reads in the secondary color and draws no check.
		expect(matchesTokenColor(futureItem, 'color', '--bs-secondary-color')).toBe(true)
		expect(getComputedStyle(futureItem, '::after').content).toBe('none')
		// Invalid keeps the danger triad.
		futureItem.setAttribute('aria-invalid', 'true')
		expect(matchesTokenColor(futureItem, 'color', '--bs-danger-text-emphasis')).toBe(true)
		expect(matchesTokenColor(futureItem, 'background-color', '--bs-danger-bg-subtle')).toBe(true)
		currentItem.removeAttribute('aria-current')
		expect(getComputedStyle(doneItem, '::after').content).toBe('none')
		expect(readStyle(doneItem, 'font-weight')).toBe(readStyle(currentItem, 'font-weight'))
	})

	// S2
	it('gives each status a distinct glyph, theme token, 1em box, and accessible name', async () => {
		const marks = THEME_KEYS.map(
			(key) => `<span class="status-dot status-dot-${key}" role="img" aria-label="${key}"></span>`,
		).join('')
		const named = render(marks)
		teardown.add(() => named.remove())
		for (const mark of named.children)
			expect((await readAccessibilityNode(mark)).name).toBe(mark.getAttribute('aria-label'))
		for (const look of CONTRAST_LOOKS) {
			const fixture = renderContrastLook(look, '', marks)
			teardown.add(() => fixture.remove())
			const shapes = new Set<string>()
			for (const mark of fixture.querySelectorAll('[role="img"]')) {
				const key = requireValue(mark.getAttribute('aria-label'))
				const sign = getComputedStyle(mark, '::before')
				shapes.add(readToken(mark, '--vn-status-icon'))
				expect(readStyle(mark, 'mask-image')).toContain('data:image/svg+xml')
				expect(readStyle(mark, 'clip-path')).toBe('none')
				expect(
					matchesColor(
						readStyle(mark, 'background-color'),
						readToken(mark, NEUTRAL_MARKS.has(key) ? `--bs-${key}-text-emphasis` : `--bs-${key}`),
					),
				).toBe(true)
				// A sign wears the ink a badge of its key wears, and a mark with no sign paints none.
				expect(readToken(mark, '--vn-status-shape') !== '', `${look.name} ${key} shape`).toBe(
					MARK_INKS.has(key),
				)
				expect(
					matchesColor(
						sign.backgroundColor,
						MARK_INKS.has(key) ? readToken(mark, requireValue(MARK_INKS.get(key))) : 'transparent',
					),
					`${look.name} ${key} sign`,
				).toBe(true)
				expect(readStyle(mark, 'width')).toBe(readStyle(mark, 'font-size'))
				expect(readStyle(mark, 'height')).toBe(readStyle(mark, 'font-size'))
			}
			expect(shapes.size).toBe(THEME_KEYS.length)
			// A sign reads on its own shape on any surface, and a mark with no sign reads on the page.
			for (const mark of fixture.querySelectorAll('[data-surface="body"] [role="img"]')) {
				const key = requireValue(mark.getAttribute('aria-label'))
				expect(readMarkContrast(mark), `${look.name} ${key}`).toBeGreaterThanOrEqual(
					MARK_INKS.has(key) ? 4.5 : 3,
				)
			}
		}
	})

	it('draws for each status the picture of Bootstrap Icons that holds its sign, and no sign under a live or a small mark', () => {
		const icons = import.meta.glob<string>(
			'../../../node_modules/bootstrap-icons/icons/{circle,*-circle-fill,*triangle-fill,*octagon-fill}.svg',
			{ query: '?raw', import: 'default', eager: true },
		)
		const pictures: Readonly<Record<string, string | undefined>> = {
			...Object.fromEntries(
				Object.entries(icons).map(([path, text]) => [
					path.replace(/^.*\/|\.svg$/gu, ''),
					/ d="([^"]+)"/u.exec(text)?.[1],
				]),
			),
			'circle-fill': MARK_DISC,
		}
		expect(pictures['dash-circle-fill']?.startsWith(MARK_DISC)).toBe(true)
		const drawn = THEME_KEYS.map((key) =>
			render(
				`<i class="status-dot status-dot-${key}"></i><i class="status-dot status-dot-live status-dot-${key}"></i><i class="status-dot status-dot-sm status-dot-${key}"></i>`,
			),
		)
		for (const fixture of drawn) teardown.add(() => fixture.remove())
		expect(
			drawn.map(({ children }) =>
				Array.from(children, (mark) =>
					[getComputedStyle(mark), getComputedStyle(mark, '::before')].map((part) => ({
						paths: Array.from(part.maskImage.matchAll(/ d='([^']+)'/gu), (match) => match[1]),
						clear: part.backgroundColor === 'rgba(0, 0, 0, 0)',
					})),
				),
			),
		).toStrictEqual(
			THEME_KEYS.map((key) => {
				const [icon, shape = icon] = requireValue(MARK_PICTURES[key])
				// The sign is its shape less its icon, and the part that would hold it stays clear with none.
				const sign = Array.from(new Set([shape, icon]), (name) => requireValue(pictures[name]))
				return [
					[
						{ paths: [requireValue(pictures[shape])], clear: false },
						{ paths: sign, clear: shape === icon },
					],
					[
						{ paths: [], clear: true },
						{ paths: [], clear: false },
					],
					[
						{ paths: [MARK_DISC], clear: false },
						{ paths: [MARK_DISC], clear: true },
					],
				]
			}),
		)
	})

	// S2
	it('draws each status in one emphasis ink on the tinted surface of a role and in two parts on a plain one', () => {
		for (const look of CONTRAST_LOOKS) {
			const fixture = renderContrastLook(
				look,
				'',
				THEME_KEYS.map(
					(key) =>
						`<div class="alert alert-${key}" data-key="${key}"><span class="status-dot status-dot-${key}"></span></div><span class="badge bg-${key}-subtle text-${key}-emphasis" data-key="${key}"><span class="status-dot status-dot-${key}"></span></span>`,
				).join(''),
			)
			teardown.add(() => fixture.remove())
			const homes = [...fixture.querySelectorAll('[data-key]')]
			// Each home stands on the body and on the tertiary surface.
			expect(homes).toHaveLength(THEME_KEYS.length * 2 * 2)
			for (const home of homes) {
				const key = requireValue(home.getAttribute('data-key'))
				const dot = requireValue(home.querySelector('.status-dot'))
				expect(readToken(dot, '--vn-status-shape'), `${look.name} ${home.className}`).toBe('')
				expect(
					matchesColor(
						readStyle(dot, 'background-color'),
						readToken(dot, `--bs-${key}-text-emphasis`),
					),
					`${look.name} ${home.className}`,
				).toBe(true)
				expect(readMarkContrast(dot), `${look.name} ${home.className}`).toBeGreaterThanOrEqual(3)
			}
			// The same mark in a toast or a callout stands on a plain surface.
			const plain = render(
				'<div class="toast show"><span class="status-dot status-dot-warning"></span></div><div class="callout callout-warning"><span class="status-dot status-dot-warning"></span></div>',
			)
			teardown.add(() => plain.remove())
			const marks = [...plain.querySelectorAll('.status-dot')]
			expect(marks).toHaveLength(2)
			expect(marks.map((mark) => readToken(mark, '--vn-status-shape'))).not.toContain('')
		}
	})

	it('draws a small mark as a plain disc of half the size on the middle of its line, for every key and none', () => {
		const fixture = render(
			['', ...THEME_KEYS.map((key) => `status-dot-${key}`)]
				.map((name) => `<p><span class="status-dot status-dot-sm ${name}"></span> Harbor</p>`)
				.join(''),
		)
		teardown.add(() => fixture.remove())
		const marks = [...fixture.querySelectorAll('.status-dot-sm')]
		expect(marks).toHaveLength(THEME_KEYS.length + 1)
		expect(new Set(marks.map((mark) => readStyle(mark, 'mask-image'))).size).toBe(1)
		for (const mark of marks) {
			const box = mark.getBoundingClientRect()
			const line = requireValue(mark.parentElement).getBoundingClientRect()
			expect(box.width).toBe(parseFloat(readStyle(mark, 'font-size')) / 2)
			expect(box.height).toBe(box.width)
			expect(
				Math.abs(box.top + box.height / 2 - (line.top + line.height / 2)),
				`${mark.className}`,
			).toBeLessThanOrEqual(1.5)
			expect(readToken(mark, '--vn-status-shape')).toBe('')
			expect(getComputedStyle(mark, '::before').backgroundColor).toBe('rgba(0, 0, 0, 0)')
		}
	})

	it('pulses the ring of a live mark three times within five seconds, rests it, and holds it still under reduced motion', async () => {
		teardown.add(() => releaseMedia())
		const fixture = render(
			'<span class="status-dot status-dot-live status-dot-success"></span><span class="status-dot status-dot-live"></span>',
		)
		teardown.add(() => fixture.remove())
		for (const mark of fixture.children) {
			const [pulse, ...rest] = mark.getAnimations({ subtree: true })
			expect(rest).toStrictEqual([])
			const { duration, iterations } = requireValue(requireValue(pulse).effect).getComputedTiming()
			expect(iterations).toBe(3)
			expect(Number(duration) * 3).toBeLessThan(5000)
			requireValue(pulse).finish()
			const [disc, ring] = ['::before', '::after'].map((part) => getComputedStyle(mark, part))
			expect([requireValue(disc).scale, requireValue(ring).scale]).toStrictEqual(['0.5', 'none'])
			expect(requireValue(ring).opacity).toBe('0.3')
			expect(requireValue(ring).backgroundColor).toBe(requireValue(disc).backgroundColor)
			expect(readStyle(mark, 'width')).toBe(readStyle(mark, 'font-size'))
		}
		await stageMedia({ motion: false })
		expect(fixture.getAnimations({ subtree: true })).toStrictEqual([])
	})

	it('paints a live and a small mark in the ink of the system under forced colors', async () => {
		teardown.add(() => releaseMedia())
		const fixture = render(
			'<span class="status-dot status-dot-live status-dot-danger"></span><span class="status-dot status-dot-sm status-dot-danger"></span><i style="color: CanvasText"></i>',
		)
		teardown.add(() => fixture.remove())
		await stageMedia({ forced: true })
		const [live, small, probe] = [...fixture.children]
		const ink = readStyle(requireValue(probe), 'color')
		expect(readStyle(requireValue(live), 'background-color')).toBe('rgba(0, 0, 0, 0)')
		expect(
			['::before', '::after'].map(
				(part) => getComputedStyle(requireValue(live), part).backgroundColor,
			),
		).toStrictEqual([ink, ink])
		expect(readStyle(requireValue(small), 'background-color')).toBe(ink)
	})

	// S4
	it('composes timeline markers with active, disabled, and flush list groups', () => {
		const fixture = render(
			'<ol class="list-group list-group-flush timeline"><li class="list-group-item">Booked</li><li class="list-group-item active">Loading</li><li class="list-group-item disabled">Delivered</li></ol>',
		)
		teardown.add(() => fixture.remove())
		expect(
			getComputedStyle(requireValue(fixture.querySelector('li:last-child')), '::after').content,
		).toBe('""')
		const secondary = readToken(requireValue(fixture.querySelector('li')), '--bs-secondary-color')
		const border = readToken(requireValue(fixture.querySelector('li')), '--bs-border-color')
		for (const item of fixture.querySelectorAll('li')) {
			const marker = getComputedStyle(item, '::before')
			expect(marker.content).toBe('""')
			expect(marker.borderTopWidth).toBe('1px')
			expect(matchesColor(marker.borderTopColor, secondary)).toBe(true)
			expect(parseFloat(marker.width)).toBeGreaterThan(0)
			expect(readStyle(item, 'border-left-width')).toBe('0px')
			// Only the active row fills its marker, in its own ink.
			expect(marker.backgroundColor === readStyle(item, 'color')).toBe(
				item.classList.contains('active'),
			)
		}
		const connector = getComputedStyle(requireValue(fixture.querySelector('li')), '::after')
		expect(matchesColor(connector.borderInlineStartColor, border)).toBe(true)
	})

	// S12
	it('styles opt-in keycaps and nested combinations without changing plain kbd', () => {
		const fixture = render(
			'<kbd>Plain</kbd><kbd class="keycap"><kbd>Ctrl</kbd> + <kbd>K</kbd></kbd>',
		)
		teardown.add(() => fixture.remove())
		const plain = requireValue(fixture.querySelector('kbd'))
		const keycap = requireValue(fixture.querySelector('.keycap'))
		const widths: Record<string, string> = {}
		const inked: Record<string, boolean> = {}
		const expectedWidths: Record<string, string> = {}
		const expectedInked: Record<string, boolean> = {}
		for (const side of ['top', 'right', 'bottom', 'left']) {
			widths[side] = readStyle(keycap, `border-${side}-width`)
			expectedWidths[side] = readStyle(keycap, 'border-top-width')
			inked[side] = matchesColor(
				readStyle(keycap, `border-${side}-color`),
				readToken(keycap, '--bs-border-color'),
			)
			expectedInked[side] = true
		}
		expect(widths).toEqual(expectedWidths)
		expect(inked).toEqual(expectedInked)
		expect(readStyle(keycap, 'border-top-width')).toBe(readToken(keycap, '--bs-border-width'))
		expect(readStyle(keycap, 'font-weight')).toBe('500')
		expect(readStyle(plain, 'border-bottom-width')).toBe('0px')
		expect(matchesColor(readStyle(keycap, 'color'), readToken(keycap, '--bs-body-color'))).toBe(
			true,
		)
		for (const key of keycap.children)
			expect(readStyle(key, 'background-color')).toBe('rgba(0, 0, 0, 0)')
	})

	// S8
	it('stops glow and wave motion and removes the wave mask only for reduced motion', async () => {
		teardown.add(() => releaseMedia())
		const fixture = render(
			'<span class="placeholder-glow"><span class="placeholder col-6"></span></span><span class="placeholder-wave"><span class="placeholder col-6"></span></span>',
		)
		teardown.add(() => fixture.remove())
		const glow = requireValue(fixture.querySelector('.placeholder'))
		const wave = requireValue(fixture.querySelector('.placeholder-wave'))
		await stageMedia({ motion: true })
		expect(readStyle(glow, 'animation-name')).not.toBe('none')
		expect(readStyle(wave, 'mask-image')).not.toBe('none')
		await stageMedia({ motion: false })
		expect(readStyle(glow, 'animation-name')).toBe('none')
		expect(readStyle(wave, 'animation-name')).toBe('none')
		expect(readStyle(wave, 'mask-image')).toBe('none')
	})

	// I9
	it('paints aria-disabled and busy buttons from disabled variables while retaining pointer, width, and focus', async () => {
		await stageMedia({ motion: false })
		teardown.add(() => releaseMedia())
		const fixture = render('<button class="btn btn-primary">Save route</button>')
		teardown.add(() => fixture.remove())
		const button = page.getByRole('button', { name: 'Save route' }).element()
		button.focus()
		const width = button.getBoundingClientRect().width
		for (const attribute of ['aria-disabled', 'aria-busy']) {
			button.setAttribute(attribute, 'true')
			expect(readStyle(button, 'opacity')).toBe(readToken(button, '--bs-btn-disabled-opacity'))
			expect(
				matchesColor(
					readStyle(button, 'background-color'),
					readToken(button, '--bs-btn-disabled-bg'),
				),
			).toBe(true)
			expect(readStyle(button, 'pointer-events')).toBe('auto')
			expect(button.getBoundingClientRect().width).toBe(width)
			expect(document.activeElement).toBe(button)
			button.removeAttribute(attribute)
		}
		// Bootstrap's disabled color, background, and border equal the resting ones on a solid
		// button, so distinct disabled values show which variables each state paints from.
		const planted = [
			['color', '--bs-btn-disabled-color', 'rgb(1, 2, 3)'],
			['background-color', '--bs-btn-disabled-bg', 'rgb(4, 5, 6)'],
			['border-top-color', '--bs-btn-disabled-border-color', 'rgb(7, 8, 9)'],
		] as const
		for (const [, variable, value] of planted) button.style.setProperty(variable, value)
		for (const attribute of [undefined, 'aria-disabled', 'aria-busy']) {
			button.ariaDisabled = attribute === 'aria-disabled' ? 'true' : null
			button.ariaBusy = attribute === 'aria-busy' ? 'true' : null
			// Control: the resting button paints none of the disabled values.
			expect(
				planted.map(([property, , value]) => matchesColor(readStyle(button, property), value)),
				`${attribute ?? 'rest'} paint`,
			).toStrictEqual(planted.map(() => attribute !== undefined))
		}
		const presses = createRecorder<readonly [Event]>()
		button.addEventListener('click', presses.handler)
		for (const attribute of ['aria-disabled', 'aria-busy']) {
			button.setAttribute(attribute, 'true')
			await userEvent.click(button, { force: true })
			button.removeAttribute(attribute)
		}
		expect(presses.count).toBe(2)
		await releasePointer()
	})

	it('paints each part from its token at every place where the enterprise-veneer skill sets it, and keeps the paint of a part that reads another value', async () => {
		await stageMedia({ motion: false })
		teardown.add(() => releaseMedia())
		const places: Readonly<Record<string, readonly [selector: string, scope: string]>> = {
			root: [':root', ''],
			scope: ['[data-scope]', 'data-scope data-vn-theme="default" data-bs-theme="light"'],
			container: ['[data-scope]', 'data-scope'],
			part: ['[data-place]', ''],
			rule: ['.status-tooltip', ''],
		}
		const pages = ['root', 'scope']
		const ink = 'rgb(1, 2, 3)'
		const edge = 'rgb(4, 5, 6)'
		const icon = 'url("data:image/gif;base64,R0lGODlhAQABAAAAACw=")'
		const rows: ReadonlyArray<{
			readonly on: readonly string[]
			readonly set: Readonly<Record<string, string>>
			readonly part: string
			readonly read: readonly string[]
			readonly paint: string
			readonly act?: string
		}> = [
			{
				on: pages,
				set: { '--vn-page-bg': ink },
				part: '<div class="bg-page" data-part></div>',
				read: ['background-color'],
				paint: ink,
			},
			...[
				'comment',
				'keyword',
				'string',
				'escape',
				'constant',
				'function',
				'type',
				'tag',
				'attribute',
				'property',
				'variable',
				'punctuation',
			].map((family) => ({
				on: pages,
				set: { [`--vn-syntax-${family}`]: ink },
				part: `<code class="syntax"><span class="syntax-${family}" data-part>dock</span></code>`,
				read: ['color'],
				paint: ink,
			})),
			{
				on: ['part'],
				set: { '--vn-syntax-gutter': '80px' },
				part: '<code class="syntax syntax-numbered" data-place><span class="syntax-line" data-part>dock</span></code>',
				read: ['width::before'],
				paint: '80px',
			},
			{
				on: pages,
				set: {
					'--vn-purple-text-emphasis': ink,
					'--vn-purple-bg-subtle': edge,
					'--vn-purple-border-subtle': 'rgb(7, 8, 9)',
				},
				part: '<span class="text-purple-emphasis bg-purple-subtle border border-purple-subtle" data-part>Dock</span>',
				read: ['color', 'background-color', 'border-top-color'],
				paint: `${ink} ${edge} rgb(7, 8, 9)`,
			},
			{
				on: ['part'],
				set: { '--vn-avatar-size': '70px' },
				part: '<span class="avatar" data-place data-part>AL</span>',
				read: ['width', 'height'],
				paint: '70px 70px',
			},
			...[1, 2, 3, 4, 5, 6].map((level) => ({
				on: ['root', 'container'],
				set: { [`--vn-heading-${level}-size`]: '33px' },
				part: `<h${level} data-part>Dock</h${level}>`,
				read: ['font-size'],
				paint: '33px',
			})),
			...['autocomplete', 'combobox', 'tagger'].map((host) => ({
				on: ['part'],
				set: { '--vn-listbox-height': '90px' },
				part: `<div data-vn-${host} data-place><input class="form-control" autocomplete="off" aria-label="Port"><div class="dropdown-menu" popover="manual" data-part>${'<p>Dock</p>'.repeat(9)}</div></div>`,
				read: ['height'],
				paint: '90px',
				act: 'open',
			})),
			{
				on: ['part'],
				set: { '--vn-listbox-height': '90px' },
				part: `<div data-vn-palette data-place><div class="list-group" data-part>${'<div class="list-group-item" role="option">Dock</div>'.repeat(9)}</div></div>`,
				read: ['max-height', 'height'],
				paint: 'kept',
			},
			{
				on: ['part'],
				set: { '--vn-tree-indent': '40px' },
				part: '<div class="list-group" data-vn-tree data-place><div class="list-group-item" role="treeitem" aria-level="3" data-part>Dock</div></div>',
				read: ['padding-left'],
				// Two steps of 40 px, the padding of the row, and the 19 px of its chevron.
				paint: '115px',
			},
			{
				on: ['part'],
				set: { '--vn-tree-indent': '40px' },
				part: '<div class="tree-lines"><ul data-place><li data-part>Dock</li></ul></div>',
				read: ['padding-left'],
				paint: '40px',
			},
			{
				on: ['part'],
				set: { '--vn-tree-indent': '40px' },
				part: '<ul data-place><li>Dock<ul><li data-part>Pier</li></ul></li></ul>',
				read: ['padding-left'],
				paint: 'kept',
			},
			{
				on: ['root', 'container'],
				set: { '--vn-caret-gap': '30px' },
				part: '<button type="button" class="btn dropdown-toggle" data-part>Dock</button>',
				read: ['margin-left::after'],
				paint: '30px',
			},
			...['width', 'height'].map((side) => ({
				on: ['part'],
				set: { '--vn-splitter-handle': '40px' },
				part: `<div data-vn-splitter ${side === 'height' ? 'data-vn-vertical' : ''} data-place><div data-vn-pane="primary"></div><div data-vn-separator data-part></div><div data-vn-pane="secondary"></div></div>`,
				read: [side],
				paint: '40px',
			})),
			{
				on: ['part'],
				set: { '--vn-drag-color': ink, '--vn-drag-size': '6px' },
				part: '<ul class="list-group" data-vn-drag data-place><li class="list-group-item" data-vn-insert="top" data-part>Dock</li></ul>',
				read: ['border-top-color::after', 'border-top-width::after'],
				paint: `${ink} 6px`,
			},
			{
				on: ['part'],
				set: { '--vn-drag-color': ink },
				part: '<ul class="list-group" data-vn-drag data-place><li class="list-group-item active" data-vn-insert="top" data-part>Dock</li></ul>',
				read: ['border-top-color::after'],
				paint: 'kept',
			},
			...['data-place data-part><li', 'data-place><li data-part'].map((list) => ({
				on: ['part'],
				set: { '--vn-drag-tint': ink },
				part: `<ul class="list-group" data-vn-drag data-vn-over ${list} class="list-group-item">Dock</li></ul>`,
				read: ['background-color'],
				paint: ink,
			})),
			{
				on: ['part'],
				set: { '--vn-drag-opacity': '0.2' },
				part: '<ul class="list-group" data-vn-drag data-place><li class="list-group-item" data-vn-grabbed data-part>Dock</li></ul>',
				read: ['opacity'],
				paint: '0.2',
			},
			{
				on: ['part'],
				set: { '--vn-drag-empty': '90px' },
				part: '<ul class="list-group" data-vn-drag="docks" data-place data-part></ul>',
				read: ['height'],
				paint: '90px',
			},
			{
				on: ['part'],
				set: { '--vn-drag-empty': '90px' },
				part: '<ul class="list-group" data-vn-drag data-place data-part></ul>',
				read: ['height'],
				paint: 'kept',
			},
			{
				on: ['part', 'rule'],
				set: { '--vn-status-tooltip-bg': ink, '--vn-status-tooltip-color': edge },
				part: '<output class="status-tooltip" data-place data-part>The dock is full.</output>',
				read: ['background-color', 'color'],
				paint: `${ink} ${edge}`,
			},
			{
				on: pages,
				set: { '--vn-toast-bg': ink },
				part: '<div class="toast show" data-part>Saved</div>',
				read: ['background-color'],
				paint: ink,
			},
			...[
				'<div class="toast show bg-body" data-part>Saved</div>',
				'<div data-vn-toaster><div class="toast show" data-vn-severity="alert" data-part>Lost</div></div>',
			].map((part) => ({
				on: pages,
				set: { '--vn-toast-bg': ink },
				part,
				read: ['background-color'],
				paint: 'kept',
			})),
			...[
				// Two lines of 21 px between two paddings of 12 px.
				['Dock 4 closes. '.repeat(60), '66px'],
				['Dock 4 closes.', 'kept'],
			].map(([text, paint = '']) => ({
				on: ['part'],
				set: { '--vn-toast-lines': '2' },
				part: `<div data-vn-toaster data-place><div class="toast show"><div class="toast-body" data-part>${text}</div></div></div>`,
				read: ['height'],
				paint,
			})),
			...[
				[
					'<div class="carousel-indicators"><button type="button" data-bs-target="#docks" data-part></button></div>',
					'0.2',
				],
				[
					'<div class="carousel-indicators"><button type="button" data-bs-target="#docks" class="active" data-part></button></div>',
					'kept',
				],
				['<button type="button" class="carousel-control-prev" data-part></button>', '0.2'],
				['<button type="button" class="carousel-control-next" data-part></button>', '0.2'],
				[
					'<button type="button" class="carousel-control-prev" data-part></button>',
					'kept',
					'focus',
				],
				[
					'<button type="button" class="carousel-control-next" data-part></button>',
					'kept',
					'focus',
				],
			].map(([control, paint = '', act = 'rest']) => ({
				on: ['part'],
				set: { '--vn-carousel-opacity': '0.2' },
				part: `<div class="carousel carousel-body-emphasis" data-place>${control}</div>`,
				read: ['opacity'],
				paint,
				act,
			})),
			...[
				['class="navbar"', 'rgba(0, 0, 0, 0.3)'],
				['class="navbar navbar-dark"', 'kept'],
				['class="navbar" data-bs-theme="dark"', 'kept'],
			].map(([navbar, paint = '']) => ({
				on: pages,
				set: { '--vn-navbar-opacity': '0.3' },
				part: `<nav ${navbar}><div class="navbar-nav"><a class="nav-link" href="#dock" data-part>Dock</a></div></nav>`,
				read: ['color'],
				paint,
			})),
			{
				on: pages,
				set: { '--vn-navbar-toggler-focus-ring': ink },
				part: '<nav class="navbar"><button type="button" class="navbar-toggler" data-part>Menu</button></nav>',
				read: ['box-shadow'],
				paint: `${ink} 0px 0px 0px 4px`,
				act: 'focus',
			},
			...[
				["'~ '", '"~ " / ""'],
				["''", '"" / ""'],
			].map(([dash = '', paint = '']) => ({
				on: ['root', 'part'],
				set: { '--vn-blockquote-footer-dash': dash },
				part: '<blockquote class="blockquote" data-place><footer class="blockquote-footer" data-part>Harbor log</footer></blockquote>',
				read: ['content::before'],
				paint,
			})),
			{
				on: ['root'],
				set: {
					'--vn-inset-top': '11px',
					'--vn-inset-right': '12px',
					'--vn-inset-left': '13px',
				},
				part: '<div class="fixed-top" data-part>Dock</div>',
				read: ['top', 'right', 'left'],
				paint: '11px 12px 13px',
			},
			...['--vn-inset-bottom', '--vn-inset-keyboard'].map((token) => ({
				on: ['root'],
				set: { [token]: '14px' },
				part: '<div class="fixed-bottom" data-part>Dock</div>',
				read: ['bottom'],
				paint: '14px',
			})),
			{
				on: ['part'],
				set: {
					'--bs-border-color': ink,
					'--bs-border-width': '3px',
					'--bs-border-style': 'dashed',
				},
				part: '<div class="d-grid gap-3 gap-rule" data-place data-part><p>Dock</p><p>Pier</p></div>',
				read: ['column', 'row'].flatMap((axis) =>
					['color', 'width', 'style'].map((name) => `${axis}-rule-${name}`),
				),
				paint: `${ink} 3px dashed ${ink} 3px dashed`,
			},
			...THEME_KEYS.flatMap((key) => [
				...[
					['hover', 'hover'],
					['active', 'press'],
				].map(([state = '', act = '']) => ({
					on: ['container'],
					set: { [`--vn-btn-${key}-${state}-bg`]: ink, [`--vn-btn-${key}-${state}-border`]: edge },
					part: `<button type="button" class="btn btn-${key}" data-part>Dock</button>`,
					read: ['background-color', 'border-top-color'],
					paint: `${ink} ${edge}`,
					act,
				})),
				...[key, `outline-${key}`].map((variant) => ({
					on: ['container'],
					set: { [`--vn-btn-${variant}-focus-rgb`]: '1, 2, 3', '--vn-btn-focus-opacity': '0.3' },
					part: `<button type="button" class="btn btn-${variant}" data-part>Dock</button>`,
					read: ['box-shadow'],
					paint: 'rgba(1, 2, 3, 0.3) 0px 0px 0px 4px',
					act: 'focus',
				})),
				{
					on: ['container'],
					set: { [`--vn-btn-outline-${key}-ink`]: ink },
					part: `<button type="button" class="btn btn-outline-${key}" data-part>Dock</button>`,
					read: ['color', 'border-top-color'],
					paint: `${ink} ${ink}`,
				},
				{
					on: ['container'],
					set: { [`--vn-btn-outline-${key}-ink`]: ink },
					part: `<div class="contrast-outline"><button type="button" class="btn btn-outline-${key}" data-part>Dock</button></div>`,
					read: ['color', 'border-top-color'],
					paint: ['primary', 'secondary', 'success', 'danger'].includes(key)
						? 'kept'
						: `${ink} ${ink}`,
				},
				{
					on: ['container'],
					set: {
						[`--vn-table-${key}-bg`]: ink,
						[`--vn-table-${key}-ink`]: edge,
						[`--vn-table-${key}-border`]: 'rgb(7, 8, 9)',
					},
					part: `<table class="table table-${key}"><tbody><tr><td data-part>Dock</td></tr></tbody></table>`,
					read: ['background-color', 'color', 'border-bottom-color'],
					paint: `${ink} ${edge} rgb(7, 8, 9)`,
				},
				...[
					['striped', 'table-striped', '', 'rest'],
					['hover', 'table-hover', '', 'hover'],
					['active', '', 'table-active', 'rest'],
				].map(([state = '', table = '', row = '', act = '']) => ({
					on: ['container'],
					set: { [`--vn-table-${key}-${state}-bg`]: ink },
					part: `<table class="table table-${key} ${table}"><tbody><tr class="${row}"><td data-part>Dock</td></tr></tbody></table>`,
					read: ['box-shadow'],
					paint: `${ink} 0px 0px 0px 9999px inset`,
					act,
				})),
			]),
			...[
				['<input class="form-control" data-part>', ink],
				['<select class="form-select" data-part><option>Dock</option></select>', ink],
				['<input class="form-control is-valid" data-part>', 'kept'],
				['<input class="form-control is-invalid" data-part>', 'kept'],
				['<input type="checkbox" class="form-check-input" checked data-part>', 'kept'],
				['<input type="checkbox" class="form-check-input" data-part>', 'kept', 'mixed'],
				...[
					['field', '<input class="form-control" data-part>', 'kept'],
					['field', '<select class="form-select" data-part><option>Dock</option></select>', 'kept'],
					['field', '<input class="form-control form-control-flush" data-part>', ink],
					['field', '<input type="checkbox" class="form-check-input" data-part>', ink],
					['check', '<input class="form-control" data-part>', ink],
					['check', '<input type="checkbox" class="form-check-input" data-part>', 'kept'],
					['check', '<input type="radio" class="form-check-input" data-part>', 'kept'],
					[
						'check',
						'<div class="form-switch"><input type="checkbox" role="switch" class="form-check-input" data-part></div>',
						'kept',
					],
				].map(([lift = '', field = '', paint = '']) => [
					`<div class="contrast-${lift}">${field}</div>`,
					paint,
				]),
			].map(([part = '', paint = '', act = 'focus']) => ({
				on: pages,
				set: { '--vn-form-focus-border': ink },
				part,
				read: ['border-top-color'],
				paint,
				act,
			})),
			...[
				['', 'rgba(33, 37, 41, 0.3)'],
				['disabled', 'kept'],
			].map(([state = '', paint = '']) => ({
				on: pages,
				set: { '--vn-form-floating-label-opacity': '0.3' },
				part: `<div class="form-floating"><input class="form-control" id="token-name" placeholder="Name" ${state}><label for="token-name" data-part>Name</label></div>`,
				read: ['color'],
				paint,
			})),
			...['valid', 'invalid'].map((state) => ({
				on: pages,
				set: { [`--vn-form-${state}-icon`]: icon, [`--vn-form-${state}-focus-ring`]: ink },
				part: `<input class="form-control is-${state}" data-part>`,
				read: ['background-image', 'box-shadow'],
				paint: `${icon} ${ink} 0px 0px 0px 4px`,
				act: 'focus',
			})),
		]
		const painted = []
		const ruled = []
		for (const { on, set, part, read, paint, act = 'rest' } of rows)
			for (const place of on) {
				const [selector, scope] = requireValue(places[place])
				const fixture = render(`<div ${scope}>${part}</div>`)
				const planted = adoptSheet(
					`${selector} { ${Object.entries(set)
						.map(([token, value]) => `${token}: ${value}`)
						.join('; ')} }`,
				)
				const subject = requireValue(fixture.querySelector<HTMLElement>('[data-part]'))
				const readings = []
				try {
					await TOKEN_ACTS[act]?.(subject)
					for (const disabled of [false, true]) {
						planted.sheet.disabled = disabled
						readings.push(
							read
								.map((entry) => entry.split('::'))
								.map(([property = '', pseudo]) =>
									readStyle(subject, property, pseudo === undefined ? undefined : `::${pseudo}`),
								)
								.join(' '),
						)
					}
				} finally {
					await releasePointer()
					planted.release()
					fixture.remove()
				}
				const name = `${Object.keys(set).join(' ')} on ${place} at ${act} of ${part}`
				painted.push([name, readings[0] === readings[1] ? 'kept' : readings[0]])
				ruled.push([name, paint])
			}
		expect(painted).toStrictEqual(ruled)
		// Chromium computes no style for the thumb of a range, so its paint is read from the screen.
		for (const place of pages) {
			const [selector, scope] = requireValue(places[place])
			const fixture = render(
				`<div ${scope}><input type="range" class="form-range" aria-label="Load"></div>`,
			)
			const planted = adoptSheet(`${selector} { --vn-form-range-active-bg: rgb(200, 0, 100) }`)
			try {
				const range = requireValue(fixture.querySelector('input'))
				const thumbs: Array<readonly [string, ...number[]]> = []
				for (const act of ['rest', 'press']) {
					await TOKEN_ACTS[act]?.(range)
					const shot = requireValue(
						await paintImage(await page.screenshot({ element: range, save: false })),
					)
					const { width, height } = shot.canvas
					thumbs.push([
						`${act} on ${place}`,
						...shot.getImageData(Math.round(width / 2), Math.round(height / 2), 1, 1).data,
					])
				}
				expect(thumbs).toStrictEqual([
					[`rest on ${place}`, 13, 110, 253, 255],
					[`press on ${place}`, 200, 0, 100, 255],
				])
			} finally {
				await releasePointer()
				planted.release()
				fixture.remove()
			}
		}
	}, 120_000)

	// S6, S2
	it('animates intrinsic disclosure height and preserves shapes in forced colors', async () => {
		teardown.add(() => releaseMedia())
		await stageMedia({ motion: true })
		const fixture = render(
			'<details><summary>Route notes</summary><p>Collect at North pier.</p></details><span class="status-dot status-dot-warning" role="img" aria-label="At risk"></span><meter value="0.6" aria-label="Capacity"></meter>',
		)
		teardown.add(() => fixture.remove())
		const details = requireValue(fixture.querySelector('details'))
		const summary = requireValue(fixture.querySelector('summary'))
		const mark = requireValue(fixture.querySelector('[role="img"]'))
		const closed = details.getBoundingClientRect().height
		expect(getComputedStyle(details, '::details-content').transitionProperty).toContain(
			'block-size',
		)
		expect(getComputedStyle(summary, '::before').transitionDuration).toBe('0.2s')
		summary.focus()
		await pressKeys('{Enter}')
		await waitForAnimations(details)
		expect(details.getBoundingClientRect().height).toBeGreaterThan(closed)
		await pressKeys('{Enter}')
		// The content runs Bootstrap's 0.35s collapse, longer than the chevron's 0.2s turn, so the height
		// is read until it settles.
		await expect.poll(() => details.getBoundingClientRect().height).toBe(closed)
		const shape = readStyle(mark, 'clip-path')
		await stageMedia({ forced: true })
		expect(readStyle(mark, 'clip-path')).toBe(shape)
		// `parseCSSColor` reads a color through a probe that forced colors repaint, so a computed color is
		// parsed as it stands.
		expect(parseColor(readStyle(mark, 'background-color'))).toEqual(parseCSSColor('CanvasText'))
		expect(parseColor(getComputedStyle(mark, '::before').backgroundColor)).toEqual(
			parseCSSColor('Canvas'),
		)
		expect(parseColor(getComputedStyle(summary, '::before').borderRightColor)).toEqual(
			parseCSSColor('LinkText'),
		)
		expect(readStyle(requireValue(fixture.querySelector('meter')), 'appearance')).toBe('auto')
	})

	// S15, N4
	it('retains validation paint over the changed mark and leaves disabled current controls at rest', async () => {
		await stageMedia({ motion: false })
		teardown.add(() => releaseMedia())
		for (const look of CONTRAST_LOOKS) {
			const fixture = renderContrastLook(
				look,
				'',
				'<input class="form-control form-control-flush is-invalid" aria-label="Invalid flush"><input class="form-control is-invalid" aria-label="Invalid stock"><div class="nav nav-pills"><a class="nav-link disabled" aria-current="page">Unavailable current</a><a class="nav-link disabled">Unavailable stock</a></div><div class="list-group"><button class="list-group-item" disabled aria-current="step">Unavailable step</button><button class="list-group-item" disabled>Unavailable stock step</button></div>',
			)
			teardown.add(() => fixture.remove())
			const inputs = Array.from(fixture.querySelectorAll('input'))
			for (const input of inputs) {
				input.focus()
				expect(
					matchesColor(
						readStyle(input, 'border-bottom-color'),
						readToken(input, '--bs-form-invalid-border-color'),
					),
				).toBe(true)
			}
			for (const selector of ['a.nav-link', 'button.list-group-item']) {
				const [current, stock] = Array.from(fixture.querySelectorAll(selector)).map((element) =>
					['color', 'background-color'].map((property) => readStyle(element, property)),
				)
				expect(current).toEqual(stock)
			}
			// A changed field that is also valid or invalid keeps Bootstrap's validation edge at rest.
			const marked = renderContrastLook(
				look,
				'',
				'<input class="form-control form-control-flush is-invalid" data-vn-changed aria-label="Changed invalid flush"><input class="form-control is-invalid" aria-label="Invalid stock field"><input class="form-control form-control-flush is-valid" data-vn-changed aria-label="Changed valid flush"><input class="form-control is-valid" aria-label="Valid stock field">',
			)
			teardown.add(() => marked.remove())
			for (const state of ['is-invalid', 'is-valid']) {
				const changed = requireValue(marked.querySelector(`.form-control-flush.${state}`))
				const stock = requireValue(
					marked.querySelector(`.form-control:not(.form-control-flush).${state}`),
				)
				for (const property of ['border-bottom-color', 'border-bottom-style'])
					expect(readStyle(changed, property), `${look.name} changed ${state} ${property}`).toBe(
						readStyle(stock, property),
					)
			}
		}
	})
})

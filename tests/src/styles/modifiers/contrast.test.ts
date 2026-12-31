import upstream from 'bootstrap/dist/css/bootstrap.css?raw'
import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import themes from '../../../../dist/src/onehalf/index.css?raw'
import defaultPack from '../../../../dist/src/styles/themes/index.css?raw'
import highcontrast from '../../../../dist/src/highcontrast/index.css?raw'
import liveOneHalf from '../../../../src/onehalf/index.scss?inline'
import liveHighContrast from '../../../../src/highcontrast/index.scss?inline'
import partial from '../../../../src/styles/modifiers/_contrast.scss?inline'
import formMatrix from '../../../fixtures/matrices/form.md?raw'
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
	blendColor,
	driveHold,
	matchesColor,
	measureContrast,
	paintImage,
	parseCSSColor,
	parseColor,
	pressKeys,
	readColorContrast,
	readContrast,
	readShotPixel,
	readStyle,
	readToken,
	releaseMedia,
	releasePointer,
	render,
	sendProtocol,
	stageMedia,
	waitForAnimations,
} from '@orkestrel/test/browser'
import { CLASS_NAMES, TOKEN_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import {
	BOUNDARY_CONTROLS,
	CONTRAST_LOOKS,
	CONTRAST_FIELDS,
	buildDisabledControls,
	collectBoundaryBoxes,
	collectPlanted,
	readDisabledContrast,
	readFieldWalk,
	readMarkContrast,
	readOpacityChain,
	renderContrastLook,
	renderSurfaceLook,
} from '../../../setupBrowser.js'
import {
	CONTRAST_EDGE_ROWS,
	CONTRAST_EDGE_STATES,
	CONTRAST_EDGE_TWINS,
	flattenRules,
	readAtPlacement,
	readPlacement,
	readScopes,
	scanSheetRules,
} from '../../../setupStyles.js'

const teardown = createTeardown()

const CHECK = CLASS_NAMES.veneer.modifiers.contrast.check
const OUTLINE = CLASS_NAMES.veneer.modifiers.contrast.outline
const FIELD = CLASS_NAMES.veneer.modifiers.contrast.field
const DISABLED = CLASS_NAMES.veneer.modifiers.contrast.disabled
const PROGRESS = CLASS_NAMES.veneer.modifiers.contrast.progress
const CODE = CLASS_NAMES.veneer.modifiers.contrast.code
const NONE = CLASS_NAMES.veneer.modifiers.contrast.none
const PACK_LOOKS = Object.freeze([
	{
		name: 'Default light',
		mode: 'light',
		pack: 'default',
		focus: '#0d6efd',
		stock: '#86b7fe',
		leastCode: 5.49,
		leastFill: 4.5,
	},
	{
		name: 'Default dark',
		mode: 'dark',
		pack: 'default',
		focus: '#6ea8fe',
		stock: '#86b7fe',
		leastCode: 6.01,
		leastFill: 3.43,
	},
	{
		name: 'One Half light',
		mode: 'light',
		pack: 'onehalf',
		focus: '#0177a9',
		stock: '#0177a9',
		leastCode: 4.85,
		leastFill: 4.59,
	},
	{
		name: 'One Half dark',
		mode: 'dark',
		pack: 'onehalf',
		focus: '#61afef',
		stock: '#61afef',
		leastCode: 5.64,
		leastFill: 4.51,
	},
	{
		name: 'High contrast light',
		mode: 'light',
		pack: 'highcontrast',
		focus: '#2266dd',
		stock: '#2266dd',
		leastCode: 11.37,
		leastFill: 7.51,
	},
	{
		name: 'High contrast dark',
		mode: 'dark',
		pack: 'highcontrast',
		focus: '#88aaff',
		stock: '#88aaff',
		leastCode: 8.85,
		leastFill: 5.14,
	},
] as const)
// A labelled bar, a stacked bar with one labelled segment, and a native progress element, each at
// half, so a fill and its track each hold half of the element.
const PROGRESS_FORMS = [
	'<div class="progress" data-state="bar" role="progressbar" aria-label="Route" aria-valuenow="50" aria-valuemin="0" aria-valuemax="100"><div class="progress-bar w-50">50%</div></div>',
	'<div class="progress-stacked" data-state="stacked"><div class="progress w-50" role="progressbar" aria-label="Loaded" aria-valuenow="50" aria-valuemin="0" aria-valuemax="100"><div class="progress-bar">50%</div></div></div>',
	'<progress data-state="native" value="50" max="100" aria-label="Unloaded"></progress>',
].join('')
// Labelled contextual bars, which the scope leaves to Bootstrap's paint: a `bg-KEY` utility sets the
// fill alone, so the label keeps Bootstrap's bar ink. Two success bars separate the utility from the
// other classes by a newline and by a tab, which the class attribute reads as whitespace.
const CONTEXTUAL_BARS = [
	'progress-bar bg-success w-50',
	'progress-bar bg-danger w-50',
	'progress-bar w-50\nbg-success',
	'progress-bar\tbg-success w-50',
]
	.map(
		(classes) =>
			`<div class="progress" role="progressbar" aria-label="Photos" aria-valuenow="50" aria-valuemin="0" aria-valuemax="100"><div class="${classes}" data-state="contextual">Photos</div></div>`,
	)
	.join('')
// Labelled plain bars that carry `bg-gradient` or `bg-opacity-50` alone, neither of which sets a fill,
// so the scope still lifts them.
const UTILITY_BARS = ['bg-gradient', 'bg-opacity-50']
	.map(
		(utility) =>
			`<div class="progress" data-state="utility" role="progressbar" aria-label="Video" aria-valuenow="50" aria-valuemin="0" aria-valuemax="100"><div class="progress-bar ${utility} w-50">Video</div></div>`,
	)
	.join('')
const DARK_LOOKS = CONTRAST_LOOKS.filter(({ mode }) => mode === 'dark')
const LIGHT_LOOKS = CONTRAST_LOOKS.filter(({ mode }) => mode === 'light')
const REST = ['check', 'radio', 'switch']
const KEPT = ['checked', 'mixed', 'invalid', 'valid']
const KEYS = ['secondary', 'primary', 'success', 'danger']
// The planted fields that draw the scope's rest boundary, and the fields that keep their own border.
const FIELD_REST = [
	'input',
	'select',
	'textarea',
	'file',
	'addon',
	'grouped',
	'readonly',
	'placeholder-select',
	'tagger',
]
const FIELD_KEPT = [
	'flush',
	'disabled',
	'disabled-select',
	'tagger-disabled',
	'valid',
	'invalid',
	'validated-valid',
	'validated-invalid',
]
const WALK_FIELDS = [
	'<input class="form-control" data-state="input" value="North pier" aria-label="Berth">',
	'<select class="form-select" data-state="select" aria-label="Pier"><option>North pier</option></select>',
	'<div class="input-group"><span class="input-group-text">@</span><input class="form-control" data-state="grouped" value="dock" aria-label="Handle"></div>',
	'<div class="form-control tags" data-state="tagger"><input class="tags-input" aria-label="Recipients"></div>',
]
	.map((control) => `<div class="p-2">${control}</div>`)
	.join('')
// The theme colors a disabled button is planted in, and the controls the disabled scope paints.
const THEME_KEYS = ['primary', 'secondary', 'success', 'danger', 'warning', 'info', 'light', 'dark']
const DISABLED_PAINTED = [
	...THEME_KEYS.map((key) => `btn-${key}`),
	...THEME_KEYS.map((key) => `btn-outline-${key}`),
	'btn-link',
	'anchor-class',
	'anchor-aria',
	'outline-aria',
	'outline-busy',
	'fieldset',
	'anchor-fieldset',
	'pending',
	'toggle',
	'toggle-checked',
	'toggle-solid',
	'check-label',
	'floating',
	'item-anchor',
	'item-option',
	'item-button',
]
// Bootstrap's own dimming: a solid button, a link button, and a check label stay dimmed outside the scope.
const DISABLED_DIMMED = ['btn-primary', 'btn-link', 'check-label', 'anchor-fieldset']
// The disabled outline buttons of every theme color, a link button, and an unchecked outline toggle keep
// a transparent fill; an outline button and a toggle draw the ink as their border, a link button none.
const DISABLED_OUTLINED = [...THEME_KEYS.map((key) => `btn-outline-${key}`), 'toggle']
// The families the scope leaves to Bootstrap's paint, which already reads 4.5:1.
const DISABLED_KEPT = ['control', 'select', 'nav', 'page', 'list', 'check-input']
const DISABLED_PROPERTIES = ['color', 'background-color', 'border-top-color', 'opacity']
// The three scopes that give the controls of a group one edge, together and each alone, with the look of
// the buttons and the enabled controls whose edge the scope lifts.
const EDGE_LOOKS = [
	{ scope: `${OUTLINE} ${FIELD} ${DISABLED}`, look: 'btn-body', lifts: '*' },
	{ scope: FIELD, look: 'btn-body', lifts: '*' },
	{ scope: OUTLINE, look: 'btn-outline-primary', lifts: '.btn' },
	{ scope: DISABLED, look: 'btn-outline-primary', lifts: ':not(*)' },
	{ scope: DISABLED, look: 'btn-primary', lifts: ':not(*)' },
]
const EDGE_CASES = ['light', 'dark'].flatMap((mode) =>
	EDGE_LOOKS.map((look) => ({ mode, ...look })),
)
// The scopes a held and a refused button keep their mark under: none, each alone, the three together,
// and the page of a reader who asks for more contrast.
const MARK_CASES = ['light', 'dark'].flatMap((mode) => [
	...['', OUTLINE, FIELD, DISABLED, `${OUTLINE} ${FIELD} ${DISABLED}`].map((scope) => ({
		mode,
		scope,
		contrast: 'no-preference',
	})),
	{ mode, scope: '', contrast: 'more' },
])
const MARK_GROUPS = ['d-flex', 'btn-group', 'btn-group-vertical', 'input-group']
// Each form that disables a button tile, with the refused tile first and its accepted twin after it. A
// disabled control takes no part in validation, so the browser refuses a tile only while ARIA disables it.
const REFUSED_TILES = [
	...['', ' checked'].flatMap((state) =>
		[
			`<div class="%group%"><input type="checkbox" class="btn-check"${state} disabled><label class="btn btn-body tile">Aa</label></div>`,
			`<div class="%group%"><input type="checkbox" class="btn-check"${state}><label class="btn btn-body tile disabled">Aa</label></div>`,
			`<div class="%group%"><input type="checkbox" class="btn-check"${state}><label class="btn btn-body tile" aria-disabled="true">Aa</label></div>`,
			`<div class="%group%"><input type="checkbox" class="btn-check"${state}><label class="btn btn-body tile" aria-busy="true">Aa</label></div>`,
			`<fieldset disabled><div class="%group%"><input type="checkbox" class="btn-check"${state}><label class="btn btn-body tile">Aa</label></div></fieldset>`,
		].map((markup) =>
			markup.replace(
				/<input.*<\/label>/u,
				(tile) => `${tile.replace('btn-check', 'btn-check is-invalid')}${tile}`,
			),
		),
	),
	'<div class="was-validated"><div class="%group%"><input type="checkbox" class="btn-check" required><label class="btn btn-body tile" aria-busy="true">Aa</label><input type="checkbox" class="btn-check"><label class="btn btn-body tile" aria-busy="true">Aa</label></div></div>',
]
// Each form that disables a button, a toggle, or the label of a check, held. A test strips the held
// marks for the form at rest, and the disabling ones for the enabled twin.
const DISABLED_FORMS = [
	...['btn-body', 'btn-primary', 'btn-outline-primary', 'btn-link'].flatMap((look) => [
		`<div class="%group%"><button type="button" class="btn ${look} active" aria-disabled="true">Aa</button></div>`,
		`<div class="%group%"><button type="button" class="btn ${look} active" aria-busy="true">Aa</button></div>`,
		`<div class="%group%"><a class="btn ${look} active disabled" role="button">Aa</a></div>`,
		`<fieldset disabled><div class="%group%"><a class="btn ${look} active" role="button">Aa</a></div></fieldset>`,
		`<div class="%group%"><input type="checkbox" class="btn-check" checked disabled><label class="btn ${look}">Aa</label></div>`,
		`<div class="%group%"><input type="checkbox" class="btn-check" checked><label class="btn ${look}" aria-disabled="true">Aa</label></div>`,
	]),
	'<div class="form-check"><input type="checkbox" class="form-check-input" checked disabled><label class="form-check-label">Aa</label></div>',
]
const EDGE_PARTS =
	':scope > .btn, :scope > .form-control, :scope > .form-select, :scope > .form-floating, :scope > .input-group-text, :scope > .btn-group > .btn'
// The group each reading draws from: the scoped fixture's four, then the unscoped control's first.
const ISOLATION_GROUPS = ['scoped', 'subtree', 'own', 'nested', 'scoped', 'rooted']
const PROPERTIES = ['color', 'background-color', 'border-top-color', 'opacity']
// Surfaces that Bootstrap fills alike in both modes, with the modes whose page ink suits the fill, and
// faint tints of three of them, whose fill follows the page.
const FIXED_SURFACES = [
	{ surface: 'navbar-dark bg-dark', lifts: ['dark'] },
	{ surface: 'navbar-dark', lifts: ['dark'] },
	{ surface: 'text-bg-dark', lifts: ['dark'] },
	{ surface: 'bg-dark', lifts: ['dark'] },
	{ surface: 'bg-light', lifts: ['light'] },
	{ surface: 'bg-white', lifts: ['light'] },
	{ surface: 'bg-primary', lifts: [] },
	{ surface: 'bg-primary bg-opacity-10', lifts: ['light', 'dark'] },
	{ surface: 'bg-white bg-opacity-25', lifts: ['light', 'dark'] },
	{ surface: 'bg-dark bg-opacity-25', lifts: ['light', 'dark'] },
]
// Bootstrap's surfaces that paint the body fill, a step from it, or a subtle fill, in the mode of the page.
const BODY_SURFACES = [
	'<div class="modal"><div class="modal-content">%controls%</div></div>',
	'<nav class="navbar navbar-expand-xxl"><div class="offcanvas show">%controls%</div></nav>',
	...[
		'card',
		'dropdown-menu',
		'offcanvas',
		'popover',
		'toast',
		'bg-body',
		'bg-body-secondary',
		'bg-body-tertiary',
		'card bg-primary-subtle',
	].map((name) => `<div class="${name}">%controls%</div>`),
]
// The same surfaces where a second class, or an expanded navbar, takes the body fill from them.
const FILLED_SURFACES = [
	'<div class="card bg-primary">%controls%</div>',
	'<div class="card bg-transparent">%controls%</div>',
	'<div class="card bg-white bg-opacity-50">%controls%</div>',
	'<div class="bg-body bg-opacity-10">%controls%</div>',
	...['offcanvas', 'offcanvas bg-body-tertiary', 'offcanvas bg-white'].map(
		(name) => `<nav class="navbar navbar-expand"><div class="${name}">%controls%</div></nav>`,
	),
]
// Each state of an outline family button, with the scope's own `%own%` slot for a class on the element.
const OUTLINE_STATES = [
	...KEYS.map(
		(key) =>
			`<button type="button" class="btn btn-outline-${key}%own%" data-state="rest-${key}">Rest</button>`,
	),
	'<button type="button" class="btn btn-outline-primary active%own%" data-state="active">Active</button>',
	'<button type="button" class="btn btn-outline-primary dropdown-toggle show%own%" data-state="show">Open</button>',
	'<button type="button" class="btn btn-outline-danger%own%" data-state="disabled" disabled>Off</button>',
	'<input type="checkbox" class="btn-check" checked><label class="btn btn-outline-success%own%" data-state="checked">On</label>',
	'<input type="checkbox" class="btn-check" disabled><label class="btn btn-outline-secondary%own%" data-state="check-disabled">Held</label>',
	'<input type="checkbox" class="btn-check" checked disabled><label class="btn btn-outline-primary%own%" data-state="check-checked-disabled">Locked</label>',
].join('')
const BOX_STATES = [
	'<input type="checkbox" class="form-check-input%own%" data-state="box-check" aria-label="Ready">',
	'<input type="radio" class="form-check-input%own%" data-state="box-radio" aria-label="Pier one">',
	'<input type="checkbox" role="switch" class="form-check-input%own%" data-state="box-switch" aria-label="Annual">',
	'<input type="checkbox" class="form-check-input%own%" data-state="box-checked" checked aria-label="Checked">',
].join('')
// The `state:property` readings each scope replaces with a value that differs from Bootstrap's in every
// look; a pressed button's ink and a held secondary's ink coincide with Bootstrap's in a light look.
const OUTLINE_LIFTED = [
	...KEYS.flatMap((key) =>
		['color', 'border-top-color'].map((property) => `rest-${key}:${property}`),
	),
	...['active', 'show', 'checked', 'check-checked-disabled'].flatMap((state) =>
		['background-color', 'border-top-color'].map((property) => `${state}:${property}`),
	),
	...['color', 'border-top-color'].map((property) => `disabled:${property}`),
]
const BOX_LIFTED = ['box-check', 'box-radio', 'box-switch'].map(
	(state) => `${state}:border-top-color`,
)
const FIELD_STATES = [
	'<input class="form-control%own%" data-state="field-input" value="Berth" aria-label="Berth">',
	'<select class="form-select%own%" data-state="field-select" aria-label="Pier"><option>Pier</option></select>',
	'<span class="input-group-text%own%" data-state="field-addon">@</span>',
].join('')
const FIELD_LIFTED = ['field-input', 'field-select', 'field-addon'].map(
	(state) => `${state}:border-top-color`,
)
const DISABLED_STATES = [
	'<button type="button" class="btn btn-primary%own%" data-state="solid" disabled>Save</button>',
	'<button type="button" class="btn btn-outline-secondary%own%" data-state="outline" disabled>Hold</button>',
	'<button type="button" class="btn btn-link%own%" data-state="link" disabled>Retry</button>',
	'<input type="checkbox" class="form-check-input" disabled aria-label="Ready"><label class="form-check-label%own%" data-state="label">Hold at the gate</label>',
].join('')
// A disabled solid button swaps its fill and ink, and a disabled check label drops its dimming and ink,
// in every look; the outline and link buttons coincide with Bootstrap's ink in a pack.
const DISABLED_LIFTED = [
	...['color', 'background-color', 'opacity'].map((property) => `solid:${property}`),
	...['color', 'opacity'].map((property) => `label:${property}`),
]
const ISOLATIONS = [
	{ name: FIELD, scopes: FIELD, markup: FIELD_STATES, lifted: FIELD_LIFTED },
	{ name: DISABLED, scopes: DISABLED, markup: DISABLED_STATES, lifted: DISABLED_LIFTED },
	{ name: OUTLINE, scopes: OUTLINE, markup: OUTLINE_STATES, lifted: OUTLINE_LIFTED },
	{ name: CHECK, scopes: CHECK, markup: BOX_STATES, lifted: BOX_LIFTED },
	{
		name: `${CHECK} ${OUTLINE}`,
		scopes: `${CHECK} ${OUTLINE}`,
		markup: `${OUTLINE_STATES}${BOX_STATES}`,
		lifted: [...OUTLINE_LIFTED, ...BOX_LIFTED],
	},
	// The progress scope lifts in dark alone, so no reading lifts in every look.
	{
		name: PROGRESS,
		scopes: PROGRESS,
		markup:
			'<progress class="%own%" data-state="fill" value="50" max="100" aria-label="Unloaded"></progress>',
		lifted: [],
	},
]

describe('contrast modifiers', () => {
	afterEach(() => teardown.destroy())

	it('writes the contrast modifier partial in one modifiers block, beside a planted bootstrap control', () => {
		const control = partial.replace('@layer modifiers', '@layer bootstrap')
		expect(control).not.toBe(partial)
		const [owned, planted] = [partial, control].map((text) => {
			const adopted = adoptSheet(text)
			try {
				return {
					blocks: readAtPlacement(adopted.sheet),
					layers: [...new Set(readPlacement(adopted.sheet).map(({ layer }) => layer))],
					scopes: readScopes(adopted.sheet).map(
						({ start, end, layer }) => `${start} to ${end} in ${layer}`,
					),
					conditions: scanSheetRules(adopted.sheet).flatMap(({ rule, layer }) =>
						rule instanceof CSSMediaRule ? [`${layer} ${rule.conditionText}`] : [],
					),
				}
			} finally {
				adopted.release()
			}
		})
		expect(requireValue(owned).layers).toEqual(['modifiers'])
		expect(requireValue(planted).layers).toEqual(['bootstrap'])
		// Each scope stands beside the same rules on the root and on each element that sets a mode, for a
		// page whose reader asks for contrast. Those copies share one limit, which the surface cases read.
		for (const [reading, layer] of [
			[requireValue(owned), 'modifiers'],
			[requireValue(planted), 'bootstrap'],
		] as const) {
			const unasked = requireValue(reading.scopes[1])
			const primarySubtle = requireValue(reading.scopes[5])
			const tablePrimary = requireValue(reading.scopes[12])
			const solid = requireValue(reading.scopes[19])
			const filled = requireValue(reading.scopes.at(-2))
			expect(unasked).toContain(':is(:root, [data-bs-theme], ')
			expect(unasked).toContain(
				`:not(.${NONE}, .${NONE} *) to .${NONE}, :scope [data-bs-theme], :is(`,
			)
			expect(primarySubtle).toContain('[class~="bg-primary-subtle"]')
			expect(primarySubtle).toContain(' to :scope :is(')
			expect(tablePrimary).toContain('[class~="table-primary"]')
			expect(tablePrimary).toContain(' to :scope :is(')
			expect(solid).toContain('.list-group-item:is(')
			expect(solid).toContain(' to :scope :is(')
			expect(filled).toContain('[class~="btn"]')
			expect(filled).toContain(' to :scope :is(')
			expect(reading.scopes).toEqual([
				...[OUTLINE, CHECK].flatMap((name) => [
					`.${name}:not(.${NONE}) to .${NONE} in ${layer}`,
					unasked,
				]),
				`.${CHECK}:not(.${NONE}) to .${NONE} in ${layer}`,
				primarySubtle,
				primarySubtle,
				`.${CHECK}:not(.${NONE}) to .${NONE} in ${layer}`,
				`:root:not(.${NONE}) to .${NONE} in ${layer}`,
				primarySubtle,
				`[data-bs-theme] to undefined in ${layer}`,
				`.${CHECK}:not(.${NONE}) to .${NONE} in ${layer}`,
				tablePrimary,
				tablePrimary,
				`.${CHECK}:not(.${NONE}) to .${NONE} in ${layer}`,
				`:root:not(.${NONE}) to .${NONE} in ${layer}`,
				tablePrimary,
				`[data-bs-theme] to undefined in ${layer}`,
				`.${FIELD}:not(.${NONE}) to .${NONE} in ${layer}`,
				solid,
				unasked,
				solid,
				...[DISABLED, OUTLINE, FIELD, DISABLED, PROGRESS, CODE].flatMap((name) => [
					`.${name}:not(.${NONE}) to .${NONE} in ${layer}`,
					unasked,
				]),
				`.${CODE}:not(.${NONE}) to .${NONE} in ${layer}`,
				filled,
				filled,
				`.${CODE}:not(.${NONE}) to .${NONE} in ${layer}`,
				`:root:not(.${NONE}) to .${NONE} in ${layer}`,
				filled,
				`[data-bs-theme] to undefined in ${layer}`,
			])
		}
		expect(requireValue(owned).blocks).toEqual([
			{ keyword: '@layer', name: 'modifiers', layer: undefined },
		])
		// The rules of a group return a held button to the system selection under forced colors. The
		// check, disabled, and progress scopes paint their forced-colors exceptions only where colors
		// are not forced.
		expect(requireValue(owned).conditions).toEqual([
			'modifiers (prefers-contrast: more)',
			'modifiers (forced-colors: none)',
			'modifiers (prefers-contrast: more)',
			'modifiers (prefers-contrast: more) and (forced-colors: none)',
			'modifiers (prefers-contrast: more)',
			'modifiers (prefers-contrast: more)',
			'modifiers (prefers-contrast: more)',
			...['none', 'active', 'active', 'active', 'none'].flatMap((forced) => [
				`modifiers (forced-colors: ${forced})`,
				'modifiers (prefers-contrast: more)',
				`modifiers (prefers-contrast: more) and (forced-colors: ${forced})`,
			]),
			'modifiers (prefers-contrast: more)',
			'modifiers (prefers-contrast: more)',
		])
	})

	it('repeats every rule of each scope under prefers-contrast: more, beside a planted rule of a scope alone', () => {
		const readings = [
			partial,
			`${partial}\n@layer modifiers { @scope (.${CHECK}) { .planted { color: red; } } }`,
		].map((text) => {
			const adopted = adoptSheet(text)
			try {
				const lines = flattenRules(adopted.sheet).flatMap(({ selector, context, declarations }) =>
					declarations.map(({ property, value }) => ({
						preferred: context.includes('(prefers-contrast: more)'),
						text: `${selector} ${property}: ${value}`,
					})),
				)
				const preferred = lines.filter((line) => line.preferred).map((line) => line.text)
				const scoped = lines.filter((line) => !line.preferred).map((line) => line.text)
				return {
					count: preferred.length,
					stray: scoped.filter((line) => !preferred.includes(line)),
				}
			} finally {
				adopted.release()
			}
		})
		expect(readings.map(({ stray }) => stray)).toEqual([[], ['.planted color: red']])
		expect(requireValue(readings[0]).count).toBeGreaterThan(50)
	})

	it.each(CONTRAST_LOOKS)(
		'takes the paint of every scope with no class on the page when the reader asks for more contrast, and stops at contrast-none, in $name',
		async (look) => {
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const markup = ISOLATIONS.slice(0, 4)
				.map((isolation) => isolation.markup.replaceAll('%own%', ''))
				.join('')
			const scopes = [OUTLINE, CHECK, FIELD, DISABLED, PROGRESS].join(' ')
			const lifted = renderContrastLook(look, scopes, `${markup}${PROGRESS_FORMS}`)
			const bare = renderContrastLook(look, '', `${markup}${PROGRESS_FORMS}`)
			const kept = renderContrastLook(look, NONE, `${markup}${PROGRESS_FORMS}`)
			for (const root of [lifted, bare, kept]) teardown.add(() => root.remove())
			teardown.add(async () => {
				await sendProtocol('Emulation.setEmulatedMedia', { features: [] })
			})
			const readings = []
			for (const value of ['no-preference', 'more']) {
				await sendProtocol('Emulation.setEmulatedMedia', {
					features: [{ name: 'prefers-contrast', value }],
				})
				await waitForCondition(
					`the page reads prefers-contrast: ${value}`,
					() => matchMedia(`(prefers-contrast: ${value})`).matches,
				)
				await waitForAnimations(document.body)
				readings.push(
					[lifted, bare, kept].map((root) =>
						[
							...root.querySelectorAll(
								'.btn, .form-check-input, .form-control, .form-select, .input-group-text, .form-check-label, .progress-bar, progress',
							),
						].map((part) => PROPERTIES.map((property) => readStyle(part, property)).join(' ')),
					),
				)
			}
			const [rest, more] = readings.map(([worn, plain, outside]) => ({ worn, plain, outside }))
			// Without the preference, a page with no class keeps Bootstrap's paint.
			expect(rest?.plain).toStrictEqual(rest?.outside)
			expect(rest?.plain).not.toStrictEqual(rest?.worn)
			expect(more?.plain).toStrictEqual(rest?.worn)
			expect(more?.worn).toStrictEqual(rest?.worn)
			expect(more?.outside).toStrictEqual(rest?.outside)
		},
	)

	it.each(CONTRAST_LOOKS)(
		"keeps Bootstrap's paint of every control on a fixed fill that does not suit the mode when the reader asks for more contrast, and lifts it on one that does, on a faint tint, under a class of the author, or on a surface that sets its mode, in $name",
		async (look) => {
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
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
			await waitForAnimations(document.body)
			const controls = `${ISOLATIONS.slice(0, 4)
				.map((isolation) => isolation.markup.replaceAll('%own%', ''))
				.join('')}${PROGRESS_FORMS}<button type="button" class="btn btn-body">Aa</button>`
			const scopes = [OUTLINE, CHECK, FIELD, DISABLED, PROGRESS].join(' ')
			const mode = `data-bs-theme="${look.mode}"`
			for (const { surface, lifts } of FIXED_SURFACES) {
				const [stock, plain, bounded, asked, moded, nested] = [
					`<div class="${surface}"><div class="${NONE}">${controls}</div></div>`,
					`<div class="${surface}"><div>${controls}</div></div>`,
					`<div class="${NONE}"><div class="${surface}"><div ${mode}>${controls}</div></div></div>`,
					`<div class="${surface}"><div class="${scopes}">${controls}</div></div>`,
					`<div class="${surface}" ${mode}>${controls}</div>`,
					`<div class="${surface}"><div ${mode}>${controls}</div></div>`,
				].map((markup) => {
					const root = renderContrastLook(look, '', markup)
					teardown.add(() => root.remove())
					return Array.from(
						root.querySelectorAll(
							'.btn, .form-check-input, .form-control, .form-select, .input-group-text, .form-check-label, .progress-bar, progress',
						),
						(part) => PROPERTIES.map((property) => readStyle(part, property)).join(' '),
					)
				})
				expect(plain, `${surface} plain`).toStrictEqual(lifts.includes(look.mode) ? asked : stock)
				expect(bounded, `${surface} bounded`).toStrictEqual(stock)
				expect(asked, `${surface} asked`).not.toStrictEqual(stock)
				expect(moded, `${surface} moded`).toStrictEqual(asked)
				expect(nested, `${surface} nested`).toStrictEqual(asked)
			}
		},
	)

	it.each(CONTRAST_LOOKS)(
		"lifts every control with no class on a surface that paints the body fill inside a fixed one, and keeps Bootstrap's paint on one that is itself fixed, sees the fixed fill through, or stands inside contrast-none, in $name",
		async (look) => {
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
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
			await waitForAnimations(document.body)
			const controls = `${ISOLATIONS.slice(0, 4)
				.map((isolation) => isolation.markup.replaceAll('%own%', ''))
				.join('')}${PROGRESS_FORMS}<button type="button" class="btn btn-body">Aa</button>`
			const scopes = [OUTLINE, CHECK, FIELD, DISABLED, PROGRESS].join(' ')
			const fills = FIXED_SURFACES.filter(({ lifts }) => !lifts.includes(look.mode)).map(
				({ surface }) => surface,
			)
			const filled = [
				...FILLED_SURFACES,
				...fills.map((surface) => `<div class="card ${surface}">%controls%</div>`),
			]
			// A card whose own fixed fill suits the mode takes the lift, as it does on the page.
			const suited = [
				...BODY_SURFACES,
				...FIXED_SURFACES.filter(({ lifts }) => lifts.join() === look.mode).map(
					({ surface }) => `<div class="card ${surface}">%controls%</div>`,
				),
			]
			const [lifted, bounded, kept] = [suited, BODY_SURFACES, filled].map((markups, index) =>
				fills.flatMap((surface) =>
					markups.map((markup) => {
						const [plain, stock, asked] = [
							`<div>${controls}</div>`,
							`<div class="${NONE}">${controls}</div>`,
							`<div class="${scopes}">${controls}</div>`,
						].map((content) => {
							const root = renderContrastLook(
								look,
								'',
								`<div class="${index === 1 ? NONE : ''}"><div class="${surface}">${markup.replace('%controls%', content)}</div></div>`,
							)
							const readings = Array.from(
								root.querySelectorAll(
									'.btn, .form-check-input, .form-control, .form-select, .input-group-text, .form-check-label, .progress-bar, progress',
								),
								(part) => PROPERTIES.map((property) => readStyle(part, property)).join(' '),
							).join('\n')
							root.remove()
							return readings
						})
						expect(asked).not.toBe(stock)
						return {
							name: `${surface} ${markup}`,
							lifted: plain === asked,
							kept: plain === stock,
						}
					}),
				),
			)
			expect(fills.length).toBeGreaterThan(2)
			expect(requireValue(lifted).filter((reading) => !reading.lifted)).toEqual([])
			expect(requireValue(bounded).filter((reading) => !reading.kept)).toEqual([])
			expect(requireValue(kept).filter((reading) => !reading.kept)).toEqual([])
		},
	)

	it('keeps the lift with no class off exactly the surfaces that Bootstrap fills alike in both modes, each hue in both and each light or dark fill in the mode opposite to it', async () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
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
		// Bootstrap's own sheet names each class that can fill a surface.
		const names = [
			...new Set(
				Array.from(
					upstream.matchAll(/\.((?:bg|text-bg|table|dropdown-menu)-[\w-]+)/gu),
					(match) => match[1],
				),
			),
		].sort()
		const button = '<button type="button" class="btn btn-outline-secondary">Aa</button>'
		const readings = names.map((name = '') => {
			const base = /^(?:table|dropdown-menu)(?=-)/u.exec(name)?.[0] ?? ''
			const content = `${button}<span class="${NONE}">${button}</span>`
			const [light, dark] = ['light', 'dark'].map((mode) => {
				const fixture = render(
					`<div data-bs-theme="${mode}">${
						base === 'table'
							? `<table class="table ${name}"><tbody><tr><td data-fill>${content}</td></tr></tbody></table>`
							: `<div class="${base} ${name} d-block position-static" data-fill>${content}</div>`
					}</div>`,
				)
				const fill = readStyle(
					requireValue(fixture.querySelector('[data-fill]')),
					'background-color',
				)
				const [plain, stock] = Array.from(fixture.querySelectorAll('button'), (part) =>
					readStyle(part, 'color'),
				)
				fixture.remove()
				return { fill, kept: plain === stock }
			})
			return {
				name,
				fixed: light?.fill === dark?.fill && light?.fill !== 'rgba(0, 0, 0, 0)',
				kept: [light?.kept, dark?.kept],
			}
		})
		const hues = THEME_KEYS.slice(0, 6).flatMap((key) => [`bg-${key}`, `text-bg-${key}`])
		const pale = [
			...['bg-white', 'bg-light', 'text-bg-light', 'table-light'],
			...THEME_KEYS.slice(0, 6).map((key) => `table-${key}`),
		]
		const deep = ['bg-black', 'bg-dark', 'text-bg-dark', 'table-dark', 'dropdown-menu-dark']
		const [fixed, light, dark] = [
			readings.filter((reading) => reading.fixed),
			readings.filter((reading) => reading.kept[0]),
			readings.filter((reading) => reading.kept[1]),
		].map((group) => group.map(({ name }) => name))
		expect(fixed).toEqual([...hues, ...pale, ...deep].sort())
		expect(light).toEqual([...hues, ...deep].sort())
		expect(dark).toEqual([...hues, ...pale].sort())
	})

	it.each(CONTRAST_LOOKS)(
		'draws no outline button, field, or check box under its stock contrast where it lifts one with no class on a fixed fill, a tint of any opacity, or a surface that paints the body fill, with a fixed fill around it and in it and under one color mode or nested ones, in $name',
		async (look) => {
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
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
			await waitForAnimations(document.body)
			const controls = `${KEYS.map((key) => `<button type="button" class="btn btn-outline-${key}">Aa</button>`).join('')}<input class="form-control"><input type="checkbox" class="form-check-input">`
			const tints = ['', '10', '25', '50', '75', '100'].flatMap((step) =>
				[...THEME_KEYS, 'black', 'white'].map((key) =>
					step === '' ? `bg-${key}` : `bg-${key} bg-opacity-${step}`,
				),
			)
			const fills = ['bg-primary', 'bg-warning', 'bg-light', 'navbar-dark bg-dark']
			const covers = [
				...BODY_SURFACES,
				...FILLED_SURFACES,
				...THEME_KEYS.map((key) => `<div class="card bg-${key}-subtle">%controls%</div>`),
			]
			const nested = [[], ['light'], ['dark'], ['light', 'dark'], ['dark', 'light']].flatMap(
				(modes) =>
					fills.flatMap((outer) =>
						['', ...fills].flatMap((inner) =>
							[
								`<div class="card"><div class="${inner}" data-name="${modes.join(' ')} ${outer} card ${inner}">%controls%</div></div>`,
								`<div class="card ${inner}" data-name="${modes.join(' ')} ${outer} card.${inner}">%controls%</div>`,
							].map((card) =>
								modes.reduceRight(
									(content, mode) => `<div data-bs-theme="${mode}">${content}</div>`,
									`<div class="${outer}">${card}</div>`,
								),
							),
						),
					),
			)
			const surfaces = [
				...nested,
				...fills.flatMap((surface) =>
					covers.map(
						(cover, index) =>
							`<div class="${surface}" data-name="${surface} cover ${index}">${cover}</div>`,
					),
				),
				...[...tints, 'navbar-dark bg-dark'].map(
					(surface) => `<div class="${surface}" data-name="${surface}">%controls%</div>`,
				),
				...THEME_KEYS.map(
					(key) =>
						`<table class="table"><tbody><tr class="table-${key}"><td data-name="table-${key}">%controls%</td></tr></tbody></table>`,
				),
			]
			const [plain, stock] = [controls, `<div class="${NONE}">${controls}</div>`].map((markup) => {
				const root = renderContrastLook(
					look,
					'',
					surfaces.join('').replaceAll('%controls%', markup),
				)
				teardown.add(() => root.remove())
				return Array.from(
					root.querySelectorAll('[data-name] :is(.btn, .form-control, .form-check-input)'),
					(part) => ({
						name: `${requireValue(part.closest('[data-name]')).getAttribute('data-name')} ${part.className}`,
						ratio: part.matches('.btn') ? readContrast(part) : readMarkContrast(part),
					}),
				)
			})
			const twins = requireValue(stock)
			const lifted = requireValue(plain).filter(({ ratio }, index) => ratio !== twins[index]?.ratio)
			expect(lifted.length).toBeGreaterThan(100)
			expect(
				requireValue(plain).filter(({ ratio }, index) => ratio < (twins[index]?.ratio ?? 0) - 0.01),
			).toEqual([])
		},
	)

	it('reads a page that sets no mode as light, with a fixed fill on its root or on a part of it, and a light island in a dark one as light', async () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const root = document.documentElement
		const worn = root.className
		teardown.add(async () => {
			root.className = worn
			await sendProtocol('Emulation.setEmulatedMedia', { features: [] })
		})
		await sendProtocol('Emulation.setEmulatedMedia', {
			features: [{ name: 'prefers-contrast', value: 'more' }],
		})
		await waitForCondition(
			'the page reads prefers-contrast: more',
			() => matchMedia('(prefers-contrast: more)').matches,
		)
		const field = '<input class="form-control">'
		const fixture = render(
			`${field}<div class="bg-light"><div class="card">${field}</div></div><table class="table"><tbody><tr class="table-primary"><td>${field}</td></tr></tbody></table><div class="bg-dark">${field}</div><div data-bs-theme="dark"><div data-bs-theme="light"><div class="bg-white">${field}</div><div class="bg-dark">${field}</div></div></div><div class="${FIELD}">${field}</div><div class="${NONE}">${field}</div>`,
		)
		teardown.add(() => fixture.remove())
		const readings = []
		for (const name of ['', 'bg-light', 'bg-dark']) {
			root.className = name
			await waitForAnimations(document.body)
			const [edges, lifted, stock] = ['input', `.${FIELD} input`, `.${NONE} input`].map(
				(selector) =>
					Array.from(fixture.querySelectorAll(selector), (part) =>
						readStyle(part, 'border-top-color'),
					),
			)
			expect(lifted).not.toEqual(stock)
			readings.push(edges?.slice(0, 6).map((edge) => edge === lifted?.[0]))
		}
		expect(readings).toEqual([
			[true, true, true, false, true, false],
			[true, true, true, false, true, false],
			[false, true, false, false, true, false],
		])
	})

	it.each(DARK_LOOKS)(
		'fills a dark bar, stacked bar, and native progress at 3:1 on the track and labels a bar at 4.5:1, where the stock fill falls under 3:1, leaves a labelled contextual bar as Bootstrap paints it whatever whitespace separates its classes, and lifts a plain bar that carries bg-gradient or bg-opacity-50 alone, in $name',
		async (look) => {
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const markup = `${PROGRESS_FORMS}${CONTEXTUAL_BARS}${UTILITY_BARS}`
			const scoped = renderContrastLook(look, PROGRESS, markup)
			const stock = renderContrastLook(look, '', markup)
			teardown.add(() => scoped.remove())
			teardown.add(() => stock.remove())
			// Each form's fill against its track and each bar's label against its fill, on both surfaces. A
			// native fill reads as painted, because Chromium computes no style for its value pseudo-element.
			const readings = []
			for (const root of [scoped, stock]) {
				const tracks: number[] = []
				const labels: number[] = []
				for (const state of ['bar', 'stacked']) {
					for (const track of collectPlanted(root, state)) {
						const bar = requireValue(track.querySelector('.progress-bar'))
						tracks.push(readColorContrast(track, readStyle(bar, 'background-color')))
						labels.push(readContrast(bar))
					}
				}
				for (const native of collectPlanted(root, 'native')) {
					const shot = requireValue(
						await paintImage(await page.screenshot({ element: native, save: false })),
					)
					const { width, height } = shot.canvas
					const [fill, track] = [0.25, 0.75].map((x) =>
						parseColor(
							`rgb(${Array.from(shot.getImageData(Math.floor(width * x), Math.floor(height / 2), 1, 1).data.slice(0, 3)).join(', ')})`,
						),
					)
					tracks.push(measureContrast(requireValue(fill), requireValue(track)))
				}
				// Each contextual bar's label ink and fill, and its label's ratio on that fill.
				const contextual = collectPlanted(root, 'contextual').map((bar) => ({
					paint: `${readStyle(bar, 'color')} on ${readStyle(bar, 'background-color')}`,
					ratio: Number(readContrast(bar).toFixed(2)),
				}))
				// Each utility bar's fill against its track, and its label on its fill color; the gradient's
				// translucent overlay is left out, so the label reads on the fill color alone.
				const utility = collectPlanted(root, 'utility').map((track) => {
					const bar = requireValue(track.querySelector('.progress-bar'))
					const fill = readStyle(bar, 'background-color')
					return {
						fill: Number(readColorContrast(track, fill).toFixed(2)),
						label: Number(
							measureContrast(
								requireValue(parseColor(readStyle(bar, 'color'))),
								requireValue(parseColor(fill)),
							).toFixed(2),
						),
					}
				})
				readings.push({ tracks, labels, contextual, utility })
			}
			const [lifted, bootstrapPaint] = readings.map((reading) => requireValue(reading))
			console.info(
				'Progress fill',
				JSON.stringify({
					look: look.name,
					scoped: requireValue(lifted).tracks.map((ratio) => Number(ratio.toFixed(2))),
					labels: requireValue(lifted).labels.map((ratio) => Number(ratio.toFixed(2))),
					stock: requireValue(bootstrapPaint).tracks.map((ratio) => Number(ratio.toFixed(2))),
					contextual: requireValue(lifted).contextual.map(({ ratio }) => ratio),
					contextualStock: requireValue(bootstrapPaint).contextual.map(({ ratio }) => ratio),
					utility: requireValue(lifted).utility,
				}),
			)
			// Three forms on two surfaces, and two labelled bars on two surfaces.
			expect(requireValue(lifted).tracks).toHaveLength(6)
			expect(requireValue(lifted).labels).toHaveLength(4)
			for (const ratio of requireValue(lifted).tracks)
				expect(ratio, `${look.name} fill`).toBeGreaterThanOrEqual(3)
			for (const ratio of requireValue(lifted).labels)
				expect(ratio, `${look.name} label`).toBeGreaterThanOrEqual(4.5)
			for (const ratio of requireValue(bootstrapPaint).tracks)
				expect(ratio, `${look.name} stock fill`).toBeLessThan(3)
			// A success, a danger, a newline-separated success, and a tab-separated success bar on two
			// surfaces keep their stock label ink on their stock fill.
			expect(requireValue(lifted).contextual, `${look.name} contextual`).toHaveLength(8)
			expect
				.soft(
					requireValue(lifted).contextual.map(({ paint }) => paint),
					`${look.name} contextual`,
				)
				.toStrictEqual(requireValue(bootstrapPaint).contextual.map(({ paint }) => paint))
			// A plain bar that carries `bg-gradient` or `bg-opacity-50` alone, on two surfaces, is lifted.
			expect(requireValue(lifted).utility, `${look.name} utility`).toHaveLength(4)
			expect
				.soft(
					requireValue(lifted).utility.filter(({ fill, label }) => fill < 3 || label < 4.5),
					`${look.name} utility`,
				)
				.toEqual([])
		},
	)

	it("skips exactly the bars that carry one of Bootstrap's or Veneer's background-color utilities, as the two compiled sheets declare them", () => {
		// Each sheet's own compile is the second source: the scope enumerates each utility it skips.
		const [compiled, owned] = [upstream, styles].map((text) => {
			const adopted = adoptSheet(text)
			try {
				return flattenRules(adopted.sheet)
			} finally {
				adopted.release()
			}
		})
		const utilities = [...requireValue(compiled), ...requireValue(owned)]
			.filter(
				({ selector, declarations }) =>
					/^\.bg-[\w-]+$/u.test(selector) &&
					declarations.some(({ property }) => property === 'background-color'),
			)
			.map(({ selector }) => selector.slice(1))
			.sort()
		const skipped = [
			...new Set(
				requireValue(owned)
					.filter(({ selector }) => selector.startsWith('.progress-bar:not('))
					.flatMap(({ selector }) =>
						Array.from(selector.matchAll(/\[class~="([^"]+)"\]/gu), (match) => match[1]),
					),
			),
		].sort()
		expect(utilities).toEqual(
			expect.arrayContaining(['bg-success', 'bg-body-tertiary', 'bg-page', 'bg-purple-subtle']),
		)
		expect(utilities).not.toContain('bg-gradient')
		expect(utilities).not.toContain('bg-opacity-50')
		expect(skipped).toEqual(utilities)
	})

	it.each(LIGHT_LOOKS)(
		'keeps a bar, a stacked bar, and native progress as Bootstrap paints them in light, in $name',
		async (look) => {
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const scoped = renderContrastLook(look, PROGRESS, PROGRESS_FORMS)
			const stock = renderContrastLook(look, '', PROGRESS_FORMS)
			teardown.add(() => scoped.remove())
			teardown.add(() => stock.remove())
			const readings = []
			for (const root of [scoped, stock]) {
				const paint: Array<string | readonly number[]> = []
				for (const bar of root.querySelectorAll('.progress-bar'))
					paint.push(readStyle(bar, 'color'), readStyle(bar, 'background-color'))
				for (const native of collectPlanted(root, 'native')) {
					const shot = requireValue(
						await paintImage(await page.screenshot({ element: native, save: false })),
					)
					const { width, height } = shot.canvas
					for (const x of [0.25, 0.75])
						paint.push(
							Array.from(
								shot.getImageData(Math.floor(width * x), Math.floor(height / 2), 1, 1).data,
							),
						)
				}
				readings.push(paint)
			}
			// Two bars and a native fill and track, each on two surfaces.
			expect(requireValue(readings[0])).toHaveLength(12)
			expect(readings[0]).toEqual(readings[1])
		},
	)

	it.each(DARK_LOOKS)(
		"relights a light island under a dark root to Bootstrap's paint and stops at contrast-none, beside a lifted sibling, in $name",
		async (look) => {
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const content = `<div data-case="lifted">${PROGRESS_FORMS}</div><div data-case="island" data-bs-theme="light" class="bg-body">${PROGRESS_FORMS}</div><div data-case="bounded" class="${NONE}">${PROGRESS_FORMS}</div>`
			const scoped = renderContrastLook(look, PROGRESS, content)
			const stock = renderContrastLook(look, '', content)
			teardown.add(() => scoped.remove())
			teardown.add(() => stock.remove())
			const readings = []
			for (const root of [scoped, stock]) {
				const cases: Record<string, Array<string | readonly number[]>> = {}
				for (const group of root.querySelectorAll<HTMLElement>(
					'[data-surface="body"] [data-case]',
				)) {
					const paint: Array<string | readonly number[]> = []
					for (const bar of group.querySelectorAll('.progress-bar'))
						paint.push(readStyle(bar, 'color'), readStyle(bar, 'background-color'))
					paint.push(await readShotPixel(requireValue(group.querySelector('progress')), 0.25, 0.5))
					cases[requireValue(group.dataset.case)] = paint
				}
				readings.push(cases)
			}
			const [lifting, bootstrapPaint] = readings.map((reading) => requireValue(reading))
			expect(Object.keys(requireValue(lifting))).toEqual(['lifted', 'island', 'bounded'])
			// The sibling lifts every bar's label and fill and the native fill.
			expect(
				requireValue(requireValue(lifting).lifted).filter(
					(value, index) =>
						JSON.stringify(value) ===
						JSON.stringify(requireValue(requireValue(bootstrapPaint).lifted)[index]),
				),
			).toEqual([])
			// A light island reads Bootstrap's light paint, and a subtree under contrast-none reads the stock dark paint.
			expect(requireValue(lifting).island, `${look.name} island`).toEqual(
				requireValue(bootstrapPaint).island,
			)
			expect(requireValue(lifting).bounded, `${look.name} bounded`).toEqual(
				requireValue(bootstrapPaint).bounded,
			)
		},
	)

	it.each(DARK_LOOKS)(
		'lifts a dark part inside a light island under a dark root and relights a light part inside it again, in $name',
		async (look) => {
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const content =
				`<div data-case="outer">${PROGRESS_FORMS}</div>` +
				`<div data-bs-theme="light" class="bg-body" data-case="island">${PROGRESS_FORMS}</div>` +
				`<div data-bs-theme="light" class="bg-body"><div data-bs-theme="dark" class="bg-body" data-case="inner-dark">${PROGRESS_FORMS}</div></div>` +
				`<div data-bs-theme="light" class="bg-body"><div data-bs-theme="dark" class="bg-body"><div data-bs-theme="light" class="bg-body" data-case="inner-light">${PROGRESS_FORMS}</div></div></div>`
			const scoped = renderContrastLook(look, PROGRESS, content)
			const stock = renderContrastLook(look, '', content)
			teardown.add(() => scoped.remove())
			teardown.add(() => stock.remove())
			const results = []
			for (const root of [scoped, stock]) {
				const cases: Record<string, Array<string | readonly number[]>> = {}
				for (const group of root.querySelectorAll<HTMLElement>(
					'[data-surface="body"] [data-case]',
				)) {
					const paint: Array<string | readonly number[]> = []
					for (const bar of group.querySelectorAll('.progress-bar'))
						paint.push(readStyle(bar, 'color'), readStyle(bar, 'background-color'))
					paint.push(await readShotPixel(requireValue(group.querySelector('progress')), 0.25, 0.5))
					cases[requireValue(group.dataset.case)] = paint
				}
				results.push(cases)
			}
			const [lifted, plain] = results.map((entry) => requireValue(entry))
			expect(Object.keys(requireValue(lifted))).toEqual([
				'outer',
				'island',
				'inner-dark',
				'inner-light',
			])
			expect(requireValue(lifted)['inner-dark'], `${look.name} inner-dark`).toEqual(
				requireValue(lifted).outer,
			)
			expect(
				requireValue(requireValue(lifted)['inner-dark']).filter(
					(value, index) =>
						JSON.stringify(value) ===
						JSON.stringify(requireValue(requireValue(plain)['inner-dark'])[index]),
				),
				`${look.name} inner-dark vs stock`,
			).toEqual([])
			expect(requireValue(lifted).island, `${look.name} island`).toEqual(requireValue(plain).island)
			expect(requireValue(lifted)['inner-light'], `${look.name} inner-light`).toEqual(
				requireValue(plain)['inner-light'],
			)
		},
	)

	it('keeps a dark native progress on the fill forced colors paint, as its stock twin paints it', async () => {
		teardown.add(() => releaseMedia())
		for (const text of [bootstrap, styles, themes]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		await stageMedia({ forced: true })
		for (const look of DARK_LOOKS) {
			const scoped = renderContrastLook(look, PROGRESS, PROGRESS_FORMS)
			const stock = renderContrastLook(look, '', PROGRESS_FORMS)
			teardown.add(() => scoped.remove())
			teardown.add(() => stock.remove())
			const [lifting, bootstrapPaint] = [scoped, stock].map((root) =>
				requireValue(collectPlanted(root, 'native')[0]),
			)
			expect(await readShotPixel(requireValue(lifting), 0.25, 0.5), `${look.name}`).toStrictEqual(
				await readShotPixel(requireValue(bootstrapPaint), 0.25, 0.5),
			)
		}
	})

	it.each(EDGE_CASES)(
		'keeps the edge that an enabled control of a group shares with a disabled one at 3:1 where a scope lifts it and no weaker than its free edge elsewhere, in $mode under $scope with $look',
		async ({ mode, scope, look, lifts }) => {
			await page.viewport(1280, 2400)
			teardown.add(() => page.viewport(1280, 720))
			for (const text of [bootstrap, styles]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const fixture = render(
				`<div class="${scope} bg-body p-3 d-flex flex-wrap gap-3" data-bs-theme="${mode}">${CONTRAST_EDGE_ROWS.map(
					({ group, controls }) =>
						`<div class="${group}" style="width: 14rem">${controls.map((name) => CONTRAST_EDGE_STATES[name]).join('')}</div>`,
				)
					.join('')
					.replaceAll('btn-body', look)}</div>`,
			)
			teardown.add(() => fixture.remove())
			await waitForAnimations(fixture)
			const host = requireValue(fixture.firstElementChild)
			const shot = requireValue(
				await paintImage(await page.screenshot({ element: host, save: false })),
			)
			const origin = host.getBoundingClientRect()
			const scale = shot.canvas.width / origin.width
			const surface = requireValue(parseColor(readStyle(host, 'background-color')))
			// A row under the foot of the viewport is not in the shot.
			expect(origin.bottom).toBeLessThanOrEqual(window.innerHeight)
			const lost = CONTRAST_EDGE_ROWS.flatMap(({ group, controls, enabled }, index) => {
				const parts = requireValue(host.children[index]).querySelectorAll(EDGE_PARTS)
				const [start, end, owner] = [parts[0], parts[1], parts[enabled]].map((part) =>
					requireValue(part).getBoundingClientRect(),
				)
				if (!start || !end || !owner) throw new Error('Missing part')
				// The shared edge, then an edge of the enabled control that no neighbor touches.
				const [shared, free] = (
					group === 'btn-group-vertical'
						? [
								[start.left + 12, end.top],
								[owner.left, owner.top + owner.height / 2],
							]
						: [
								[end.left, start.top + 12],
								[owner.left + owner.width / 2, owner.top],
							]
				).map(([x = 0, y = 0]) => {
					const [red, green, blue] = shot.getImageData(
						Math.round((x - origin.left + 0.5) * scale - 0.5),
						Math.round((y - origin.top + 0.5) * scale - 0.5),
						1,
						1,
					).data
					return measureContrast(
						requireValue(parseColor(`rgb(${red}, ${green}, ${blue})`)),
						surface,
					)
				})
				const contrast = requireValue(shared)
				const bar = requireValue(parts[enabled]).matches(lifts) ? 3 : requireValue(free)
				return contrast >= bar
					? []
					: [`${group}: ${controls.join(', ')} at ${contrast.toFixed(2)} of ${bar.toFixed(2)}`]
			})
			expect(CONTRAST_EDGE_ROWS).toHaveLength(118)
			expect(lost).toEqual([])
		},
	)

	it.each(['light', 'dark'])(
		'keeps the shared edge in a right-to-left row, past a hidden input, and beside a badge that shows whole on the corner of a button, in %s',
		async (mode) => {
			for (const text of [bootstrap, styles]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const { enabled, disabled } = CONTRAST_EDGE_STATES
			const rows = [
				`<div class="btn-group" dir="rtl" style="width: 14rem">${enabled}${disabled}</div>`,
				`<div class="btn-group" style="width: 14rem">${enabled}<input type="hidden" name="alerts" value="0">${disabled}</div>`,
				`<div class="btn-group" style="width: 14rem">${enabled}${disabled.replace('Aa', 'Aa<span class="position-absolute top-0 start-0 translate-middle badge text-bg-danger" data-badge>9</span>')}</div>`,
			]
			const fixture = render(
				`<div class="${OUTLINE} ${FIELD} ${DISABLED} bg-body p-3 d-flex gap-3" data-bs-theme="${mode}">${rows.join('')}</div>`,
			)
			teardown.add(() => fixture.remove())
			await waitForAnimations(fixture)
			const host = requireValue(fixture.firstElementChild)
			const shot = requireValue(
				await paintImage(await page.screenshot({ element: host, save: false })),
			)
			const origin = host.getBoundingClientRect()
			const scale = shot.canvas.width / origin.width
			const badge = requireValue(host.querySelector('[data-badge]'))
			const corner = badge.getBoundingClientRect()
			const boxes = [...host.children].map((row) =>
				[...row.querySelectorAll('.btn')]
					.map((part) => part.getBoundingClientRect())
					.sort((first, second) => first.left - second.left),
			)
			const points = [
				...boxes.flatMap(([left, right]) => [
					[requireValue(left).right - 1, requireValue(left).bottom - 8],
					[requireValue(right).left, requireValue(right).bottom - 8],
				]),
				[corner.left + 3, corner.top + corner.height / 2],
			]
			const colors = points.map(([x = 0, y = 0]) => {
				const [red, green, blue] = shot.getImageData(
					Math.round((x - origin.left + 0.5) * scale - 0.5),
					Math.round((y - origin.top + 0.5) * scale - 0.5),
					1,
					1,
				).data
				return `rgb(${red}, ${green}, ${blue})`
			})
			const surface = requireValue(parseColor(readStyle(host, 'background-color')))
			expect(
				colors
					.slice(0, -1)
					.map((color) => measureContrast(requireValue(parseColor(color)), surface) >= 3),
			).toEqual([true, true, true, true, true, true])
			expect(matchesColor(requireValue(colors.at(-1)), readStyle(badge, 'background-color'))).toBe(
				true,
			)
		},
	)

	it.each(EDGE_LOOKS)(
		'leaves each control of a group the layer and the isolation that it has with no scope, at rest and in focus, under $scope with $look',
		({ scope, look }) => {
			for (const text of [bootstrap, styles]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const [scoped, plain] = [scope, ''].map((names) => {
				const fixture = render(
					`<div class="${names}">${CONTRAST_EDGE_ROWS.map(
						({ group, controls }) =>
							`<div class="${group}" data-row="${group}: ${controls.join(', ')}">${controls.map((name) => CONTRAST_EDGE_STATES[name]).join('')}</div>`,
					)
						.join('')
						.replaceAll('btn-body', look)}</div>`,
				)
				teardown.add(() => fixture.remove())
				return [...fixture.querySelectorAll<HTMLElement>('[data-row]')].flatMap((group) => {
					const parts = [group, ...group.querySelectorAll<HTMLElement>('*')]
					// The first step takes no focus, so it reads the group at rest.
					return [undefined, ...parts].map((target) => {
						target?.focus({ preventScroll: true })
						const layers = parts.map(
							(part) => `${readStyle(part, 'z-index')} ${readStyle(part, 'isolation')}`,
						)
						target?.blur()
						return `${group.dataset['row']} | ${target?.className}: ${layers.join(', ')}`
					})
				})
			})
			expect(requireValue(plain).length).toBeGreaterThan(CONTRAST_EDGE_ROWS.length)
			expect(scoped).toEqual(plain)
		},
	)

	it.each(EDGE_CASES)(
		'tells each disabled control of a group from its enabled twin by fill or by ink, in $mode under $scope with $look',
		({ mode, scope, look }) => {
			for (const text of [bootstrap, styles]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const fixture = render(
				`<div class="${scope} bg-body" data-bs-theme="${mode}">${CONTRAST_EDGE_TWINS.map(
					(twins) =>
						`<div class="input-group">${twins.map((name) => CONTRAST_EDGE_STATES[name]).join('')}</div>`,
				)
					.join('')
					.replaceAll('btn-body', look)}</div>`,
			)
			teardown.add(() => fixture.remove())
			const alike = CONTRAST_EDGE_TWINS.flatMap(([disabled], index) => {
				const group = requireValue(fixture.querySelectorAll('.input-group')[index])
				// An addon draws the state on the check box that it holds.
				const [off, on] = Array.from(group.querySelectorAll(EDGE_PARTS), (part) =>
					[part, ...part.querySelectorAll('input')]
						.flatMap((element) =>
							['color', 'background-color', 'opacity'].map((name) => readStyle(element, name)),
						)
						.join(' '),
				)
				return requireValue(off) === requireValue(on) ? [disabled] : []
			})
			expect(alike).toEqual([])
		},
	)

	it.each([OUTLINE, FIELD, DISABLED])(
		'gives the same edge to a disabled control of a group that wears the scope itself, and to a link and a button of a group in a disabled fieldset, under %s',
		(scope) => {
			for (const text of [bootstrap, styles]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const { enabled, disabled, toggle, fieldOff, floatOff } = CONTRAST_EDGE_STATES
			const fixture = render(
				[
					`<div class="btn-group ${scope}">${disabled}${toggle}</div>`,
					`<div class="btn-group-vertical ${scope}">${disabled}</div>`,
					`<div class="input-group ${scope}">${fieldOff}${floatOff}${disabled}</div>`,
					`<fieldset class="${scope}" disabled><div class="btn-group">${enabled}<a class="btn btn-body" href="#berth">Aa</a></div></fieldset>`,
				].join(''),
			)
			teardown.add(() => fixture.remove())
			const parts = [...fixture.querySelectorAll('.btn, .form-control')]
			expect(parts).toHaveLength(8)
			expect(
				parts.map((part) => [
					matchesColor(
						readStyle(part, 'border-top-color'),
						readToken(part, '--bs-secondary-color'),
					),
					readStyle(part, 'background-clip'),
				]),
			).toEqual(parts.map(() => [true, 'padding-box']))
		},
	)

	it.each(MARK_CASES)(
		'tells a pressed btn-body from an unpressed one by the emphasis edge while both are disabled, alone and in a group, in $mode under $scope with prefers-contrast: $contrast',
		async ({ mode, scope, contrast }) => {
			for (const text of [bootstrap, styles]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			teardown.add(async () => {
				await sendProtocol('Emulation.setEmulatedMedia', { features: [] })
			})
			await sendProtocol('Emulation.setEmulatedMedia', {
				features: [{ name: 'prefers-contrast', value: contrast }],
			})
			await waitForCondition(
				`the page reads prefers-contrast: ${contrast}`,
				() => matchMedia(`(prefers-contrast: ${contrast})`).matches,
			)
			const { enabled, pressed, disabled, locked, held, busy, toggle, chosen } =
				CONTRAST_EDGE_STATES
			const [chosenBusy, toggleBusy] = [chosen, toggle].map((control) =>
				control.replace(' disabled>', '>').replace('<label', '<label aria-busy="true"'),
			)
			const pairs = [
				`${pressed.replace('active"', 'active" disabled')}${disabled}`,
				`${locked.replace('btn-body', 'btn-body active')}${locked}`,
				`${held}${held.replace(' active', '')}`,
				`${busy.replace('btn-body', 'btn-body active')}${busy}`,
				`${chosen}${toggle}`,
				`${chosenBusy}${toggleBusy}`,
			]
			const fixture = render(
				`<div class="${scope} bg-body" data-bs-theme="${mode}">${MARK_GROUPS.flatMap((group) => [
					...pairs.map((pair) => `<div class="${group}">${pair}</div>`),
					`<fieldset disabled><div class="${group}">${pressed}${enabled}</div></fieldset>`,
				]).join('')}</div>`,
			)
			teardown.add(() => fixture.remove())
			await waitForAnimations(fixture)
			const parts = [...fixture.querySelectorAll('.btn')]
			expect(parts).toHaveLength(56)
			// Each pair holds the pressed button first.
			const alike = parts.filter(
				(part, index) =>
					matchesColor(
						readStyle(part, 'border-top-color'),
						readToken(part, '--bs-emphasis-color'),
					) !==
					(index % 2 === 0),
			)
			expect(alike.map((part) => requireValue(part.parentElement).outerHTML)).toEqual([])
		},
	)

	it.each(MARK_CASES)(
		'tells a refused button tile from an accepted one by the invalid edge while both are disabled, alone and in a group, in $mode under $scope with prefers-contrast: $contrast',
		async ({ mode, scope, contrast }) => {
			for (const text of [bootstrap, styles]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			teardown.add(async () => {
				await sendProtocol('Emulation.setEmulatedMedia', { features: [] })
			})
			await sendProtocol('Emulation.setEmulatedMedia', {
				features: [{ name: 'prefers-contrast', value: contrast }],
			})
			await waitForCondition(
				`the page reads prefers-contrast: ${contrast}`,
				() => matchMedia(`(prefers-contrast: ${contrast})`).matches,
			)
			const pairs = ['btn-body', 'btn-outline-primary', 'btn-primary'].flatMap((look) =>
				REFUSED_TILES.map((markup) => markup.replaceAll('btn-body', look)),
			)
			const fixture = render(
				`<div class="${scope} bg-body" data-bs-theme="${mode}">${MARK_GROUPS.flatMap((group) =>
					pairs.map((pair) => pair.replace('%group%', group)),
				).join('')}</div>`,
			)
			teardown.add(() => fixture.remove())
			await waitForAnimations(fixture)
			const parts = [...fixture.querySelectorAll('.tile')]
			expect(parts).toHaveLength(MARK_GROUPS.length * pairs.length * 2)
			// Each pair holds the refused tile first.
			const alike = parts.filter(
				(part, index) =>
					matchesColor(
						readStyle(part, 'border-top-color'),
						readToken(part, '--bs-form-invalid-border-color'),
					) !==
					(index % 2 === 0),
			)
			expect(alike.map((part) => requireValue(part.parentElement).outerHTML)).toEqual([])
		},
	)

	it.each(MARK_CASES)(
		'tells a disabled button, toggle, and check label from the enabled twin under forced colors, held or not, alone and in a group, in $mode under $scope with prefers-contrast: $contrast',
		async ({ mode, scope, contrast }) => {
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
			const forms = MARK_GROUPS.flatMap((group) =>
				DISABLED_FORMS.flatMap((form) => [form, form.replace(/ (?:active|checked)/u, '')]).map(
					(form) => form.replace('%group%', group),
				),
			)
			const [disabled, enabled] = [
				forms,
				forms.map((form) => form.replace(/ (?:disabled|aria-\w+="true")/u, '')),
			].map((markups) => {
				const fixture = render(
					`<div class="${scope} bg-body" data-bs-theme="${mode}">${markups.join('')}</div>`,
				)
				teardown.add(() => fixture.remove())
				return Array.from(fixture.querySelectorAll('.btn, .form-check-label'), (part) =>
					PROPERTIES.map((property) => readStyle(part, property)).join(' '),
				)
			})
			await waitForAnimations(document.body)
			expect(disabled).toHaveLength(forms.length)
			expect(forms.filter((_, index) => disabled?.[index] === enabled?.[index])).toEqual([])
		},
	)

	it.each([OUTLINE, FIELD, DISABLED])(
		'leaves the edge of a disabled link button, flush field, and validated field of a group, and of a disabled field in its menu, as it is with no scope, under %s',
		(scope) => {
			for (const text of [bootstrap, styles]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const { disabled, fieldOff, floatOff, tagsOff } = CONTRAST_EDGE_STATES
			const markup = [
				disabled.replace('btn-body', 'btn-link'),
				fieldOff.replace('form-control', 'form-control form-control-flush'),
				fieldOff.replace('form-control', 'form-control is-invalid'),
				fieldOff.replace('form-control', 'form-control is-valid'),
				floatOff.replace('form-control', 'form-control is-invalid'),
				tagsOff.replace('tags-input"', 'tags-input" aria-invalid="true"'),
				`<div class="dropdown-menu">${fieldOff}</div>`,
			].join('')
			const [scoped, plain] = [scope, ''].map((names) => {
				const fixture = render(
					`<div class="${names}"><div class="input-group">${markup}</div></div>`,
				)
				teardown.add(() => fixture.remove())
				return Array.from(fixture.querySelectorAll('.btn, .form-control'), (part) => [
					part.className,
					readStyle(part, 'border-top-color'),
					readStyle(part, 'border-bottom-color'),
				])
			})
			expect(plain).toHaveLength(7)
			expect(scoped).toEqual(plain)
		},
	)

	it.each([
		{ scope: OUTLINE, token: '--vn-form-focus-border' },
		{ scope: FIELD, token: '--bs-link-color' },
		{ scope: DISABLED, token: '--vn-form-focus-border' },
	])(
		'keeps the focus edge of a tags host in an input-group whose chip has the focus beside a disabled input, under $scope',
		async ({ scope, token }) => {
			teardown.add(() => releaseMedia())
			await stageMedia({ motion: false })
			for (const text of [bootstrap, styles]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const fixture = render(
				`<div class="${scope}"><div class="input-group">${CONTRAST_EDGE_STATES.tagsOff.replace('<input', '<span class="chip">Desk<button type="button" class="chip-remove" aria-label="Remove Desk"></button></span><input')}</div></div>`,
			)
			teardown.add(() => fixture.remove())
			const host = requireValue(fixture.querySelector('.tags'))
			requireValue(host.querySelector('button')).focus()
			expect(host.matches(':focus-within')).toBe(true)
			expect(matchesColor(readStyle(host, 'border-top-color'), readToken(host, token))).toBe(true)
		},
	)

	it.each(['light', 'dark'])(
		'keeps the lifted edge of an addon at 3:1 while the check box that it holds has the focus, in %s',
		async (mode) => {
			teardown.add(() => releaseMedia())
			await stageMedia({ motion: false })
			for (const text of [bootstrap, styles]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const { addon, field } = CONTRAST_EDGE_STATES
			const fixture = render(
				`<div class="${FIELD} bg-body p-3" data-bs-theme="${mode}"><div class="input-group" style="width: 14rem">${addon}${field}</div></div>`,
			)
			teardown.add(() => fixture.remove())
			const surface = requireValue(fixture.firstElementChild)
			const host = requireValue(fixture.querySelector('.input-group-text'))
			const resting = readStyle(host, 'border-top-color')
			requireValue(host.querySelector('input')).focus()
			expect(host.matches(':focus-within')).toBe(true)
			expect(readStyle(host, 'border-top-color')).toBe(resting)
			expect(readColorContrast(surface, resting)).toBeGreaterThanOrEqual(3)
		},
	)

	it.each(CONTRAST_LOOKS)(
		'inverts an open outline toggle to active paint at 4.5:1, reads an outline link of a disabled fieldset as disabled, open or not, and fills a checked disabled outline toggle apart from an unchecked one in $name',
		(look) => {
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const markup = KEYS.map(
				(key) =>
					`<button type="button" class="btn btn-outline-${key} active" data-state="active-${key}">Active</button>` +
					`<button type="button" class="btn btn-outline-${key} dropdown-toggle show" data-state="show-${key}">Open</button>` +
					`<fieldset disabled><a class="btn btn-outline-${key} dropdown-toggle show" href="#" role="button" data-state="fieldset-show-${key}">Open</a><a class="btn btn-outline-${key}" href="#" role="button" data-state="fieldset-rest-${key}">Rest</a></fieldset>` +
					`<input type="checkbox" class="btn-check" id="locked-on-${key}" checked disabled><label class="btn btn-outline-${key}" for="locked-on-${key}" data-state="locked-on-${key}">Locked</label>` +
					`<input type="checkbox" class="btn-check" id="locked-off-${key}" disabled><label class="btn btn-outline-${key}" for="locked-off-${key}" data-state="locked-off-${key}">Plain</label>`,
			).join('')
			const scoped = renderContrastLook(look, OUTLINE, markup)
			teardown.add(() => scoped.remove())
			const surface = requireValue(scoped.querySelector('[data-surface="body"]'))
			for (const key of KEYS) {
				const active = requireValue(collectPlanted(surface, `active-${key}`)[0])
				const open = requireValue(collectPlanted(surface, `show-${key}`)[0])
				const locked = requireValue(collectPlanted(surface, `locked-on-${key}`)[0])
				const plain = requireValue(collectPlanted(surface, `locked-off-${key}`)[0])
				expect(
					['color', 'background-color', 'border-top-color'].map((property) =>
						readStyle(open, property),
					),
					`${look.name} show-${key}`,
				).toStrictEqual(
					['color', 'background-color', 'border-top-color'].map((property) =>
						readStyle(active, property),
					),
				)
				expect(readContrast(open), `${look.name} show-${key} contrast`).toBeGreaterThanOrEqual(4.5)
				for (const state of ['fieldset-show', 'fieldset-rest']) {
					const link = requireValue(collectPlanted(surface, `${state}-${key}`)[0])
					expect(
						['color', 'background-color', 'border-top-color'].map((property) =>
							readStyle(link, property),
						),
						`${look.name} ${state}-${key}`,
					).toStrictEqual(
						['color', 'background-color', 'border-top-color'].map((property) =>
							readStyle(plain, property),
						),
					)
				}
				expect(
					matchesColor(readStyle(locked, 'color'), readToken(locked, '--bs-body-bg')),
					`${look.name} locked-${key} ink`,
				).toBe(true)
				expect(
					matchesColor(
						readStyle(locked, 'background-color'),
						readToken(locked, '--bs-secondary-color'),
					),
					`${look.name} locked-${key} fill`,
				).toBe(true)
				expect(
					matchesColor(
						readStyle(locked, 'border-top-color'),
						readToken(locked, '--bs-secondary-color'),
					),
					`${look.name} locked-${key} border`,
				).toBe(true)
				expect(readStyle(plain, 'background-color'), `${look.name} plain-${key} fill`).toBe(
					'rgba(0, 0, 0, 0)',
				)
			}
		},
	)

	it.each(['light', 'dark'])(
		'keeps the validation edge of a field, enabled or disabled, over its enabled left button when a disabled button follows in %s',
		async (mode) => {
			for (const text of [bootstrap, styles]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const rows = [
				{
					name: 'invalid',
					layer: '4',
					token: '--bs-form-invalid-border-color',
					markup:
						'<div class="input-group" style="width: 14rem"><button type="button" class="btn btn-body">-</button><input class="form-control is-invalid" aria-label="Count" value="4"><button type="button" class="btn btn-body" disabled>+</button></div>',
				},
				{
					name: 'valid',
					layer: '3',
					token: '--bs-form-valid-border-color',
					markup:
						'<div class="input-group" style="width: 14rem"><button type="button" class="btn btn-body">-</button><input class="form-control is-valid" aria-label="Count" value="4"><button type="button" class="btn btn-body" disabled>+</button></div>',
				},
				{
					name: 'invalid-disabled',
					layer: '4',
					token: '--bs-form-invalid-border-color',
					markup:
						'<div class="input-group" style="width: 14rem"><button type="button" class="btn btn-body">-</button><input class="form-control is-invalid" aria-label="Count" value="4" disabled><button type="button" class="btn btn-body" disabled>+</button></div>',
				},
				{
					name: 'validated-invalid',
					layer: '4',
					token: '--bs-form-invalid-border-color',
					markup:
						'<form class="was-validated"><div class="input-group" style="width: 14rem"><button type="button" class="btn btn-body">-</button><input class="form-control" aria-label="Count" required><button type="button" class="btn btn-body" disabled>+</button></div></form>',
				},
			]
			const fixture = render(
				`<div class="${OUTLINE} ${FIELD} ${DISABLED} bg-body p-3 d-flex flex-wrap gap-3" data-bs-theme="${mode}">${rows.map((row) => row.markup).join('')}</div>`,
			)
			teardown.add(() => fixture.remove())
			await waitForAnimations(fixture)
			const host = requireValue(fixture.firstElementChild)
			const shot = requireValue(
				await paintImage(await page.screenshot({ element: host, save: false })),
			)
			const origin = host.getBoundingClientRect()
			const scale = shot.canvas.width / origin.width
			const surface = requireValue(parseColor(readStyle(host, 'background-color')))
			const results = rows.map((row, index) => {
				const field = requireValue(
					requireValue(host.children[index]).querySelector('.form-control'),
				)
				const box = field.getBoundingClientRect()
				const [red, green, blue] = shot.getImageData(
					Math.round((box.left - origin.left + 0.5) * scale - 0.5),
					Math.round((box.top + 12 - origin.top + 0.5) * scale - 0.5),
					1,
					1,
				).data
				const edge = requireValue(parseColor(`rgb(${red}, ${green}, ${blue})`))
				return {
					name: row.name,
					layer: readStyle(field, 'z-index'),
					marked: matchesColor(edge, readToken(field, row.token)),
					contrast: measureContrast(edge, surface) >= 3,
				}
			})
			expect(results).toStrictEqual(
				rows.map(({ name, layer }) => ({ name, layer, marked: true, contrast: true })),
			)
		},
	)

	it.each(CONTRAST_LOOKS)(
		'keeps the validation border on a refused outline tile under contrast-outline and prefers-contrast: more, including under an outer was-validated form, in $name',
		async (look) => {
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			teardown.add(async () => {
				await sendProtocol('Emulation.setEmulatedMedia', { features: [] })
			})
			const markup = [
				'<form><input type="radio" class="btn-check is-invalid" id="refused-class" name="class-tile" required><label class="btn btn-outline-secondary tile" for="refused-class" data-state="class">Class</label></form>',
				'<form class="was-validated"><input type="radio" class="btn-check" id="refused-inner" name="inner-tile" required><label class="btn btn-outline-primary tile" for="refused-inner" data-state="inner">Inner</label></form>',
				'<form><input type="radio" class="btn-check" id="refused-plain" name="plain-tile"><label class="btn btn-outline-secondary tile" for="refused-plain" data-state="plain">Plain</label></form>',
			].join('')
			const scoped = renderContrastLook(look, OUTLINE, markup)
			const outer = render(
				`<div data-bs-theme="${look.mode}"${look.pack ? ' data-vn-theme="onehalf"' : ''} class="bg-body text-body p-3"><form class="was-validated"><div class="${OUTLINE}"><input type="radio" class="btn-check" id="refused-outer" name="outer-tile" required><label class="btn btn-outline-secondary tile" for="refused-outer" data-state="outer">Outer</label></div></form></div>`,
			)
			const bare = renderContrastLook(look, '', markup)
			for (const root of [scoped, outer, bare]) teardown.add(() => root.remove())
			const body = requireValue(scoped.querySelector('[data-surface="body"]'))
			for (const state of ['class', 'inner']) {
				const tile = requireValue(collectPlanted(body, state)[0])
				expect(
					matchesColor(
						readStyle(tile, 'border-top-color'),
						readToken(tile, '--bs-form-invalid-border-color'),
					),
					`${look.name} ${state}`,
				).toBe(true)
				expect(
					readColorContrast(body, readStyle(tile, 'border-top-color')),
					`${look.name} ${state} contrast`,
				).toBeGreaterThanOrEqual(3)
			}
			const outerTile = requireValue(collectPlanted(outer, 'outer')[0])
			expect(
				matchesColor(
					readStyle(outerTile, 'border-top-color'),
					readToken(outerTile, '--bs-form-invalid-border-color'),
				),
				`${look.name} outer`,
			).toBe(true)
			const plainTile = requireValue(
				collectPlanted(requireValue(scoped.querySelector('[data-surface="body"]')), 'plain')[0],
			)
			expect(
				matchesColor(
					readStyle(plainTile, 'border-top-color'),
					readToken(plainTile, '--bs-emphasis-color'),
				),
				`${look.name} plain`,
			).toBe(true)
			await sendProtocol('Emulation.setEmulatedMedia', {
				features: [{ name: 'prefers-contrast', value: 'more' }],
			})
			await waitForCondition(
				'the page reads prefers-contrast: more',
				() => matchMedia('(prefers-contrast: more)').matches,
			)
			await waitForAnimations(document.body)
			for (const state of ['class', 'inner']) {
				const tile = requireValue(
					collectPlanted(requireValue(bare.querySelector('[data-surface="body"]')), state)[0],
				)
				expect(
					matchesColor(
						readStyle(tile, 'border-top-color'),
						readToken(tile, '--bs-form-invalid-border-color'),
					),
					`${look.name} more ${state}`,
				).toBe(true)
			}
		},
	)

	it('paints the rest boundary of check boxes, radios, and switches at 3:1 in four looks and keeps every other state', async () => {
		for (const text of [bootstrap, styles, themes]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		for (const look of CONTRAST_LOOKS) {
			const scoped = renderContrastLook(look, CHECK, BOUNDARY_CONTROLS)
			const stock = renderContrastLook(look, '', BOUNDARY_CONTROLS)
			teardown.add(() => scoped.remove())
			teardown.add(() => stock.remove())
			for (const fixture of [scoped, stock])
				for (const box of collectBoundaryBoxes(fixture, 'mixed')) box.indeterminate = true
			console.info(
				'Rest boundary',
				JSON.stringify({
					look: look.name,
					scoped: REST.flatMap((state) =>
						collectBoundaryBoxes(scoped, state).map((box) =>
							Number(readMarkContrast(box).toFixed(2)),
						),
					),
					stock: REST.flatMap((state) =>
						collectBoundaryBoxes(stock, state).map((box) =>
							Number(readMarkContrast(box).toFixed(2)),
						),
					),
				}),
			)
			for (const state of REST) {
				expect(collectBoundaryBoxes(scoped, state), `${look.name} ${state}`).toHaveLength(2)
				for (const box of collectBoundaryBoxes(scoped, state))
					expect(readMarkContrast(box), `${look.name} ${state}`).toBeGreaterThanOrEqual(3)
				// The stock boundary is Bootstrap's `--bs-border-color`, which falls under the bar.
				for (const box of collectBoundaryBoxes(stock, state))
					expect(readMarkContrast(box), `${look.name} stock ${state}`).toBeLessThan(3)
			}
			for (const state of KEPT)
				for (const [index, box] of collectBoundaryBoxes(scoped, state).entries()) {
					const counterpart = requireValue(collectBoundaryBoxes(stock, state)[index])
					for (const property of ['border-top-color', 'background-color'])
						expect(readStyle(box, property), `${look.name} ${state} ${property}`).toBe(
							readStyle(counterpart, property),
						)
				}
			for (const box of [
				...collectBoundaryBoxes(scoped, 'checked'),
				...collectBoundaryBoxes(scoped, 'mixed'),
			])
				expect(
					matchesColor(readStyle(box, 'background-color'), readToken(box, '--bs-primary')),
					`${look.name} checked fill`,
				).toBe(true)
			// A disabled box at rest takes the same boundary, and a focused box keeps it, so the ring is
			// the one cue that changes on focus.
			const box = requireValue(collectBoundaryBoxes(scoped, 'check')[0])
			const resting = readStyle(box, 'border-top-color')
			expect(
				readStyle(requireValue(collectBoundaryBoxes(scoped, 'disabled')[0]), 'border-top-color'),
				`${look.name}`,
			).toBe(resting)
			requireValue(scoped.querySelector<HTMLElement>('[data-start]')).focus()
			await pressKeys('{Tab}')
			expect(document.activeElement, `${look.name}`).toBe(box)
			expect(box.matches(':focus-visible'), `${look.name}`).toBe(true)
			expect(readStyle(box, 'border-top-color'), `${look.name}`).toBe(resting)
		}
	})

	it.each(PACK_LOOKS)(
		'edges a checked or indeterminate form-check-input at 3:1 inside a subtle primary surface or tile under contrast-check, and keeps plain body surfaces and validated inputs intact, in $name',
		async ({ name, mode, pack }) => {
			teardown.add(() => releaseMedia())
			teardown.add(async () => {
				await sendProtocol('Emulation.setEmulatedMedia', { features: [] })
			})
			for (const text of [bootstrap, styles, defaultPack, themes, highcontrast]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const controls =
				'<label class="card tile p-2" data-surface="tile-radio"><input class="form-check-input" type="radio" checked data-lifted="tile-radio"></label>' +
				'<label class="card tile p-2" data-surface="tile-check"><input class="form-check-input" type="checkbox" checked data-lifted="tile-check"></label>' +
				'<input class="btn-check" type="checkbox" checked><div class="card tile p-2" data-surface="tile-sibling"><input class="form-check-input" type="checkbox" checked data-lifted="tile-sibling"></div>' +
				'<label class="card tile p-2" data-surface="tile-unchecked"><input class="form-check-input" type="checkbox" data-mixed data-kept="tile-unchecked-mixed"></label>' +
				'<div class="bg-primary-subtle p-2" data-surface="bg-subtle">' +
				'<input class="form-check-input" type="checkbox" checked data-lifted="bg-checked">' +
				'<input class="form-check-input" type="checkbox" data-mixed data-lifted="bg-mixed">' +
				'<div class="card p-2"><input class="form-check-input" type="checkbox" checked data-kept="nested-card"></div>' +
				'<ul class="list-group">' +
				'<li class="list-group-item list-group-item-primary active"><input class="form-check-input" type="checkbox" checked data-kept="nested-primary-active"></li>' +
				'<li class="list-group-item active"><input class="form-check-input" type="checkbox" checked data-kept="nested-active"></li>' +
				'<li class="list-group-item list-group-item-secondary"><input class="form-check-input" type="checkbox" checked data-kept="nested-secondary-row"></li>' +
				'</ul>' +
				'<div class="alert alert-secondary"><input class="form-check-input" type="checkbox" checked data-kept="nested-alert-secondary"></div>' +
				'<div class="bg-page"><input class="form-check-input" type="checkbox" checked data-kept="nested-bg-page"></div>' +
				'<div class="callout"><input class="form-check-input" type="checkbox" checked data-kept="nested-callout"></div>' +
				'<div data-vn-tone="warning"><input class="form-check-input" type="checkbox" checked data-kept="nested-tone-warning"></div>' +
				'<div class="bg-dark"><input class="form-check-input" type="checkbox" checked data-kept="nested-bg-dark"></div>' +
				'<input class="form-check-input is-valid" type="checkbox" checked data-valid="class">' +
				'<input class="form-check-input is-invalid" type="checkbox" checked data-invalid="class">' +
				'<form class="was-validated"><input class="form-check-input" type="checkbox" checked data-valid="validated"><input class="form-check-input" type="checkbox" required data-invalid="validated"></form>' +
				'</div>' +
				'<div class="alert alert-primary" data-surface="alert"><input class="form-check-input" type="checkbox" checked data-lifted="alert"></div>' +
				'<ul class="list-group">' +
				'<li class="list-group-item list-group-item-primary" data-surface="row"><input class="form-check-input" type="checkbox" checked data-lifted="row"></li>' +
				'<li class="list-group-item list-group-item-primary active"><input class="form-check-input" type="checkbox" checked data-kept="row-active"></li>' +
				'<li class="list-group-item list-group-item-primary" aria-current="true"><input class="form-check-input" type="checkbox" checked data-kept="row-current"></li>' +
				'<li class="list-group-item list-group-item-primary" role="option" aria-selected="true"><input class="form-check-input" type="checkbox" checked data-kept="row-option"></li>' +
				'</ul>' +
				'<div data-vn-tone="primary" data-surface="tone"><input class="form-check-input" type="checkbox" checked data-lifted="tone"></div>' +
				'<div class="bg-body p-2"><input class="form-check-input" type="checkbox" checked data-kept="body-checked"><input class="form-check-input" type="checkbox" data-mixed data-kept="body-mixed"></div>'
			const fixture = render(
				`<div data-vn-theme="${pack}" data-bs-theme="${mode}" class="bg-body text-body">` +
					`<div class="${CHECK}" data-branch="scoped">${controls}<div class="${NONE}" data-branch="bounded"><div class="bg-primary-subtle p-2"><input class="form-check-input" type="checkbox" checked data-bounded></div></div></div>` +
					`<div class="bg-primary-subtle p-2" data-surface="inner-scope"><div class="${CHECK}"><input class="form-check-input" type="checkbox" checked data-inner-scope></div></div>` +
					`<div data-branch="plain">${controls}</div>` +
					'</div>',
			)
			teardown.add(() => fixture.remove())
			for (const box of fixture.querySelectorAll<HTMLInputElement>('[data-mixed]'))
				box.indeterminate = true
			const host = requireValue(fixture.firstElementChild)
			const scoped = requireValue(host.querySelector('[data-branch="scoped"]'))
			const plain = requireValue(host.querySelector('[data-branch="plain"]'))
			const emphasis = readToken(host, '--bs-primary-text-emphasis')
			const primary = readToken(host, '--bs-primary')
			const liftedInputs = Array.from(scoped.querySelectorAll('[data-lifted]'))
			const samples = liftedInputs.map((input) => {
				const surface = requireValue(input.closest('[data-surface]'))
				const edge = requireValue(parseColor(readStyle(input, 'border-top-color')))
				const background = requireValue(parseColor(readStyle(surface, 'background-color')))
				return {
					id: input.getAttribute('data-lifted'),
					ratio: Number(measureContrast(edge, background).toFixed(2)),
					emphasis: matchesColor(edge, emphasis),
				}
			})
			const expectedRatios: Readonly<Record<string, number>> = {
				'Default light': 10.28,
				'Default dark': 7.45,
				'One Half light': 4.91,
				'One Half dark': 4.51,
				'High contrast light': 8.79,
				'High contrast dark': 8.89,
			}
			expect(samples).toHaveLength(8)
			for (const sample of samples) {
				expect(sample.ratio, `${name} ${sample.id} ratio`).toBe(requireValue(expectedRatios[name]))
				expect(sample.emphasis, `${name} ${sample.id} emphasis`).toBe(true)
			}
			const innerScope = requireValue(host.querySelector('[data-inner-scope]'))
			expect(
				matchesColor(readStyle(innerScope, 'border-top-color'), emphasis),
				`${name} inner-scope`,
			).toBe(true)
			for (const kept of scoped.querySelectorAll('[data-kept]'))
				expect(
					matchesColor(readStyle(kept, 'border-top-color'), primary),
					`${name} kept ${kept.getAttribute('data-kept')}`,
				).toBe(true)
			const bounded = requireValue(host.querySelector('[data-bounded]'))
			expect(matchesColor(readStyle(bounded, 'border-top-color'), primary), `${name} bounded`).toBe(
				true,
			)
			for (const [attribute, token] of [
				['data-valid', '--bs-form-valid-border-color'],
				['data-invalid', '--bs-form-invalid-border-color'],
			] as const) {
				for (const box of scoped.querySelectorAll(`[${attribute}]`))
					expect(
						matchesColor(readStyle(box, 'border-top-color'), readToken(box, token)),
						`${name} ${attribute} ${box.getAttribute(attribute)}`,
					).toBe(true)
			}
			await sendProtocol('Emulation.setEmulatedMedia', {
				features: [{ name: 'prefers-contrast', value: 'more' }],
			})
			await waitForCondition(
				'the page reads prefers-contrast: more',
				() => matchMedia('(prefers-contrast: more)').matches,
			)
			for (const input of plain.querySelectorAll('[data-lifted]'))
				expect(
					matchesColor(readStyle(input, 'border-top-color'), emphasis),
					`${name} more ${input.getAttribute('data-lifted')}`,
				).toBe(true)
			expect(
				matchesColor(readStyle(bounded, 'border-top-color'), primary),
				`${name} more bounded`,
			).toBe(true)
			await sendProtocol('Emulation.setEmulatedMedia', { features: [] })
			await stageMedia({ forced: true })
			expect(
				readStyle(
					requireValue(scoped.querySelector('[data-lifted="bg-checked"]')),
					'border-top-color',
				),
				`${name} forced edge`,
			).toBe(
				readStyle(
					requireValue(plain.querySelector('[data-lifted="bg-checked"]')),
					'border-top-color',
				),
			)
		},
	)

	it.each(PACK_LOOKS)(
		'edges a checked or indeterminate form-check-input inside a table-primary row or cell in --bs-table-color at 3:1 under contrast-check and prefers-contrast: more, in $name',
		async ({ name, mode, pack }) => {
			teardown.add(() => releaseMedia())
			teardown.add(async () => {
				await sendProtocol('Emulation.setEmulatedMedia', { features: [] })
			})
			for (const text of [bootstrap, styles, defaultPack, themes, highcontrast]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const tables =
				'<table class="table"><tbody>' +
				'<tr class="table-primary" data-row="plain"><td><input class="form-check-input" type="checkbox" checked data-box="row-checked"><input class="form-check-input" type="checkbox" data-mixed data-box="row-mixed"><div class="card p-1"><input class="form-check-input" type="checkbox" checked data-kept="nested-card"></div><input class="form-check-input is-valid" type="checkbox" checked data-valid="class"><input class="form-check-input is-invalid" type="checkbox" checked data-invalid="class"></td></tr>' +
				'<tr><td class="table-primary" data-row="cell"><input class="form-check-input" type="checkbox" checked data-box="cell-checked"></td></tr>' +
				'<tr class="table-primary table-active" data-row="active"><td><input class="form-check-input" type="checkbox" checked data-box="active-checked"></td></tr>' +
				'</tbody></table>' +
				'<table class="table table-striped"><tbody>' +
				'<tr class="table-primary" data-row="striped"><td><input class="form-check-input" type="checkbox" checked data-box="striped-checked"></td></tr>' +
				'</tbody></table>' +
				'<table class="table table-hover"><tbody>' +
				'<tr class="table-primary" data-row="hover"><td><input class="form-check-input" type="checkbox" checked data-box="hover-checked"></td></tr>' +
				'</tbody></table>'
			const fixture = render(
				`<div data-vn-theme="${pack}" data-bs-theme="${mode}" class="bg-body text-body">` +
					`<div class="${CHECK}" data-branch="scoped">${tables}<div class="${NONE}" data-branch="bounded"><table class="table"><tbody><tr class="table-primary"><td><input class="form-check-input" type="checkbox" checked data-bounded></td></tr></tbody></table></div></div>` +
					`<div data-branch="plain">${tables}</div>` +
					'</div>',
			)
			teardown.add(() => fixture.remove())
			for (const box of fixture.querySelectorAll<HTMLInputElement>('[data-mixed]'))
				box.indeterminate = true
			const host = requireValue(fixture.firstElementChild)
			const scoped = requireValue(host.querySelector('[data-branch="scoped"]'))
			const plain = requireValue(host.querySelector('[data-branch="plain"]'))
			const primary = readToken(host, '--bs-primary')
			const hoverBox = requireValue(scoped.querySelector<HTMLElement>('[data-box="hover-checked"]'))
			await userEvent.hover(hoverBox)
			const readings = Array.from(scoped.querySelectorAll<HTMLElement>('[data-box]'), (box) => {
				const cell = requireValue(box.closest('td'))
				const tableInk = readToken(cell, '--bs-table-color')
				const edge = requireValue(parseColor(readStyle(box, 'border-top-color')))
				const fill = requireValue(parseColor(readStyle(box, 'background-color')))
				const cellBg = requireValue(
					parseCSSColor(readToken(cell, '--bs-table-bg'), cell) ??
						parseColor(readStyle(cell, 'background-color')),
				)
				const stateBg = parseCSSColor(readToken(cell, '--bs-table-bg-state'), cell)
				const typeBg = parseCSSColor(readToken(cell, '--bs-table-bg-type'), cell)
				const overlay = stateBg ?? typeBg
				const surface = overlay ? blendColor(overlay, cellBg) : cellBg
				return {
					id: box.getAttribute('data-box'),
					matchesInk: matchesColor(edge, tableInk),
					rowRatio: Number(measureContrast(edge, surface).toFixed(2)),
					fillRatio: Number(measureContrast(edge, fill).toFixed(2)),
				}
			})
			await userEvent.unhover(hoverBox)
			const expectedRatios: Readonly<
				Record<
					string,
					{
						readonly plain: number
						readonly active: number
						readonly striped: number
						readonly hover: number
						readonly fill: number
					}
				>
			> = {
				'Default light': { plain: 15.98, active: 12.77, striped: 14.38, hover: 13.55, fill: 4.67 },
				'Default dark': { plain: 15.98, active: 12.77, striped: 14.38, hover: 13.55, fill: 4.67 },
				'One Half light': { plain: 8.41, active: 7.16, striped: 7.79, hover: 7.43, fill: 2.27 },
				'One Half dark': { plain: 7.27, active: 5.73, striped: 6.43, hover: 6.1, fill: 3.43 },
				'High contrast light': {
					plain: 13.49,
					active: 11.12,
					striped: 12.26,
					hover: 11.7,
					fill: 2.01,
				},
				'High contrast dark': {
					plain: 14.59,
					active: 10.74,
					striped: 12.52,
					hover: 11.59,
					fill: 5.37,
				},
			}
			const pinned = requireValue(expectedRatios[name])
			expect(readings, `${name} table-primary readings`).toStrictEqual([
				{ id: 'row-checked', matchesInk: true, rowRatio: pinned.plain, fillRatio: pinned.fill },
				{ id: 'row-mixed', matchesInk: true, rowRatio: pinned.plain, fillRatio: pinned.fill },
				{ id: 'cell-checked', matchesInk: true, rowRatio: pinned.plain, fillRatio: pinned.fill },
				{ id: 'active-checked', matchesInk: true, rowRatio: pinned.active, fillRatio: pinned.fill },
				{
					id: 'striped-checked',
					matchesInk: true,
					rowRatio: pinned.striped,
					fillRatio: pinned.fill,
				},
				{ id: 'hover-checked', matchesInk: true, rowRatio: pinned.hover, fillRatio: pinned.fill },
			])
			for (const reading of readings) {
				expect(reading.matchesInk, `${name} ${reading.id} ink`).toBe(true)
				expect(reading.rowRatio, `${name} ${reading.id} vs row`).toBeGreaterThanOrEqual(3)
			}
			const keptCard = requireValue(scoped.querySelector('[data-kept="nested-card"]'))
			expect(matchesColor(readStyle(keptCard, 'border-top-color'), primary), `${name} card`).toBe(
				true,
			)
			const bounded = requireValue(host.querySelector('[data-bounded]'))
			expect(matchesColor(readStyle(bounded, 'border-top-color'), primary), `${name} bounded`).toBe(
				true,
			)
			for (const [attribute, token] of [
				['data-valid', '--bs-form-valid-border-color'],
				['data-invalid', '--bs-form-invalid-border-color'],
			] as const) {
				const box = requireValue(scoped.querySelector(`[${attribute}]`))
				expect(
					matchesColor(readStyle(box, 'border-top-color'), readToken(box, token)),
					`${name} ${attribute}`,
				).toBe(true)
			}
			await sendProtocol('Emulation.setEmulatedMedia', {
				features: [{ name: 'prefers-contrast', value: 'more' }],
			})
			await waitForCondition(
				'the page reads prefers-contrast: more',
				() => matchMedia('(prefers-contrast: more)').matches,
			)
			for (const box of plain.querySelectorAll<HTMLElement>('[data-box]')) {
				const cell = requireValue(box.closest('td'))
				expect(
					matchesColor(readStyle(box, 'border-top-color'), readToken(cell, '--bs-table-color')),
					`${name} more ${box.getAttribute('data-box')}`,
				).toBe(true)
			}
			expect(
				matchesColor(readStyle(bounded, 'border-top-color'), primary),
				`${name} more bounded`,
			).toBe(true)
			await sendProtocol('Emulation.setEmulatedMedia', { features: [] })
			await stageMedia({ forced: true })
			expect(
				readStyle(
					requireValue(scoped.querySelector('[data-box="row-checked"]')),
					'border-top-color',
				),
				`${name} forced edge`,
			).toBe(
				readStyle(
					requireValue(plain.querySelector('[data-box="row-checked"]')),
					'border-top-color',
				),
			)
		},
	)

	it.each(PACK_LOOKS)(
		'lifts the unchecked form-switch thumb to 3:1 at rest and in focus under contrast-check, keeps the checked white thumb and contrast-none stock thumb, and yields to forced colors, in $name',
		async ({ name, mode, pack }) => {
			teardown.add(() => releaseMedia())
			teardown.add(async () => {
				await sendProtocol('Emulation.setEmulatedMedia', { features: [] })
			})
			await stageMedia({ motion: false })
			for (const text of [bootstrap, styles, defaultPack, themes, highcontrast]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const switches =
				'<div class="form-check form-switch"><input class="form-check-input" type="checkbox" role="switch" data-part="rest" aria-label="Rest"></div>' +
				'<div class="form-check form-switch"><input class="form-check-input" type="checkbox" role="switch" checked data-part="checked" aria-label="Checked"></div>' +
				'<div class="form-check form-switch"><input class="form-check-input is-valid" type="checkbox" role="switch" data-part="valid" aria-label="Valid"></div>' +
				'<div class="form-check form-switch"><input class="form-check-input is-invalid" type="checkbox" role="switch" data-part="invalid" aria-label="Invalid"></div>' +
				'<div class="form-check form-switch"><input class="form-check-input is-invalid" type="checkbox" role="switch" checked data-part="invalid-checked" aria-label="Invalid checked"></div>' +
				'<div class="form-check form-switch"><input class="form-check-input" type="checkbox" role="switch" disabled data-part="disabled" aria-label="Disabled"></div>' +
				'<div class="form-check form-switch" dir="rtl"><input class="form-check-input" type="checkbox" role="switch" data-part="rtl" aria-label="RTL"></div>' +
				'<div class="form-check form-switch" dir="rtl"><input class="form-check-input" type="checkbox" role="switch" checked data-part="rtl-checked" aria-label="RTL checked"></div>'
			const fixture = render(
				`<div data-vn-theme="${pack}" data-bs-theme="${mode}" class="bg-body text-body p-3">` +
					`<div class="${CHECK}" data-branch="scoped">${switches}<div class="${NONE}" data-branch="bounded"><div class="form-check form-switch"><input class="form-check-input" type="checkbox" role="switch" data-part="bounded" aria-label="Bounded"></div></div></div>` +
					`<div data-branch="plain">${switches}</div>` +
					'</div>',
			)
			teardown.add(() => fixture.remove())
			const host = requireValue(fixture.firstElementChild)
			const scopedRest = requireValue(
				host.querySelector<HTMLInputElement>('[data-branch="scoped"] [data-part="rest"]'),
			)
			const plainRest = requireValue(
				host.querySelector<HTMLInputElement>('[data-branch="plain"] [data-part="rest"]'),
			)
			const scopedChecked = requireValue(
				host.querySelector<HTMLInputElement>('[data-branch="scoped"] [data-part="checked"]'),
			)
			const boundedSwitch = requireValue(
				host.querySelector<HTMLInputElement>('[data-part="bounded"]'),
			)
			const restThumb = await readShotPixel(scopedRest, 0.25, 0.5)
			const restTrack = await readShotPixel(scopedRest, 0.75, 0.5)
			const restRatio = measureContrast(restThumb, restTrack)
			const stockThumb = await readShotPixel(plainRest, 0.25, 0.5)
			const stockTrack = await readShotPixel(plainRest, 0.75, 0.5)
			const stockRatio = measureContrast(stockThumb, stockTrack)
			scopedRest.focus()
			const focusThumb = await readShotPixel(scopedRest, 0.25, 0.5)
			const focusTrack = await readShotPixel(scopedRest, 0.75, 0.5)
			const focusRatio = measureContrast(focusThumb, focusTrack)
			scopedRest.blur()
			const secondary = requireValue(
				parseCSSColor(readToken(scopedRest, '--bs-secondary-color'), scopedRest),
			)
			const expectedThumb = blendColor(secondary, restTrack)
			const expectedRatio = measureContrast(expectedThumb, restTrack)
			expect(restRatio, `${name} rest thumb`).toBeGreaterThanOrEqual(3)
			expect(focusRatio, `${name} focus thumb`).toBeGreaterThanOrEqual(3)
			expect(stockRatio, `${name} stock thumb`).toBeLessThan(3)
			// At devicePixelRatio 1 the painted thumb center matches the composited token color at rest and in focus.
			expect(focusThumb, `${name} focus equals rest`).toStrictEqual(restThumb)
			for (const channel of [0, 1, 2] as const)
				expect(
					Math.abs(restThumb[channel] - expectedThumb[channel]),
					`${name} thumb channel ${channel}`,
				).toBeLessThanOrEqual(1)
			expect(Math.abs(restRatio - expectedRatio), `${name} ratio vs token`).toBeLessThanOrEqual(
				0.15,
			)
			const [liftedSpan, stockSpan] = await Promise.all(
				[scopedRest, plainRest].map(async (input) => {
					const shot = requireValue(
						await paintImage(await page.screenshot({ element: input, save: false })),
					)
					const { width, height } = shot.canvas
					const centerY = Math.floor(height / 2)
					const thumbX = Math.floor(width * 0.25)
					const trackSample = shot.getImageData(Math.floor(width * 0.75), centerY, 1, 1).data
					const columns = Array.from(
						{ length: Math.floor(width * 0.5) - 2 },
						(_, offset) => offset + 2,
					).filter((column) => {
						const pixel = shot.getImageData(column, centerY, 1, 1).data
						return (
							Math.abs((pixel[0] ?? 0) - (trackSample[0] ?? 0)) +
								Math.abs((pixel[1] ?? 0) - (trackSample[1] ?? 0)) +
								Math.abs((pixel[2] ?? 0) - (trackSample[2] ?? 0)) >
							12
						)
					})
					const rows = Array.from({ length: height - 4 }, (_, offset) => offset + 2).filter(
						(row) => {
							const pixel = shot.getImageData(thumbX, row, 1, 1).data
							return (
								Math.abs((pixel[0] ?? 0) - (trackSample[0] ?? 0)) +
									Math.abs((pixel[1] ?? 0) - (trackSample[1] ?? 0)) +
									Math.abs((pixel[2] ?? 0) - (trackSample[2] ?? 0)) >
								12
							)
						},
					)
					return {
						left: columns[0] ?? 0,
						right: columns.at(-1) ?? 0,
						top: rows[0] ?? 0,
						bottom: rows.at(-1) ?? 0,
					}
				}),
			)
			const liftedBox = requireValue(liftedSpan)
			const stockBox = requireValue(stockSpan)
			expect(Math.abs(liftedBox.left - stockBox.left), `${name} thumb left`).toBeLessThanOrEqual(1)
			expect(Math.abs(liftedBox.right - stockBox.right), `${name} thumb right`).toBeLessThanOrEqual(
				1,
			)
			expect(Math.abs(liftedBox.top - stockBox.top), `${name} thumb top`).toBeLessThanOrEqual(1)
			expect(
				Math.abs(liftedBox.bottom - stockBox.bottom),
				`${name} thumb bottom`,
			).toBeLessThanOrEqual(1)
			const checkedThumb = await readShotPixel(scopedChecked, 0.75, 0.5)
			expect(matchesColor(checkedThumb, '#ffffff'), `${name} checked white thumb`).toBe(true)
			expect(readStyle(boundedSwitch, 'background-image'), `${name} bounded image`).toBe(
				readStyle(plainRest, 'background-image'),
			)
			expect(readStyle(boundedSwitch, 'background-size'), `${name} bounded size`).toBe(
				readStyle(plainRest, 'background-size'),
			)
			const liftedImage = readStyle(scopedRest, 'background-image')
			const liftedSize = readStyle(scopedRest, 'background-size')
			for (const part of ['valid', 'invalid', 'invalid-checked'] as const) {
				const scopedSwitch = requireValue(
					host.querySelector<HTMLInputElement>(`[data-branch="scoped"] [data-part="${part}"]`),
				)
				const plainSwitch = requireValue(
					host.querySelector<HTMLInputElement>(`[data-branch="plain"] [data-part="${part}"]`),
				)
				expect(
					['border-top-color', 'background-color'].map((property) =>
						readStyle(scopedSwitch, property),
					),
					`${name} ${part} look`,
				).toStrictEqual(
					['border-top-color', 'background-color'].map((property) =>
						readStyle(plainSwitch, property),
					),
				)
				expect(
					[readStyle(scopedSwitch, 'background-image'), readStyle(scopedSwitch, 'background-size')],
					`${name} ${part} thumb`,
				).toStrictEqual(
					part === 'invalid-checked'
						? [
								readStyle(plainSwitch, 'background-image'),
								readStyle(plainSwitch, 'background-size'),
							]
						: [liftedImage, liftedSize],
				)
			}
			for (const part of ['valid', 'invalid'] as const) {
				const scopedSwitch = requireValue(
					host.querySelector<HTMLInputElement>(`[data-branch="scoped"] [data-part="${part}"]`),
				)
				expect(
					measureContrast(
						await readShotPixel(scopedSwitch, 0.25, 0.5),
						await readShotPixel(scopedSwitch, 0.75, 0.5),
					),
					`${name} ${part} thumb ratio`,
				).toBeGreaterThanOrEqual(3)
			}
			const scopedDisabled = requireValue(
				host.querySelector('[data-branch="scoped"] [data-part="disabled"]'),
			)
			const plainDisabled = requireValue(
				host.querySelector('[data-branch="plain"] [data-part="disabled"]'),
			)
			expect(
				['opacity', 'pointer-events'].map((property) => readStyle(scopedDisabled, property)),
				`${name} disabled look`,
			).toStrictEqual(
				['opacity', 'pointer-events'].map((property) => readStyle(plainDisabled, property)),
			)
			expect(
				[
					readStyle(scopedDisabled, 'background-image'),
					readStyle(scopedDisabled, 'background-size'),
				],
				`${name} disabled thumb`,
			).toStrictEqual([liftedImage, liftedSize])
			for (const part of ['rtl', 'rtl-checked'] as const) {
				const scopedMirrored = requireValue(
					host.querySelector<HTMLInputElement>(`[data-branch="scoped"] [data-part="${part}"]`),
				)
				const plainMirrored = requireValue(
					host.querySelector<HTMLInputElement>(`[data-branch="plain"] [data-part="${part}"]`),
				)
				expect(readStyle(scopedMirrored, 'background-position'), `${name} ${part} position`).toBe(
					readStyle(plainMirrored, 'background-position'),
				)
				expect(
					[
						readStyle(scopedMirrored, 'background-image'),
						readStyle(scopedMirrored, 'background-size'),
					],
					`${name} ${part} thumb`,
				).toStrictEqual(
					part === 'rtl-checked'
						? [
								readStyle(plainMirrored, 'background-image'),
								readStyle(plainMirrored, 'background-size'),
							]
						: [liftedImage, liftedSize],
				)
			}
			const scopedRtl = requireValue(
				host.querySelector<HTMLInputElement>('[data-branch="scoped"] [data-part="rtl"]'),
			)
			expect(
				measureContrast(
					await readShotPixel(scopedRtl, 0.75, 0.5),
					await readShotPixel(scopedRtl, 0.25, 0.5),
				),
				`${name} rtl thumb ratio`,
			).toBeGreaterThanOrEqual(3)
			await stageMedia({ motion: true })
			expect(readStyle(scopedRest, 'transition-property'), `${name} slide property`).toBe(
				'background-position',
			)
			expect(readStyle(scopedRest, 'transition-duration'), `${name} slide duration`).toBe('0.15s')
			expect(readStyle(scopedRest, 'background-position'), `${name} slide start`).toBe('0% 50%')
			scopedRest.checked = true
			expect(scopedRest.getAnimations().length, `${name} slide animates`).toBeGreaterThan(0)
			for (const animation of scopedRest.getAnimations()) animation.finish()
			expect(readStyle(scopedRest, 'background-position'), `${name} slide end`).toBe('100% 50%')
			expect(readStyle(scopedRest, 'background-size'), `${name} checked size`).toBe('contain')
			scopedRest.checked = false
			for (const animation of scopedRest.getAnimations()) animation.finish()
			await sendProtocol('Emulation.setEmulatedMedia', {
				features: [{ name: 'prefers-contrast', value: 'more' }],
			})
			await waitForCondition(
				'the page reads prefers-contrast: more',
				() => matchMedia('(prefers-contrast: more)').matches,
			)
			expect(readStyle(plainRest, 'background-image'), `${name} more plain image`).toBe(
				readStyle(scopedRest, 'background-image'),
			)
			expect(readStyle(plainRest, 'background-size'), `${name} more plain size`).toBe(
				readStyle(scopedRest, 'background-size'),
			)
			expect(await readShotPixel(plainRest, 0.25, 0.5), `${name} more plain thumb`).toStrictEqual(
				restThumb,
			)
			expect(readStyle(boundedSwitch, 'background-image'), `${name} more bounded image`).not.toBe(
				readStyle(scopedRest, 'background-image'),
			)
			await sendProtocol('Emulation.setEmulatedMedia', { features: [] })
			await stageMedia({ forced: true, motion: false })
			expect(readStyle(scopedRest, 'background-image'), `${name} forced image`).toBe(
				readStyle(plainRest, 'background-image'),
			)
			expect(readStyle(scopedRest, 'background-size'), `${name} forced size`).toBe(
				readStyle(plainRest, 'background-size'),
			)
		},
	)

	it.each(CONTRAST_LOOKS)(
		'stops each contrast scope at contrast-none, reads Bootstrap inside it, and enters a scope nested in it again, in $name',
		(look) => {
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			for (const { scopes, markup, lifted } of ISOLATIONS) {
				const [plain, worn] = ['', ` ${NONE}`].map((own) => markup.replaceAll('%own%', own))
				const content = `<div data-case="scoped">${plain}</div><div class="${NONE}" data-case="subtree">${plain}<div class="${scopes}" data-case="nested">${plain}</div></div><div data-case="own">${worn}</div><div class="${scopes} ${NONE}" data-case="rooted">${plain}</div>`
				const scoped = renderContrastLook(look, scopes, content)
				const stock = renderContrastLook(look, '', content)
				teardown.add(() => scoped.remove())
				teardown.add(() => stock.remove())
				// Each group's `state:property` readings, a sibling outside the class first and the unscoped
				// control beside it.
				const [lifting, subtree, own, nested, bootstrapPaint, rooted] = [
					scoped,
					scoped,
					scoped,
					scoped,
					stock,
					stock,
				].map((root, index) =>
					Object.fromEntries(
						Array.from(
							root.querySelectorAll<HTMLElement>(
								`[data-surface="body"] [data-case="${ISOLATION_GROUPS[index]}"] > [data-state]`,
							),
						).flatMap((element) =>
							PROPERTIES.map((property) => [
								`${element.dataset.state}:${property}`,
								readStyle(element, property),
							]),
						),
					),
				)
				const label = `${look.name} ${scopes}`
				expect(Object.keys(requireValue(bootstrapPaint)), `${label}`).not.toEqual([])
				// The scope lifts every reading the table names, beside a sibling outside contrast-none.
				for (const key of lifted)
					expect(requireValue(lifting)[key], `${label} ${key}`).not.toBe(
						requireValue(bootstrapPaint)[key],
					)
				// A subtree under contrast-none, and an element that wears it, read Bootstrap's own paint.
				expect(subtree, `${label} subtree`).toEqual(bootstrapPaint)
				expect(own, `${label} own`).toEqual(bootstrapPaint)
				// A scope root nested under contrast-none lifts its own descendants again.
				expect(nested, `${label} nested`).toEqual(lifting)
				// An element that wears a scope class and contrast-none together roots no scope, so its
				// descendants read Bootstrap's own paint.
				expect(rooted, `${label} rooted`).toEqual(bootstrapPaint)
			}
		},
	)

	it.each(CONTRAST_LOOKS)(
		'paints the rest boundary of text controls, selects, and addons at 3:1 on four surfaces outside and inside, and keeps every field that draws its own border, in $name',
		(look) => {
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const scoped = renderSurfaceLook(look, FIELD, CONTRAST_FIELDS)
			const stock = renderSurfaceLook(look, '', CONTRAST_FIELDS)
			teardown.add(() => scoped.remove())
			teardown.add(() => stock.remove())
			for (const state of FIELD_REST) {
				expect(collectPlanted(scoped, state), `${look.name} ${state}`).toHaveLength(4)
				for (const field of collectPlanted(scoped, state)) {
					// The boundary against the surface outside the field, and against the fill inside it.
					expect(readMarkContrast(field), `${look.name} ${state} outside`).toBeGreaterThanOrEqual(3)
					expect(
						readColorContrast(field, readStyle(field, 'border-top-color')),
						`${look.name} ${state} inside`,
					).toBeGreaterThanOrEqual(3)
				}
				// The stock boundary is Bootstrap's `--bs-border-color`, which falls under the bar.
				for (const field of collectPlanted(stock, state))
					expect(readMarkContrast(field), `${look.name} stock ${state}`).toBeLessThan(3)
			}
			for (const state of FIELD_KEPT) {
				expect(collectPlanted(scoped, state), `${look.name} ${state}`).toHaveLength(4)
				for (const [index, field] of collectPlanted(scoped, state).entries()) {
					const counterpart = requireValue(collectPlanted(stock, state)[index])
					for (const property of ['border-top-color', 'background-color'])
						expect(readStyle(field, property), `${look.name} ${state} ${property}`).toBe(
							readStyle(counterpart, property),
						)
				}
			}
		},
	)

	it.each(CONTRAST_LOOKS)(
		'lifts the focus border of a field and a Tagger host to 3:1 and keeps the ring of the stock twin, reached by Tab, in $name',
		async (look) => {
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			await stageMedia({ motion: false })
			teardown.add(() => releaseMedia())
			const scoped = renderContrastLook(look, FIELD, WALK_FIELDS)
			const stock = renderContrastLook(look, '', WALK_FIELDS)
			teardown.add(() => scoped.remove())
			teardown.add(() => stock.remove())
			const lifting = await readFieldWalk(scoped)
			const bootstrapPaint = await readFieldWalk(stock)
			// The walk reaches a Tagger host and a field beside it, so an empty walk cannot pass.
			expect(
				lifting.map(([state]) => state),
				`${look.name}`,
			).toEqual(expect.arrayContaining(['input', 'select', 'tagger', 'grouped']))
			for (const [state = '', border = ''] of lifting)
				for (const field of collectPlanted(scoped, state))
					expect(readColorContrast(field, border), `${look.name} ${state}`).toBeGreaterThanOrEqual(
						3,
					)
			expect(
				lifting.map(([state, , ...ring]) => [state, ...ring]),
				`${look.name} ring`,
			).toEqual(bootstrapPaint.map(([state, , ...ring]) => [state, ...ring]))
		},
	)

	it('keeps a field border and its forced ring as Bootstrap and the sheet draw them under forced colors', async () => {
		teardown.add(() => releaseMedia())
		for (const text of [bootstrap, styles, themes]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		await stageMedia({ forced: true, motion: false })
		for (const look of CONTRAST_LOOKS) {
			const scoped = renderSurfaceLook(look, FIELD, CONTRAST_FIELDS)
			const stock = renderSurfaceLook(look, '', CONTRAST_FIELDS)
			teardown.add(() => scoped.remove())
			teardown.add(() => stock.remove())
			for (const state of FIELD_REST)
				for (const [index, field] of collectPlanted(scoped, state).entries())
					expect(readStyle(field, 'border-top-color'), `${look.name} ${state}`).toBe(
						readStyle(requireValue(collectPlanted(stock, state)[index]), 'border-top-color'),
					)
		}
		// Forced colors repaint every look alike, so one look carries the Tab walk.
		const scoped = renderContrastLook(requireValue(CONTRAST_LOOKS[0]), FIELD, WALK_FIELDS)
		const stock = renderContrastLook(requireValue(CONTRAST_LOOKS[0]), '', WALK_FIELDS)
		teardown.add(() => scoped.remove())
		teardown.add(() => stock.remove())
		const lifting = await readFieldWalk(scoped)
		expect(lifting).toEqual(await readFieldWalk(stock))
		// Bootstrap's own ring is a shadow that forced colors drop, so the sheet's solid outline is the ring.
		expect(lifting.filter(([state]) => state === 'input').map(([, , , style]) => style)).toEqual([
			'solid',
			'solid',
		])
	})

	it.each(CONTRAST_LOOKS)(
		'lifts each disabled button, label, and menu item to 4.5:1 undimmed on four surfaces, beside stock twins that stay dimmed and families it leaves to Bootstrap, in $name',
		(look) => {
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const scoped = renderSurfaceLook(look, DISABLED, buildDisabledControls(true))
			const stock = renderSurfaceLook(look, '', buildDisabledControls(true))
			// The enabled twin renders as the shell renders it, under the outline scope as well, whose
			// secondary outline ink is not the disabled ink.
			const rest = renderSurfaceLook(look, `${OUTLINE} ${DISABLED}`, buildDisabledControls(false))
			teardown.add(() => scoped.remove())
			teardown.add(() => stock.remove())
			teardown.add(() => rest.remove())
			for (const state of DISABLED_PAINTED) {
				expect(collectPlanted(scoped, state), `${look.name} ${state}`).toHaveLength(4)
				for (const [index, subject] of collectPlanted(scoped, state).entries()) {
					expect(readDisabledContrast(subject), `${look.name} ${state}`).toBeGreaterThanOrEqual(4.5)
					// A group opacity dims text without changing its color, so the reading cannot see it.
					expect(readOpacityChain(subject), `${look.name} ${state} opacity`).toBe(1)
					// The paint tells a disabled control from its enabled twin by ink or by fill.
					const twin = requireValue(collectPlanted(rest, state)[index])
					expect(
						['color', 'background-color'].every(
							(property) => readStyle(subject, property) === readStyle(twin, property),
						),
						`${look.name} ${state} rest`,
					).toBe(false)
				}
			}
			// An outline button of any theme color, covered by the outline scope or not, and an unchecked
			// outline toggle keep a transparent fill and draw the ink as their border; a link button keeps
			// a transparent fill and border.
			for (const state of DISABLED_OUTLINED)
				for (const subject of collectPlanted(scoped, state)) {
					expect(readStyle(subject, 'background-color'), `${look.name} ${state} fill`).toBe(
						'rgba(0, 0, 0, 0)',
					)
					expect(readStyle(subject, 'border-top-color'), `${look.name} ${state} border`).toBe(
						readStyle(subject, 'color'),
					)
				}
			for (const subject of collectPlanted(scoped, 'btn-link')) {
				expect(readStyle(subject, 'background-color'), `${look.name} link fill`).toBe(
					'rgba(0, 0, 0, 0)',
				)
				expect(readStyle(subject, 'border-top-color'), `${look.name} link border`).toBe(
					'rgba(0, 0, 0, 0)',
				)
			}
			// Stock paint dims each of these, so the opacity reading can fail.
			for (const state of DISABLED_DIMMED)
				for (const subject of collectPlanted(stock, state))
					expect(readOpacityChain(subject), `${look.name} stock ${state}`).toBeLessThan(1)
			for (const state of DISABLED_KEPT)
				for (const [index, subject] of collectPlanted(scoped, state).entries()) {
					expect(
						DISABLED_PROPERTIES.map((property) => readStyle(subject, property)),
						`${look.name} ${state}`,
					).toEqual(
						DISABLED_PROPERTIES.map((property) =>
							readStyle(requireValue(collectPlanted(stock, state)[index]), property),
						),
					)
				}
		},
	)

	it.each(CONTRAST_LOOKS)(
		"lifts a btn-body's edge to a form control's at 3:1 on the body, tertiary, and page surfaces at rest, under the pointer, in keyboard focus, and pressed, drops it on a disabled or pending one, and stops at contrast-none, in $name",
		async (look) => {
			teardown.add(() => releaseMedia())
			teardown.add(() => releasePointer())
			await stageMedia({ motion: false })
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const kept = [
				'<button type="button" class="btn btn-body" data-kept disabled>Off</button>',
				'<button type="button" class="btn btn-body" data-kept aria-disabled="true">Held</button>',
				'<button type="button" class="btn btn-body" data-kept aria-busy="true">Wait</button>',
				'<fieldset disabled><button type="button" class="btn btn-body" data-kept>Shut</button></fieldset>',
				'<div class="contrast-none"><button type="button" class="btn btn-body" data-kept>Plain</button></div>',
			].join('')
			const markup = ['bg-body', 'bg-body-tertiary', 'bg-page']
				.map(
					(surface) =>
						`<div class="${surface} p-3"><input class="form-control" data-state="field" aria-label="Berth"><span tabindex="0">Dock</span><button type="button" class="btn btn-body" data-state="neutral">Edit</button>${kept}</div>`,
				)
				.join('')
			const readings = []
			for (const scopes of [FIELD, '']) {
				const fixture = renderContrastLook(look, scopes, markup)
				teardown.add(() => fixture.remove())
				const surface = requireValue(fixture.querySelector('[data-surface="body"]'))
				const fields = collectPlanted(surface, 'field')
				for (const [index, button] of collectPlanted(surface, 'neutral').entries()) {
					const edges = [readStyle(button, 'border-top-color')]
					const ratio = readColorContrast(
						requireValue(button.parentElement),
						readStyle(button, 'border-top-color'),
					)
					await userEvent.hover(button)
					await waitForAnimations(button)
					expect(button.matches(':hover')).toBe(true)
					edges.push(readStyle(button, 'border-top-color'))
					await releasePointer()
					requireValue(button.previousElementSibling?.closest('span')).focus()
					await userEvent.tab()
					await waitForAnimations(button)
					expect(button.matches(':focus-visible')).toBe(true)
					edges.push(readStyle(button, 'border-top-color'))
					await driveHold(() => button, 'Edit')
					await waitForAnimations(button)
					expect(button.matches(':active')).toBe(true)
					edges.push(readStyle(button, 'border-top-color'))
					await releasePointer()
					button.blur()
					const field = readStyle(requireValue(fields[index]), 'border-top-color')
					readings.push({
						edges: edges.map((color) => color === field),
						ratio,
						inside: readColorContrast(button, field),
						dropped: Array.from(
							requireValue(button.parentElement).querySelectorAll('[data-kept]'),
							(element) => matchesColor(readStyle(element, 'border-top-color'), field),
						),
					})
				}
				fixture.remove()
			}
			const [lifted, stock] = [readings.slice(0, 3), readings.slice(3)]
			expect(stock).toHaveLength(3)
			// Each state's edge is the edge the field beside it draws, in the scope and outside it.
			expect(readings.map(({ edges }) => edges)).toEqual(
				readings.map(() => [true, true, true, true]),
			)
			expect(lifted.map(({ dropped }) => dropped)).toEqual(
				lifted.map(() => [false, false, false, false, false]),
			)
			console.info(
				`btn-body edge in ${look.name}`,
				readings.map(({ ratio }) => ratio.toFixed(2)).join(' '),
			)
			for (const { ratio, inside } of lifted) {
				expect(ratio).toBeGreaterThanOrEqual(3)
				expect(inside).toBeGreaterThanOrEqual(3)
			}
			// Outside the scope the edge is Bootstrap's `--bs-border-color`, under the bar as a field's is.
			for (const { ratio } of stock) expect(ratio).toBeLessThan(3)
		},
	)

	it.each(CONTRAST_LOOKS)(
		"lifts a disabled btn-body to the solid pair the scope gives a disabled btn-secondary, undimmed at 4.5:1, where Bootstrap's own dimming tells the two apart, in $name",
		(look) => {
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const markup = ['body', 'secondary']
				.map(
					(key) =>
						`<button type="button" class="btn btn-${key}" data-state="${key}" disabled>Save</button><button type="button" class="btn btn-${key}" data-state="${key}" aria-busy="true">Save</button>`,
				)
				.join('')
			const scoped = renderSurfaceLook(look, DISABLED, markup)
			const stock = renderSurfaceLook(look, '', markup)
			teardown.add(() => scoped.remove())
			teardown.add(() => stock.remove())
			const [lifted, dimmed] = [scoped, stock].map((root) =>
				['body', 'secondary'].map((key) =>
					collectPlanted(root, key).map((subject) =>
						DISABLED_PROPERTIES.map((property) => readStyle(subject, property)),
					),
				),
			)
			// Two controls on each of four surfaces.
			expect(requireValue(lifted?.[0])).toHaveLength(8)
			expect(lifted?.[0]).toEqual(lifted?.[1])
			expect(dimmed?.[0]).not.toEqual(dimmed?.[1])
			for (const subject of collectPlanted(scoped, 'body')) {
				expect(readDisabledContrast(subject)).toBeGreaterThanOrEqual(4.5)
				expect(readOpacityChain(subject)).toBe(1)
			}
		},
	)

	it.each(CONTRAST_LOOKS)(
		'reads a disabled outline button and toggle alike under both disabled and outline scopes as under the disabled scope alone, at rest and under keyboard focus, in $name',
		async (look) => {
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const markup = buildDisabledControls(true)
			const both = renderSurfaceLook(look, `${OUTLINE} ${DISABLED}`, markup)
			const alone = renderSurfaceLook(look, DISABLED, markup)
			teardown.add(() => both.remove())
			teardown.add(() => alone.remove())
			for (const state of [
				...KEYS.map((key) => `btn-outline-${key}`),
				'outline-aria',
				'outline-busy',
				'toggle',
				'toggle-checked',
			]) {
				expect(collectPlanted(both, state), `${look.name} ${state}`).toHaveLength(4)
				for (const [index, subject] of collectPlanted(both, state).entries())
					expect(
						DISABLED_PROPERTIES.map((property) => readStyle(subject, property)),
						`${look.name} ${state}`,
					).toEqual(
						DISABLED_PROPERTIES.map((property) =>
							readStyle(requireValue(collectPlanted(alone, state)[index]), property),
						),
					)
			}
			// A key disabled by ARIA alone is focusable, so it takes the outline scope's focus paint unless the
			// outline scope's disabled rule follows its focus rule.
			requireValue(both.querySelector<HTMLElement>('[data-start]')).focus()
			await pressKeys('{Tab}')
			for (const state of ['outline-aria', 'outline-busy']) {
				const focused = requireValue(collectPlanted(both, state)[0])
				const twin = requireValue(collectPlanted(alone, state)[0])
				focused.focus()
				expect(focused.matches(':focus-visible'), `${look.name} ${state} focus`).toBe(true)
				expect(
					DISABLED_PROPERTIES.map((property) => readStyle(focused, property)),
					`${look.name} ${state} focused`,
				).toEqual(DISABLED_PROPERTIES.map((property) => readStyle(twin, property)))
			}
		},
	)

	it.each(CONTRAST_LOOKS)(
		'leaves a disabled placeholder button the stock paint in every form that disables a button, beside a plain disabled button that the scope lifts, in $name',
		(look) => {
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			// A disabled anchor in a disabled fieldset matches no `:disabled`, so only the fieldset branch of
			// the rule reaches it.
			const states = ['attribute', 'class', 'aria', 'busy', 'fieldset']
			const markup = [
				'<button type="button" class="btn btn-primary placeholder" data-state="attribute" disabled></button>',
				'<span class="btn btn-primary disabled placeholder" data-state="class"></span>',
				'<span class="btn btn-primary placeholder" aria-disabled="true" data-state="aria"></span>',
				'<button type="button" class="btn btn-primary placeholder" aria-busy="true" data-state="busy"></button>',
				'<fieldset disabled><a class="btn btn-primary placeholder" href="#" data-state="fieldset"></a></fieldset>',
				'<button type="button" class="btn btn-primary" data-state="plain" disabled>Save</button>',
			]
				.map((control) => `<div class="p-2">${control}</div>`)
				.join('')
			const scoped = renderSurfaceLook(look, DISABLED, markup)
			const stock = renderSurfaceLook(look, '', markup)
			teardown.add(() => scoped.remove())
			teardown.add(() => stock.remove())
			for (const state of states) {
				expect(collectPlanted(scoped, state), `${look.name} ${state}`).toHaveLength(4)
				for (const [index, subject] of collectPlanted(scoped, state).entries())
					expect(
						DISABLED_PROPERTIES.map((property) => readStyle(subject, property)),
						`${look.name} ${state}`,
					).toEqual(
						DISABLED_PROPERTIES.map((property) =>
							readStyle(requireValue(collectPlanted(stock, state)[index]), property),
						),
					)
			}
			// Control: the scope lifts a plain disabled button beside them to the secondary fill.
			expect(collectPlanted(scoped, 'plain'), `${look.name} plain`).toHaveLength(4)
			for (const [index, subject] of collectPlanted(scoped, 'plain').entries())
				expect(readStyle(subject, 'background-color'), `${look.name} plain`).not.toBe(
					readStyle(requireValue(collectPlanted(stock, 'plain')[index]), 'background-color'),
				)
		},
	)

	it.each(CONTRAST_LOOKS)(
		"paints a disabled control in a nested color-mode island from the island's own secondary color, in $name",
		(look) => {
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const island = look.mode === 'light' ? 'dark' : 'light'
			const fixture = renderSurfaceLook(
				look,
				DISABLED,
				`<div data-bs-theme="${island}" class="bg-body text-body"><button type="button" class="btn btn-primary" data-state="island" disabled>Save</button></div>`,
			)
			teardown.add(() => fixture.remove())
			for (const button of collectPlanted(fixture, 'island')) {
				expect(
					matchesColor(readStyle(button, 'color'), readToken(button, '--bs-secondary-color')),
					`${look.name} island ink`,
				).toBe(true)
				// The page's own secondary color differs from the island's, so the ink cannot be the page's.
				expect(
					matchesColor(
						readStyle(button, 'color'),
						readToken(requireValue(fixture.firstElementChild), '--bs-secondary-color'),
					),
					`${look.name} page ink`,
				).toBe(false)
			}
		},
	)

	it('inks a feedback line as form.md rules for each kind, scope, and pack, in both modes on each surface', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('form', formMatrix),
			(row) => row.section === 'Feedback ink',
		)
		for (const text of [bootstrap, styles, partial, liveOneHalf, liveHighContrast]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		teardown.add(async () => {
			await sendProtocol('Emulation.setEmulatedMedia', { features: [] })
		})
		const classes: Readonly<Record<string, string>> = { field: FIELD, excluded: NONE }
		const inks: Readonly<Record<string, readonly [emphasis: string, stock: string]>> = {
			invalid: ['--bs-danger-text-emphasis', '--bs-form-invalid-color'],
			valid: ['--bs-success-text-emphasis', '--bs-form-valid-color'],
		}
		const cases: MatrixCase[] = []
		for (const preference of ['no-preference', 'more']) {
			await sendProtocol('Emulation.setEmulatedMedia', {
				features: [{ name: 'prefers-contrast', value: preference }],
			})
			await waitForCondition(
				'the page reads the contrast preference',
				() => matchMedia('(prefers-contrast: more)').matches === (preference === 'more'),
			)
			for (const subject of buildMatrixSubjects({
				feedback: Object.keys(inks),
				scope: preference === 'more' ? ['more', 'excluded'] : ['field', 'excluded', 'plain'],
				pack: ['default', 'onehalf', 'highcontrast'],
			})) {
				const fixture = render(
					['light', 'dark']
						.flatMap((mode) =>
							['bg-body', 'bg-body-tertiary', 'bg-page'].map(
								(surface) =>
									`<div data-bs-theme="${mode}"${subject.pack === 'default' ? '' : ` data-vn-theme="${subject.pack}"`}><div class="${classes[String(subject.scope)] ?? ''}"><div class="${surface} p-2"><div class="${subject.feedback}-feedback d-block" data-line>Refused</div></div></div></div>`,
							),
						)
						.join(''),
				)
				const [emphasis, stock] = requireValue(inks[String(subject.feedback)])
				const lines = [...fixture.querySelectorAll('[data-line]')]
				const ink = [
					['emphasis', emphasis],
					['bootstrap', stock],
				].find(([, token]) =>
					lines.every((line) =>
						matchesColor(readStyle(line, 'color'), readToken(line, requireValue(token))),
					),
				)
				cases.push({
					subject,
					observed: {
						ink: ink?.[0] ?? 'mixed',
						bar: lines.every((line) => readContrast(line) >= 4.5) ? 'held' : 'stock',
					},
				})
				fixture.remove()
			}
		}
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
		expect(
			scanMatrixCases(replaceMatrixOutcome(matrix, 'form-62', 'bar', 'held'), cases),
		).not.toHaveLength(0)
	})

	it.each([
		{ name: 'light', mode: 'light', pack: '' },
		{ name: 'dark', mode: 'dark', pack: '' },
		{ name: 'One Half light', mode: 'light', pack: 'onehalf' },
		{ name: 'One Half dark', mode: 'dark', pack: 'onehalf' },
		{ name: 'High contrast light', mode: 'light', pack: 'highcontrast' },
		{ name: 'High contrast dark', mode: 'dark', pack: 'highcontrast' },
	] as const)(
		'paints invalid and valid feedback at 4.5:1 on body, tertiary, and page surfaces under contrast-field and prefers-contrast: more, and stops at contrast-none, in $name',
		async ({ name, mode, pack }) => {
			for (const text of [bootstrap, styles, partial, liveOneHalf, liveHighContrast]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			teardown.add(async () => {
				await sendProtocol('Emulation.setEmulatedMedia', { features: [] })
			})
			const themeAttr = pack ? ` data-vn-theme="${pack}"` : ''
			const surfaces = ['bg-body', 'bg-body-tertiary', 'bg-page']
			const lines = surfaces
				.map(
					(surface) =>
						`<div class="${surface} p-2" data-surface="${surface}"><div class="invalid-feedback d-block" data-kind="invalid">Refused</div><div class="valid-feedback d-block" data-kind="valid">Accepted</div></div>`,
				)
				.join('')
			const fixture = render(
				`<div data-bs-theme="${mode}"${themeAttr}>` +
					`<div class="${FIELD}" data-branch="scoped">${lines}<div class="${NONE}" data-branch="bounded">${lines}</div></div>` +
					`<div data-branch="plain">${lines}</div>` +
					'</div>',
			)
			teardown.add(() => fixture.remove())
			// Under contrast-field, both feedback lines take emphasis ink and hold 4.5:1 on all 3 surfaces.
			for (const [kind, token] of [
				['invalid', '--bs-danger-text-emphasis'],
				['valid', '--bs-success-text-emphasis'],
			] as const) {
				const scopedLines = Array.from(
					fixture.querySelectorAll<HTMLElement>(
						`[data-branch="scoped"] > [data-surface] > [data-kind="${kind}"]`,
					),
				)
				expect(scopedLines, `${name} ${kind}`).toHaveLength(3)
				for (const line of scopedLines) {
					expect(
						matchesColor(readStyle(line, 'color'), readToken(line, token)),
						`${name} ${kind} emphasis`,
					).toBe(true)
					expect(readContrast(line), `${name} ${kind} contrast`).toBeGreaterThanOrEqual(4.5)
				}
			}
			// Under contrast-none, feedback lines match an unscoped plain branch.
			const [scopedColors, boundedColors, plainColors] = ['scoped', 'bounded', 'plain'].map(
				(branch) =>
					Array.from(
						fixture.querySelectorAll<HTMLElement>(
							`[data-branch="${branch}"] > [data-surface] > [data-kind]`,
						),
						(line) => readStyle(line, 'color'),
					),
			)
			expect(boundedColors, `${name} bounded`).toStrictEqual(plainColors)
			// Under prefers-contrast: more, the plain branch lifts to the scoped colors while contrast-none holds stock.
			await sendProtocol('Emulation.setEmulatedMedia', {
				features: [{ name: 'prefers-contrast', value: 'more' }],
			})
			await waitForCondition(
				'the page reads prefers-contrast: more',
				() => matchMedia('(prefers-contrast: more)').matches,
			)
			await waitForAnimations(document.body)
			const [morePlain, moreBounded] = ['plain', 'bounded'].map((branch) =>
				Array.from(
					fixture.querySelectorAll<HTMLElement>(
						`[data-branch="${branch}"] > [data-surface] > [data-kind]`,
					),
					(line) => readStyle(line, 'color'),
				),
			)
			expect(morePlain, `${name} more plain`).toStrictEqual(scopedColors)
			expect(moreBounded, `${name} more bounded`).toStrictEqual(boundedColors)
		},
	)

	it.each(CONTRAST_LOOKS)(
		'paints a disabled link button carrying link-body-emphasis or a theme link helper in the secondary ink of a plain disabled link button under contrast-disabled and prefers-contrast: more, and keeps stock paint under contrast-none, in $name',
		async (look) => {
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			teardown.add(() => releasePointer())
			teardown.add(async () => {
				await sendProtocol('Emulation.setEmulatedMedia', { features: [] })
			})
			const helpers = ['link-body-emphasis', ...THEME_KEYS.map((key) => `link-${key}`)]
			const forms = ['disabled', 'class', 'aria', 'busy', 'fieldset']
			const properties = [...DISABLED_PROPERTIES, 'text-decoration-color']
			const states = helpers.flatMap((helper) => forms.map((form) => `${helper}-${form}`))
			const markup = [
				'<button type="button" class="btn btn-link" data-state="plain" disabled>Retry</button>',
				'<button type="button" class="btn btn-link link-body-emphasis" data-state="enabled-emphasis">Retry</button>',
				...helpers.flatMap((helper) => [
					`<button type="button" class="btn btn-link ${helper}" data-state="${helper}-disabled" disabled>Retry</button>`,
					`<a class="btn btn-link ${helper} disabled" data-state="${helper}-class" role="button">Retry</a>`,
					`<button type="button" class="btn btn-link ${helper}" data-state="${helper}-aria" aria-disabled="true">Retry</button>`,
					`<button type="button" class="btn btn-link ${helper}" data-state="${helper}-busy" aria-busy="true">Retry</button>`,
					`<fieldset disabled><a class="btn btn-link ${helper}" data-state="${helper}-fieldset" href="#">Retry</a></fieldset>`,
				]),
			]
				.map((control) => `<div class="p-1">${control}</div>`)
				.join('')
			const scoped = renderSurfaceLook(look, DISABLED, markup)
			const stock = renderSurfaceLook(look, '', markup)
			const bounded = renderSurfaceLook(look, `${DISABLED} ${NONE}`, markup)
			teardown.add(() => scoped.remove())
			teardown.add(() => stock.remove())
			teardown.add(() => bounded.remove())
			const plainPaint = collectPlanted(scoped, 'plain').map((subject) =>
				properties.map((property) => readStyle(subject, property)),
			)
			expect(plainPaint, `${look.name} plain`).toHaveLength(4)
			const stockSnapshot = Object.fromEntries(
				states.map((state) => [
					state,
					collectPlanted(stock, state).map((subject) =>
						properties.map((property) => readStyle(subject, property)),
					),
				]),
			)
			for (const state of states) {
				expect(collectPlanted(scoped, state), `${look.name} ${state}`).toHaveLength(4)
				for (const [index, subject] of collectPlanted(scoped, state).entries()) {
					expect(
						properties.map((property) => readStyle(subject, property)),
						`${look.name} ${state}`,
					).toEqual(plainPaint[index])
					expect(
						matchesColor(readStyle(subject, 'color'), readToken(subject, '--bs-secondary-color')),
						`${look.name} ${state} secondary`,
					).toBe(true)
					expect(
						readDisabledContrast(subject),
						`${look.name} ${state} contrast`,
					).toBeGreaterThanOrEqual(4.5)
					expect(readOpacityChain(subject), `${look.name} ${state} opacity`).toBe(1)
				}
				// Under contrast-none, each disabled colored link button keeps Bootstrap's stock paint.
				expect(
					collectPlanted(bounded, state).map((subject) =>
						properties.map((property) => readStyle(subject, property)),
					),
					`${look.name} ${state} none`,
				).toEqual(stockSnapshot[state])
			}
			// A disabled link-body-emphasis button differs in ink and underline color from its enabled twin.
			for (const [index, subject] of collectPlanted(
				scoped,
				'link-body-emphasis-disabled',
			).entries()) {
				const twin = requireValue(collectPlanted(scoped, 'enabled-emphasis')[index])
				expect(readStyle(subject, 'color'), `${look.name} emphasis rest ink`).not.toBe(
					readStyle(twin, 'color'),
				)
				expect(
					readStyle(subject, 'text-decoration-color'),
					`${look.name} emphasis rest decoration`,
				).not.toBe(readStyle(twin, 'text-decoration-color'))
			}
			// Hover and keyboard focus on focusable disabled colored link buttons keep the secondary ink.
			for (const state of ['link-body-emphasis-aria', 'link-primary-busy']) {
				const subject = requireValue(collectPlanted(scoped, state)[0])
				subject.focus()
				await userEvent.hover(subject)
				expect(
					properties.map((property) => readStyle(subject, property)),
					`${look.name} ${state} interactive`,
				).toEqual(plainPaint[0])
				await releasePointer()
				subject.blur()
			}
			// Under prefers-contrast: more with no class, every disabled colored link button matches the
			// plain disabled link button while contrast-none holds Bootstrap's stock paint.
			await sendProtocol('Emulation.setEmulatedMedia', {
				features: [{ name: 'prefers-contrast', value: 'more' }],
			})
			await waitForCondition(
				'the page reads prefers-contrast: more',
				() => matchMedia('(prefers-contrast: more)').matches,
			)
			await waitForAnimations(document.body)
			await waitForAnimations(document.body)
			for (const state of states) {
				expect(
					collectPlanted(stock, state).map((subject) =>
						properties.map((property) => readStyle(subject, property)),
					),
					`${look.name} more ${state}`,
				).toEqual(plainPaint)
				expect(
					collectPlanted(bounded, state).map((subject) =>
						properties.map((property) => readStyle(subject, property)),
					),
					`${look.name} more none ${state}`,
				).toEqual(stockSnapshot[state])
			}
		},
	)

	it.each(CONTRAST_LOOKS)(
		'paints disabled btn-check link-helper labels in the inks of a plain btn-link label checked and unchecked and preserves link-underline-opacity on disabled link buttons, in $name',
		async (look) => {
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			teardown.add(async () => {
				await sendProtocol('Emulation.setEmulatedMedia', { features: [] })
			})
			const helpers = ['link-body-emphasis', 'link-primary', 'link-danger']
			const properties = [...DISABLED_PROPERTIES, 'text-decoration-color']
			const markup = [
				'<input type="checkbox" class="btn-check" id="plain-off" disabled><label class="btn btn-link" for="plain-off" data-state="plain-off">Off</label>',
				'<input type="checkbox" class="btn-check" id="plain-on" checked disabled><label class="btn btn-link" for="plain-on" data-state="plain-on">On</label>',
				...helpers.flatMap((helper) => [
					`<input type="checkbox" class="btn-check" id="${helper}-off" disabled><label class="btn btn-link ${helper}" for="${helper}-off" data-state="${helper}-off">Off</label>`,
					`<input type="checkbox" class="btn-check" id="${helper}-on" checked disabled><label class="btn btn-link ${helper}" for="${helper}-on" data-state="${helper}-on">On</label>`,
				]),
				'<button type="button" class="btn btn-link link-primary link-underline-opacity-0" data-state="opacity-0" disabled>Retry</button>',
				'<button type="button" class="btn btn-link link-primary link-underline-opacity-25" data-state="opacity-25" disabled>Retry</button>',
				'<button type="button" class="btn btn-link link-primary link-underline-opacity-50" data-state="opacity-50" disabled>Retry</button>',
				'<button type="button" class="btn btn-link link-primary link-underline-opacity-75" data-state="opacity-75" disabled>Retry</button>',
				'<button type="button" class="btn btn-link link-primary link-underline-opacity-100" data-state="opacity-100" disabled>Retry</button>',
				'<button type="button" class="btn btn-link link-body-emphasis link-underline-opacity-0" data-state="emphasis-opacity-0" disabled>Retry</button>',
				'<button type="button" class="btn btn-link link-body-emphasis link-underline-opacity-50" data-state="emphasis-opacity-50" disabled>Retry</button>',
			]
				.map((control) => `<div class="p-1">${control}</div>`)
				.join('')
			const scoped = renderSurfaceLook(look, DISABLED, markup)
			const stock = renderSurfaceLook(look, '', markup)
			const bounded = renderSurfaceLook(look, `${DISABLED} ${NONE}`, markup)
			teardown.add(() => scoped.remove())
			teardown.add(() => stock.remove())
			teardown.add(() => bounded.remove())
			const plainOff = collectPlanted(scoped, 'plain-off').map((subject) =>
				properties.map((property) => readStyle(subject, property)),
			)
			const plainOn = collectPlanted(scoped, 'plain-on').map((subject) =>
				properties.map((property) => readStyle(subject, property)),
			)
			expect(plainOff, `${look.name} plain-off`).toHaveLength(4)
			expect(plainOn, `${look.name} plain-on`).toHaveLength(4)
			expect(plainOn, `${look.name} checked differs from unchecked`).not.toEqual(plainOff)
			const toggleStates = helpers.flatMap((helper) => [`${helper}-off`, `${helper}-on`])
			const stockToggles = Object.fromEntries(
				toggleStates.map((state) => [
					state,
					collectPlanted(stock, state).map((subject) =>
						properties.map((property) => readStyle(subject, property)),
					),
				]),
			)
			for (const helper of helpers) {
				for (const [suffix, baseline] of [
					['off', plainOff],
					['on', plainOn],
				] as const) {
					const state = `${helper}-${suffix}`
					expect(collectPlanted(scoped, state), `${look.name} ${state}`).toHaveLength(4)
					for (const [index, subject] of collectPlanted(scoped, state).entries()) {
						expect(
							properties.map((property) => readStyle(subject, property)),
							`${look.name} ${state}`,
						).toEqual(baseline[index])
						expect(
							readDisabledContrast(subject),
							`${look.name} ${state} contrast`,
						).toBeGreaterThanOrEqual(4.5)
						expect(readOpacityChain(subject), `${look.name} ${state} opacity`).toBe(1)
					}
					expect(
						collectPlanted(bounded, state).map((subject) =>
							properties.map((property) => readStyle(subject, property)),
						),
						`${look.name} ${state} none`,
					).toEqual(stockToggles[state])
				}
			}
			const steps = [0, 25, 50, 75, 100].map(
				(step) =>
					requireValue(
						parseColor(
							readStyle(
								requireValue(collectPlanted(scoped, `opacity-${String(step)}`)[0]),
								'text-decoration-color',
							),
						),
					)[3],
			)
			expect(steps[0], `${look.name} opacity-0`).toBe(0)
			expect(steps[1], `${look.name} opacity-25`).toBeGreaterThan(0)
			expect(steps[2], `${look.name} opacity-50`).toBeGreaterThan(requireValue(steps[1]))
			expect(steps[3], `${look.name} opacity-75`).toBeGreaterThan(requireValue(steps[2]))
			expect(steps[4], `${look.name} opacity-100`).toBeGreaterThan(requireValue(steps[3]))
			expect(
				requireValue(
					parseColor(
						readStyle(
							requireValue(collectPlanted(scoped, 'emphasis-opacity-0')[0]),
							'text-decoration-color',
						),
					),
				)[3],
				`${look.name} emphasis opacity-0`,
			).toBe(0)
			expect(
				requireValue(
					parseColor(
						readStyle(
							requireValue(collectPlanted(scoped, 'emphasis-opacity-50')[0]),
							'text-decoration-color',
						),
					),
				)[3],
				`${look.name} emphasis opacity-50`,
			).toBeLessThan(requireValue(steps[4]))
			await sendProtocol('Emulation.setEmulatedMedia', {
				features: [{ name: 'prefers-contrast', value: 'more' }],
			})
			await waitForCondition(
				'the page reads prefers-contrast: more',
				() => matchMedia('(prefers-contrast: more)').matches,
			)
			await waitForAnimations(document.body)
			await waitForAnimations(document.body)
			for (const helper of helpers) {
				expect(
					collectPlanted(stock, `${helper}-off`).map((subject) =>
						properties.map((property) => readStyle(subject, property)),
					),
					`${look.name} more ${helper}-off`,
				).toEqual(plainOff)
				expect(
					collectPlanted(stock, `${helper}-on`).map((subject) =>
						properties.map((property) => readStyle(subject, property)),
					),
					`${look.name} more ${helper}-on`,
				).toEqual(plainOn)
			}
		},
	)

	it.each(
		['light', 'dark'].flatMap((mode) =>
			['default', 'onehalf', 'highcontrast'].map((theme) => ({ mode, theme })),
		),
	)(
		'edges each enabled button of a solid row at 3:1 under contrast-field, at rest, under the pointer, and pressed, and leaves a link button, a refused button, an open menu, a contextual row, and contrast-none alone, in $theme $mode',
		async ({ mode, theme }) => {
			for (const text of [bootstrap, styles, liveOneHalf, liveHighContrast]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const kinds = ['btn-body', 'btn-primary', 'btn-danger', 'btn-outline-secondary']
			const others = [
				'<button class="btn btn-link" type="button">Undo</button>',
				'<button class="btn btn-body" type="button" disabled>Move</button>',
				'<div class="dropdown-menu show position-static"><button class="btn btn-danger" type="button">Delete</button></div>',
			]
			const fixture = render(
				`<div data-bs-theme="${mode}" data-vn-theme="${theme}" class="bg-body text-body">${[
					[FIELD, ' active'],
					[FIELD, '" aria-current="true'],
					['', ' active'],
					[`${FIELD} ${CLASS_NAMES.veneer.modifiers.contrast.none}`, ' active'],
					[FIELD, ' list-group-item-danger active'],
					['', ' list-group-item-danger active'],
				]
					.map(
						([scope, state]) =>
							`<ul class="list-group ${scope}"><li class="list-group-item${state}">${kinds.map((kind) => `<button class="btn ${kind}" type="button" data-edge>Edit</button>`).join('')}${others.join('')}</li></ul>`,
					)
					.join('')}</div>`,
			)
			teardown.add(() => fixture.remove())
			const edges = Array.from(fixture.querySelectorAll('li'), (row) =>
				Array.from(row.querySelectorAll('.btn'), (button) => readStyle(button, 'border-color')),
			)
			const [active, current, released, none, contextual, plain] = edges
			expect(current).toStrictEqual(active)
			expect(none).toStrictEqual(released)
			expect(requireValue(contextual).slice(1)).toStrictEqual(requireValue(plain).slice(1))
			expect(requireValue(active).slice(4)).toStrictEqual([
				requireValue(released)[4],
				requireValue(released)[5],
				requireValue(released)[6],
			])
			const row = requireValue(fixture.querySelector('li'))
			for (const button of row.querySelectorAll<HTMLElement>('[data-edge]')) {
				const fill = requireValue(parseColor(readStyle(row, 'background-color')))
				const readings = [
					measureContrast(requireValue(parseColor(readStyle(button, 'border-color'))), fill),
				]
				await userEvent.hover(button)
				readings.push(
					measureContrast(requireValue(parseColor(readStyle(button, 'border-color'))), fill),
				)
				button.classList.add('active')
				readings.push(
					measureContrast(requireValue(parseColor(readStyle(button, 'border-color'))), fill),
				)
				expect({
					button: button.className,
					held: readings.map((ratio) => ratio >= 3),
				}).toStrictEqual({ button: button.className, held: [true, true, true] })
			}
		},
	)

	it.each(PACK_LOOKS)(
		'paints the focused border of fields under contrast-field from the contrast focus border token, keeps validated state borders and unscoped controls intact, and yields to forced colors, in $name',
		async ({ name, mode, pack, focus, stock }) => {
			teardown.add(() => releaseMedia())
			await stageMedia({ motion: false })
			for (const text of [bootstrap, styles, defaultPack, themes, highcontrast]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const fields =
				'<input class="form-control" data-kind="input" value="Berth" aria-label="Berth">' +
				'<select class="form-select" data-kind="select" aria-label="Pier"><option>Pier</option></select>' +
				'<input class="form-control is-valid" data-kind="valid" value="Berth" aria-label="Valid">' +
				'<input class="form-control is-invalid" data-kind="invalid" value="Berth" aria-label="Invalid">'
			const fixture = render(
				`<div data-vn-theme="${pack}" data-bs-theme="${mode}" class="bg-body p-2">` +
					`<div class="${FIELD}" data-branch="scoped">${fields}<div class="${NONE}" data-branch="bounded">${fields}</div></div>` +
					`<div data-branch="plain">${fields}</div>` +
					'</div>',
			)
			teardown.add(() => fixture.remove())
			const host = requireValue(fixture.firstElementChild)
			expect(
				matchesColor(readToken(host, TOKEN_NAMES.veneer.form.contrast.focus.border), focus),
				`${name} token`,
			).toBe(true)
			for (const [branch, expected] of [
				['scoped', focus],
				['bounded', stock],
				['plain', stock],
			] as const) {
				for (const kind of ['input', 'select']) {
					const control = requireValue(
						host.querySelector<HTMLElement>(`[data-branch="${branch}"] > [data-kind="${kind}"]`),
					)
					control.focus()
					const border = readStyle(control, 'border-top-color')
					expect(matchesColor(border, expected), `${name} ${branch} ${kind}: ${border}`).toBe(true)
					control.blur()
				}
			}
			for (const [kind, token] of [
				['valid', '--bs-form-valid-border-color'],
				['invalid', '--bs-form-invalid-border-color'],
			] as const) {
				const control = requireValue(
					host.querySelector<HTMLElement>(`[data-branch="scoped"] > [data-kind="${kind}"]`),
				)
				control.focus()
				expect(
					matchesColor(readStyle(control, 'border-top-color'), readToken(control, token)),
					`${name} ${kind}`,
				).toBe(true)
				control.blur()
			}
			// Override the token on the scope so the proof distinguishes it from --bs-link-color in Default.
			const scopedBranch = requireValue(host.querySelector<HTMLElement>('[data-branch="scoped"]'))
			const override = 'rgb(12, 34, 56)'
			scopedBranch.style.setProperty(TOKEN_NAMES.veneer.form.contrast.focus.border, override)
			for (const kind of ['input', 'select']) {
				const control = requireValue(
					scopedBranch.querySelector<HTMLElement>(`:scope > [data-kind="${kind}"]`),
				)
				control.focus()
				expect(
					matchesColor(readStyle(control, 'border-top-color'), override),
					`${name} override ${kind}`,
				).toBe(true)
				control.blur()
			}
			scopedBranch.style.removeProperty(TOKEN_NAMES.veneer.form.contrast.focus.border)
			await stageMedia({ forced: true, motion: false })
			const scopedInput = requireValue(
				host.querySelector<HTMLElement>('[data-branch="scoped"] > [data-kind="input"]'),
			)
			const plainInput = requireValue(
				host.querySelector<HTMLElement>('[data-branch="plain"] > [data-kind="input"]'),
			)
			scopedInput.focus()
			const forcedScoped = readStyle(scopedInput, 'border-top-color')
			scopedInput.blur()
			plainInput.focus()
			const forcedPlain = readStyle(plainInput, 'border-top-color')
			plainInput.blur()
			expect(forcedScoped, `${name} forced`).toBe(forcedPlain)
		},
	)

	it.each(PACK_LOOKS)(
		'lifts inline code to the syntax keyword ink at 4.5:1 across body, tertiary, and secondary surfaces under contrast-code and prefers-contrast: more, leaves pre code, link code, syntax code, contrast-none, and unscoped code intact, and yields to forced colors, in $name',
		async ({ name, mode, pack, leastCode }) => {
			teardown.add(() => releaseMedia())
			teardown.add(async () => {
				await sendProtocol('Emulation.setEmulatedMedia', { features: [] })
			})
			for (const text of [bootstrap, styles, defaultPack, themes, highcontrast]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const sample =
				'<code data-part="inline">alpha</code>' +
				'<pre><code data-part="block">beta</code></pre>' +
				'<a href="#dock"><code data-part="link">gamma</code></a>' +
				'<code class="syntax" data-part="syntax">delta</code>'
			const surfaces = ['bg-body', 'bg-body-tertiary', 'bg-body-secondary']
			const rows = surfaces
				.map((surface) => `<div class="${surface} p-2" data-surface="${surface}">${sample}</div>`)
				.join('')
			const fixture = render(
				`<div data-vn-theme="${pack}" data-bs-theme="${mode}">` +
					`<div class="${CODE}" data-branch="scoped">${rows}<div class="${NONE}" data-branch="bounded">${rows}</div></div>` +
					`<div data-branch="plain">${rows}</div>` +
					'</div>',
			)
			teardown.add(() => fixture.remove())
			const host = requireValue(fixture.firstElementChild)
			const keyword = readToken(host, TOKEN_NAMES.veneer.syntax.keyword)
			const ratios = surfaces.map((surface) => {
				const inline = requireValue(
					host.querySelector(
						`[data-branch="scoped"] > [data-surface="${surface}"] [data-part="inline"]`,
					),
				)
				expect(matchesColor(readStyle(inline, 'color'), keyword), `${name} ${surface} inline`).toBe(
					true,
				)
				return readContrast(inline)
			})
			expect(Number(Math.min(...ratios).toFixed(2)), `${name} least ratio`).toBe(leastCode)
			for (const ratio of ratios) expect(ratio, `${name} ratio`).toBeGreaterThanOrEqual(4.5)
			const plainInline = requireValue(
				host.querySelector('[data-branch="plain"] > [data-surface="bg-body"] [data-part="inline"]'),
			)
			const boundedInline = requireValue(
				host.querySelector(
					'[data-branch="bounded"] > [data-surface="bg-body"] [data-part="inline"]',
				),
			)
			expect(
				matchesColor(readStyle(plainInline, 'color'), readToken(plainInline, '--bs-code-color')),
				`${name} plain`,
			).toBe(true)
			expect(readStyle(boundedInline, 'color'), `${name} bounded`).toBe(
				readStyle(plainInline, 'color'),
			)
			for (const part of ['block', 'link', 'syntax']) {
				const scopedPart = requireValue(
					host.querySelector(
						`[data-branch="scoped"] > [data-surface="bg-body"] [data-part="${part}"]`,
					),
				)
				const plainPart = requireValue(
					host.querySelector(
						`[data-branch="plain"] > [data-surface="bg-body"] [data-part="${part}"]`,
					),
				)
				expect(readStyle(scopedPart, 'color'), `${name} ${part}`).toBe(
					readStyle(plainPart, 'color'),
				)
			}
			await sendProtocol('Emulation.setEmulatedMedia', {
				features: [{ name: 'prefers-contrast', value: 'more' }],
			})
			await waitForCondition(
				'the page reads prefers-contrast: more',
				() => matchMedia('(prefers-contrast: more)').matches,
			)
			await waitForAnimations(document.body)
			expect(matchesColor(readStyle(plainInline, 'color'), keyword), `${name} more plain`).toBe(
				true,
			)
			expect(
				matchesColor(
					readStyle(boundedInline, 'color'),
					readToken(boundedInline, '--bs-code-color'),
				),
				`${name} more bounded`,
			).toBe(true)
			await sendProtocol('Emulation.setEmulatedMedia', { features: [] })
			await stageMedia({ forced: true })
			const forcedScoped = readStyle(
				requireValue(
					host.querySelector(
						'[data-branch="scoped"] > [data-surface="bg-body"] [data-part="inline"]',
					),
				),
				'color',
			)
			expect(forcedScoped, `${name} forced`).toBe(readStyle(plainInline, 'color'))
		},
	)

	it.each(
		['light', 'dark'].flatMap((mode) =>
			['default', 'onehalf', 'highcontrast'].map((theme) => ({ mode, theme })),
		),
	)(
		'edges enabled buttons of a solid row inside a card, offcanvas, modal-content, popover, page-class row, or selected option under contrast-field, and leaves nested surfaces, contextual action rows, disabled current rows, checked options, and disabled toggles alone, in $theme $mode',
		({ mode, theme }) => {
			for (const text of [bootstrap, styles, defaultPack, themes, highcontrast]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const outerSurfaces = [
				['card', 'card'],
				['offcanvas', 'offcanvas show position-static'],
				['modal-content', 'modal-content'],
				['popover', 'popover show position-static'],
			] as const
			const innerSurfaces = [
				['list-group', '<ul class="list-group"><li class="list-group-item">%b%</li></ul>'],
				['alert', '<div class="alert alert-info">%b%</div>'],
				['table', '<table class="table"><tbody><tr><td>%b%</td></tr></tbody></table>'],
				['bg-body', '<div class="bg-body">%b%</div>'],
				['bg-body-secondary', '<div class="bg-body-secondary">%b%</div>'],
				['bg-body-tertiary', '<div class="bg-body-tertiary">%b%</div>'],
				['bg-white', '<div class="bg-white">%b%</div>'],
				['bg-light', '<div class="bg-light">%b%</div>'],
			] as const
			const button = '<button class="btn btn-danger" type="button" data-subject>Edit</button>'
			const solidCases: ReadonlyArray<readonly [string, string, boolean]> = [
				...outerSurfaces.map(
					([name, classes]) =>
						[
							`in-${name}`,
							`<div class="${classes}"><ul class="list-group"><li class="list-group-item" aria-current="true">${button}</li></ul></div>`,
							true,
						] as const,
				),
				...innerSurfaces.map(
					([name, box]) =>
						[
							`nested-${name}`,
							`<ul class="list-group"><li class="list-group-item active">${box.replace('%b%', button)}</li></ul>`,
							false,
						] as const,
				),
				...THEME_KEYS.map(
					(key) =>
						[
							`contextual-action-${key}`,
							`<ul class="list-group"><li class="list-group-item list-group-item-action list-group-item-${key} active">${button}</li></ul>`,
							false,
						] as const,
				),
				[
					'page-class-row',
					`<ul class="list-group"><li class="list-group-item list-group-item-row active">${button}</li></ul>`,
					true,
				],
				[
					'disabled-current-class',
					`<ul class="list-group"><li class="list-group-item disabled" aria-current="true">${button}</li></ul>`,
					false,
				],
				[
					'disabled-current-fieldset',
					`<div class="list-group"><fieldset class="list-group-item" disabled aria-current="true"><legend>${button}</legend></fieldset></div>`,
					false,
				],
				[
					'disabled-active',
					`<ul class="list-group"><li class="list-group-item active disabled">${button}</li></ul>`,
					true,
				],
				[
					'selected-option',
					`<div class="list-group" role="listbox"><div class="list-group-item" role="option" aria-selected="true">${button}</div></div>`,
					true,
				],
				[
					'selected-disabled-option',
					`<div class="list-group" role="listbox"><div class="list-group-item" role="option" aria-selected="true" aria-disabled="true">${button}</div></div>`,
					false,
				],
				[
					'checked-selected-option',
					`<div class="list-group" role="listbox"><div class="list-group-item" role="option" aria-selected="true" aria-checked="true">${button}</div></div>`,
					false,
				],
				[
					'solid-disabled-check',
					'<ul class="list-group"><li class="list-group-item active"><input type="checkbox" class="btn-check" disabled><label class="btn btn-danger" data-subject>Hold</label></li></ul>',
					false,
				],
				[
					'solid-attr-disabled-check',
					'<ul class="list-group"><li class="list-group-item active"><div class="btn-check" disabled></div><label class="btn btn-danger" data-subject>Hold</label></li></ul>',
					false,
				],
				[
					'inner-solid-in-card',
					`<ul class="list-group"><li class="list-group-item active"><div class="card"><ul class="list-group"><li class="list-group-item active">${button}</li></ul></div></li></ul>`,
					true,
				],
				[
					'inner-solid-in-bg-body',
					`<ul class="list-group"><li class="list-group-item active"><div class="bg-body"><ul class="list-group"><li class="list-group-item" aria-current="true">${button}</li></ul></div></li></ul>`,
					true,
				],
				[
					'inner-solid-in-nested-list',
					`<ul class="list-group"><li class="list-group-item active"><ul class="list-group"><li class="list-group-item active">${button}</li></ul></li></ul>`,
					true,
				],
				[
					'surface-in-inner-solid',
					`<ul class="list-group"><li class="list-group-item active"><div class="card"><ul class="list-group"><li class="list-group-item active"><div class="bg-body">${button}</div></li></ul></div></li></ul>`,
					false,
				],
				[
					'transparent-card',
					`<ul class="list-group"><li class="list-group-item active"><div class="card bg-transparent">${button}</div></li></ul>`,
					true,
				],
				[
					'translucent-bg-body',
					`<ul class="list-group"><li class="list-group-item active"><div class="bg-body bg-opacity-25">${button}</div></li></ul>`,
					true,
				],
				[
					'row-in-transparent-list',
					`<ul class="list-group"><li class="list-group-item active"><div class="list-group bg-transparent"><div class="list-group-item">${button}</div></div></li></ul>`,
					false,
				],
				[
					'transparent-row-in-list',
					`<ul class="list-group"><li class="list-group-item active"><ul class="list-group"><li class="list-group-item bg-transparent">${button}</li></ul></li></ul>`,
					true,
				],
				[
					'light-fill',
					`<ul class="list-group"><li class="list-group-item active"><div class="text-bg-light">${button}</div></li></ul>`,
					false,
				],
				[
					'subtle-fill',
					`<ul class="list-group"><li class="list-group-item active"><div class="bg-warning-subtle">${button}</div></li></ul>`,
					false,
				],
				[
					'strong-bg-body',
					`<ul class="list-group"><li class="list-group-item active"><div class="bg-body bg-opacity-75">${button}</div></li></ul>`,
					false,
				],
				[
					'strong-subtle-fill',
					`<ul class="list-group"><li class="list-group-item active"><div class="bg-warning-subtle bg-opacity-10">${button}</div></li></ul>`,
					false,
				],
				[
					'translucent-card',
					`<ul class="list-group"><li class="list-group-item active"><div class="card bg-body bg-opacity-10">${button}</div></li></ul>`,
					true,
				],
			]
			const toggleCases = [
				[
					'body-check-disabled',
					'<input type="checkbox" class="btn-check" disabled><label class="btn btn-body" data-toggle>Hold</label>',
					false,
				],
				[
					'body-check-attr-disabled',
					'<div class="btn-check" disabled></div><label class="btn btn-body" data-toggle>Hold</label>',
					false,
				],
				[
					'body-check-fieldset',
					'<fieldset disabled><input type="checkbox" class="btn-check"><label class="btn btn-body" data-toggle>Hold</label></fieldset>',
					false,
				],
				[
					'body-check-enabled',
					'<input type="checkbox" class="btn-check"><label class="btn btn-body" data-toggle>Hold</label>',
					true,
				],
			] as const
			const fixture = render(
				`<div data-bs-theme="${mode}" data-vn-theme="${theme}" class="bg-body text-body">` +
					`<div class="${FIELD}" data-branch="scoped">${solidCases.map(([, html]) => html).join('')}${toggleCases.map(([, html]) => html).join('')}</div>` +
					`<div data-branch="plain">${solidCases.map(([, html]) => html).join('')}${toggleCases.map(([, html]) => html).join('')}</div>` +
					'</div>',
			)
			teardown.add(() => fixture.remove())
			const [scopedSolid, plainSolid] = ['scoped', 'plain'].map((branch) =>
				Array.from(fixture.querySelectorAll(`[data-branch="${branch}"] [data-subject]`), (part) =>
					readStyle(part, 'border-top-color'),
				),
			)
			const [scopedToggles, plainToggles] = ['scoped', 'plain'].map((branch) =>
				Array.from(fixture.querySelectorAll(`[data-branch="${branch}"] [data-toggle]`), (part) =>
					readStyle(part, 'border-top-color'),
				),
			)
			const whiteInk = readStyle(
				requireValue(fixture.querySelector('[data-branch="scoped"] .list-group-item.active')),
				'color',
			)
			const solidResults = solidCases.map(([name], index) => {
				const border = requireValue(requireValue(scopedSolid)[index])
				const baseline = requireValue(requireValue(plainSolid)[index])
				return `${name}: ${matchesColor(border, whiteInk) ? 'white' : border === baseline ? 'plain' : border}`
			})
			expect(solidResults).toStrictEqual(
				solidCases.map(([name, , edged]) => `${name}: ${edged ? 'white' : 'plain'}`),
			)
			const toggleResults = toggleCases.map(([name], index) => {
				const border = requireValue(requireValue(scopedToggles)[index])
				const baseline = requireValue(requireValue(plainToggles)[index])
				return `${name}: ${border === baseline ? 'plain' : 'lifted'}`
			})
			expect(toggleResults).toStrictEqual(
				toggleCases.map(([name, , lifted]) => `${name}: ${lifted ? 'lifted' : 'plain'}`),
			)
		},
	)

	it.each(PACK_LOOKS)(
		'inks inline code in the text color of every fill under contrast-code and prefers-contrast: more, restarts keyword ink on a body surface inside a fill, and holds fill text contrast in $name',
		async ({ name, mode, pack, leastFill }) => {
			teardown.add(async () => {
				await sendProtocol('Emulation.setEmulatedMedia', { features: [] })
			})
			for (const text of [bootstrap, styles, defaultPack, themes, highcontrast]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const pair = '<span data-text>Text</span><code data-code>code</code>'
			const fillRows: ReadonlyArray<readonly [string, string]> = [
				...THEME_KEYS.map(
					(key) =>
						[
							`btn-${key}`,
							`<button type="button" class="btn btn-${key}">${pair}</button>`,
						] as const,
				),
				['btn-body', `<button type="button" class="btn btn-body">${pair}</button>`],
				[
					'btn-outline-primary',
					`<button type="button" class="btn btn-outline-primary">${pair}</button>`,
				],
				...THEME_KEYS.map(
					(key) => [`badge-${key}`, `<span class="badge text-bg-${key}">${pair}</span>`] as const,
				),
				...THEME_KEYS.map(
					(key) => [`alert-${key}`, `<div class="alert alert-${key}">${pair}</div>`] as const,
				),
				['tooltip-inner', `<div class="tooltip-inner">${pair}</div>`],
				['valid-tooltip', `<div class="valid-tooltip d-block position-static">${pair}</div>`],
				['invalid-tooltip', `<div class="invalid-tooltip d-block position-static">${pair}</div>`],
				...THEME_KEYS.map(
					(key) => [`text-bg-${key}`, `<div class="text-bg-${key}">${pair}</div>`] as const,
				),
				...THEME_KEYS.map(
					(key) =>
						[
							`bg-${key}`,
							`<div class="bg-${key} ${key === 'info' || key === 'warning' || key === 'light' ? 'text-black' : 'text-white'}">${pair}</div>`,
						] as const,
				),
				['bg-black', `<div class="bg-black text-white">${pair}</div>`],
				['bg-white', `<div class="bg-white text-black">${pair}</div>`],
				[
					'dropdown-menu-dark',
					`<div class="dropdown-menu dropdown-menu-dark show position-static">${pair}</div>`,
				],
				...THEME_KEYS.map(
					(key) =>
						[
							`bg-${key}-subtle`,
							`<div class="bg-${key}-subtle text-${key}-emphasis">${pair}</div>`,
						] as const,
				),
				['bg-purple-subtle', `<div class="bg-purple-subtle text-purple-emphasis">${pair}</div>`],
				...['primary', 'success', 'info', 'warning', 'danger', 'light', 'dark', 'purple'].map(
					(tone) => [`tone-${tone}`, `<div data-vn-tone="${tone}">${pair}</div>`] as const,
				),
				...[
					'data-vn-autocomplete',
					'data-vn-combobox',
					'data-vn-palette',
					'data-vn-tagger',
				].flatMap((host) => [
					[
						`${host}-dropdown`,
						`<div ${host}><div class="dropdown-menu show position-static" role="listbox"><div role="option" class="dropdown-item" aria-selected="true" aria-checked="true">${pair}</div></div></div>`,
					] as const,
					[
						`${host}-list`,
						`<div ${host}><div class="list-group" role="listbox"><div role="option" class="list-group-item" aria-selected="true" aria-checked="true">${pair}</div></div></div>`,
					] as const,
					[
						`${host}-bare`,
						`<div ${host}><div class="dropdown-menu show position-static" role="listbox"><div role="option" aria-selected="true">${pair}</div></div></div>`,
					] as const,
				]),
				...THEME_KEYS.map(
					(key) =>
						[
							`list-group-item-${key}`,
							`<div class="list-group"><div class="list-group-item list-group-item-${key}">${pair}</div></div>`,
						] as const,
				),
				...THEME_KEYS.map(
					(key) =>
						[
							`table-${key}`,
							`<table class="table table-${key}"><tbody><tr><td>${pair}</td></tr></tbody></table>`,
						] as const,
				),
				['mark-el', `<mark>${pair}</mark>`],
				['mark-class', `<span class="mark">${pair}</span>`],
				[
					'row-active',
					`<div class="list-group"><div class="list-group-item active">${pair}</div></div>`,
				],
				[
					'row-current',
					`<div class="list-group"><div class="list-group-item" aria-current="true">${pair}</div></div>`,
				],
				[
					'row-option',
					`<div class="list-group" role="listbox"><div class="list-group-item" role="option" aria-selected="true">${pair}</div></div>`,
				],
				[
					'dropdown-active',
					`<div class="dropdown-menu show position-static"><button type="button" class="dropdown-item active">${pair}</button></div>`,
				],
				[
					'dropdown-current',
					`<div class="dropdown-menu show position-static"><button type="button" class="dropdown-item" aria-current="true">${pair}</button></div>`,
				],
				[
					'dropdown-option',
					`<div class="dropdown-menu show position-static" role="listbox"><div class="dropdown-item" role="option" aria-selected="true">${pair}</div></div>`,
				],
				[
					'nav-pills-active',
					`<ul class="nav nav-pills"><li class="nav-item"><button type="button" class="nav-link active">${pair}</button></li></ul>`,
				],
				[
					'nav-pills-current',
					`<ul class="nav nav-pills"><li class="nav-item"><button type="button" class="nav-link" aria-current="page">${pair}</button></li></ul>`,
				],
				[
					'page-item-active',
					`<ul class="pagination"><li class="page-item active"><span class="page-link">${pair}</span></li></ul>`,
				],
				[
					'page-link-active',
					`<ul class="pagination"><li class="page-item"><button type="button" class="page-link active">${pair}</button></li></ul>`,
				],
				[
					'page-link-current',
					`<ul class="pagination"><li class="page-item"><button type="button" class="page-link" aria-current="page">${pair}</button></li></ul>`,
				],
			]
			const surfaceResets = [
				[
					'card',
					'<div class="text-bg-primary"><div class="card"><code data-reset>x</code></div></div>',
				],
				[
					'modal-content',
					'<div class="text-bg-primary"><div class="modal-content"><code data-reset>x</code></div></div>',
				],
				[
					'dropdown-menu',
					'<div class="text-bg-primary"><div class="dropdown-menu show position-static"><code data-reset>x</code></div></div>',
				],
				[
					'offcanvas',
					'<div class="text-bg-primary"><div class="offcanvas show"><code data-reset>x</code></div></div>',
				],
				[
					'popover',
					'<div class="text-bg-primary"><div class="popover show"><code data-reset>x</code></div></div>',
				],
				[
					'toast',
					'<div class="text-bg-primary"><div class="toast show"><code data-reset>x</code></div></div>',
				],
				[
					'bg-body',
					'<div class="text-bg-primary"><div class="bg-body"><code data-reset>x</code></div></div>',
				],
				[
					'bg-body-tertiary',
					'<div class="alert alert-warning"><div class="bg-body-tertiary"><code data-reset>x</code></div></div>',
				],
				[
					'list-group-item',
					'<div class="text-bg-primary"><ul class="list-group"><li class="list-group-item"><code data-reset>x</code></li></ul></div>',
				],
				[
					'list-group-item-action',
					'<div class="text-bg-primary"><div class="list-group"><div class="list-group-item list-group-item-action"><code data-reset>x</code></div></div></div>',
				],
				['tone-secondary', '<div data-vn-tone="secondary"><code data-reset>x</code></div>'],
				[
					'engine-disabled-option',
					'<div data-vn-palette><div class="list-group" role="listbox"><div role="option" class="list-group-item" aria-selected="true" aria-disabled="true"><code data-reset>x</code></div></div></div>',
				],
			] as const
			const innerFill =
				'<div class="text-bg-primary"><div class="card"><button type="button" class="btn btn-info" data-inner><span data-text>Text</span><code data-code>code</code></button></div></div>'
			const markup =
				fillRows.map(([id, html]) => `<div data-fill="${id}">${html}</div>`).join('') +
				surfaceResets
					.map(([id, html]) => `<div data-surface-reset="${id}">${html}</div>`)
					.join('') +
				innerFill +
				`<div class="${NONE}"><div class="text-bg-primary"><code data-bounded>x</code></div></div>`
			const fixture = render(
				`<div data-vn-theme="${pack}" data-bs-theme="${mode}" class="bg-body text-body">` +
					`<div class="${CODE}" data-branch="scoped">${markup}</div>` +
					`<div data-branch="plain">${markup}</div>` +
					'</div>',
			)
			teardown.add(() => fixture.remove())
			const host = requireValue(fixture.firstElementChild)
			const keyword = readToken(host, TOKEN_NAMES.veneer.syntax.keyword)
			for (const [branch, preference] of [
				['scoped', 'no-preference'],
				['plain', 'more'],
			] as const) {
				await sendProtocol('Emulation.setEmulatedMedia', {
					features: [{ name: 'prefers-contrast', value: preference }],
				})
				await waitForCondition(
					`the page reads prefers-contrast: ${preference}`,
					() => matchMedia(`(prefers-contrast: ${preference})`).matches,
				)
				const label = `${name} ${branch}`
				const root = requireValue(host.querySelector(`[data-branch="${branch}"]`))
				const ratios = fillRows.map(([id]) => {
					const cell = requireValue(root.querySelector(`[data-fill="${id}"]`))
					const code = requireValue(cell.querySelector('[data-code]'))
					const text = requireValue(cell.querySelector('[data-text]'))
					expect(readStyle(code, 'color'), `${label} ${id} ink`).toBe(readStyle(text, 'color'))
					const codeRatio = readContrast(code)
					const textRatio = readContrast(text)
					expect(codeRatio, `${label} ${id} contrast`).toBeCloseTo(textRatio, 2)
					return { id, ratio: Number(codeRatio.toFixed(2)) }
				})
				for (const [id] of surfaceResets) {
					const code = requireValue(root.querySelector(`[data-surface-reset="${id}"] [data-reset]`))
					expect(matchesColor(readStyle(code, 'color'), keyword), `${label} reset ${id}`).toBe(true)
				}
				const inner = requireValue(root.querySelector('[data-inner]'))
				expect(
					readStyle(requireValue(inner.querySelector('[data-code]')), 'color'),
					`${label} inner fill`,
				).toBe(readStyle(requireValue(inner.querySelector('[data-text]')), 'color'))
				const bounded = requireValue(root.querySelector('[data-bounded]'))
				expect(
					matchesColor(readStyle(bounded, 'color'), readToken(bounded, '--bs-code-color')),
					`${label} bounded`,
				).toBe(true)
				const least = Math.min(...ratios.map(({ ratio }) => ratio))
				expect(least, `${label} least`).toBe(leastFill)
			}
		},
	)

	it.each(PACK_LOOKS)(
		'inks inline code in the fill text color when contrast-code or data-bs-theme sits inside a fill, keeps contrast-none on Bootstrap color, and restarts keyword ink on a body surface inside it, in $name',
		async ({ name, mode, pack }) => {
			teardown.add(async () => {
				await sendProtocol('Emulation.setEmulatedMedia', { features: [] })
			})
			for (const text of [bootstrap, styles, defaultPack, themes, highcontrast]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const pair = '<span data-text>Text</span><code data-code>code</code>'
			const other = mode === 'light' ? 'dark' : 'light'
			const fixture = render(
				`<div data-vn-theme="${pack}" data-bs-theme="${mode}" class="bg-body text-body">` +
					`<div data-case="scope-in-fill"><div class="text-bg-info"><div class="${CODE}">${pair}</div></div></div>` +
					`<div data-case="scope-after-none-in-fill"><div class="text-bg-info"><div class="${NONE}"><div class="${CODE}">${pair}</div></div></div></div>` +
					`<div data-case="theme-in-fill"><div class="text-bg-primary"><div data-bs-theme="dark">${pair}</div></div></div>` +
					`<div data-case="other-theme-in-fill"><div class="text-bg-primary"><div data-bs-theme="${other}">${pair}</div></div></div>` +
					`<div data-case="none-in-scoped-fill"><div class="${CODE}"><div class="text-bg-primary"><div class="${NONE}"><code data-stock>code</code></div></div></div></div>` +
					`<div data-case="none-after-scope-in-fill"><div class="text-bg-info"><div class="${CODE}"><div class="${NONE}"><code data-stock>code</code></div></div></div></div>` +
					`<div data-case="none-in-theme-fill"><div class="text-bg-primary"><div data-bs-theme="dark"><div class="${NONE}"><code data-stock>code</code></div></div></div></div>` +
					`<div data-case="card-in-scope-fill"><div class="text-bg-info"><div class="${CODE}"><div class="card"><code data-keyword>code</code></div></div></div></div>` +
					`<div data-case="body-after-none-scope-fill"><div class="text-bg-info"><div class="${NONE}"><div class="${CODE}"><div class="bg-body"><code data-keyword>code</code></div></div></div></div></div>` +
					`<div data-case="card-in-theme-fill"><div class="text-bg-primary"><div data-bs-theme="dark"><div class="card"><code data-keyword>code</code></div></div></div></div>` +
					`<div data-case="themed-card-in-fill"><div class="text-bg-primary"><div class="card" data-bs-theme="dark"><code data-keyword>code</code></div></div></div>` +
					'</div>',
			)
			teardown.add(() => fixture.remove())
			const host = requireValue(fixture.firstElementChild)
			await sendProtocol('Emulation.setEmulatedMedia', {
				features: [{ name: 'prefers-contrast', value: 'no-preference' }],
			})
			await waitForCondition(
				'the page reads prefers-contrast: no-preference',
				() => matchMedia('(prefers-contrast: no-preference)').matches,
			)
			for (const id of ['scope-in-fill', 'scope-after-none-in-fill']) {
				const cell = requireValue(host.querySelector(`[data-case="${id}"]`))
				expect(
					readStyle(requireValue(cell.querySelector('[data-code]')), 'color'),
					`${name} ${id}`,
				).toBe(readStyle(requireValue(cell.querySelector('[data-text]')), 'color'))
			}
			for (const id of ['none-in-scoped-fill', 'none-after-scope-in-fill']) {
				const code = requireValue(host.querySelector(`[data-case="${id}"] [data-stock]`))
				expect(
					matchesColor(readStyle(code, 'color'), readToken(code, '--bs-code-color')),
					`${name} ${id}`,
				).toBe(true)
			}
			for (const id of ['card-in-scope-fill', 'body-after-none-scope-fill']) {
				const code = requireValue(host.querySelector(`[data-case="${id}"] [data-keyword]`))
				expect(
					matchesColor(
						readStyle(code, 'color'),
						readToken(code, TOKEN_NAMES.veneer.syntax.keyword),
					),
					`${name} ${id}`,
				).toBe(true)
			}
			await sendProtocol('Emulation.setEmulatedMedia', {
				features: [{ name: 'prefers-contrast', value: 'more' }],
			})
			await waitForCondition(
				'the page reads prefers-contrast: more',
				() => matchMedia('(prefers-contrast: more)').matches,
			)
			await waitForAnimations(document.body)
			for (const id of [
				'scope-in-fill',
				'scope-after-none-in-fill',
				'theme-in-fill',
				'other-theme-in-fill',
			]) {
				const cell = requireValue(host.querySelector(`[data-case="${id}"]`))
				expect(
					readStyle(requireValue(cell.querySelector('[data-code]')), 'color'),
					`${name} more ${id}`,
				).toBe(readStyle(requireValue(cell.querySelector('[data-text]')), 'color'))
			}
			for (const id of ['none-in-scoped-fill', 'none-after-scope-in-fill', 'none-in-theme-fill']) {
				const code = requireValue(host.querySelector(`[data-case="${id}"] [data-stock]`))
				expect(
					matchesColor(readStyle(code, 'color'), readToken(code, '--bs-code-color')),
					`${name} more ${id}`,
				).toBe(true)
			}
			for (const id of [
				'card-in-scope-fill',
				'body-after-none-scope-fill',
				'card-in-theme-fill',
				'themed-card-in-fill',
			]) {
				const code = requireValue(host.querySelector(`[data-case="${id}"] [data-keyword]`))
				expect(
					matchesColor(
						readStyle(code, 'color'),
						readToken(code, TOKEN_NAMES.veneer.syntax.keyword),
					),
					`${name} more ${id}`,
				).toBe(true)
			}
		},
	)

	it.each(PACK_LOOKS)(
		'keeps keyword ink on translucent and transparent bg utilities under contrast-code and prefers-contrast: more, and inherits text ink on stronger fills, in $name',
		async ({ name, mode, pack }) => {
			teardown.add(async () => {
				await sendProtocol('Emulation.setEmulatedMedia', { features: [] })
			})
			for (const text of [bootstrap, styles, defaultPack, themes, highcontrast]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const pair = '<span data-text>Text</span><code data-code>code</code>'
			const faint = [
				['warning-10', 'bg-warning bg-opacity-10 text-warning'],
				['text-warning-10', 'text-bg-warning bg-opacity-10 text-warning'],
				['primary-10', 'bg-primary bg-opacity-10 text-primary'],
				['primary-25', 'bg-primary bg-opacity-25 text-primary'],
				['primary-transparent', 'bg-primary bg-transparent text-primary'],
				['dark-10', 'bg-dark bg-opacity-10 text-body-secondary'],
				['dark-25', 'bg-dark bg-opacity-25 text-body-secondary'],
				['dark-transparent', 'bg-dark bg-transparent text-body-secondary'],
				['black-10', 'bg-black bg-opacity-10 text-body-secondary'],
				['black-25', 'bg-black bg-opacity-25 text-body-secondary'],
				['black-transparent', 'bg-black bg-transparent text-body-secondary'],
				['white-10', 'bg-white bg-opacity-10 text-body-secondary'],
				['white-25', 'bg-white bg-opacity-25 text-body-secondary'],
				['white-transparent', 'bg-white bg-transparent text-body-secondary'],
			] as const
			const solid = [
				['warning-50', 'bg-warning bg-opacity-50 text-black'],
				['primary-75', 'bg-primary bg-opacity-75 text-white'],
				['dark-75', 'bg-dark bg-opacity-75 text-white'],
				['black-75', 'bg-black bg-opacity-75 text-white'],
				['white-75', 'bg-white bg-opacity-75 text-black'],
			] as const
			const content =
				faint
					.map(([id, classes]) => `<div class="${classes}" data-faint="${id}">${pair}</div>`)
					.join('') +
				solid
					.map(([id, classes]) => `<div class="${classes}" data-solid="${id}">${pair}</div>`)
					.join('')
			const fixture = render(
				`<div data-vn-theme="${pack}" data-bs-theme="${mode}" class="bg-body text-body">` +
					`<div class="${CODE}" data-branch="scoped">${content}</div>` +
					`<div data-branch="plain">${content}</div>` +
					'</div>',
			)
			teardown.add(() => fixture.remove())
			const host = requireValue(fixture.firstElementChild)
			const keyword = readToken(host, TOKEN_NAMES.veneer.syntax.keyword)
			for (const [branch, preference] of [
				['scoped', 'no-preference'],
				['plain', 'more'],
			] as const) {
				await sendProtocol('Emulation.setEmulatedMedia', {
					features: [{ name: 'prefers-contrast', value: preference }],
				})
				await waitForCondition(
					`the page reads prefers-contrast: ${preference}`,
					() => matchMedia(`(prefers-contrast: ${preference})`).matches,
				)
				const root = requireValue(host.querySelector(`[data-branch="${branch}"]`))
				for (const [id] of faint) {
					const code = requireValue(root.querySelector(`[data-faint="${id}"] [data-code]`))
					expect(matchesColor(readStyle(code, 'color'), keyword), `${name} ${branch} ${id}`).toBe(
						true,
					)
				}
				const warnCode = requireValue(root.querySelector('[data-faint="warning-10"] [data-code]'))
				expect(
					readContrast(warnCode),
					`${name} ${branch} warning-10 contrast`,
				).toBeGreaterThanOrEqual(4.5)
				for (const [id] of solid) {
					const cell = requireValue(root.querySelector(`[data-solid="${id}"]`))
					expect(
						readStyle(requireValue(cell.querySelector('[data-code]')), 'color'),
						`${name} ${branch} ${id}`,
					).toBe(readStyle(requireValue(cell.querySelector('[data-text]')), 'color'))
				}
			}
		},
	)

	it('keeps a held button of a solid row in the system selection under contrast-field and forced colors', async () => {
		for (const text of [bootstrap, styles, themes]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		await stageMedia({ forced: true })
		const fixture = render(
			`<div class="${FIELD}"><ul class="list-group"><li class="list-group-item active"><button type="button" class="btn btn-body active">Hold</button></li></ul></div><p style="forced-color-adjust: none; color: Highlight">Mark</p>`,
		)
		teardown.add(() => fixture.remove())
		expect(readStyle(requireValue(fixture.querySelector('.btn')), 'border-top-color')).toBe(
			readStyle(requireValue(fixture.querySelector('p')), 'color'),
		)
	})

	it('edges a held neutral button of a solid row in the ink of the row where contrast-field and contrast-disabled stand together', () => {
		for (const text of [bootstrap, styles, themes]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			`<div class="${FIELD} ${DISABLED}"><ul class="list-group"><li class="list-group-item active"><button type="button" class="btn btn-body active">Hold</button></li></ul></div>`,
		)
		teardown.add(() => fixture.remove())
		const button = requireValue(fixture.querySelector('.btn'))
		expect(
			matchesColor(
				readStyle(button, 'border-top-color'),
				readToken(button, '--bs-list-group-active-color'),
			),
		).toBe(true)
	})

	it.each(CONTRAST_LOOKS)(
		'opens no contrast scope on contextual, solid, or transparent list-group rows inside a fill and keeps all five scopes unchanged on rows outside a fill, in $name',
		async (look) => {
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			teardown.add(async () => {
				await sendProtocol('Emulation.setEmulatedMedia', { features: [] })
			})
			const controls =
				'<input type="checkbox" class="form-check-input" aria-label="Ready">' +
				'<input class="form-control" value="Berth" aria-label="Berth">' +
				'<button type="button" class="btn btn-outline-secondary">Aa</button>' +
				'<button type="button" class="btn btn-primary" disabled>Save</button>' +
				'<div class="progress"><div class="progress-bar w-50">50%</div></div>'
			const scopes = [CHECK, FIELD, OUTLINE, DISABLED, PROGRESS].join(' ')
			const rows = [
				['plain', '<li class="list-group-item" data-row="plain">%c%</li>', true],
				[
					'contextual',
					'<li class="list-group-item list-group-item-danger" data-row="contextual">%c%</li>',
					false,
				],
				[
					'solid-active',
					'<li class="list-group-item active" data-row="solid-active">%c%</li>',
					false,
				],
				[
					'solid-current',
					'<li class="list-group-item" aria-current="true" data-row="solid-current">%c%</li>',
					false,
				],
				[
					'solid-option',
					'<li class="list-group-item" role="option" aria-selected="true" data-row="solid-option">%c%</li>',
					false,
				],
				[
					'checked-option',
					'<li class="list-group-item" role="option" aria-selected="true" aria-checked="true" data-row="checked-option">%c%</li>',
					false,
				],
				[
					'disabled-option',
					'<li class="list-group-item" role="option" aria-selected="true" aria-disabled="true" data-row="disabled-option">%c%</li>',
					true,
				],
				[
					'transparent',
					'<li class="list-group-item bg-transparent" data-row="transparent">%c%</li>',
					false,
				],
				[
					'translucent',
					'<li class="list-group-item bg-body bg-opacity-10" data-row="translucent">%c%</li>',
					false,
				],
			] as const
			const list = `<ul class="list-group">${rows.map(([, html]) => html).join('')}</ul>`
			const inFill = renderContrastLook(
				look,
				'',
				`<div class="bg-primary" data-branch="plain">${list.replaceAll('%c%', controls)}</div>` +
					`<div class="bg-primary" data-branch="stock"><div class="${NONE}">${list.replaceAll('%c%', controls)}</div></div>` +
					`<div class="bg-primary" data-branch="asked"><div class="${scopes}">${list.replaceAll('%c%', controls)}</div></div>`,
			)
			const outside = renderContrastLook(
				look,
				'',
				`<div data-branch="plain">${list.replaceAll('%c%', controls)}</div>` +
					`<div class="${NONE}" data-branch="stock">${list.replaceAll('%c%', controls)}</div>` +
					`<div class="${scopes}" data-branch="asked">${list.replaceAll('%c%', controls)}</div>`,
			)
			teardown.add(() => inFill.remove())
			teardown.add(() => outside.remove())
			await sendProtocol('Emulation.setEmulatedMedia', {
				features: [{ name: 'prefers-contrast', value: 'no-preference' }],
			})
			await waitForCondition(
				'the page reads prefers-contrast: no-preference',
				() => matchMedia('(prefers-contrast: no-preference)').matches,
			)
			const outsideBase = Object.fromEntries(
				rows.map(([id]) => [
					id,
					Object.fromEntries(
						(['plain', 'stock', 'asked'] as const).map((branch) => [
							branch,
							Array.from(
								requireValue(
									outside.querySelector(`[data-branch="${branch}"] [data-row="${id}"]`),
								).querySelectorAll('.form-check-input, .form-control, .btn, .progress-bar'),
								(part) => PROPERTIES.map((property) => readStyle(part, property)).join(' '),
							),
						]),
					),
				]),
			)
			for (const [id] of rows) {
				expect(outsideBase[id]?.plain, `${look.name} rest outside ${id}`).toStrictEqual(
					outsideBase[id]?.stock,
				)
				expect(outsideBase[id]?.asked, `${look.name} asked outside ${id}`).not.toStrictEqual(
					outsideBase[id]?.stock,
				)
			}
			await sendProtocol('Emulation.setEmulatedMedia', {
				features: [{ name: 'prefers-contrast', value: 'more' }],
			})
			await waitForCondition(
				'the page reads prefers-contrast: more',
				() => matchMedia('(prefers-contrast: more)').matches,
			)
			await waitForAnimations(document.body)
			for (const [id, , opens] of rows) {
				const [plainFill, stockFill, askedFill, morePlain, moreStock] = (
					[
						[inFill, 'plain'],
						[inFill, 'stock'],
						[inFill, 'asked'],
						[outside, 'plain'],
						[outside, 'stock'],
					] as const
				).map(([root, branch]) =>
					Array.from(
						requireValue(
							root.querySelector(`[data-branch="${branch}"] [data-row="${id}"]`),
						).querySelectorAll('.form-check-input, .form-control, .btn, .progress-bar'),
						(part) => PROPERTIES.map((property) => readStyle(part, property)).join(' '),
					),
				)
				expect(plainFill, `${look.name} more in-fill ${id}`).toStrictEqual(
					opens ? askedFill : stockFill,
				)
				expect(morePlain, `${look.name} more outside ${id}`).toStrictEqual(outsideBase[id]?.asked)
				expect(moreStock, `${look.name} more outside none ${id}`).toStrictEqual(
					outsideBase[id]?.stock,
				)
			}
		},
	)
})

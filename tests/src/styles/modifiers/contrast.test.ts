import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import themes from '../../../../dist/src/styles/themes/index.css?raw'
import partial from '../../../../src/styles/modifiers/_contrast.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import {
	adoptSheet,
	matchesColor,
	pressKeys,
	readContrast,
	readStyle,
	readToken,
} from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import {
	BOUNDARY_CONTROLS,
	CONTRAST_LOOKS,
	collectBoundaryBoxes,
	readMarkContrast,
	renderContrastLook,
} from '../../../setupBrowser.js'
import { readAtPlacement, readPlacement, readScopes, scanSheetRules } from '../../../setupStyles.js'

const teardown = createTeardown()
afterEach(() => teardown.destroy())

const CHECK = CLASS_NAMES.veneer.modifiers.contrast.check
const OUTLINE = CLASS_NAMES.veneer.modifiers.contrast.outline
const NONE = CLASS_NAMES.veneer.modifiers.contrast.none
const REST = ['check', 'radio', 'switch']
const KEPT = ['checked', 'mixed', 'invalid', 'valid']
const KEYS = ['secondary', 'primary', 'success', 'danger']
// The group each reading draws from: the scoped fixture's four, then the unscoped control's first.
const ISOLATION_GROUPS = ['scoped', 'subtree', 'own', 'nested', 'scoped', 'rooted']
const PROPERTIES = ['color', 'background-color', 'border-top-color']
// Each state of an outline family button, with the scope's own `%own%` slot for a class on the element.
const OUTLINE_STATES = [
	...KEYS.map(
		(key) =>
			`<button type="button" class="btn btn-outline-${key}%own%" data-state="rest-${key}">Rest</button>`,
	),
	'<button type="button" class="btn btn-outline-primary active%own%" data-state="active">Active</button>',
	'<button type="button" class="btn btn-outline-danger%own%" data-state="disabled" disabled>Off</button>',
	'<input type="checkbox" class="btn-check" checked><label class="btn btn-outline-success%own%" data-state="checked">On</label>',
	'<input type="checkbox" class="btn-check" disabled><label class="btn btn-outline-secondary%own%" data-state="check-disabled">Held</label>',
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
	...['active', 'checked'].flatMap((state) =>
		['background-color', 'border-top-color'].map((property) => `${state}:${property}`),
	),
	...['color', 'border-top-color'].map((property) => `disabled:${property}`),
]
const BOX_LIFTED = ['box-check', 'box-radio', 'box-switch'].map(
	(state) => `${state}:border-top-color`,
)
const ISOLATIONS = [
	{ name: OUTLINE, scopes: OUTLINE, markup: OUTLINE_STATES, lifted: OUTLINE_LIFTED },
	{ name: CHECK, scopes: CHECK, markup: BOX_STATES, lifted: BOX_LIFTED },
	{
		name: `${CHECK} ${OUTLINE}`,
		scopes: `${CHECK} ${OUTLINE}`,
		markup: `${OUTLINE_STATES}${BOX_STATES}`,
		lifted: [...OUTLINE_LIFTED, ...BOX_LIFTED],
	},
]

describe('contrast modifiers', () => {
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
		expect(requireValue(owned).scopes).toEqual([
			`.${OUTLINE}:not(.${NONE}) to .${NONE} in modifiers`,
			`.${CHECK}:not(.${NONE}) to .${NONE} in modifiers`,
		])
		expect(requireValue(planted).scopes).toEqual([
			`.${OUTLINE}:not(.${NONE}) to .${NONE} in bootstrap`,
			`.${CHECK}:not(.${NONE}) to .${NONE} in bootstrap`,
		])
		expect(requireValue(owned).blocks).toEqual([
			{ keyword: '@layer', name: 'modifiers', layer: undefined },
		])
		// Neither scope draws a focus ring, so the partial holds no forced-colors repair.
		expect(requireValue(owned).conditions).toEqual([])
	})

	it.each(CONTRAST_LOOKS)(
		'lifts a success outline button to 4.5:1 on its surface, and a copied one in the success surface, in $name',
		(look) => {
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const fixture = renderContrastLook(
				look,
				CLASS_NAMES.veneer.modifiers.contrast.outline,
				'<button type="button" class="btn btn-outline-success">Approve</button><button type="button" class="btn btn-outline-success" data-vn-copied>Copied</button>',
			)
			teardown.add(() => fixture.remove())
			for (const button of fixture.querySelectorAll('button')) {
				expect(readContrast(button), `${look.name} ${button.textContent}`).toBeGreaterThanOrEqual(
					4.5,
				)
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
})

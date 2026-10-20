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
import { readAtPlacement, readPlacement, scanSheetRules } from '../../../setupStyles.js'

const teardown = createTeardown()
afterEach(() => teardown.destroy())

const CHECK = CLASS_NAMES.veneer.modifiers.contrast.check
const REST = ['check', 'radio', 'switch']
const KEPT = ['checked', 'mixed', 'invalid', 'valid']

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
					scopes: [
						...new Set(readPlacement(adopted.sheet).map(({ selector }) => selector.split(' ')[0])),
					],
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
			`.${CLASS_NAMES.veneer.modifiers.contrast.outline}`,
			`.${CHECK}`,
		])
		expect(requireValue(planted).scopes).toEqual(requireValue(owned).scopes)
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
})

import sheet from '../../../dist/src/styles/index.css?raw'
import { requireValue } from '@orkestrel/test'
import { describe, expect, it } from 'vitest'
import { LAYER_ORDER, LAYER_STATEMENT } from '../../setup.js'
import { adoptSheet, readLayerNames, readPlacement, scanSheetRules } from '../../setupStyles.js'

describe('styles entry', () => {
	it('ships its declared order and writes no foreign layer or Bootstrap declarations', () => {
		const owned = [
			'theme',
			'reset',
			'elements',
			'components',
			'surfaces',
			'composables',
			'modifiers',
			'utilities',
		]
		const adopted = adoptSheet(sheet)
		try {
			expect(requireValue(adopted.sheet.cssRules[0]).cssText).toBe(LAYER_STATEMENT)
			expect(readLayerNames(adopted.sheet).slice(0, LAYER_ORDER.length)).toEqual(LAYER_ORDER)
			expect(
				scanSheetRules(adopted.sheet)
					.filter(({ rule }) => rule instanceof CSSLayerBlockRule)
					.every(({ rule }) => rule instanceof CSSLayerBlockRule && owned.includes(rule.name)),
			).toBe(true)
			expect(
				readPlacement(adopted.sheet).every(
					(entry) => entry.layer !== undefined && owned.includes(entry.layer),
				),
			).toBe(true)
		} finally {
			adopted.release()
		}
	})

	it.todo(
		'proves TOKEN_NAMES.veneer in both directions in the Veneer styles chunk of ROADMAP.md § Sequence',
	)
})

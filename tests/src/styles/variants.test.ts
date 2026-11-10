import upstream from 'bootstrap/dist/css/bootstrap.css?raw'
import sheet from '../../../dist/src/styles/index.css?raw'
import { requireValue } from '@orkestrel/test'
import { adoptSheet } from '@orkestrel/test/browser'
import { describe, expect, it } from 'vitest'
import { THEME_KEYS, flattenRules } from '../../setupStyles.js'

// Each state token beside the property Bootstrap 5.3.8's compile declares on its variant class.
const STATES = Object.freeze([
	['btn', 'hover-bg', '--bs-btn-hover-bg'],
	['btn', 'hover-border', '--bs-btn-hover-border-color'],
	['btn', 'active-bg', '--bs-btn-active-bg'],
	['btn', 'active-border', '--bs-btn-active-border-color'],
	['table', 'hover-bg', '--bs-table-hover-bg'],
	['table', 'active-bg', '--bs-table-active-bg'],
	['table', 'striped-bg', '--bs-table-striped-bg'],
] as const)

describe('variants', () => {
	it("derives every hover, active, and stripe amount from Bootstrap's own compile, beside a planted amount (I-3)", () => {
		const planted = sheet.replace(
			/--vn-btn-primary-hover-bg:\s*[^;]+;/u,
			'--vn-btn-primary-hover-bg: #010203;',
		)
		expect(planted).not.toBe(sheet)
		// Bootstrap declares each amount on its variant class; the styles sheet on its root defaults.
		const readings = [upstream, sheet, planted].map((text, index) => {
			const adopted = adoptSheet(text)
			try {
				const rules = flattenRules(adopted.sheet)
				return THEME_KEYS.flatMap((key) =>
					STATES.map(([kind, state, property]) => {
						const name = index === 0 ? property : `--vn-${kind}-${key}-${state}`
						const selector = index === 0 ? `.${kind}-${key}` : ':where(:root)'
						const rule = requireValue(rules.find((entry) => entry.selector === selector))
						const value = rule.declarations.find((entry) => entry.property === name)?.value
						return `${kind}-${key} ${state} ${value?.trim() ?? ''}`
					}),
				)
			} finally {
				adopted.release()
			}
		})
		const stock = requireValue(readings[0])
		expect(stock).toHaveLength(THEME_KEYS.length * STATES.length)
		expect(stock.every((reading) => /^\S+ \S+ #[\da-f]{6}$/u.test(reading))).toBe(true)
		expect(stock).toContain('btn-primary hover-bg #0b5ed7')
		expect(stock).toContain('table-primary striped-bg #c5d7f2')
		expect(readings[1]).toEqual(stock)
		expect(requireValue(readings[2]).filter((reading, index) => reading !== stock[index])).toEqual([
			'btn-primary hover-bg #010203',
		])
	})
})

import type { SheetOccurrence, SheetPlacement } from '../../setupStyles.js'
import sheet from '../../../dist/src/tailwindcss/index.css?raw'
import lifted from '../../../dist/src/bootstrap/index.css?raw'
import guide from '../../../guides/veneer.md?raw'
import tailwind from 'tailwindcss/index.css?raw'
import theme from 'tailwindcss/theme.css?raw'
import preflight from 'tailwindcss/preflight.css?raw'
import utilities from 'tailwindcss/utilities.css?raw'
import comparison from '../../fixtures/tailwindcss/comparison.json'
import { requireValue } from '@orkestrel/test'
import { compile } from 'tailwindcss'
import { describe, expect, it } from 'vitest'
import { CLASS_NAMES } from '../../../src/core/constants.js'
import { collectLeaves, LAYER_ORDER, LAYER_STATEMENT, readCuration } from '../../setup.js'
import {
	adoptSheet,
	collectSheetClasses,
	createPreflightFrame,
	readLayerNames,
	readLonghands,
	readPlacement,
	readSequences,
	restrictSelector,
	scanSheetRules,
} from '../../setupStyles.js'

describe('tailwindcss entry', () => {
	it('ships its declared order with reset and bootstrap ownership and unlayered importance', () => {
		const owned = ['reset', 'bootstrap']
		const adopted = adoptSheet(sheet)
		try {
			expect(requireValue(adopted.sheet.cssRules[0]).cssText).toBe(LAYER_STATEMENT)
			expect(readLayerNames(adopted.sheet).slice(0, LAYER_ORDER.length)).toEqual(LAYER_ORDER)
			const placement = readPlacement(adopted.sheet)
			expect(placement.some((entry) => entry.important)).toBe(true)
			expect(
				placement.every((entry) =>
					entry.important
						? !entry.layered
						: entry.layer !== undefined && owned.includes(entry.layer),
				),
			).toBe(true)
			expect(
				new Set(
					scanSheetRules(adopted.sheet).flatMap(({ rule }) =>
						rule instanceof CSSLayerBlockRule ? [rule.name] : [],
					),
				),
			).toEqual(new Set(owned))
		} finally {
			adopted.release()
		}
		expect(/--bs-[\w-]+\s*:/u.test(sheet)).toBe(true)
	})
	it('declares every lifted class name except the 192 withheld names', () => {
		const utilityNames = new Set(
			collectLeaves(CLASS_NAMES.bootstrap.utilities).map(([, name]) => name),
		)
		const shared = comparison.shared.filter((name) => utilityNames.has(name))
		expect(shared).toHaveLength(192)
		const adopted = adoptSheet(sheet)
		const original = adoptSheet(lifted)
		try {
			const expected = collectSheetClasses(original.sheet).filter((name) => !shared.includes(name))
			expect(collectSheetClasses(adopted.sheet)).toEqual(expected)
			adopted.sheet.insertRule(
				'.mt-3 { margin-top: 1rem !important }',
				adopted.sheet.cssRules.length,
			)
			expect(collectSheetClasses(adopted.sheet)).not.toEqual(expected)
			expect(collectSheetClasses(adopted.sheet)).toContain('mt-3')
		} finally {
			adopted.release()
			original.release()
		}
	})
	it('excludes every Bootstrap name except the shared utilities and exposes no source rule in CSSOM', () => {
		const utilityNames = new Set(
			collectLeaves(CLASS_NAMES.bootstrap.utilities).map(([, name]) => name),
		)
		const shared = comparison.shared.filter((name) => utilityNames.has(name))
		const statements = [...sheet.matchAll(/@source not inline\("([^"]+)"\);/gu)]
		expect(statements).toHaveLength(1)
		const names = requireValue(requireValue(statements[0])[1]).split(' ')
		const expected = collectLeaves(CLASS_NAMES.bootstrap)
			.map(([, name]) => name)
			.filter((name) => !shared.includes(name))
			.sort()
		expect(names).toHaveLength(1833)
		expect(names).toEqual(expected)
		expect(names.slice(1)).not.toEqual(expected)
		expect([...names, 'mt-3'].sort()).not.toEqual(expected)
		const adopted = adoptSheet(sheet)
		try {
			expect(
				scanSheetRules(adopted.sheet).filter(({ rule }) => rule.cssText.startsWith('@source')),
			).toEqual([])
		} finally {
			adopted.release()
		}
	})
	it('derives the tuned sequences by withholding, moving, copying, restoring, and nothing else', () => {
		const rows = readCuration(guide)
		const curated = rows.filter((row) => row.form === 'reboot').map((row) => row.selector)
		const utilityNames = new Set(
			collectLeaves(CLASS_NAMES.bootstrap.utilities).map(([, name]) => name),
		)
		const shared = comparison.shared.filter((name) => utilityNames.has(name))
		const original = adoptSheet(lifted)
		const adopted = adoptSheet(sheet)
		try {
			const sequences = readSequences(original.sheet)
			const placement = readPlacement(original.sheet)
			const normal = placement.filter((entry) => !entry.important)
			const start = sequences.normal.findIndex((entry) => entry.selector === '*, ::before, ::after')
			const end = sequences.normal.findIndex((entry) => entry.selector === '.lead')
			expect(start).toBeGreaterThan(0)
			expect(end).toBeGreaterThan(start)
			const expected: SheetOccurrence[] = []
			const locations: SheetPlacement[] = []
			let originals = 0
			let copies = 0
			for (let index = 0; index < sequences.normal.length;) {
				const first = requireValue(sequences.normal[index])
				const next = sequences.normal.findIndex(
					(entry, position) =>
						position > index &&
						(entry.selector !== first.selector || entry.context !== first.context),
				)
				const boundary = next < 0 ? sequences.normal.length : next
				const chunk = sequences.normal.slice(index, boundary)
				const sites = normal.slice(index, boundary)
				if (!shared.some((name) => first.selector === `.${name}`)) {
					expected.push(...chunk)
					const reboot = index >= start && index < end
					locations.push(...sites.map((entry) => (reboot ? { ...entry, layer: 'reset' } : entry)))
					if (reboot) {
						originals += 1
						const copy = restrictSelector(first.selector, curated)
						if (copy !== undefined) {
							const normalized = new CSSStyleSheet()
							normalized.replaceSync(`${copy} { color: inherit }`)
							const selector = requireValue(readSequences(normalized).normal[0]).selector
							expected.push(...chunk.map((entry) => ({ ...entry, selector })))
							locations.push(...sites.map((entry) => ({ ...entry, selector })))
							copies += 1
						}
					}
				}
				if (boundary === end) {
					for (const row of rows.filter((entry) => entry.form === 'restore')) {
						for (const property of row.longhands) {
							expected.push({ selector: row.selector, context: '', property, value: 'revert' })
							locations.push({
								selector: row.selector,
								property,
								layer: 'bootstrap',
								layered: true,
								important: false,
							})
						}
					}
				}
				index = boundary
			}
			expect(originals).toBe(73)
			expect(copies).toBe(72)
			const important = sequences.important.filter(
				(entry) =>
					entry.selector !== '[hidden]' && !shared.some((name) => entry.selector === `.${name}`),
			)
			expect(readSequences(adopted.sheet)).toEqual({ normal: expected, important })
			expect(readPlacement(adopted.sheet).filter((entry) => !entry.important)).toEqual(locations)
			expect(readPlacement(adopted.sheet).filter((entry) => entry.important)).toEqual(
				placement.filter(
					(entry) =>
						entry.important &&
						entry.selector !== '[hidden]' &&
						!shared.some((name) => entry.selector === `.${name}`),
				),
			)
			for (const changed of [
				sheet + '\n@layer bootstrap { .planted-rule { opacity: .5 } }',
				sheet + '\n.mt-3 { margin-top: 1rem !important }',
				sheet.replace(':where(.modal-title,', ':where('),
			]) {
				expect(changed).not.toBe(sheet)
				const control = adoptSheet(changed)
				try {
					expect(readSequences(control.sheet)).not.toEqual({ normal: expected, important })
				} finally {
					control.release()
				}
			}
		} finally {
			original.release()
			adopted.release()
		}
	})
	it('pins every curation witness against the lifted sheet and rejects each removed repair', async () => {
		const compiled = await compile(`${LAYER_STATEMENT}\n@import 'tailwindcss';\n${sheet}`, {
			async loadStylesheet(id) {
				const sources: Readonly<Record<string, string>> = {
					tailwindcss: tailwind,
					'./theme.css': theme,
					'./preflight.css': preflight,
					'./utilities.css': utilities,
				}
				return { path: id, base: '', content: requireValue(sources[id]) }
			},
		})
		const recipe = compiled.build(['mt-3', 'px-8'])
		expect(recipe).not.toContain('@source')
		expect(recipe).toContain('.mt-3')
		for (const row of readCuration(guide)) {
			const readings = [lifted, recipe, recipe].map((text, index) => {
				const frame = createPreflightFrame(text)
				try {
					if (index === 2) {
						const active = requireValue(frame.document.adoptedStyleSheets[0])
						const host = requireValue(frame.document.defaultView)
						const pending = Array.from(active.cssRules)
						while (pending.length > 0) {
							const rule = requireValue(pending.pop())
							if (rule instanceof host.CSSStyleRule) {
								if (row.form === 'reboot' && rule.selectorText.includes(':where(')) {
									rule.selectorText = rule.selectorText
										.replaceAll(
											new RegExp(`([,(]\\s*)\\.${row.selector}(?=\\s*[,\\)])[,]?\\s*`, 'gu'),
											'$1',
										)
										.replaceAll(', )', ')')
								} else if (row.form === 'restore' && rule.selectorText === row.selector)
									rule.selectorText = ':not(*)'
							}
							if (rule instanceof host.CSSGroupingRule) pending.push(...Array.from(rule.cssRules))
						}
					}
					frame.document.body.innerHTML = row.witness
					const selector = row.form === 'reboot' ? `.${row.selector}` : row.selector
					const element = requireValue(frame.document.querySelector(selector))
					const values = readLonghands(element)
					return row.longhands.map((property) => requireValue(values.get(property)))
				} finally {
					frame.release()
				}
			})
			expect(readings[1], `${row.form} ${row.selector}`).toEqual(readings[0])
			expect(readings[2], `removed ${row.form} ${row.selector}`).not.toEqual(readings[0])
		}
	})
})

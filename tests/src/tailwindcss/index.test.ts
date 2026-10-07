import type { SheetOccurrence, SheetPlacement } from '../../setupStyles.js'
import type { SelectorCopy } from '../../types.js'
import sheet from '../../../dist/src/tailwindcss/index.css?raw'
import lifted from '../../../dist/src/bootstrap/index.css?raw'
import guide from '../../../guides/veneer.md?raw'
import tailwind from 'tailwindcss/index.css?raw'
import theme from 'tailwindcss/theme.css?raw'
import preflight from 'tailwindcss/preflight.css?raw'
import utilities from 'tailwindcss/utilities.css?raw'
import comparison from '../../fixtures/tailwindcss/comparison.json'
import tokenRecord from '../../fixtures/tailwindcss/tokens.json'
import recipeRecord from '../../fixtures/tailwindcss/recipe.json'
import { requireValue } from '@orkestrel/test'
import { compile } from 'tailwindcss'
import { describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { render, readStyle } from '@orkestrel/test/browser'
import { CLASS_NAMES } from '../../../src/core/constants.js'
import {
	collectLeaves,
	collectSelectorClasses,
	LAYER_ORDER,
	LAYER_STATEMENT,
	readCuration,
	TOKEN_PAIRINGS,
	TOKEN_EXEMPTIONS,
	computePairingFloor,
	readTokenRecord,
	RELATION_WIDTHS,
} from '../../setup.js'
import {
	adoptSheet,
	collectSheetClasses,
	createPreflightFrame,
	readLayerNames,
	readKeyframes,
	readLonghands,
	readPlacement,
	readSequences,
	readSpecificities,
	restrictSelector,
	scopeSelector,
	scanSheetRules,
	readTokenContrasts,
	substituteTokens,
	mapTokenSheet,
	readClassLonghands,
	INHERITED_LONGHANDS,
	PHYSICAL_LONGHANDS,
} from '../../setupStyles.js'

describe('tailwindcss entry', () => {
	it('restores lone-class link helpers under the recipe compile', () => {
		const frame = createPreflightFrame(recipeRecord.recipe)
		try {
			frame.document.body.innerHTML =
				'<a class="link-offset-2" href="#archive">Archive offset</a><a class="link-opacity-10" href="#archive">Archive opacity</a><a class="link-underline-danger" href="#archive">Archive danger</a>'
			const offset = readLonghands(requireValue(frame.document.querySelector('.link-offset-2')))
			expect(offset.get('text-decoration-line')).toBe('underline')
			expect(
				readStyle(
					requireValue(frame.document.querySelector('.link-offset-2')),
					'text-underline-offset',
				),
			).toBe('4px')
			expect(
				readLonghands(requireValue(frame.document.querySelector('.link-opacity-10'))).get('color'),
			).toBe('rgba(21, 93, 252, 0.1)')
			expect(
				readLonghands(requireValue(frame.document.querySelector('.link-underline-danger'))).get(
					'text-decoration-color',
				),
			).toBe('rgb(231, 0, 11)')
		} finally {
			frame.release()
		}
	})
	it('restores attribute-sized boxes for all object-fit names and leaves a bare image on preflight', async () => {
		const names = ['', 'sm-', 'md-', 'lg-', 'xl-', 'xxl-'].flatMap((infix) =>
			['contain', 'cover', 'fill', 'none', 'scale'].map((fit) => ({
				name: `object-fit-${infix}${fit}`,
				fit: fit === 'scale' ? 'scale-down' : fit,
			})),
		)
		expect(names).toHaveLength(30)
		const frame = createPreflightFrame(recipeRecord.recipe)
		const host = requireValue(frame.document.defaultView?.frameElement)
		if (!(host instanceof HTMLIFrameElement)) throw new Error('Missing specimen frame')
		host.style.width = '1600px'
		try {
			for (const { name, fit } of [...names, { name: '', fit: 'fill' }]) {
				const element = frame.document.createElement('img')
				element.src =
					"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='80'%3E%3Crect width='160' height='80' fill='blue'/%3E%3C/svg%3E"
				element.width = 64
				element.height = 64
				element.className = name
				frame.document.body.append(element)
				await element.decode()
				const box = element.getBoundingClientRect()
				const values = readLonghands(element)
				expect([box.width, box.height]).toEqual([64, name ? 64 : 32])
				expect(values.get('object-fit')).toBe(fit)
				expect(values.get('display')).toBe(name ? 'inline' : 'block')
				expect(values.get('max-width')).toBe(name ? 'none' : '100%')
			}
		} finally {
			frame.release()
		}
	})
	it('places the object-fit restoration in base with exactly its names and longhands', () => {
		const css = new CSSStyleSheet()
		css.replaceSync(sheet)
		const names = ['', 'sm-', 'md-', 'lg-', 'xl-', 'xxl-'].flatMap((infix) =>
			['contain', 'cover', 'fill', 'none', 'scale'].map((fit) => `.object-fit-${infix}${fit}`),
		)
		const selector = `:is(img, video):is(${names.join(', ')})`
		const rows = readPlacement(css).filter((entry) => entry.layer === 'base')
		expect(rows).toEqual(
			['display', 'max-width', 'height'].map((property) => ({
				selector,
				property,
				layer: 'base',
				layered: true,
				important: false,
			})),
		)
		expect(readSequences(css).normal.filter((entry) => entry.selector === selector)).toEqual(
			['display', 'max-width', 'height'].map((property) => ({
				selector,
				context: '',
				property,
				value: 'revert-layer',
			})),
		)
	})
	it('keeps the whole link block and Bootstrap percentages under the recipe', async () => {
		const compiler = await compile(`${LAYER_STATEMENT}\n@import 'tailwindcss';\n${sheet}`, {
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
		const recipe = compiler.build(['no-underline', 'w-full', 'w-100', 'top-50', 'start-100'])
		for (const [mode, color, hover] of [
			['light', 'rgb(21, 93, 252)', 'rgb(17, 74, 202)'],
			['dark', 'rgb(142, 197, 255)', 'rgb(165, 209, 255)'],
		]) {
			const adopted = adoptSheet(recipe)
			const fixture = render(
				`<div data-bs-theme="${mode}"><a href="#bare">Bare AS5 link</a><a class="pe-auto">Classed anchor</a><a data-placeholder>Placeholder anchor</a><a class="no-underline" href="#utility">Utility link</a><nav class="nav"><a class="nav-link" href="#nav">Navigation link</a></nav><a class="btn btn-primary" href="#button">Button link</a></div>`,
			)
			try {
				await page.getByRole('link', { name: 'Button link', exact: true }).hover()
				const bare = requireValue(fixture.querySelector('a[href="#bare"]'))
				const placeholder = requireValue(fixture.querySelector('a[data-placeholder]'))
				expect(readStyle(bare, 'text-decoration-line')).toBe('underline')
				expect(readStyle(bare, 'color')).toBe(color)
				expect(readStyle(requireValue(fixture.querySelector('.pe-auto')), 'color')).toBe(color)
				expect(
					readStyle(requireValue(fixture.querySelector('.pe-auto')), 'text-decoration-line'),
				).toBe('underline')
				expect(readStyle(requireValue(fixture.querySelector('.nav-link')), 'color')).toBe(color)
				expect(readStyle(placeholder, 'color')).toBe(
					readStyle(requireValue(placeholder.parentElement), 'color'),
				)
				expect(readStyle(placeholder, 'text-decoration-line')).toBe('none')
				for (const selector of ['.no-underline', '.nav-link', '.btn'])
					expect(
						readStyle(requireValue(fixture.querySelector(selector)), 'text-decoration-line'),
					).toBe('none')
				expect(readStyle(requireValue(fixture.querySelector('.btn')), 'color')).toBe(
					'rgb(255, 255, 255)',
				)
				await page.getByRole('link', { name: 'Bare AS5 link', exact: true }).hover()
				expect(readStyle(bare, 'color')).toBe(hover)
				console.info(
					'Link form',
					JSON.stringify({
						mode,
						color,
						hover,
						placeholder: readStyle(placeholder, 'color'),
						decoration: 'underline',
						utility: 'none',
						nav: 'none',
						button: 'none',
					}),
				)
				const rules = scanSheetRules(adopted.sheet).filter(
					({ rule }) => rule instanceof CSSStyleRule,
				)
				const links = rules.filter(
					({ rule, layer }) =>
						layer === 'bootstrap' &&
						rule instanceof CSSStyleRule &&
						!rule.selectorText.includes(':where(') &&
						/^a(?:$|:)/u.test(rule.selectorText),
				)
				expect(links).toHaveLength(3)
				const component = rules.findIndex(
					({ rule }) => rule instanceof CSSStyleRule && rule.selectorText === '.lead',
				)
				for (const link of links) expect(rules.indexOf(link)).toBeLessThan(component)
				const undo = links.find(
					({ rule }) => rule instanceof CSSStyleRule && rule.selectorText.includes(':not([href])'),
				)
				if (!(undo?.rule instanceof CSSStyleRule)) throw new Error('Missing placeholder undo rule')
				expect(undo.rule.style.color).toBe('inherit')
				expect(undo.rule.style.textDecoration).toBe('none')
				for (const { rule } of links) {
					if (rule instanceof CSSStyleRule) rule.selectorText = ':not(*)'
				}
				expect(readStyle(bare, 'text-decoration-line')).toBe('none')
				expect(readStyle(bare, 'color')).not.toBe(hover)
			} finally {
				fixture.remove()
				adopted.release()
			}
		}
		const percentages = readClassLonghands(
			['w-100', 'top-50', 'start-100', 'w-full'],
			[640],
			[recipe],
		)
		expect(
			percentages.map((row, index) =>
				row.values.get(['width', 'top', 'inset-inline-start', 'width'][index] ?? ''),
			),
		).toEqual(['640px', '50%', '100%', '640px'])
		const foreign = readClassLonghands(
			['w-100', 'top-50', 'start-100'],
			[640],
			[recipeRecord.unexcluded],
		)
		expect(
			foreign.map((row, index) =>
				row.values.get(['width', 'top', 'inset-inline-start'][index] ?? ''),
			),
		).toEqual(['400px', '200px', '400px'])
		console.info(
			'Percentage form',
			JSON.stringify({
				recipe: ['640px', '50%', '100%', '640px'],
				tailwind: ['400px', '200px', '400px'],
			}),
		)
	})
	it('derives supplied longhands from every shared utility and rejects missing, extra, and newly dropped declarations', () => {
		const utilityNames = new Set(
			collectLeaves(CLASS_NAMES.bootstrap.utilities).map(([, name]) => name),
		)
		const shared = comparison.shared.filter((name) => utilityNames.has(name))
		const withheld = shared.filter(
			(name) => !/^(?:[wh]-(?:25|50|75|100)|(?:top|bottom|start|end)-(?:50|100))$/u.test(name),
		)
		expect(shared).toHaveLength(192)
		expect(withheld).toHaveLength(176)
		const outcomes = [
			{ bootstrap: lifted, supplied: sheet },
			{ bootstrap: lifted, supplied: sheet.replace(/\.border \{[^}]+\}/u, '') },
			{ bootstrap: lifted, supplied: sheet + '\n@layer bootstrap { .mt-3 { color: red } }' },
			{ bootstrap: lifted + '\n.text-center { color: rgb(1, 2, 3) }', supplied: sheet },
			{
				bootstrap: lifted + '\n.text-center { color: rgb(1, 2, 3) }',
				supplied: sheet + '\n@layer bootstrap { .text-center { color: rgb(1, 2, 3) } }',
			},
		].map(({ bootstrap, supplied }, index) => {
			const original = new CSSStyleSheet()
			original.replaceSync(bootstrap)
			const foreignSheet = new CSSStyleSheet()
			foreignSheet.replaceSync(recipeRecord.unexcluded)
			const tuned = new CSSStyleSheet()
			tuned.replaceSync(supplied)
			const declarations = [original, foreignSheet, tuned].map((css, position) =>
				scanSheetRules(css).flatMap(({ rule, layer, context }) =>
					rule instanceof CSSStyleRule &&
					(position < 2 ? shared : withheld).some((name) => rule.selectorText === `.${name}`)
						? [{ rule, layer, context }]
						: [],
				),
			)
			const frame = createPreflightFrame(
				mapTokenSheet(lifted, readTokenRecord(tokenRecord), 'band'),
			)
			try {
				const initial = frame.document.createElement('div')
				initial.style.cssText =
					'all: initial !important; direction: ltr; writing-mode: horizontal-tb'
				frame.document.body.append(initial)
				const defaults = readLonghands(initial)
				const expected: string[] = []
				const drops: Array<{
					readonly name: string
					readonly property: string
					readonly reason: string
					readonly value: string | undefined
					readonly initial: string | undefined
				}> = []
				for (const name of shared) {
					const rules = requireValue(declarations[0]).filter(
						({ rule }) => rule.selectorText === `.${name}`,
					)
					const foreign = new Set(
						requireValue(declarations[1])
							.filter(({ rule }) => rule.selectorText === `.${name}`)
							.flatMap(({ rule }) => Array.from(rule.style)),
					)
					const element = frame.document.createElement('div')
					element.style.cssText =
						'all: initial; direction: ltr; writing-mode: horizontal-tb;' +
						rules.map(({ rule }) => rule.style.cssText).join(';')
					frame.document.body.append(element)
					const values = readLonghands(element)
					for (const property of new Set(rules.flatMap(({ rule }) => Array.from(rule.style)))) {
						if (foreign.has(property) || property.startsWith('--')) continue
						const logical = [...foreign].some(
							(declared) => PHYSICAL_LONGHANDS[declared] === property,
						)
						const reason = logical
							? 'logical equivalent'
							: !INHERITED_LONGHANDS.has(property) &&
								  defaults.has(property) &&
								  values.get(property) === defaults.get(property)
								? 'non-inherited initial value'
								: 'supplied'
						drops.push({
							name,
							property,
							reason,
							value: values.get(property),
							initial: defaults.get(property),
						})
						if (reason === 'supplied' && withheld.includes(name))
							expected.push(`${name} ${property}`)
					}
					element.remove()
				}
				const actual = requireValue(declarations[2]).flatMap(({ rule, layer, context }) => {
					expect(layer).toBe('bootstrap')
					expect(context).toBe('')
					return Array.from(rule.style, (property) => {
						expect(rule.style.getPropertyPriority(property)).toBe('')
						return `${rule.selectorText.slice(1)} ${property}`
					})
				})
				const remaining = drops.filter(({ name }) => withheld.includes(name))
				if (index === 0) {
					console.info('Supplement derivation', JSON.stringify(remaining))
					console.info(
						'Supplement counts',
						JSON.stringify(
							[drops, remaining].map((population, populationIndex) => ({
								withheld: populationIndex === 0 ? shared.length : withheld.length,
								dropped: population.length,
								names: new Set(population.map(({ name }) => name)).size,
								equivalent: population.filter(({ reason }) => reason === 'logical equivalent')
									.length,
								initial: population.filter(({ reason }) => reason === 'non-inherited initial value')
									.length,
								supplied: population.filter(({ reason }) => reason === 'supplied').length,
								exclusions: 1833,
							})),
						),
					)
				}
				return { expected: expected.sort(), actual: actual.sort(), drops: remaining }
			} finally {
				frame.release()
			}
		})
		expect(new Set(requireValue(outcomes[0]).drops.map(({ name }) => name)).size).toBe(58)
		for (const index of [0, 4]) expect(outcomes[index]?.actual).toEqual(outcomes[index]?.expected)
		for (const index of [1, 2, 3])
			expect(outcomes[index]?.actual).not.toEqual(outcomes[index]?.expected)
	})
	it('supplies mapped border colors and inherited whitespace while Tailwind utilities keep priority', async () => {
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
		const recipe = compiled.build([
			'border',
			'border-0',
			'border-red-500',
			'text-nowrap',
			'text-wrap',
			'whitespace-pre',
		])
		const mapped = mapTokenSheet(lifted, readTokenRecord(tokenRecord), 'band')
		for (const mode of ['light', 'dark']) {
			const readings = [
				recipe,
				mapped,
				lifted,
				recipe + '\n@layer utilities { .border { border-color: rgb(1, 2, 3) } }',
			].map((css) => {
				const frame = createPreflightFrame(css)
				try {
					frame.document.documentElement.setAttribute('data-bs-theme', mode)
					frame.document.body.style.setProperty('white-space-collapse', 'preserve')
					return [
						'border',
						'border border-red-500',
						'border border-primary',
						'border-0',
						'text-nowrap',
						'text-wrap',
						'text-wrap whitespace-pre',
					].map((name) => {
						const element = frame.document.createElement('div')
						element.className = name
						frame.document.body.append(element)
						const values = readLonghands(element)
						const sides = ['top', 'right', 'bottom', 'left'].map((side) => ({
							width: values.get(`border-${side}-width`),
							style: values.get(`border-${side}-style`),
							color: values.get(`border-${side}-color`),
						}))
						const collapse = values.get('white-space-collapse')
						return { name, sides, collapse }
					})
				} finally {
					frame.release()
				}
			})
			const actual = requireValue(readings[0])
			const baseline = requireValue(readings[1])
			const bootstrap = requireValue(readings[2])
			const override = requireValue(readings[3])
			console.info('Supplement behavior', JSON.stringify({ mode, readings }))
			for (const side of requireValue(actual[0]).sides) {
				expect(side.width).toBe('1px')
				expect(side.style).toBe('solid')
				expect(side.color).toBe(baseline[0]?.sides[0]?.color)
			}
			for (const side of requireValue(actual[1]).sides)
				expect(side.color).toBe('oklch(0.637 0.237 25.331)')
			for (const side of requireValue(actual[2]).sides)
				expect(side.color).toBe(baseline[2]?.sides[0]?.color)
			for (const side of requireValue(actual[3]).sides) expect(side.width).toBe('0px')
			for (const side of requireValue(override[0]).sides) expect(side.color).toBe('rgb(1, 2, 3)')
			for (const index of [4, 5]) expect(actual[index]?.collapse).toBe('collapse')
			expect(actual[6]?.collapse).toBe('preserve')
			for (const side of requireValue(bootstrap[0]).sides)
				expect(side).toEqual({
					width: '1px',
					style: 'solid',
					color: mode === 'light' ? 'rgb(222, 226, 230)' : 'rgb(73, 80, 87)',
				})
		}
	})
	it('differs from Bootstrap alone by the token table and nothing else', () => {
		const utilityNames = new Set(
			collectLeaves(CLASS_NAMES.bootstrap.utilities).map(([, name]) => name),
		)
		const names = comparison.shared.filter((name) => !utilityNames.has(name))
		expect(names).toHaveLength(17)
		const record = readTokenRecord(tokenRecord)
		const readings = (
			[
				[sheet, names, RELATION_WIDTHS],
				[sheet + '\n.container { padding-top: 13px }', ['container'], [640]],
			] as const
		).map(([css, selected, widths]) => {
			const baseline = readClassLonghands(selected, widths, [lifted])
			const actual = readClassLonghands(selected, widths, [css])
			const colors = readClassLonghands(selected, widths, [mapTokenSheet(lifted, record, 'color')])
			const scales = readClassLonghands(selected, widths, [mapTokenSheet(lifted, record, 'scale')])
			const bands = readClassLonghands(selected, widths, [mapTokenSheet(lifted, record, 'band')])
			const departures = actual.flatMap((row, index) =>
				[...row.values].flatMap(([property, value]) => {
					const before = requireValue(baseline[index]).values.get(property)
					if (before === value) return []
					const category =
						colors[index]?.values.get(property) === value
							? 'color'
							: scales[index]?.values.get(property) === value
								? 'scale'
								: bands[index]?.values.get(property) === value
									? 'band'
									: 'unclassified'
					return [{ name: row.name, width: row.width, property, before, value, category }]
				}),
			)
			console.info('Token relation departures', JSON.stringify(departures))
			return departures
		})
		const shipped = requireValue(readings[0])
		expect(shipped.filter((row) => row.category === 'unclassified')).toEqual([])
		expect(shipped).toHaveLength(5661)
		expect(
			requireValue(readings[1]).filter(
				(row) =>
					row.category === 'unclassified' &&
					row.name === 'container' &&
					row.property === 'padding-top',
			),
		).toEqual([
			{
				name: 'container',
				width: 640,
				property: 'padding-top',
				before: '0px',
				value: '13px',
				category: 'unclassified',
			},
		])
		const identity = {
			...record,
			palette: record.palette.map((row) => ({ ...row, light: row.lifted })),
			scale: [],
		}
		const original = readClassLonghands(
			['btn btn-primary'],
			[640],
			[mapTokenSheet(lifted, identity, 'band')],
		)
		const button = readClassLonghands(['btn btn-primary'], [640], [sheet])
		expect(original[0]?.values.get('background-color')).not.toBe(
			button[0]?.values.get('background-color'),
		)
	}, 60000)
	it('keeps every union text pairing at its floor and every adjacent surface distinct', () => {
		expect(TOKEN_PAIRINGS).toHaveLength(223)
		expect(TOKEN_PAIRINGS.filter((row) => row.group === 'prior')).toHaveLength(142)
		expect(TOKEN_PAIRINGS.slice(1)).not.toHaveLength(223)
		const baseline = readTokenContrasts(lifted, TOKEN_PAIRINGS)
		const readings = readTokenContrasts(sheet, TOKEN_PAIRINGS)
		const records = readings.map((row, index) => {
			const pairing = requireValue(TOKEN_PAIRINGS[index])
			const bootstrap = requireValue(baseline[index]).ratio
			const inherited = TOKEN_EXEMPTIONS.includes(row.id)
			return {
				...row,
				bootstrap,
				group: pairing.group,
				inherited,
				floor: computePairingFloor(pairing.group, bootstrap),
			}
		})
		console.info('Token contrast readings', JSON.stringify(records))
		expect(records.filter((row) => !row.inherited && row.ratio + 1e-9 < row.floor)).toEqual([])
		for (const [css, id, expected] of [
			[sheet.replaceAll('#155dfc', '#2b7fff'), 'btn-primary@blue', 3.76],
			[
				sheet.replaceAll('--bs-secondary-bg-subtle: #101828', '--bs-secondary-bg-subtle: #030712'),
				'secondary-bg-subtle-page-dark',
				1,
			],
		] as const) {
			expect(css).not.toBe(sheet)
			const pairing = requireValue(TOKEN_PAIRINGS.find((row) => row.id === id))
			const control = requireValue(readTokenContrasts(css, [pairing])[0])
			expect(control.ratio).toBeCloseTo(expected, 2)
			expect(control.ratio).toBeLessThan(requireValue(records.find((row) => row.id === id)).floor)
		}
	})
	it("keeps the RFS cap at 1200px and aligns every grid condition to Tailwind's breakpoints", () => {
		const adopted = adoptSheet(sheet)
		try {
			const rows = readSequences(adopted.sheet)
			const grid = [...rows.normal, ...rows.important].filter((row) =>
				/\.(?:container|col|row|offset)(?:-|\b)/u.test(row.selector),
			)
			const conditions = [...new Set(grid.map((row) => row.context).filter(Boolean))].sort()
			expect(conditions).toEqual(
				[40, 48, 64, 80, 96].map((value) => `@media (min-width: ${value}rem)`),
			)
			const rfs = rows.normal.filter((row) => row.context === '@media (min-width: 1200px)')
			expect(rfs.length).toBeGreaterThan(0)
			expect(rfs.every((row) => row.property === 'font-size')).toBe(true)
		} finally {
			adopted.release()
		}
		const actual = readClassLonghands(['h1'], [1199, 1200, 1279, 1280], [sheet])
		expect(actual.slice(1).map((row) => row.values.get('font-size'))).toEqual([
			'40px',
			'40px',
			'40px',
		])
		const control = sheet.replaceAll('(min-width: 1200px)', '(min-width: 1280px)')
		expect(control).not.toBe(sheet)
		const planted = readClassLonghands(['h1'], [1279], [control])
		expect(Number.parseFloat(requireValue(planted[0]?.values.get('font-size'))).toFixed(1)).toBe(
			'41.2',
		)
	})
	it('agrees every Bootstrap infix with its Tailwind variant at each aligned breakpoint', async () => {
		const infixes = ['sm', 'md', 'lg', 'xl', 'xxl']
		const variants = ['sm', 'md', 'lg', 'xl', '2xl']
		const breakpoints = [640, 768, 1024, 1280, 1536]
		const names = ['hidden', ...variants.map((variant) => variant + ':block')]
		const outputs = []
		for (const css of [sheet, '']) {
			const compiled = await compile(`${LAYER_STATEMENT}\n@import 'tailwindcss';\n${css}`, {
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
			outputs.push(compiled.build(names))
		}
		for (const [index, infix] of infixes.entries()) {
			const breakpoint = requireValue(breakpoints[index])
			const variant = requireValue(variants[index])
			const readings = readClassLonghands(
				[`d-none d-${infix}-block`, `hidden ${variant}:block`],
				[breakpoint - 1, breakpoint, breakpoint + 1],
				[requireValue(outputs[0])],
			)
			expect(readings.map((row) => row.values.get('display'))).toEqual([
				'none',
				'none',
				'block',
				'block',
				'block',
				'block',
			])
		}
		const control = readClassLonghands(
			['d-none d-sm-block', 'hidden sm:block'],
			[600],
			[lifted, requireValue(outputs[1])],
		)
		expect(control.map((row) => row.values.get('display'))).toEqual(['block', 'none'])
	})
	it('ships its declared order with reset and bootstrap ownership and unlayered importance', () => {
		const owned = ['reset', 'base', 'bootstrap']
		for (const text of [
			sheet,
			sheet + '\n@layer base { .planted { color: red } }',
			sheet + '\n@layer bootstrap { .planted { color: red !important } }',
		]) {
			const adopted = adoptSheet(text)
			try {
				expect(requireValue(adopted.sheet.cssRules[0]).cssText).toBe(LAYER_STATEMENT)
				expect(readLayerNames(adopted.sheet).slice(0, LAYER_ORDER.length)).toEqual(LAYER_ORDER)
				const placement = readPlacement(adopted.sheet)
				expect(placement.some((entry) => entry.important)).toBe(true)
				expect(
					placement.every((entry) =>
						entry.important
							? !entry.layered
							: entry.layer !== undefined &&
								owned.includes(entry.layer) &&
								(entry.layer !== 'base' || entry.selector.startsWith(':is(img, video):is(')),
					),
				).toBe(text === sheet)
				expect(
					new Set(
						scanSheetRules(adopted.sheet).flatMap(({ rule }) =>
							rule instanceof CSSLayerBlockRule ? [rule.name] : [],
						),
					),
				).toEqual(new Set(text.includes('@layer base { .planted') ? [...owned, 'base'] : owned))
			} finally {
				adopted.release()
			}
		}
		expect(/--bs-[\w-]+\s*:/u.test(sheet)).toBe(true)
	})
	it('declares every lifted class name except the 176 withheld names', () => {
		const utilityNames = new Set(
			collectLeaves(CLASS_NAMES.bootstrap.utilities).map(([, name]) => name),
		)
		const shared = comparison.shared.filter((name) => utilityNames.has(name))
		const withheld = shared.filter(
			(name) => !/^(?:[wh]-(?:25|50|75|100)|(?:top|bottom|start|end)-(?:50|100))$/u.test(name),
		)
		expect(shared).toHaveLength(192)
		const adopted = adoptSheet(sheet)
		const original = adoptSheet(lifted)
		try {
			const expected = collectSheetClasses(original.sheet).filter(
				(name) => !withheld.includes(name) || ['border', 'text-nowrap', 'text-wrap'].includes(name),
			)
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
	it('derives the tuned sequences by substituting tokens, withholding, moving, copying, restoring, and nothing else', () => {
		const readSpacingSequences = (inputSheet: CSSStyleSheet) => {
			const pending = new Map<string, string>()
			for (const { rule, context } of scanSheetRules(inputSheet)) {
				if (!(rule instanceof CSSStyleRule)) continue
				const match = /^\.(m|p|gap)(?:-(?:sm|md|lg|xl|xxl))?-[345]$/u.exec(rule.selectorText)
				if (!match) continue
				const property = match[1] === 'm' ? 'margin' : match[1] === 'p' ? 'padding' : 'gap'
				const value = rule.style.getPropertyValue(property)
				if (!value.includes('var(')) continue
				// Chromium retains the variable shorthand but serializes its longhands as empty.
				for (const name of rule.style) {
					if (rule.style.getPropertyValue(name) !== '') continue
					pending.set(
						JSON.stringify([
							context,
							rule.selectorText,
							name,
							rule.style.getPropertyPriority(name),
						]),
						value,
					)
				}
			}
			const sequences = readSequences(inputSheet)
			const normalize = (rows: readonly SheetOccurrence[], priority: string) =>
				rows.map((row) => ({
					...row,
					value:
						pending.get(JSON.stringify([row.context, row.selector, row.property, priority])) ??
						row.value,
				}))
			return {
				normal: normalize(sequences.normal, ''),
				important: normalize(sequences.important, 'important'),
			}
		}
		const rows = readCuration(guide)
		const curated = rows.filter((row) => row.form === 'reboot').map((row) => row.selector)
		const utilityNames = new Set(
			collectLeaves(CLASS_NAMES.bootstrap.utilities).map(([, name]) => name),
		)
		const shared = comparison.shared.filter((name) => utilityNames.has(name))
		const withheld = shared.filter(
			(name) => !/^(?:[wh]-(?:25|50|75|100)|(?:top|bottom|start|end)-(?:50|100))$/u.test(name),
		)
		const original = adoptSheet(lifted)
		const adopted = adoptSheet(sheet)
		try {
			const raw = readSequences(original.sheet)
			console.info(
				'Chromium support',
				JSON.stringify({
					browser: navigator.userAgent,
					webkitTextDecorationColor: CSS.supports('-webkit-text-decoration-color', 'red'),
				}),
			)
			expect(readKeyframes(adopted.sheet)).toEqual(readKeyframes(original.sheet))
			const changedKeyframes = sheet.replace(
				/(@keyframes placeholder-glow\s*\{\s*50%\s*\{\s*opacity:) 0\.2;/u,
				'$1 0.3;',
			)
			expect(changedKeyframes).not.toBe(sheet)
			const animation = adoptSheet(changedKeyframes)
			try {
				expect(readKeyframes(animation.sheet)).not.toEqual(readKeyframes(original.sheet))
			} finally {
				animation.release()
			}
			const record = readTokenRecord(tokenRecord)
			const sequences = {
				normal: substituteTokens(raw.normal, record),
				important: substituteTokens(raw.important, record),
			}
			expect(() =>
				substituteTokens(
					[{ selector: '.planted', context: '', property: 'color', value: '#0d6efe' }],
					record,
				),
			).toThrow('Unrecorded token')
			expect(() =>
				substituteTokens(raw.normal, {
					...record,
					palette: record.palette.filter((row) => row.lifted !== '#0d6efd'),
				}),
			).toThrow('Unrecorded token')
			const chained = substituteTokens(
				[{ selector: '.chain', context: '', property: '--colors', value: '#f8f9fa #f9fafb' }],
				record,
			)
			expect(chained[0]?.value).toBe('#f9fafb #fafbfc')
			expect(
				substituteTokens(raw.normal, {
					...record,
					palette: record.palette.map((row) =>
						row.lifted === '#ffffff' ? { ...row, light: '#fffffe' } : row,
					),
				}),
			).not.toEqual(sequences.normal)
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
			let scoped = 0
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
				if (!withheld.some((name) => first.selector === `.${name}`)) {
					expected.push(...chunk)
					const reboot = index >= start && index < end
					locations.push(...sites.map((entry) => (reboot ? { ...entry, layer: 'reset' } : entry)))
					if (reboot) {
						originals += 1
						if (/^a(?:$|:)/u.test(first.selector)) {
							expected.push(...chunk)
							locations.push(...sites)
						}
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
					const revertedSelector =
						':is(img, video):is(' +
						['', 'sm-', 'md-', 'lg-', 'xl-', 'xxl-']
							.flatMap((infix) =>
								['contain', 'cover', 'fill', 'none', 'scale'].map((fit) =>
									` .object-fit-${infix}${fit}`.trim(),
								),
							)
							.join(', ') +
						')'
					for (const property of ['display', 'max-width', 'height']) {
						expected.push({
							selector: revertedSelector,
							context: '',
							property,
							value: 'revert-layer',
						})
						locations.push({
							selector: revertedSelector,
							property,
							layer: 'base',
							layered: true,
							important: false,
						})
					}
					for (const [name, properties, value] of [
						[
							'border',
							[
								'border-top-color',
								'border-right-color',
								'border-bottom-color',
								'border-left-color',
							],
							'var(--bs-border-color)',
						],
						['text-nowrap', ['white-space-collapse'], 'collapse'],
						['text-wrap', ['white-space-collapse'], 'collapse'],
					] as const) {
						for (const property of properties) {
							expected.push({ selector: `.${name}`, context: '', property, value })
							locations.push({
								selector: `.${name}`,
								property,
								layer: 'bootstrap',
								layered: true,
								important: false,
							})
						}
					}
					for (const row of rows.filter((entry) => entry.form === 'scoped')) {
						const match = requireValue(/^:where\(\.([\w-]+)\) ([a-z]+)$/u.exec(row.selector))
						let previous = ''
						for (let position = start; position < end; position += 1) {
							const entry = requireValue(sequences.normal[position])
							const selector = scopeSelector(
								entry.selector,
								requireValue(match[1]),
								requireValue(match[2]),
							)
							if (selector !== undefined) {
								expected.push({ ...entry, selector })
								locations.push({ ...requireValue(normal[position]), selector })
								const identity = entry.context + '\0' + entry.selector
								if (identity !== previous) scoped += 1
								previous = identity
							}
						}
					}
				}
				index = boundary
			}
			console.info('Derivation counts', JSON.stringify({ originals, copies, scoped }))
			expect(originals).toBe(73)
			expect(copies).toBe(72)
			expect(scoped).toBe(8)
			const important = sequences.important.filter(
				(entry) =>
					entry.selector !== '[hidden]' && !withheld.some((name) => entry.selector === `.${name}`),
			)
			expect(readSpacingSequences(adopted.sheet)).toEqual({ normal: expected, important })
			expect(readPlacement(adopted.sheet).filter((entry) => !entry.important)).toEqual(locations)
			expect(readPlacement(adopted.sheet).filter((entry) => entry.important)).toEqual(
				placement.filter(
					(entry) =>
						entry.important &&
						entry.selector !== '[hidden]' &&
						!withheld.some((name) => entry.selector === `.${name}`),
				),
			)
			for (const [label, changed] of [
				['planted rule', sheet + '\n@layer bootstrap { .planted-rule { opacity: .5 } }'],
				['unwithheld margin', sheet + '\n.mt-3 { margin-top: 1rem !important }'],
				['removed modal title', sheet.replace(':where(.modal-title,', ':where(')],
				[
					'container --bs-gutter-x',
					sheet.replace('--bs-gutter-x: 1.5rem;', '--bs-gutter-x: 2rem;'),
				],
				[
					'xl container breakpoint',
					sheet.replace('@media (min-width: 80rem)', '@media (min-width: 1200px)'),
				],
				[
					'spacer shorthand reference',
					sheet.replace(
						'.m-sm-3 {\n    margin: calc(var(--spacing, 0.25rem) * 3)',
						'.m-sm-3 {\n    margin: calc(var(--spacing, 0.25rem) * 4)',
					),
				],
			] as const) {
				expect({ [label]: changed }).not.toEqual({ [label]: sheet })
				const control = adoptSheet(changed)
				try {
					expect({ [label]: readSpacingSequences(control.sheet) }).not.toEqual({
						[label]: { normal: expected, important },
					})
				} finally {
					control.release()
				}
			}
		} finally {
			original.release()
			adopted.release()
		}
	})
	it("keeps every curated and scoped copy at its original's specificity before the component rules", async () => {
		const rows = readCuration(guide)
		const curated = rows.filter((row) => row.form === 'reboot').map((row) => row.selector)
		const components = new Set(
			collectLeaves(CLASS_NAMES.bootstrap.components).map(([, name]) => name),
		)
		const original = adoptSheet(lifted)
		try {
			const originals = scanSheetRules(original.sheet).flatMap(({ rule, context }) =>
				rule instanceof CSSStyleRule ? [{ rule, context }] : [],
			)
			const start = originals.findIndex(({ rule }) => rule.selectorText === '*, ::before, ::after')
			const end = originals.findIndex(({ rule }) => rule.selectorText === '.lead')
			expect(start).toBeGreaterThan(0)
			expect(end).toBeGreaterThan(start)
			const reboot = originals
				.slice(start, end)
				.filter(({ rule }) =>
					Array.from(rule.style).some(
						(property) => rule.style.getPropertyPriority(property) !== 'important',
					),
				)
			const component = requireValue(
				originals
					.slice(end)
					.find(({ rule }) =>
						collectSelectorClasses(rule.selectorText).some((name) => components.has(name)),
					),
			)
			const pairs: SelectorCopy[] = reboot.flatMap(({ rule, context }) => {
				const selector = restrictSelector(rule.selectorText, curated)
				if (selector === undefined) return []
				const normalized = new CSSStyleSheet()
				normalized.replaceSync(`${selector} { color: inherit }`)
				const copy = requireValue(readSequences(normalized).normal[0]).selector
				return [{ original: rule.selectorText, compound: undefined, copy, context }]
			})
			expect(pairs).toHaveLength(72)
			for (const { rule, context } of reboot) {
				if (/^a(?:$|:)/u.test(rule.selectorText))
					pairs.push({
						original: rule.selectorText,
						compound: undefined,
						copy: rule.selectorText,
						context,
					})
			}
			for (const row of rows.filter((entry) => entry.form === 'scoped')) {
				const match = requireValue(/^:where\(\.([\w-]+)\) ([a-z]+)$/u.exec(row.selector))
				for (const { rule, context } of reboot) {
					const copy = scopeSelector(
						rule.selectorText,
						requireValue(match[1]),
						requireValue(match[2]),
					)
					if (copy !== undefined)
						pairs.push({
							original: rule.selectorText,
							compound: requireValue(match[2]),
							copy,
							context,
						})
				}
			}
			console.info('Precedence count', pairs.length)
			expect(pairs).toHaveLength(83)
			const readings = await readSpecificities(pairs.flatMap((pair) => [pair.original, pair.copy]))

			const copy = requireValue(/:where\(\.table\) tr \{[^}]+\}/u.exec(sheet)?.[0])
			const late = sheet.replace(copy, '') + '\n@layer bootstrap { ' + copy + ' }'
			const outcomes = []
			for (const text of [sheet, sheet.replace(':where(.table) tr', '.table tr'), late]) {
				const adopted = adoptSheet(text)
				try {
					const entries = scanSheetRules(adopted.sheet).flatMap(({ rule, context, layer }) =>
						rule instanceof CSSStyleRule ? [{ rule, context, layer }] : [],
					)
					const boundary = entries.findIndex(
						({ rule, context }) =>
							rule.selectorText === component.rule.selectorText && context === component.context,
					)
					expect(boundary).toBeGreaterThan(0)
					const consumed = new Set<number>()
					for (const [index, pair] of pairs.entries()) {
						const position = entries.findIndex(
							(entry, offset) =>
								!consumed.has(offset) &&
								entry.layer === 'bootstrap' &&
								entry.rule.selectorText === pair.copy &&
								entry.context === pair.context,
						)
						expect(position, `copy ${pair.copy}`).toBeGreaterThanOrEqual(0)
						consumed.add(position)
						const entry = requireValue(entries[position])
						const before = requireValue(readings[index * 2])
							.filter(
								(reading) => pair.compound === undefined || reading.selector === pair.compound,
							)
							.map((reading) => reading.specificity)
						const after = requireValue(readings[index * 2 + 1]).map(
							(reading) => reading.specificity,
						)
						expect(before.length, `original ${pair.original}`).toBeGreaterThan(0)
						expect(entry.layer, `copy ${pair.copy}`).toBe('bootstrap')
						expect(after, `copy ${pair.copy}`).toEqual(before)
						expect(position, `copy ${pair.copy}`).toBeLessThan(boundary)
					}

					outcomes.push(undefined)
				} catch (error) {
					outcomes.push(String(error))
				} finally {
					adopted.release()
				}
			}
			expect(outcomes[0]).toBeUndefined()
			expect(outcomes[1]).toContain('copy :where(.table) tr')
			expect(outcomes[2]).toContain('to be less than')
			console.info('Pairing controls', JSON.stringify(outcomes.slice(1)))
		} finally {
			original.release()
		}
	})
	it('catches a planted copy outranking table-primary against the mapped band baseline', () => {
		const baseline = mapTokenSheet(lifted, readTokenRecord(tokenRecord), 'band')
		const planted =
			'\n@layer bootstrap { :where(.table) tr.table-primary { border-color: rgb(1, 2, 3) } }'
		const values = [baseline, sheet, baseline + planted, sheet + planted].map((css) => {
			const frame = createPreflightFrame(css)
			try {
				frame.document.body.innerHTML =
					'<table class="table"><tbody><tr class="table-primary"><td>Archive variant</td></tr></tbody></table>'
				return readLonghands(requireValue(frame.document.querySelector('tr'))).get(
					'border-top-color',
				)
			} finally {
				frame.release()
			}
		})
		expect(values[1]).toBe(values[0])
		expect(values[2]).toBe('rgb(1, 2, 3)')
		expect(values[3]).toBe(values[2])
		expect(values[3]).not.toBe(values[0])
		console.info('Mapped witness control', JSON.stringify(values))
	})
	it('pins every curation witness against the mapped copy-free frame for scoped rows and rejects each removed repair', async () => {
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
		const liftedControls: boolean[] = []
		const record = readTokenRecord(tokenRecord)
		const baseline = mapTokenSheet(lifted, record, 'band')
		for (const row of readCuration(guide)) {
			const readings = [row.form === 'scoped' ? baseline : sheet, recipe, recipe, lifted].map(
				(text, index) => {
					const frame = createPreflightFrame(text)
					try {
						if (index === 2) {
							const active = requireValue(frame.document.adoptedStyleSheets[0])
							const host = requireValue(frame.document.defaultView)
							const pending = Array.from(active.cssRules)
							while (pending.length > 0) {
								const rule = requireValue(pending.pop())
								if (rule instanceof host.CSSStyleRule) {
									if (
										row.witness.includes('<a ') &&
										/^a(?:$|:)/u.test(rule.selectorText) &&
										!rule.selectorText.includes(':where(') &&
										rule.parentRule instanceof host.CSSLayerBlockRule &&
										rule.parentRule.name === 'bootstrap'
									)
										rule.selectorText = ':not(*)'
									if (row.form === 'reboot' && rule.selectorText.includes(':where(')) {
										rule.selectorText = rule.selectorText
											.replaceAll(
												new RegExp(`([,(]\\s*)\\.${row.selector}(?=\\s*[,\\)])[,]?\\s*`, 'gu'),
												'$1',
											)
											.replaceAll(', )', ')')
									} else if (row.form !== 'reboot' && rule.selectorText === row.selector)
										rule.selectorText = ':not(*)'
								}
								if (rule instanceof host.CSSGroupingRule) pending.push(...Array.from(rule.cssRules))
							}
						}
						frame.document.body.innerHTML = row.witness
						const selector = row.form === 'reboot' ? `.${row.selector}` : row.selector
						const elements = Array.from(frame.document.querySelectorAll(selector))
						expect(elements.length, `empty witness ${row.form} ${row.selector}`).toBeGreaterThan(0)
						expect(elements).toHaveLength(row.form === 'scoped' ? 2 : 1)
						return elements.map((element) => {
							const values = readLonghands(element)
							const properties =
								row.selector === ':where(.navbar-text) a'
									? [...row.longhands, 'color']
									: row.longhands
							return properties.map((property) => requireValue(values.get(property)))
						})
					} finally {
						frame.release()
					}
				},
			)
			expect(readings[1], `${row.form} ${row.selector}`).toEqual(readings[0])
			expect(readings[2], `removed ${row.form} ${row.selector}`).not.toEqual(readings[0])
			if (row.selector === ':where(.navbar-text) a')
				liftedControls.push(JSON.stringify(readings[3]) === JSON.stringify(readings[0]))
			console.log(
				JSON.stringify({
					form: row.form,
					selector: row.selector,
					count: readings[0]?.length,
					readings,
				}),
			)
		}
		expect(liftedControls).toEqual([false])
		for (const selector of ['a.card-link', 'svg.bi', 'input.btn-check', 'input.form-range']) {
			const widths = [sheet, recipe].map((text) => {
				const frame = createPreflightFrame(text)
				try {
					frame.document.body.innerHTML =
						'<a class="card-link" href="#archive">Archive</a><button class="btn"><svg class="bi" aria-label="Archive icon"></svg></button><input class="btn-check" type="checkbox"><input class="form-range" type="range">'
					const values = readLonghands(requireValue(frame.document.querySelector(selector)))
					return ['top', 'right', 'bottom', 'left'].map((side) =>
						values.get(`border-${side}-width`),
					)
				} finally {
					frame.release()
				}
			})
			expect(widths, `border widths ${selector}`).toEqual([
				['0px', '0px', '0px', '0px'],
				['0px', '0px', '0px', '0px'],
			])
			console.log(JSON.stringify({ selector, widths }))
		}
	})
})

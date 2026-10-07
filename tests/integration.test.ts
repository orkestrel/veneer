import { createTeardown, requireValue } from '@orkestrel/test'
import { readStyle, readToken, render } from '@orkestrel/test/browser'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import { cdp, page } from 'vitest/browser'
import { compile } from 'tailwindcss'
import tailwindEntry from 'tailwindcss/index.css?raw'
import tailwindTheme from 'tailwindcss/theme.css?raw'
import tailwindUtilities from 'tailwindcss/utilities.css?raw'
import { isCDPSender } from './setupBrowser.js'
import { LAYER_STATEMENT } from './setup.js'
import built from '../dist/src/bootstrap/index.css?raw'
import bundled from './fixtures/bootstrap/bundled.scss?inline'
import collisions from './fixtures/integration/collisions.html?raw'
import keyframes from './fixtures/integration/consumer-keyframes.css?raw'
import bootstrap from './fixtures/integration/bootstrap.scss?inline'
import tailwindcss from './fixtures/integration/tailwindcss.scss?inline'
import styles from './fixtures/integration/styles.scss?inline'
import themes from './fixtures/integration/themes.scss?inline'
import tailwindFirst from './fixtures/integration/tailwind-first.scss?inline'
import consumer from './fixtures/integration/consumer.scss?inline'
import normal from './fixtures/integration/consumer-normal.scss?inline'
import theme from './fixtures/integration/consumer-theme.scss?inline'
import reset from './fixtures/integration/consumer-reset.scss?inline'
import elements from './fixtures/integration/consumer-elements.scss?inline'
import layered from './fixtures/integration/consumer-layered.scss?inline'
import lower from './fixtures/integration/consumer-lower.scss?inline'
import higher from './fixtures/integration/consumer-higher.scss?inline'
import same from './fixtures/integration/consumer-bootstrap.scss?inline'
import { BOOTSTRAP_WITNESSES, LAYER_ORDER, SHEET_LAYERS } from './setup.js'
import { adoptSheet, readLayerNames } from './setupStyles.js'

const teardown = createTeardown()
afterEach(() => teardown.destroy())

describe('cross-face composition', () => {
	it('resolves an earlier unlayered spinner animation over the lifted sheet but not the drop-in', () => {
		const readings = [built, bundled].map((text) => {
			const earlier = adoptSheet(keyframes)
			const adopted = adoptSheet(text)
			const element = render('div', 'spinner-border')
			try {
				const animations = element.getAnimations()
				expect(animations).toHaveLength(1)
				const effect = requireValue(animations[0]).effect
				if (!(effect instanceof KeyframeEffect)) throw new Error('Expected keyframes')
				return effect.getKeyframes().map((frame) => frame.transform)
			} finally {
				element.remove()
				adopted.release()
				earlier.release()
			}
		})
		expect(requireValue(readings[0]).at(-1)).toBe('rotate(-360deg)')
		expect(requireValue(readings[1]).at(-1)).toBe('rotate(360deg)')
		expect(readings[0]).not.toEqual(readings[1])
	})
	it.each(BOOTSTRAP_WITNESSES)(
		'preserves Bootstrap resolution for $name',
		async ({ selector, widths, properties, control }) => {
			const viewport = { width: window.innerWidth, height: window.innerHeight }
			const originals = []
			try {
				for (const width of widths) {
					await page.viewport(width, 800)
					expect(window.matchMedia(`(min-width: ${width}px)`).matches).toBe(true)
					expect(window.matchMedia(`(min-width: ${width + 1}px)`).matches).toBe(false)
					const readings = []
					for (const text of [built, bundled, built + '\n' + control]) {
						const adopted = adoptSheet(text)
						const fixture = render(collisions)
						try {
							expect(fixture.querySelector('[style]')).toBeNull()
							const element = requireValue(fixture.querySelector(selector))
							readings.push(
								Object.fromEntries(
									properties.map((property) => [property, readStyle(element, property)]),
								),
							)
						} finally {
							fixture.remove()
							adopted.release()
						}
					}
					originals.push(requireValue(readings[1]))
					expect(readings[0]).toEqual(readings[1])
					expect(readings[2]).not.toEqual(readings[1])
				}
				expect(new Set(originals.map((reading) => JSON.stringify(reading))).size).toBe(
					widths.length,
				)
			} finally {
				await page.viewport(viewport.width, viewport.height)
			}
		},
	)

	it('resolves the same cascade in all 24 sheet permutations', async () => {
		const faces = [bootstrap, tailwindcss, styles, themes]
		const orders = faces.flatMap((first) =>
			faces
				.filter((face) => face !== first)
				.flatMap((second) =>
					faces
						.filter((face) => face !== first && face !== second)
						.map((third) => [
							first,
							second,
							third,
							requireValue(
								faces.find((face) => face !== first && face !== second && face !== third),
							),
						]),
				),
		)
		expect(orders).toHaveLength(24)
		for (const order of orders) {
			try {
				const sheets = order.map((text) => {
					const adopted = adoptSheet(text)
					teardown.add(() => adopted.release())
					return adopted.sheet
				})
				expect(readLayerNames(requireValue(sheets[0])).slice(0, LAYER_ORDER.length)).toEqual(
					LAYER_ORDER,
				)
				const probe = render('div', 'probe')
				teardown.add(() => probe.remove())
				expect(readStyle(probe, 'margin-top')).toBe('4px')
				expect(readStyle(probe, 'padding-top')).toBe('5px')
			} finally {
				await teardown.destroy()
			}
		}
	})

	it('reads 3px when a Tailwind order statement precedes every Veneer sheet', () => {
		for (const text of [tailwindFirst, bootstrap, tailwindcss, styles, themes]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const probe = render('div', 'probe')
		teardown.add(() => probe.remove())
		expect(readStyle(probe, 'margin-top')).not.toBe('4px')
		expect(readStyle(probe, 'margin-top')).toBe('3px')
	})

	it.each([false, true])('resolves consumer overrides (consumer first: %s)', (first) => {
		for (const text of first ? [consumer, bootstrap] : [bootstrap, consumer]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			'<div class="d-flex"></div><button class="btn"></button><div class="d-flex grid"></div>',
		)
		teardown.add(() => fixture.remove())
		expect(readStyle(requireValue(fixture.querySelector('.d-flex')), 'display')).toBe(
			first ? 'flex' : 'block',
		)
		expect(readStyle(requireValue(fixture.querySelector('button.btn')), 'border-radius')).toBe(
			'19px',
		)
		expect(readStyle(requireValue(fixture.querySelector('.d-flex.grid')), 'display')).toBe('grid')
	})

	it.each([false, true])(
		'lets an unlayered root token beat Bootstrap (consumer first: %s)',
		(first) => {
			for (const text of first ? [normal, bootstrap] : [bootstrap, normal]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			expect(readToken(document.documentElement, '--bs-body-bg')).toBe('#123456')
		},
	)

	it.each([false, true])('lets a theme root token beat Bootstrap (consumer first: %s)', (first) => {
		for (const text of first ? [theme, bootstrap] : [bootstrap, theme]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		expect(readToken(document.documentElement, '--bs-body-bg')).toBe('#123456')
	})

	it.each([false, true])(
		'rejects a reset root token over Bootstrap (consumer first: %s)',
		(first) => {
			for (const text of first ? [reset, bootstrap] : [bootstrap, reset]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			expect(readToken(document.documentElement, '--bs-body-bg')).toBe('#fff')
		},
	)

	describe.each([false, true])('normal overrides (Tailwind first: %s)', (first) => {
		it.each([0, 1, 2])(
			'lets an unlayered rule beat both faces (consumer position: %s)',
			(position) => {
				const order = first ? [tailwindcss, styles] : [styles, tailwindcss]
				order.splice(position, 0, normal)
				for (const text of order) {
					const adopted = adoptSheet(text)
					teardown.add(() => adopted.release())
				}
				const probe = render('div', 'probe')
				teardown.add(() => probe.remove())
				expect(readStyle(probe, 'margin-top')).toBe('9px')
			},
		)

		it.each([0, 1, 2])(
			'rejects an elements rule over utilities (consumer position: %s)',
			(position) => {
				const order = first ? [tailwindcss, styles] : [styles, tailwindcss]
				order.splice(position, 0, elements)
				for (const text of order) {
					const adopted = adoptSheet(text)
					teardown.add(() => adopted.release())
				}
				const probe = render('div', 'probe')
				teardown.add(() => probe.remove())
				expect(readStyle(probe, 'margin-top')).toBe('4px')
			},
		)
	})

	it.each([false, true])(
		'lets layered importance win at lower specificity (consumer first: %s)',
		(first) => {
			for (const text of first ? [layered, bootstrap] : [bootstrap, layered]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const probe = render('div', 'd-flex')
			teardown.add(() => probe.remove())
			expect(readStyle(probe, 'display')).toBe('grid')
		},
	)

	it.each([false, true])(
		'rejects unlayered importance at lower specificity (consumer first: %s)',
		(first) => {
			for (const text of first ? [lower, bootstrap] : [bootstrap, lower]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const probe = render('div', 'd-flex')
			teardown.add(() => probe.remove())
			expect(readStyle(probe, 'display')).toBe('flex')
		},
	)

	it.each([false, true])(
		'lets unlayered importance win at higher specificity (consumer first: %s)',
		(first) => {
			for (const text of first ? [higher, bootstrap] : [bootstrap, higher]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const probe = render('div', 'd-flex')
			teardown.add(() => probe.remove())
			expect(readStyle(probe, 'display')).toBe('block')
		},
	)

	it('rejects a later bootstrap rule at lower specificity', () => {
		for (const text of [bootstrap, '@layer bootstrap { button { border-radius: 8px } }']) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const probe = render('button', 'btn')
		teardown.add(() => probe.remove())
		expect(readStyle(probe, 'border-radius')).toBe('6px')
	})

	it.each([false, true])('resolves source order inside bootstrap (consumer first: %s)', (first) => {
		for (const text of first ? [same, bootstrap] : [bootstrap, same]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const probe = render('button', 'btn')
		teardown.add(() => probe.remove())
		expect(readStyle(probe, 'border-radius')).toBe(first ? '6px' : '8px')
	})

	it.each([false, true])(
		'lets an unlayered class beat bootstrap in either order (consumer first: %s)',
		(first) => {
			for (const text of first ? [normal, bootstrap] : [bootstrap, normal]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const probe = render('button', 'btn')
			teardown.add(() => probe.remove())
			expect(readStyle(probe, 'border-radius')).toBe('9px')
		},
	)

	it.each([false, true])(
		'resolves a light pack and its dark island (themes first: %s)',
		(first) => {
			for (const text of first ? [themes, bootstrap] : [bootstrap, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const fixture = render('<div data-vn-theme="fixture"><div data-bs-theme="dark"></div></div>')
			teardown.add(() => fixture.remove())
			const root = requireValue(fixture.querySelector('[data-vn-theme="fixture"]'))
			const dark = requireValue(root.querySelector('[data-bs-theme="dark"]'))
			expect(readToken(root, '--vn-probe')).toBe('light')
			expect(readToken(dark, '--vn-probe')).toBe('dark')
		},
	)
})

import preflight from '../node_modules/tailwindcss/preflight.css?raw'
import reboot from '../node_modules/bootstrap/dist/css/bootstrap-reboot.css?raw'
import preflightRecord from './fixtures/tailwindcss/preflight.json'
import { isPreflightRecord } from './setup.js'
import {
	collectDeclaredLonghands,
	collectElementNames,
	collectPreflightPseudos,
	collectPreflightRows,
	createPreflightFrame,
	flattenDeclarations,
	mountPreflightElement,
	partitionPreflightRows,
	PHYSICAL_LONGHANDS,
	PREFLIGHT_WITNESSES,
	readChromiumMajor,
	readLonghands,
	readPreflightValues,
	removeLayerBlocks,
	scanSheetRules,
} from './setupStyles.js'

describe('preflight reset drift', () => {
	it('pins the live moved rows in both directions with planted and removed controls', async () => {
		expect(isPreflightRecord(preflightRecord)).toBe(true)
		expect(preflightRecord.elements).toEqual(collectElementNames(reboot + '\n' + preflight))
		expect(preflightRecord.pseudos).toEqual(collectPreflightPseudos(preflight))
		const live = collectPreflightRows(tuned, preflight, reboot)
		const enumerated = [...readLonghands(document.body).keys()]
		const portable = partitionPreflightRows(preflightRecord.rows, live, enumerated)
		const matching = readChromiumMajor() === preflightRecord.chromium
		expect(matching ? live : portable.reproduced).toEqual(
			matching
				? preflightRecord.rows
				: preflightRecord.rows.filter((row) => !portable.skipped.includes(row)),
		)
		expect(portable.reproduced.length).toBeGreaterThan(0)
		expect(
			portable.skipped.every(
				(row) =>
					row.pseudo?.includes('::') ||
					!enumerated.includes(row.longhand) ||
					['button', 'input', 'select', 'textarea'].includes(row.element),
			),
		).toBe(true)
		const planted = [
			...preflightRecord.rows,
			{ element: 'div', longhand: 'opacity', alone: '1', preflight: '.5' },
		]
		expect(() => expect(planted).toEqual(live)).toThrow('to deeply equal')
		expect(() => partitionPreflightRows(planted, live, enumerated)).toThrow(
			'portable preflight row',
		)
		expect(() => expect(preflightRecord.rows.slice(1)).toEqual(live)).toThrow('to deeply equal')
		const removed = collectPreflightRows(tuned, '', reboot)
		expect(removed).toEqual([])
		expect(() => expect(removed).toEqual(preflightRecord.rows)).toThrow('to deeply equal')
		expect(() => partitionPreflightRows(preflightRecord.rows, removed, enumerated)).toThrow(
			'portable preflight row',
		)
		expect(live.every((row) => row.alone !== row.preflight)).toBe(true)
		const rows = matching ? preflightRecord.rows : portable.reproduced
		const compiler = await compile(
			`${LAYER_STATEMENT}\n@layer theme { ${tailwindTheme} }\n@layer base { ${preflight} }`,
		)
		const themed = readPreflightValues(rows, tuned + '\n' + compiler.build([]))
		// Compilation resolves --theme(); the raw function falls back to inherited body type.
		expect(themed).not.toEqual(rows.map((row) => row.preflight))
		for (const [css, expected] of [
			[tuned, rows.map((row) => row.alone)],
			[tuned + '\n' + recipeRecord.unexcluded, themed],
			[recipeRecord.recipe, themed],
		] as const) {
			const values = readPreflightValues(rows, css)
			for (const [index, row] of rows.entries())
				expect({ row, value: values[index] }).toEqual({ row, value: expected[index] })
		}
		const sheet = new CSSStyleSheet()
		sheet.replaceSync(recipeRecord.recipe)
		expect(removeLayerBlocks(sheet, 'base')).toBeGreaterThan(0)
		const stripped = readPreflightValues(
			rows,
			Array.from(sheet.cssRules, (rule) => rule.cssText).join('\n'),
		)
		expect(stripped).not.toEqual(rows.map((row) => row.preflight))
	})
	it('keeps preflight declarations by value class and reboot declarations that preflight never writes', () => {
		const recipe = new CSSStyleSheet()
		recipe.replaceSync(recipeRecord.recipe)
		const base = new CSSStyleSheet()
		base.replaceSync(
			scanSheetRules(recipe)
				.filter(({ rule }) => rule instanceof CSSLayerBlockRule && rule.name === 'base')
				.map(({ rule }) => rule.cssText)
				.join('\n'),
		)
		const rebootSheet = new CSSStyleSheet()
		rebootSheet.replaceSync(reboot)
		const controls = ['base', 'reset'].map((layer) => {
			const sheet = new CSSStyleSheet()
			sheet.replaceSync(recipeRecord.recipe)
			expect(removeLayerBlocks(sheet, layer)).toBeGreaterThan(0)
			return Array.from(sheet.cssRules, (rule) => rule.cssText).join('\n')
		})
		const readings = [recipeRecord.recipe, recipeRecord.unexcluded, tuned, ...controls].map(
			(css) => {
				const frame = createPreflightFrame(css)
				try {
					return PREFLIGHT_WITNESSES.map((name) => {
						const element =
							name === 'body' ? frame.document.body : mountPreflightElement(frame.document, name)
						if (name === 'a') element.setAttribute('href', '#witness')
						if (name === 'input') element.setAttribute('type', 'text')
						const reading = {
							name,
							values: readLonghands(element),
							parent: readLonghands(requireValue(element.parentElement)),
							preflight: collectDeclaredLonghands(base, element),
							reboot: collectDeclaredLonghands(rebootSheet, element),
						}
						if (name !== 'body') element.remove()
						return reading
					})
				} finally {
					frame.release()
				}
			},
		)
		const counts = []
		const moved = []
		for (const [index, row] of requireValue(readings[0]).entries()) {
			const plain = requireValue(readings[1]?.[index])
			const lifted = requireValue(readings[2]?.[index])
			const stripped = requireValue(readings[3]?.[index])
			const classes = { inherit: 0, currentcolor: 0, absolute: 0 }
			expect(row.preflight.size).toBeGreaterThan(0)
			const linkLonghands = new Set(
				[...row.preflight.keys()].filter(
					(longhand) =>
						row.name === 'a' && (longhand === 'color' || longhand.includes('text-decoration')),
				),
			)
			for (const longhand of linkLonghands)
				expect(row.values.get(longhand)).toBe(lifted.values.get(longhand))
			for (const [longhand, declared] of [...row.preflight].filter(
				([candidateLonghand]) => !linkLonghands.has(candidateLonghand),
			)) {
				const category =
					declared === 'inherit'
						? 'inherit'
						: (declared.toLowerCase() === 'currentcolor' && longhand.endsWith('color')) ||
							  (declared === 'initial' && /^border-.*-color$/u.test(longhand))
							? 'currentcolor'
							: 'absolute'
				classes[category] += 1
				const expected =
					category === 'inherit'
						? row.parent.get(longhand)
						: category === 'currentcolor'
							? row.values.get('color')
							: plain.values.get(longhand)
				expect({
					element: row.name,
					longhand,
					declared,
					category,
					value: row.values.get(longhand),
				}).toEqual({ element: row.name, longhand, declared, category, value: expected })
				if (
					stripped.values.get(longhand) !== row.values.get(longhand) &&
					stripped.values.get(longhand) === lifted.values.get(longhand)
				)
					moved.push({ element: row.name, longhand })
			}
			for (const [longhand, declared] of row.reboot) {
				if (row.preflight.has(longhand)) continue
				const ratio = longhand === 'line-height' && /^\d+(?:\.\d+)?$/u.test(declared)
				const actual = ratio
					? Number(
							(
								parseFloat(requireValue(row.values.get(longhand))) /
								parseFloat(requireValue(row.values.get('font-size')))
							).toFixed(4),
						)
					: row.values.get(longhand)
				const expected = ratio ? Number(declared) : lifted.values.get(longhand)
				const reference = ratio
					? Number(
							(
								parseFloat(requireValue(lifted.values.get(longhand))) /
								parseFloat(requireValue(lifted.values.get('font-size')))
							).toFixed(4),
						)
					: lifted.values.get(longhand)
				expect({ element: row.name, longhand, value: actual }).toEqual({
					element: row.name,
					longhand,
					value: expected,
				})
				expect(reference).toBe(expected)
			}
			counts.push({ element: row.name, ...classes })
		}
		expect(moved).toContainEqual({ element: 'h1', longhand: 'font-size' })
		expect(moved).toContainEqual({ element: 'p', longhand: 'margin-bottom' })
		expect(counts.map((row) => row.element)).toEqual(PREFLIGHT_WITNESSES)
		const recipeRows = requireValue(readings[0])
		for (const row of recipeRows.filter((candidate) => /^h[1-6]$/u.test(candidate.name)))
			expect(row.values.get('color')).toBe('rgb(3, 7, 18)')
		const body = requireValue(recipeRows.find((row) => row.name === 'body'))
		expect(body.values.get('color')).toBe('rgb(3, 7, 18)')
		expect(body.values.get('background-color')).toBe('rgb(255, 255, 255)')
		expect(readings[4]?.find((row) => row.name === 'body')?.values.get('color')).toBe(
			'rgb(0, 0, 0)',
		)
		expect(recipeRows.find((row) => row.name === 'hr')?.values.get('opacity')).toBe('0.25')
		expect(recipeRows.find((row) => row.name === 'dt')?.values.get('font-weight')).toBe('700')
	})
	it('keeps preflight and thumbnail max-width and lets an unlayered consumer win', () => {
		const frame = createPreflightFrame(recipeRecord.recipe)
		try {
			const img = frame.document.createElement('img')
			frame.document.body.append(img)
			expect(readLonghands(img).get('max-width')).toBe('100%')
			img.className = 'img-thumbnail'
			expect(readLonghands(img).get('max-width')).toBe('100%')
			const override = new (requireValue(frame.document.defaultView).CSSStyleSheet)()
			override.replaceSync('img { max-width: 50% }')
			frame.document.adoptedStyleSheets = [...frame.document.adoptedStyleSheets, override]
			expect(readLonghands(img).get('max-width')).toBe('50%')
			frame.document.adoptedStyleSheets = frame.document.adoptedStyleSheets.filter(
				(sheet) => sheet !== override,
			)
			expect(readLonghands(img).get('max-width')).toBe('100%')
		} finally {
			frame.release()
		}
	})
})
import tuned from '../dist/src/tailwindcss/index.css?raw'
import recipeRecord from './fixtures/tailwindcss/recipe.json'
import propertyWitness from './fixtures/integration/sheet-properties.css?raw'

describe('compiled Tailwind compatibility recipe', () => {
	it('reads no shared utility rule and no source rule under the built sheet linked alone', () => {
		const readings = [tuned, recipeRecord.recipe].map((css, index) => {
			const composition = index === 0 ? 'linked alone' : 'recipe'
			const sheet = new CSSStyleSheet()
			sheet.replaceSync(css)
			const rules = scanSheetRules(sheet)
			const frame = createPreflightFrame(css)
			try {
				const element = frame.document.createElement('div')
				element.className = 'mt-3'
				const bare = frame.document.createElement('div')
				frame.document.body.append(element, bare)
				const utility = rules.flatMap(({ rule }) =>
					rule instanceof CSSStyleRule && rule.selectorText === '.mt-3'
						? [rule.style.getPropertyValue('margin-top')]
						: [],
				)
				const source = rules.filter(({ rule }) => /^@source\b/u.test(rule.cssText.trimStart()))
				const margin = readStyle(element, 'margin-top')
				const baseline = readStyle(bare, 'margin-top')
				for (const [property, value] of [
					['.mt-3 rule', utility],
					['@source rule', source.map(({ rule }) => rule.cssText)],
					['margin-top', margin],
					['bare margin-top', baseline],
				] as const)
					console.info(JSON.stringify({ composition, property, value }))
				return { utility, source, margin, baseline }
			} finally {
				frame.release()
			}
		})
		const alone = requireValue(readings[0])
		const recipe = requireValue(readings[1])
		expect(alone.utility).toEqual([])
		expect(alone.source).toEqual([])
		expect(tuned).toMatch(/@source not inline\("[^"]+"\);/u)
		const removed = tuned.replace(/@source not inline\("[^"]+"\);/u, '')
		expect(() => expect(removed).toMatch(/@source not inline\("[^"]+"\);/u)).toThrow('to match')
		expect(alone.margin).toBe(alone.baseline)
		expect(recipe.utility).toEqual(['calc(var(--spacing) * 3)'])
		expect(recipe.margin).toBe('12px')
		expect(recipe.margin).not.toBe(recipe.baseline)
	})
	describe('Tailwind consumer overrides', () => {
		let compiles: readonly string[] = []
		beforeAll(async () => {
			const outputs: string[] = []
			for (const sheet of ['', tuned]) {
				const compiler = await compile(`${LAYER_STATEMENT}\n@import 'tailwindcss';\n${sheet}`, {
					async loadStylesheet(id) {
						const sources: Readonly<Record<string, string>> = {
							tailwindcss: tailwindEntry,
							'./theme.css': tailwindTheme,
							'./preflight.css': preflight,
							'./utilities.css': tailwindUtilities,
						}
						return { path: id, base: '', content: requireValue(sources[id]) }
					},
				})
				outputs.push(compiler.build(['mt-3', 'mt-3!', 'dark:bg-black']))
			}
			compiles = outputs
		})
		it('reads a later unlayered important margin override over the recipe', () => {
			const margins = [
				[recipeRecord.recipe, '.mt-3 { margin-top: 2rem !important }'],
				[recipeRecord.recipe],
			].map((sheets) => readClassLonghands(['mt-3'], [640], sheets)[0]?.values.get('margin-top'))
			expect(margins).toEqual(['32px', '12px'])
			expect(() => expect(margins[1]).toBe('32px')).toThrow('expected')
			console.info('Important override control: expected 32px, received', margins[1])
		})
		it('reads mt-3! at 12px under both Tailwind faces and rejects its removed rule', () => {
			const readings = compiles.map((text, index) => {
				const sheets = index === 0 ? [built, text] : [text]
				const margin = readClassLonghands(['mt-3!'], [640], sheets)[0]?.values.get('margin-top')
				expect(text).toContain('.mt-3\\!')
				const removed = sheets.map((sheet) => sheet.replaceAll('.mt-3\\!', '.removed-margin'))
				const control = readClassLonghands(['mt-3!'], [640], removed)[0]?.values.get('margin-top')
				expect(control).toBe('0px')
				expect(() => expect(control).toBe('12px')).toThrow('expected')
				console.info('Important modifier control: expected 12px, received', control)
				return margin
			})
			expect(readings).toEqual(['12px', '12px'])
		})
		it('reads dark:bg-black from the color scheme and leaves the Bootstrap theme attribute independent', async () => {
			const session: unknown = cdp()
			if (!isCDPSender(session)) throw new Error('Color scheme reading requires Chromium')
			const recipe = requireValue(compiles[1])
			expect(recipe).toContain('(prefers-color-scheme: dark)')
			const readings: string[] = []
			const controls: string[] = []
			try {
				for (const scheme of ['dark', 'light']) {
					await session.send('Emulation.setEmulatedMedia', {
						features: [{ name: 'prefers-color-scheme', value: scheme }],
					})
					const frame = createPreflightFrame(recipe)
					try {
						frame.document.documentElement.setAttribute(
							'data-bs-theme',
							scheme === 'dark' ? 'light' : 'dark',
						)
						expect(
							requireValue(frame.document.defaultView).matchMedia('(prefers-color-scheme: dark)')
								.matches,
						).toBe(scheme === 'dark')
						const element = frame.document.createElement('div')
						element.className = 'dark:bg-black'
						frame.document.body.append(element)
						readings.push(readStyle(element, 'background-color'))
						element.className = ''
						const control = readStyle(element, 'background-color')
						expect(control).toBe('rgba(0, 0, 0, 0)')
						controls.push(control)
					} finally {
						frame.release()
					}
				}
				expect(readings).toEqual(['rgb(0, 0, 0)', 'rgba(0, 0, 0, 0)'])
				expect(() => expect(controls[0]).toBe('rgb(0, 0, 0)')).toThrow('expected')
				console.info('Dark utility control: expected rgb(0, 0, 0), received', controls[0])
			} finally {
				await session.send('Emulation.setEmulatedMedia', { features: [] })
			}
		})
	})
	it(
		'reads equal witness longhands in both raw composition orders and rejects a planted difference',
		() => {
			const names = comparisonRecord.shared
			const forward = readClassLonghands(names, RELATION_WIDTHS, [built, recipeRecord.unexcluded])
			const reverse = readClassLonghands(names, RELATION_WIDTHS, [recipeRecord.unexcluded, built])
			expect(forward.length).toBeGreaterThan(0)
			expect(reverse).toEqual(forward)
			const planted = readClassLonghands(
				['mt-3'],
				[640],
				[recipeRecord.unexcluded, built, '.mt-3 { opacity: .5 }'],
			)
			const original = forward.filter(({ name, width }) => name === 'mt-3' && width === 640)
			expect(original).toHaveLength(1)
			expect(planted[0]?.values.get('opacity')).toBe('0.5')
			expect(original[0]?.values.get('opacity')).toBe('1')
			expect(() => expect(planted).toEqual(original)).toThrow('to deeply equal')
			console.info('Composition order control: expected opacity 1, received 0.5')
		},
		// Rule R7: slowest 6,833.6 ms (task75-u9-integration-2) times 1.1637, rounded up to a second,
		// is 8,000 ms with no inner ceiling; the 15,000 ms Vitest default passes and stays explicit.
		15_000,
	)
	it('keeps hidden elements hidden and records the display utility departure', () => {
		const readings = [built, built + '\n' + recipeRecord.unexcluded, recipeRecord.recipe].map(
			(css) => {
				const frame = createPreflightFrame(css)
				try {
					const element = frame.document.createElement('div')
					element.hidden = true
					frame.document.body.append(element)
					const plain = readStyle(element, 'display')
					element.className = 'd-flex'
					const utility = readStyle(element, 'display')
					element.className = ''
					element.setAttribute('hidden', 'until-found')
					return {
						plain,
						utility,
						found: readStyle(element, 'display'),
						visibility: readStyle(element, 'content-visibility'),
					}
				} finally {
					frame.release()
				}
			},
		)
		expect(readings[0]).toMatchObject({ plain: 'none', utility: 'flex', found: 'none' })
		for (const reading of readings.slice(1))
			expect(reading).toMatchObject({ plain: 'none', utility: 'none' })
		expect(readings[2]?.found).not.toBe('none')
		expect(readings[2]?.visibility).toBe('hidden')
	})
	it('places properties below reset and rejects a separate Veneer sheet loaded first', () => {
		const readings = [false, true].map((separate) => {
			const earlier = separate ? adoptSheet(tuned) : undefined
			const adopted = adoptSheet(recipeRecord.recipe + '\n' + propertyWitness)
			const element = render('div', 'sheet-properties')
			try {
				return readStyle(element, 'text-indent')
			} finally {
				element.remove()
				adopted.release()
				earlier?.release()
			}
		})
		expect(readings).toEqual(['2px', '1px'])
		expect(readings[1]).not.toBe(readings[0])
	})
	it('reads preflight on bare headings, paragraphs, images, and lists and rejects a deleted base', () => {
		const sheet = new CSSStyleSheet()
		sheet.replaceSync(recipeRecord.recipe)
		expect(removeLayerBlocks(sheet, 'base')).toBeGreaterThan(0)
		const readings = [
			built,
			built + '\n' + recipeRecord.unexcluded,
			recipeRecord.recipe,
			Array.from(sheet.cssRules, (rule) => rule.cssText).join('\n'),
		].map((css) => {
			const frame = createPreflightFrame(css)
			try {
				const heading = mountPreflightElement(frame.document, 'h1')
				const paragraph = mountPreflightElement(frame.document, 'p')
				const image = mountPreflightElement(frame.document, 'img')
				const list = mountPreflightElement(frame.document, 'ul')
				return {
					heading: readStyle(heading, 'font-size'),
					paragraph: readStyle(paragraph, 'margin-bottom'),
					image: readStyle(image, 'display'),
					list: readStyle(list, 'list-style-type'),
				}
			} finally {
				frame.release()
			}
		})
		expect(readings[0]).toEqual({
			heading: '40px',
			paragraph: '16px',
			image: 'inline',
			list: 'disc',
		})
		expect(readings[1]).toEqual({
			heading: '40px',
			paragraph: '16px',
			image: 'block',
			list: 'none',
		})
		expect(readings[2]).toEqual({ heading: '16px', paragraph: '0px', image: 'block', list: 'none' })
		expect(readings[3]).toEqual(readings[0])
	})
	it('lets preflight auto height override a sized image attribute under both Tailwind faces', () => {
		const readings = []
		for (const text of [built, recipeRecord.unexcluded + '\n' + built, recipeRecord.recipe]) {
			const adopted = adoptSheet(text + '\n@layer bootstrap { .attribute-image { width: 96px } }')
			const fixture = render(
				`<img class="attribute-image" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='800' height='400'%3E%3C/svg%3E" alt="Grey hills" width="48" height="24">`,
			)
			try {
				readings.push(readStyle(requireValue(fixture.querySelector('img')), 'height'))
			} finally {
				fixture.remove()
				adopted.release()
			}
		}
		expect(readings).toEqual(['24px', '48px', '48px'])
	})
})

import { CLASS_NAMES } from '../src/core/index.js'
import comparisonRecord from './fixtures/tailwindcss/comparison.json'
import incompatibleRecord from './fixtures/tailwindcss/incompatible.json'
import builtStyles from '../dist/src/styles/index.css?raw'
import builtThemes from '../dist/src/styles/themes/index.css?raw'
import { collectLeaves, isIncompatibleRecord, RELATION_WIDTHS } from './setup.js'
import {
	collectLayerClasses,
	deriveClassDelta,
	deriveClassRelationship,
	deriveIncompatibleRows,
	readClassLonghands,
} from './setupStyles.js'

describe('computed Tailwind class relationships', () => {
	it('hides collapse show under the built sheet linked beside an unexcluded Tailwind compile', () => {
		const readings = [tuned + '\n' + recipeRecord.unexcluded, recipeRecord.recipe].map(
			(css, index) => {
				const value = requireValue(
					readClassLonghands(['collapse show'], [640], [css])[0],
				).values.get('visibility')
				console.info(
					JSON.stringify({
						composition: index === 0 ? 'linked beside' : 'recipe',
						property: 'visibility',
						value,
					}),
				)
				return value
			},
		)
		expect(readings[0]).toBe('collapse')
		expect(readings[1]).toBe('visible')
	})
	it('partitions shared names, pins raw-composition incompatibility, and gives utilities to Tailwind and components to Bootstrap', () => {
		const started = performance.now()
		const names = comparisonRecord.shared
		expect(names).toContain('text-center')
		expect(isIncompatibleRecord(incompatibleRecord)).toBe(true)
		expect(incompatibleRecord.bootstrap).toEqual(comparisonRecord.bootstrap)
		expect(incompatibleRecord.tailwindcss).toEqual(comparisonRecord.tailwindcss)
		expect(incompatibleRecord.widths).toEqual(RELATION_WIDTHS)
		const alone = readClassLonghands(names, RELATION_WIDTHS, [built])
		const tailwind = readClassLonghands(names, RELATION_WIDTHS, [recipeRecord.unexcluded])
		const exposed = readClassLonghands(names, RELATION_WIDTHS, [built, recipeRecord.unexcluded])
		const restored = readClassLonghands(names, RELATION_WIDTHS, [recipeRecord.recipe])
		const tunedAlone = readClassLonghands(names, RELATION_WIDTHS, [tuned])
		expect(alone).toHaveLength(names.length * RELATION_WIDTHS.length)
		const relationships = names.map((name) => ({
			name,
			...deriveClassRelationship(
				alone.filter((row) => row.name === name),
				tailwind.filter((row) => row.name === name),
			),
		}))
		const repeated = relationships
			.filter((row) => row.relationship === 'repeated')
			.map((row) => row.name)
		const drift = relationships.filter((row) => row.relationship === 'drift').map((row) => row.name)
		expect([...repeated, ...drift].sort()).toEqual(names)
		expect(repeated.filter((name) => drift.includes(name))).toEqual([])
		expect(() => expect([...repeated, ...drift, 'text-center'].sort()).toEqual(names)).toThrow(
			'to deeply equal',
		)
		expect(relationships.find((row) => row.name === 'text-center')).toEqual({
			name: 'text-center',
			relationship: 'repeated',
			overlap: ['text-align'],
		})
		expect(relationships.find((row) => row.name === 'mt-3')).toMatchObject({
			name: 'mt-3',
			relationship: 'drift',
			overlap: expect.arrayContaining(['margin-top']),
		})
		expect(relationships.find((row) => row.name === 'border')).toMatchObject({
			relationship: 'drift',
			overlap: expect.arrayContaining([
				'border-top-width',
				'border-right-width',
				'border-bottom-width',
				'border-left-width',
			]),
		})
		expect(relationships.find((row) => row.name === 'container')?.relationship).toBe('drift')
		expect(relationships.find((row) => row.name === 'collapse')).toEqual({
			name: 'collapse',
			relationship: 'drift',
			overlap: [],
		})
		for (const [readings, margin] of [
			[alone, '16px'],
			[tailwind, '12px'],
		] as const) {
			expect(
				deriveClassDelta(
					requireValue(readings.find((row) => row.name === 'mt-3' && row.width === 640)),
				).get('margin-top'),
			).toBe(margin)
		}
		const bootstrapBorder = deriveClassDelta(
			requireValue(alone.find((row) => row.name === 'border' && row.width === 640)),
		)
		const tailwindBorder = deriveClassDelta(
			requireValue(tailwind.find((row) => row.name === 'border' && row.width === 640)),
		)
		for (const side of ['top', 'right', 'bottom', 'left']) {
			expect(bootstrapBorder.has(`border-${side}-style`)).toBe(true)
			expect(bootstrapBorder.has(`border-${side}-color`)).toBe(true)
			expect(tailwindBorder.has(`border-${side}-style`)).toBe(false)
			expect(tailwindBorder.has(`border-${side}-color`)).toBe(false)
		}
		const live = deriveIncompatibleRows(alone, exposed)
		expect(live).toEqual(incompatibleRecord.rows)
		const incompatible = [...new Set(live.map((row) => row.name))]
		expect(incompatible.length).toBeGreaterThan(0)
		// Equal isolated deltas can still collide when composed: border-0 inherits preflight's style.
		expect(incompatible.filter((name) => repeated.includes(name))).toEqual(['border-0'])
		expect(() =>
			expect([...incompatible, 'text-center'].filter((name) => repeated.includes(name))).toEqual([
				'border-0',
			]),
		).toThrow('to deeply equal')
		expect(() =>
			expect([
				...incompatibleRecord.rows,
				{ name: 'text-center', longhand: 'opacity', width: 0, alone: '1', unexcluded: '0.5' },
			]).toEqual(live),
		).toThrow('to deeply equal')
		expect(() => expect(incompatibleRecord.rows.slice(1)).toEqual(live)).toThrow('to deeply equal')
		const controlAlone = readClassLonghands(['text-center'], [640], [built])
		const controlExposed = readClassLonghands(
			['text-center'],
			[640],
			[built, recipeRecord.unexcluded, '.text-center { opacity: .5 }'],
		)
		const added = deriveIncompatibleRows(controlAlone, controlExposed)
		expect(added).toContainEqual({
			name: 'text-center',
			longhand: 'opacity',
			width: 640,
			alone: '1',
			unexcluded: '0.5',
		})
		expect(() =>
			expect(added).toEqual(live.filter((row) => row.name === 'text-center' && row.width === 640)),
		).toThrow('to deeply equal')
		const utilities = new Set(
			collectLeaves(CLASS_NAMES.bootstrap.utilities).map(([, name]) => name),
		)
		const shared = names.filter((name) => utilities.has(name))
		const components = names.filter((name) => !utilities.has(name))
		expect(shared).toHaveLength(192)
		expect(components).toHaveLength(17)
		for (const [composition, readings] of [
			['bootstrap', alone],
			['unexcluded', exposed],
			['recipe', restored],
		] as const) {
			for (const [name, property, bootstrapValue, recipeValue] of [
				['w-25', 'width', '160px', '160px'],
				['w-100', 'width', '640px', '640px'],
				['top-50', 'top', '50%', '50%'],
				['start-100', 'inset-inline-start', '100%', '100%'],
			] as const) {
				const value = requireValue(
					readings.find((row) => row.name === name && row.width === 640),
				).values.get(property)
				console.info(JSON.stringify({ composition, property: `${name} ${property}`, value }))
				expect(value).toBe(composition === 'recipe' ? recipeValue : bootstrapValue)
			}
		}
		const declared = [recipeRecord.unexcluded, tuned].map((css) => {
			const sheet = new CSSStyleSheet()
			sheet.replaceSync(css)
			return flattenDeclarations(sheet)
		})
		for (const [index, row] of restored.entries()) {
			const reference = requireValue(
				(utilities.has(row.name) &&
				!/^(?:[wh]-(?:25|50|75|100)|(?:top|bottom|start|end)-(?:50|100))$/u.test(row.name)
					? tailwind
					: tunedAlone)[index],
			)
			const supplied = requireValue(declared[1]).filter(
				(entry) => utilities.has(row.name) && entry.selector === `.${row.name}`,
			)
			// A utility can be inert only on its reference baseline, such as border-black on black.
			const delta = new Set([
				...deriveClassDelta(row).keys(),
				...deriveClassDelta(reference).keys(),
				...requireValue(declared[0])
					.filter(
						(entry) =>
							utilities.has(row.name) &&
							entry.selector === `.${row.name}` &&
							!entry.property.startsWith('--'),
					)
					.map((entry) => entry.property),
				...supplied.map((entry) => entry.property),
			])
			for (const longhand of delta)
				expect({
					name: row.name,
					width: row.width,
					longhand,
					value: row.values.get(longhand),
				}).toEqual({
					name: row.name,
					width: row.width,
					longhand,
					value: (supplied.some(
						(entry) => entry.property === (PHYSICAL_LONGHANDS[longhand] ?? longhand),
					)
						? requireValue(tunedAlone[index])
						: reference
					).values.get(longhand),
				})
		}
		expect(
			exposed.find((row) => row.name === 'mt-3' && row.width === 640)?.values.get('margin-top'),
		).toBe('16px')
		expect(
			restored.find((row) => row.name === 'mt-3' && row.width === 640)?.values.get('margin-top'),
		).toBe('12px')
		expect(() => expect(exposed).toEqual(alone)).toThrow('to deeply equal')
		expect(performance.now() - started).toBeLessThan(60000)
	}, 60000)

	it('keeps collapse show visible under the recipe and reads collapse visibility with the rule exposed', () => {
		const alone = readClassLonghands(['collapse show'], RELATION_WIDTHS, [tuned])
		const restored = readClassLonghands(['collapse show'], RELATION_WIDTHS, [recipeRecord.recipe])
		const exposed = readClassLonghands(['collapse show'], RELATION_WIDTHS, [
			built,
			recipeRecord.unexcluded,
		])
		expect(restored.map(deriveClassDelta)).toEqual(alone.map(deriveClassDelta))
		expect(
			restored.every(
				(row) =>
					row.values.get('display') === 'block' && row.values.get('visibility') === 'visible',
			),
		).toBe(true)
		expect(exposed.every((row) => row.values.get('visibility') === 'collapse')).toBe(true)
		expect(() => expect(exposed).toEqual(alone)).toThrow('to deeply equal')
	})

	it('keeps every pair of built sheets disjoint in each shared layer', () => {
		const sheets = [built, tuned, builtStyles, builtThemes].map((text, index) => {
			const sheet = new CSSStyleSheet()
			sheet.replaceSync(text)
			return { sheet, layers: collectLayerClasses(sheet), owned: requireValue(SHEET_LAYERS[index]) }
		})
		const measured = []
		for (const [index, left] of sheets.entries()) {
			for (const [offset, right] of sheets.slice(index + 1).entries()) {
				if (index === 0 && index + offset + 1 === 1) continue
				for (const layer of left.owned) {
					if (!right.owned.includes(layer)) continue
					const names = left.layers.get(layer) ?? []
					measured.push({ left: index, right: index + offset + 1, layer })
					expect(names.filter((name) => right.layers.get(layer)?.includes(name))).toEqual([])
					const control = `@layer ${layer} { .relations-control { opacity: .5 } }`
					const a = left.sheet.insertRule(control, left.sheet.cssRules.length)
					const b = right.sheet.insertRule(control, right.sheet.cssRules.length)
					const planted = collectLayerClasses(left.sheet)
						.get(layer)
						?.filter((name) => collectLayerClasses(right.sheet).get(layer)?.includes(name))
					expect(planted).toEqual(['relations-control'])
					left.sheet.deleteRule(a)
					right.sheet.deleteRule(b)
				}
			}
		}
		expect(measured).toContainEqual({ left: 2, right: 3, layer: 'theme' })
		expect(measured.some((pair) => pair.left === 0 && pair.right === 1)).toBe(false)
		const alternatives = requireValue(sheets[0]).layers.get('bootstrap') ?? []
		expect(
			alternatives.filter((name) => sheets[1]?.layers.get('bootstrap')?.includes(name)).length,
		).toBeGreaterThan(0)
	})
	it('reads a composed border modifier as solid on both sides', () => {
		const alone = readClassLonghands(['border border-2'], [640], [built])
		const exposed = readClassLonghands(['border border-2'], [640], [built, recipeRecord.unexcluded])
		expect(alone[0]?.values.get('border-top-style')).toBe('solid')
		expect(exposed[0]?.values.get('border-top-style')).toBe('solid')
		const bare = readClassLonghands(['border-2'], [640], [built])
		expect(bare[0]?.values.get('border-top-style')).toBe('none')
		const recipe = readClassLonghands(['border-2'], [640], [recipeRecord.recipe])
		expect(recipe[0]?.values.get('border-top-style')).toBe('solid')
	})
	it('reads the Bootstrap important utility winning beside the recipe', () => {
		const margins = [[built, recipeRecord.recipe], [recipeRecord.recipe], [built]].map((sheets) =>
			readClassLonghands(['mt-3'], [640], sheets)[0]?.values.get('margin-top'),
		)
		expect(margins).toEqual(['16px', '12px', '16px'])
	})
	it('pins the recipe CSSOM declaration sequence to the tuned sheet with the measured merge', async () => {
		const expected = new CSSStyleSheet()
		expected.replaceSync(tuned)
		const recipe = new CSSStyleSheet()
		recipe.replaceSync(recipeRecord.recipe)
		for (const layer of ['properties', 'theme', 'components', 'utilities'])
			removeLayerBlocks(recipe, layer)
		for (let index = recipe.cssRules.length - 1; index >= 0; index -= 1)
			if (recipe.cssRules[index] instanceof CSSPropertyRule) recipe.deleteRule(index)
		// Match Tailwind's own blocks so Veneer's base restoration stays in sequence.
		const unexcluded = new CSSStyleSheet()
		unexcluded.replaceSync(recipeRecord.unexcluded)
		const preflightBlocks = Array.from(unexcluded.cssRules).filter(
			(rule) => rule instanceof CSSLayerBlockRule && rule.name === 'base',
		)
		expect(preflightBlocks.length).toBeGreaterThan(0)
		for (const block of preflightBlocks) {
			const index = Array.from(recipe.cssRules).findIndex((rule) => rule.cssText === block.cssText)
			expect(index).toBeGreaterThanOrEqual(0)
			recipe.deleteRule(index)
		}
		const rewrites = [
			{
				context: '',
				layer: 'bootstrap',
				selector: '.dropstart .dropdown-toggle::after',
				property: 'display',
				value: 'inline-block',
				priority: '',
			},
		]
		const rows = flattenDeclarations(expected)
		const omitted = rows.filter((row) =>
			rewrites.some((rewrite) => JSON.stringify(rewrite) === JSON.stringify(row)),
		)
		expect(omitted).toEqual(rewrites)
		// Tailwind merges adjacent layer blocks when it inlines the sheet, which moves Veneer's
		// base-layer restoration against its neighbors; the Tailwind face proofs pin that block's
		// own placement, so the sequence pin reads the base rows as a set and every other row in order.
		const isBase = (row: { readonly layer: string | undefined }) => row.layer === 'base'
		const remainder = rows.filter((row) => !omitted.includes(row) && !isBase(row))
		const received = flattenDeclarations(recipe)
		expect(received.filter(isBase)).toEqual(rows.filter(isBase))
		expect(received.filter((row) => !isBase(row))).toEqual(remainder)
		for (const form of ['theme', 'prefix']) {
			const compiler = await compile(
				`${LAYER_STATEMENT}\n@import 'tailwindcss'${form === 'prefix' ? ' prefix(tw)' : ''};\n${tuned}${form === 'theme' ? '\n@theme { --spacing: 0.5rem; }' : ''}`,
				{
					async loadStylesheet(id) {
						const sources: Readonly<Record<string, string>> = {
							tailwindcss: tailwindEntry,
							'./theme.css': tailwindTheme,
							'./preflight.css': preflight,
							'./utilities.css': tailwindUtilities,
						}
						return { path: id, base: '', content: requireValue(sources[id]) }
					},
				},
			)
			const compiled = new CSSStyleSheet()
			compiled.replaceSync(
				compiler.build(
					recipeRecord.candidates.map((name) => (form === 'prefix' ? 'tw:' + name : name)),
				),
			)
			for (const layer of ['properties', 'theme', 'base', 'components', 'utilities'])
				removeLayerBlocks(compiled, layer)
			for (let index = compiled.cssRules.length - 1; index >= 0; index -= 1)
				if (compiled.cssRules[index] instanceof CSSPropertyRule) compiled.deleteRule(index)
			expect(flattenDeclarations(compiled)).toEqual(remainder)
			console.info(
				'M2 recipe sequence',
				JSON.stringify({ form, declarations: remainder.length, equal: true }),
			)
		}
		expected.insertRule(
			'@layer bootstrap { .sequence-control { opacity: .5 } }',
			expected.cssRules.length,
		)
		const planted = flattenDeclarations(expected).filter(
			(row) => !rewrites.some((rewrite) => JSON.stringify(rewrite) === JSON.stringify(row)),
		)
		expect(flattenDeclarations(recipe)).not.toEqual(planted)
	})
})

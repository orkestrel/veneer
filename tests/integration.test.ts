import { createTeardown, requireValue } from '@orkestrel/test'
import { readStyle, readToken, render } from '@orkestrel/test/browser'
import { afterEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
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
import { isPreflightRecord, LAYER_STATEMENT } from './setup.js'
import {
	collectElementNames,
	collectPreflightPseudos,
	collectPreflightRows,
	createPreflightFrame,
	readLonghands,
	readPreflightValues,
} from './setupStyles.js'

describe('preflight reset drift', () => {
	it('pins the live moved rows in both directions with planted and removed controls', () => {
		expect(isPreflightRecord(preflightRecord)).toBe(true)
		expect(preflightRecord.elements).toEqual(collectElementNames(reboot + '\n' + preflight))
		expect(preflightRecord.pseudos).toEqual(collectPreflightPseudos(preflight))
		const live = collectPreflightRows(built, preflight, reboot)
		expect(live).toEqual(preflightRecord.rows)
		expect(() =>
			expect([
				...preflightRecord.rows,
				{ element: 'div', longhand: 'opacity', alone: '1', preflight: '.5' },
			]).toEqual(live),
		).toThrow('to deeply equal')
		expect(() => expect(preflightRecord.rows.slice(1)).toEqual(live)).toThrow('to deeply equal')
		expect(live.every((row) => row.alone !== row.preflight)).toBe(true)
	})
	it('restores every recorded longhand with base revert counters and fails with counters stripped', () => {
		const cascade = `${LAYER_STATEMENT}\n${built}\n@layer base { ${preflight} }`
		const counters = preflightRecord.rows
			.map(
				(row) =>
					`${row.element}${'pseudo' in row ? row.pseudo : ''} { ${row.longhand}: revert-layer }`,
			)
			.join('\n')
		const restored = readPreflightValues(
			preflightRecord.rows,
			`${cascade}\n@layer base { ${counters} }`,
		)
		const alone = preflightRecord.rows.map((row) => row.alone)
		expect(restored).toEqual(alone)
		const stripped = readPreflightValues(preflightRecord.rows, cascade)
		expect(stripped).toEqual(preflightRecord.rows.map((row) => row.preflight))
		expect(stripped.every((value, index) => value !== alone[index])).toBe(true)
		expect(() => expect(stripped).toEqual(alone)).toThrow('to deeply equal')
	})
	it('keeps the thumbnail max-width beside a counter and lets an unlayered consumer win', () => {
		const frame = createPreflightFrame(
			`${LAYER_STATEMENT}\n${built}\n@layer base { ${preflight} img { max-width: revert-layer } }`,
		)
		try {
			const img = frame.document.createElement('img')
			frame.document.body.append(img)
			expect(readLonghands(img).get('max-width')).toBe('none')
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
import compatibility from '../dist/src/tailwindcss/index.css?raw'
import recipeRecord from './fixtures/tailwindcss/recipe.json'
import propertyWitness from './fixtures/integration/sheet-properties.css?raw'

describe('compiled Tailwind compatibility recipe', () => {
	it('keeps hidden elements hidden and records the display utility departure', () => {
		const readings = []
		for (const text of [
			built,
			built + '\n' + recipeRecord.recipe,
			built +
				'\n' +
				recipeRecord.recipe +
				'\n@layer base { [hidden]:where(:not([hidden=until-found])) { display: revert !important } }',
		]) {
			const frame = createPreflightFrame(text)
			try {
				const element = frame.document.createElement('div')
				element.hidden = true
				frame.document.body.append(element)
				const plain = readStyle(element, 'display')
				element.className = 'd-flex'
				readings.push({ plain, utility: readStyle(element, 'display') })
			} finally {
				frame.release()
			}
		}
		expect(readings[0]).toEqual({ plain: 'none', utility: 'flex' })
		expect(readings[1]).toEqual({ plain: 'none', utility: 'none' })
		expect(readings[2]).toEqual({ plain: 'block', utility: 'block' })
	})
	it('places properties below reset and rejects a separate Veneer sheet loaded first', () => {
		const readings = [false, true].map((separate) => {
			const earlier = separate ? adoptSheet(compatibility) : undefined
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
	it('restores bare images and lists to lifted Bootstrap and rejects a removed mirror', () => {
		const readings = []
		const mirrors = []
		for (const text of [
			built,
			built + '\n' + recipeRecord.recipe,
			built + '\n' + recipeRecord.recipe,
		]) {
			const adopted = adoptSheet(text)
			const image = render('img', '')
			const list = render('ul', '')
			try {
				if (readings.length === 2) {
					const indices = Array.from(adopted.sheet.cssRules).flatMap((rule, index) =>
						rule instanceof CSSLayerBlockRule && rule.name === 'base' ? [index] : [],
					)
					mirrors.push(...indices)
					adopted.sheet.deleteRule(requireValue(indices.at(-1)))
				}
				readings.push({
					image: readStyle(image, 'display'),
					list: readStyle(list, 'list-style-type'),
				})
			} finally {
				image.remove()
				list.remove()
				adopted.release()
			}
		}
		expect(mirrors).toHaveLength(2)
		expect(readings[0]).toEqual({ image: 'inline', list: 'disc' })
		expect(readings[1]).toEqual(readings[0])
		expect(readings[2]).toEqual({ image: 'block', list: 'none' })
		expect(readings[2]).not.toEqual(readings[0])
	})
	it('keeps the height attribute of a sized image under the recipe and rejects a revert mirror', () => {
		const readings = []
		for (const text of [
			built,
			built + '\n' + recipeRecord.recipe,
			built + '\n' + recipeRecord.recipe + '\n@layer base { img { height: revert } }',
		]) {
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
		expect(readings).toEqual(['24px', '24px', '48px'])
	})
	it('keeps a reset layer value under the recipe and rejects a revert mirror', () => {
		const earlier = '\n@layer reset { img { display: block } ul { list-style-type: square } }'
		const readings = []
		for (const text of [
			built + earlier,
			built + '\n' + recipeRecord.recipe + earlier,
			built +
				'\n' +
				recipeRecord.recipe +
				earlier +
				'\n@layer base { img { display: revert } ul { list-style: revert } }',
		]) {
			const adopted = adoptSheet(text)
			const image = render('img', '')
			const list = render('ul', '')
			try {
				readings.push({
					image: readStyle(image, 'display'),
					list: readStyle(list, 'list-style-type'),
				})
			} finally {
				image.remove()
				list.remove()
				adopted.release()
			}
		}
		expect(readings).toEqual([
			{ image: 'block', list: 'square' },
			{ image: 'block', list: 'square' },
			{ image: 'inline', list: 'disc' },
		])
	})
})

import comparisonRecord from './fixtures/tailwindcss/comparison.json'
import incompatibleRecord from './fixtures/tailwindcss/incompatible.json'
import builtStyles from '../dist/src/styles/index.css?raw'
import builtThemes from '../dist/src/styles/themes/index.css?raw'
import { isIncompatibleRecord, RELATION_WIDTHS } from './setup.js'
import {
	collectLayerClasses,
	deriveClassDelta,
	deriveClassRelationship,
	deriveIncompatibleRows,
	readClassLonghands,
} from './setupStyles.js'

describe('computed Tailwind class relationships', () => {
	it('partitions every shared name, pins incompatible rows both ways, and restores every carrier under the recipe', () => {
		const started = performance.now()
		const names = comparisonRecord.shared
		expect(names).toContain('text-center')
		expect(isIncompatibleRecord(incompatibleRecord)).toBe(true)
		expect(incompatibleRecord.bootstrap).toEqual(comparisonRecord.bootstrap)
		expect(incompatibleRecord.tailwindcss).toEqual(comparisonRecord.tailwindcss)
		expect(incompatibleRecord.widths).toEqual(RELATION_WIDTHS)
		const alone = readClassLonghands(names, RELATION_WIDTHS, [built])
		const tailwind = readClassLonghands(names, RELATION_WIDTHS, [recipeRecord.unexcluded])
		const exposed = readClassLonghands(names, RELATION_WIDTHS, [
			built,
			recipeRecord.unexcluded,
			compatibility,
		])
		const restored = readClassLonghands(names, RELATION_WIDTHS, [built, recipeRecord.recipe])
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
		expect(incompatible.filter((name) => !drift.includes(name))).toEqual([])
		expect(() =>
			expect([...incompatible, 'text-center'].filter((name) => !drift.includes(name))).toEqual([]),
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
			[built, recipeRecord.unexcluded, compatibility, '.text-center { opacity: .5 }'],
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
		expect(restored).toEqual(alone)
		expect(() => expect(exposed).toEqual(alone)).toThrow('to deeply equal')
		expect(performance.now() - started).toBeLessThan(60000)
	}, 60000)

	it('restores every preflight row under the compiled recipe and exposes the row when its mirror is stripped', () => {
		const alone = preflightRecord.rows.map((row) => row.alone)
		const restored = readPreflightValues(preflightRecord.rows, built + '\n' + recipeRecord.recipe)
		expect(restored).toEqual(alone)
		const sheet = new CSSStyleSheet()
		sheet.replaceSync(recipeRecord.recipe)
		const mirrors = Array.from(sheet.cssRules).flatMap((rule, index) =>
			rule instanceof CSSLayerBlockRule && rule.name === 'base' ? [index] : [],
		)
		expect(mirrors).toHaveLength(2)
		sheet.deleteRule(requireValue(mirrors.at(-1)))
		const stripped = readPreflightValues(
			preflightRecord.rows,
			built + '\n' + Array.from(sheet.cssRules, (rule) => rule.cssText).join('\n'),
		)
		expect(stripped).toEqual(preflightRecord.rows.map((row) => row.preflight))
		expect(() => expect(stripped).toEqual(alone)).toThrow('to deeply equal')
	})

	it('keeps collapse show visible under the recipe and reads collapse visibility with the rule exposed', () => {
		const alone = readClassLonghands(['collapse show'], RELATION_WIDTHS, [built])
		const restored = readClassLonghands(['collapse show'], RELATION_WIDTHS, [
			built,
			recipeRecord.recipe,
		])
		const exposed = readClassLonghands(['collapse show'], RELATION_WIDTHS, [
			built,
			recipeRecord.unexcluded,
			compatibility,
		])
		expect(restored).toEqual(alone)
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
		const sheets = [built, compatibility, builtStyles, builtThemes].map((text, index) => {
			const sheet = new CSSStyleSheet()
			sheet.replaceSync(text)
			return { sheet, layers: collectLayerClasses(sheet), owned: requireValue(SHEET_LAYERS[index]) }
		})
		const measured = []
		for (const [index, left] of sheets.entries()) {
			for (const [offset, right] of sheets.slice(index + 1).entries()) {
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
	})
	it('reads a composed border modifier as solid on both sides', () => {
		const alone = readClassLonghands(['border border-2'], [640], [built])
		const exposed = readClassLonghands(
			['border border-2'],
			[640],
			[built, recipeRecord.unexcluded, compatibility],
		)
		expect(alone[0]?.values.get('border-top-style')).toBe('solid')
		expect(exposed[0]?.values.get('border-top-style')).toBe('solid')
		const bare = readClassLonghands(['border-2'], [640], [built])
		expect(bare[0]?.values.get('border-top-style')).toBe('none')
	})
})

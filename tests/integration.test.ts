import { createTeardown, requireValue } from '@orkestrel/test'
import { adoptSheet, readLayerNames, readStyle, readToken, render } from '@orkestrel/test/browser'
import { afterEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import built from '../dist/src/bootstrap/index.css?raw'
import builtStyles from '../dist/src/styles/index.css?raw'
import builtThemes from '../dist/src/styles/themes/index.css?raw'
import builtOnehalf from '../dist/src/onehalf/index.css?raw'
import builtHighcontrast from '../dist/src/highcontrast/index.css?raw'
import highcontrastFixture from './fixtures/styles/highcontrast.json'
import onehalfFixture from './fixtures/styles/onehalf.json'
import bundled from './fixtures/bootstrap/bundled.scss?inline'
import collisions from './fixtures/integration/collisions.html?raw'
import keyframes from './fixtures/integration/consumer-keyframes.css?raw'
import bootstrap from './fixtures/integration/bootstrap.scss?inline'
import styles from './fixtures/integration/styles.scss?inline'
import themes from './fixtures/integration/themes.scss?inline'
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
import { collectLayerClasses } from './setupStyles.js'

const teardown = createTeardown()
describe('cross-face composition', () => {
	afterEach(() => teardown.destroy())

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

	it('resolves the same cascade in all 6 sheet permutations', async () => {
		const faces = [bootstrap, styles, themes]
		const orders = faces.flatMap((first) =>
			faces
				.filter((face) => face !== first)
				.map((second) => [
					first,
					second,
					requireValue(faces.find((face) => face !== first && face !== second)),
				]),
		)
		expect(orders).toHaveLength(6)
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
				expect(readStyle(probe, 'margin-top')).toBe('3px')
				expect(readStyle(probe, 'padding-top')).toBe('5px')
			} finally {
				await teardown.destroy()
			}
		}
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

	describe.each([false, true])('normal overrides (Bootstrap first: %s)', (first) => {
		it.each([0, 1, 2])(
			'lets an unlayered rule beat both faces (consumer position: %s)',
			(position) => {
				const order = first ? [bootstrap, styles] : [styles, bootstrap]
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
			'rejects an elements rule over surfaces (consumer position: %s)',
			(position) => {
				const order = first ? [bootstrap, styles] : [styles, bootstrap]
				order.splice(position, 0, elements)
				for (const text of order) {
					const adopted = adoptSheet(text)
					teardown.add(() => adopted.release())
				}
				const probe = render('div', 'probe')
				teardown.add(() => probe.remove())
				expect(readStyle(probe, 'margin-top')).toBe('3px')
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

describe('built sheet layers', () => {
	afterEach(() => teardown.destroy())

	it('keeps every pair of built sheets disjoint in each shared layer', () => {
		const sheets = [built, builtStyles, builtThemes, builtOnehalf, builtHighcontrast].map(
			(text, index) => {
				const sheet = new CSSStyleSheet()
				sheet.replaceSync(text)
				return {
					sheet,
					layers: collectLayerClasses(sheet),
					owned: requireValue(SHEET_LAYERS[index]),
				}
			},
		)
		const measured = []
		for (const [index, left] of sheets.entries()) {
			for (const [offset, right] of sheets.slice(index + 1).entries()) {
				for (const layer of left.owned.filter((name) => right.owned.includes(name))) {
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
		expect(measured).toContainEqual({ left: 1, right: 2, layer: 'theme' })
		expect(measured).toContainEqual({ left: 1, right: 3, layer: 'theme' })
		expect(measured).toContainEqual({ left: 1, right: 4, layer: 'theme' })
		expect(measured).toContainEqual({ left: 2, right: 3, layer: 'theme' })
		expect(measured).toContainEqual({ left: 2, right: 4, layer: 'theme' })
		expect(measured).toContainEqual({ left: 3, right: 4, layer: 'theme' })
	})

	it.each(['light', 'dark'] as const)(
		'resolves nested default and onehalf subtrees inside a highcontrast %s subtree to their own built values',
		(mode) => {
			for (const text of [built, builtStyles, builtThemes, builtOnehalf, builtHighcontrast]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const fixture = render(`
				<div data-vn-theme="highcontrast" data-bs-theme="${mode}">
					<div data-vn-theme="default" data-bs-theme="light"></div>
					<div data-vn-theme="default" data-bs-theme="dark"></div>
					<div data-vn-theme="onehalf" data-bs-theme="light"></div>
					<div data-vn-theme="onehalf" data-bs-theme="dark"></div>
				</div>
				<div data-vn-theme="default" data-bs-theme="light"></div>
				<div data-vn-theme="default" data-bs-theme="dark"></div>
				<div data-vn-theme="onehalf" data-bs-theme="light"></div>
				<div data-vn-theme="onehalf" data-bs-theme="dark"></div>
			`)
			teardown.add(() => fixture.remove())
			const [outer, defaultLight, defaultDark, onehalfLight, onehalfDark] = Array.from(
				fixture.children,
			)
			const [nestedDefaultLight, nestedDefaultDark, nestedOnehalfLight, nestedOnehalfDark] =
				Array.from(requireValue(outer).children)
			const names = Object.keys(highcontrastFixture.light)
			const highcontrastExpected: Readonly<Record<string, string>> = highcontrastFixture[mode]
			const onehalfExpected: Readonly<Record<'light' | 'dark', Readonly<Record<string, string>>>> =
				onehalfFixture
			expect(readToken(requireValue(outer), '--bs-primary')).toBe(
				highcontrastExpected['--bs-primary'],
			)
			expect(readToken(requireValue(nestedOnehalfLight), '--bs-primary')).toBe(
				onehalfExpected.light['--bs-primary'],
			)
			expect(readToken(requireValue(nestedOnehalfDark), '--bs-primary')).toBe(
				onehalfExpected.dark['--bs-primary'],
			)
			for (const [nested, standalone, label] of [
				[nestedDefaultLight, defaultLight, 'default light'],
				[nestedDefaultDark, defaultDark, 'default dark'],
				[nestedOnehalfLight, onehalfLight, 'onehalf light'],
				[nestedOnehalfDark, onehalfDark, 'onehalf dark'],
			] as const) {
				expect(
					names.filter(
						(name) =>
							readStyle(requireValue(nested), name) !== readStyle(requireValue(standalone), name),
					),
					`${mode} -> ${label}`,
				).toEqual([])
			}
		},
	)
})

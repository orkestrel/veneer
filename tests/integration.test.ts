import { createTeardown, requireValue } from '@orkestrel/test'
import { readStyle, readToken, render } from '@orkestrel/test/browser'
import { afterEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import built from '/dist/src/bootstrap/index.css?raw'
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
import { BOOTSTRAP_WITNESSES, LAYER_ORDER } from './setup.js'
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

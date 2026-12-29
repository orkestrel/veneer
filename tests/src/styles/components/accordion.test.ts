import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import themes from '../../../../dist/src/onehalf/index.css?raw'
import partial from '../../../../src/styles/components/_accordion.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import {
	adoptSheet,
	measureContrast,
	parseCSSColor,
	readStyle,
	render,
} from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { CONTRAST_LOOKS } from '../../../setupBrowser.js'
import { readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()
const PLUS = "d='M8 2v12M2 8h12'"
const MINUS = "d='M2 8h12'"
const [CLOSED, OPEN] = [' collapsed', ''].map(
	(name) =>
		`<h4 class="accordion-header"><button type="button" class="accordion-button${name}">Claims</button></h4>`,
)

describe('accordion components', () => {
	afterEach(() => teardown.destroy())

	it('names the plus and writes the accordion component partial in one components block, beside a planted bootstrap control', () => {
		expect(CLASS_NAMES.veneer.components.accordion.plus).toBe('accordion-plus')
		const control = partial.replace('@layer components', '@layer bootstrap')
		expect(control).not.toBe(partial)
		const readings = [partial, control].map((text) => {
			const adopted = adoptSheet(text)
			try {
				return {
					blocks: readAtPlacement(adopted.sheet),
					layers: [...new Set(readPlacement(adopted.sheet).map(({ layer }) => layer))],
				}
			} finally {
				adopted.release()
			}
		})
		expect(readings).toEqual(
			['components', 'bootstrap'].map((name) => ({
				blocks: [{ keyword: '@layer', name, layer: undefined }],
				layers: [name],
			})),
		)
	})

	it.each(CONTRAST_LOOKS)(
		'draws a plus on a closed header and an unturned minus on an open one over 3:1, and keeps the chevron of a stock accordion inside it, in $name',
		(look) => {
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const pack = look.pack ? ' data-vn-theme="onehalf"' : ''
			const fixture = render(
				`<div data-bs-theme="${look.mode}"${pack}><div class="accordion accordion-plus"><div class="accordion-item">${CLOSED}</div><div class="accordion-item">${OPEN}<div class="accordion-collapse collapse show"><div class="accordion-body"><div class="accordion"><div class="accordion-item">${CLOSED}</div><div class="accordion-item">${OPEN}</div></div></div></div></div></div></div>`,
			)
			teardown.add(() => fixture.remove())
			const readings = Array.from(fixture.querySelectorAll('button'), (button) => {
				// The transition of the turn would otherwise hold the first frame.
				for (const turn of button.getAnimations({ subtree: true })) turn.finish()
				const image = decodeURIComponent(readStyle(button, 'background-image', '::after'))
				const ink = requireValue(/(?:stroke|fill)='(#[\da-f]{6})'/u.exec(image)?.[1])
				return {
					marks: [PLUS, MINUS].map((path) => image.includes(path)),
					turned: readStyle(button, 'transform', '::after') !== 'none',
					clear:
						measureContrast(
							requireValue(parseCSSColor(ink)),
							requireValue(parseCSSColor(readStyle(button, 'background-color'))),
						) >= 3,
				}
			})
			expect(readings).toStrictEqual([
				{ marks: [true, false], turned: false, clear: true },
				{ marks: [false, true], turned: false, clear: true },
				{ marks: [false, false], turned: false, clear: true },
				{ marks: [false, false], turned: true, clear: true },
			])
		},
	)

	it('paints the plus and minus in the ink of the nearest color mode when the mode sits on the accordion, on an ancestor, or on a light part inside a dark one', () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const items = `<div class="accordion-item">${CLOSED}</div><div class="accordion-item">${OPEN}</div>`
		const nests = [
			{
				label: 'dark on accordion',
				markup: `<div class="accordion accordion-plus" data-bs-theme="dark">${items}</div>`,
				inks: ['#6ea8fe', '#6ea8fe'],
			},
			{
				label: 'dark on ancestor',
				markup: `<div data-bs-theme="dark"><div class="accordion accordion-plus">${items}</div></div>`,
				inks: ['#6ea8fe', '#6ea8fe'],
			},
			{
				label: 'light inside dark',
				markup: `<div data-bs-theme="dark"><div data-bs-theme="light"><div class="accordion accordion-plus">${items}</div></div></div>`,
				inks: ['#212529', '#052c65'],
			},
			{
				label: 'light on accordion inside dark',
				markup: `<div data-bs-theme="dark"><div class="accordion accordion-plus" data-bs-theme="light">${items}</div></div>`,
				inks: ['#212529', '#052c65'],
			},
			{
				label: 'dark inside light inside dark',
				markup: `<div data-bs-theme="dark"><div data-bs-theme="light"><div data-bs-theme="dark"><div class="accordion accordion-plus">${items}</div></div></div></div>`,
				inks: ['#6ea8fe', '#6ea8fe'],
			},
		]
		const fixture = render(nests.map(({ markup }) => markup).join(''))
		teardown.add(() => fixture.remove())
		const results = Array.from(fixture.querySelectorAll('.accordion-plus'), (accordion, index) => {
			const buttons = Array.from(accordion.querySelectorAll('button'), (button) => {
				for (const turn of button.getAnimations({ subtree: true })) turn.finish()
				const image = decodeURIComponent(readStyle(button, 'background-image', '::after'))
				const ink = requireValue(/stroke='(#[\da-f]{6})'/u.exec(image)?.[1])
				return {
					ink,
					clear:
						measureContrast(
							requireValue(parseCSSColor(ink)),
							requireValue(parseCSSColor(readStyle(button, 'background-color'))),
						) >= 3,
				}
			})
			return {
				label: requireValue(nests[index]).label,
				inks: buttons.map(({ ink }) => ink),
				clear: buttons.map(({ clear }) => clear),
			}
		})
		expect(results).toStrictEqual(
			nests.map(({ label, inks }) => ({ label, inks, clear: [true, true] })),
		)
	})

	it('paints the plus and minus in dark ink where data-bs-theme="dark" sits on the item, on the header, or on the button itself, and returns to light ink inside a dark accordion', () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const cases = [
			{
				label: 'dark on item',
				markup: `<div class="accordion accordion-plus"><div class="accordion-item" data-bs-theme="dark">${CLOSED}</div><div class="accordion-item" data-bs-theme="dark">${OPEN}</div></div>`,
				inks: ['#6ea8fe', '#6ea8fe'],
			},
			{
				label: 'dark on header',
				markup:
					'<div class="accordion accordion-plus"><div class="accordion-item"><h4 class="accordion-header" data-bs-theme="dark"><button type="button" class="accordion-button collapsed">Claims</button></h4></div><div class="accordion-item"><h4 class="accordion-header" data-bs-theme="dark"><button type="button" class="accordion-button">Claims</button></h4></div></div>',
				inks: ['#6ea8fe', '#6ea8fe'],
			},
			{
				label: 'dark on button',
				markup:
					'<div class="accordion accordion-plus"><div class="accordion-item"><h4 class="accordion-header"><button type="button" class="accordion-button collapsed" data-bs-theme="dark">Claims</button></h4></div><div class="accordion-item"><h4 class="accordion-header"><button type="button" class="accordion-button" data-bs-theme="dark">Claims</button></h4></div></div>',
				inks: ['#6ea8fe', '#6ea8fe'],
			},
			{
				label: 'light on item inside dark accordion',
				markup: `<div class="accordion accordion-plus" data-bs-theme="dark"><div class="accordion-item" data-bs-theme="light">${CLOSED}</div><div class="accordion-item" data-bs-theme="light">${OPEN}</div></div>`,
				inks: ['#212529', '#052c65'],
			},
			{
				label: 'light on header inside dark accordion',
				markup:
					'<div class="accordion accordion-plus" data-bs-theme="dark"><div class="accordion-item"><h4 class="accordion-header" data-bs-theme="light"><button type="button" class="accordion-button collapsed">Claims</button></h4></div><div class="accordion-item"><h4 class="accordion-header" data-bs-theme="light"><button type="button" class="accordion-button">Claims</button></h4></div></div>',
				inks: ['#212529', '#052c65'],
			},
			{
				label: 'light on button inside dark accordion',
				markup:
					'<div class="accordion accordion-plus" data-bs-theme="dark"><div class="accordion-item"><h4 class="accordion-header"><button type="button" class="accordion-button collapsed" data-bs-theme="light">Claims</button></h4></div><div class="accordion-item"><h4 class="accordion-header"><button type="button" class="accordion-button" data-bs-theme="light">Claims</button></h4></div></div>',
				inks: ['#212529', '#052c65'],
			},
		]
		const fixture = render(cases.map(({ markup }) => markup).join(''))
		teardown.add(() => fixture.remove())
		const results = Array.from(fixture.querySelectorAll('.accordion-plus'), (accordion, index) => {
			const buttons = Array.from(accordion.querySelectorAll('button'), (button) => {
				for (const turn of button.getAnimations({ subtree: true })) turn.finish()
				const image = decodeURIComponent(readStyle(button, 'background-image', '::after'))
				return requireValue(/stroke='(#[\da-f]{6})'/u.exec(image)?.[1])
			})
			return {
				label: requireValue(cases[index]).label,
				inks: buttons,
			}
		})
		expect(results).toStrictEqual(cases.map(({ label, inks }) => ({ label, inks })))
	})
})

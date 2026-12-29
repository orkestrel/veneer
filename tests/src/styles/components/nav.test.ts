import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import themes from '../../../../dist/src/styles/themes/index.css?raw'
import onehalf from '../../../../dist/src/onehalf/index.css?raw'
import partial from '../../../../src/styles/components/_nav.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import {
	adoptSheet,
	measureContrast,
	parseCSSColor,
	readContrast,
	readPixels,
	readStyle,
	releaseMedia,
	releasePointer,
	render,
	stageMedia,
	waitForAnimations,
} from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { userEvent } from 'vitest/browser'
import { afterEach, describe, expect, it } from 'vitest'
import { readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()
const LOOKS = [
	{ name: 'the default pack in light', pack: 'default', mode: 'light' },
	{ name: 'the default pack in dark', pack: 'default', mode: 'dark' },
	{ name: 'One Half in light', pack: 'onehalf', mode: 'light' },
	{ name: 'One Half in dark', pack: 'onehalf', mode: 'dark' },
] as const
// The mark's box from the edges of its nav, then the widths of its top, right, bottom, and left borders.
const MARK = [
	'left',
	'top',
	'width',
	'height',
	'border-top-width',
	'border-right-width',
	'border-bottom-width',
	'border-left-width',
] as const

describe('nav components', () => {
	afterEach(async () => {
		await releaseMedia()
		teardown.destroy()
	})

	it('names the indicator and writes the nav component partial in one components block, beside a planted bootstrap control', () => {
		expect(CLASS_NAMES.veneer.components.nav.indicator).toBe('nav-indicator')
		const control = partial.replace('@layer components', '@layer bootstrap')
		expect(control).not.toBe(partial)
		const readings = [partial, control].map((text) => {
			const adopted = adoptSheet(text)
			try {
				return {
					blocks: readAtPlacement(adopted.sheet).filter(({ keyword }) => keyword === '@layer'),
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

	it.each(LOOKS)(
		'stands one mark on the box of the current link and under it, each in its own nav, in $name',
		async ({ pack, mode }) => {
			await stageMedia({ motion: false })
			for (const text of [bootstrap, styles, themes, onehalf]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const links = [
				'<a class="nav-link active" aria-current="page" href="#lanes">Lanes</a><a class="nav-link" href="#carriers">Carriers</a>',
				'<a class="nav-link" href="#lanes">Lanes</a><a class="nav-link" aria-current="page" href="#carriers">Carriers</a>',
			]
			const fixture = render(
				`<div class="bg-body" data-vn-theme="${pack}" data-bs-theme="${mode}">${links
					.map((markup) => `<nav class="nav nav-indicator">${markup}</nav>`)
					.join('')}</div>`,
			)
			teardown.add(() => fixture.remove())
			const surface = requireValue(
				parseCSSColor(readStyle(requireValue(fixture.firstElementChild), 'background-color')),
			)
			for (const nav of fixture.querySelectorAll('nav')) {
				const link = requireValue(nav.querySelector('[aria-current]'))
				const [origin, box] = [nav.getBoundingClientRect(), link.getBoundingClientRect()]
				const [left, top, width, height, ...borders] = MARK.map((property) =>
					readPixels(nav, property, '::after'),
				)
				expect(left).toBeCloseTo(box.left - origin.left, 1)
				expect(top).toBeCloseTo(box.top - origin.top, 1)
				expect(width).toBeCloseTo(box.width, 1)
				expect(height).toBeCloseTo(box.height, 1)
				expect(borders).toStrictEqual([0, 0, 2, 0])
				const color = readStyle(nav, 'border-bottom-color', '::after')
				expect(measureContrast(requireValue(parseCSSColor(color)), surface)).toBeGreaterThan(4.5)
				expect(readStyle(nav, 'pointer-events', '::after')).toBe('none')
				expect(readStyle(link, 'color')).toBe(color)
			}
		},
	)

	it.each(LOOKS)(
		"paints the links of nav-body in the body's ink, raises a pill under the pointer on the secondary surface, and leaves the current pill to Bootstrap, in $name",
		async ({ pack, mode }) => {
			teardown.add(() => releasePointer())
			await stageMedia({ motion: false })
			for (const text of [bootstrap, styles, themes, onehalf]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const links =
				'<a class="nav-link active" href="#lanes">Lanes</a><a class="nav-link" href="#carriers">Carriers</a>'
			const marked = links.replace('nav-link active"', 'nav-link" aria-current="page"')
			const fixture = render(
				`<div class="bg-page p-3" data-vn-theme="${pack}" data-bs-theme="${mode}"><button type="button" class="btn btn-body">Dock</button><nav class="nav nav-pills nav-body">${links}</nav><nav class="nav nav-pills">${links}</nav><nav class="nav nav-pills nav-body">${marked}</nav></div>`,
			)
			teardown.add(() => fixture.remove())
			const button = requireValue(fixture.querySelector('button'))
			const [current, idle, stock, plain, page] = [
				...fixture.querySelectorAll<HTMLElement>('.nav-link'),
			].map((link) => requireValue(link))
			const link = requireValue(idle)
			await releasePointer()
			await waitForAnimations(link)
			expect(readStyle(link, 'color')).toBe(readStyle(button, 'color'))
			expect(readStyle(link, 'color')).not.toBe(readStyle(requireValue(plain), 'color'))
			expect(readContrast(link)).toBeGreaterThanOrEqual(4.5)
			for (const property of ['color', 'background-color'])
				expect(readStyle(requireValue(current), property)).toBe(
					readStyle(requireValue(stock), property),
				)
			await userEvent.hover(requireValue(page))
			await waitForAnimations(requireValue(page))
			for (const property of ['color', 'background-color'])
				expect(readStyle(requireValue(page), property)).toBe(
					readStyle(requireValue(stock), property),
				)
			await userEvent.hover(button)
			await waitForAnimations(button)
			const reached = ['color', 'background-color'].map((property) => readStyle(button, property))
			await userEvent.hover(link)
			await waitForAnimations(link)
			expect(['color', 'background-color'].map((property) => readStyle(link, property))).toEqual(
				reached,
			)
		},
	)

	it('slides the mark to the next current link, jumps there under reduced motion, and draws nothing in a nav with no current link', async () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			'<nav class="nav nav-indicator"><a class="nav-link active" href="#lanes">Lanes</a><a class="nav-link" href="#carriers">Carriers</a></nav>',
		)
		teardown.add(() => fixture.remove())
		const nav = requireValue(fixture.querySelector('nav'))
		const [first, second] = [...nav.querySelectorAll('a')]
		if (!first || !second) throw new Error('Missing link')
		for (const motion of [true, false]) {
			await stageMedia({ motion })
			first.classList.add('active')
			second.classList.remove('active')
			for (const slide of nav.getAnimations({ subtree: true })) slide.finish()
			expect(readPixels(nav, 'left', '::after')).toBe(0)
			first.classList.remove('active')
			second.classList.add('active')
			const target = second.getBoundingClientRect().left - nav.getBoundingClientRect().left
			const left = readPixels(nav, 'left', '::after')
			const slides = nav
				.getAnimations({ subtree: true })
				.filter(
					({ effect }) => effect instanceof KeyframeEffect && effect.pseudoElement === '::after',
				)
			expect(slides.length > 0).toBe(motion)
			// A finished slide lands within the fraction of a pixel that the browser snaps a box by.
			expect(target - left > 1).toBe(motion)
			for (const slide of slides) slide.finish()
			expect(readPixels(nav, 'left', '::after')).toBeCloseTo(target, 1)
		}
		second.classList.remove('active')
		expect(readPixels(nav, 'width', '::after')).toBe(0)
	})

	it('keeps the mark under forced colors, and draws none beside a current link in the emphasis color where the browser drops the anchor declarations', async () => {
		// A browser without anchor positioning drops each of these declarations.
		const dropped = styles.replaceAll(
			/(?:anchor-name|anchor-scope|position-anchor):[^;}]+;?|inset:\s*anchor\([^;}]+;?/gu,
			'',
		)
		expect(dropped).not.toBe(styles)
		for (const [text, forced, drawn] of [
			[styles, true, true],
			[dropped, false, false],
		] as const) {
			await stageMedia({ forced })
			const sheets = [bootstrap, text].map((sheet) => adoptSheet(sheet))
			const fixture = render(
				'<nav class="nav nav-indicator"><a class="nav-link active" href="#lanes">Lanes</a></nav>',
			)
			try {
				const nav = requireValue(fixture.querySelector('nav'))
				const color = readStyle(nav, 'border-bottom-color', '::after')
				expect(color).not.toBe('rgba(0, 0, 0, 0)')
				// Forced colors give a link the link color of the system.
				expect({
					drawn: readPixels(nav, 'width', '::after') > 0,
					emphasis: readStyle(requireValue(nav.firstElementChild), 'color') === color,
				}).toStrictEqual({ drawn, emphasis: !forced })
			} finally {
				fixture.remove()
				for (const sheet of sheets) sheet.release()
			}
		}
	})

	it('skips a current link with the disabled class and a current button with the disabled attribute in nav-indicator', async () => {
		await stageMedia({ motion: false })
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			'<nav class="nav nav-indicator" data-case="class"><a class="nav-link disabled" aria-current="page" href="#lanes">Lanes</a></nav>' +
				'<nav class="nav nav-indicator" data-case="class-control"><a class="nav-link disabled" href="#lanes">Lanes</a></nav>' +
				'<nav class="nav nav-indicator" data-case="attr"><button type="button" class="nav-link" aria-current="page" disabled>Lanes</button></nav>' +
				'<nav class="nav nav-indicator" data-case="attr-control"><button type="button" class="nav-link" disabled>Lanes</button></nav>' +
				'<nav class="nav nav-indicator" data-case="enabled"><button type="button" class="nav-link" aria-current="page">Lanes</button></nav>',
		)
		teardown.add(() => fixture.remove())
		const navs = Object.fromEntries(
			Array.from(fixture.querySelectorAll<HTMLElement>('nav[data-case]'), (nav) => {
				const link = requireValue(nav.firstElementChild)
				return [
					requireValue(nav.dataset.case),
					{
						drawn: readPixels(nav, 'width', '::after') > 0,
						color: readStyle(link, 'color'),
						emphasis: readStyle(nav, 'border-bottom-color', '::after'),
					},
				]
			}),
		)
		expect(requireValue(navs['class'])).toStrictEqual(requireValue(navs['class-control']))
		expect(requireValue(navs['class']).drawn).toBe(false)
		expect(requireValue(navs['attr'])).toStrictEqual(requireValue(navs['attr-control']))
		expect(requireValue(navs['attr']).drawn).toBe(false)
		expect(requireValue(navs['enabled']).drawn).toBe(true)
		expect(requireValue(navs['enabled']).color).toBe(requireValue(navs['enabled']).emphasis)
	})

	it('skips an active link with the disabled class and an active button with the disabled attribute in nav-indicator', async () => {
		await stageMedia({ motion: false })
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			'<nav class="nav nav-indicator" data-case="class"><a class="nav-link active disabled" href="#lanes">Lanes</a></nav>' +
				'<nav class="nav nav-indicator" data-case="class-control"><a class="nav-link disabled" href="#lanes">Lanes</a></nav>' +
				'<nav class="nav nav-indicator" data-case="attr"><button type="button" class="nav-link active" disabled>Lanes</button></nav>' +
				'<nav class="nav nav-indicator" data-case="attr-control"><button type="button" class="nav-link" disabled>Lanes</button></nav>' +
				'<nav class="nav nav-indicator" data-case="enabled"><button type="button" class="nav-link active">Lanes</button></nav>',
		)
		teardown.add(() => fixture.remove())
		const navs = Object.fromEntries(
			Array.from(fixture.querySelectorAll<HTMLElement>('nav[data-case]'), (nav) => {
				const link = requireValue(nav.firstElementChild)
				return [
					requireValue(nav.dataset.case),
					{
						drawn: readPixels(nav, 'width', '::after') > 0,
						color: readStyle(link, 'color'),
						emphasis: readStyle(nav, 'border-bottom-color', '::after'),
					},
				]
			}),
		)
		expect(requireValue(navs['class'])).toStrictEqual(requireValue(navs['class-control']))
		expect(requireValue(navs['class']).drawn).toBe(false)
		expect(requireValue(navs['attr'])).toStrictEqual(requireValue(navs['attr-control']))
		expect(requireValue(navs['attr']).drawn).toBe(false)
		expect(requireValue(navs['enabled']).drawn).toBe(true)
		expect(requireValue(navs['enabled']).color).toBe(requireValue(navs['enabled']).emphasis)
	})
})

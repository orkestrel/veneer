import upstream from 'bootstrap/dist/css/bootstrap.css?raw'
import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import themes from '../../../../dist/src/styles/themes/index.css?raw'
import partial from '../../../../src/styles/modifiers/_carousel.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import {
	adoptSheet,
	matchesColor,
	parseCSSColor,
	parseColor,
	readColorContrast,
	readStyle,
	readToken,
	releaseMedia,
	releasePointer,
	render,
	stageMedia,
	waitForAnimations,
} from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { userEvent } from 'vitest/browser'
import { CONTRAST_LOOKS, renderContrastLook } from '../../../setupBrowser.js'
import {
	flattenRules,
	readAtPlacement,
	readPlacement,
	scanSheetRules,
} from '../../../setupStyles.js'

const teardown = createTeardown()
const EMPHASIS = CLASS_NAMES.veneer.modifiers.carousel.body.emphasis
// A body-emphasis carousel on a transparent slide, so each part reads against the surface the
// fixture renders it on: an active and an inactive indicator, both controls, and a caption.
const CAROUSEL = `<div class="carousel slide ${EMPHASIS}"><div class="carousel-indicators"><button type="button" class="active" aria-current="true" aria-label="Quote 1" data-bs-target="#quotes" data-bs-slide-to="0"></button><button type="button" aria-label="Quote 2" data-bs-target="#quotes" data-bs-slide-to="1"></button></div><div class="carousel-inner"><div class="carousel-item active"><div class="carousel-caption position-static px-5 pb-5"><p class="mb-0">Every pallet reached the dock on the hour.</p></div></div></div><button class="carousel-control-prev" type="button"><span class="carousel-control-prev-icon" aria-hidden="true"></span><span class="visually-hidden">Previous quote</span></button><button class="carousel-control-next" type="button"><span class="carousel-control-next-icon" aria-hidden="true"></span><span class="visually-hidden">Next quote</span></button></div>`
const CONTROLS = '.carousel-control-prev, .carousel-control-next'
const INACTIVE = '.carousel-indicators [data-bs-target]:not(.active)'
const ICONS = ['.carousel-control-prev-icon', '.carousel-control-next-icon']

describe('carousel modifiers', () => {
	afterEach(() => teardown.destroy())

	it('writes the carousel modifier partial in one modifiers block, with the forced-colors fill as its one condition, beside a planted bootstrap control', () => {
		const control = partial.replace('@layer modifiers', '@layer bootstrap')
		expect(control).not.toBe(partial)
		const [owned, planted] = [partial, control].map((text) => {
			const adopted = adoptSheet(text)
			try {
				return {
					blocks: readAtPlacement(adopted.sheet),
					layers: [...new Set(readPlacement(adopted.sheet).map(({ layer }) => layer))],
					conditions: scanSheetRules(adopted.sheet).flatMap(({ rule, layer }) =>
						rule instanceof CSSMediaRule ? [`${layer} ${rule.conditionText}`] : [],
					),
				}
			} finally {
				adopted.release()
			}
		})
		expect(requireValue(owned).layers).toEqual(['modifiers'])
		expect(requireValue(planted).layers).toEqual(['bootstrap'])
		expect(requireValue(owned).blocks).toEqual([
			{ keyword: '@layer', name: 'modifiers', layer: undefined },
		])
		expect(requireValue(owned).conditions).toEqual(['modifiers (forced-colors: active)'])
	})

	it.each(CONTRAST_LOOKS)(
		'reads each resting chevron and the inactive indicator at 3:1 on a body and a tertiary slide, in $name',
		async (look) => {
			await releasePointer()
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const fixture = renderContrastLook(look, '', CAROUSEL)
			teardown.add(() => fixture.remove())
			// Each part's fill at the opacity it rests at, composited over the slide's surface.
			const readings = Array.from(
				fixture.querySelectorAll<HTMLElement>('.carousel'),
				(carousel) => {
					const surface = requireValue(
						carousel.closest<HTMLElement>('[data-surface]')?.dataset.surface,
					)
					const parts = [
						...Array.from(carousel.querySelectorAll<HTMLElement>(CONTROLS), (control) => ({
							backdrop: control,
							fill: readStyle(requireValue(control.firstElementChild), 'background-color'),
							opacity: Number(readStyle(control, 'opacity')),
						})),
						...Array.from(carousel.querySelectorAll<HTMLElement>(INACTIVE), (indicator) => ({
							backdrop: requireValue(indicator.parentElement),
							fill: readStyle(indicator, 'background-color'),
							opacity: Number(readStyle(indicator, 'opacity')),
						})),
					]
					return parts.map(({ backdrop, fill, opacity }) => ({
						surface,
						opacity,
						ratio: Number(readColorContrast(backdrop, fill, { opacity }).toFixed(2)),
					}))
				},
			).flat()
			console.info('Carousel at rest', JSON.stringify({ look: look.name, readings }))
			// Two chevrons and an inactive indicator on each of two surfaces.
			expect(readings).toHaveLength(6)
			expect(readings.filter(({ ratio }) => ratio < 3)).toEqual([])
		},
	)

	it.each(CONTRAST_LOOKS.filter(({ pack }) => !pack))(
		"rests each control and the inactive indicator at Bootstrap's 0.5, in $name",
		async (look) => {
			await releasePointer()
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const fixture = renderContrastLook(look, '', CAROUSEL)
			teardown.add(() => fixture.remove())
			const resting = Array.from(
				fixture.querySelectorAll<HTMLElement>(`${CONTROLS}, ${INACTIVE}`),
				(element) => readStyle(element, 'opacity'),
			)
			expect(resting).toStrictEqual(Array.from({ length: 6 }, () => '0.5'))
		},
	)

	it.each(CONTRAST_LOOKS)(
		"keeps Bootstrap's 0.9 on a hovered and a focused control and its 1 on the active indicator, in $name",
		async (look) => {
			teardown.add(() => releaseMedia())
			await stageMedia({ motion: false })
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const fixture = renderContrastLook(look, '', CAROUSEL)
			teardown.add(() => fixture.remove())
			const carousel = requireValue(fixture.querySelector<HTMLElement>('.carousel'))
			const [previous, next] = Array.from(carousel.querySelectorAll<HTMLElement>(CONTROLS))
			const active = requireValue(carousel.querySelector('.carousel-indicators .active'))
			try {
				await userEvent.hover(requireValue(previous))
				await waitForAnimations(requireValue(previous))
				expect(requireValue(previous).matches(':hover'), `${look.name} hover`).toBe(true)
				expect(readStyle(requireValue(previous), 'opacity'), `${look.name} hover`).toBe('0.9')
				await releasePointer()
				requireValue(next).focus()
				expect(requireValue(next).matches(':focus'), `${look.name} focus`).toBe(true)
				expect(readStyle(requireValue(next), 'opacity'), `${look.name} focus`).toBe('0.9')
				expect(readStyle(active, 'opacity'), `${look.name} active`).toBe('1')
				// The control left at rest keeps the token's opacity beside them.
				requireValue(next).blur()
				expect(readStyle(requireValue(next), 'opacity'), `${look.name} rest`).toBe(
					readToken(requireValue(next), '--vn-carousel-opacity'),
				)
			} finally {
				await releasePointer()
			}
		},
	)

	it.each(CONTRAST_LOOKS)(
		"reads each resting chevron and the inactive indicator at 3:1 in a nested opposite-mode island from the island's own emphasis, in $name",
		async (look) => {
			await releasePointer()
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const island = look.mode === 'light' ? 'dark' : 'light'
			const fixture = renderContrastLook(
				look,
				'',
				`<div data-bs-theme="${island}" class="bg-body p-2" data-island>${CAROUSEL}</div>`,
			)
			teardown.add(() => fixture.remove())
			const page = requireValue(fixture.firstElementChild)
			const readings = Array.from(
				fixture.querySelectorAll<HTMLElement>('[data-island] .carousel'),
				(carousel) => [
					...Array.from(carousel.querySelectorAll<HTMLElement>(CONTROLS), (control) => {
						const icon = requireValue(control.firstElementChild)
						const fill = readStyle(icon, 'background-color')
						// The island's emphasis differs from the page's, so the fill cannot be the page's.
						expect(matchesColor(fill, readToken(icon, '--bs-emphasis-color'))).toBe(true)
						expect(matchesColor(fill, readToken(page, '--bs-emphasis-color'))).toBe(false)
						return readColorContrast(control, fill, {
							opacity: Number(readStyle(control, 'opacity')),
						})
					}),
					...Array.from(carousel.querySelectorAll<HTMLElement>(INACTIVE), (indicator) =>
						readColorContrast(
							requireValue(indicator.parentElement),
							readStyle(indicator, 'background-color'),
							{ opacity: Number(readStyle(indicator, 'opacity')) },
						),
					),
				],
			).flat()
			console.info(
				'Carousel island',
				JSON.stringify({
					look: look.name,
					island,
					readings: readings.map((ratio) => Number(ratio.toFixed(2))),
				}),
			)
			expect(readings).toHaveLength(6)
			expect(readings.filter((ratio) => ratio < 3)).toEqual([])
		},
	)

	it.each(CONTRAST_LOOKS)(
		'draws each chevron as an emphasis mask with no image and no filter, and the caption in the emphasis, on the page and in a nested opposite-mode island, in $name',
		(look) => {
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const island = look.mode === 'light' ? 'dark' : 'light'
			const fixture = renderContrastLook(
				look,
				'',
				`${CAROUSEL}<div data-bs-theme="${island}" class="bg-body p-2">${CAROUSEL}</div>`,
			)
			teardown.add(() => fixture.remove())
			// Each carousel's control filters, icon images, and caption ink, named by where it sits.
			const readings = Array.from(
				fixture.querySelectorAll<HTMLElement>('.carousel'),
				(carousel) => {
					const where =
						carousel.parentElement?.hasAttribute('data-bs-theme') === true ? 'island' : 'page'
					return [
						...Array.from(
							carousel.querySelectorAll<HTMLElement>(CONTROLS),
							(control) => `${where} filter ${readStyle(control, 'filter')}`,
						),
						...ICONS.map(
							(selector) =>
								`${where} image ${readStyle(requireValue(carousel.querySelector(selector)), 'background-image')}`,
						),
						...Array.from(
							carousel.querySelectorAll<HTMLElement>('.carousel-caption'),
							(caption) => {
								const color = readStyle(caption, 'color')
								return `${where} caption ${matchesColor(color, readToken(caption, '--bs-emphasis-color')) ? 'emphasis' : color}`
							},
						),
					]
				},
			).flat()
			// A page and an island carousel on each of two surfaces, each with two controls, two icons,
			// and a caption.
			expect(readings, `${look.name}`).toStrictEqual(
				['page', 'island', 'page', 'island'].flatMap((where) => [
					`${where} filter none`,
					`${where} filter none`,
					`${where} image none`,
					`${where} image none`,
					`${where} caption emphasis`,
				]),
			)
		},
	)

	it('fills each chevron with a system color under forced colors, where it paints the emphasis away from them, in every look', async () => {
		teardown.add(() => releaseMedia())
		for (const text of [bootstrap, styles, themes]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const icons = CONTRAST_LOOKS.flatMap((look) => {
			const fixture = renderContrastLook(look, '', CAROUSEL)
			teardown.add(() => fixture.remove())
			return Array.from(fixture.querySelectorAll(ICONS.join(', ')), (icon) => ({
				look: look.name,
				icon,
			}))
		})
		// Forced colors repaint the probe a CSS expression resolves through, so each computed fill parses
		// as written, and the resting fill, the emphasis, is read before colors are forced.
		const resting = icons.map(({ icon }) =>
			requireValue(parseColor(readStyle(icon, 'background-color'))),
		)
		await stageMedia({ forced: true })
		const readings = icons.map(({ look, icon }, index) => ({
			look,
			rest: requireValue(resting[index]),
			fill: requireValue(parseColor(readStyle(icon, 'background-color'))),
			// The system color resolves at the icon, in its own scope's color scheme.
			system: requireValue(parseCSSColor('ButtonText', icon)),
			adjust: readStyle(icon, 'forced-color-adjust'),
			mask: readStyle(icon, 'mask-image').includes('data:image/svg+xml'),
		}))
		console.info('Carousel forced', JSON.stringify(readings.filter((_, index) => index % 4 === 0)))
		// Two chevrons on two surfaces in each of four looks.
		expect(readings).toHaveLength(16)
		expect(readings.filter(({ fill, system }) => !matchesColor(fill, system))).toEqual([])
		expect(readings.filter(({ adjust, mask }) => adjust !== 'none' || !mask)).toEqual([])
		// The resting emphasis differs from the system color in at least one look, and there the forced
		// fill is not the emphasis, so the fill reading tells the two apart.
		const distinct = readings.filter(({ rest, system }) => !matchesColor(rest, system))
		expect(distinct).not.toEqual([])
		expect(distinct.filter(({ fill, rest }) => matchesColor(fill, rest))).toEqual([])
	})

	it('exchanges the two chevrons under right to left, beside the left-to-right twin', () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(`<div dir="ltr">${CAROUSEL}</div><div dir="rtl">${CAROUSEL}</div>`)
		teardown.add(() => fixture.remove())
		const [ltr, rtl] = Array.from(fixture.children, (direction) =>
			ICONS.map((selector) =>
				readStyle(requireValue(direction.querySelector(selector)), 'mask-image'),
			),
		)
		expect(requireValue(ltr)[0]).not.toBe(requireValue(ltr)[1])
		expect(rtl).toStrictEqual([...requireValue(ltr)].reverse())
	})

	it("draws each chevron from the path of Bootstrap's own compiled chevron for the same control, and swaps the two under right to left", () => {
		// Bootstrap's own compile is the second source: the styles sheet holds a copy of each path.
		const sheets = [upstream, styles].map((text) => {
			const adopted = adoptSheet(text)
			try {
				return flattenRules(adopted.sheet)
			} finally {
				adopted.release()
			}
		})
		const [compiled, styled] = sheets.map((rules) => requireValue(rules))
		const [stock, emphasis, mirrored] = [
			{ rules: compiled, prefix: '', suffix: '', property: 'background-image' },
			{ rules: styled, prefix: `.${EMPHASIS} `, suffix: '', property: 'mask-image' },
			{ rules: styled, prefix: `.${EMPHASIS} `, suffix: ':dir(rtl)', property: 'mask-image' },
		].map(({ rules, prefix, suffix, property }) =>
			ICONS.map(
				(selector) =>
					/d='([^']+)'/u.exec(
						requireValue(
							requireValue(rules)
								.filter((rule) => rule.selector === `${prefix}${selector}${suffix}`)
								.flatMap(({ declarations }) => declarations)
								.find((declaration) => declaration.property === property),
						).value,
					)?.[1],
			),
		)
		expect(requireValue(stock)[0]).toMatch(/^M11\.354/u)
		expect(requireValue(stock)[1]).toMatch(/^M4\.646/u)
		expect(emphasis).toStrictEqual(stock)
		expect(mirrored).toStrictEqual([...requireValue(stock)].reverse())
	})
})

import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import guide from '../../../../guides/veneer.md?raw'
import partial from '../../../../src/styles/utilities/_sizing.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import { adoptSheet, readStyle, render } from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { flattenRules, readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()
// Layout resolves a block size to a sixty-fourth of a pixel, so half a pixel separates rounding
// from a wrong fraction; every control reads a height far outside it.
const ROUNDING = 0.5

const HEIGHTS = [
	{ selector: '.svh-25', value: '25svh' },
	{ selector: '.svh-50', value: '50svh' },
	{ selector: '.svh-75', value: '75svh' },
	{ selector: '.svh-100', value: '100svh' },
]

describe('sizing utilities', () => {
	afterEach(() => teardown.destroy())

	it('writes the sizing utility partial in one utilities block, beside a planted bootstrap control', () => {
		const control = partial.replace('@layer utilities', '@layer bootstrap')
		expect(control).not.toBe(partial)
		const readings = [partial, control].map((text) => {
			const adopted = adoptSheet(text)
			try {
				return {
					blocks: readAtPlacement(adopted.sheet),
					layers: [...new Set(readPlacement(adopted.sheet).map(({ layer }) => layer))],
					selectors: readPlacement(adopted.sheet).map(({ selector }) => selector),
					declarations: flattenRules(adopted.sheet).map(({ selector, declarations }) => ({
						selector,
						declarations,
					})),
				}
			} finally {
				adopted.release()
			}
		})
		const heights = ['', 'sm-', 'md-', 'lg-', 'xl-', 'xxl-'].flatMap((infix) =>
			[
				['svh-', 'height'],
				['max-svh-', 'max-height'],
			].flatMap(([prefix, property]) =>
				HEIGHTS.map(({ selector, value }) => ({
					selector: selector.replace('svh-', `${prefix}${infix}`),
					property,
					value,
				})),
			),
		)
		const selectors = [
			...heights.map(({ selector }) => selector),
			'.min-w-0',
			'.min-h-0',
			'.min-w-max',
			...['12', '18', '24', '30', '36'].map((key) => `.min-w-${key}`),
			...['sm', 'md', 'lg', 'xl', 'xxl'].map((breakpoint) => `.min-w-${breakpoint}-0`),
			'.mw-measure',
			'.hit-area',
			...Array.from({ length: 7 }, () => '.hit-area::after'),
		]
		const declarations = [
			...heights.map(({ selector, property, value }) => ({
				selector,
				declarations: [{ property, value, important: false }],
			})),
			...[
				['.min-w-0', 'min-width'],
				['.min-h-0', 'min-height'],
			].map(([selector, property]) => ({
				selector,
				declarations: [{ property, value: '0px', important: false }],
			})),
			{
				selector: '.min-w-max',
				declarations: [{ property: 'min-width', value: 'max-content', important: false }],
			},
			...['12', '18', '24', '30', '36'].map((key) => ({
				selector: `.min-w-${key}`,
				declarations: [{ property: 'min-width', value: `${key}rem`, important: false }],
			})),
			...['sm', 'md', 'lg', 'xl', 'xxl'].map((breakpoint) => ({
				selector: `.min-w-${breakpoint}-0`,
				declarations: [{ property: 'min-width', value: '0px', important: false }],
			})),
			{
				selector: '.mw-measure',
				declarations: [{ property: 'max-width', value: '66ch', important: false }],
			},
			{
				selector: '.hit-area',
				declarations: [{ property: 'position', value: 'relative', important: false }],
			},
			{
				selector: '.hit-area::after',
				declarations: [
					['position', 'absolute'],
					['top', '50%'],
					['left', '50%'],
					['width', 'max(100%, 24px)'],
					['height', 'max(100%, 24px)'],
					['translate', '-50% -50%'],
					['content', '""'],
				].map(([property, value]) => ({ property, value, important: false })),
			},
		]
		expect(readings).toEqual([
			{
				blocks: [{ keyword: '@layer', name: 'utilities', layer: undefined }],
				layers: ['utilities'],
				selectors,
				declarations,
			},
			{
				blocks: [{ keyword: '@layer', name: 'bootstrap', layer: undefined }],
				layers: ['bootstrap'],
				selectors,
				declarations,
			},
		])
	})

	it('sizes each svh class to its fraction of the viewport height at 1280 × 800 and 390 × 844, beside an unclassed control', async () => {
		const original = { width: innerWidth, height: innerHeight }
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const entries = Object.entries(CLASS_NAMES.veneer.utilities.svh).filter(
			([, value]) => typeof value === 'string',
		)
		expect(entries).toHaveLength(HEIGHTS.length)
		try {
			for (const viewport of [
				{ width: 1280, height: 800 },
				{ width: 390, height: 844 },
			]) {
				await page.viewport(viewport.width, viewport.height)
				expect(innerHeight).toBe(viewport.height)
				const fixture = render(
					entries.map(([, name]) => `<div class="${name}"></div>`).join('') + '<div></div>',
				)
				try {
					const heights = Array.from(fixture.children, (box) => box.getBoundingClientRect().height)
					expect(heights).toHaveLength(entries.length + 1)
					const offsets = entries.map(
						([key], index) => requireValue(heights[index]) - (innerHeight * Number(key)) / 100,
					)
					for (const offset of offsets) expect(Math.abs(offset)).toBeLessThan(ROUNDING)
					expect(heights.at(-1)).toBe(0)
				} finally {
					fixture.remove()
				}
			}
		} finally {
			await page.viewport(original.width, original.height)
		}
	})

	it('caps a tall child at each max-svh fraction of the viewport height and keeps a short child at its natural height at 390 × 844 and 1280 × 800, beside an unclassed control', async () => {
		const original = { width: innerWidth, height: innerHeight }
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const entries = Object.entries(CLASS_NAMES.veneer.utilities.max.svh).flatMap(([key, name]) =>
			typeof name === 'string' ? [[key, name] as const] : [],
		)
		expect(entries.map(([key]) => key)).toEqual(['25', '50', '75', '100'])
		const names = [...entries.map(([, name]) => name), '']
		try {
			for (const viewport of [
				{ width: 390, height: 844 },
				{ width: 1280, height: 800 },
			]) {
				await page.viewport(viewport.width, viewport.height)
				expect(innerHeight).toBe(viewport.height)
				const [tall, short] = [2000, 40].map((height) => {
					const fixture = render(
						names
							.map(
								(name) =>
									`<div class="${name} overflow-auto"><div style="block-size: ${height}px"></div></div>`,
							)
							.join(''),
					)
					try {
						return Array.from(fixture.children, (box) => box.getBoundingClientRect().height)
					} finally {
						fixture.remove()
					}
				})
				for (const [index, [key]] of entries.entries())
					expect(
						Math.abs(requireValue(tall?.[index]) - (innerHeight * Number(key)) / 100),
						`${key} at ${viewport.width}`,
					).toBeLessThan(ROUNDING)
				// The controls: no class caps no child, and no cap stretches a short one.
				expect(tall?.at(-1)).toBe(2000)
				expect(short).toEqual(names.map(() => 40))
			}
		} finally {
			await page.viewport(original.width, original.height)
		}
	})

	it('caps a tall child under a responsive max-svh class only from its breakpoint', async () => {
		const original = { width: innerWidth, height: innerHeight }
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const groups = CLASS_NAMES.veneer.utilities.max.svh
		try {
			for (const [breakpoint, width] of [
				['sm', 576],
				['md', 768],
				['lg', 992],
				['xl', 1200],
				['xxl', 1400],
			] as const) {
				const entries = Object.entries(groups[breakpoint])
				expect(entries.map(([key]) => key)).toEqual(['25', '50', '75', '100'])
				const fixture = render(
					entries
						.map(
							([, name]) =>
								`<div class="${name} overflow-auto"><div style="block-size: 2000px"></div></div>`,
						)
						.join(''),
				)
				try {
					for (const viewport of [width - 1, width, width + 1]) {
						await page.viewport(viewport, 800)
						expect(
							Array.from(fixture.children, (box) => box.getBoundingClientRect().height),
							`${breakpoint} at ${viewport}`,
						).toEqual(entries.map(([key]) => (viewport < width ? 2000 : Number(key) * 8)))
					}
				} finally {
					fixture.remove()
				}
			}
		} finally {
			await page.viewport(original.width, original.height)
		}
	})

	it('holds a table column at each min-w floor in a region too narrow for it, and lifts the floor from each breakpoint with the responsive zero, beside an unclassed control', async () => {
		const original = { width: innerWidth, height: innerHeight }
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const { w: widths } = CLASS_NAMES.veneer.utilities.min
		const breakpoints = [
			['sm', 576],
			['md', 768],
			['lg', 992],
			['xl', 1200],
			['xxl', 1400],
		] as const
		const floors = ['12', '18', '24', '30', '36'] as const
		const names = [
			'',
			...floors.map((key) => widths[key]),
			...breakpoints.map(([key]) => `${widths['24']} ${widths[key]['0']}`),
		]
		try {
			for (const [, width] of breakpoints) {
				for (const viewport of [width - 1, width]) {
					await page.viewport(viewport, 800)
					const fixture = render(
						names
							.map(
								(name) =>
									`<div class="table-responsive" style="inline-size: 160px"><table class="table"><tbody><tr><th class="${name}">Hold at the dock</th><td>Rotterdam</td></tr></tbody></table></div>`,
							)
							.join(''),
					)
					try {
						const [plain, ...columns] = Array.from(
							fixture.querySelectorAll('th'),
							(cell) => cell.getBoundingClientRect().width,
						)
						expect(requireValue(plain)).toBeLessThan(100)
						expect(columns, `at ${viewport}`).toEqual([
							...floors.map((key) => Number(key) * 16),
							...breakpoints.map(([, from]) => (viewport < from ? 24 * 16 : plain)),
						])
					} finally {
						fixture.remove()
					}
				}
			}
		} finally {
			await page.viewport(original.width, original.height)
		}
	})

	it('bounds prose at 66 characters of its own font in a wide column and leaves a narrow column its full width, beside an unclassed control and a Bootstrap mw-100 that outranks it', async () => {
		const original = { width: innerWidth, height: innerHeight }
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const words = Array.from({ length: 400 }, () => 'harbour').join(' ')
		try {
			await page.viewport(1280, 800)
			const fixture = render(
				`<div style="inline-size: 1200px">${['mw-measure', '', 'mw-measure mw-100']
					.map((name) => `<p class="${name}" data-prose>${words}</p>`)
					.join('')}<span style="display: block; inline-size: 66ch" data-reference></span></div>` +
					`<div style="inline-size: 300px"><p class="mw-measure" data-prose>${words}</p></div>`,
			)
			teardown.add(() => fixture.remove())
			const reference = requireValue(
				fixture.querySelector('[data-reference]'),
			).getBoundingClientRect().width
			const prose = Array.from(fixture.querySelectorAll('[data-prose]'))
			const widths = prose.map((paragraph) => paragraph.getBoundingClientRect().width)
			expect(reference).toBeGreaterThan(400)
			expect(reference).toBeLessThan(1200)
			expect(Math.abs(requireValue(widths[0]) - reference)).toBeLessThan(ROUNDING)
			expect(
				Math.abs(Number.parseFloat(readStyle(requireValue(prose[0]), 'max-width')) - reference),
			).toBeLessThan(ROUNDING)
			// The controls: an unclassed paragraph fills its column, the important Bootstrap utility
			// outranks the measure, and a narrow column keeps its full width.
			expect(widths.slice(1)).toEqual([1200, 1200, 300])
		} finally {
			await page.viewport(original.width, original.height)
		}
	})

	it('answers a press 24 px wide and high around a small inline control and moves no text, beside a control with no hit-area and a large control that keeps its own box', () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const area = CLASS_NAMES.veneer.utilities.hit.area
		const fixture = render(
			[area, '']
				.map(
					(name) =>
						`<div style="padding: 40px"><p>Slots open at noon.<sup><button type="button" class="btn btn-link border-0 p-0 lh-1 ${name}">2</button></sup> Book one.</p><button type="button" class="btn btn-body ${name}">Book a slot</button></div>`,
				)
				.join(''),
		)
		teardown.add(() => fixture.remove())
		fixture.scrollIntoView()
		const readings = Array.from(fixture.children, (part) => {
			const [small, large] = part.querySelectorAll('button')
			const box = requireValue(small).getBoundingClientRect()
			const center = [box.left + box.width / 2, box.top + box.height / 2] as const
			return {
				boxes: Array.from(part.querySelectorAll('p, button'), (element) => {
					const { left, width, height } = element.getBoundingClientRect()
					return [left, width, height]
				}),
				small: box.width < 24 && box.height < 24,
				hits: [
					[-11.5, 0],
					[11.5, 0],
					[0, -11.5],
					[0, 11.5],
					[12.5, 0],
					[0, 12.5],
				].map(
					([x = 0, y = 0]) => document.elementFromPoint(center[0] + x, center[1] + y) === small,
				),
				large: [
					readStyle(requireValue(large), 'width', '::after'),
					requireValue(large).clientWidth,
				],
			}
		})
		const [held, control] = [requireValue(readings[0]), requireValue(readings[1])]
		expect([held.small, control.small]).toStrictEqual([true, true])
		expect(held.boxes).toStrictEqual(control.boxes)
		expect(held.hits).toStrictEqual([true, true, true, true, false, false])
		expect(control.hits).toStrictEqual([false, false, false, false, false, false])
		expect(Number.parseFloat(String(held.large[0]))).toBeCloseTo(Number(held.large[1]), 0)
	})

	it('yields to a Bootstrap height utility and an unlayered rule and wins over a Bootstrap component height', () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			'<div style="block-size: 400px"><div class="svh-50 h-25"></div></div>' +
				'<div style="block-size: 400px"><div class="svh-50"></div></div>' +
				'<div class="ratio ratio-21x9" style="inline-size: 420px"><div class="svh-75"></div><div></div></div>' +
				'<div class="svh-25"></div>',
		)
		teardown.add(() => fixture.remove())
		const boxes = [
			fixture.querySelector('.h-25'),
			fixture.querySelector('.svh-50:not(.h-25)'),
			fixture.querySelector('.ratio > .svh-75'),
			fixture.querySelector('.ratio > :not(.svh-75)'),
			fixture.querySelector('.ratio'),
			fixture.querySelector('.svh-25'),
		]
		const readings = boxes.map((box) => requireValue(box).getBoundingClientRect().height)
		// The Bootstrap utility is `!important` outside every layer, so it wins over the layered class;
		// `.ratio > *` writes `height: 100%` in the Bootstrap layer, which the utilities layer follows.
		const expected = [100, innerHeight * 0.5, innerHeight * 0.75, 180, 180, innerHeight * 0.25]
		for (const [index, height] of readings.entries())
			expect(Math.abs(height - requireValue(expected[index]))).toBeLessThan(ROUNDING)
		const author = adoptSheet('.svh-25 { height: 10px }')
		try {
			const planted = boxes.map((box) => requireValue(box).getBoundingClientRect().height)
			expect(planted.slice(0, 5)).toEqual(readings.slice(0, 5))
			expect(planted[5]).toBe(10)
		} finally {
			author.release()
		}
		const released = requireValue(boxes[5]).getBoundingClientRect().height
		expect(Math.abs(released - innerHeight * 0.25)).toBeLessThan(ROUNDING)
	})

	it('holds a side-by-side window at its svh height from lg while one pane outgrows it, where a wrapping row grows with that pane', async () => {
		const original = { width: innerWidth, height: innerHeight }
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const recipe = requireValue(
			/### Viewport heights[\s\S]*?```text\r?\n([\s\S]*?)\r?\n```/u.exec(guide)?.[1],
		)
		const wrapped = recipe.replace('flex-lg-nowrap ', '')
		expect(wrapped).not.toBe(recipe)
		const tall = '<div style="block-size: 3000px"></div>'
		try {
			await page.viewport(1280, 800)
			const [held, grown] = [recipe, wrapped].map((markup) => {
				const fixture = render(markup)
				try {
					const row = requireValue(fixture.firstElementChild)
					const list = requireValue(row.querySelector('section > .overflow-y-auto'))
					const reader = requireValue(row.querySelector('.offcanvas-end'))
					list.insertAdjacentHTML('beforeend', tall)
					reader.insertAdjacentHTML('beforeend', tall)
					return {
						row: row.getBoundingClientRect().height,
						columns: Array.from(row.children, (column) => column.getBoundingClientRect().height),
						list: [list.scrollHeight > list.clientHeight, readStyle(list, 'overflow-y')],
						reader: [reader.scrollHeight > reader.clientHeight, readStyle(reader, 'overflow-y')],
					}
				} finally {
					fixture.remove()
				}
			})
			const window75 = innerHeight * 0.75
			const reading = requireValue(held)
			expect(Math.abs(reading.row - window75)).toBeLessThan(ROUNDING)
			expect(reading.columns).toHaveLength(3)
			for (const column of reading.columns)
				expect(Math.abs(column - window75)).toBeLessThan(ROUNDING)
			expect(reading.list).toEqual([true, 'auto'])
			expect(reading.reader).toEqual([true, 'auto'])
			const control = requireValue(grown)
			expect(Math.abs(control.row - window75)).toBeLessThan(ROUNDING)
			expect(requireValue(control.columns[2])).toBeGreaterThan(window75 + 1000)

			await page.viewport(390, 844)
			const fixture = render(recipe)
			teardown.add(() => fixture.remove())
			const row = requireValue(fixture.firstElementChild)
			const columns = Array.from(row.children, (column) => column.getBoundingClientRect().height)
			const section = requireValue(row.querySelector('section'))
			const drawers = Array.from(row.querySelectorAll('.offcanvas-lg'))
			expect(Math.abs(row.getBoundingClientRect().height - innerHeight * 0.75)).toBeLessThan(
				ROUNDING,
			)
			expect(
				Math.abs(section.getBoundingClientRect().height - row.getBoundingClientRect().height),
			).toBeLessThan(ROUNDING)
			expect([columns[0], columns[2]]).toEqual([0, 0])
			expect(drawers).toHaveLength(2)
			expect(drawers.map((drawer) => readStyle(drawer, 'position'))).toEqual(['fixed', 'fixed'])
		} finally {
			await page.viewport(original.width, original.height)
		}
	})
})

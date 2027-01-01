import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import partial from '../../../../src/styles/utilities/_text.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import { adoptSheet, readStyle, render } from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { countLineRows, readLineBoxes } from '../../../setupBrowser.js'
import {
	readAtPlacement,
	readDeclarations,
	readPlacement,
	scanSheetRules,
} from '../../../setupStyles.js'

const teardown = createTeardown()
const { utilities } = CLASS_NAMES.veneer
const BREAKPOINTS = [
	['sm', 576],
	['md', 768],
	['lg', 992],
	['xl', 1200],
	['xxl', 1400],
] as const
// Layout resolves a block size to a sixty-fourth of a pixel, so half a pixel separates rounding
// from a wrong line count.
const ROUNDING = 0.5
// A fixed line height keeps every reading a whole multiple of it.
const LINE = 24

describe('text utilities', () => {
	afterEach(() => teardown.destroy())

	it('writes the text utility partial in one utilities block, beside a planted bootstrap control', () => {
		const control = partial.replace('@layer utilities', '@layer bootstrap')
		expect(control).not.toBe(partial)
		const readings = [partial, control].map((text) => {
			const adopted = adoptSheet(text)
			try {
				return {
					blocks: readAtPlacement(adopted.sheet),
					layers: [...new Set(readPlacement(adopted.sheet).map(({ layer }) => layer))],
					declarations: scanSheetRules(adopted.sheet).flatMap(({ rule, context }) =>
						rule instanceof CSSStyleRule
							? [
									{
										selector: rule.selectorText,
										context,
										declarations: readDeclarations(rule.style),
									},
								]
							: [],
					),
				}
			} finally {
				adopted.release()
			}
		})
		const declarations = [
			...['1', '2', '3'].map((lines) => ['', `.min-lh-${lines}`, 'min-height', `${lines}lh`]),
			...['2', '3', '6'].map((lines) => ['', `.max-lh-${lines}`, 'max-height', `${lines}lh`]),
			['', '.font-tabular', 'font-variant-numeric', 'tabular-nums'],
			['', '.font-slashed-zero', 'font-variant-numeric', 'slashed-zero'],
			['', '.font-small-caps', 'font-variant-caps', 'small-caps'],
			['', '.font-ligatures-none', 'font-variant-ligatures', 'none'],
			['', '.text-balance', 'text-wrap', 'balance'],
			['', '.text-pretty', 'text-wrap', 'pretty'],
			['', '.hyphens-auto', 'hyphens', 'auto'],
			['', '.hyphens-none', 'hyphens', 'none'],
			// Chromium leaves out `trim-both`, the value a text box with a named edge takes by itself.
			['', '.text-trim', 'text-box', 'cap alphabetic'],
			['', '.text-fit', 'text-fit', 'grow'],
			['', '.text-indent-hanging', 'text-indent', '2rem hanging'],
			['', '.columns-2', 'column-count', '2'],
			['', '.columns-3', 'column-count', '3'],
			...BREAKPOINTS.flatMap(([breakpoint, width]) =>
				['2', '3'].map((count) => [
					`@media (min-width: ${width}px)`,
					`.columns-${breakpoint}-${count}`,
					'column-count',
					count,
				]),
			),
			['', '.column-span-all', 'column-span', 'all'],
			['', '.box-decoration-clone', 'box-decoration-break', 'clone'],
			['', '.list-check', 'list-style-type', 'vn-check'],
			['', '.list-dash', 'list-style-type', 'vn-dash'],
			[
				'',
				'.list-multilevel > li::marker, .list-multilevel ol > li::marker',
				'content',
				'counters(list-item, ".") " "',
			],
			[
				'',
				'.list-multilevel > li[value], .list-multilevel ol > li[value]',
				'counter-set',
				'list-item attr(value type(<integer>))',
			],
			['', '.writing-mode-vertical-rl', 'writing-mode', 'vertical-rl'],
			['', '.text-upright', 'text-orientation', 'upright'],
			['', '.text-emphasis-dot', 'text-emphasis', 'dot'],
		]
			.map(([context, selector, ...pairs]) => ({
				selector,
				context,
				declarations: pairs.flatMap((property, index) =>
					index % 2 === 0 ? [{ property, value: pairs[index + 1], important: false }] : [],
				),
			}))
			.concat([
				{
					selector: '.text-pre-wrap',
					context: '',
					declarations: [{ property: 'white-space', value: 'pre-wrap', important: true }],
				},
				...BREAKPOINTS.flatMap(([breakpoint, width]) => {
					const fluid: ReadonlyArray<readonly [string, string]> = [
						['1', 'calc(1.375rem + 1.5vw)'],
						['2', 'calc(1.325rem + 0.9vw)'],
						['3', 'calc(1.3rem + 0.6vw)'],
						['4', 'calc(1.275rem + 0.3vw)'],
						['5', '1.25rem'],
						['6', '1rem'],
					]
					const fixed: ReadonlyArray<readonly [string, string]> = [
						['1', '2.5rem'],
						['2', '2rem'],
						['3', '1.75rem'],
						['4', '1.5rem'],
						['5', '1.25rem'],
						['6', '1rem'],
					]
					const base = (width < 1200 ? fluid : fixed).map(([level, value]) => ({
						selector: `.fs-${breakpoint}-${level}`,
						context: `@media (min-width: ${width}px)`,
						declarations: [{ property: 'font-size', value, important: true }],
					}))
					const cap =
						width < 1200
							? fixed.slice(0, 4).map(([level, value]) => ({
									selector: `.fs-${breakpoint}-${level}`,
									context: '@media (min-width: 1200px)',
									declarations: [{ property: 'font-size', value, important: true }],
								}))
							: []
					return [...base, ...cap]
				}),
			])
		expect(readings).toEqual(
			['utilities', 'bootstrap'].map((layer) => ({
				blocks: [
					{ keyword: '@layer', name: layer, layer: undefined },
					{ keyword: '@counter-style', name: 'vn-check', layer },
					{ keyword: '@counter-style', name: 'vn-dash', layer },
				],
				layers: [layer],
				declarations,
			})),
		)
	})

	it('reserves one, two, or three lines of its own line height for a status whose length changes, and grows past the reservation when its text needs more, beside an unclassed control', () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const entries = Object.entries(CLASS_NAMES.veneer.utilities.min.lh)
		expect(entries.map(([lines]) => lines)).toEqual(['1', '2', '3'])
		const words = Array.from({ length: 40 }, () => 'delayed').join(' ')
		const fixture = render(
			`<div style="inline-size: 200px; line-height: ${LINE}px">` +
				entries
					.map(
						([, name]) =>
							`<p class="${name} mb-0" data-status="${name}"></p><p class="${name} mb-0" data-status="${name} long">${words}</p>`,
					)
					.join('') +
				'<p class="mb-0" data-status="empty"></p><p class="mb-0" data-status="short">Ready</p></div>',
		)
		teardown.add(() => fixture.remove())
		const readings = Object.fromEntries(
			Array.from(fixture.querySelectorAll('[data-status]'), (element) => [
				element.getAttribute('data-status'),
				[element.getBoundingClientRect().height, readStyle(element, 'min-height')],
			]),
		)
		// The controls: an empty paragraph has no height and a short status one line.
		expect([readings['empty']?.[0], readings['short']?.[0]]).toEqual([0, LINE])
		for (const [lines, name] of entries) {
			const reserved = Number(lines) * LINE
			expect(readings[name]).toEqual([reserved, `${reserved}px`])
			// A sentence that wraps past three lines keeps its own height.
			const grown = requireValue(readings[`${name} long`])
			expect(grown[1]).toBe(`${reserved}px`)
			expect(grown[0]).toBeGreaterThan(reserved)
			expect(Math.abs(grown[0] / LINE - Math.round(grown[0] / LINE))).toBeLessThan(ROUNDING / LINE)
		}
	})

	it('caps a text of ten lines at two, three, or six lines of its own line height and keeps a text of one line at one line, beside an unclassed control', () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const entries = Object.entries(CLASS_NAMES.veneer.utilities.max.lh)
		expect(entries.map(([lines]) => lines)).toEqual(['2', '3', '6'])
		const lines = Array.from({ length: 10 }, (_, index) => `Line ${index + 1}`).join('<br>')
		const names = [...entries.map(([, name]) => name), '']
		for (const height of [LINE, LINE + 8]) {
			const fixture = render(
				`<div style="line-height: ${LINE}px">${names
					.map(
						(name) =>
							`<p class="${name} mb-0" style="line-height: ${height}px">${lines}</p><p class="${name} mb-0" style="line-height: ${height}px">Ready</p>`,
					)
					.join('')}</div>`,
			)
			try {
				const texts = Array.from(fixture.querySelectorAll('p'), (text) => ({
					height: text.getBoundingClientRect().height,
					content: text.scrollHeight,
				}))
				expect(texts).toHaveLength(names.length * 2)
				for (const [index, [count]] of entries.entries()) {
					const long = requireValue(texts[index * 2])
					expect(Math.abs(long.height - Number(count) * height)).toBeLessThan(ROUNDING)
					// The class caps the box alone: the text keeps its ten lines for the page to clip or scroll.
					expect(Math.abs(long.content - 10 * height)).toBeLessThan(ROUNDING)
					expect(requireValue(texts[index * 2 + 1]).height).toBe(height)
				}
				// The control: with no class, ten lines take ten lines.
				expect(texts.slice(-2).map((text) => text.height)).toEqual([10 * height, height])
			} finally {
				fixture.remove()
			}
		}
	})

	it('gives every figure one width with font-tabular, marks a zero with font-slashed-zero, draws small capitals with font-small-caps, and parts joined letters with font-ligatures-none, beside unclassed text', () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		expect(utilities.font).toEqual({
			tabular: 'font-tabular',
			slashed: { zero: 'font-slashed-zero' },
			small: { caps: 'font-small-caps' },
			ligatures: { none: 'font-ligatures-none' },
		})
		// Candara ships on Windows with proportional figures and ligatures; Linux falls through to system-ui.
		const fixture = render(
			'<p style="font-family: \'Candara\', system-ui, sans-serif"><span></span></p>',
		)
		teardown.add(() => fixture.remove())
		const span = requireValue(fixture.querySelector('span'))
		const measure = Object.fromEntries(
			['', ...Object.values(utilities.font).flatMap((name) => Object.values({ name }))]
				.map((name) => (typeof name === 'string' ? name : requireValue(Object.values(name)[0])))
				.map((name) => {
					span.className = name
					return [
						name,
						['1111', '8888', 'cargo', '-> office'].map((text) => {
							span.textContent = text
							return span.getBoundingClientRect().width
						}),
					]
				}),
		)
		const [one, eight, word, pair] = requireValue(measure[''])
		const tabular = requireValue(measure['font-tabular'])
		expect(tabular[0]).toBe(tabular[1])
		expect(requireValue(measure['font-small-caps'])[2]).not.toBe(word)
		// The controls hold for a body font with proportional figures and joined letters, as the pinned
		// browser host's is: without a class, the figures differ in width and the letters join.
		expect(one).not.toBe(eight)
		expect(requireValue(measure['font-ligatures-none'])[3]).not.toBe(pair)
		const computed = [
			['font-tabular', 'font-variant-numeric', 'tabular-nums'],
			['font-slashed-zero', 'font-variant-numeric', 'slashed-zero'],
			['font-small-caps', 'font-variant-caps', 'small-caps'],
			['font-ligatures-none', 'font-variant-ligatures', 'none'],
		] as const
		for (const [name, property, value] of computed) {
			span.className = ''
			expect(readStyle(span, property)).toBe('normal')
			span.className = name
			expect(readStyle(span, property)).toBe(value)
		}
	})

	it('evens the lines of a heading with text-balance, keeps a last word from standing alone with text-pretty, and breaks a long word in the language of its text with hyphens-auto and never with hyphens-none', () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		expect(utilities.hyphens).toEqual({ auto: 'hyphens-auto', none: 'hyphens-none' })
		const heading = 'Night freight for the northern lanes leaves at ten'
		const fixture = render(
			`<div style="inline-size: 240px"><h3 class="h5">${heading}</h3><h3 class="h5 text-balance">${heading}</h3></div>` +
				'<div style="inline-size: 300px"><p></p><p class="text-pretty"></p></div>' +
				['', 'hyphens-auto', 'hyphens-auto', 'hyphens-auto hyphens-none']
					.map(
						(name, index) =>
							`<p class="${name}" lang="${index === 2 ? '' : 'en'}" style="inline-size: 6.25rem">International transportation documentation</p>`,
					)
					.join(''),
		)
		teardown.add(() => fixture.remove())
		const [plain, balanced] = Array.from(fixture.querySelectorAll('h3'), (element) => {
			const widths = readLineBoxes(element).map(({ width }) => width)
			return [widths.length, Math.max(...widths) - Math.min(...widths)] as const
		})
		expect(requireValue(balanced)[0]).toBe(requireValue(plain)[0])
		expect(requireValue(balanced)[1]).toBeLessThan(requireValue(plain)[1])

		// A paragraph grows by one word until its last line holds that word alone; the class then moves
		// a second word down.
		const [stock, pretty] = Array.from(fixture.querySelectorAll('div:nth-of-type(2) > p'))
		const [first, last] = [stock, pretty].map((element) => requireValue(element))
		if (first === undefined || last === undefined) throw new Error('The fixture holds no paragraph')
		first.textContent = 'cargo'
		const word = requireValue(readLineBoxes(first)[0]).width
		const alone = requireValue(
			Array.from({ length: 20 }, (_, index) =>
				Array.from({ length: index + 20 }, () => 'cargo').join(' '),
			).find((text) => {
				first.textContent = text
				return requireValue(readLineBoxes(first).at(-1)).width < word + 1
			}),
		)
		last.textContent = alone
		expect(requireValue(readLineBoxes(last).at(-1)).width).toBeGreaterThan(word + 1)

		const [bare, auto, speechless, none] = Array.from(
			fixture.querySelectorAll('p[lang]'),
			(element) => element.scrollWidth > element.clientWidth,
		)
		// The controls: a word without the class, and a text without a language, run past the column.
		expect([bare, auto, speechless, none]).toEqual([true, false, true, true])
	})

	it('trims a label to the height of its capitals with text-trim, so an icon beside it centers on them, beside an unclassed label', () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			['', utilities.text.trim]
				.map(
					(name) =>
						`<div class="d-flex align-items-center" style="line-height: 40px"><span class="${name}">BAY</span></div>`,
				)
				.join(''),
		)
		teardown.add(() => fixture.remove())
		const [plain, trimmed] = Array.from(
			fixture.querySelectorAll('span'),
			(label) => label.getBoundingClientRect().height,
		)
		const size = Number.parseFloat(
			readStyle(requireValue(fixture.querySelector('span')), 'font-size'),
		)
		expect(plain).toBe(40)
		// A capital stands between six and eight tenths of its font size in every text face.
		expect(requireValue(trimmed) / size).toBeGreaterThan(0.6)
		expect(requireValue(trimmed) / size).toBeLessThan(0.8)
	})

	it('grows a headline of any length until its longest line fills the column with text-fit, at 390 px and in a wide column, beside an unclassed headline', () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const texts = ['Night freight', 'Night freight to Kiel, Gdansk, and Rotterdam']
		for (const width of [358, 900]) {
			const fixture = render(
				`<div style="inline-size: ${width}px">${['', utilities.text.fit]
					.flatMap((name) => texts.map((text) => `<h3 class="${name}">${text}</h3>`))
					.join('')}</div>`,
			)
			try {
				const [short, long, fitted, wrapped] = Array.from(
					fixture.querySelectorAll('h3'),
					(element) => Math.max(...readLineBoxes(element).map((line) => line.width)),
				)
				expect(Math.abs(requireValue(fitted) - width)).toBeLessThan(1)
				expect(Math.abs(requireValue(wrapped) - width)).toBeLessThan(1)
				// The controls: an unclassed headline stops short of the column.
				expect(requireValue(short)).toBeLessThan(width - 1)
				expect(requireValue(long)).toBeLessThan(width - 1)
			} finally {
				fixture.remove()
			}
		}
	})

	it('hangs every line but the first with text-indent-hanging, beside an unclassed paragraph', () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const words = Array.from({ length: 40 }, () => 'freight').join(' ')
		const fixture = render(
			`<div style="inline-size: 300px">${['', utilities.text.indent.hanging]
				.map((name) => `<p class="${name}">T${words}</p>`)
				.join('')}</div>`,
		)
		teardown.add(() => fixture.remove())
		const edge = requireValue(fixture.querySelector('p')).getBoundingClientRect().left
		const [plain, hanging] = Array.from(fixture.querySelectorAll('p'), (element) =>
			readLineBoxes(element).map((line) => Math.round(line.left - edge)),
		)
		expect(new Set(plain)).toEqual(new Set([0]))
		expect(requireValue(hanging)[0]).toBe(0)
		expect(new Set(requireValue(hanging).slice(1))).toEqual(new Set([32]))
	})

	it('flows a text through two or three columns from each breakpoint up and through one below it, and sets a heading across them all with column-span-all', async () => {
		const original = { width: innerWidth, height: innerHeight }
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const { columns } = utilities
		expect(Object.keys(columns)).toEqual([
			'2',
			'3',
			...BREAKPOINTS.map(([breakpoint]) => breakpoint),
		])
		expect(utilities.column).toEqual({ span: { all: 'column-span-all' } })
		const words = Array.from({ length: 90 }, () => 'freight').join(' ')
		const names = [
			['2', columns['2'], 0],
			['3', columns['3'], 0],
			...BREAKPOINTS.flatMap(([breakpoint, width]) =>
				(['2', '3'] as const).map((count) => [count, columns[breakpoint][count], width] as const),
			),
		] as const
		try {
			for (const [, width] of BREAKPOINTS) {
				for (const viewport of [width - 1, width]) {
					await page.viewport(viewport, 800)
					const fixture = render(
						names
							.map(
								([, name]) =>
									`<div class="${name}"><h4 class="column-span-all">Lanes</h4><p>${words}</p></div>`,
							)
							.join(''),
					)
					try {
						const readings = Array.from(fixture.children, (host) => [
							new Set(readLineBoxes(requireValue(host.lastElementChild)).map(({ left }) => left))
								.size,
							requireValue(host.firstElementChild).getBoundingClientRect().width ===
								host.getBoundingClientRect().width,
						])
						expect(readings).toEqual(
							names.map(([count, , from]) => [viewport >= from ? Number(count) : 1, true]),
						)
					} finally {
						fixture.remove()
					}
				}
			}
		} finally {
			await page.viewport(original.width, original.height)
		}
	})

	it('repeats the padding of a wrapped highlight on each of its lines with box-decoration-clone, beside a highlight whose later line starts at the edge', () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		expect(utilities.box).toEqual({ decoration: { clone: 'box-decoration-clone' } })
		const fixture = render(
			`<div style="inline-size: 200px">${['', utilities.box.decoration.clone]
				.map((name) => `<p><mark class="px-3 ${name}">The seal on bay seven is broken</mark></p>`)
				.join('')}</div>`,
		)
		teardown.add(() => fixture.remove())
		const [sliced, cloned] = Array.from(fixture.querySelectorAll('mark'), (mark) => {
			const boxes = Array.from(mark.getClientRects(), ({ left }) => left)
			return readLineBoxes(mark).map((line, index) => Math.round(line.left - Number(boxes[index])))
		})
		expect(requireValue(sliced).slice(0, 2)).toEqual([16, 0])
		expect(requireValue(cloned).slice(0, 2)).toEqual([16, 16])
	})

	it('marks each item with a check or a dash, and numbers a nested list by its own numbers and its parents from the start the list declares and the value an item sets', () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		expect(utilities.list).toEqual({
			check: 'list-check',
			dash: 'list-dash',
			multilevel: 'list-multilevel',
		})
		// A marker inside its item moves the item's text by its own width, which a literal of the mark
		// measures in the figures of one width that the browser gives every marker. The step from 99 to
		// 100 widens the mark, so it shows that the count goes on from a value. A bullet list inside a
		// numbered one keeps its bullets.
		const marks = [
			['check', '\u2713 '],
			['dash', '\u2013 '],
			['four', '4 '],
			['five', '4.1 '],
			['deep', '4.1.1 '],
			['next', '5 '],
			['valued', '99 '],
			['under', '99.10 '],
			['after', '100 '],
		] as const
		const fixture = render(
			`<div style="list-style-position: inside">` +
				'<ul class="list-check"><li data-mark="check">Seal</li></ul>' +
				'<ul class="list-dash"><li data-mark="dash">Seal</li></ul>' +
				'<ol class="list-multilevel" start="4"><li data-mark="four">Seal<ol><li data-mark="five">Seal<ol><li data-mark="deep">Seal</li></ol></li></ol><ul><li data-mark="bullet">Seal</li></ul></li><li data-mark="next">Seal</li><li data-mark="valued" value="99">Seal<ol><li data-mark="under" value="10">Seal</li></ol></li><li data-mark="after">Seal</li></ol>' +
				`${marks.map(([key, mark]) => `<p><span class="font-tabular" data-literal="${key}" style="white-space: pre">${mark}</span></p>`).join('')}</div>`,
		)
		teardown.add(() => fixture.remove())
		for (const [key] of marks) {
			const item = requireValue(fixture.querySelector(`[data-mark="${key}"]`))
			const literal = requireValue(fixture.querySelector(`[data-literal="${key}"]`))
			const text = requireValue(readLineBoxes(item)[0])
			const indent = text.left - item.getBoundingClientRect().left
			expect(Math.abs(indent - literal.getBoundingClientRect().width)).toBeLessThan(ROUNDING)
		}
		expect(
			getComputedStyle(requireValue(fixture.querySelector('[data-mark="bullet"]')), '::marker')
				.content,
		).toBe('normal')
	})

	it('stands a text in one vertical line with writing-mode-vertical-rl, holds its letters upright with text-upright, and dots each letter with text-emphasis-dot, beside unclassed text', () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		expect(utilities.writing).toEqual({ mode: { vertical: { rl: 'writing-mode-vertical-rl' } } })
		const fixture = render(
			['', 'writing-mode-vertical-rl', 'writing-mode-vertical-rl text-upright', 'text-emphasis-dot']
				.map((name) => `<div><span class="d-inline-block ${name}">HB 20</span></div>`)
				.join(''),
		)
		teardown.add(() => fixture.remove())
		const [plain, turned, upright, dotted] = Array.from(
			fixture.querySelectorAll('span'),
			(span) => {
				const { width, height } = span.getBoundingClientRect()
				return {
					width,
					height,
					rows: countLineRows(span),
					mark: readStyle(span, 'text-emphasis-style'),
				}
			},
		)
		expect(requireValue(plain).width).toBeGreaterThan(requireValue(plain).height)
		expect(requireValue(turned).height).toBeCloseTo(requireValue(plain).width, 0)
		// An upright letter takes its line's full height, so the column stands taller than a turned one.
		expect(requireValue(upright).height).toBeGreaterThan(requireValue(turned).height)
		expect([plain, dotted].map((reading) => reading?.mark)).toEqual(['none', 'dot'])
	})

	it('preserves embedded line breaks while wrapping long lines with text-pre-wrap and beats text-wrap, beside an unclassed paragraph', async () => {
		const original = { width: innerWidth, height: innerHeight }
		teardown.add(() => page.viewport(original.width, original.height))
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const preWrap = utilities.text.pre.wrap
		for (const width of [390, 1280]) {
			await page.viewport(width, 800)
			const fixture = render(
				`<div style="inline-size: 200px; line-height: ${LINE}px">` +
					`<p class="${preWrap} mb-0" data-case="pre">Alpha\nBeta</p>` +
					`<p class="text-wrap ${preWrap} mb-0" data-case="over-wrap">Alpha\nBeta</p>` +
					`<p class="text-nowrap ${preWrap} mb-0" data-case="over-nowrap">Alpha\nBeta</p>` +
					`<p class="${preWrap} mb-0" data-case="long">Harbor dispatch note for the northern container lanes arriving tonight</p>` +
					`<p class="mb-0" data-case="plain">Alpha\nBeta</p>` +
					'</div>',
			)
			try {
				for (const key of ['pre', 'over-wrap', 'over-nowrap']) {
					const paragraph = requireValue(fixture.querySelector(`[data-case="${key}"]`))
					expect(readStyle(paragraph, 'white-space'), `${width} ${key}`).toBe('pre-wrap')
					expect(
						Math.abs(paragraph.getBoundingClientRect().height - LINE * 2),
						`${width} ${key} lines`,
					).toBeLessThan(ROUNDING)
				}
				const long = requireValue(fixture.querySelector('[data-case="long"]'))
				expect(long.getBoundingClientRect().height, `${width} wraps long`).toBeGreaterThan(LINE)
				expect(long.scrollWidth, `${width} fits column`).toBeLessThanOrEqual(long.clientWidth + 1)
				const plain = requireValue(fixture.querySelector('[data-case="plain"]'))
				expect(readStyle(plain, 'white-space'), `${width} plain`).toBe('normal')
				expect(
					Math.abs(plain.getBoundingClientRect().height - LINE),
					`${width} plain line`,
				).toBeLessThan(ROUNDING)
			} finally {
				fixture.remove()
			}
		}
	})

	it('steps font-size to Bootstrap fs-1 through fs-6 from each breakpoint up, including fluid RFS sizes below 1200 px and fixed sizes from 1200 px, and beats base fs utilities', async () => {
		const original = { width: innerWidth, height: innerHeight }
		teardown.add(() => page.viewport(original.width, original.height))
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const levels = ['1', '2', '3', '4', '5', '6'] as const
		const fixture = render(
			'<p data-ref="plain">Harbor</p>' +
				levels.map((level) => `<p class="fs-${level}" data-ref="${level}">Harbor</p>`).join('') +
				BREAKPOINTS.flatMap(([bp]) =>
					levels.map(
						(level) =>
							`<p class="${utilities.fs[bp][level]}" data-bp="${bp}" data-level="${level}">Harbor</p>`,
					),
				).join('') +
				`<p class="fs-5 ${utilities.fs.sm['6']}" data-override="step-down">Harbor</p>` +
				`<p class="${utilities.fs.sm['1']} ${utilities.fs.md['6']}" data-override="chain">Harbor</p>`,
		)
		teardown.add(() => fixture.remove())
		const widths = [390, 575, 576, 767, 768, 991, 992, 1199, 1200, 1280, 1399, 1400]
		for (const width of widths) {
			await page.viewport(width, 800)
			const plain = readStyle(
				requireValue(fixture.querySelector('[data-ref="plain"]')),
				'font-size',
			)
			const stock = Object.fromEntries(
				levels.map((level) => [
					level,
					readStyle(requireValue(fixture.querySelector(`[data-ref="${level}"]`)), 'font-size'),
				]),
			)
			for (const [bp, minWidth] of BREAKPOINTS) {
				for (const level of levels) {
					const node = requireValue(
						fixture.querySelector(`[data-bp="${bp}"][data-level="${level}"]`),
					)
					expect(readStyle(node, 'font-size'), `${bp}-${level} at ${width}`).toBe(
						width >= minWidth ? stock[level] : plain,
					)
				}
			}
			const stepDown = requireValue(fixture.querySelector('[data-override="step-down"]'))
			expect(readStyle(stepDown, 'font-size'), `step-down at ${width}`).toBe(
				width >= 576 ? stock['6'] : stock['5'],
			)
			const chain = requireValue(fixture.querySelector('[data-override="chain"]'))
			expect(readStyle(chain, 'font-size'), `chain at ${width}`).toBe(
				width >= 768 ? stock['6'] : width >= 576 ? stock['1'] : plain,
			)
		}
	})
})

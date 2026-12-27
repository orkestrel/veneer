import { requireValue } from '@orkestrel/test'
import { matchesColor, readClasses, readStyle, readToken } from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { Typography, collectNames } from '@app/browser'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { PACK_STORAGE } from '../../../../app/browser/constants.js'
import reboot from '../../../../app/browser/sections/reboot.html?raw'
import typography from '../../../../app/browser/sections/typography.html?raw'
import systems from '../../../../app/browser/sections/writing-systems.html?raw'
import {
	applyPack,
	applyTheme,
	buildShowcase,
	collectTextSubjects,
	countLineRows,
	enterShowcaseRegion,
	readPaintedContrast,
	readLineBoxes,
	resetShowcase,
	resolveSpecimen,
	waitForPaint,
} from '../../../setupBrowser.js'

const VIEWPORT = Object.freeze({ width: innerWidth, height: innerHeight })
const LOOKS = [
	['default', 'light', false],
	['default', 'dark', false],
	['One Half', 'light', true],
	['One Half', 'dark', true],
] as const
// The figures each region gains, by caption title.
const SPECIMENS = [
	[
		'Typography',
		[
			'List marks',
			'Font settings',
			'Figures of one width',
			'Line breaks',
			'Hanging indent',
			'Text in columns',
			'Columns from a breakpoint',
			'Passages and highlights',
			'Trimmed label',
			'Fitted headline',
			'Quotes set apart',
			'Rules with a word',
		],
	],
	[
		'Reboot',
		['Inline elements', 'Bare controls', 'Disabled bare controls', 'Read-only bare controls'],
	],
	['Writing systems', ['Ruby notes', 'Upright text', 'Emphasis marks', 'Language rules']],
] as const

describe('Typography', () => {
	describe.each(LOOKS)(
		'text specimens in the %s pack and %s mode at 390 px',
		(_pack, mode, packed) => {
			beforeAll(async () => {
				await page.viewport(1280, 844)
				await buildShowcase()
				await applyPack(packed)
				await applyTheme(mode)
			})

			// The contents stand open at 1280 px, so each case enters its region there.
			beforeEach(async () => {
				await page.viewport(1280, 844)
			})

			afterAll(async () => {
				localStorage.removeItem(PACK_STORAGE)
				await resetShowcase(VIEWPORT)
			})

			it.each(SPECIMENS)(
				'keeps every added %s specimen inside its card with a gap between its blocks and reads its text over 4.5:1',
				async (region, titles) => {
					await enterShowcaseRegion(region)
					await page.viewport(390, 844)
					await waitForPaint()
					const root = document.documentElement
					expect(root.scrollWidth).toBe(root.clientWidth)
					const readings = titles.map((title) => {
						const figure = resolveSpecimen(title)
						const body = requireValue(figure.querySelector('.card-body'))
						const edge = body.getBoundingClientRect().right
						const blocks = [...body.children].map((child) => child.getBoundingClientRect())
						// The shared text sweep leaves the body of a specimen card out, so the case reads every
						// painted element there that holds a text of its own.
						const painted = [...body.querySelectorAll('*')].filter(
							(element) =>
								element.checkVisibility() &&
								element.closest('.visually-hidden') === null &&
								[...element.childNodes].some(
									(node) => node instanceof Text && node.data.trim() !== '',
								),
						)
						return {
							title,
							wide: Math.max(0, body.scrollWidth - body.clientWidth),
							outside: readLineBoxes(body).filter((line) => line.right > edge).length,
							touching: blocks.filter(
								(block, index) => block.bottom >= (blocks[index + 1]?.top ?? Infinity),
							).length,
							// WCAG 1.4.3 exempts a disabled control.
							faint: [...collectTextSubjects(figure), ...painted]
								.filter((element) => !element.matches(':disabled, :disabled *'))
								.filter((element) => readPaintedContrast(element) < 4.5)
								.map((element) => element.outerHTML),
						}
					})
					expect(readings).toStrictEqual(
						titles.map((title) => ({ title, wide: 0, outside: 0, touching: 0, faint: [] })),
					)
					// A faint ink planted in a body fails this reading.
					for (const title of titles) {
						const figure = resolveSpecimen(title)
						const ink = requireValue(
							[...figure.querySelectorAll('.card-body *')].find(
								(element) =>
									element.checkVisibility() &&
									[...element.childNodes].some(
										(node) => node instanceof Text && node.data.trim() !== '',
									),
							),
						)
						ink.classList.add('opacity-25')
						expect(readPaintedContrast(ink)).toBeLessThan(4.5)
						ink.classList.remove('opacity-25')
					}
				},
			)

			it('counts the clauses from the number typed, says the range, keeps the last count under a refused number, and holds every box and the focus', async () => {
				await enterShowcaseRegion('Typography')
				await page.viewport(390, 844)
				await waitForPaint()
				const figure = resolveSpecimen('List marks')
				const list = requireValue(figure.querySelector('ol'))
				const line = requireValue(figure.querySelector('[role="status"]'))
				const input = requireValue(figure.querySelector('input'))
				const field = page.elementLocator(input)
				await expect.element(page.getByRole('spinbutton', { name: 'First clause' })).toBe(input)
				const held = [...figure.querySelectorAll('li, input, label, [role="status"], figcaption')]
				const origin = figure.getBoundingClientRect().top
				const boxes = held
					.map((element) => element.getBoundingClientRect())
					.map((box) => [box.top - origin, box.left, box.width, box.height])
				expect(line.textContent?.trim()).toBe('Clauses run from 4 to 6.')
				for (const [typed, start, words, invalid] of [
					['12', 12, 'Clauses run from 12 to 14.', 'false'],
					['0', 12, 'Enter a whole number from 1 to 99.', 'true'],
					['', 12, 'Enter a whole number from 1 to 99.', 'true'],
					['99', 99, 'Clauses run from 99 to 101.', 'false'],
				] as const) {
					await field.fill(typed)
					expect(list.start).toBe(start)
					expect(line.textContent).toBe(words)
					expect(input.getAttribute('aria-invalid')).toBe(invalid)
					expect(input.classList.contains('is-invalid')).toBe(invalid === 'true')
					expect(document.activeElement).toBe(input)
					const top = figure.getBoundingClientRect().top
					expect(
						held
							.map((element) => element.getBoundingClientRect())
							.map((box) => [box.top - top, box.left, box.width, box.height]),
					).toStrictEqual(boxes)
				}
				const marks = ['ul.list-check', 'ul.list-dash'].map((selector) =>
					readStyle(requireValue(figure.querySelector(selector)), 'list-style-type'),
				)
				expect(marks).toStrictEqual(['vn-check', 'vn-dash'])
			})

			it('sets each font setting beside its stock text and lines the amounts of the classed column up by place', async () => {
				await enterShowcaseRegion('Typography')
				await page.viewport(390, 844)
				await waitForPaint()
				const settings = resolveSpecimen('Font settings')
				const readings = [...settings.querySelectorAll('tbody tr')].map((row) => {
					const [stock, classed] = [...row.querySelectorAll('td')]
					expect(classed?.textContent).toBe(stock?.textContent)
					return ['font-variant-numeric', 'font-variant-caps', 'font-variant-ligatures'].map(
						(property) => [stock, classed].map((cell) => readStyle(requireValue(cell), property)),
					)
				})
				expect(readings).toStrictEqual([
					[
						['normal', 'slashed-zero'],
						['normal', 'normal'],
						['normal', 'normal'],
					],
					[
						['normal', 'normal'],
						['normal', 'small-caps'],
						['normal', 'normal'],
					],
					[
						['normal', 'normal'],
						['normal', 'normal'],
						['normal', 'none'],
					],
				])
				const amounts = resolveSpecimen('Figures of one width')
				const widths = ['td:nth-child(2)', 'td:nth-child(3)'].map(
					(selector) =>
						new Set(
							[...amounts.querySelectorAll(selector)].map((cell) =>
								requireValue(readLineBoxes(cell)[0]).width.toFixed(1),
							),
						).size,
				)
				expect(requireValue(widths[0])).toBeGreaterThan(1)
				expect(widths[1]).toBe(1)
			})

			it('evens the balanced heading and breaks long words by hyphens alone in the column that takes them', async () => {
				await enterShowcaseRegion('Typography')
				await page.viewport(390, 844)
				await waitForPaint()
				const figure = resolveSpecimen('Line breaks')
				const spreads = [...figure.querySelectorAll('.h5')].map((heading) => {
					const widths = readLineBoxes(heading).map(({ width }) => width)
					return Math.max(...widths) - Math.min(...widths)
				})
				expect(requireValue(spreads[1])).toBeLessThan(requireValue(spreads[0]))
				const [auto, none] = ['.hyphens-auto', '.hyphens-none'].map((selector) =>
					requireValue(figure.querySelector(selector)),
				)
				expect(auto?.textContent).toBe(none?.textContent)
				// Hyphens fill each line, so the same words take fewer of them.
				expect(countLineRows(requireValue(auto))).toBeLessThan(countLineRows(requireValue(none)))
			})

			it('sets the later lines of a hanging entry in from the first', async () => {
				await enterShowcaseRegion('Typography')
				await page.viewport(390, 844)
				await waitForPaint()
				const figure = resolveSpecimen('Hanging indent')
				const entries = [...figure.querySelectorAll('.text-indent-hanging')].map((element) => {
					const edge = element.getBoundingClientRect().left
					return readLineBoxes(element).map((line) => Math.round(line.left - edge))
				})
				expect(entries).toHaveLength(2)
				for (const lines of entries) {
					expect(lines.length).toBeGreaterThan(1)
					expect([...new Set(lines)]).toStrictEqual([0, 32])
				}
			})

			it('sets the yard rules in two columns under one heading and splits no rule between them', async () => {
				await enterShowcaseRegion('Typography')
				await page.viewport(390, 844)
				await waitForPaint()
				const figure = resolveSpecimen('Text in columns')
				const host = requireValue(figure.querySelector('.columns-2'))
				const heading = requireValue(host.querySelector('.column-span-all'))
				expect(heading.getBoundingClientRect().width).toBe(host.getBoundingClientRect().width)
				const rules = [...host.querySelectorAll('li')]
				expect(new Set(rules.map((rule) => rule.getBoundingClientRect().left)).size).toBe(2)
				expect(rules.map((rule) => rule.getClientRects().length)).toStrictEqual(rules.map(() => 1))
				expect(
					rules.map((rule) => new Set(readLineBoxes(rule).map(({ left }) => left)).size),
				).toStrictEqual(rules.map(() => 1))
			})

			it('flows each row of the breakpoint table through one column below its breakpoint and through two and three from it up', async () => {
				await enterShowcaseRegion('Typography')
				const rows = [...resolveSpecimen('Columns from a breakpoint').querySelectorAll('tbody tr')]
				expect(rows).toHaveLength(6)
				for (const width of [390, 768, 1280]) {
					await page.viewport(width, 844)
					await waitForPaint()
					expect(
						rows.map((row) =>
							[...row.querySelectorAll('td > div')].map(
								(cell) =>
									new Set([...cell.children].map((item) => item.getBoundingClientRect().left)).size,
							),
						),
					).toStrictEqual(
						[0, 576, 768, 992, 1200, 1400].map((from) => (width >= from ? [2, 3] : [1, 1])),
					)
				}
			})

			it('tints the passage each link lands on, moves the focus to it, holds every box, and pads each line of the wrapped highlight', async () => {
				await enterShowcaseRegion('Typography')
				await page.viewport(390, 844)
				await waitForPaint()
				const figure = resolveSpecimen('Passages and highlights')
				const held = [...figure.querySelectorAll('p, li, figcaption')]
				const origin = figure.getBoundingClientRect().top
				const boxes = held
					.map((element) => element.getBoundingClientRect())
					.map((box) => [box.top - origin, box.left, box.width, box.height])
				const [seal, late] = ['typography-seal', 'typography-late'].map((id) =>
					requireValue(document.getElementById(id)),
				)
				const tint = readToken(figure, '--bs-secondary-bg')
				for (const [name, landed, other] of [
					['Broken seal', seal, late],
					['Late driver', late, seal],
				] as const) {
					await page.elementLocator(figure).getByRole('link', { name }).click()
					await expect.poll(() => document.activeElement).toBe(landed)
					expect(document.querySelector(':target')).toBe(landed)
					expect(matchesColor(readStyle(requireValue(landed), 'background-color'), tint)).toBe(true)
					expect(readStyle(requireValue(other), 'background-color')).toBe('rgba(0, 0, 0, 0)')
					expect(readPaintedContrast(requireValue(landed))).toBeGreaterThanOrEqual(4.5)
					const top = figure.getBoundingClientRect().top
					expect(
						held
							.map((element) => element.getBoundingClientRect())
							.map((box) => [box.top - top, box.left, box.width, box.height]),
					).toStrictEqual(boxes)
				}
				expect(
					figure
						.querySelector('a')
						?.getAttribute('href')
						?.split(':~:text=')
						.map(decodeURIComponent),
				).toStrictEqual(['#typography-seal', 'refuse the parcel'])
				expect(seal?.textContent?.replaceAll(/\s+/gu, ' ')).toContain('refuse the parcel')
				const mark = requireValue(figure.querySelector('mark'))
				const starts = Array.from(mark.getClientRects(), ({ left }) => left)
				expect(starts.length).toBeGreaterThan(1)
				expect(
					readLineBoxes(mark).map((line, index) => Math.round(line.left - Number(starts[index]))),
				).toStrictEqual(starts.map(() => 8))
			})

			it('centers the icon on the capitals of the trimmed label and fits both headlines to the column, at 390 px and at 1280 px', async () => {
				await enterShowcaseRegion('Typography')
				for (const width of [390, 1280]) {
					await page.viewport(width, 844)
					await waitForPaint()
					const labels = [...resolveSpecimen('Trimmed label').querySelectorAll('.p-3.border')]
					const [stock, trimmed] = labels.map(
						(label) => requireValue(label.lastElementChild).getBoundingClientRect().height,
					)
					expect(requireValue(trimmed)).toBeLessThan(requireValue(stock))
					const [icon, words] = [...requireValue(labels[1]).children].map((child) => {
						const box = child.getBoundingClientRect()
						return box.top + box.height / 2
					})
					expect(Math.abs(requireValue(icon) - requireValue(words))).toBeLessThan(1)
					const headlines = [...resolveSpecimen('Fitted headline').querySelectorAll('.text-fit')]
					expect(headlines).toHaveLength(2)
					for (const headline of headlines)
						expect(
							Math.abs(
								Math.max(...readLineBoxes(headline).map((line) => line.width)) -
									headline.getBoundingClientRect().width,
							),
						).toBeLessThan(1)
				}
			})

			it('sets a pull quote larger behind a start border, puts each source under its words, and centers a word between two equal rules', async () => {
				await enterShowcaseRegion('Typography')
				await page.viewport(390, 844)
				await waitForPaint()
				const quotes = resolveSpecimen('Quotes set apart')
				const [pull, signed, framed] = [...quotes.querySelectorAll('blockquote')]
				expect(readStyle(requireValue(pull), 'border-inline-start-width')).toBe('3px')
				expect(Number.parseFloat(readStyle(requireValue(pull), 'font-size'))).toBeGreaterThan(
					Number.parseFloat(readStyle(requireValue(signed), 'font-size')),
				)
				for (const quote of [signed, framed]) {
					const source = requireValue(quote?.nextElementSibling)
					expect(source.localName).toBe('figcaption')
					expect(source.getBoundingClientRect().top).toBeGreaterThanOrEqual(
						requireValue(quote).getBoundingClientRect().bottom,
					)
				}
				const rows = [...resolveSpecimen('Rules with a word').querySelectorAll('.d-flex.gap-3')]
				expect(rows).toHaveLength(1)
				for (const row of rows) {
					const [start, middle, end] = [...row.children].map((child) =>
						child.getBoundingClientRect(),
					)
					expect(requireValue(start).width).toBeGreaterThan(16)
					expect(requireValue(end).width).toBeCloseTo(requireValue(start).width, 1)
					expect(requireValue(middle).left - requireValue(start).right).toBeCloseTo(16, 1)
					expect(requireValue(end).left - requireValue(middle).right).toBeCloseTo(16, 1)
				}
			})

			it('draws each inline element in the browser way, prints the nested quotation in its own marks, and stops each tab at the eighth character', async () => {
				await enterShowcaseRegion('Reboot')
				await page.viewport(390, 844)
				await waitForPaint()
				const figure = resolveSpecimen('Inline elements')
				expect(
					['dfn', 'u', 'i', 'b', 'em', 's', 'mark', 'q', 'sup', 'sub', 'data', 'bdi', 'bdo', 'wbr']
						.concat('hgroup > h3 + p', 'pre')
						.filter((selector) => figure.querySelector(selector) === null),
				).toStrictEqual([])
				const [pre] = [...figure.querySelectorAll('pre')]
				const lines = requireValue(pre).textContent?.split('\n') ?? []
				expect(lines.map((line) => line.split('\t').length)).toStrictEqual([2, 2, 2])
				expect(readStyle(requireValue(pre), 'tab-size')).toBe('8')
				expect(readStyle(requireValue(figure.querySelector('s')), 'text-decoration-line')).toBe(
					'line-through',
				)
				const reversed = requireValue(figure.querySelector('bdo'))
				const node = requireValue(reversed.firstChild)
				const [first, last] = [0, reversed.textContent.length - 1].map((offset) => {
					const range = document.createRange()
					range.setStart(node, offset)
					range.setEnd(node, offset + 1)
					return range.getBoundingClientRect().left
				})
				expect(requireValue(first)).toBeGreaterThan(requireValue(last))
			})

			it('gives the month and week fields the box, the focus ring, and the disabled and read-only surfaces of the date field', async () => {
				await enterShowcaseRegion('Reboot')
				await page.viewport(390, 844)
				await waitForPaint()
				for (const state of ['reboot', 'reboot-disabled', 'reboot-readonly']) {
					const [date, month, week] = ['date', 'month', 'week'].map((type) => {
						const field = requireValue(document.getElementById(`${state}-${type}`))
						expect(field.getAttribute('type')).toBe(type)
						const { width, height } = field.getBoundingClientRect()
						return [
							width,
							height,
							...['background-color', 'border-top-color', 'border-radius', 'padding', 'color'].map(
								(property) => readStyle(field, property),
							),
						]
					})
					expect([month, week]).toStrictEqual([date, date])
				}
				const month = requireValue(document.getElementById('reboot-month'))
				const week = requireValue(document.getElementById('reboot-week'))
				const rest = [month, week].map((field) => field.getBoundingClientRect().height)
				month.focus()
				await expect.poll(() => readStyle(month, 'box-shadow')).not.toBe('none')
				expect(document.activeElement).toBe(month)
				await page.elementLocator(week).fill('2026-W42')
				expect(document.activeElement).toBe(week)
				expect([month, week].map((field) => field.getBoundingClientRect().height)).toStrictEqual(
					rest,
				)
			})

			it('sets ruby over its base, stands vertical text on its end or upright, dots the stressed word, and follows the language of each row', async () => {
				await enterShowcaseRegion('Writing systems')
				await page.viewport(390, 844)
				await waitForPaint()
				const notes = [...resolveSpecimen('Ruby notes').querySelectorAll('ruby')]
				expect(notes.length).toBeGreaterThan(1)
				for (const ruby of notes) {
					const note = requireValue(ruby.querySelector('rt')).getBoundingClientRect()
					const base = document.createRange()
					base.selectNode(requireValue(ruby.firstChild))
					// The boxes include the space above and below the letters, so they overlap by a little.
					expect(note.top + note.height / 2).toBeLessThan(base.getBoundingClientRect().top)
				}
				const vertical = [
					...resolveSpecimen('Upright text').querySelectorAll('.writing-mode-vertical-rl'),
				]
				expect(vertical.map((text) => readStyle(text, 'text-orientation'))).toStrictEqual([
					'mixed',
					'upright',
					'mixed',
				])
				for (const text of vertical) {
					const box = text.getBoundingClientRect()
					expect(box.height).toBeGreaterThan(box.width)
				}
				const stressed = [
					...resolveSpecimen('Emphasis marks').querySelectorAll('.text-emphasis-dot'),
				]
				expect(stressed.map((text) => readStyle(text, 'text-emphasis-style'))).toStrictEqual([
					'dot',
				])
				const rows = [...resolveSpecimen('Language rules').querySelectorAll('tbody tr')]
				expect(rows.map((row) => row.getAttribute('lang'))).toStrictEqual(['en', 'de', 'fr', 'tr'])
				// The Turkish capital of i keeps its dot, so the same letters draw another word.
				const capitals = rows.map((row) => row.querySelector('.text-uppercase'))
				expect(capitals.at(-1)).toHaveProperty('innerText', 'İSTANBUL')
				expect(capitals[0]).toHaveProperty('innerText', 'ISTANBUL')
				const marks = rows.map(
					(row) => requireValue(readLineBoxes(requireValue(row.querySelector('q')))[0]).left,
				)
				expect(marks.length).toBe(4)
			})
		},
	)

	it.each([
		['typography', typography],
		['reboot', reboot],
		['writing-systems', systems],
	])(
		'carries no style attribute and only registry classes in the %s section',
		(_section, markup) => {
			const template = document.createElement('template')
			template.innerHTML = markup
			expect(template.content.querySelectorAll('figure.card').length).toBeGreaterThan(0)
			expect(template.content.querySelectorAll('[style]')).toHaveLength(0)
			const registry = new Set(collectNames(CLASS_NAMES))
			expect(
				[...readClasses(template.content)].filter((name) => !registry.has(name)),
			).toStrictEqual([])
		},
	)

	it('changes nothing on load and releases the start field on destroy', async () => {
		const host = document.createElement('div')
		host.innerHTML = typography
		document.body.append(host)
		const before = host.innerHTML
		const specimens = new Typography(host)
		try {
			expect(specimens.element).toBe(host)
			expect(specimens.destroyed).toBe(false)
			expect(host.innerHTML).toBe(before)
			const field = requireValue(host.querySelector('input'))
			const list = requireValue(host.querySelector('ol'))
			await userEvent.fill(field, '9')
			expect(list.start).toBe(9)
			specimens.destroy()
			specimens.destroy()
			expect(specimens.destroyed).toBe(true)
			await userEvent.fill(field, '12')
			expect(list.start).toBe(9)
		} finally {
			specimens.destroy()
			host.remove()
		}
	})
})

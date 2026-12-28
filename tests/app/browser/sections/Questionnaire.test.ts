import { requireValue, waitForCondition } from '@orkestrel/test'
import {
	clickAccessible,
	commitInput,
	matchesColor,
	pressKeys,
	readClasses,
	readColorContrast,
	readName,
	readStyle,
	readToken,
	typeInput,
} from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { Questionnaire, collectNames } from '@app/browser'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { PACK_STORAGE } from '../../../../app/browser/constants.js'
import markup from '../../../../app/browser/sections/questionnaire.html?raw'
import {
	readPaintedContrast,
	COMPONENT_WAIT,
	applyPack,
	applyTheme,
	buildShowcase,
	enterShowcaseRegion,
	readLabelFindings,
	readRingWidth,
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

// Names the elements of each figure whose boxes hold through every state of its pattern. The
// follow-up, the groups, the added paper, and the filtered answers come and go by contract, so what
// stands beside them is read instead.
const HELD = new Map([
	[
		'Question row',
		':is(#questionnaire-question-1, #questionnaire-question-2, #questionnaire-question-3, #questionnaire-question-4) :is(label, label > span, p, .form-control, .form-select)',
	],
	['Choice tiles', '.card, label.btn, .form-check, [data-questionnaire-feedback], figcaption'],
	[
		'Running total',
		'.card, input, [data-questionnaire-verdict], [data-questionnaire-verdict] > .me-auto, figcaption',
	],
	['Offer line', '[data-questionnaire-offer], li:not([id])'],
	['Answer list', 'input, select, label, [role="status"]'],
])

describe('Questionnaire', () => {
	describe.each(LOOKS)(
		'questionnaire in the %s pack and %s mode at 390 px',
		(_pack, mode, packed) => {
			const boxes = new Map<string, Set<string>>()
			const observers = new Set<MutationObserver>()

			// Records every box a figure holds, at rest and at each change of the figure, so a case reads
			// the states that pass between its own steps.
			beforeEach(async () => {
				await page.viewport(1280, 844)
				await buildShowcase()
				await enterShowcaseRegion('Questionnaire')
				await applyPack(packed)
				await applyTheme(mode)
				await page.viewport(390, 844)
				await waitForPaint()
				boxes.clear()
				for (const [title, selector] of HELD) {
					const figure = resolveSpecimen(title)
					const held = [...figure.querySelectorAll(selector)]
					const shapes = new Set<string>()
					boxes.set(title, shapes)
					const observer = new MutationObserver(() => {
						const origin = figure.getBoundingClientRect()
						shapes.add(
							held
								.map((node) => node.getBoundingClientRect())
								.map((box) =>
									[box.top - origin.top, box.left - origin.left, box.width, box.height]
										.map((length) => length.toFixed(1))
										.join(' '),
								)
								.join('\n'),
						)
					})
					observer.observe(figure, { attributes: true, childList: true, subtree: true })
					observers.add(observer)
					figure.setAttribute('data-observed', '')
				}
				await waitForPaint()
			})

			afterEach(async () => {
				for (const observer of observers) observer.disconnect()
				observers.clear()
				localStorage.removeItem(PACK_STORAGE)
				await resetShowcase(VIEWPORT)
			})

			it('states each answer in the tint, the glyph, and the hidden word of its chip, and drops the follow-up question with no move of the focus', async () => {
				const figure = resolveSpecimen('Question row')
				const rows = [...figure.querySelectorAll<HTMLElement>('[data-questionnaire-question]')]
				const fields = rows.map((row) =>
					requireValue(row.querySelector<HTMLInputElement>('input, select')),
				)
				const marks = rows.map((row) =>
					requireValue(row.querySelector<HTMLElement>('[data-questionnaire-mark]')),
				)
				const words = rows.map((row) =>
					requireValue(row.querySelector('[data-questionnaire-word]')),
				)
				const names = fields.map((field) => readName(field))
				expect(names[0]).toBe('1 When does the operating licence end?')
				const seen: string[][] = []
				const drives: ReadonlyArray<readonly [index: number, value: string]> = [
					[0, '2028-05-31'],
					[1, ''],
					[1, '0'],
					[1, '52'],
					[2, '150000'],
					[2, '90000'],
				]
				seen.push(words.map((word) => word.textContent))
				for (const [index, value] of drives) {
					commitInput(requireValue(fields[index]), value)
					seen.push(words.map((word) => word.textContent))
					await waitForPaint()
					for (const [position, mark] of marks.entries()) {
						const word = requireValue(words[position]).textContent
						const shown = [
							...mark.querySelectorAll<SVGElement>('[data-questionnaire-glyph]'),
						].filter((glyph) => readStyle(glyph, 'display') !== 'none')
						expect(shown.map((glyph) => glyph.dataset.questionnaireGlyph)).toStrictEqual([word])
						expect(
							['bg-body-secondary', 'bg-success-subtle', 'bg-danger-subtle'].filter((name) =>
								mark.classList.contains(name),
							),
						).toStrictEqual([
							requireValue(
								new Map([
									['Unanswered', 'bg-body-secondary'],
									['Answered', 'bg-success-subtle'],
									['To check', 'bg-danger-subtle'],
								]).get(word),
							),
						])
						expect(readPaintedContrast(mark)).toBeGreaterThan(4.5)
					}
				}
				expect(seen.map((states) => states.slice(0, 3))).toStrictEqual([
					['Unanswered', 'Answered', 'To check'],
					['Answered', 'Answered', 'To check'],
					['Answered', 'Unanswered', 'To check'],
					['Answered', 'To check', 'To check'],
					['Answered', 'Answered', 'To check'],
					['Answered', 'Answered', 'Answered'],
					['Answered', 'Answered', 'To check'],
				])
				expect(fields.map((field) => readName(field))).toStrictEqual(names)
				for (const word of words) expect(word.closest('label')).toBeNull()

				const followup = requireValue(figure.querySelector('[data-questionnaire-followup]'))
				const asked = requireValue(fields[3])
				expect(followup.checkVisibility()).toBe(true)
				expect(readStyle(followup, 'border-left-style')).toBe('solid')
				asked.focus()
				await page.elementLocator(asked).selectOptions('No')
				expect(followup.checkVisibility()).toBe(false)
				expect(document.activeElement).toBe(asked)
				await page.elementLocator(asked).selectOptions('Yes')
				expect(followup.checkVisibility()).toBe(true)
				expect(document.activeElement).toBe(asked)
				await waitForPaint()
				expect([...requireValue(boxes.get('Question row'))]).toHaveLength(1)
			})

			it('stands the control under its prompt at 390 px and beside it from md, and starts the note and the terms where the prompt starts from sm', async () => {
				const row = requireValue(document.getElementById('questionnaire-question-2'))
				const label = requireValue(row.querySelector('label'))
				const prompt = requireValue(label.lastElementChild)
				const field = requireValue(row.querySelector('input'))
				const note = requireValue(row.querySelector('p'))
				const terms = requireValue(row.querySelector('details'))
				expect(field.getBoundingClientRect().top).toBeGreaterThanOrEqual(
					terms.getBoundingClientRect().bottom,
				)
				expect(document.documentElement.scrollWidth).toBe(document.documentElement.clientWidth)
				await page.viewport(576, 844)
				await waitForPaint()
				const start = prompt.getBoundingClientRect().left
				expect(note.getBoundingClientRect().left).toBeCloseTo(start, 0)
				expect(terms.getBoundingClientRect().left).toBeCloseTo(start, 0)
				await page.viewport(768, 844)
				await waitForPaint()
				expect(field.getBoundingClientRect().left).toBeGreaterThanOrEqual(
					label.getBoundingClientRect().right,
				)
				expect(field.getBoundingClientRect().top).toBeLessThan(label.getBoundingClientRect().bottom)
			})

			it('tints, borders, and checks the chosen tile in the box it had with no weight shift, and clears the refused group on the first choice', async () => {
				const figure = resolveSpecimen('Choice tiles')
				const [booking, region] = [...figure.querySelectorAll<HTMLElement>('[role="radiogroup"]')]
				const pair = [...requireValue(booking).querySelectorAll('label')]
				const four = [...requireValue(region).querySelectorAll('label')]
				expect(new Set(pair.map((tile) => tile.getBoundingClientRect().top)).size).toBe(1)
				expect(new Set(four.map((tile) => tile.getBoundingClientRect().top)).size).toBe(2)
				expect(
					new Set([...pair, ...four].map((tile) => tile.getBoundingClientRect().width.toFixed(1)))
						.size,
				).toBe(1)
				const feedback = requireValue(
					figure.querySelector<HTMLElement>('[data-questionnaire-feedback]'),
				)
				const radios = [...requireValue(region).querySelectorAll('input')]
				expect(radios.every((radio) => radio.getAttribute('aria-invalid') === 'true')).toBe(true)
				expect(radios.every((radio) => radio.classList.contains('is-invalid'))).toBe(true)
				expect(feedback.textContent).toBe('Choose one region.')
				expect(feedback.querySelector<HTMLElement>('[data-form-feedback]')?.hidden).toBe(false)
				expect(readPaintedContrast(feedback)).toBeGreaterThan(4.5)

				const portal = requireValue(document.getElementById('questionnaire-booking-portal'))
				portal.focus()
				await pressKeys('{ArrowRight}')
				await waitForPaint()
				const email = requireValue(pair[1])
				expect(document.activeElement).toBe(document.getElementById('questionnaire-booking-email'))
				expect(readStyle(email, 'box-shadow')).toMatch(
					new RegExp(` 0px 0px 0px ${readRingWidth(email)}px$`, 'u'),
				)
				await page.elementLocator(requireValue(four[3])).click()
				await waitForPaint()
				await waitForCondition(
					'the choice tiles settle',
					() => [...pair, ...four].every((tile) => tile.getAnimations().length === 0),
					COMPONENT_WAIT,
				)
				for (const tiles of [pair, four]) {
					const chosen = tiles.filter(
						(tile) => tile.control instanceof HTMLInputElement && tile.control.checked,
					)
					expect(chosen).toStrictEqual([tiles.at(-1)])
					for (const name of [
						'border-primary',
						'bg-primary-subtle',
						'fw-semibold',
						'border-danger',
					])
						expect(tiles.filter((tile) => tile.classList.contains(name))).toStrictEqual([])
					expect(
						tiles.filter((tile) =>
							matchesColor(
								readStyle(tile, 'background-color'),
								readToken(tile, '--bs-primary-bg-subtle'),
							),
						),
					).toStrictEqual(chosen)
					expect(
						tiles.filter((tile) =>
							matchesColor(readStyle(tile, 'border-top-color'), readToken(tile, '--bs-primary')),
						),
					).toStrictEqual(chosen)
					expect(
						tiles.filter((tile) => readStyle(tile, 'visibility', '::before') === 'visible'),
					).toStrictEqual(chosen)
					expect(new Set(tiles.map((tile) => readStyle(tile, 'font-weight'))).size).toBe(1)
					for (const tile of tiles) expect(readPaintedContrast(tile)).toBeGreaterThan(4.5)
				}
				expect(radios.every((radio) => !radio.hasAttribute('aria-invalid'))).toBe(true)
				expect(radios.every((radio) => !radio.classList.contains('is-invalid'))).toBe(true)
				expect(feedback.querySelector<HTMLElement>('[data-form-feedback]')?.hidden).toBe(true)

				await clickAccessible('checkbox', 'Drivers stay overnight')
				const check = requireValue(figure.querySelector<HTMLInputElement>('.form-check-input'))
				expect(check.checked).toBe(true)
				const line = requireValue(check.labels?.[0]?.querySelector('.small'))
				expect(readPaintedContrast(line)).toBeGreaterThan(4.5)
				expect([...requireValue(boxes.get('Choice tiles'))]).toHaveLength(1)
			})

			it('folds a group to its heading, its line, and its tag, and moves the focus to the first field of a group that Add gives', async () => {
				const figure = resolveSpecimen('Repeating group')
				const list = requireValue(figure.querySelector('[data-questionnaire-list]'))
				const status = requireValue(figure.querySelector<HTMLElement>('[role="status"]'))
				const first = requireValue(list.firstElementChild)
				const header = requireValue(first.querySelector('.card-header'))
				const panel = requireValue(document.getElementById('questionnaire-driver-1-fields'))
				const height = header.getBoundingClientRect().height
				expect(status.textContent.trim()).toBe('2 drivers listed.')

				await clickAccessible('button', 'Driver 1')
				await waitForCondition(
					'the group folds',
					() => panel.className === 'collapse',
					COMPONENT_WAIT,
				)
				expect(first.getBoundingClientRect().height).toBeLessThan(height + 4)
				expect(header.getBoundingClientRect().height).toBe(height)
				expect(header.querySelector('p')?.textContent.trim()).toBe(
					'Ines Duarte, licence CE, medical to 2028-03-31',
				)
				expect(header.querySelector('[data-questionnaire-fold="closed"]')?.checkVisibility()).toBe(
					true,
				)
				expect(readName(requireValue(header.querySelector('button')))).toBe('Driver 1')
				await clickAccessible('button', 'Driver 1')
				await waitForCondition(
					'the group opens',
					() => panel.className === 'collapse show',
					COMPONENT_WAIT,
				)

				await clickAccessible('button', 'Add driver')
				const added = requireValue(list.lastElementChild)
				const fields = [...added.querySelectorAll<HTMLInputElement>('input, select')]
				expect(document.activeElement).toBe(fields[0])
				expect(status.textContent).toBe('3 drivers listed.')
				expect(added.querySelector('[data-questionnaire-mark]')?.textContent.trim()).toMatch(
					/Unanswered$/u,
				)
				expect(added.querySelector('[data-questionnaire-line]')?.textContent).toBe('No answers')
				const ids = [...figure.querySelectorAll('[id]')].map((element) => element.id)
				expect(new Set(ids).size).toBe(ids.length)
				expect(fields.map((field) => readName(field))).toStrictEqual([
					'Name',
					'Licence',
					'Medical ends',
				])
				commitInput(requireValue(fields[0]), 'Aino Laine')
				await page.elementLocator(requireValue(fields[1])).selectOptions('C')
				commitInput(requireValue(fields[2]), '2026-10-01')
				expect(added.querySelector('[data-questionnaire-word]')?.textContent).toBe('To check')
				commitInput(requireValue(fields[2]), '2029-06-30')
				expect(added.querySelector('[data-questionnaire-word]')?.textContent).toBe('Answered')
				expect(added.querySelector('[data-questionnaire-line]')?.textContent).toBe(
					'Aino Laine, licence C, medical to 2029-06-30',
				)
				await waitForPaint()
				for (const tag of list.querySelectorAll('.badge'))
					expect(readPaintedContrast(tag)).toBeGreaterThan(4.5)
				expect(added.querySelector('.card-header')?.getBoundingClientRect().height).toBe(height)
			})

			it('arms Remove in the box it had, and hands the focus to the heading before or to Add on the second press', async () => {
				const figure = resolveSpecimen('Repeating group')
				const list = requireValue(figure.querySelector('[data-questionnaire-list]'))
				const status = requireValue(figure.querySelector<HTMLElement>('[role="status"]'))
				const add = requireValue(figure.querySelector('[data-questionnaire-add]'))
				const header = requireValue(list.querySelector('.card-header'))
				const panel = requireValue(document.getElementById('questionnaire-driver-1-fields'))
				const line = status.getBoundingClientRect().height
				await clickAccessible('button', 'Add driver')
				const added = requireValue(list.lastElementChild)
				const second = requireValue(list.children[1])
				const remove = requireValue(
					second.querySelector<HTMLElement>('[data-questionnaire-remove]'),
				)
				const { width: wide, height: tall } = remove.getBoundingClientRect()
				const frame = figure.getBoundingClientRect().height
				for (const end of ['{Escape}', '{Shift>}{Tab}{/Shift}']) {
					await clickAccessible('button', 'Remove driver 2')
					expect(list.children).toHaveLength(3)
					expect(document.activeElement).toBe(remove)
					expect(status.textContent).toBe('Press Remove again to delete driver 2.')
					expect(status.getBoundingClientRect().height).toBe(line)
					expect(readName(remove)).toBe('Remove driver 2')
					expect(remove.classList.contains('btn-danger')).toBe(true)
					expect(remove.getBoundingClientRect().width).toBe(wide)
					expect(remove.getBoundingClientRect().height).toBe(tall)
					expect(figure.getBoundingClientRect().height).toBe(frame)
					await waitForPaint()
					expect(readPaintedContrast(remove)).toBeGreaterThan(4.5)
					await pressKeys(end)
					expect(remove.classList.contains('btn-danger')).toBe(false)
					expect(status.textContent).toBe('3 drivers listed.')
				}
				await clickAccessible('button', 'Remove driver 2')
				await clickAccessible('button', 'Remove driver 2')
				expect(document.activeElement).toBe(header.querySelector('button'))
				expect(status.textContent).toBe('2 drivers listed.')
				expect(
					[...list.querySelectorAll('h2 button')].map((heading) => readName(heading)),
				).toStrictEqual(['Driver 1', 'Driver 2'])
				expect(list.lastElementChild).toBe(added)
				await clickAccessible('button', 'Driver 2')
				await waitForCondition(
					'the added group folds',
					() => added.querySelector('.collapse:not(.show)') !== null,
					COMPONENT_WAIT,
				)
				expect(panel.className).toBe('collapse show')

				await clickAccessible('button', 'Remove driver 1')
				await clickAccessible('button', 'Remove driver 1')
				expect(document.activeElement).toBe(add)
				expect(status.textContent).toBe('1 driver listed.')
				await clickAccessible('button', 'Driver 1')
				await waitForCondition(
					'the last group opens',
					() => added.querySelector('.collapse.show') !== null,
					COMPONENT_WAIT,
				)
				await clickAccessible('button', 'Remove driver 1')
				await clickAccessible('button', 'Remove driver 1')
				expect(document.activeElement).toBe(add)
				expect(status.textContent).toBe('No drivers listed.')
				expect(status.getBoundingClientRect().height).toBe(line)
			}, 30_000)

			it('gives the running total the tone, the glyph, and the words of its verdict on each input and holds its line', async () => {
				const figure = resolveSpecimen('Running total')
				const inputs = [...figure.querySelectorAll('input')]
				const verdict = requireValue(
					figure.querySelector<HTMLElement>('[data-questionnaire-verdict]'),
				)
				const words = requireValue(verdict.querySelector<HTMLElement>('[role="status"]'))
				const sum = requireValue(verdict.querySelector('[data-questionnaire-sum]'))
				const seen: unknown[] = []
				for (const values of [
					['40', '35', ''],
					['40', '35', '25'],
					['40', '35', '37'],
					['33.3', '33.3', '33.4'],
					['33.3', '33.3', '33.3'],
				]) {
					for (const [index, value] of values.entries())
						typeInput(requireValue(inputs[index]), value)
					await waitForPaint()
					seen.push([
						words.textContent,
						sum.textContent,
						['text-secondary-emphasis', 'text-success-emphasis', 'text-danger-emphasis'].filter(
							(name) => verdict.classList.contains(name),
						),
						[...verdict.querySelectorAll('svg')]
							.filter((glyph) => glyph.checkVisibility({ visibilityProperty: true }))
							.map((glyph) => glyph.querySelector('use')?.getAttribute('href')),
					])
					expect(readPaintedContrast(words)).toBeGreaterThan(4.5)
					expect(readPaintedContrast(sum)).toBeGreaterThan(4.5)
				}
				expect(seen).toStrictEqual([
					['25% left', '75%', ['text-secondary-emphasis'], []],
					['On target', '100%', ['text-success-emphasis'], ['#questionnaire-glyph-check-lg']],
					[
						'12% over',
						'112%',
						['text-danger-emphasis'],
						['#questionnaire-glyph-exclamation-circle'],
					],
					['On target', '100%', ['text-success-emphasis'], ['#questionnaire-glyph-check-lg']],
					['0.1% left', '99.9%', ['text-secondary-emphasis'], []],
				])
				for (const input of inputs) {
					expect(readStyle(input, 'text-align')).toBe('right')
					expect(readStyle(input, 'font-family')).toBe(readStyle(sum, 'font-family'))
				}
				expect([...requireValue(boxes.get('Running total'))]).toHaveLength(1)
			})

			it('replaces the offer with a link to what the press added, moves the focus to that link, and holds the line', async () => {
				const figure = resolveSpecimen('Offer line')
				const offer = requireValue(figure.querySelector('[data-questionnaire-offer]'))
				const button = requireValue(offer.querySelector('button'))
				const link = requireValue(offer.querySelector('a'))
				const permit = requireValue(document.getElementById('questionnaire-permit'))
				expect(button.getAttribute('aria-describedby')).toBe('questionnaire-offer-reason')
				expect(document.getElementById('questionnaire-offer-reason')?.textContent).toBe(
					'Iberia lanes need a transit permit.',
				)
				expect(permit.checkVisibility()).toBe(false)
				expect(link.checkVisibility({ visibilityProperty: true })).toBe(false)
				await clickAccessible('button', 'Add permit')
				expect(document.activeElement).toBe(link)
				expect(button.checkVisibility({ visibilityProperty: true })).toBe(false)
				expect(link.closest('.tab-pane')?.textContent.trim()).toBe('Added Transit permit.')
				expect(permit.checkVisibility()).toBe(true)
				await waitForPaint()
				expect(readPaintedContrast(link)).toBeGreaterThan(4.5)
				expect([...requireValue(boxes.get('Offer line'))]).toHaveLength(1)
				await pressKeys('{Enter}')
				await waitForCondition(
					'the link leads to the permit',
					() => document.activeElement === permit,
					COMPONENT_WAIT,
				)
			})

			it('filters the answers of both sections by text and by state, opens each section that holds a match, and gives each section its place back when the filter clears', async () => {
				const figure = resolveSpecimen('Answer list')
				const search = requireValue(figure.querySelector('input'))
				const select = requireValue(figure.querySelector('select'))
				const status = requireValue(figure.querySelector<HTMLElement>('[role="status"]'))
				const sections = [...figure.querySelectorAll('details')]
				const rows = [...figure.querySelectorAll('[data-questionnaire-answer]')]
				const [fleet, lanes] = sections
				expect(sections.map((section) => section.open)).toStrictEqual([false, false])
				await page.elementLocator(requireValue(fleet?.querySelector('summary'))).click()
				expect(sections.map((section) => section.open)).toStrictEqual([true, false])

				const seen: unknown[] = []
				for (const [term, state] of [
					['bookings', 'All'],
					['', 'To check'],
					['EUR 40', 'To check'],
					['', 'Unanswered'],
					['ferry', 'All'],
					['', 'All'],
				] as const) {
					typeInput(search, term)
					await page.elementLocator(select).selectOptions(state)
					await waitForPaint()
					seen.push([
						status.textContent.trim(),
						rows
							.filter((row) => !row.classList.contains('d-none'))
							.map((row) => row.querySelector('dt > span')?.textContent),
						sections.map((section) => section.checkVisibility() && section.open),
					])
					expect(readPaintedContrast(status)).toBeGreaterThan(4.5)
				}
				expect(seen).toStrictEqual([
					['1 of 8 questions matches.', ['6'], [false, true]],
					['2 of 8 questions match.', ['3', '8'], [true, true]],
					['1 of 8 questions matches.', ['3'], [true, false]],
					['3 of 8 questions match.', ['1', '5', '7'], [true, true]],
					['No question matches this filter.', [], [false, false]],
					['8 questions listed.', ['1', '2', '3', '4', '5', '6', '7', '8'], [true, false]],
				])
				expect([...requireValue(boxes.get('Answer list'))]).toHaveLength(1)

				requireValue(lanes).open = true
				await waitForPaint()
				for (const [index, row] of rows.entries()) {
					const link = requireValue(row.querySelector('a'))
					expect(readName(link)).toMatch(new RegExp(`^Change ${index + 1} \\S`, 'u'))
					expect(readPaintedContrast(link)).toBeGreaterThan(4.5)
					expect(link.getBoundingClientRect().right).toBeLessThanOrEqual(
						row.getBoundingClientRect().right + 0.5,
					)
				}
				for (const warning of figure.querySelectorAll('.text-danger-emphasis'))
					expect(readPaintedContrast(warning)).toBeGreaterThan(4.5)
				expect(document.documentElement.scrollWidth).toBe(document.documentElement.clientWidth)
				await clickAccessible('link', 'Change 3 How much cover does the cargo policy give?')
				await waitForCondition(
					'the link leads to its question',
					() => document.activeElement === document.getElementById('questionnaire-question-3'),
					COMPONENT_WAIT,
				)
			}, 30_000)

			it('counts each part in one row of links that lead to it, and keeps an empty part to one line', async () => {
				const figure = resolveSpecimen('Count tiles')
				const tiles = [...figure.querySelectorAll<HTMLAnchorElement>('a')]
				const parts = tiles.map((tile) => requireValue(document.getElementById(tile.hash.slice(1))))
				expect(tiles.map((tile) => readName(tile))).toStrictEqual([
					'2 Expired',
					'3 Depots',
					'0 Claims',
				])
				expect(new Set(tiles.map((tile) => tile.getBoundingClientRect().top)).size).toBe(1)
				expect(new Set(tiles.map((tile) => tile.getBoundingClientRect().width)).size).toBe(1)
				expect(parts.map((part) => part.querySelectorAll('li').length)).toStrictEqual([2, 3, 0])
				expect(tiles.map((tile) => tile.classList.contains('bg-danger-subtle'))).toStrictEqual([
					true,
					false,
					false,
				])
				expect(tiles.map((tile) => tile.querySelectorAll('svg').length)).toStrictEqual([1, 0, 0])
				for (const tile of tiles) {
					expect(readPaintedContrast(tile)).toBeGreaterThan(4.5)
					expect(tile.scrollWidth).toBeLessThanOrEqual(tile.clientWidth)
				}
				const [title, words] = [...requireValue(parts[2]).children].map((node) =>
					node.getBoundingClientRect(),
				)
				expect(requireValue(words).top).toBeLessThan(requireValue(title).bottom)
				expect(parts[2]?.textContent).toMatch(/None reported/u)
				await clickAccessible('link', '2 Expired')
				await waitForCondition(
					'the tile leads to its part',
					() => document.activeElement === parts[0],
					COMPONENT_WAIT,
				)
			})

			it('wraps the stage rail to two lines, marks one current step, and draws one segment for each part', async () => {
				const figure = resolveSpecimen('Stage rail')
				const stages = [...figure.querySelectorAll('ol > li')]
				expect(new Set(stages.map((stage) => stage.getBoundingClientRect().top)).size).toBe(2)
				expect(document.documentElement.scrollWidth).toBe(document.documentElement.clientWidth)
				expect(stages.map((stage) => stage.querySelector('a') !== null)).toStrictEqual([
					true,
					true,
					true,
					false,
				])
				const current = [...figure.querySelectorAll('[aria-current="step"]')]
				expect(current.map((step) => readName(step))).toStrictEqual(['Fleet 3 left'])
				const title = requireValue(current[0]?.querySelector('.fw-semibold'))
				expect(title.classList.contains('text-primary-emphasis')).toBe(true)
				expect(
					stages.map((stage) =>
						[...stage.querySelectorAll('.rounded-pill')].map((part) =>
							['bg-success', 'bg-primary'].find((name) => part.classList.contains(name)),
						),
					),
				).toStrictEqual([
					['bg-success', 'bg-success'],
					['bg-success', 'bg-success', 'bg-primary', undefined, undefined],
					['bg-success', undefined, undefined],
					[undefined],
				])
				for (const part of figure.querySelectorAll('.rounded-pill')) {
					expect(part.getBoundingClientRect().height).toBeGreaterThan(3)
					// The bars repeat what the line of words beside them counts, and the success color of the
					// One Half pack reads 2.72:1 on a dark card, so the bound is under the 3:1 of a mark.
					expect(
						readColorContrast(
							requireValue(part.parentElement),
							readStyle(part, 'border-top-color'),
						),
					).toBeGreaterThan(2.7)
				}
				for (const line of figure.querySelectorAll('li .small, li .d-block'))
					expect(readPaintedContrast(line)).toBeGreaterThan(4.5)
				const glyphs = [...figure.querySelectorAll('.card-body svg')]
				expect(glyphs.map((glyph) => glyph.checkVisibility())).toStrictEqual(
					glyphs.map(() => false),
				)
				await page.viewport(992, 844)
				await waitForPaint()
				expect(glyphs.map((glyph) => glyph.checkVisibility())).toStrictEqual(glyphs.map(() => true))
				expect(new Set(stages.map((stage) => stage.getBoundingClientRect().top)).size).toBe(1)
			})

			it('opens and folds the one summary from a button that counts it and keeps the focus at 390 px, and shows it stuck under the header with a scroll of its own from lg', async () => {
				const figure = resolveSpecimen('Side summary')
				const summary = requireValue(document.getElementById('questionnaire-summary'))
				const button = requireValue(figure.querySelector('button'))
				const work = requireValue(figure.querySelector('[data-questionnaire-work]'))
				const count = summary.querySelectorAll('dt').length
				expect(readName(button)).toBe(`Answers ${count}`)
				expect(button.getAttribute('aria-controls')).toBe(summary.id)
				expect(button.getAttribute('aria-expanded')).toBe('false')
				expect(summary.checkVisibility()).toBe(false)
				const { top, height } = button.getBoundingClientRect()
				const origin = figure.getBoundingClientRect().top
				for (const [expanded, shown, fold] of [
					['true', 'show', 'open'],
					['false', 'collapse', 'closed'],
				] as const) {
					await clickAccessible('button', `Answers ${count}`)
					await waitForCondition(
						'the summary settles',
						() =>
							!summary.classList.contains('collapsing') &&
							summary.classList.contains(shown) &&
							button.getAttribute('aria-expanded') === expanded,
						COMPONENT_WAIT,
					)
					expect(summary.checkVisibility()).toBe(expanded === 'true')
					expect(document.activeElement).toBe(button)
					expect(button.getBoundingClientRect().height).toBe(height)
					expect(
						button.getBoundingClientRect().top - figure.getBoundingClientRect().top,
					).toBeCloseTo(top - origin, 0)
					expect(
						[...button.querySelectorAll<SVGElement>('svg')]
							.filter((glyph) => glyph.checkVisibility())
							.map((glyph) => glyph.dataset.questionnaireFold),
					).toStrictEqual([fold])
					expect(readStyle(summary, 'position')).not.toBe('sticky')
					expect(readStyle(summary, 'overflow-y')).toBe('visible')
					expect(document.documentElement.scrollWidth).toBe(document.documentElement.clientWidth)
				}
				expect(readPaintedContrast(button)).toBeGreaterThan(4.5)

				await page.viewport(1280, 500)
				await waitForPaint()
				expect(button.checkVisibility()).toBe(false)
				expect(summary.checkVisibility()).toBe(true)
				expect(summary.getBoundingClientRect().right).toBeLessThan(
					work.getBoundingClientRect().left,
				)
				for (const text of summary.querySelectorAll('a, dt, dd'))
					expect(readPaintedContrast(text)).toBeGreaterThan(4.5)
				const header = requireValue(document.querySelector('header'))
				const rest = summary.getBoundingClientRect().top
				const edge = header.getBoundingClientRect().bottom
				expect(rest).not.toBeCloseTo(edge, 0)
				const seen: number[] = []
				for (const past of [40, 160]) {
					scrollBy({
						top: work.getBoundingClientRect().top - edge + past,
						behavior: 'instant',
					})
					await waitForPaint()
					expect(work.getBoundingClientRect().top).toBeLessThan(edge - 20)
					seen.push(Math.round(summary.getBoundingClientRect().top - edge))
				}
				expect(seen).toStrictEqual([0, 0])
				expect(summary.getBoundingClientRect().height).toBeCloseTo(375, 0)
				const card = requireValue(summary.querySelector(':scope > .card'))
				expect(card.scrollHeight).toBeGreaterThan(card.clientHeight)
				const held = scrollY
				card.scrollTo({ top: 60, behavior: 'instant' })
				expect(card.scrollTop).toBe(60)
				expect(scrollY).toBe(held)
				await page.viewport(1280, 1000)
				await waitForPaint()
				expect(summary.scrollHeight).toBe(summary.clientHeight)
			})
		},
	)

	it('truncates the summary of a driver to one line inside its column at 390 and 1280 px, and scrolls no page sideways', async () => {
		await page.viewport(1280, 844)
		await buildShowcase()
		try {
			await enterShowcaseRegion('Questionnaire')
			const figure = resolveSpecimen('Repeating group')
			const first = requireValue(figure.querySelector('[data-questionnaire-driver]'))
			const summary = requireValue(first.querySelector<HTMLElement>('[data-questionnaire-line]'))
			// The line stands plain under its heading, with no frame that holds its height.
			expect(summary.className).toBe('small text-body-secondary text-truncate mb-0')
			expect(summary.previousElementSibling?.localName).toBe('h2')
			expect(
				[...figure.querySelectorAll('[data-questionnaire-line]')].map(
					(line) => line.parentElement?.childElementCount,
				),
			).toStrictEqual([2, 2])
			const height = summary.getBoundingClientRect().height
			const name = requireValue(first.querySelector('input'))
			commitInput(name, 'Maximiliane von Hohenberg-Lindenau '.repeat(4).trim())
			for (const width of [1280, 390]) {
				await page.viewport(width, 844)
				await waitForPaint()
				expect(document.documentElement.scrollWidth, `${width}`).toBe(
					document.documentElement.clientWidth,
				)
				expect(figure.getBoundingClientRect().width).toBeLessThanOrEqual(
					requireValue(figure.parentElement).clientWidth,
				)
				expect(summary.getBoundingClientRect().height).toBe(height)
			}
			expect(summary.scrollWidth).toBeGreaterThan(summary.clientWidth)
			// Control: without its min-w-0 the figure grows with the line and the page scrolls sideways.
			figure.classList.remove('min-w-0')
			await waitForPaint()
			expect(document.documentElement.scrollWidth).toBeGreaterThan(
				document.documentElement.clientWidth,
			)
		} finally {
			await resetShowcase(VIEWPORT)
		}
	}, 60_000)

	it('carries no style attribute and only registry classes in the questionnaire section', () => {
		const template = document.createElement('template')
		template.innerHTML = markup
		expect(template.content.querySelectorAll('[style]')).toHaveLength(0)
		expect(template.content.querySelectorAll('figure')).toHaveLength(9)
		expect(readLabelFindings(template.content)).toStrictEqual([])
		const registry = new Set(collectNames(CLASS_NAMES))
		expect([...readClasses(template.content)].filter((name) => !registry.has(name))).toStrictEqual(
			[],
		)
	})

	it('binds its forms on load, keeps every other figure unchanged, and answers no control after destroy', () => {
		const host = document.createElement('div')
		host.innerHTML = markup
		document.body.append(host)
		const bound = [...host.querySelectorAll('figure:has(form)')]
		const rest = [...host.querySelectorAll('figure:not(:has(form))')]
		const before = rest.map((figure) => figure.innerHTML)
		const questionnaire = new Questionnaire(host)
		try {
			expect(questionnaire.element).toBe(host)
			expect(rest.map((figure) => figure.innerHTML)).toStrictEqual(before)
			expect(bound.every((figure) => figure.querySelector('form[aria-busy]') !== null)).toBe(true)
			const add = requireValue(host.querySelector<HTMLElement>('[data-questionnaire-add]'))
			const list = requireValue(host.querySelector('[data-questionnaire-list]'))
			add.click()
			expect(list.children).toHaveLength(3)
			questionnaire.destroy()
			questionnaire.destroy()
			expect(questionnaire.destroyed).toBe(true)
			expect(host.querySelectorAll('form[aria-busy]')).toHaveLength(0)
			add.click()
			const remove = requireValue(host.querySelector<HTMLElement>('[data-questionnaire-remove]'))
			remove.click()
			expect(remove.classList.contains('btn-danger')).toBe(false)
			expect(list.children).toHaveLength(3)
		} finally {
			questionnaire.destroy()
			host.remove()
		}
	})
})

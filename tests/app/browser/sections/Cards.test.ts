import { requireValue, waitForCondition } from '@orkestrel/test'
import {
	clickAccessible,
	measureLuminance,
	parseCSSColor,
	pressKeys,
	readClasses,
	readColorContrast,
	readName,
	readRing,
	readStyle,
	sendTouch,
} from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { Cards, collectNames } from '@app/browser'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { PACK_STORAGE } from '../../../../app/browser/constants.js'
import markup from '../../../../app/browser/sections/card.html?raw'
import {
	applyPack,
	applyTheme,
	buildShowcase,
	collectTextSubjects,
	enterShowcaseRegion,
	readPaintedContrast,
	readLineBoxes,
	readMarkContrast,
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
// The specimens of one card or one row of cards, by caption title. A box of the last two changes by
// contract, so no case holds it still.
const HELD = [
	'Article cards',
	'Picture beside the text',
	'Event card',
	'Course card',
	'Job card',
	'Weather card',
	'Verdict card',
	'Profile card',
	'Task card',
	'Stat tiles',
	'Card with a footer band',
] as const
const TITLES = [...HELD, 'Fluid grid', 'Aligned cards', 'Product cards'] as const
// Names the elements whose boxes hold through every state of a specimen.
const BOXES =
	'.card, .card-header, .card-body, .card-footer, .level, .btn, .form-check, .progress, progress, img, dd, [data-cards-tally], [role="status"], figcaption'

describe('Cards', () => {
	describe.each(LOOKS)('cards in the %s pack and %s mode at 390 px', (_pack, mode, packed) => {
		const boxes = new Map<string, Set<string>>()
		const words = new Map<string, string[]>()
		const observers = new Set<MutationObserver>()

		// Records every held box of a figure and every sentence its live line speaks, at rest and at
		// each change of the figure, so a case reads the states that pass between its own steps.
		beforeAll(async () => {
			await page.viewport(1280, 844)
			await buildShowcase()
			await enterShowcaseRegion('Card')
			await applyPack(packed)
			await applyTheme(mode)
			await page.viewport(390, 844)
			await waitForPaint()
			for (const title of TITLES) {
				const figure = resolveSpecimen(title)
				const held = [...figure.querySelectorAll(BOXES)]
				const line = figure.querySelector('[role="status"]')
				const shapes = new Set<string>()
				const spoken: string[] = []
				boxes.set(title, shapes)
				words.set(title, spoken)
				const observer = new MutationObserver((records) => {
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
					if (records.some((record) => record.target === line && record.type === 'childList'))
						spoken.push(line?.textContent ?? '')
				})
				observer.observe(figure, { attributes: true, childList: true, subtree: true })
				observers.add(observer)
				figure.setAttribute('data-observed', '')
			}
			await waitForPaint()
		})

		beforeEach(async () => {
			await page.viewport(390, 844)
			await waitForPaint()
		})

		afterAll(async () => {
			for (const observer of observers) observer.disconnect()
			observers.clear()
			localStorage.removeItem(PACK_STORAGE)
			await resetShowcase(VIEWPORT)
		})

		it.each(TITLES)(
			'keeps %s inside its frame with a gap between its blocks at 390 px and 1280 px, one primary action for each card, and its text over 4.5:1',
			async (title) => {
				const root = document.documentElement
				const figure = resolveSpecimen(title)
				const frame = requireValue(figure.firstElementChild)
				for (const width of [390, 1280]) {
					await page.viewport(width, 844)
					await waitForPaint()
					expect(root.scrollWidth).toBe(root.clientWidth)
					const edge = frame.getBoundingClientRect().right
					// A row draws its gutter inside its own box, so its cards stand for it.
					const blocks = [
						...frame.querySelectorAll(':scope > :not(.visually-hidden)'),
						requireValue(figure.querySelector('figcaption')),
					].map((block) => {
						const painted = block.matches('.row') ? [...block.querySelectorAll('.card')] : [block]
						const rects = painted.map((element) => element.getBoundingClientRect())
						return {
							top: Math.min(...rects.map((rect) => rect.top)),
							bottom: Math.max(...rects.map((rect) => rect.bottom)),
						}
					})
					expect(
						blocks.filter(
							(block, index) => block.bottom + 4 > (blocks[index + 1]?.top ?? Infinity),
						),
					).toStrictEqual([])
					expect(readLineBoxes(frame).filter((line) => line.right > edge)).toStrictEqual([])
					// Overlapping initials stand wider than the slot that holds them, so the slot is left out.
					expect(
						[...figure.querySelectorAll('.card, .card *, .btn')]
							.filter((element) => element.scrollWidth > element.clientWidth + 1)
							.filter((element) => element.clientWidth > 1)
							.filter((element) => !element.matches('input, :has(> .avatar.position-absolute)'))
							.map((element) => element.outerHTML),
					).toStrictEqual([])
				}
				expect(figure.querySelectorAll('.card .card')).toHaveLength(0)
				for (const card of figure.querySelectorAll('.card')) {
					expect(card.classList.contains('shadow-sm')).toBe(true)
					expect(card.querySelectorAll('.btn-primary').length).toBeLessThan(2)
				}
				// The shared text sweep leaves the body of a specimen card out, so the case reads every
				// painted element there that holds a text of its own. WCAG 1.4.3 exempts a disabled control.
				const painted = [...figure.querySelectorAll('.card-body *')].filter(
					(element) =>
						element.checkVisibility() &&
						element.closest('.visually-hidden, :disabled') === null &&
						[...element.childNodes].some((node) => node instanceof Text && node.data.trim() !== ''),
				)
				expect(painted.length).toBeGreaterThan(0)
				expect(
					[...collectTextSubjects(figure), ...painted]
						.filter((element) => readPaintedContrast(element) < 4.5)
						.map((element) => element.outerHTML),
				).toStrictEqual([])
				// A faint ink planted in the body fails this reading. The boxes are recorded at 390 px, so
				// the figure changes at that width alone.
				await page.viewport(390, 844)
				await waitForPaint()
				const ink = requireValue(painted[0])
				ink.classList.add('opacity-25')
				expect(painted.filter((element) => readPaintedContrast(element) < 4.5)).toContain(ink)
				ink.classList.remove('opacity-25')
			},
		)

		it('saves and unsaves an article from its footer in one sentence and holds every box and the focus', async () => {
			const figure = resolveSpecimen('Article cards')
			const [first, second] = [...figure.querySelectorAll<HTMLElement>('.card')]
			const button = requireValue(first?.querySelector('button'))
			expect(first?.querySelector<HTMLElement>('.card-body')?.innerText).toMatch(/^LANES\n/u)
			expect(first?.querySelector<HTMLElement>('.card-footer')?.innerText).toContain('Mara Wilk')
			button.focus()
			await pressKeys('{Enter}')
			expect(button.innerText.trim()).toBe('Saved')
			expect(document.activeElement).toBe(button)
			expect(readRing(button)).toBeDefined()
			await pressKeys('{Enter}')
			expect(button.innerText.trim()).toBe('Save')
			requireValue(second?.querySelector('button')).click()
			await waitForPaint()
			expect(words.get('Article cards')).toStrictEqual([
				'Saved "Three winter lanes to plan early".',
				'Removed "Three winter lanes to plan early".',
				'Saved "Why a carrier invoice waits".',
			])
			expect([...requireValue(boxes.get('Article cards'))]).toHaveLength(1)
		})

		it('stacks the picture over the text on a phone, stands it beside the text from sm, and hands the primary fill back once the dock is reserved', async () => {
			const figure = resolveSpecimen('Picture beside the text')
			const image = requireValue(figure.querySelector('img'))
			const body = requireValue(figure.querySelector('.card-body'))
			const button = requireValue(figure.querySelector('button'))
			expect(image.getBoundingClientRect().bottom).toBeLessThanOrEqual(
				body.getBoundingClientRect().top + 1,
			)
			button.focus()
			await pressKeys('{Enter}')
			expect(button.innerText.trim()).toBe('Release')
			expect(button.classList.contains('btn-primary')).toBe(false)
			expect(document.activeElement).toBe(button)
			await pressKeys('{Enter}')
			expect(button.classList.contains('btn-primary')).toBe(true)
			await waitForPaint()
			expect(words.get('Picture beside the text')).toStrictEqual([
				'Dock 4 is reserved for 2027-01-14.',
				'Dock 4 is released.',
			])
			expect([...requireValue(boxes.get('Picture beside the text'))]).toHaveLength(1)

			await page.viewport(768, 844)
			await waitForPaint()
			const picture = image.getBoundingClientRect()
			const text = body.getBoundingClientRect()
			expect(picture.right).toBeLessThanOrEqual(text.left + 1)
			expect(Math.abs(picture.height - text.height)).toBeLessThanOrEqual(1)
			expect(Math.abs(picture.top - text.top)).toBeLessThanOrEqual(1)
		})

		it('joins and leaves the event, moves the count by one, and holds the date tile', async () => {
			const figure = resolveSpecimen('Event card')
			const button = requireValue(figure.querySelector('button'))
			const tally = requireValue(figure.querySelector('[data-cards-tally]'))
			const tile = requireValue(figure.querySelector('time'))
			expect(tile.dateTime).toBe('2027-01-14')
			expect(tile.innerText.replaceAll(/\s+/gu, ' ')).toBe('Jan 14')
			expect(figure.innerText).toContain('2027-01-14, 09:30 to 11:00, Gdańsk office')
			expect(tally.textContent).toBe('18')
			button.focus()
			await pressKeys('{Enter}')
			expect([button.innerText.trim(), tally.textContent]).toStrictEqual(['Leave', '19'])
			expect(document.activeElement).toBe(button)
			await pressKeys('{Enter}')
			expect([button.innerText.trim(), tally.textContent]).toStrictEqual(['Join', '18'])
			await waitForPaint()
			expect(words.get('Event card')).toStrictEqual([
				'You have a seat on 2027-01-14.',
				'You gave up your seat.',
			])
			expect([...requireValue(boxes.get('Event card'))]).toHaveLength(1)
		})

		it('moves the course one lesson for each press, names the finished course by tint, glyph, and word, and keeps the focus on the spent button', async () => {
			const figure = resolveSpecimen('Course card')
			const button = requireValue(figure.querySelector('button'))
			const bar = requireValue(figure.querySelector('progress'))
			expect([bar.value, bar.max]).toStrictEqual([9, 12])
			expect(figure.innerText).toContain('In progress')
			button.focus()
			for (const lesson of [10, 11, 12]) {
				await pressKeys('{Enter}')
				expect(bar.value).toBe(lesson)
			}
			expect(button.getAttribute('aria-disabled')).toBe('true')
			expect(document.activeElement).toBe(button)
			await pressKeys('{Enter}')
			await waitForPaint()
			expect(bar.value).toBe(12)
			const badge = requireValue(figure.querySelector<HTMLElement>('.tab-pane.active'))
			expect(badge.innerText.trim()).toBe('Finished')
			expect(badge.classList.contains('bg-success-subtle')).toBe(true)
			expect(badge.querySelectorAll('.status-dot-success')).toHaveLength(1)
			expect(words.get('Course card')).toStrictEqual([
				'Lesson 10 is done.',
				'Lesson 11 is done.',
				'All 12 lessons are done.',
			])
			expect([...requireValue(boxes.get('Course card'))]).toHaveLength(1)
		})

		it('applies for the job and saves it through two buttons that share one sentence', async () => {
			const figure = resolveSpecimen('Job card')
			const [apply, save] = [...figure.querySelectorAll('button')]
			expect(
				[...figure.querySelectorAll('dt')].map((term) => term.textContent.trim()),
			).toStrictEqual(['Place', 'Hours', 'Pay'])
			requireValue(apply).focus()
			await pressKeys('{Enter}')
			expect(apply?.innerText.trim()).toBe('Withdraw')
			await pressKeys('{Tab}')
			expect(document.activeElement).toBe(save)
			await pressKeys('{Enter}')
			expect(save?.innerText.trim()).toBe('Saved')
			await waitForPaint()
			expect(words.get('Job card')).toStrictEqual([
				'Northline Freight has your application.',
				'The job is in your list.',
			])
			expect([...requireValue(boxes.get('Job card'))]).toHaveLength(1)
		})

		it('reads the weather in either unit with five days in one row and moves no box', async () => {
			const figure = resolveSpecimen('Weather card')
			const [celsius, fahrenheit] = [...figure.querySelectorAll('input')]
			const days = [...figure.querySelectorAll('ol > li')]
			expect(days).toHaveLength(5)
			expect(new Set(days.map((day) => day.getBoundingClientRect().top)).size).toBe(1)
			expect(figure.innerText).toContain('4 °C')
			// A space of the monospace face is 0.6em wide, and a space of the body face is under half that.
			for (const pane of figure.querySelectorAll('.card-body > div .tab-pane, dl .tab-pane')) {
				expect(pane.textContent).toMatch(/^\d+ °[CF]$/u)
				const space = document.createRange()
				space.setStart(requireValue(pane.lastChild), 0)
				space.setEnd(requireValue(pane.lastChild), 1)
				expect(space.getBoundingClientRect().width).toBeGreaterThan(0)
				expect(space.getBoundingClientRect().width).toBeLessThan(
					Number.parseFloat(readStyle(pane, 'font-size')) * 0.35,
				)
			}
			requireValue(celsius).focus()
			await pressKeys('{ArrowRight}')
			expect(fahrenheit?.checked).toBe(true)
			expect(document.activeElement).toBe(fahrenheit)
			expect(
				readRing(requireValue(fahrenheit), requireValue(fahrenheit?.nextElementSibling)),
			).toBeDefined()
			expect(figure.innerText).toContain('39 °F')
			expect(figure.innerText).not.toContain('4 °C')
			await waitForPaint()
			expect(words.get('Weather card')).toStrictEqual(['Temperatures are in Fahrenheit.'])
			expect([...requireValue(boxes.get('Weather card'))]).toHaveLength(1)
		})

		it('gives each verdict by tint, glyph, and word over its figures and reasons, and holds the card', async () => {
			const figure = resolveSpecimen('Verdict card')
			const readings = [...figure.querySelectorAll('input')].map((input) => {
				input.click()
				const header = requireValue(
					figure.querySelector<HTMLElement>('.level > .tab-pane.active .card-header'),
				)
				const glyph = requireValue(header.querySelector('.status-dot'))
				return [
					['success', 'warning', 'danger'].find((tone) =>
						header.classList.contains(`bg-${tone}-subtle`),
					),
					['success', 'warning', 'danger'].find((tone) =>
						glyph.classList.contains(`status-dot-${tone}`),
					),
					requireValue(header.querySelector('.badge')).textContent.trim(),
					header.parentElement?.querySelectorAll('ul > li').length,
				]
			})
			expect(readings).toStrictEqual([
				['success', 'success', 'Eligible', 2],
				['warning', 'warning', 'Conditional', 2],
				['danger', 'danger', 'Refused', 2],
			])
			const [first] = [...figure.querySelectorAll('input')]
			requireValue(first).focus()
			await pressKeys('{ArrowRight}')
			expect(figure.querySelectorAll('input')[1]?.checked).toBe(true)
			await waitForPaint()
			expect(words.get('Verdict card')?.slice(-2)).toStrictEqual([
				'Tern Haulage refuses the hazardous load.',
				'Tern Haulage takes the frozen load on one condition.',
			])
			expect([...requireValue(boxes.get('Verdict card'))]).toHaveLength(1)
		})

		it('follows a person, moves the follower count by one, and offers a call and an email as real links', async () => {
			const figure = resolveSpecimen('Profile card')
			const button = requireValue(figure.querySelector('button'))
			const tally = requireValue(figure.querySelector('[data-cards-tally]'))
			expect(
				[...figure.querySelectorAll('a')].map((link) => [link.innerText.trim(), link.protocol]),
			).toStrictEqual([
				['Call', 'tel:'],
				['Email', 'mailto:'],
			])
			button.focus()
			await pressKeys('{Enter}')
			expect([button.innerText.trim(), tally.textContent]).toStrictEqual(['Following', '39'])
			expect(document.activeElement).toBe(button)
			await waitForPaint()
			expect(words.get('Profile card')).toStrictEqual(['You follow Mara Wilk.'])
			expect([...requireValue(boxes.get('Profile card'))]).toHaveLength(1)
		})

		it('counts the checks of a task, turns the due tag to Done at the last one, and overlaps the initials without cutting them', async () => {
			const figure = resolveSpecimen('Task card')
			const checks = [...figure.querySelectorAll('input')]
			const count = requireValue(figure.querySelector('[data-cards-count]'))
			const tag = requireValue(figure.querySelector('.card-footer .level, .card-body .level'))
			expect(count.textContent).toBe('2 of 4')
			expect(tag.querySelector<HTMLElement>('.active')?.innerText.trim()).toBe('Due 2027-01-16')
			requireValue(checks[2]).focus()
			await pressKeys(' ')
			expect(count.textContent).toBe('3 of 4')
			await pressKeys('{Tab}')
			await pressKeys(' ')
			expect(document.activeElement).toBe(checks[3])
			expect(tag.querySelector<HTMLElement>('.active')?.innerText.trim()).toBe('Done')
			await pressKeys(' ')
			expect(tag.querySelector<HTMLElement>('.active')?.innerText.trim()).toBe('Due 2027-01-16')
			await waitForPaint()
			expect(words.get('Task card')).toStrictEqual([
				'3 of 4 checks are done.',
				'All 4 checks are done.',
				'3 of 4 checks are done.',
			])
			const people = [...figure.querySelectorAll('.avatar')].map((avatar) =>
				avatar.getBoundingClientRect(),
			)
			expect(people).toHaveLength(3)
			for (const [index, person] of people.slice(1).entries()) {
				const overlap = requireValue(people[index]).right - person.left
				expect(overlap).toBeGreaterThan(0)
				expect(overlap).toBeLessThan(person.width / 3)
			}
			expect([...requireValue(boxes.get('Task card'))]).toHaveLength(1)
		})

		it('swaps every stat tile between two periods, each with its figure, its change in a glyph and a word, and its usage bar', async () => {
			const figure = resolveSpecimen('Stat tiles')
			const [week, month] = [...figure.querySelectorAll('input')]
			const tiles = [...figure.querySelectorAll<HTMLElement>('.card')]
			const readings = tiles.map((tile) => {
				const pane = requireValue(tile.querySelector('.tab-pane.active'))
				const change = requireValue(pane.querySelector<HTMLElement>('.badge'))
				return [
					requireValue(pane.querySelector<HTMLElement>('.fs-3')).innerText.trim(),
					change.innerText.trim(),
					change.querySelectorAll('svg').length,
					requireValue(pane.querySelector('progress')).position,
				]
			})
			expect(readings).toStrictEqual([
				['128', 'Up 12%', 1, 0.64],
				['97%', 'Up 2%', 1, 0.97],
				['3', 'Down 2', 1, 0.3],
				['21', 'Up 5', 1, 0.42],
			])
			requireValue(week).focus()
			await pressKeys('{ArrowRight}')
			expect(month?.checked).toBe(true)
			expect(document.activeElement).toBe(month)
			expect(
				tiles.map((tile) =>
					tile.querySelector<HTMLElement>('.tab-pane.active > .fs-3')?.innerText.trim(),
				),
			).toStrictEqual(['534', '95%', '17', '46'])
			await waitForPaint()
			expect(words.get('Stat tiles')).toStrictEqual(['The figures cover December.'])
			expect([...requireValue(boxes.get('Stat tiles'))]).toHaveLength(1)
		})

		it('fits one column on a phone and more on a wider page, and stretches two lanes over the whole row', async () => {
			const figure = resolveSpecimen('Fluid grid')
			const row = requireValue(figure.querySelector('.row-cols-fit'))
			const lanes = [...row.children]
			expect(lanes).toHaveLength(6)
			const columns: number[] = []
			for (const width of [390, 1280]) {
				await page.viewport(width, 844)
				await waitForPaint()
				columns.push(
					new Set(lanes.map((lane) => Math.round(lane.getBoundingClientRect().left))).size,
				)
			}
			expect(columns[0]).toBe(1)
			expect(columns[1]).toBeGreaterThan(2)
			const [two] = [...figure.querySelectorAll('input')]
			requireValue(two).click()
			requireValue(two).focus()
			await waitForPaint()
			const shown = lanes.filter((lane) => lane.checkVisibility())
			expect(shown).toHaveLength(2)
			expect(
				Math.abs(
					requireValue(shown[1]).getBoundingClientRect().right - row.getBoundingClientRect().right,
				),
			).toBeLessThanOrEqual(1)
			await pressKeys('{ArrowRight}')
			expect(lanes.filter((lane) => lane.checkVisibility())).toHaveLength(4)
			await waitForPaint()
			expect(words.get('Fluid grid')).toStrictEqual(['2 lanes shown.', '4 lanes shown.'])
		})

		it('lines up the headers, texts, and footers of three cards on a wide page while the switch is on, and lets each stand apart while it is off', async () => {
			const figure = resolveSpecimen('Aligned cards')
			const input = requireValue(figure.querySelector('input'))
			input.focus()
			// Each row reads how many lines the headers, the texts, and the footers start on. One column
			// puts the cards under each other, so no part shares a line there.
			for (const { width, keys, lines } of [
				{ width: 390, keys: [], lines: [3, 3, 3] },
				{ width: 1280, keys: [], lines: [1, 1, 1] },
				{ width: 1280, keys: [' '], lines: [1, 2, 2] },
				{ width: 1280, keys: [' '], lines: [1, 1, 1] },
			]) {
				await page.viewport(width, 844)
				for (const key of keys) await pressKeys(key)
				await waitForPaint()
				expect(document.activeElement).toBe(input)
				expect(
					['.card-header', '.card-body', '.card-footer'].map(
						(selector) =>
							new Set(
								[...figure.querySelectorAll(selector)].map((part) =>
									Math.round(part.getBoundingClientRect().top),
								),
							).size,
					),
				).toStrictEqual(lines)
			}
			expect(words.get('Aligned cards')).toStrictEqual([
				'Each card sizes its own parts.',
				'The cards share their rows.',
			])
		})

		it('stands the footer-band card lighter than its page and stacks its closing actions with the primary first', async () => {
			const title = 'Card with a footer band'
			const figure = resolveSpecimen(title)
			const frame = requireValue(figure.querySelector('.bg-page'))
			const card = requireValue(figure.querySelector('.card'))
			const [ground, surface] = [frame, card].map((node) =>
				measureLuminance(requireValue(parseCSSColor(readStyle(node, 'background-color')))),
			)
			expect(requireValue(surface)).toBeGreaterThan(requireValue(ground))
			const footer = requireValue(figure.querySelector('.card-footer'))
			const [approve, back] = [...footer.querySelectorAll('button')].map((button) =>
				button.getBoundingClientRect(),
			)
			expect(approve?.width).toBe(back?.width)
			expect(approve?.width).toBe(
				requireValue(footer.querySelector('[data-tone]')).getBoundingClientRect().width,
			)
			expect(approve?.bottom).toBeLessThan(requireValue(back).top)
			expect(footer.querySelectorAll('.btn-primary')).toHaveLength(1)
			await clickAccessible('button', 'Return')
			expect(words.get(title)).toStrictEqual(['Returned to Tern Haulage.'])
			const tint = requireValue(footer.querySelector('[data-tone]')).classList
			expect(tint.contains('bg-warning-subtle')).toBe(true)
			await clickAccessible('button', 'Approve')
			expect(tint.contains('bg-success-subtle')).toBe(true)
			expect(words.get(title)?.at(-1)).toBe('Approved for payment.')
			expect([...requireValue(boxes.get(title))]).toHaveLength(1)
		})

		it('adds the chosen size and color by key, pointer, and touch, says each on its card, saves it for later, and holds every box and the focus', async () => {
			const figure = resolveSpecimen('Product cards')
			const [strap, blanket] = figure.querySelectorAll<HTMLElement>('.card')
			const line = requireValue(strap?.querySelector('[role="status"]'))
			const other = requireValue(blanket?.querySelector('[role="status"]'))
			const [add, save] = requireValue(strap).querySelectorAll<HTMLElement>('.card-footer .btn')
			expect(
				[...figure.querySelectorAll('[role="status"]')].map((status) => status.textContent),
			).toStrictEqual(['None in the cart.', 'None in the cart.', 'None in the cart.'])
			expect(readName(requireValue(add))).toBe('Add Ratchet strap')
			expect(
				[...figure.querySelectorAll<HTMLElement>(':is(.btn, .form-swatch):not(figcaption *)')]
					.map((control) => control.closest('label:not(.btn)') ?? control)
					.map((control) => control.getBoundingClientRect())
					.filter((box) => Math.min(box.width, box.height) < 44),
			).toStrictEqual([])
			const [size, color] = requireValue(strap).querySelectorAll('fieldset')
			requireValue(size?.querySelector<HTMLElement>('input:checked')).focus()
			await pressKeys('{ArrowRight}')
			const chosen = requireValue(size?.querySelector<HTMLInputElement>('input:checked'))
			expect([chosen.value, document.activeElement]).toStrictEqual(['8 m', chosen])
			expect(readRing(chosen, requireValue(chosen.nextElementSibling))).toBeDefined()
			await userEvent.click(requireValue(color?.querySelectorAll('input')[1]))
			requireValue(add).focus()
			await pressKeys('{Enter}')
			expect(document.activeElement).toBe(add)
			expect(readRing(requireValue(add))).toBeDefined()
			expect(line.textContent).toBe('Added 8 m, Gray. 1 in the cart.')
			await userEvent.click(requireValue(add))
			await userEvent.click(requireValue(save))
			expect([save?.innerText.trim(), document.activeElement]).toStrictEqual(['Saved', save])
			await userEvent.click(requireValue(save))
			expect(save?.innerText.trim()).toBe('Save')
			const touched = requireValue(blanket?.querySelector('.btn-primary'))
			touched.scrollIntoView({ block: 'center', behavior: 'instant' })
			await waitForPaint()
			await sendTouch('touchStart', touched, { x: 12, y: 12 })
			await sendTouch('touchEnd')
			await waitForCondition(
				'the touch adds the blanket',
				() => other.textContent !== 'None in the cart.',
			)
			expect(other.textContent).toBe('Added 2 m, Blue. 1 in the cart.')
			expect(words.get('Product cards')).toStrictEqual([
				'Added 8 m, Gray. 1 in the cart.',
				'Added 8 m, Gray. 2 in the cart.',
				'Saved to your wish list.',
				'Taken off your wish list.',
			])
			expect([line, other].filter((text) => readPaintedContrast(text) < 4.5)).toStrictEqual([])
			expect([...requireValue(boxes.get('Product cards'))]).toHaveLength(1)
		}, 60_000)

		it('strikes the old price beside the lower one, reads the rating and the stock, and holds back the sold-out card with its reason', async () => {
			const figure = resolveSpecimen('Product cards')
			const [strap, , wrap] = figure.querySelectorAll<HTMLElement>('.card')
			const old = requireValue(strap?.querySelector('del'))
			expect([
				strap?.querySelector('ins')?.textContent.trim(),
				old.textContent.trim(),
				readStyle(old, 'text-decoration-line'),
			]).toStrictEqual(['Price €18.40', 'Old price €23.00', 'line-through'])
			expect(strap?.innerText).toContain('Sale')
			expect(
				[...figure.querySelectorAll('meter')].map((rating) => rating.ariaValueText),
			).toStrictEqual(['4.6 of 5 stars', '4.2 of 5 stars', '3.9 of 5 stars'])
			expect(
				[...figure.querySelectorAll<HTMLElement>('[data-cards-stock]')].map((stock) =>
					stock.innerText.replaceAll(/\s+/gu, ' ').trim(),
				),
			).toStrictEqual(['48 in stock', 'Low stock: 3 left', 'Sold out until 2027-02-03'])
			await page.viewport(1280, 844)
			await waitForPaint()
			expect(
				new Set(
					[...figure.querySelectorAll('.card-footer .btn-primary')].map((button) =>
						Math.round(button.getBoundingClientRect().top),
					),
				).size,
			).toBe(1)
			const marks = [...figure.querySelectorAll('.card svg, .card .status-dot')].filter((mark) =>
				mark.checkVisibility({ visibilityProperty: true }),
			)
			expect(marks.length).toBeGreaterThan(6)
			expect(
				marks.filter(
					(mark) =>
						mark.closest(':disabled') === null &&
						(mark.matches('svg')
							? readColorContrast(requireValue(mark.parentElement), readStyle(mark, 'color'))
							: readMarkContrast(mark)) < 3,
				),
			).toStrictEqual([])
			const add = requireValue(wrap?.querySelector<HTMLButtonElement>('.btn-primary'))
			await expect.element(add).toHaveAccessibleDescription('Sold out until 2027-02-03')
			expect([add.disabled, readName(add)]).toStrictEqual([true, 'Add Pallet wrap'])
			add.click()
			expect(wrap?.querySelector('[role="status"]')?.textContent).toBe('None in the cart.')
			expect(
				[...requireValue(wrap).querySelectorAll('input')].every((input) =>
					input.matches(':disabled'),
				),
			).toBe(true)
		}, 60_000)
	})

	it('carries no style attribute and only registry classes in the added card specimens', () => {
		const template = document.createElement('template')
		template.innerHTML = markup
		const added = [
			...template.content.querySelectorAll(
				'[data-cards] > div > figure:is([id^="cards-"], #card-footer-band)',
			),
		]
		expect(template.content.querySelectorAll('[style]')).toHaveLength(0)
		expect(added).toHaveLength(TITLES.length)
		const registry = new Set(collectNames(CLASS_NAMES))
		expect(
			added.flatMap((figure) => [...readClasses(figure)]).filter((name) => !registry.has(name)),
		).toStrictEqual([])
	})

	it('leaves no blank status line in sight at rest and writes every date as year, month, and day', () => {
		const template = document.createElement('template')
		template.innerHTML = markup
		const lines = [...template.content.querySelectorAll('[data-cards] [role="status"]')]
		expect(
			lines.map((line) => [line.ariaLabel, line.className, line.textContent.trim()]),
		).toStrictEqual([
			['Reading list', 'visually-hidden', ''],
			['Dock result', 'visually-hidden', ''],
			['Seat result', 'visually-hidden', ''],
			['Course result', 'visually-hidden', ''],
			['Job result', 'visually-hidden', ''],
			['Unit result', 'visually-hidden', ''],
			['Verdict', 'visually-hidden', ''],
			['Follow result', 'visually-hidden', ''],
			['Checklist result', 'visually-hidden', ''],
			['Period result', 'visually-hidden', ''],
			['Lanes result', 'visually-hidden', ''],
			[
				'Rows result',
				'rounded-2 small px-2 py-1 min-lh-1 text-secondary-emphasis mt-3 mb-0',
				'The cards share their rows.',
			],
			['Invoice state', 'd-block flex-grow-1 min-w-0 min-lh-1', 'Payment waits for your approval.'],
			['Ratchet strap', 'd-block flex-grow-1 min-w-0 min-lh-2', 'None in the cart.'],
			['Cargo blanket', 'd-block flex-grow-1 min-w-0 min-lh-2', 'None in the cart.'],
			['Pallet wrap', 'd-block flex-grow-1 min-w-0 min-lh-2', 'None in the cart.'],
		])
		expect(
			[...template.content.querySelectorAll<HTMLTimeElement>('.card-footer time')].map((time) => [
				time.dateTime,
				time.textContent,
			]),
		).toStrictEqual([
			['2026-12-18', '2026-12-18'],
			['2026-12-11', '2026-12-11'],
			['2027-01-16', '2027-01-16'],
		])
		const worded = /\d (?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)/u
		expect(markup).not.toMatch(worded)
		expect('The insurance runs to 30 June 2027.').toMatch(worded)
	})

	it('changes nothing on load and answers no card control after destroy', () => {
		const host = document.createElement('div')
		host.innerHTML = markup
		document.body.append(host)
		const before = host.innerHTML
		const cards = new Cards(host)
		try {
			expect(cards.element).toBe(host)
			expect(host.innerHTML).toBe(before)
			const button = requireValue(host.querySelector<HTMLElement>('[data-cards-toggle]'))
			button.click()
			expect(host.innerHTML).not.toBe(before)
			cards.destroy()
			cards.destroy()
			expect(cards.destroyed).toBe(true)
			const held = host.innerHTML
			for (const control of host.querySelectorAll<HTMLElement>('[data-cards] :is(button, input)'))
				control.click()
			expect(host.innerHTML).toBe(held)
		} finally {
			cards.destroy()
			host.remove()
		}
	})
})

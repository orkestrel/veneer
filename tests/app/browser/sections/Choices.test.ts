import { requireValue, waitForCondition, waitForDelay } from '@orkestrel/test'
import {
	matchesColor,
	pressKeys,
	readClasses,
	readRing,
	readStyle,
	readToken,
	render,
} from '@orkestrel/test/browser'
import { createVeneerTree } from '@src/browser'
import { CLASS_NAMES } from '@src/core'
import { Choices, collectNames } from '@app/browser'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { PACK_STORAGE } from '../../../../app/browser/constants.js'
import choices from '../../../../app/browser/sections/checks-radios.html?raw'
import layouts from '../../../../app/browser/sections/form-layout.html?raw'
import {
	COMPONENT_WAIT,
	applyPack,
	applyTheme,
	buildShowcase,
	collectTextSubjects,
	enterShowcaseRegion,
	readPaintedContrast,
	readLineBoxes,
	resetShowcase,
	resolveSpecimen,
	waitForPaint,
} from '../../../setupBrowser.js'

const VIEWPORT = Object.freeze({ width: innerWidth, height: innerHeight })
// Names the elements whose boxes hold through every state of a specimen. A turning spinner has no
// steady box, so the row around it stands for it.
const HELD =
	'.card-body, .card-body > *, .btn, label, input, select, textarea, [aria-busy], [role="status"], figcaption'
const LOOKS = [
	['default', 'light', false],
	['default', 'dark', false],
	['One Half', 'light', true],
	['One Half', 'dark', true],
] as const
// The specimens of the two sections this script serves, by section and caption title.
const SPECIMENS = [
	['Checks and radios', 'Select all with a dash'],
	['Checks and radios', 'Choice cards'],
	['Checks and radios', 'Full-row checkboxes'],
	['Checks and radios', 'Marks that fill'],
	['Checks and radios', 'Switches with hint and lock'],
	['Checks and radios', 'Printed state'],
	['Checks and radios', 'Switch that saves'],
	['Checks and radios', 'Default choice'],
	['Form layout', 'Contact form with consent'],
	['Form layout', 'One-line sign-up'],
	['Form layout', 'Settings rows'],
	['Form layout', 'Numbered sections'],
] as const

describe('Choices', () => {
	describe.each(LOOKS)('specimens in the %s pack and %s mode at 390 px', (_pack, mode, packed) => {
		const boxes = new Map<string, Set<string>>()
		const words = new Map<string, string[]>()
		const observers = new Set<MutationObserver>()

		// One mount serves every case of a look: each case drives its own figure and reads its own log.
		beforeAll(async () => {
			await page.viewport(1280, 844)
			await buildShowcase()
			await enterShowcaseRegion('Checks and radios')
			await applyPack(packed)
			await applyTheme(mode)
			await page.viewport(390, 844)
			await waitForPaint()
			for (const [region, title] of SPECIMENS) {
				await enterShowcaseRegion(region)
				await waitForPaint()
				const figure = resolveSpecimen(title)
				const held = [...figure.querySelectorAll(HELD)]
				const line = figure.querySelector('[role="status"]')
				const shapes = new Set<string>()
				const spoken: string[] = []
				boxes.set(title, shapes)
				words.set(title, spoken)
				const observer = new MutationObserver((records) => {
					const origin = figure.getBoundingClientRect()
					// A figure in a section that is not shown lays out no box.
					if (origin.width > 0 && innerWidth === 390)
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
				await waitForPaint()
			}
		}, 120_000)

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

		it.each(SPECIMENS)(
			'keeps the %s specimen %s inside its frame with a gap between its blocks at 390 px and 1280 px, one primary action at most, and its text over 4.5:1',
			async (region, title) => {
				await enterShowcaseRegion(region)
				const root = document.documentElement
				const figure = resolveSpecimen(title)
				for (const width of [390, 1280]) {
					await page.viewport(width, 844)
					await waitForPaint()
					expect(root.scrollWidth).toBe(root.clientWidth)
					const edge = figure.getBoundingClientRect().right
					expect(readLineBoxes(figure).filter((box) => box.right > edge)).toStrictEqual([])
					const blocks = [...figure.querySelectorAll('.card-body, form')].flatMap((body) =>
						[...body.children]
							.map((block) => block.getBoundingClientRect())
							.map((box, index, all) => {
								const next = all[index + 1]
								return next ? next.top - box.bottom : Infinity
							}),
					)
					expect(blocks.length).toBeGreaterThan(0)
					expect(blocks.filter((space) => space < 4)).toStrictEqual([])
				}
				expect(figure.querySelectorAll('.btn-primary').length).toBeLessThan(2)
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
						.filter((element) => element.closest('.invisible') === null)
						.filter(
							(element) =>
								!(element instanceof HTMLLabelElement && element.control?.matches(':disabled')),
						)
						.filter((element) => readPaintedContrast(element) < 4.5)
						.map((element) => element.outerHTML),
				).toStrictEqual([])
				// A faint ink planted in the body fails this reading.
				const ink = requireValue(painted[0])
				ink.classList.add('opacity-25')
				expect(painted.filter((element) => readPaintedContrast(element) < 4.5)).toContain(ink)
				ink.classList.remove('opacity-25')
			},
			60_000,
		)

		it('checks, clears, and dashes the select-all box with its list, and counts the invoices', async () => {
			await enterShowcaseRegion('Checks and radios')
			const figure = resolveSpecimen('Select all with a dash')
			const [all, ...rows] = [...figure.querySelectorAll('input')]
			if (!all) throw new Error('Missing select-all box')
			expect(all.getAttribute('aria-controls')).toBe(rows.map((row) => row.id).join(' '))
			expect([all.checked, all.indeterminate]).toStrictEqual([false, false])
			await page.elementLocator(requireValue(rows[1]?.labels?.[0])).click()
			expect([all.checked, all.indeterminate]).toStrictEqual([false, true])
			expect(all.matches(':indeterminate')).toBe(true)
			expect(readStyle(all, 'background-image')).toContain('svg')
			expect(
				page.elementLocator(figure).getByRole('checkbox', { name: 'All invoices' }).element(),
			).toBe(all)
			all.focus()
			await pressKeys(' ')
			expect(rows.map((row) => row.checked)).toStrictEqual([true, true, true, true])
			expect([all.checked, all.indeterminate]).toStrictEqual([true, false])
			expect(document.activeElement).toBe(all)
			await pressKeys(' ')
			expect(rows.some((row) => row.checked)).toBe(false)
			for (const row of rows) row.click()
			expect([all.checked, all.indeterminate]).toStrictEqual([true, false])
			await waitForPaint()
			expect(words.get('Select all with a dash')).toStrictEqual([
				'1 of 4 invoices selected.',
				'4 of 4 invoices selected.',
				'0 of 4 invoices selected.',
				'4 of 4 invoices selected.',
			])
			expect([...requireValue(boxes.get('Select all with a dash'))]).toHaveLength(1)
		}, 60_000)

		it('moves the tint, the border, and the tick with the chosen card, by pointer and by arrow key, and rings it', async () => {
			await enterShowcaseRegion('Checks and radios')
			const figure = resolveSpecimen('Choice cards')
			const [trailer, extras] = [...figure.querySelectorAll('fieldset')]
			const radios = [...requireValue(trailer).querySelectorAll('input')]
			const cards = [...requireValue(trailer).querySelectorAll('label')]
			const dry = requireValue(radios[0])
			const chilled = requireValue(radios[1])
			const flatbed = requireValue(radios[2])
			const width = requireValue(
				requireValue(trailer).querySelector('.vstack'),
			).getBoundingClientRect().width
			for (const card of cards) {
				expect(card.getBoundingClientRect().width).toBe(width)
				expect(card.classList.contains('btn-body')).toBe(true)
				expect(card.classList.contains('tile')).toBe(true)
			}
			expect(cards.map((card) => readStyle(card, 'visibility', '::before'))).toStrictEqual([
				'visible',
				'hidden',
				'hidden',
			])
			const wordsBox = requireValue(cards[2]?.querySelector('.min-w-0')).getBoundingClientRect()
			// The second line of the card answers a press as its title does.
			await page.elementLocator(requireValue(cards[1]?.querySelector('.small'))).click()
			expect(chilled.checked).toBe(true)
			dry.focus()
			await pressKeys('{ArrowUp}')
			expect(document.activeElement).toBe(flatbed)
			expect(radios.map((radio) => radio.checked)).toStrictEqual([false, false, true])
			await waitForPaint()
			expect(cards.map((card) => readStyle(card, 'visibility', '::before'))).toStrictEqual([
				'hidden',
				'hidden',
				'visible',
			])
			const first = requireValue(cards[0])
			const third = requireValue(cards[2])
			const afterBox = requireValue(third.querySelector('.min-w-0')).getBoundingClientRect()
			expect([afterBox.left, afterBox.width]).toStrictEqual([wordsBox.left, wordsBox.width])
			await waitForCondition(
				'the card settles on its tint',
				() => third.getAnimations({ subtree: true }).length === 0,
				COMPONENT_WAIT,
			)
			expect(
				matchesColor(
					readStyle(third, 'background-color'),
					readToken(third, '--bs-primary-bg-subtle'),
				),
			).toBe(true)
			expect(
				matchesColor(readStyle(third, 'border-top-color'), readToken(third, '--bs-primary')),
			).toBe(true)
			for (const property of ['background-color', 'border-top-color'])
				expect(readStyle(third, property)).not.toBe(readStyle(first, property))
			expect(readRing(flatbed, third)).toBeDefined()
			expect(readPaintedContrast(requireValue(third.querySelector('.small')))).toBeGreaterThan(4.5)

			// Structure 2: a tile around a visible checkbox paints the card without drawing a second check.
			const extraCards = [...requireValue(extras).querySelectorAll('label')]
			const liftgate = requireValue(extraCards[0])
			const log = requireValue(extraCards[1])
			expect(
				matchesColor(
					readStyle(liftgate, 'background-color'),
					readToken(liftgate, '--bs-primary-bg-subtle'),
				),
			).toBe(true)
			expect(
				matchesColor(readStyle(liftgate, 'border-top-color'), readToken(liftgate, '--bs-primary')),
			).toBe(true)
			expect(readStyle(liftgate, 'content', '::before')).toBe('none')
			expect(
				matchesColor(readStyle(log, 'background-color'), readToken(log, '--bs-primary-bg-subtle')),
			).toBe(false)
			await page.elementLocator(requireValue(log.querySelector('.small'))).click()
			await waitForPaint()
			expect(
				matchesColor(readStyle(log, 'background-color'), readToken(log, '--bs-primary-bg-subtle')),
			).toBe(true)
			expect(matchesColor(readStyle(log, 'border-top-color'), readToken(log, '--bs-primary'))).toBe(
				true,
			)
			expect(readStyle(log, 'content', '::before')).toBe('none')
			expect(readPaintedContrast(requireValue(log.querySelector('.small')))).toBeGreaterThan(4.5)
			expect([...requireValue(boxes.get('Choice cards'))]).toHaveLength(1)
		}, 60_000)

		it('turns a checkbox on and off from any point of its full row', async () => {
			await enterShowcaseRegion('Checks and radios')
			const figure = resolveSpecimen('Full-row checkboxes')
			const rows = [...figure.querySelectorAll<HTMLElement>('.list-group-item')]
			const [, row] = rows
			if (!row) throw new Error('Missing checkbox row')
			const box = requireValue(row.querySelector('input'))
			const { width, height } = row.getBoundingClientRect()
			expect(height).toBeGreaterThanOrEqual(44)
			await page.elementLocator(row).click({ position: { x: width - 4, y: height / 2 } })
			expect(box.checked).toBe(true)
			await page.elementLocator(row).click({ position: { x: width - 4, y: height / 2 } })
			expect(box.checked).toBe(false)
			box.focus()
			await pressKeys(' ')
			expect([box.checked, document.activeElement]).toStrictEqual([true, box])
			expect(row.getBoundingClientRect().height).toBe(height)
		}, 60_000)

		it('fills the star, the heart, and the thumb while their boxes are checked, and says so', async () => {
			await enterShowcaseRegion('Checks and radios')
			const figure = resolveSpecimen('Marks that fill')
			const marks = [...figure.querySelectorAll('input')]
			const glyphs = [...figure.querySelectorAll('label use')]
			const outlines = glyphs.map((glyph) => glyph.getAttribute('href'))
			for (const mark of marks) await page.elementLocator(requireValue(mark.labels?.[0])).click()
			expect(marks.every((mark) => mark.checked)).toBe(true)
			expect(glyphs.map((glyph) => glyph.getAttribute('href'))).toStrictEqual(
				outlines.map((outline) => `${outline}-fill`),
			)
			const star = requireValue(marks[0])
			star.focus()
			await pressKeys(' ')
			expect([star.checked, document.activeElement]).toStrictEqual([false, star])
			expect(glyphs[0]?.getAttribute('href')).toBe(outlines[0])
			for (const glyph of glyphs)
				expect(
					document.querySelector(requireValue(glyph.getAttribute('href'))) instanceof
						SVGSymbolElement,
				).toBe(true)
			await waitForPaint()
			expect(words.get('Marks that fill')).toStrictEqual([
				'Baltic Haul is a favorite.',
				'You like this review.',
				'You marked this review as helpful.',
				'Baltic Haul is no favorite.',
			])
			expect([...requireValue(boxes.get('Marks that fill'))]).toHaveLength(1)
		}, 60_000)

		it('ties each switch to the line that says what it does, and holds the locked one', async () => {
			await enterShowcaseRegion('Checks and radios')
			const figure = resolveSpecimen('Switches with hint and lock')
			const [late, customs] = figure.querySelectorAll('input')
			if (!late || !customs) throw new Error('Missing switch')
			expect(
				[late, customs].map((input) =>
					document
						.getElementById(input.getAttribute('aria-describedby') ?? '')
						?.innerText.replaceAll(/\s+/gu, ' ')
						.trim(),
				),
			).toStrictEqual([
				'Sends a message after 30 minutes of delay.',
				'Locked by the terminal until 2027-01-20.',
			])
			await page.elementLocator(late).click()
			expect(late.checked).toBe(false)
			customs.click()
			expect([customs.checked, customs.disabled]).toStrictEqual([true, true])
			expect(requireValue(customs.labels?.[0]?.querySelector('use')).getAttribute('href')).toBe(
				'#checks-radios-glyph-lock-fill',
			)
		}, 60_000)

		it('prints On and Off beside each switch and on each tool button, and moves nothing', async () => {
			await enterShowcaseRegion('Checks and radios')
			const figure = resolveSpecimen('Printed state')
			const printed = [...figure.querySelectorAll('[data-choices-word]')]
			const inputs = [...figure.querySelectorAll('input')]
			expect(printed.map((word) => word.textContent)).toStrictEqual(['On', 'Off', 'On', 'Off'])
			for (const input of inputs) await page.elementLocator(requireValue(input.labels?.[0])).click()
			expect(inputs.map((input) => input.checked)).toStrictEqual([false, true, false, true])
			expect(printed.map((word) => word.textContent)).toStrictEqual(['Off', 'On', 'Off', 'On'])
			const tiles = [...figure.querySelectorAll<HTMLElement>('.card-body .btn.tile')]
			await waitForCondition(
				'the printed tiles settle',
				() => tiles.every((tile) => tile.getAnimations().length === 0),
				COMPONENT_WAIT,
			)
			expect(
				tiles.map((tile) =>
					matchesColor(
						readStyle(tile, 'background-color'),
						readToken(tile, '--bs-primary-bg-subtle'),
					),
				),
			).toStrictEqual([false, true])
			expect(tiles.map((tile) => readStyle(tile, 'visibility', '::before'))).toStrictEqual([
				'hidden',
				'visible',
			])
			expect(
				page.elementLocator(figure).getByRole('checkbox', { name: 'Lift', exact: true }).element(),
			).toBe(inputs[3])
			await waitForPaint()
			// The printed words differ in width, so the rows and the tiles hold and the words alone move.
			expect([...requireValue(boxes.get('Printed state'))]).toHaveLength(1)
		}, 60_000)

		it('holds a switch while it saves, keeps an accepted change, returns a refused one, and gives the focus back', async () => {
			await enterShowcaseRegion('Checks and radios')
			const figure = resolveSpecimen('Switch that saves')
			const spoken = requireValue(words.get('Switch that saves'))
			const [dock, night] = figure.querySelectorAll('input')
			if (!dock || !night) throw new Error('Missing saving switch')
			const row = requireValue(dock.closest('[aria-busy]'))
			const spinner = requireValue(row.querySelector('.spinner-border'))
			expect(readStyle(spinner, 'visibility')).toBe('hidden')
			dock.focus()
			await pressKeys(' ')
			expect([dock.ariaDisabled, row.getAttribute('aria-busy')]).toStrictEqual(['true', 'true'])
			expect(document.activeElement).toBe(dock)
			await pressKeys(' ')
			// A pointer press on the label takes the focus from the switch before its click.
			dock.blur()
			dock.labels?.[0]?.click()
			expect([dock.checked, document.activeElement]).toStrictEqual([true, dock])
			expect(readStyle(spinner, 'visibility')).toBe('visible')
			await waitForCondition(
				'the change saves',
				() => dock.ariaDisabled === 'false',
				COMPONENT_WAIT,
			)
			expect([dock.checked, row.getAttribute('aria-busy')]).toStrictEqual([true, 'false'])
			expect(readStyle(spinner, 'visibility')).toBe('hidden')
			expect(document.activeElement).toBe(dock)
			night.focus()
			await pressKeys(' ')
			expect(night.checked).toBe(true)
			await waitForCondition(
				'the change is refused',
				() => night.ariaDisabled === 'false',
				COMPONENT_WAIT,
			)
			expect(night.checked).toBe(false)
			expect(document.activeElement).toBe(night)
			await waitForPaint()
			expect(spoken).toStrictEqual([
				'Saving Dock access.',
				'Dock access is on.',
				'Saving Night delivery.',
				'Night delivery is not saved. It stays off. The gate did not answer.',
			])
			const line = requireValue(figure.querySelector<HTMLElement>('[data-vn-tone]'))
			expect(line.dataset.vnTone).toBe('danger')
			expect(readPaintedContrast(line)).toBeGreaterThan(4.5)
			expect([...requireValue(boxes.get('Switch that saves'))]).toHaveLength(1)
		}, 60_000)

		it('keeps the mark on the starting choice through another choice and returns to it on Reset', async () => {
			await enterShowcaseRegion('Checks and radios')
			const figure = resolveSpecimen('Default choice')
			const [economy, regular, priority] = figure.querySelectorAll('input')
			if (!economy || !regular || !priority) throw new Error('Missing transit choice')
			const marks = [...figure.querySelectorAll('.form-check-default')]
			const reset = requireValue(figure.querySelector<HTMLElement>('[type="reset"]'))
			expect(marks.map((mark) => mark.checkVisibility())).toStrictEqual([false, true, false])
			await page.elementLocator(requireValue(priority.labels?.[0])).click()
			expect(priority.checked).toBe(true)
			expect(marks.map((mark) => mark.checkVisibility())).toStrictEqual([false, true, false])
			reset.focus()
			await pressKeys('{Enter}')
			expect(regular.checked).toBe(true)
			expect(document.activeElement).toBe(reset)
			await waitForPaint()
			expect(words.get('Default choice')).toStrictEqual(['Priority is chosen.', 'Back to Regular.'])
			expect([...requireValue(boxes.get('Default choice'))]).toHaveLength(1)
		}, 60_000)

		it.each([
			[
				'Contact form with consent',
				['Ines Duarte', 'ines@quayside.example', 'Where is my pallet?'],
				'Message sent to the dispatch desk.',
			],
			['One-line sign-up', ['ines@quayside.example'], 'A confirmation is on its way.'],
			[
				'Numbered sections',
				['Quayside Carriers', 'ines@quayside.example', '3'],
				'Registered for the carrier day.',
			],
		] as const)(
			'refuses an empty %s in reserved lines, takes the focus to the first field, and says that it went out after the repair',
			async (title, values, sent) => {
				await enterShowcaseRegion('Form layout')
				const figure = resolveSpecimen(title)
				const fields = [
					...figure.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('[required]'),
				]
				const submit = page.elementLocator(requireValue(figure.querySelector('[type="submit"]')))
				await submit.click()
				const first = requireValue(fields[0])
				expect(document.activeElement).toBe(first)
				const refused = fields.filter((field) => field.getAttribute('aria-invalid') === 'true')
				expect(refused).toStrictEqual(fields.filter((field) => !field.validity.valid))
				for (const field of refused) {
					const message = requireValue(
						document.getElementById(field.getAttribute('aria-describedby') ?? ''),
					)
					expect(message.hidden).toBe(false)
					expect(readStyle(message, 'visibility')).toBe('visible')
					expect(readPaintedContrast(message)).toBeGreaterThan(4.5)
				}
				const typed = fields.filter((field) => field.type !== 'checkbox')
				expect(typed).toHaveLength(values.length)
				for (const [index, value] of values.entries())
					await page.elementLocator(requireValue(typed[index])).fill(value)
				for (const box of fields.filter((field) => field.type === 'checkbox'))
					await page.elementLocator(box).click()
				expect(figure.querySelectorAll('.is-invalid, [aria-invalid="true"]')).toHaveLength(0)
				await submit.click()
				await waitForPaint()
				expect(words.get(title)).toStrictEqual([sent])
				expect([...requireValue(boxes.get(title))]).toHaveLength(1)
			},
			60_000,
		)

		it('stands each settings control beside its name and help, stacks the selects on a phone, and applies each change', async () => {
			await enterShowcaseRegion('Form layout')
			const figure = resolveSpecimen('Settings rows')
			const controls = [
				...figure.querySelectorAll<HTMLInputElement | HTMLSelectElement>('input, select'),
			]
			const [alerts, unit] = controls
			if (!alerts || !(unit instanceof HTMLSelectElement)) throw new Error('Missing setting')
			for (const control of controls)
				expect(
					document.getElementById(control.getAttribute('aria-describedby') ?? '')?.textContent,
				).toMatch(/\.$/u)
			const label = requireValue(unit.labels[0])
			expect(unit.getBoundingClientRect().top).toBeGreaterThan(label.getBoundingClientRect().bottom)
			await page.elementLocator(alerts).click()
			await page.elementLocator(unit).selectOptions('Pounds')
			await waitForPaint()
			expect(words.get('Settings rows')).toStrictEqual([
				'Saved. Arrival alerts: Off.',
				'Saved. Weight unit: Pounds.',
			])
			expect([...requireValue(boxes.get('Settings rows'))]).toHaveLength(1)
			await page.viewport(1280, 844)
			await waitForPaint()
			expect(unit.getBoundingClientRect().left).toBeGreaterThan(label.getBoundingClientRect().right)
			expect(unit.getBoundingClientRect().top).toBeLessThan(label.getBoundingClientRect().bottom)
		}, 60_000)
	})

	it('names each numbered section by its legend, in order', () => {
		const fixture = render(layouts)
		try {
			const figure = requireValue(fixture.querySelector('#form-layout-numbered'))
			expect(
				[...figure.querySelectorAll('fieldset > legend')].map((legend) =>
					legend.textContent.trim(),
				),
			).toStrictEqual(['1. Company', '2. Booth', '3. Arrival'])
		} finally {
			fixture.remove()
		}
	})

	it.each([
		['checks-radios', choices],
		['form-layout', layouts],
	] as const)(
		'carries no style attribute and only registry classes in the %s fragment',
		(_id, text) => {
			const host = document.createElement('div')
			host.innerHTML = text
			const registry = new Set<string>(collectNames(CLASS_NAMES))
			expect(host.querySelectorAll('figure').length).toBeGreaterThan(0)
			expect(host.querySelectorAll('[style]')).toHaveLength(0)
			expect([...readClasses(host)].filter((name) => !registry.has(name))).toStrictEqual([])
		},
	)

	it.each([
		['checks-radios', choices, '#checks-radios-favorite', 'Baltic Haul is a favorite.', 0],
		['form-layout', layouts, '#form-layout-alerts', 'Saved. Arrival alerts: Off.', 3],
	] as const)(
		'binds its forms alone in %s until a press, and releases them and answers no control after destroy',
		(_id, text, selector, spoken, bound) => {
			const fixture = render(text)
			const host = requireValue(fixture.querySelector<HTMLElement>('[data-choices]'))
			const rest = [...host.querySelectorAll('[role="status"]')].map((line) => line.textContent)
			const component = new Choices(host)
			try {
				expect([
					component.element,
					host.querySelectorAll('form[aria-busy="false"]').length,
					[...host.querySelectorAll('[role="status"]')].map((line) => line.textContent),
				]).toStrictEqual([host, bound, rest])
				const control = requireValue(host.querySelector<HTMLInputElement>(selector))
				const line = requireValue(control.closest('figure')?.querySelector('[role="status"]'))
				control.click()
				expect(line.textContent).toBe(spoken)
				component.destroy()
				component.destroy()
				expect([
					component.destroyed,
					host.querySelectorAll('form[aria-busy]').length,
				]).toStrictEqual([true, 0])
				const after = host.innerHTML
				for (const input of host.querySelectorAll('input')) input.click()
				expect(host.innerHTML).toBe(after)
			} finally {
				component.destroy()
				fixture.remove()
			}
		},
	)

	it('shows that VeneerTree checkable markup adds a disclosure chevron and branch indent that the flat select-all figure lacks', async () => {
		await page.viewport(1280, 844)
		await buildShowcase()
		try {
			await enterShowcaseRegion('Checks and radios')
			await waitForPaint()
			const figure = resolveSpecimen('Select all with a dash')
			const flatBoxes = [...figure.querySelectorAll<HTMLInputElement>('input')]
			const flatParent = requireValue(flatBoxes[0])
			const flatChild = requireValue(flatBoxes[1])
			const flatParentRow = requireValue(flatParent.closest('.form-check'))
			const flatDelta = Math.round(
				flatChild.getBoundingClientRect().left - flatParent.getBoundingClientRect().left,
			)

			const treeHost = render(
				[
					'<div class="list-group" role="tree" data-vn-tree data-vn-checkable>',
					'<div class="list-group-item d-flex align-items-center gap-2" role="treeitem" aria-level="1" aria-expanded="true"><input class="form-check-input mt-0" type="checkbox"><span>All invoices</span></div>',
					'<div class="list-group-item d-flex align-items-center gap-2" role="treeitem" aria-level="2"><input class="form-check-input mt-0" type="checkbox"><span>INV-3081 Tern Haulage</span></div>',
					'</div>',
				].join(''),
			)
			const treeEl = requireValue(treeHost.querySelector<HTMLElement>('[data-vn-tree]'))
			const tree = createVeneerTree(treeEl)
			try {
				await waitForPaint()
				const treeRows = [...treeEl.querySelectorAll<HTMLElement>('[role="treeitem"]')]
				const treeParent = requireValue(treeRows[0])
				const treeChild = requireValue(treeRows[1])
				const treeBoxes = [...treeEl.querySelectorAll<HTMLInputElement>('input')]
				const treeDelta = Math.round(
					requireValue(treeBoxes[1]).getBoundingClientRect().left -
						requireValue(treeBoxes[0]).getBoundingClientRect().left,
				)
				const reading = {
					flatChevron: readStyle(flatParentRow, 'content', '::before'),
					flatChildIndentPx: flatDelta,
					treeChevronVisibility: readStyle(treeParent, 'visibility', '::before'),
					treeParentPaddingStart: readStyle(treeParent, 'padding-inline-start'),
					treeChildPaddingStart: readStyle(treeChild, 'padding-inline-start'),
					treeChildIndentPx: treeDelta,
				}
				console.info('select-all vs VeneerTree', JSON.stringify(reading))
				expect(reading.flatChevron).toBe('none')
				expect(reading.flatChildIndentPx).toBe(0)
				expect(reading.treeChevronVisibility).toBe('visible')
				expect(reading.treeChildIndentPx).toBeGreaterThanOrEqual(20)
			} finally {
				tree.destroy()
				treeHost.remove()
			}
		} finally {
			await resetShowcase(VIEWPORT)
		}
	}, 60_000)

	it('drops a change that still saves when it is destroyed, and gives the switch back', async () => {
		const fixture = render(choices)
		const host = requireValue(fixture.querySelector<HTMLElement>('[data-choices]'))
		const component = new Choices(host)
		try {
			const night = requireValue(host.querySelector<HTMLInputElement>('#checks-radios-night'))
			night.click()
			expect(night.ariaDisabled).toBe('true')
			component.destroy()
			expect(night.ariaDisabled).toBe('false')
			expect(night.closest('[aria-busy]')?.getAttribute('aria-busy')).toBe('false')
			const held = host.innerHTML
			// The answer is due 600 ms after the press, so its absence reads past that time.
			await waitForDelay(700)
			expect(host.innerHTML).toBe(held)
			expect(night.checked).toBe(true)
		} finally {
			component.destroy()
			fixture.remove()
		}
	})
})

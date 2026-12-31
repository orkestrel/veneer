import { requireValue, waitForCondition } from '@orkestrel/test'
import {
	pressKeys,
	readAccessibilityNode,
	readClasses,
	readStyle,
	render,
	waitForAnimations,
} from '@orkestrel/test/browser'
import { ATTRIBUTE_NAMES, CLASS_NAMES } from '@src/core'
import {
	VENEER_AUTOCOMPLETE_EVENTS,
	VENEER_COMBOBOX_EVENTS,
	VeneerAutocomplete,
	VeneerCombobox,
	VeneerRegistry,
	createVeneerTaggerPlugin,
} from '@src/browser'
import { Options, collectNames, collectScript, renderScript } from '@app/browser'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { FRAGMENTS, PACK_STORAGE, PAGE_FRAGMENTS } from '../../../../app/browser/constants.js'
import {
	readPaintedContrast,
	COMPONENT_WAIT,
	applyPack,
	applyTheme,
	buildShowcase,
	enterShowcaseRegion,
	readSuggestionList,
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

const SPECIMENS = [
	'suggestion-lists-lines',
	'combobox-rich',
	'dropdowns-checkbox',
	'autocomplete-caret',
	'tags-drivers',
	'tags-forms',
	'tags-filters',
	'select-icon',
]

// Names every field that opens a list of its own page, with the key that follows the press on it. The
// Shift key types nothing, so its field opens on the press alone.
const FIELDS = [
	[
		'Suggestion lists',
		[
			['#suggestion-lists-port', '{Shift}'],
			['#suggestion-lists-parcel', '{Shift}'],
			['#suggestion-lists-berth', '{Shift}'],
			['#suggestion-lists-vessel', '{Shift}'],
			['#suggestion-lists-anchorage', '{Shift}'],
		],
	],
	[
		'Autocomplete',
		[
			['#autocomplete-port', 'a'],
			['#autocomplete-terminal', '{Shift}'],
			['#autocomplete-mailbox', 'd'],
			['#autocomplete-customer', '{Shift}'],
			['#autocomplete-transit', 'a'],
		],
	],
	[
		'Combobox',
		[
			['#combobox-port ~ input', '{Shift}'],
			['#combobox-cargo ~ input', '{Shift}'],
			['#combobox-carrier ~ input', '{Shift}'],
			['#combobox-terminal ~ input', '{Shift}'],
			['#combobox-consignee ~ input', '{Shift}'],
		],
	],
	['Tags input', [['#tags-drivers .tags-input', 'a']]],
] as const

// Names the elements whose boxes hold through every state. Chips and options come and go, so the
// boxes that hold them stand for them.
const HELD = [
	'.card-body',
	'.card-body > :not(template)',
	'.card-body label',
	'.card-body [role="group"]',
	'.form-control',
	'.form-select',
	'.badge',
	'button:not(.chip-remove, .chip button)',
	'[data-options-state]',
	'[role="status"]',
	'figcaption',
].join(', ')

describe('Options', () => {
	describe.each(LOOKS)('options in the %s pack and %s mode at 390 px', (_pack, mode, packed) => {
		const boxes = new Map<string, Set<string>>()
		const words = new Map<string, string[]>()
		const observers = new Set<MutationObserver>()

		// Records every box a figure lays out and every sentence its live line speaks, at rest and at
		// each change of the figure. A figure lays out after its case enters its section.
		beforeEach(async () => {
			await page.viewport(1280, 844)
			await buildShowcase()
			for (const title of [
				'Suggestion lists',
				'Dropdowns',
				'Autocomplete',
				'Tags input',
				'Select',
				'Combobox',
			])
				await enterShowcaseRegion(title)
			await applyPack(packed)
			await applyTheme(mode)
			boxes.clear()
			words.clear()
			for (const id of SPECIMENS) {
				const figure = requireValue(document.getElementById(id))
				const held = [...figure.querySelectorAll(HELD)].filter(
					(node) => !node.closest('.dropdown-menu, figcaption .collapse'),
				)
				const line = figure.querySelector('[role="status"], output')
				const shapes = new Set<string>()
				const spoken: string[] = []
				boxes.set(id, shapes)
				words.set(id, spoken)
				const observer = new MutationObserver((records) => {
					if (innerWidth !== 390 || !figure.checkVisibility()) return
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
			}
		})

		afterEach(async () => {
			for (const observer of observers) observer.disconnect()
			observers.clear()
			localStorage.removeItem(PACK_STORAGE)
			await resetShowcase(VIEWPORT)
		})

		it('reads the group labels of the recent picks at 4.5:1 or more', async () => {
			await enterShowcaseRegion('Autocomplete')
			const labels = Array.from(
				resolveSpecimen('Recent picks').querySelectorAll('[role="group"] > [role="presentation"]'),
			)
			expect(labels.map((label) => label.textContent.trim())).toStrictEqual([
				'Recent',
				'All customers',
			])
			expect(labels.filter((label) => readPaintedContrast(label) < 4.5)).toStrictEqual([])
		})

		it('keeps the page inside 390 px beside every option specimen', async () => {
			for (const section of [
				'Combobox',
				'Suggestion lists',
				'Autocomplete',
				'Tags input',
				'Dropdowns',
				'Select',
			]) {
				await page.viewport(1280, 844)
				await enterShowcaseRegion(section)
				await page.viewport(390, 844)
				await waitForPaint()
				expect([section, document.documentElement.scrollWidth <= 390]).toStrictEqual([
					section,
					true,
				])
			}
		})

		it('lines up the glyph, the weight, and the second line of each parcel and matches a parcel by its code alone', async () => {
			await enterShowcaseRegion('Suggestion lists')
			await page.viewport(390, 844)
			const figure = resolveSpecimen('Options with a second line')
			figure.setAttribute('data-observed', '')
			await waitForPaint()
			const input = requireValue(figure.querySelector('input'))
			const frame = requireValue(figure.querySelector('[popover]'))
			const options = [...figure.querySelectorAll<HTMLElement>('[role="option"]')]
			input.focus()
			await pressKeys('{ArrowDown}{ArrowDown}')
			expect(frame.matches(':popover-open')).toBe(true)
			await waitForPaint()
			for (const selector of ['svg', '[data-options-weight]'])
				expect(
					new Set(
						options.map((option) =>
							requireValue(option.querySelector(selector)).getBoundingClientRect().right.toFixed(1),
						),
					).size,
				).toBe(1)
			for (const option of options) expect(option.scrollWidth).toBe(option.clientWidth)
			const active = requireValue(figure.querySelector('[data-vn-current]'))
			for (const node of active.querySelectorAll('.small'))
				expect(readPaintedContrast(node)).toBeGreaterThan(4.5)
			await pressKeys('rail')
			expect(frame.matches(':popover-open')).toBe(false)
			input.select()
			await pressKeys('2057')
			expect(options.filter((option) => !option.hidden)).toHaveLength(1)
			await waitForCondition(
				'the count is spoken',
				() => words.get(figure.id)?.at(-1) === '1 parcel',
				COMPONENT_WAIT,
			)
			await pressKeys('{ArrowDown}{Enter}')
			expect(input.value).toBe('HB-2057')
			expect(document.activeElement).toBe(input)
			expect([...requireValue(boxes.get(figure.id))]).toHaveLength(1)
		})

		it('shows an avatar, a code, and a second line in the searchable select, and writes the name alone into it', async () => {
			await page.viewport(390, 844)
			const figure = resolveSpecimen('Options with avatar and code')
			figure.setAttribute('data-observed', '')
			await waitForPaint()
			const select = requireValue(figure.querySelector<HTMLElement>('[data-vn-combobox]'))
			const field = requireValue(select.querySelector('input'))
			field.focus()
			await pressKeys('{ArrowDown}')
			await waitForPaint()
			const tern = requireValue(select.querySelector<HTMLElement>('[data-vn-value="TERN"]'))
			expect(tern.querySelector('.avatar')?.textContent).toBe('TH')
			expect(tern.scrollWidth).toBe(tern.clientWidth)
			expect(readPaintedContrast(requireValue(tern.querySelector('.avatar')))).toBeGreaterThan(4.5)
			await pressKeys('reefer')
			expect(select.querySelectorAll('[role="option"]:not([hidden])')).toHaveLength(0)
			field.select()
			await pressKeys('tern')
			expect(tern.hasAttribute('data-vn-current')).toBe(true)
			for (const node of tern.querySelectorAll('.small:not(.avatar)'))
				expect(readPaintedContrast(node)).toBeGreaterThan(4.5)
			await waitForCondition(
				'the count is spoken',
				() => words.get(figure.id)?.at(-1) === '1 carrier',
				COMPONENT_WAIT,
			)
			await pressKeys('{Enter}')
			expect(field.value).toBe('Tern Haulage')
			expect(requireValue(select.querySelector('select')).value).toBe('TERN')
			expect(document.activeElement).toBe(field)
			expect([...requireValue(boxes.get(figure.id))]).toHaveLength(1)
		})

		it('shows an avatar and a second line in the list of a tag field, and writes the name alone into its chip', async () => {
			await enterShowcaseRegion('Tags input')
			await page.viewport(390, 844)
			const figure = resolveSpecimen('Options with an avatar')
			figure.setAttribute('data-observed', '')
			await waitForPaint()
			const tagger = requireValue(figure.querySelector<HTMLElement>('[data-vn-tagger]'))
			const input = requireValue(tagger.querySelector('input'))
			input.focus()
			await pressKeys('jon')
			await waitForPaint()
			const jonas = requireValue(tagger.querySelector<HTMLElement>('[data-vn-value="jonas"]'))
			expect(jonas.hidden).toBe(false)
			expect(jonas.querySelector('.avatar')?.textContent).toBe('JB')
			expect(jonas.scrollWidth).toBe(jonas.clientWidth)
			await pressKeys('{ArrowDown}{Enter}')
			expect([...tagger.querySelectorAll('.chip')].map((chip) => chip.textContent)).toStrictEqual([
				'Jonas Berg',
			])
			expect(document.activeElement).toBe(input)
			expect([...requireValue(boxes.get(figure.id))]).toHaveLength(1)
		})

		it('counts the picks of a closed checkbox menu, keeps it open through each press, and returns the focus on Escape', async () => {
			await enterShowcaseRegion('Dropdowns')
			await page.viewport(390, 844)
			const figure = resolveSpecimen('Checkbox menu')
			figure.setAttribute('data-observed', '')
			await waitForPaint()
			const toggle = requireValue(figure.querySelector<HTMLElement>('[data-bs-toggle="dropdown"]'))
			const menu = requireValue(figure.querySelector<HTMLElement>('.dropdown-menu'))
			const badge = requireValue(toggle.querySelector('.badge'))
			const rows = [...menu.querySelectorAll('input')]
			expect((await readAccessibilityNode(toggle)).name).toBe('Statuses Any status')
			expect(readStyle(badge, 'visibility')).toBe('hidden')
			toggle.focus()
			await pressKeys('{Enter}')
			await waitForCondition('the menu shows', () => menu.classList.contains('show'))
			await waitForPaint()

			expect(menu.getBoundingClientRect().width).toBeCloseTo(
				toggle.getBoundingClientRect().width,
				0,
			)
			// A finger takes the whole row through its label, so each label holds 44 px.
			for (const label of menu.querySelectorAll('label'))
				expect(label.getBoundingClientRect().height).toBeGreaterThanOrEqual(44)
			await pressKeys('{Tab} {Tab} ')
			expect(rows.map((row) => row.checked)).toStrictEqual([true, true, false, false, false])
			expect(document.activeElement).toBe(rows[1])
			expect(menu.classList.contains('show')).toBe(true)
			await page.elementLocator(menu).getByText('Delayed', { exact: true }).click()
			expect(menu.classList.contains('show')).toBe(true)
			expect(badge.textContent).toBe('3')
			expect(readStyle(badge, 'visibility')).toBe('visible')
			expect(readPaintedContrast(badge)).toBeGreaterThan(4.5)
			expect((await readAccessibilityNode(toggle)).name).toBe(
				'Statuses Booked, In transit, Delayed',
			)
			await pressKeys('{Escape}')
			await waitForCondition('the menu hides', () => !menu.classList.contains('show'))
			expect(document.activeElement).toBe(toggle)

			await pressKeys('{Enter}')
			await waitForCondition('the menu shows again', () => menu.classList.contains('show'))
			const clear = page.elementLocator(menu).getByRole('button', { name: 'Clear', exact: true })
			await clear.click()
			expect(rows.some((row) => row.checked)).toBe(false)
			expect(document.activeElement).toBe(clear.element())
			expect(clear.element().getAttribute('aria-disabled')).toBe('true')
			await clear.click({ force: true })
			expect(words.get(figure.id)).toStrictEqual([
				'1 of 5 statuses picked.',
				'2 of 5 statuses picked.',
				'3 of 5 statuses picked.',
				'0 of 5 statuses picked.',
			])
			expect([...requireValue(boxes.get(figure.id))]).toHaveLength(1)
		}, 60_000)

		it('opens the carriers beside the mark in a note and writes the picked name into the sentence', async () => {
			await enterShowcaseRegion('Autocomplete')
			await page.viewport(390, 844)
			const figure = resolveSpecimen('Suggestions at the caret')
			figure.scrollIntoView({ behavior: 'instant', block: 'start' })
			figure.setAttribute('data-observed', '')
			await waitForPaint()
			const field = requireValue(figure.querySelector('textarea'))
			const frame = requireValue(figure.querySelector<HTMLElement>('[popover]'))
			field.focus()
			await pressKeys('Load at 08:00 with ')
			expect(frame.matches(':popover-open')).toBe(false)
			await pressKeys('@te')
			await waitForPaint()
			expect(frame.matches(':popover-open')).toBe(true)
			const [box, list] = [field, frame].map((node) => node.getBoundingClientRect())
			if (!box || !list) throw new Error('Missing box')
			expect(list.top).toBeGreaterThan(box.top)
			expect(list.top).toBeLessThan(box.bottom)
			expect(list.left).toBeGreaterThanOrEqual(box.left)
			expect(list.right).toBeLessThanOrEqual(box.right + 1)
			await waitForCondition(
				'the count is spoken',
				() => words.get(figure.id)?.at(-1) === '1 carrier',
				COMPONENT_WAIT,
			)
			await pressKeys('{ArrowDown}{Enter}')
			await pressKeys('only.')
			expect(field.value).toBe('Load at 08:00 with Tern Haulage only.')
			expect(document.activeElement).toBe(field)
			expect(figure.querySelector('[data-vn-autocomplete] > [style]')).toBeNull()
			expect([...requireValue(boxes.get(figure.id))]).toHaveLength(1)
		})

		it('renders avatar, color dot, and fault chips through the tag fields, corrects an unlisted name, and keeps every chip, button, and popup inside 390 px', async () => {
			await enterShowcaseRegion('Tags input')
			await page.viewport(390, 844)
			const figure = resolveSpecimen('Avatar, color, and fault chips')
			figure.setAttribute('data-observed', '')
			await waitForPaint()
			const scope = page.elementLocator(figure)
			const hosts = [...figure.querySelectorAll<HTMLElement>('[data-vn-tagger]')]
			const drivers = requireValue(hosts[0])
			const labels = requireValue(hosts[1])
			const driverInput = requireValue(drivers.querySelector<HTMLInputElement>('.tags-input'))
			const labelInput = requireValue(labels.querySelector<HTMLInputElement>('.tags-input'))
			const driverStatus = requireValue(drivers.nextElementSibling)
			expect(
				[...drivers.querySelectorAll('.chip')].map((chip) =>
					[...chip.children]
						.map((part) => part.textContent.trim())
						.filter(Boolean)
						.join(' '),
				),
			).toStrictEqual(['A Ana', 'Jona Unknown'])
			expect(drivers.querySelector('.chip svg')?.classList.contains('text-danger-emphasis')).toBe(
				true,
			)
			expect(labels.querySelector('.chip .status-dot-warning')).not.toBeNull()
			for (const chip of figure.querySelectorAll('.chip')) {
				expect(readPaintedContrast(chip)).toBeGreaterThan(4.5)
				expect(chip.className).toBe('chip')
			}
			for (const part of figure.querySelectorAll('.chip, .chip button')) {
				const box = part.getBoundingClientRect()
				expect([box.left >= 0, box.right <= 390]).toStrictEqual([true, true])
			}
			driverInput.focus()
			await pressKeys('Li')
			await scope.getByRole('button', { name: 'Jona, correct', exact: true }).click()
			expect([driverInput.value, document.activeElement === driverInput]).toStrictEqual([
				'Jona',
				true,
			])
			await scope.getByRole('button', { name: 'Remove Li', exact: true }).click()
			driverInput.focus()
			await pressKeys('s')
			await waitForPaint()
			expect(readSuggestionList(driverInput)).toMatchObject({
				open: true,
				inside: true,
				covers: false,
				options: ['Jonas'],
			})
			expect(readSuggestionList(driverInput).least).toBeGreaterThanOrEqual(44)
			expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(390)
			await pressKeys('{ArrowDown}{Enter}')
			expect(drivers.querySelector('.chip svg')).toBeNull()
			expect(
				[...drivers.querySelectorAll('.chip > span:last-of-type')].map((name) => name.textContent),
			).toStrictEqual(['Ana', 'Jonas'])
			expect(drivers.querySelectorAll('.chip .avatar')).toHaveLength(2)
			await pressKeys('{ArrowDown}')
			await waitForPaint()
			expect(readSuggestionList(driverInput)).toMatchObject({
				open: true,
				inside: true,
				covers: false,
				options: ['Mette'],
			})
			await pressKeys('{Enter}')
			expect(drivers.querySelectorAll('.chip .avatar')).toHaveLength(3)
			await scope.getByRole('button', { name: 'Remove Jonas', exact: true }).click()
			expect(document.activeElement?.getAttribute('aria-label')).toBe('Remove Mette')
			await pressKeys('{Backspace}')
			expect(document.activeElement).toBe(driverInput)
			await pressKeys('mette{Enter}')
			expect(
				[...drivers.querySelectorAll('.chip > span:last-of-type')].map((name) => name.textContent),
			).toStrictEqual(['Ana', 'Mette'])
			await pressKeys('ana{Enter}')
			await waitForCondition(
				'the duplicate refusal shows',
				() =>
					driverStatus.textContent === 'Ana is already added.' &&
					!driverStatus.classList.contains('visually-hidden'),
				COMPONENT_WAIT,
			)
			expect(driverInput.value).toBe('ana')

			labelInput.focus()
			await pressKeys('{ArrowDown}')
			await waitForPaint()
			expect(readSuggestionList(labelInput)).toMatchObject({
				open: true,
				inside: true,
				covers: false,
				options: ['Chilled', 'Priority'],
			})
			expect(readSuggestionList(labelInput).least).toBeGreaterThanOrEqual(44)
			await pressKeys('{Enter}')
			await waitForPaint()
			const chips = [...labels.querySelectorAll('.chip')]
			expect(chips.map((chip) => chip.textContent.trim())).toStrictEqual(['Fragile', 'Chilled'])
			expect(labels.querySelector('.chip .status-dot-info')).not.toBeNull()
			expect(chips.map((chip) => readPaintedContrast(chip) > 4.5)).toStrictEqual([true, true])
			for (const part of figure.querySelectorAll('.chip, .chip button')) {
				const box = part.getBoundingClientRect()
				expect([box.left >= 0, box.right <= 390]).toStrictEqual([true, true])
			}
			expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(390)
		})

		it('toggles a filter, names it in the applied row, and hands the focus on as each applied filter leaves', async () => {
			await enterShowcaseRegion('Tags input')
			await page.viewport(390, 844)
			const figure = resolveSpecimen('Filter chips')
			figure.setAttribute('data-observed', '')
			await waitForPaint()
			const scope = page.elementLocator(figure)
			const row = requireValue(figure.querySelector<HTMLElement>('[data-options-applied]'))
			const line = requireValue(figure.querySelector<HTMLElement>('[role="status"]'))
			const undo = requireValue(figure.querySelector<HTMLElement>('[data-options-undo]'))
			const inputs = [...figure.querySelectorAll<HTMLInputElement>('[data-options-filter]')]
			const applied = [...row.querySelectorAll('.chip')]
			expect(applied.map((chip) => chip.textContent.trim())).toStrictEqual([
				'Booked',
				'Harborline',
				'Tern Haulage',
			])
			const count = requireValue(figure.querySelector('[data-options-count]'))
			expect(count.textContent).toBe('3')
			expect(line.textContent).toBe('2 of 6 parcels match.')
			expect(readStyle(undo, 'visibility')).toBe('hidden')
			const delayed = requireValue(inputs.find((input) => input.value === 'Delayed'))
			const label = requireValue(delayed.labels?.[0])
			const rest = readStyle(label, 'background-color')
			delayed.focus()
			await pressKeys(' ')
			expect(delayed.checked).toBe(true)
			await waitForCondition(
				'the pressed tint settles',
				() => readStyle(label, 'background-color') !== rest,
				COMPONENT_WAIT,
			)
			expect(readPaintedContrast(label)).toBeGreaterThan(4.5)
			expect(document.activeElement).toBe(delayed)
			await scope.getByRole('button', { name: 'Remove Booked', exact: true }).click()
			expect(document.activeElement?.getAttribute('aria-label')).toBe('Remove Delayed')
			expect(inputs.map((input) => input.checked)).toStrictEqual([false, true, true, true])
			await scope.getByRole('button', { name: 'Remove Tern Haulage', exact: true }).click()
			expect(document.activeElement?.getAttribute('aria-label')).toBe('Remove Harborline')
			await pressKeys('{Enter}{Enter}')
			expect(document.activeElement).toBe(delayed)
			expect(row.textContent.trim()).toBe('No filters')
			expect(count.textContent).toBe('0')
			await scope.getByRole('button', { name: 'Undo', exact: true }).click()
			expect(inputs.map((input) => input.checked)).toStrictEqual([false, true, false, false])
			const clear = scope.getByRole('button', { name: 'Clear', exact: true })
			expect(document.activeElement).toBe(clear.element())
			await clear.click()
			expect(document.activeElement).toBe(clear.element())
			expect(clear.element().getAttribute('aria-disabled')).toBe('true')
			expect(words.get(figure.id)).toStrictEqual([
				'3 of 6 parcels match.',
				'Removed. 1 of 6 parcels match.',
				'Removed. 0 of 6 parcels match.',
				'Removed. 2 of 6 parcels match.',
				'Removed. 6 of 6 parcels match.',
				'Restored. 2 of 6 parcels match.',
				'Cleared. 6 of 6 parcels match.',
			])
			expect([...requireValue(boxes.get(figure.id))]).toHaveLength(1)
		})

		it('stands the glyph inside a select clear of its text, and leaves each press to the select', async () => {
			await enterShowcaseRegion('Select')
			await page.viewport(390, 844)
			const figure = resolveSpecimen('Select with an icon')
			figure.scrollIntoView({ behavior: 'instant', block: 'center' })
			figure.setAttribute('data-observed', '')
			await waitForPaint()
			const selects = [...figure.querySelectorAll('select')]
			expect(selects.map((select) => select.disabled)).toStrictEqual([false, true])
			for (const select of selects) {
				const glyph = requireValue(select.parentElement?.querySelector('svg'))
				const [box, mark] = [select, glyph].map((node) => node.getBoundingClientRect())
				if (!box || !mark) throw new Error('Missing box')
				expect(mark.left).toBeGreaterThan(box.left)
				expect(mark.right).toBeLessThan(
					box.left + Number.parseFloat(readStyle(select, 'padding-inline-start')),
				)
				expect((mark.top + mark.bottom) / 2).toBeCloseTo((box.top + box.bottom) / 2, 0)
				expect(
					document.elementFromPoint((mark.left + mark.right) / 2, (mark.top + mark.bottom) / 2),
				).toBe(select)
			}
			const [select] = selects
			if (!select) throw new Error('Missing select')
			expect((await readAccessibilityNode(select)).name).toBe('Carrier')
			select.focus()
			select.value = 'Skagen Cargo'
			figure.setAttribute('data-observed', 'changed')
			await waitForPaint()
			expect(document.activeElement).toBe(select)
			expect(readStyle(select, 'box-shadow')).not.toBe('none')
			expect([...requireValue(boxes.get(figure.id))]).toHaveLength(1)
		})
	})

	describe('suggestion fields at 390 px', { timeout: 60_000 }, () => {
		beforeEach(async () => {
			await page.viewport(1280, 844)
			await buildShowcase()
		})

		afterEach(async () => {
			await resetShowcase(VIEWPORT)
		})

		it.each(
			FIELDS.flatMap(([section, fields]) =>
				[844, 420].map((height) => [section, height, fields] as const),
			),
		)(
			'opens every list of %s inside the view and clear of its field at 390 by %i, with rows of 44 px',
			async (section, height, fields) => {
				await enterShowcaseRegion(section)
				await page.viewport(390, height)
				await waitForPaint()
				for (const [id, text] of fields) {
					const field = requireValue(document.querySelector<HTMLElement>(id))
					field.scrollIntoView({ behavior: 'instant', block: 'center' })
					await page.elementLocator(field).click()
					await pressKeys(text)
					await waitForCondition(
						`the list of ${id} opens`,
						() => readSuggestionList(field).open,
						COMPONENT_WAIT,
					)
					await waitForPaint()
					const { inside, covers, least } = readSuggestionList(field)
					expect([id, inside, covers, least >= 44]).toStrictEqual([id, true, false, true])
					expect([id, document.documentElement.scrollWidth]).toStrictEqual([id, 390])
					await pressKeys('{Escape}')
					expect(readSuggestionList(field).open).toBe(false)
					field.blur()
				}
			},
		)

		it('finds a port by its letters without accents and by a keyword, and speaks the count in ports', async () => {
			await enterShowcaseRegion('Suggestion lists')
			await page.viewport(390, 844)
			const figure = resolveSpecimen('Matching')
			const field = requireValue(figure.querySelector('input'))
			const status = requireValue(figure.querySelector('output'))
			await page.elementLocator(field).click()
			expect(readSuggestionList(field).options).toHaveLength(24)
			expect(status.textContent).toBe('')
			await pressKeys('gd')
			expect(readSuggestionList(field).options).toStrictEqual(['Gdańsk', 'Gdynia'])
			await waitForCondition(
				'the count is spoken',
				() => status.textContent === '2 ports',
				COMPONENT_WAIT,
			)
			expect(
				figure.querySelectorAll('.card-body :is([aria-live], [role="status"], output)'),
			).toHaveLength(1)
			field.select()
			await pressKeys('gothenburg')
			expect(readSuggestionList(field).options).toStrictEqual(['Göteborg'])
			await waitForCondition(
				'the count is spoken for one port',
				() => status.textContent === '1 port',
				COMPONENT_WAIT,
			)
			await page.elementLocator(field).click()
			await pressKeys('{ArrowDown}{Enter}')
			expect(field.value).toBe('Göteborg')
			expect(readSuggestionList(field).open).toBe(false)
		})

		it('keeps a disabled berth in the list with its reason, passes it by, and says that it is not available', async () => {
			await enterShowcaseRegion('Suggestion lists')
			await page.viewport(390, 844)
			const figure = resolveSpecimen('Disabled option')
			const field = requireValue(figure.querySelector('input'))
			const barred = requireValue(figure.querySelector<HTMLElement>('[aria-disabled="true"]'))
			await page.elementLocator(field).click()
			expect(readSuggestionList(field).options).toHaveLength(4)
			expect(barred.innerText.replace(/\s+/gu, ' ').trim()).toBe('South quay 1 Under repair')
			await page.elementLocator(barred).click({ force: true })
			expect([field.value, readSuggestionList(field).open]).toStrictEqual(['', true])
			await pressKeys('{ArrowDown}{ArrowDown}{ArrowDown}')
			expect(figure.querySelector('[aria-selected="true"]')?.textContent).toBe('South quay 2')
			await pressKeys('south quay 1')
			await waitForCondition(
				'the barred berth is spoken',
				() => figure.querySelector('output')?.textContent === '1 berth, not available',
				COMPONENT_WAIT,
			)
		})

		it('stops the short list at 160 px and the tall list at 384 px, and scrolls both', async () => {
			await enterShowcaseRegion('Suggestion lists')
			const figure = resolveSpecimen('Short and tall lists')
			const heights = new Map([
				['suggestion-lists-vessel', 160],
				['suggestion-lists-anchorage', 384],
			])
			for (const field of figure.querySelectorAll('input')) {
				field.scrollIntoView({ behavior: 'instant', block: 'start' })
				await page.elementLocator(field).click()
				await waitForPaint()
				const frame = requireValue(field.parentElement?.querySelector<HTMLElement>('[popover]'))
				expect([field.id, frame.getBoundingClientRect().height]).toStrictEqual([
					field.id,
					heights.get(field.id),
				])
				expect(frame.scrollHeight).toBeGreaterThan(frame.clientHeight)
				await pressKeys('{Escape}')
			}
		})

		it('names one field for each task and links the page that shows it', async () => {
			await enterShowcaseRegion('Suggestion lists')
			const rows = [...resolveSpecimen('Fields by task').querySelectorAll('tbody tr')]
			expect(
				rows.map((row) => [
					row.querySelector('th')?.textContent,
					row.querySelector('a')?.getAttribute('href'),
				]),
			).toStrictEqual([
				['Few options', '#select'],
				['One listed answer', '#combobox'],
				['Free text with help', '#autocomplete'],
				['Answers from a server', '#autocomplete'],
				['Several answers', '#tags-input'],
			])
		})

		it('hides the placeholder of the recipients field beside its chip, and shows the whole of it at the inset of a stock field after the chip goes', async () => {
			await enterShowcaseRegion('Tags input')
			await page.viewport(390, 844)
			await waitForPaint()
			const field = requireValue(
				resolveSpecimen('Several recipients').querySelector<HTMLInputElement>('.tags-input'),
			)
			const frame = requireValue(field.parentElement)
			expect(frame.querySelectorAll('[data-vn-tokens] > *')).toHaveLength(1)
			expect(field.placeholder).not.toBe('')
			expect(readStyle(field, 'opacity', '::placeholder')).toBe('0')
			await page
				.elementLocator(frame)
				.getByRole('button', { name: 'Remove Harbor desk', exact: true })
				.click()
			expect(frame.querySelectorAll('[data-vn-tokens] > *')).toHaveLength(0)
			expect(readStyle(field, 'opacity', '::placeholder')).toBe('1')
			expect(field.getBoundingClientRect().left - frame.getBoundingClientRect().left).toBe(
				Number.parseFloat(readStyle(frame, 'border-left-width')) +
					Number.parseFloat(readStyle(frame, 'padding-left')),
			)
			const pen = requireValue(document.createElement('canvas').getContext('2d'))
			pen.font = readStyle(field, 'font')
			expect(pen.measureText(field.placeholder).width).toBeLessThanOrEqual(field.clientWidth)
		})

		it('writes a picked port into the free text field and leaves any other text as typed', async () => {
			await enterShowcaseRegion('Autocomplete')
			await page.viewport(390, 844)
			const figure = resolveSpecimen('Free text')
			const field = requireValue(figure.querySelector('input'))
			await page.elementLocator(field).click()
			expect(readSuggestionList(field).open).toBe(false)
			await pressKeys('riga{ArrowDown}{Enter}')
			expect(field.value).toBe('Rīga')
			field.select()
			await pressKeys('Port Arthur')
			expect(readSuggestionList(field).open).toBe(false)
			await pressKeys('{Enter}{Tab}')
			expect(field.value).toBe('Port Arthur')
			expect(field.validity.valid).toBe(true)
			expect(figure.querySelector('figcaption a[href="#combobox"]')).not.toBeNull()
		})

		it('opens every terminal on a press, takes one on the next press, and closes on Escape', async () => {
			await enterShowcaseRegion('Autocomplete')
			await page.viewport(390, 844)
			const figure = resolveSpecimen('List on a press')
			const field = requireValue(figure.querySelector('input'))
			expect(readSuggestionList(field).open).toBe(false)
			await page.elementLocator(field).click()
			expect(readSuggestionList(field).options).toHaveLength(5)
			await pressKeys('{Escape}')
			expect(readSuggestionList(field).open).toBe(false)
			await page.elementLocator(field).click()
			await page.elementLocator(figure).getByRole('option', { name: 'Reefer', exact: true }).click()
			expect([field.value, document.activeElement]).toStrictEqual(['Reefer', field])
			await page.elementLocator(field).click()
			expect(readSuggestionList(field).options).toStrictEqual(['Reefer'])
		})

		it('opens the list of an input group at the width of the whole group', async () => {
			await enterShowcaseRegion('Autocomplete')
			await page.viewport(390, 844)
			const figure = resolveSpecimen('Field in an input group')
			const field = requireValue(figure.querySelector('input'))
			const group = requireValue(figure.querySelector('.input-group'))
			await page.elementLocator(field).click()
			await pressKeys('d')
			await waitForPaint()
			const frame = requireValue(figure.querySelector('[popover]'))
			expect(frame.getBoundingClientRect().width).toBeCloseTo(
				group.getBoundingClientRect().width,
				0,
			)
			expect(readSuggestionList(field).options).toStrictEqual(['dispatch', 'drivers'])
			await pressKeys('{ArrowDown}{Enter}')
			expect(field.value).toBe('dispatch')
		})

		it('moves the last three picks to the recent group, newest first, and returns the oldest to its place', async () => {
			await enterShowcaseRegion('Autocomplete')
			await page.viewport(390, 844)
			const figure = resolveSpecimen('Recent picks')
			const field = requireValue(figure.querySelector('input'))
			const recent = requireValue(figure.querySelector<HTMLElement>('[data-options-recent]'))
			const names = [
				'Alder Timber',
				'Brightwater Foods',
				'Cobalt Paints',
				'Fjord Textiles',
				'Lumen Glass',
				'Marsh Ceramics',
			]
			await page.elementLocator(field).click()
			expect(readSuggestionList(field).options).toStrictEqual(names)
			expect(recent.checkVisibility()).toBe(false)
			for (const name of ['Lumen', 'Cobalt', 'Lumen', 'Marsh', 'Alder']) {
				await pressKeys(`${name}{ArrowDown}{Enter}`)
				expect(readSuggestionList(field).open).toBe(false)
				field.select()
			}
			const clear = page.elementLocator(figure).getByRole('button', { name: 'Clear customer' })
			await clear.click()
			expect([field.value, document.activeElement]).toStrictEqual(['', field])
			await page.elementLocator(field).click()
			expect(recent.checkVisibility()).toBe(true)
			expect(readSuggestionList(field).options).toStrictEqual([
				'Alder Timber',
				'Marsh Ceramics',
				'Lumen Glass',
				'Brightwater Foods',
				'Cobalt Paints',
				'Fjord Textiles',
			])
		})

		it('draws the options of the datalist its input names and writes the picked value', async () => {
			await enterShowcaseRegion('Autocomplete')
			await page.viewport(390, 844)
			const figure = resolveSpecimen('Borrowed datalist')
			const field = requireValue(figure.querySelector('input'))
			await page.elementLocator(field).click()
			await pressKeys('ri')
			expect(readSuggestionList(field).open).toBe(true)
			const riga = page.elementLocator(figure).getByRole('option', { name: /^Rīga/u })
			expect(riga.element().textContent).toContain('Latvia')
			await riga.click()
			expect(field.value).toBe('Rīga')
		})

		it('refuses text that names no port under the field without a button, and ends the refusal on Escape', async () => {
			await enterShowcaseRegion('Combobox')
			await page.viewport(390, 844)
			const figure = resolveSpecimen('Searchable select')
			const field = requireValue(
				figure.querySelector<HTMLInputElement>('[data-vn-combobox] > input'),
			)
			const select = requireValue(figure.querySelector('select'))
			const refusal = requireValue(figure.querySelector<HTMLElement>('.invalid-feedback'))
			expect(refusal.checkVisibility()).toBe(false)
			await page.elementLocator(field).click()
			expect(readSuggestionList(field).options).toHaveLength(17)
			await pressKeys('gdy')
			expect(readSuggestionList(field).options).toStrictEqual(['Gdynia'])
			await pressKeys('{Enter}')
			expect([field.value, select.value]).toStrictEqual(['Gdynia', 'gdynia'])
			field.select()
			await pressKeys('Atlantis')
			expect(readSuggestionList(field).rows).toStrictEqual(['No matching ports'])
			await pressKeys('{Tab}')
			expect(readSuggestionList(field).open).toBe(false)
			expect(refusal.checkVisibility()).toBe(true)
			expect(refusal.innerText).toBe('Choose a port from the list.')
			expect(refusal.getBoundingClientRect().top).toBeGreaterThanOrEqual(
				field.getBoundingClientRect().bottom,
			)
			expect([field.value, select.value, select.validationMessage]).toStrictEqual([
				'Atlantis',
				'gdynia',
				'Choose a port from the list.',
			])
			expect(field.getAttribute('aria-describedby')).toBe(refusal.id)
			expect(figure.querySelectorAll('.card-body button')).toHaveLength(0)
			field.focus()
			await pressKeys('{Escape}')
			expect([field.value, refusal.checkVisibility()]).toStrictEqual(['Gdynia', false])
		})

		it.each([
			{ door: 'a press', open: (field: Element) => page.elementLocator(field).click() },
			{ door: 'ArrowDown', open: () => pressKeys('{ArrowDown}') },
		])(
			'asks a source for the blank field on $door after its text was cleared, and never shows the ports of that text',
			async ({ open }) => {
				await enterShowcaseRegion('Combobox')
				await page.viewport(390, 844)
				const figure = resolveSpecimen('Searchable select')
				const host = requireValue(figure.querySelector('[data-vn-combobox]'))
				const field = requireValue(host.querySelector<HTMLInputElement>(':scope > input'))
				const options = [...requireValue(host.querySelector('select')).options]
				// The case stands in for the source of the field: it answers with the ports that hold the text.
				host.setAttribute('data-vn-filter', 'none')
				const asked: string[] = []
				host.addEventListener(VENEER_COMBOBOX_EVENTS.query, () => {
					asked.push(field.value)
					for (const option of options)
						option.hidden = !option.label.toLowerCase().includes(field.value)
					host.setAttribute('aria-busy', 'false')
				})
				await page.elementLocator(field).click()
				await pressKeys('gdy')
				await waitForCondition(
					'the source answers the typed text',
					() => readSuggestionList(field).options.join() === 'Gdynia',
					COMPONENT_WAIT,
				)
				host.setAttribute('data-vn-debounce', '60000')
				await pressKeys('{Backspace}{Backspace}{Backspace}{Escape}')
				expect([field.value, asked.at(-1), readSuggestionList(field).open]).toStrictEqual([
					'',
					'gdy',
					false,
				])
				host.setAttribute('data-vn-debounce', '200')
				await open(field)
				expect(readSuggestionList(field).options).toStrictEqual([])
				await waitForCondition(
					'the source answers the blank field',
					() => readSuggestionList(field).options.length === options.length,
					COMPONENT_WAIT,
				)
				expect([asked.at(-1), field.hasAttribute('aria-activedescendant')]).toStrictEqual([
					'',
					false,
				])
			},
		)

		it('hides a group that holds no match and commits an option of the other group', async () => {
			await enterShowcaseRegion('Combobox')
			await page.viewport(390, 844)
			const figure = resolveSpecimen('Grouped options')
			const field = requireValue(
				figure.querySelector<HTMLInputElement>('[data-vn-combobox] > input'),
			)
			await page.elementLocator(field).click()
			const groups = [...figure.querySelectorAll('[role="group"]')]
			expect(groups.map((group) => group.checkVisibility())).toStrictEqual([true, true])
			await pressKeys('goods')
			expect(groups.map((group) => group.checkVisibility())).toStrictEqual([false, true])
			expect(readSuggestionList(field).options).toStrictEqual(['Chilled goods', 'Hazardous goods'])
			await pressKeys('{ArrowDown}{Enter}')
			expect(field.value).toBe('Hazardous goods')
			expect(requireValue(figure.querySelector('select')).value).toBe('hazardous')
		})

		it('refuses an empty required field on Book, returns the focus to it, and books a listed terminal', async () => {
			await enterShowcaseRegion('Combobox')
			await page.viewport(390, 844)
			const figure = resolveSpecimen('Required field')
			const field = requireValue(
				figure.querySelector<HTMLInputElement>('[data-vn-combobox] > input'),
			)
			const refusal = requireValue(figure.querySelector<HTMLElement>('.invalid-feedback'))
			const state = requireValue(figure.querySelector<HTMLElement>('[data-options-state]'))
			const book = page.elementLocator(figure).getByRole('button', { name: 'Book', exact: true })
			const form = requireValue(figure.querySelector('form'))
			expect([state.innerText, refusal.checkVisibility()]).toStrictEqual(['Not booked.', false])
			await book.click()
			expect([
				state.innerText,
				refusal.checkVisibility(),
				refusal.textContent,
				form.classList.contains('was-validated'),
				field.getAttribute('aria-invalid'),
				document.activeElement === field,
			]).toStrictEqual([
				'Not booked.',
				true,
				'Choose a terminal from the list.',
				false,
				'true',
				true,
			])
			await pressKeys('zz')
			await book.click()
			expect([state.innerText, field.value]).toStrictEqual(['Not booked.', 'zz'])
			expect([refusal.checkVisibility(), refusal.textContent]).toStrictEqual([
				true,
				'Choose a terminal from the list.',
			])
			field.select()
			await pressKeys('ree{Enter}')
			await book.click()
			expect([state.innerText, refusal.checkVisibility()]).toStrictEqual([
				'Booked to Reefer.',
				false,
			])
		})

		it.each([844, 420])(
			'keeps the list of a field in a modal in the view at 390 by %i, closes it before the modal on Escape, and saves a listed berth',
			async (height) => {
				await enterShowcaseRegion('Combobox')
				await page.viewport(390, height)
				const figure = resolveSpecimen('Field in a modal')
				const field = requireValue(
					figure.querySelector<HTMLInputElement>('[data-vn-combobox] > input'),
				)
				const modal = requireValue(figure.querySelector<HTMLElement>('.modal'))
				const state = requireValue(figure.querySelector<HTMLElement>('[data-options-state]'))
				const assign = page
					.elementLocator(figure)
					.getByRole('button', { name: 'Assign', exact: true })
				await assign.click()
				await waitForCondition('the modal shows', () => modal.contains(document.activeElement))
				await waitForAnimations(modal)
				await page.elementLocator(field).click()
				await waitForPaint()
				const { open, inside, covers, least } = readSuggestionList(field)
				expect([open, inside, covers, least >= 44]).toStrictEqual([true, true, false, true])
				await pressKeys('{Escape}')
				expect([readSuggestionList(field).open, modal.classList.contains('show')]).toStrictEqual([
					false,
					true,
				])
				await page.elementLocator(modal).getByRole('button', { name: 'Save', exact: true }).click()
				expect([
					modal.querySelector('.invalid-feedback')?.checkVisibility(),
					modal.querySelector('.invalid-feedback')?.textContent,
					modal.querySelector('form')?.classList.contains('was-validated'),
					document.activeElement === field,
				]).toStrictEqual([true, 'Choose a berth from the list.', false, true])
				expect(state.innerText).toBe('No berth assigned.')
				await pressKeys('west{Enter}')
				await page.elementLocator(modal).getByRole('button', { name: 'Save', exact: true }).click()
				await waitForCondition(
					'the modal hides and hands the focus back',
					() => !modal.checkVisibility() && document.activeElement === assign.element(),
					COMPONENT_WAIT,
				)
				expect(state.innerText).toBe('Assigned to West pier 1.')
			},
		)

		it('adds the typed name through the last row, chooses it, and takes it out again on Undo', async () => {
			await enterShowcaseRegion('Combobox')
			await page.viewport(390, 844)
			const figure = resolveSpecimen('Row that creates a record')
			const field = requireValue(
				figure.querySelector<HTMLInputElement>('[data-vn-combobox] > input'),
			)
			const select = requireValue(figure.querySelector('select'))
			const state = requireValue(figure.querySelector<HTMLElement>('[data-options-state]'))
			const undo = requireValue(figure.querySelector<HTMLElement>('[data-options-undo]'))
			const add = page
				.elementLocator(figure)
				.getByRole('option', { name: 'Add this name', exact: true })
			await page.elementLocator(field).click()
			await add.click()
			expect([state.innerText, readSuggestionList(field).open]).toStrictEqual([
				'Type a name first.',
				false,
			])
			await pressKeys('cobalt paints')
			await add.click()
			expect(state.innerText).toBe('Cobalt Paints is on the list.')
			field.select()
			await pressKeys('Lumen Glass')
			expect(readSuggestionList(field).options).toStrictEqual(['Add this name'])
			await pressKeys('{Enter}')
			expect([field.value, select.value, state.innerText]).toStrictEqual([
				'Lumen Glass',
				'Lumen Glass',
				'Lumen Glass added.',
			])
			await page.elementLocator(field).click()
			expect(readSuggestionList(field).options.slice(-2)).toStrictEqual([
				'Lumen Glass',
				'Add this name',
			])
			await pressKeys('{Escape}')
			await page.elementLocator(undo).click()
			expect([field.value, select.value, select.length, state.innerText]).toStrictEqual([
				'',
				'',
				6,
				'Lumen Glass taken out.',
			])
			expect([document.activeElement, readStyle(undo, 'visibility')]).toStrictEqual([
				field,
				'hidden',
			])
		})

		it('keeps an unlisted status out of the strict tag field and tells why', async () => {
			await enterShowcaseRegion('Tags input')
			await page.viewport(390, 844)
			await waitForPaint()
			const figure = resolveSpecimen('Listed values only')
			const host = requireValue(figure.querySelector<HTMLElement>('[data-vn-tagger]'))
			const input = requireValue(host.querySelector<HTMLInputElement>('.tags-input'))
			const select = requireValue(host.querySelector<HTMLSelectElement>('select'))
			const status = requireValue(figure.querySelector<HTMLElement>('[data-vn-status]'))
			await page.elementLocator(input).click()
			await pressKeys('Cancelled{Enter}')
			expect(host.querySelectorAll('[data-vn-tokens] > li')).toHaveLength(0)
			expect([input.value, select.selectedOptions.length]).toStrictEqual(['Cancelled', 0])
			await waitForCondition(
				'the unlisted status refusal shows',
				() =>
					status.textContent === 'Cancelled is not in the list.' &&
					!status.classList.contains('visually-hidden'),
				COMPONENT_WAIT,
			)
			expect(status.checkVisibility()).toBe(true)
			input.select()
			await pressKeys('Delayed{Enter}')
			expect(
				[...host.querySelectorAll('[data-vn-tokens] > li')].map((chip) => chip.textContent),
			).toStrictEqual(['Delayed'])
			expect([...select.selectedOptions].map((option) => option.value)).toStrictEqual(['delayed'])
			expect(host.querySelector<HTMLElement>('[data-vn-value="delayed"]')?.hidden).toBe(true)
		})

		it('searches carriers from a source after two letters, keeps chosen chips through empty and failed answers, and retries', async () => {
			await enterShowcaseRegion('Tags input')
			await page.viewport(390, 844)
			await waitForPaint()
			const figure = resolveSpecimen('Carriers from a source')
			const host = requireValue(figure.querySelector<HTMLElement>('[data-vn-tagger]'))
			const input = requireValue(host.querySelector<HTMLInputElement>('.tags-input'))
			const select = requireValue(host.querySelector<HTMLSelectElement>('select'))
			const shortRow = requireValue(host.querySelector<HTMLElement>('[data-vn-short]'))
			const slowRow = requireValue(host.querySelector<HTMLElement>('[data-vn-slow]'))
			const emptyRow = requireValue(host.querySelector<HTMLElement>('[data-vn-empty]'))
			const failedRow = requireValue(host.querySelector<HTMLElement>('[data-vn-failed]'))
			const retry = requireValue(host.querySelector<HTMLButtonElement>('[data-options-retry]'))
			expect(retry.textContent.trim()).toBe('Retry')

			await page.elementLocator(input).click()
			await pressKeys('h')
			expect(shortRow.checkVisibility()).toBe(true)
			await pressKeys('a')
			await waitForCondition('the slow row shows', () => slowRow.checkVisibility(), COMPONENT_WAIT)
			await waitForCondition(
				'the matching carriers arrive',
				() =>
					readSuggestionList(input).options.join() === 'Harborline,Hanseatic Cargo,Tern Haulage',
				COMPONENT_WAIT,
			)
			const { inside, covers, least } = readSuggestionList(input)
			expect([inside, covers, least >= 44, document.documentElement.scrollWidth <= 390]).toEqual([
				true,
				false,
				true,
				true,
			])
			await page
				.elementLocator(figure)
				.getByRole('option', { name: 'Harborline', exact: true })
				.click()
			expect(
				[...host.querySelectorAll('[data-vn-tokens] > li')].map((chip) => chip.textContent),
			).toStrictEqual(['Harborline'])
			expect([...select.selectedOptions].map((option) => option.value)).toStrictEqual(['HARB'])
			expect([readSuggestionList(input).open, document.activeElement === input]).toStrictEqual([
				false,
				true,
			])

			await pressKeys('ha')
			await waitForCondition(
				'the second search conceals Harborline on arrival',
				() => readSuggestionList(input).options.join() === 'Hanseatic Cargo,Tern Haulage',
				COMPONENT_WAIT,
			)
			input.select()
			await pressKeys('zz')
			await waitForCondition(
				'the empty row shows',
				() => emptyRow.checkVisibility(),
				COMPONENT_WAIT,
			)
			expect([...select.selectedOptions].map((option) => option.value)).toStrictEqual(['HARB'])

			input.select()
			await pressKeys('sk')
			await waitForCondition(
				'the carrier search starts',
				() => host.getAttribute('aria-busy') === 'true',
				COMPONENT_WAIT,
			)
			await waitForCondition(
				'the query dispatches so fail can mark it',
				() =>
					requireValue(
						new VeneerRegistry(document).component(createVeneerTaggerPlugin(), host),
					).choices?.fail() === true,
				COMPONENT_WAIT,
			)
			expect(failedRow.checkVisibility()).toBe(true)
			expect([...select.selectedOptions].map((option) => option.value)).toStrictEqual(['HARB'])
			await page.elementLocator(retry).click()
			await waitForCondition(
				'retry fetches Skagen Cargo',
				() => readSuggestionList(input).options.join() === 'Skagen Cargo',
				COMPONENT_WAIT,
			)
		})
	})

	it.each(['suggestion-lists', 'autocomplete', 'combobox'])(
		'returns every specimen of %s to its authored markup on destroy',
		async (id) => {
			const root = render(requireValue(FRAGMENTS[id]))
			try {
				const host = requireValue(root.querySelector<HTMLElement>('[data-options]'))
				const authored = root.innerHTML
				const options = new Options(host)
				expect(root.innerHTML).not.toBe(authored)
				expect(host.querySelectorAll(':popover-open')).toHaveLength(0)
				for (const field of host.querySelectorAll<HTMLInputElement>('[data-options-nouns] input')) {
					field.focus()
					await pressKeys('a{ArrowDown}{Enter}')
				}
				options.destroy()
				expect(root.innerHTML).toBe(authored)
				expect(
					[...host.querySelectorAll('input, textarea, select')].map((field) =>
						'value' in field ? field.value : undefined,
					),
				).toStrictEqual([...host.querySelectorAll('input, textarea, select')].map(() => ''))
			} finally {
				root.remove()
			}
		},
	)

	it('names no group with the dropdown header of Bootstrap outside its own reference, and gives each header there the secondary ink', () => {
		const headers = Object.entries({ ...FRAGMENTS, ...PAGE_FRAGMENTS }).flatMap(([id, markup]) => {
			const root = document.createElement('div')
			root.innerHTML = markup
			return Array.from(root.querySelectorAll('.dropdown-header'), (header) => ({
				id,
				quiet: header.classList.contains('text-body-secondary'),
			}))
		})
		expect(headers).toStrictEqual([
			{ id: 'dropdowns', quiet: true },
			{ id: 'dropdowns', quiet: true },
			{ id: 'dropdowns', quiet: true },
		])
	})

	it('turns correction off on the text input of every list field in every section and page', () => {
		const counts = Object.entries({ ...FRAGMENTS, ...PAGE_FRAGMENTS }).flatMap(([id, markup]) => {
			const root = document.createElement('div')
			root.innerHTML = markup
			return Array.from(
				root.querySelectorAll(
					':is([data-vn-autocomplete], [data-vn-combobox], [data-vn-palette], [data-vn-tagger]) input:is([type="text"], :not([type])), input[type="text"][list], .tags-input[enterkeyhint="done"]',
				),
				(field) => ({ id, correction: field.getAttribute('autocorrect') }),
			)
		})
		// One field of each engine, in a section and in a page, keeps the census from passing empty.
		expect(counts.map(({ id }) => id)).toEqual(
			expect.arrayContaining([
				'autocomplete',
				'combobox',
				'command-palette',
				'environments',
				'mail',
				'search-bar',
				'tags-input',
			]),
		)
		expect(counts.filter(({ correction }) => correction !== 'off')).toStrictEqual([])
	})

	it('writes one attribute set on every suggestion input, with a search key on a remote one, and autocomplete alone on a text area', () => {
		for (const id of ['suggestion-lists', 'autocomplete', 'combobox']) {
			const root = document.createElement('div')
			root.innerHTML = requireValue(FRAGMENTS[id])
			const fields = [
				...root.querySelectorAll(
					'[data-vn-autocomplete] :is(input, textarea), [data-vn-combobox] > input',
				),
			]
			expect(fields.length).toBeGreaterThan(5)
			for (const field of fields)
				expect([
					field.id,
					...['autocomplete', 'autocapitalize', 'autocorrect', 'spellcheck', 'enterkeyhint'].map(
						(name) => field.getAttribute(name),
					),
				]).toStrictEqual(
					field.localName === 'textarea'
						? [field.id, 'off', null, null, null, null]
						: [
								field.id,
								'off',
								'none',
								'off',
								'false',
								field.closest('[data-vn-filter="none"]') ? 'search' : 'done',
							],
				)
			// A phone shows no arrow keys, so no instruction names one.
			for (const line of root.querySelectorAll('.form-text, figcaption'))
				expect(line.textContent).not.toMatch(/\barrow|\btab\b|\bctrl\b/iu)
		}
	})

	it('names every attribute of the names table and every method and event of both engines', () => {
		const root = document.createElement('div')
		root.innerHTML = ['suggestion-lists', 'autocomplete', 'combobox']
			.map((id) => requireValue(FRAGMENTS[id]))
			.join('')
		const terms = [...root.querySelectorAll('dl.row > dt')].flatMap((term) =>
			term.textContent.trim().split(/,\s*/u),
		)
		const { listbox, autocomplete, combobox } = ATTRIBUTE_NAMES.veneer
		const methods = [VeneerAutocomplete, VeneerCombobox].flatMap(({ prototype }) =>
			Object.entries(Object.getOwnPropertyDescriptors(prototype))
				.filter(([name, { value }]) => name !== 'constructor' && typeof value === 'function')
				.map(([name]) => name),
		)
		expect(methods).toContain('clear')
		expect(
			[
				...[listbox, autocomplete, combobox].flatMap((names) => Object.values(names)),
				...Object.values(VENEER_AUTOCOMPLETE_EVENTS),
				...Object.values(VENEER_COMBOBOX_EVENTS),
			].filter((name) => !terms.includes(name)),
		).toStrictEqual([])
		expect(
			methods.filter((name) => !terms.some((term) => term.startsWith(`${name}(`))),
		).toStrictEqual([])
	})

	it.each(['suggestion-lists', 'combobox', 'tags-input', 'select', 'autocomplete'])(
		'draws every element of %s, its templates included, from the class registry with no style attribute',
		(id) => {
			const registry = new Set(collectNames(CLASS_NAMES))
			const host = document.createElement('div')
			host.innerHTML = requireValue(FRAGMENTS[id])
			for (const template of host.querySelectorAll('template')) host.append(template.content)
			expect([...readClasses(host)].filter((name) => !registry.has(name))).toStrictEqual([])
			expect(host.querySelectorAll('[style]')).toHaveLength(0)
			expect(host.querySelectorAll('figcaption code:not(.text-body-secondary)')).toHaveLength(0)
		},
	)

	it('starts over a host that holds no specimen and stops answering after destroy', async () => {
		const empty = new Options(document.createElement('div'))
		expect(empty.destroyed).toBe(false)
		empty.destroy()
		empty.destroy()
		expect(empty.destroyed).toBe(true)
		const root = render(requireValue(FRAGMENTS['tags-input']))
		try {
			const host = requireValue(root.querySelector<HTMLElement>('[data-options]'))
			const options = new Options(host)
			expect(options.element).toBe(host)
			const [input] = host.querySelectorAll<HTMLInputElement>('[data-options-filter]')
			const row = requireValue(host.querySelector('[data-options-applied]'))
			requireValue(input).click()
			expect(row.querySelectorAll('.chip')).toHaveLength(2)
			options.destroy()
			expect(row.querySelectorAll('.chip')).toHaveLength(3)
			requireValue(input).click()
			expect(row.querySelectorAll('.chip')).toHaveLength(3)
		} finally {
			root.remove()
		}
	})

	it('restores aria-busy on destroy after a settled carrier query and omits hand-written aria-busy from playground code', async () => {
		const root = render(requireValue(FRAGMENTS['tags-input']))
		const host = requireValue(root.querySelector<HTMLElement>('[data-options]'))
		const carriers = requireValue(host.querySelector<HTMLElement>('[data-options-carriers]'))
		const input = requireValue(carriers.querySelector<HTMLInputElement>('input'))
		const script = renderScript(collectScript(carriers, [], ['Options']))
		const options = new Options(host)
		try {
			input.focus()
			await pressKeys('ha')
			await waitForCondition(
				'the carrier query settles',
				() =>
					carriers.getAttribute('aria-busy') === 'false' &&
					carriers.querySelectorAll('[role="option"]').length > 0,
				COMPONENT_WAIT,
			)
			options.destroy()
			expect(carriers.hasAttribute('aria-busy')).toBe(false)
			expect(script).not.toContain('aria-busy')
		} finally {
			options.destroy()
			root.remove()
		}
	})
})

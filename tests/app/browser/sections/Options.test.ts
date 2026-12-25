import { requireValue, waitForCondition } from '@orkestrel/test'
import {
	pressKeys,
	readAccessibilityNode,
	readClasses,
	readContrast,
	readStyle,
	render,
} from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { Options, collectNames } from '@app/browser'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { FRAGMENTS, PACK_STORAGE } from '../../../../app/browser/constants.js'
import {
	COMPONENT_WAIT,
	applyPack,
	applyTheme,
	buildShowcase,
	enterShowcaseRegion,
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
	'combobox-checkbox-menu',
	'autocomplete-caret',
	'tags-forms',
	'tags-filters',
	'select-icon',
]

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
			await enterShowcaseRegion('Combobox')
			await applyPack(packed)
			await applyTheme(mode)
			boxes.clear()
			words.clear()
			for (const id of SPECIMENS) {
				const figure = requireValue(document.getElementById(id))
				const held = [...figure.querySelectorAll(HELD)].filter(
					(node) => !node.closest('.dropdown-menu'),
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

		it('keeps the page inside 390 px beside every option specimen', async () => {
			for (const section of [
				'Combobox',
				'Suggestion lists',
				'Autocomplete',
				'Tags input',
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
			const active = requireValue(figure.querySelector('[data-vn-active]'))
			for (const node of active.querySelectorAll('.small'))
				expect(readContrast(node)).toBeGreaterThan(4.5)
			await pressKeys('rail')
			expect(frame.matches(':popover-open')).toBe(false)
			input.select()
			await pressKeys('2057')
			expect(options.filter((option) => !option.hidden)).toHaveLength(1)
			await waitForCondition(
				'the count is spoken',
				() => words.get(figure.id)?.at(-1) === '1 result',
				COMPONENT_WAIT,
			)
			await pressKeys('{ArrowDown}{Enter}')
			expect(input.value).toBe('HB-2057')
			expect(document.activeElement).toBe(input)
			expect([...requireValue(boxes.get(figure.id))]).toHaveLength(1)
		})

		it('shows an avatar, a code, and a second line in the searchable select and the tag field, and writes the name alone into each', async () => {
			await page.viewport(390, 844)
			const figure = resolveSpecimen('Options with an avatar and a code')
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
			expect(readContrast(requireValue(tern.querySelector('.avatar')))).toBeGreaterThan(4.5)
			await pressKeys('reefer')
			expect(select.querySelectorAll('[role="option"]:not([hidden])')).toHaveLength(0)
			field.select()
			await pressKeys('tern')
			expect(tern.hasAttribute('data-vn-active')).toBe(true)
			for (const node of tern.querySelectorAll('.small:not(.avatar)'))
				expect(readContrast(node)).toBeGreaterThan(4.5)
			await waitForCondition(
				'the count is spoken',
				() => words.get(figure.id)?.at(-1) === '1 result',
				COMPONENT_WAIT,
			)
			await pressKeys('{Enter}')
			expect(field.value).toBe('Tern Haulage')
			expect(requireValue(select.querySelector('select')).value).toBe('TERN')
			expect(document.activeElement).toBe(field)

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
			await pressKeys('{Tab} {Tab} ')
			expect(rows.map((row) => row.checked)).toStrictEqual([true, true, false, false, false])
			expect(document.activeElement).toBe(rows[1])
			expect(menu.classList.contains('show')).toBe(true)
			await page.elementLocator(menu).getByText('Delayed', { exact: true }).click()
			expect(menu.classList.contains('show')).toBe(true)
			expect(badge.textContent).toBe('3')
			expect(readStyle(badge, 'visibility')).toBe('visible')
			expect(readContrast(badge)).toBeGreaterThan(4.5)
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
		})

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
				() => words.get(figure.id)?.at(-1) === '1 result',
				COMPONENT_WAIT,
			)
			await pressKeys('{ArrowDown}{Enter}')
			await pressKeys(' only.')
			expect(field.value).toBe('Load at 08:00 with Tern Haulage only.')
			expect(document.activeElement).toBe(field)
			expect(figure.querySelector('[data-vn-autocomplete] > [style]')).toBeNull()
			expect([...requireValue(boxes.get(figure.id))]).toHaveLength(1)
		})

		it('adds a chip from a suggestion, returns an unknown name to its field to correct, and restores a removed chip in one box', async () => {
			await enterShowcaseRegion('Tags input')
			await page.viewport(390, 844)
			const figure = resolveSpecimen('Avatar, color, and fault chips')
			figure.setAttribute('data-observed', '')
			await waitForPaint()
			const scope = page.elementLocator(figure)
			const [drivers, labels] = [
				...figure.querySelectorAll<HTMLElement>('[data-options-tokens] .tags'),
			]
			if (!drivers || !labels) throw new Error('Missing tag field')
			const input = requireValue(drivers.querySelector('input'))
			const fault = requireValue(drivers.querySelector<HTMLElement>('.bg-danger-subtle'))
			expect(fault.textContent.replace(/\s+/gu, ' ').trim()).toBe('Jona Unknown')
			for (const chip of figure.querySelectorAll('.chip'))
				expect(readContrast(chip)).toBeGreaterThan(4.5)
			await scope.getByRole('button', { name: 'Correct Jona', exact: true }).click()
			expect([input.value, document.activeElement === input]).toStrictEqual(['Jona', true])
			await pressKeys('s{Enter}')
			expect(drivers.querySelector('.bg-danger-subtle')).toBeNull()
			expect(
				[...drivers.querySelectorAll('[data-options-name]')].map((name) => name.textContent),
			).toStrictEqual(['Ana', 'Jonas'])
			expect(drivers.querySelectorAll('.chip .avatar')).toHaveLength(2)
			const spent = scope.getByRole('button', { name: 'Jonas', exact: true })
			expect(spent.element().getAttribute('aria-disabled')).toBe('true')
			const mette = scope.getByRole('button', { name: 'Mette', exact: true })
			await mette.click()
			expect(document.activeElement).toBe(mette.element())
			await scope.getByRole('button', { name: 'Remove Jonas', exact: true }).click()
			expect(document.activeElement?.getAttribute('aria-label')).toBe('Remove Mette')
			await scope.getByRole('button', { name: 'Undo', exact: true }).click()
			expect(
				[...drivers.querySelectorAll('[data-options-name]')].map((name) => name.textContent),
			).toStrictEqual(['Ana', 'Jonas', 'Mette'])
			expect(document.activeElement).toBe(input)
			await pressKeys('{Backspace}')
			await pressKeys('mette{Enter}')
			await pressKeys('ana{Enter}')

			await scope.getByRole('button', { name: 'Chilled', exact: true }).click()
			await waitForPaint()
			const chips = [...labels.querySelectorAll('.chip')]
			expect(chips.map((chip) => readContrast(chip) > 4.5)).toStrictEqual([true, true])
			expect(
				new Set([...chips, drivers].map((node) => readStyle(node, 'background-color'))).size,
			).toBe(3)
			await pressKeys('{Shift>}{Tab}{/Shift}')
			expect(words.get(figure.id)).toStrictEqual([
				'Correct Jona, then press Enter.',
				'Jonas added.',
				'Mette added.',
				'Jonas removed.',
				'Jonas is back.',
				'Mette removed.',
				'Mette added.',
				'Ana is already added.',
				'Chilled added.',
			])
			expect([...requireValue(boxes.get(figure.id))]).toHaveLength(1)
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
			expect(readContrast(label)).toBeGreaterThan(4.5)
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
			requireValue(input).click()
			expect(row.querySelectorAll('.chip')).toHaveLength(2)
		} finally {
			root.remove()
		}
	})
})

import { requireValue, waitForCondition } from '@orkestrel/test'
import { pressKeys, readClasses, readShotPixel, readStyle } from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { Fields, collectNames } from '@app/browser'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { PACK_STORAGE } from '../../../../app/browser/constants.js'
import formControls from '../../../../app/browser/sections/form-controls.html?raw'
import range from '../../../../app/browser/sections/range.html?raw'
import {
	readPaintedContrast,
	COMPONENT_WAIT,
	applyPack,
	applyTheme,
	buildShowcase,
	dispatchIntakeSelection,
	enterShowcaseRegion,
	matchesRingShadow,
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
	'Code field',
	'File button and checklist',
	'Filled, checked, and joined fields',
	'Self-formatting fields',
	'Number stepper',
	'Message with a toolbar',
	'Suggested carriers',
	'Picker buttons',
	'In-place editor',
	'Ticks, price, and span',
	'Upright controls',
]

// Names the elements whose boxes hold through every state. A checklist badge follows its word, and
// the two faces of the edited line take turns, so their hosts stand for them.
const HELD = [
	'.card-body',
	'.card-body > *',
	'.input-group > *',
	'li',
	'label',
	'legend',
	'table',
	'textarea',
	'[type="range"]',
	'[type="number"]',
	'progress',
	'meter',
	'[role="status"]',
	'figcaption',
].join(', ')

describe('Fields', () => {
	describe.each(LOOKS)('fields in the %s pack and %s mode at 390 px', (_pack, mode, packed) => {
		const boxes = new Map<string, Set<string>>()
		const words = new Map<string, string[]>()
		const observers = new Set<MutationObserver>()

		// Records every box a figure lays out and every sentence its live line speaks, at rest and at
		// each change of the figure.
		beforeEach(async () => {
			await page.viewport(1280, 844)
			await buildShowcase()
			await enterShowcaseRegion('Range')
			await enterShowcaseRegion('Form controls')
			await applyPack(packed)
			await applyTheme(mode)
			await page.viewport(390, 844)
			await waitForPaint()
			boxes.clear()
			words.clear()
			for (const figure of document.querySelectorAll<HTMLElement>('[data-fields] figure')) {
				const held = [...figure.querySelectorAll(HELD)]
				const line = figure.querySelector('[role="status"]')
				const shapes = new Set<string>()
				const spoken: string[] = []
				boxes.set(figure.id, shapes)
				words.set(figure.id, spoken)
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
				observer.observe(figure, { attributes: true })
				for (const body of figure.querySelectorAll(':scope > .card-body'))
					observer.observe(body, { attributes: true, childList: true, subtree: true })
				observers.add(observer)
			}
		})

		afterEach(async () => {
			for (const observer of observers) observer.disconnect()
			observers.clear()
			localStorage.removeItem(PACK_STORAGE)
			await resetShowcase(VIEWPORT)
		})

		it('rings each file button under keyboard focus and marks its row missing, attached, and refused in one box', async () => {
			const figure = resolveSpecimen('File button and checklist')
			figure.setAttribute('data-observed', '')
			const rows = [...figure.querySelectorAll('li')]
			const [first, second] = rows.map((row) => requireValue(row.querySelector('input')))
			if (!first || !second) throw new Error('Missing file field')
			first.focus()
			await pressKeys('{Shift>}{Tab}{/Shift}{Tab}')
			expect(document.activeElement).toBe(first)
			const button = requireValue(first.labels?.[0])
			await waitForCondition(
				'the ring of the file button ends its fade',
				() => / 0px 0px 0px [1-9][0-9.]*px$/u.test(readStyle(button, 'box-shadow')),
				COMPONENT_WAIT,
			)
			expect(
				page
					.elementLocator(figure)
					.getByLabelText('Choose bill of lading', { exact: true })
					.elements(),
			).toStrictEqual([first])

			dispatchIntakeSelection(first, [new File(['a'], 'lading-HB-2041.pdf')])
			await waitForPaint()
			dispatchIntakeSelection(second, [new File(['a'], 'commercial-invoice-HB-2041-photo.png')])
			await waitForPaint()
			expect(rows.map((row) => row.querySelector('[data-fields-word]')?.textContent)).toStrictEqual(
				['Attached', 'Refused'],
			)
			expect(second.files).toHaveLength(0)
			dispatchIntakeSelection(second, [
				new File(['a'], 'commercial-invoice-HB-2041-signed-by-both-parties.pdf'),
			])
			await waitForPaint()
			expect(rows.map((row) => row.querySelector('[data-fields-name]')?.textContent)).toStrictEqual(
				['lading-HB-2041.pdf', 'commercial-invoice-HB-2041-signed-by-both-parties.pdf'],
			)
			expect(document.activeElement).toBe(first)
			dispatchIntakeSelection(first, [])
			await waitForPaint()
			expect(words.get(figure.id)).toStrictEqual([
				'1 of 2 files attached.',
				'Refused. Choose a PDF file.',
				'All 2 files attached.',
				'1 of 2 files attached.',
			])
			for (const badge of figure.querySelectorAll('.badge'))
				expect(readPaintedContrast(badge)).toBeGreaterThan(4.5)
			expect([...requireValue(boxes.get(figure.id))]).toHaveLength(1)
		})

		it('draws the filled, underlined, and notched looks apart and moves the glyph, the tint, and the words of a weight through its four states', async () => {
			const figure = resolveSpecimen('Filled, checked, and joined fields')
			figure.setAttribute('data-observed', '')
			const [filled, underlined, notched] = ['filled', 'underlined', 'notched'].map((look) =>
				requireValue(figure.querySelector<HTMLInputElement>(`#form-controls-looks-${look}`)),
			)
			if (!filled || !underlined || !notched) throw new Error('Missing field look')
			for (const field of [filled, underlined, notched]) {
				field.focus()
				await waitForPaint()
				expect(matchesRingShadow(readStyle(field, 'box-shadow'), field)).toBe(true)
				field.blur()
			}
			await waitForPaint()
			expect(readStyle(filled, 'background-color')).not.toBe(readStyle(notched, 'background-color'))
			expect(readStyle(underlined, 'border-top-color')).toBe('rgba(0, 0, 0, 0)')
			const notch = requireValue(notched.labels?.[0])
			const [label, edge] = [notch.getBoundingClientRect(), notched.getBoundingClientRect().top]
			expect(Math.abs(label.top + label.height / 2 - edge)).toBeLessThan(1)
			expect(readStyle(notch, 'background-color')).toBe(readStyle(notched, 'background-color'))

			const weight = requireValue(
				figure.querySelector<HTMLInputElement>('#form-controls-looks-weight'),
			)
			const glyph = requireValue(figure.querySelector('.input-group [data-fields-state]'))
			for (const [keys, tone, text] of [
				['18000', 'success', 'Inside the lane limit.'],
				['21000', 'warning', 'Over the limit. The rate rises.'],
				['25000', 'danger', 'Too heavy. No truck takes this weight.'],
				['12.5', 'danger', 'Not a weight in whole kilograms.'],
				['{Backspace}', 'secondary', 'No weight written.'],
			] as const) {
				weight.focus()
				weight.select()
				await pressKeys(keys)
				await waitForPaint()
				expect(words.get(figure.id)?.at(-1)).toBe(text)
				expect(glyph.classList.contains(`bg-${tone}-subtle`)).toBe(true)
				const line = requireValue(
					figure.querySelector('[role="status"]')?.closest('[data-fields-state]'),
				)
				expect(
					['secondary', 'success', 'warning', 'danger'].filter((key) =>
						line.classList.contains(`bg-${key}-subtle`),
					),
				).toStrictEqual(tone === 'secondary' ? [] : [tone])
				expect(line.classList.contains(`text-${tone}-emphasis`)).toBe(true)
				expect(line.querySelector('use')?.getAttribute('href')).toBe(`#form-controls-glyph-${tone}`)
				expect(glyph.querySelector('use')?.getAttribute('href')).toBe(
					`#form-controls-glyph-${tone}`,
				)
				expect([
					weight.getAttribute('aria-invalid'),
					weight.classList.contains('is-invalid'),
					weight.classList.contains('border-danger'),
				]).toStrictEqual([String(tone === 'danger'), tone === 'danger', false])
				expect(
					readPaintedContrast(requireValue(figure.querySelector('[role="status"]'))),
				).toBeGreaterThan(4.5)
			}
			expect(document.activeElement).toBe(weight)
			expect([...requireValue(boxes.get(figure.id))]).toHaveLength(1)
		})

		it('formats a card number, a date, and an amount when the reader leaves each field, and leaves the caret alone while the reader types', async () => {
			const figure = resolveSpecimen('Self-formatting fields')
			figure.setAttribute('data-observed', '')
			const fields = [...figure.querySelectorAll('input')]
			for (const [index, keys, written, text] of [
				[0, '4000 1234', '4000 1234', 'Card number needs 16 digits.'],
				[0, '4000123456789010', '4000 1234 5678 9010', 'Card number written.'],
				[1, '20270231', '20270231', 'Fueling date needs a real day.'],
				[1, '20270114', '2027-01-14', 'Fueling date written.'],
				[1, '2027.1.4', '2027-01-04', 'Fueling date written.'],
				[2, 'twelve', 'twelve', 'Amount needs a sum in euros.'],
				[2, '1284650.5', '1,284,650.50', 'Amount written.'],
				[2, '{Backspace}', '', 'Amount is empty.'],
			] as const) {
				const field = requireValue(fields[index])
				field.focus()
				field.select()
				await pressKeys(keys)
				const typed = keys === '{Backspace}' ? '' : keys
				expect([field.value, field.selectionStart]).toStrictEqual([typed, typed.length])
				await pressKeys('{Tab}')
				await waitForPaint()
				expect(field.value).toBe(written)
				expect(field.getAttribute('aria-invalid')).toBe(String(text.includes('needs')))
				expect(words.get(figure.id)?.at(-1)).toBe(text)
			}
			expect([...requireValue(boxes.get(figure.id))]).toHaveLength(1)
		})

		it('steps the pallets by the two buttons, holds each button back at its limit, and keeps the focus on it', async () => {
			const figure = resolveSpecimen('Number stepper')
			figure.setAttribute('data-observed', '')
			const input = requireValue(figure.querySelector('input'))
			expect(readStyle(input, 'appearance')).toBe('textfield')
			const [fewer, more] = ['Fewer pallets', 'More pallets'].map((name) =>
				page.elementLocator(figure).getByRole('button', { name, exact: true }),
			)
			if (!fewer || !more) throw new Error('Missing step button')
			await more.click()
			expect(input.value).toBe('13')
			await fewer.click()
			await fewer.click()
			await waitForPaint()
			expect(words.get(figure.id)).toStrictEqual([
				'13 of 24 pallets booked.',
				'12 of 24 pallets booked.',
				'11 of 24 pallets booked.',
			])
			input.focus()
			input.select()
			await pressKeys('23')
			await more.click()
			await waitForPaint()
			expect(input.value).toBe('24')
			expect(more.element().getAttribute('aria-disabled')).toBe('true')
			expect(document.activeElement).toBe(more.element())
			await pressKeys('{Enter}')
			expect(input.value).toBe('24')
			expect(words.get(figure.id)?.at(-1)).toBe('Trailer full at 24 pallets.')
			input.focus()
			input.select()
			await pressKeys('40')
			await waitForPaint()
			expect(words.get(figure.id)?.at(-1)).toBe('Book 1 to 24 pallets.')
			expect([
				input.getAttribute('aria-invalid'),
				input.classList.contains('is-invalid'),
				input.classList.contains('border-danger'),
			]).toStrictEqual(['true', true, false])
			await fewer.click()
			await waitForPaint()
			expect([
				input.getAttribute('aria-invalid'),
				input.classList.contains('is-invalid'),
			]).toStrictEqual(['false', false])
			input.focus()
			input.select()
			await pressKeys('2')
			await fewer.click()
			expect(input.value).toBe('1')
			expect(fewer.element().getAttribute('aria-disabled')).toBe('true')
			expect(document.activeElement).toBe(fewer.element())
			await waitForPaint()
			expect([...requireValue(boxes.get(figure.id))]).toHaveLength(1)
		})

		it('marks, counts, and sends a message in one frame, and speaks the limit one time', async () => {
			const figure = resolveSpecimen('Message with a toolbar')
			figure.setAttribute('data-observed', '')
			const text = requireValue(figure.querySelector('textarea'))
			const count = requireValue(figure.querySelector('[data-fields-count]'))
			const [bold, list, quote, send] = ['Bold', 'List', 'Quote', 'Send'].map((name) =>
				page.elementLocator(figure).getByRole('button', { name, exact: true }),
			)
			if (!bold || !list || !quote || !send) throw new Error('Missing message button')
			const feedback = requireValue(
				figure.querySelector<HTMLElement>('[data-vn-feedback="message"]'),
			)
			await send.click()
			expect(document.activeElement).toBe(text)
			expect([
				text.classList.contains('is-invalid'),
				text.getAttribute('aria-invalid'),
				feedback.textContent,
			]).toStrictEqual([true, 'true', 'Enter a message.'])
			await pressKeys('Seal checked')
			text.setSelectionRange(0, 4)
			await bold.click()
			expect(text.value).toBe('**Seal** checked')
			expect(text.value.slice(text.selectionStart, text.selectionEnd)).toBe('Seal')
			await list.click()
			expect(text.value).toBe('- **Seal** checked')
			await list.click()
			await quote.click()
			expect(text.value).toBe('> **Seal** checked')
			expect(count.textContent).toBe('18')
			expect(document.activeElement).toBe(text)
			text.setSelectionRange(18, 18)
			await pressKeys('x'.repeat(70))
			await waitForPaint()
			expect(count.textContent).toBe('80')
			await quote.click()
			await bold.click()
			await bold.click()
			expect(text.value).toHaveLength(78)
			await send.click()
			await waitForPaint()
			expect([text.value, count.textContent]).toStrictEqual(['', '0'])
			expect(document.activeElement).toBe(text)
			expect(words.get(figure.id)).toStrictEqual([
				'At the limit of 80 characters.',
				'Nothing sent.',
				'No room for this mark.',
				'Sent to Northline Freight.',
			])
			expect([...requireValue(boxes.get(figure.id))]).toHaveLength(1)
		})

		it('gives the carrier field the browser list, takes a carrier off the list, and says which one it holds', async () => {
			const figure = resolveSpecimen('Suggested carriers')
			figure.setAttribute('data-observed', '')
			const input = requireValue(figure.querySelector('input'))
			expect([...requireValue(input.list).options].map(({ value }) => value)).toStrictEqual([
				'Skagen Cargo',
				'Harbor and Pine',
				'Northline Freight',
				'Tern Haulage',
			])
			for (const [keys, text] of [
				['Tern Haulage', 'Carrier on the lane list.'],
				['Quayside Vans', 'Carrier not on the lane list.'],
				['{Backspace}', 'No carrier chosen.'],
			] as const) {
				input.focus()
				input.select()
				await pressKeys(keys)
				await pressKeys('{Escape}{Tab}')
				await waitForPaint()
				expect(words.get(figure.id)?.at(-1)).toBe(text)
			}
			expect([...requireValue(boxes.get(figure.id))]).toHaveLength(1)
		})

		it('turns corrections, capitals, spelling, and suggestions off in the code field and leaves them on in the remark, in one box through focus', async () => {
			const figure = resolveSpecimen('Code field')
			figure.setAttribute('data-observed', '')
			const fields = [...figure.querySelectorAll('input')]
			expect(
				fields.map((field) => [
					Reflect.get(field, 'autocorrect'),
					field.autocapitalize,
					field.spellcheck,
					field.writingSuggestions,
					field.enterKeyHint,
				]),
			).toStrictEqual([
				[false, 'characters', false, 'false', 'done'],
				[true, 'sentences', true, 'true', 'done'],
			])
			for (const field of fields) {
				field.focus()
				await pressKeys('{End}A')
				await waitForPaint()
				expect(document.activeElement).toBe(field)
				expect(field.value.endsWith('A')).toBe(true)
				figure.setAttribute('data-observed', field.id)
			}
			await waitForPaint()
			expect([...requireValue(boxes.get(figure.id))]).toHaveLength(1)
		})

		it('opens the calendar and the list of doors from their buttons, gives each field the focus, and says what the pickup holds', async () => {
			const figure = resolveSpecimen('Picker buttons')
			figure.setAttribute('data-observed', '')
			const date = requireValue(figure.querySelector('input'))
			const door = requireValue(figure.querySelector('select'))
			for (const [name, field] of [
				['Open calendar', date],
				['Open doors', door],
			] as const) {
				await page.elementLocator(figure).getByRole('button', { name, exact: true }).click()
				await waitForCondition('the picker opens', () => field.matches(':open'), COMPONENT_WAIT)
				expect(document.activeElement).toBe(field)
				await pressKeys('{Escape}')
				await waitForCondition('the picker closes', () => !field.matches(':open'), COMPONENT_WAIT)
				expect(document.activeElement).toBe(field)
			}
			await page.elementLocator(door).selectOptions('Door 4')
			await page.elementLocator(date).fill('2027-01-14')
			date.blur()
			await waitForPaint()
			expect(words.get(figure.id)).toStrictEqual([
				'Door 4 chosen. Pickup not set.',
				'Pickup set for 2027-01-14, Door 4.',
			])
			expect([...requireValue(boxes.get(figure.id))]).toHaveLength(1)
		})

		it('turns the dock instruction into a field in the same box and back, on Save, on Cancel, and on Escape', async () => {
			const figure = resolveSpecimen('In-place editor')
			figure.setAttribute('data-observed', '')
			const text = requireValue(figure.querySelector<HTMLElement>('[data-fields-text]'))
			const input = requireValue(figure.querySelector('input'))
			const [edit, save, cancel] = ['Edit', 'Save', 'Cancel'].map((name) =>
				page.elementLocator(figure).getByRole('button', { name, exact: true }),
			)
			if (!edit || !save || !cancel) throw new Error('Missing edit button')
			const line = text.getBoundingClientRect()
			const rest = figure.getBoundingClientRect().top
			await edit.click()
			expect(document.activeElement).toBe(input)
			expect(input.selectionEnd).toBe(input.value.length)
			expect(text.checkVisibility()).toBe(false)
			const box = input.getBoundingClientRect()
			const top = figure.getBoundingClientRect().top
			expect([box.top - top, box.left, box.width, box.height]).toStrictEqual([
				line.top - rest,
				line.left,
				line.width,
				line.height,
			])
			const feedback = requireValue(
				figure.querySelector<HTMLElement>('[data-vn-feedback="instruction"]'),
			)
			await pressKeys('{Backspace}')
			await save.click()
			expect(document.activeElement).toBe(input)
			expect([
				input.classList.contains('is-invalid'),
				input.getAttribute('aria-invalid'),
				feedback.textContent,
			]).toStrictEqual([true, 'true', 'Enter an instruction.'])
			await pressKeys('{Escape}')
			expect(document.activeElement).toBe(edit.element())
			await edit.click()
			expect([
				input.classList.contains('is-invalid'),
				input.hasAttribute('aria-invalid'),
			]).toStrictEqual([false, false])
			await pressKeys('Wait')
			await cancel.click()
			expect(document.activeElement).toBe(edit.element())
			expect(text.textContent.trim()).toBe('Ring at gate 4 before reversing.')
			await edit.click()
			await pressKeys('Call the dock from gate 7.{Enter}')
			expect(document.activeElement).toBe(edit.element())
			expect(text.textContent).toBe('Call the dock from gate 7.')
			await waitForPaint()
			expect(words.get(figure.id)).toStrictEqual(['Change dropped.', 'Instruction saved.'])
			expect([...requireValue(boxes.get(figure.id))]).toHaveLength(1)
		})

		it('labels the stops under the pack track, works the price out from the pallets, and stops each end of a span at the other', async () => {
			await page.viewport(1280, 844)
			await enterShowcaseRegion('Range')
			await page.viewport(390, 844)
			await waitForPaint()
			const figure = resolveSpecimen('Ticks, price, and span')
			figure.setAttribute('data-observed', '')
			const [hold, pallets, low, high] = [
				...figure.querySelectorAll<HTMLInputElement>('[type="range"]'),
			]
			if (!hold || !pallets || !low || !high) throw new Error('Missing range')
			hold.focus()
			await pressKeys('{ArrowRight}')
			expect(figure.querySelector('output')?.value).toBe('45')
			for (const slider of figure.querySelectorAll('[type="range"]'))
				expect([
					slider.classList.contains('form-range'),
					readStyle(slider, 'appearance'),
				]).toStrictEqual([true, 'none'])
			// The pack paints one track color on both sides of the thumb, where the browser's own paint
			// fills the start of it.
			const { height } = hold.getBoundingClientRect()
			const track = await readShotPixel(hold, 0.3, 0.5)
			expect(track).toStrictEqual(await readShotPixel(hold, 0.95, 0.5))
			expect(track).not.toStrictEqual(await readShotPixel(hold, 0.3, 1 / height))
			const stops = [...requireValue(hold.nextElementSibling).children]
			expect(stops.map((stop) => stop.textContent)).toStrictEqual(
				[...requireValue(hold.list).options].map(({ value }) => value),
			)
			const { bottom } = hold.getBoundingClientRect()
			expect(stops.filter((stop) => stop.getBoundingClientRect().top < bottom)).toStrictEqual([])

			pallets.focus()
			await pressKeys('{ArrowRight}{ArrowRight}{ArrowRight}')
			const total = requireValue(figure.querySelector('[data-fields-total]'))
			expect(total.textContent).toBe('522.00')
			expect(figure.querySelector('.table-active')?.textContent).toContain('9 to 16')
			expect(figure.querySelectorAll('[aria-current="true"]')).toHaveLength(1)
			await pressKeys('{End}')
			expect(total.textContent).toBe('1,248.00')
			await pressKeys('{Home}')
			expect(total.textContent).toBe('64.00')

			expect(figure.querySelectorAll('[data-fields-bound]')).toHaveLength(0)
			const span = requireValue(figure.querySelector<HTMLElement>('[data-vn-interval]'))
			expect(span.dataset.vnGap).toBe('5')
			expect(low.getBoundingClientRect().top).toBe(high.getBoundingClientRect().top)
			low.focus()
			await pressKeys('{End}')
			expect([low.value, high.value]).toStrictEqual(['75', '80'])
			const numbers = [...figure.querySelectorAll<HTMLInputElement>('[type="number"]')]
			const least = requireValue(numbers[0])
			const most = requireValue(numbers[1])
			expect(least.getBoundingClientRect().top).toBe(most.getBoundingClientRect().top)
			expect(least.getBoundingClientRect().left).toBeLessThan(most.getBoundingClientRect().left)
			expect(least.value).toBe('75')
			least.focus()
			least.select()
			await pressKeys('56{Tab}')
			expect(low.value).toBe('56')
			most.focus()
			most.select()
			await pressKeys('20{Tab}')
			expect([most.value, high.value, least.value, low.value]).toStrictEqual([
				'61',
				'61',
				'56',
				'56',
			])
			await waitForPaint()
			expect(words.get(figure.id)?.slice(-3)).toStrictEqual([
				'No carriers ask 75 to 80 EUR.',
				'3 carriers ask 56 to 80 EUR.',
				'1 carrier asks 56 to 61 EUR.',
			])
			expect([...requireValue(boxes.get(figure.id))]).toHaveLength(1)
		})

		it('stands the slider, the progress bar, and the meter upright and fills all three from one thumb', async () => {
			await page.viewport(1280, 844)
			await enterShowcaseRegion('Range')
			await page.viewport(390, 844)
			await waitForPaint()
			const figure = resolveSpecimen('Upright controls')
			figure.setAttribute('data-observed', '')
			const controls = [...figure.querySelectorAll<HTMLElement>('.range-vertical')]
			expect(
				controls.map((control) => {
					const box = control.getBoundingClientRect()
					return [control.localName, box.width, box.height]
				}),
			).toStrictEqual([
				['input', 24, 128],
				['progress', 16, 128],
				['meter', 16, 128],
			])
			const slider = requireValue(figure.querySelector('input'))
			slider.focus()
			for (const [keys, text] of [
				['{ArrowUp}'.repeat(8), 'Near the axle limit.'],
				['{End}', 'Over the axle limit.'],
				['{Home}', 'Inside the axle limit.'],
			] as const) {
				await pressKeys(keys)
				await waitForPaint()
				expect(words.get(figure.id)?.at(-1)).toBe(text)
				expect(figure.querySelector('progress')?.value).toBe(slider.valueAsNumber)
				expect(figure.querySelector('meter')?.value).toBeCloseTo(slider.valueAsNumber * 0.9)
			}
			expect(document.activeElement).toBe(slider)
			expect([...requireValue(boxes.get(figure.id))]).toHaveLength(1)
		})

		it('keeps the page inside 390 px beside every field specimen', async () => {
			for (const region of ['Form controls', 'Range'] as const) {
				await page.viewport(1280, 844)
				await enterShowcaseRegion(region)
				await page.viewport(390, 844)
				await waitForPaint()
				expect(document.documentElement.scrollWidth).toBe(document.documentElement.clientWidth)
			}
			expect(
				[...document.querySelectorAll('[data-fields] figcaption .fw-semibold')]
					.map((title) => title.textContent.trim())
					.filter((title) => SPECIMENS.includes(title)),
			).toStrictEqual(SPECIMENS)
		})
	})

	it.each([
		['form-controls', formControls],
		['range', range],
	])('carries no style attribute and only registry classes in the %s fragment', (_id, markup) => {
		const template = document.createElement('template')
		template.innerHTML = markup
		expect(template.content.querySelectorAll('[style]')).toHaveLength(0)
		const registry = new Set(collectNames(CLASS_NAMES))
		expect([...readClasses(template.content)].filter((name) => !registry.has(name))).toStrictEqual(
			[],
		)
	})

	it('gives every status line its glyph, and a fill to no neutral one, at rest', () => {
		const template = document.createElement('template')
		template.innerHTML = `${formControls}${range}`
		const lines = [...template.content.querySelectorAll('[role="status"]')].map((line) =>
			requireValue(line.closest<HTMLElement>('[data-fields-state]')),
		)
		expect(lines).toHaveLength(10)
		for (const line of lines) {
			const tone = requireValue(line.dataset.fieldsState)
			expect(line.className).toBe(
				`d-flex align-items-center gap-2 small rounded-2 px-2 py-1 ${tone === 'secondary' ? '' : `bg-${tone}-subtle `}text-${tone}-emphasis`,
			)
			expect(line.querySelector('use')?.getAttribute('href')?.endsWith(`-glyph-${tone}`)).toBe(true)
		}
	})

	it('changes nothing on load and answers no field control after destroy', () => {
		const host = document.createElement('div')
		host.innerHTML = formControls
		document.body.append(host)
		const bound = [...host.querySelectorAll('figure:has(form)')]
		const rest = [...host.querySelectorAll('figure:not(:has(form))')]
		const before = rest.map((figure) => figure.innerHTML)
		const fields = new Fields(host)
		try {
			expect(fields.element).toBe(host)
			expect(rest.map((figure) => figure.innerHTML)).toStrictEqual(before)
			expect(bound.every((figure) => figure.querySelector('form[aria-busy]') !== null)).toBe(true)
			const more = requireValue(host.querySelector<HTMLElement>('[data-fields-step="up"]'))
			more.click()
			expect(rest.map((figure) => figure.innerHTML)).not.toStrictEqual(before)
			fields.destroy()
			fields.destroy()
			expect(fields.destroyed).toBe(true)
			expect(host.querySelectorAll('form[aria-busy]')).toHaveLength(0)
			const held = host.innerHTML
			for (const control of host.querySelectorAll<HTMLElement>('button[type="button"]'))
				control.click()
			expect(host.innerHTML).toBe(held)
		} finally {
			fields.destroy()
			host.remove()
		}
	})

	it('stops the lower number field at the five-euro gap past the upper bound', async () => {
		await page.viewport(1280, 844)
		await buildShowcase()
		await enterShowcaseRegion('Range')
		await waitForPaint()
		try {
			const figure = resolveSpecimen('Ticks, price, and span')
			const knobs = [
				...figure.querySelectorAll<HTMLInputElement>('[data-vn-interval] [type="range"]'),
			]
			const fields = [...figure.querySelectorAll<HTMLInputElement>('[type="number"]')]
			const low = requireValue(knobs[0])
			const high = requireValue(knobs[1])
			const least = requireValue(fields[0])
			const most = requireValue(fields[1])
			const status = requireValue(figure.querySelector('[role="status"]'))
			expect(least.getBoundingClientRect().top).toBe(most.getBoundingClientRect().top)
			expect(least.getBoundingClientRect().left).toBeLessThan(most.getBoundingClientRect().left)
			least.focus()
			least.select()
			await pressKeys('90{Tab}')
			expect([least.value, most.value, low.value, high.value]).toStrictEqual([
				'75',
				'80',
				'75',
				'80',
			])
			expect(status.textContent).toBe('No carriers ask 75 to 80 EUR.')
			least.focus()
			least.select()
			await pressKeys('50{Tab}')
			expect([least.value, most.value, low.value, high.value]).toStrictEqual([
				'50',
				'80',
				'50',
				'80',
			])
			expect(status.textContent).toBe('4 carriers ask 50 to 80 EUR.')
		} finally {
			await resetShowcase(VIEWPORT)
		}
	})

	it('stops the upper number field at the five-euro gap under the lower bound', async () => {
		await page.viewport(1280, 844)
		await buildShowcase()
		await enterShowcaseRegion('Range')
		await waitForPaint()
		try {
			const figure = resolveSpecimen('Ticks, price, and span')
			const knobs = [
				...figure.querySelectorAll<HTMLInputElement>('[data-vn-interval] [type="range"]'),
			]
			const fields = [...figure.querySelectorAll<HTMLInputElement>('[type="number"]')]
			const low = requireValue(knobs[0])
			const high = requireValue(knobs[1])
			const least = requireValue(fields[0])
			const most = requireValue(fields[1])
			const status = requireValue(figure.querySelector('[role="status"]'))
			least.focus()
			least.select()
			await pressKeys('62{Tab}')
			most.focus()
			most.select()
			await pressKeys('40{Tab}')
			expect([least.value, most.value, low.value, high.value]).toStrictEqual([
				'62',
				'67',
				'62',
				'67',
			])
			expect(status.textContent).toBe('1 carrier asks 62 to 67 EUR.')
			most.focus()
			most.select()
			await pressKeys('85{Tab}')
			least.focus()
			least.select()
			await pressKeys('75{Tab}')
			expect([least.value, most.value, low.value, high.value]).toStrictEqual([
				'75',
				'85',
				'75',
				'85',
			])
			expect(status.textContent).toBe('No carriers ask 75 to 85 EUR.')
		} finally {
			await resetShowcase(VIEWPORT)
		}
	})

	it('moves each interval knob by arrow keys, Home, and End and stops both at the five-euro gap', async () => {
		await page.viewport(1280, 844)
		await buildShowcase()
		await enterShowcaseRegion('Range')
		await waitForPaint()
		try {
			const figure = resolveSpecimen('Ticks, price, and span')
			const knobs = [
				...figure.querySelectorAll<HTMLInputElement>('[data-vn-interval] [type="range"]'),
			]
			const fields = [...figure.querySelectorAll<HTMLInputElement>('[type="number"]')]
			const low = requireValue(knobs[0])
			const high = requireValue(knobs[1])
			const least = requireValue(fields[0])
			const most = requireValue(fields[1])
			low.focus()
			await pressKeys('{ArrowRight}')
			expect([low.value, high.value, least.value, most.value]).toStrictEqual([
				'51',
				'80',
				'51',
				'80',
			])
			await pressKeys('{ArrowLeft}')
			expect([low.value, high.value, least.value, most.value]).toStrictEqual([
				'50',
				'80',
				'50',
				'80',
			])
			await pressKeys('{Home}')
			expect([low.value, high.value, least.value, most.value]).toStrictEqual([
				'40',
				'80',
				'40',
				'80',
			])
			await pressKeys('{End}')
			expect([low.value, high.value, least.value, most.value]).toStrictEqual([
				'75',
				'80',
				'75',
				'80',
			])
			await pressKeys('{ArrowRight}')
			expect([low.value, high.value, least.value, most.value]).toStrictEqual([
				'75',
				'80',
				'75',
				'80',
			])
			high.focus()
			await pressKeys('{ArrowRight}')
			expect([low.value, high.value, least.value, most.value]).toStrictEqual([
				'75',
				'81',
				'75',
				'81',
			])
			await pressKeys('{End}')
			expect([low.value, high.value, least.value, most.value]).toStrictEqual([
				'75',
				'100',
				'75',
				'100',
			])
			await pressKeys('{ArrowLeft}')
			expect([low.value, high.value, least.value, most.value]).toStrictEqual([
				'75',
				'99',
				'75',
				'99',
			])
			await pressKeys('{Home}')
			expect([low.value, high.value, least.value, most.value]).toStrictEqual([
				'75',
				'80',
				'75',
				'80',
			])
			await pressKeys('{ArrowLeft}')
			expect([low.value, high.value, least.value, most.value]).toStrictEqual([
				'75',
				'80',
				'75',
				'80',
			])
		} finally {
			await resetShowcase(VIEWPORT)
		}
	})
})

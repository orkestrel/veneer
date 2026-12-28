import {
	collectScrollRegions,
	isRendered,
	pressKeys,
	readClasses,
	readName,
	readStyle,
	resolveRendered,
	typeAccessible,
} from '@orkestrel/test/browser'
import { createRecorder, requireValue, waitForCondition } from '@orkestrel/test'
import { ATTRIBUTE_NAMES, CLASS_NAMES } from '@src/core'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { collectNames } from '../../../app/browser/helpers.js'
import { ICONS } from '../../../app/browser/templates.js'
import {
	buildShowcase,
	collectRequiredControls,
	enterExample,
	readInlineShortfall,
	readLabelFindings,
	readLineBoxes,
	readPriceFeedback,
	readRowKeys,
	resetShowcase,
} from '../../setupBrowser.js'

const VIEWPORT = Object.freeze({ width: innerWidth, height: innerHeight })
const TASK = page.getByRole('region', { name: 'Update the price list', exact: true })
const STATUS = page.getByRole('status', { name: 'Prices status', exact: true })
const CHANGED = `[${ATTRIBUTE_NAMES.veneer.form.changed}]`
// The registry's classes, and the tokens each icon's own markup carries.
const ADMITTED: ReadonlySet<string> = new Set([
	...collectNames(CLASS_NAMES),
	...Object.values(ICONS).flatMap((markup) => {
		const template = document.createElement('template')
		template.innerHTML = markup
		return [...readClasses(template.content)]
	}),
])

describe('Prices', () => {
	beforeAll(async () => {
		await buildShowcase()
		await enterExample('Prices')
	})

	afterAll(() => resetShowcase(VIEWPORT))

	it('names each control by its column and SKU, and declares autocomplete off on every one', () => {
		const stage = requireValue(document.querySelector('#prices'))
		const controls = Array.from(
			stage.querySelectorAll<HTMLInputElement | HTMLSelectElement>('tbody input, tbody select'),
		)
		expect(controls).toHaveLength(25)
		const columns: Readonly<Record<string, string>> = {
			name: 'Product (required)',
			category: 'Category',
			price: 'Price (required)',
			pack: 'Pack size (required)',
			effective: 'Effective (required)',
		}
		expect(
			controls
				.map((control) => {
					const [sku = '', column = ''] = control.name.split('.')
					return [readName(control), `${columns[column] ?? '?'} ${sku}`]
				})
				.filter(([name, expected]) => name !== expected),
		).toStrictEqual([])
		expect(
			controls.filter((control) => control.getAttribute('autocomplete') !== 'off'),
		).toHaveLength(0)
		// Every required cell carries the required marker in the label text its header gives it.
		const required = collectRequiredControls(stage)
		expect(required).toHaveLength(20)
		expect(required.filter(({ marked }) => !marked)).toStrictEqual([])
		// Control: a cell named by its SKU alone reads no column and no marker.
		const planted = requireValue(controls[0])
		const labels = String(planted.getAttribute('aria-labelledby'))
		try {
			planted.setAttribute('aria-labelledby', 'prices-sku-PL-101')
			expect(readName(planted)).toBe('PL-101')
			expect(collectRequiredControls(stage).filter(({ marked }) => !marked)).toHaveLength(1)
		} finally {
			planted.setAttribute('aria-labelledby', labels)
		}
	})

	it('keeps a typed price across a sort, a page, and a search that hides its row, and saves it into the table', async () => {
		const stage = requireValue(document.querySelector('#prices'))
		const price = resolveRendered('Price (required) PL-101')
		const task = page.getByRole('region', { name: 'Update the price list', exact: true })
		const search = task.getByRole('searchbox', { name: 'Find a product', exact: true })
		await typeAccessible('Price (required) PL-101', '1.50')
		await task.getByRole('button', { name: 'Price', exact: true }).click()
		// Sort reads the saved prices, so the row keeps its saved place while its edit is pending.
		await waitForCondition('the rows sort by saved price', () => readRowKeys(stage)[0] === 'PL-101')
		expect(readRowKeys(stage)).toStrictEqual(['PL-101', 'PL-102', 'PL-103', 'PL-106', 'PL-105'])
		expect(price).toHaveProperty('value', '1.50')
		await task.getByRole('button', { name: 'Next', exact: true }).click()
		await waitForCondition('page 2 draws', () => !price.isConnected)
		await task.getByRole('button', { name: 'Previous', exact: true }).click()
		await waitForCondition('page 1 draws', () => price.isConnected)
		expect(price).toHaveProperty('value', '1.50')
		await search.fill('large')
		await waitForCondition('the search hides the row', () => !price.isConnected)
		await search.fill('')
		await waitForCondition('the cleared search shows the row', () => price.isConnected)
		expect(price).toHaveProperty('value', '1.50')
		expect(readRowKeys(stage, CHANGED)).toStrictEqual(['PL-101'])
		await task.getByRole('button', { name: 'Save', exact: true }).click()
		await waitForCondition(
			'the save lands',
			() => STATUS.element().textContent === 'Saved 1 change in 1 product.',
		)
		// The table sorts by the saved 1.50, after 1.20.
		await waitForCondition('the saved price sorts', () => readRowKeys(stage)[1] === 'PL-101')
		expect(readRowKeys(stage)).toStrictEqual(['PL-102', 'PL-101', 'PL-103', 'PL-106', 'PL-105'])
		expect(resolveRendered('Price (required) PL-101')).toHaveProperty('value', '1.50')
		expect(readRowKeys(stage, CHANGED)).toStrictEqual([])
	}, 90_000)

	it('keeps the decimal a person typed in a number field, shows the cents of each price the form writes, and refuses a fraction of a cent', async () => {
		await buildShowcase()
		await enterExample('Prices')
		const stage = requireValue(document.querySelector('#prices'))
		const price = TASK.getByRole('spinbutton', { name: 'Price (required) PL-101', exact: true })
		// The table holds 1.2, 2.4, 18.5, and 6.9, and each cell shows two decimals.
		expect(
			Array.from(
				stage.querySelectorAll<HTMLInputElement>('[data-price-cell="price"]'),
				(control) => control.value,
			),
		).toStrictEqual(['0.85', '1.20', '2.40', '18.50', '6.90'])
		expect(stage.querySelectorAll(CHANGED)).toHaveLength(0)
		await typeAccessible('Price (required) PL-101', '1.50')
		await TASK.getByRole('button', { name: 'Next', exact: true }).click()
		await waitForCondition('page 2 draws', () => readRowKeys(stage)[0] === 'PL-106')
		await TASK.getByRole('button', { name: 'Previous', exact: true }).click()
		await waitForCondition('page 1 draws', () => readRowKeys(stage)[0] === 'PL-101')
		await expect.element(price).toHaveValue(1.5)
		expect(price.element()).toHaveProperty('value', '1.50')
		await typeAccessible('Price (required) PL-101', '1.505')
		await TASK.getByRole('button', { name: 'Save', exact: true }).click()
		await waitForCondition(
			'the fraction is refused',
			() => readPriceFeedback('Price (required) PL-101') === 'Use cents, as in 12.50.',
		)
		// The row returns with the refused amount, never a rounded one.
		await TASK.getByRole('button', { name: 'Next', exact: true }).click()
		await waitForCondition('page 2 draws again', () => readRowKeys(stage)[0] === 'PL-106')
		await TASK.getByRole('button', { name: 'Previous', exact: true }).click()
		await waitForCondition('page 1 draws again', () => readRowKeys(stage)[0] === 'PL-101')
		expect(price.element()).toHaveProperty('value', '1.505')
		await TASK.getByRole('button', { name: 'Discard', exact: true }).click()
		await TASK.getByRole('button', { name: 'Discard', exact: true }).click()
		await waitForCondition(
			'the discard lands',
			() => STATUS.element().textContent === 'Unsaved changes discarded.',
		)
		expect(price.element()).toHaveProperty('value', '0.85')
		await typeAccessible('Price (required) PL-102', '1.50')
		await TASK.getByRole('button', { name: 'Discard', exact: true }).click()
		await TASK.getByRole('button', { name: 'Discard', exact: true }).click()
		await waitForCondition(
			'the second discard lands',
			() => resolveRendered('Price (required) PL-102').getAttribute('data-vn-changed') === null,
		)
		expect(resolveRendered('Price (required) PL-102')).toHaveProperty('value', '1.20')
	}, 90_000)

	it('marks each edited cell and nothing else in its row, counts unsaved changes across pages, and clears both on Save', async () => {
		await buildShowcase()
		await enterExample('Prices')
		const stage = requireValue(document.querySelector('#prices'))
		const footer = requireValue(STATUS.element().closest('.card-footer'))
		const row = requireValue(stage.querySelector('tr[data-table-key="PL-101"]'))
		expect(STATUS.element().textContent).toBe('No unsaved changes.')
		// The line class reserves the status, and no hidden sentence stands in for one.
		expect(STATUS.element().classList.contains('min-lh-1')).toBe(true)
		expect(footer.querySelectorAll('.invisible')).toHaveLength(0)
		expect(stage.querySelectorAll(CHANGED)).toHaveLength(0)
		await typeAccessible('Price (required) PL-101', '0.95')
		await typeAccessible('Pack size (required) PL-101', '120')
		expect(Array.from(stage.querySelectorAll(CHANGED), (cell) => readName(cell))).toStrictEqual([
			'Price (required) PL-101',
			'Pack size (required) PL-101',
		])
		// The row header holds the SKU alone, with no badge and no space held for one.
		expect(row.querySelector('th')?.textContent).toBe('PL-101')
		expect(row.querySelectorAll('.badge')).toHaveLength(0)
		expect(STATUS.element().textContent).toBe('2 unsaved changes in 1 product.')
		await TASK.getByRole('button', { name: 'Next', exact: true }).click()
		await waitForCondition('page 2 draws', () => readRowKeys(stage)[0] === 'PL-106')
		expect(stage.querySelectorAll(CHANGED)).toHaveLength(0)
		await typeAccessible('Pack size (required) PL-107', '2')
		expect(readRowKeys(stage, CHANGED)).toStrictEqual(['PL-107'])
		expect(STATUS.element().textContent).toBe(
			'3 unsaved changes in 2 products. 1 product is out of view.',
		)
		// A page drawn again marks the cells whose edits it kept.
		await TASK.getByRole('button', { name: 'Previous', exact: true }).click()
		await waitForCondition(
			'page 1 marks its kept edits',
			() => readRowKeys(stage, CHANGED).join() === 'PL-101',
		)
		expect(stage.querySelectorAll(CHANGED)).toHaveLength(2)
		await TASK.getByRole('button', { name: 'Save', exact: true }).click()
		await waitForCondition(
			'the save lands',
			() => STATUS.element().textContent === 'Saved 3 changes in 2 products.',
		)
		expect(stage.querySelectorAll(CHANGED)).toHaveLength(0)
	}, 90_000)

	it.each([
		[1280, 800],
		[390, 844],
		[320, 640],
	])(
		'shows every sample value whole in its control at %i px, each category by its own select width',
		async (width, height) => {
			await page.viewport(width, height)
			await buildShowcase()
			await enterExample('Prices')
			const stage = requireValue(document.querySelector('#prices'))
			// The Category header holds its label alone, with no hidden sentence that floors its column.
			expect(stage.querySelectorAll('thead .invisible')).toHaveLength(0)
			await page.getByRole('combobox', { name: 'Rows per page', exact: true }).selectOptions('10')
			await waitForCondition('ten rows draw', () => readRowKeys(stage).length === 8)
			const selects = Array.from(stage.querySelectorAll<HTMLSelectElement>('tbody select'))
			expect(selects).toHaveLength(8)
			expect(selects.every((select) => select.classList.contains('min-w-max'))).toBe(true)
			// Control: without the class, the column takes its header's width and cuts the longest category.
			for (const floored of [true, false]) {
				for (const select of selects) select.classList.toggle('min-w-max', floored)
				const cut = Array.from(
					stage.querySelectorAll<HTMLInputElement | HTMLSelectElement>('tbody input, tbody select'),
				)
					.filter((control) =>
						control instanceof HTMLInputElement && control.type !== 'date'
							? control.scrollWidth > control.clientWidth
							: readInlineShortfall(control) > 0.5,
					)
					.map((control) => control.name)
				expect(cut).toStrictEqual(floored ? [] : selects.map((select) => select.name))
			}
		},
		30_000,
	)

	it('refuses Save with an invalid cell on another page, shows that page, and focuses the cell with its refusal already named', async () => {
		await buildShowcase()
		await enterExample('Prices')
		const stage = requireValue(document.querySelector('#prices'))
		await TASK.getByRole('button', { name: 'Next', exact: true }).click()
		await waitForCondition('page 2 draws', () => readRowKeys(stage)[0] === 'PL-106')
		const price = resolveRendered('Price (required) PL-107')
		await typeAccessible('Price (required) PL-107', '0.00')
		await TASK.getByRole('button', { name: 'Previous', exact: true }).click()
		await waitForCondition('page 1 draws', () => !price.isConnected)
		await typeAccessible('Product (required) PL-101', 'Small kraft mailer, recycled')
		// What a screen reader reads as the cell takes focus: its invalid state and its description.
		const arrival = createRecorder<[string | null, string | undefined]>()
		price.addEventListener('focus', () =>
			arrival.handler(
				price.getAttribute('aria-invalid'),
				document.getElementById(String(price.getAttribute('aria-describedby')))?.textContent,
			),
		)
		await TASK.getByRole('button', { name: 'Save', exact: true }).click()
		await waitForCondition('the refused cell takes focus', () => document.activeElement === price)
		expect(arrival.calls).toStrictEqual([['true', 'Use 0.01 or more.']])
		expect(STATUS.element().textContent).toBe('Fix 1 cell before saving. Showing page 2.')
		expect(readRowKeys(stage)).toStrictEqual(['PL-106', 'PL-107', 'PL-108'])
		// The refusal saved nothing and kept every edit, on this page and the other.
		expect(readRowKeys(stage, CHANGED)).toStrictEqual(['PL-107'])
		await TASK.getByRole('button', { name: 'Previous', exact: true }).click()
		await waitForCondition('page 1 draws', () => readRowKeys(stage)[0] === 'PL-101')
		expect(resolveRendered('Product (required) PL-101')).toHaveProperty(
			'value',
			'Small kraft mailer, recycled',
		)
	}, 90_000)

	it('clears a search that hides the refused cell and says so', async () => {
		await buildShowcase()
		await enterExample('Prices')
		const stage = requireValue(document.querySelector('#prices'))
		const price = resolveRendered('Price (required) PL-102')
		await typeAccessible('Price (required) PL-102', '0.00')
		await typeAccessible('Find a product', 'Small')
		await waitForCondition('the search hides the row', () => !price.isConnected)
		const arrival = createRecorder<[string | null]>()
		price.addEventListener('focus', () => arrival.handler(price.getAttribute('aria-invalid')))
		await TASK.getByRole('button', { name: 'Save', exact: true }).click()
		await waitForCondition('the refused cell takes focus', () => document.activeElement === price)
		expect(arrival.calls).toStrictEqual([['true']])
		expect(STATUS.element().textContent).toBe('Fix 1 cell before saving. Filters cleared.')
		expect(resolveRendered('Find a product')).toHaveProperty('value', '')
		expect(readRowKeys(stage)).toHaveLength(5)
		expect(readPriceFeedback('Price (required) PL-102')).toBe('Use 0.01 or more.')
		// A refusal of a cell in view moves nothing, so the status names no move.
		await TASK.getByRole('button', { name: 'Save', exact: true }).click()
		await waitForCondition(
			'the second refusal names its cell alone',
			() => STATUS.element().textContent === 'Fix 1 cell before saving.',
		)
	}, 90_000)

	it('shows the page the table locates for a refused cell under a sort, and holds no copy of the filter and sort rules', async () => {
		await buildShowcase()
		await enterExample('Prices')
		const stage = requireValue(document.querySelector('#prices'))
		// Sorted by price, PL-104 leaves the first page its schema order puts it on.
		await typeAccessible('Price (required) PL-104', '0.00')
		const price = resolveRendered('Price (required) PL-104')
		await TASK.getByRole('button', { name: 'Price', exact: true }).click()
		await waitForCondition('the rows sort by saved price', () => !price.isConnected)
		expect(readRowKeys(stage)).toStrictEqual(['PL-101', 'PL-102', 'PL-103', 'PL-106', 'PL-105'])
		await TASK.getByRole('button', { name: 'Save', exact: true }).click()
		await waitForCondition('the refused cell takes focus', () => document.activeElement === price)
		expect(STATUS.element().textContent).toBe('Fix 1 cell before saving. Showing page 2.')
		expect(readRowKeys(stage)).toStrictEqual(['PL-108', 'PL-104', 'PL-107'])
		// The page comes from the table's own reading, so the module filters and sorts no rows itself.
		const { default: source } = await import('../../../app/browser/Prices.ts?raw')
		expect(source).toContain('pagination.locate(')
		expect(source).not.toMatch(/filterGridRows|sortGridRows|Math\.floor/u)
	}, 90_000)

	it('refuses a duplicate product name on another page, focuses it with its refusal already named, and saves after the fix', async () => {
		await buildShowcase()
		await enterExample('Prices')
		const stage = requireValue(document.querySelector('#prices'))
		await TASK.getByRole('button', { name: 'Next', exact: true }).click()
		await waitForCondition('page 2 draws', () => readRowKeys(stage)[0] === 'PL-106')
		const name = resolveRendered('Product (required) PL-108')
		await typeAccessible('Product (required) PL-108', ' small KRAFT mailer ')
		await TASK.getByRole('button', { name: 'Previous', exact: true }).click()
		await waitForCondition('page 1 draws', () => !name.isConnected)
		const arrival = createRecorder<[string | null]>()
		name.addEventListener('focus', () => arrival.handler(name.getAttribute('aria-invalid')))
		await TASK.getByRole('button', { name: 'Save', exact: true }).click()
		await waitForCondition('the duplicate takes focus', () => document.activeElement === name)
		expect(arrival.calls).toStrictEqual([['true']])
		expect(STATUS.element().textContent).toBe('Fix 1 cell before saving. Showing page 2.')
		expect(readPriceFeedback('Product (required) PL-108')).toBe('Another product has this name.')
		await typeAccessible('Product (required) PL-108', 'Corner protectors, foam')
		await pressKeys('{Enter}')
		await waitForCondition(
			'the save lands',
			() => STATUS.element().textContent === 'Saved 1 change in 1 product.',
		)
		expect(document.activeElement).toBe(name)
	}, 90_000)

	it('drops the refusal of a duplicate name when the row that held the name takes another, keeps it while the name still matches, and saves with no retyping', async () => {
		await buildShowcase()
		await enterExample('Prices')
		const stage = requireValue(document.querySelector('#prices'))
		const save = TASK.getByRole('button', { name: 'Save', exact: true })
		await TASK.getByRole('button', { name: 'Next', exact: true }).click()
		await waitForCondition('page 2 draws', () => readRowKeys(stage)[0] === 'PL-106')
		await typeAccessible('Product (required) PL-108', 'Large kraft mailer')
		await save.click()
		await waitForCondition(
			'the duplicate is refused',
			() => STATUS.element().textContent === 'Fix 1 cell before saving.',
		)
		expect(readPriceFeedback('Product (required) PL-108')).toBe('Another product has this name.')
		await TASK.getByRole('button', { name: 'Previous', exact: true }).click()
		await waitForCondition('page 1 draws', () => readRowKeys(stage)[0] === 'PL-101')
		// Control: another name changes, and PL-102 still holds the refused one.
		await typeAccessible('Product (required) PL-101', 'Small paper mailer')
		expect(STATUS.element().textContent).toBe(
			'2 unsaved changes in 2 products. 1 product is out of view. 1 cell needs a fix.',
		)
		await typeAccessible('Product (required) PL-102', 'Large paper mailer')
		expect(STATUS.element().textContent).toBe(
			'3 unsaved changes in 3 products. 1 product is out of view.',
		)
		await save.click()
		await waitForCondition(
			'the save lands',
			() => STATUS.element().textContent === 'Saved 3 changes in 3 products.',
		)
		await TASK.getByRole('button', { name: 'Next', exact: true }).click()
		await waitForCondition('page 2 draws again', () => readRowKeys(stage)[0] === 'PL-106')
		const name = resolveRendered('Product (required) PL-108')
		expect(name.getAttribute('aria-invalid')).not.toBe('true')
		expect(readPriceFeedback('Product (required) PL-108')).toBeUndefined()
	}, 90_000)

	it('reads each status in a tint, a glyph, and words, and turns the armed Discard and Reset red', async () => {
		await buildShowcase()
		await enterExample('Prices')
		const stage = requireValue(document.querySelector('#prices'))
		const strip = requireValue(STATUS.element().parentElement)
		const dot = requireValue(strip.querySelector('.status-dot'))
		const discard = TASK.getByRole('button', { name: 'Discard', exact: true })
		const reset = TASK.getByRole('button', { name: 'Reset', exact: true })
		// One primary action, and every other button in the neutral treatment.
		expect(Array.from(stage.querySelectorAll('form .btn-primary'), readName)).toStrictEqual([
			'Save',
		])
		expect(stage.querySelectorAll('[data-vn-confirm].btn-body')).toHaveLength(2)
		expect(strip.dataset.vnTone).toBe('secondary')
		expect(dot.classList.contains('status-dot')).toBe(true)
		expect(strip.className).not.toMatch(/-subtle/u)
		expect(readStyle(strip, 'background-color')).toBe('rgba(0, 0, 0, 0)')
		await typeAccessible('Price (required) PL-101', '0.95')
		expect(strip.dataset.vnTone).toBe('warning')
		expect(readStyle(strip, 'background-color')).not.toBe('rgba(0, 0, 0, 0)')
		await discard.click()
		expect(STATUS.element().textContent).toBe('Press Discard again to drop 1 unsaved change.')
		expect([...discard.element().classList]).toContain('btn-danger')
		expect([...discard.element().classList]).not.toContain('btn-body')
		expect(strip.dataset.vnTone).toBe('warning')
		await pressKeys('{Escape}')
		await waitForCondition('Escape disarms Discard', () =>
			discard.element().classList.contains('btn-body'),
		)
		expect(strip.dataset.vnTone).toBe('warning')
		await reset.click()
		expect(STATUS.element().textContent).toBe(
			'Press Reset again to restore the sample prices and drop every change.',
		)
		expect([...reset.element().classList]).toContain('btn-danger')
		await reset.click()
		await waitForCondition(
			'the reset lands',
			() => STATUS.element().textContent === 'Sample prices restored.',
		)
		expect([...reset.element().classList]).toContain('btn-body')
		expect(strip.dataset.vnTone).toBe('success')
		expect(dot.classList.contains('status-dot')).toBe(true)
	}, 90_000)

	it('hands the status line from Discard to Reset when Reset arms while Discard is armed, and restores the resting line on Escape', async () => {
		await buildShowcase()
		await enterExample('Prices')
		const strip = requireValue(STATUS.element().parentElement)
		const discard = requireValue(
			document.querySelector<HTMLButtonElement>('#prices [data-price-discard]'),
		)
		const reset = requireValue(
			document.querySelector<HTMLButtonElement>('#prices [data-price-reset]'),
		)
		await typeAccessible('Price (required) PL-101', '0.00')
		await TASK.getByRole('button', { name: 'Save', exact: true }).click()
		await waitForCondition(
			'the refusal lands',
			() => STATUS.element().textContent === 'Fix 1 cell before saving.',
		)
		expect(strip.dataset.vnTone).toBe('danger')
		await userEvent.click(discard)
		expect(STATUS.element().textContent).toBe('Press Discard again to drop 1 unsaved change.')
		expect(strip.dataset.vnTone).toBe('warning')
		reset.click()
		expect([
			discard.hasAttribute('data-vn-armed'),
			reset.hasAttribute('data-vn-armed'),
		]).toStrictEqual([false, true])
		expect(STATUS.element().textContent).toBe(
			'Press Reset again to restore the sample prices and drop every change.',
		)
		expect(strip.dataset.vnTone).toBe('warning')
		await pressKeys('{Escape}')
		expect(reset.hasAttribute('data-vn-armed')).toBe(false)
		expect(STATUS.element().textContent).toBe('Fix 1 cell before saving.')
		expect(strip.dataset.vnTone).toBe('danger')
	}, 90_000)

	it('keeps Save in place while Discard is armed, so a press on Save saves', async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
		await enterExample('Prices')
		const save = TASK.getByRole('button', { name: 'Save', exact: true })
		const discard = requireValue(
			document.querySelector<HTMLButtonElement>('#prices [data-price-discard]'),
		)
		await typeAccessible('Price (required) PL-101', '0.95')
		save.element().scrollIntoView({ block: 'center', behavior: 'instant' })
		const rest = save.element().getBoundingClientRect().toJSON()
		await userEvent.click(discard)
		expect(discard.hasAttribute('data-vn-armed')).toBe(true)
		expect(save.element().getBoundingClientRect().toJSON()).toStrictEqual(rest)
		await expect.element(discard).toHaveAccessibleName('Discard')
		await save.click()
		await waitForCondition(
			'the save lands',
			() => STATUS.element().textContent === 'Saved 1 change in 1 product.',
		)
		expect(discard.hasAttribute('data-vn-armed')).toBe(false)
		expect([...discard.classList]).toStrictEqual(['btn', 'btn-body'])
	}, 90_000)

	it('sets the figures in monospace at the end of their columns, and names each uppercase header in sentence case', async () => {
		await buildShowcase()
		await enterExample('Prices')
		const table = requireValue(document.querySelector<HTMLTableElement>('#prices table'))
		const headers = Array.from(requireValue(table.tHead?.rows[0]).cells)
		expect(headers.map((header) => header.getAttribute('aria-label'))).toStrictEqual([
			'SKU',
			'Product (required)',
			'Category',
			'Price (required)',
			'Pack size (required)',
			'Effective (required)',
			'On hand',
		])
		const labels = Array.from(table.querySelectorAll('thead .text-uppercase'))
		expect(labels).toHaveLength(7)
		expect(labels.filter((label) => readStyle(label, 'text-transform') !== 'uppercase')).toEqual([])
		const row = requireValue(table.tBodies[0]?.rows[0])
		const figures = [3, 4, 5, 6].map((index) => {
			const cell = requireValue(row.cells[index])
			return cell.querySelector('input') ?? cell
		})
		for (const figure of figures) expect(readStyle(figure, 'text-align')).toBe('right')
		for (const figure of [requireValue(row.cells[0]), ...figures])
			expect(readStyle(figure, 'font-family')).toContain('monospace')
		// Control: the Product cell holds words, so it keeps the body face.
		expect(
			readStyle(requireValue(row.cells[1]?.querySelector('input')), 'font-family'),
		).not.toContain('monospace')
	})

	it('carries only registry and icon class tokens, short command labels, and no style attribute through edits, a refusal, an empty search, and each armed button', async () => {
		await buildShowcase()
		await enterExample('Prices')
		const stage = requireValue(document.querySelector<HTMLElement>('#prices'))
		const arrival = [...readClasses(stage)]
		const labels = new Set(readLabelFindings(stage))
		await typeAccessible('Price (required) PL-101', '0.005')
		await TASK.getByRole('button', { name: 'Save', exact: true }).click()
		await waitForCondition('the refusal paints', () => stage.querySelector('.is-invalid') !== null)
		const refused = [...readClasses(stage)]
		for (const finding of readLabelFindings(stage)) labels.add(finding)
		for (const name of ['Discard', 'Reset']) {
			await TASK.getByRole('button', { name, exact: true }).click()
			expect(stage.querySelectorAll('[data-vn-armed]')).toHaveLength(1)
			for (const finding of readLabelFindings(stage)) labels.add(finding)
			await pressKeys('{Escape}')
		}
		await typeAccessible('Find a product', 'no such product')
		await waitForCondition('the empty state shows', () => readRowKeys(stage).length === 0)
		const empty = [...readClasses(stage)]
		const emptyTable = requireValue(stage.querySelector<HTMLTableElement>('table'))
		const emptyPart = requireValue(stage.querySelector<HTMLElement>('tfoot[data-vn-empty]'))
		expect(stage.querySelector('[data-price-empty]')).toBeNull()
		expect(emptyTable.classList.contains('h-100')).toBe(false)
		expect(emptyPart.checkVisibility()).toBe(true)
		expect(requireValue(emptyTable.tHead).checkVisibility()).toBe(false)
		expect(requireValue(emptyTable.tBodies[0]).checkVisibility()).toBe(false)
		for (const finding of readLabelFindings(stage)) labels.add(finding)
		expect([...labels]).toStrictEqual([])
		expect(refused).toContain('is-invalid')
		expect(
			[...arrival, ...refused, ...empty].filter((token) => !ADMITTED.has(token)),
		).toStrictEqual([])
		expect(stage.querySelectorAll('[style]')).toHaveLength(0)
		// Control: a planted class outside the registry and a planted style attribute are both read.
		const planted = stage.appendChild(document.createElement('span'))
		planted.className = 'veneer-planted'
		planted.setAttribute('style', 'color: red')
		expect([...readClasses(stage)].filter((token) => !ADMITTED.has(token))).toStrictEqual([
			'veneer-planted',
		])
		expect(stage.querySelectorAll('[style]')).toHaveLength(1)
	}, 90_000)

	it('stands its two instructions 8 px apart at 390 px, with the table 16 px under the last one shown', async () => {
		await page.viewport(390, 844)
		await buildShowcase()
		await enterExample('Prices')
		const help = requireValue(document.getElementById('prices-help'))
		const hint = requireValue(document.getElementById('prices-table-help'))
		const region = page.getByRole('region', { name: 'Products', exact: true }).element()
		expect(isRendered(hint)).toBe(true)
		expect(hint.getBoundingClientRect().top - help.getBoundingClientRect().bottom).toBeCloseTo(8, 1)
		expect(region.getBoundingClientRect().top - hint.getBoundingClientRect().bottom).toBeCloseTo(
			16,
			1,
		)
		// An empty search hides the sideways hint, and the first instruction closes the pair alone.
		await typeAccessible('Find a product', 'no such product')
		await waitForCondition('the sideways hint hides', () => !isRendered(hint))
		await waitForCondition(
			'the table follows the instruction left',
			() =>
				Math.abs(region.getBoundingClientRect().top - help.getBoundingClientRect().bottom - 16) <
				0.1,
		)
	})

	it('stands the page summary, the page size, and Previous and Next in one row at 390 and 576 px', async () => {
		await page.viewport(390, 844)
		await buildShowcase()
		await enterExample('Prices')
		const stage = requireValue(document.querySelector<HTMLElement>('#prices'))
		const summary = requireValue(stage.querySelector('[data-table-range]'))
		const pager = page.getByRole('navigation', { name: 'Product pages', exact: true })
		const limit = requireValue(stage.querySelector('#prices-limit'))
		await pager.getByRole('button', { name: 'Next', exact: true }).click()
		await waitForCondition(
			'the summary names the second page',
			() => summary.textContent === '6–8 of 8 products',
		)
		const previous = pager.getByRole('button', { name: 'Previous', exact: true }).element()
		for (const width of [390, 576]) {
			await page.viewport(width, 844)
			expect(readLineBoxes(summary)).toHaveLength(1)
			const line = summary.getBoundingClientRect()
			const size = limit.getBoundingClientRect()
			const step = previous.getBoundingClientRect()
			expect(size.top).toBeLessThan(line.bottom)
			expect(size.left).toBeGreaterThanOrEqual(line.right)
			expect(step.top).toBeLessThan(size.bottom)
			expect(step.left).toBeGreaterThanOrEqual(size.right)
		}
	})

	it('keeps the region the one scroller at 390 px, scrolling sideways and taking its rows height', async () => {
		await page.viewport(390, 844)
		await buildShowcase()
		await enterExample('Prices')
		const stage = requireValue(document.querySelector<HTMLElement>('#prices'))
		const region = page.getByRole('region', { name: 'Products', exact: true }).element()
		expect(collectScrollRegions(stage)).toStrictEqual([region])
		expect(collectScrollRegions(stage, 'inline')).toStrictEqual([region])
		expect(collectScrollRegions(stage, 'block')).toStrictEqual([])
		expect(isRendered(requireValue(document.getElementById('prices-table-help')))).toBe(true)
		// Control: a region held to a quarter of the viewport, shorter than its rows, scrolls them too.
		// The height is a viewport unit, because a percentage resolves against no parent height.
		region.classList.add('svh-25')
		try {
			expect(collectScrollRegions(stage, 'block')).toStrictEqual([region])
		} finally {
			region.classList.remove('svh-25')
		}
	})

	it('filters saved prices by lowest and highest price, composes with search, and leaves prices over the maximum on the whole track', async () => {
		await buildShowcase()
		await enterExample('Prices')
		const stage = requireValue(document.querySelector<HTMLElement>('#prices'))
		const fieldset = TASK.getByRole('group', { name: 'Price', exact: true }).element()
		const track = requireValue(fieldset.querySelector<HTMLElement>('[data-vn-interval]'))
		const low = requireValue(stage.querySelector<HTMLInputElement>('#prices-low'))
		const high = requireValue(stage.querySelector<HTMLInputElement>('#prices-high'))
		const output = TASK.getByRole('status', { name: 'Price filter', exact: true }).element()
		const search = TASK.getByRole('searchbox', { name: 'Find a product', exact: true })
		const searchInput = requireValue(stage.querySelector<HTMLInputElement>('#prices-search'))
		const wipe = requireValue(
			stage.querySelector<HTMLButtonElement>(
				'button[command="--clear"][commandfor="prices-search"]',
			),
		)
		const save = TASK.getByRole('button', { name: 'Save', exact: true })
		const reset = TASK.getByRole('button', { name: 'Reset', exact: true })
		expect(track.hasAttribute(ATTRIBUTE_NAMES.veneer.interval.gap)).toBe(false)
		expect([low.min, low.max, low.step, low.value]).toStrictEqual(['0', '25', '0.5', '0'])
		expect([high.min, high.max, high.step, high.value]).toStrictEqual(['0', '25', '0.5', '25'])
		expect(output.getAttribute('for')).toBe('prices-low prices-high')
		expect(output.textContent).toBe('Any price')
		// Narrow to 2.50..10.00 on input.
		low.value = '2.5'
		low.dispatchEvent(new Event('input', { bubbles: true }))
		high.value = '10'
		high.dispatchEvent(new Event('input', { bubbles: true }))
		expect(output.textContent).toBe('2.50 to 10.00')
		await waitForCondition(
			'the price filter narrows the rows',
			() => readRowKeys(stage).join() === 'PL-105,PL-106,PL-108',
		)
		// The interval engine keeps the lowest knob from passing the highest.
		low.value = '15'
		low.dispatchEvent(new Event('input', { bubbles: true }))
		expect([low.value, high.value, output.textContent]).toStrictEqual([
			'10',
			'10',
			'10.00 to 10.00',
		])
		low.value = '2.5'
		low.dispatchEvent(new Event('input', { bubbles: true }))
		expect(output.textContent).toBe('2.50 to 10.00')
		// Search composes with the price filter, and Clear search clears the search alone.
		await search.fill('label')
		await waitForCondition('both filters compose', () => readRowKeys(stage).join() === 'PL-105')
		await userEvent.click(wipe)
		await waitForCondition(
			'clearing search keeps the price filter',
			() => readRowKeys(stage).join() === 'PL-105,PL-106,PL-108',
		)
		expect([searchInput.value, output.textContent]).toStrictEqual(['', '2.50 to 10.00'])
		// An empty range shows the shared empty state and Clear resets both filters and knobs.
		await search.fill('label')
		high.value = '15'
		high.dispatchEvent(new Event('input', { bubbles: true }))
		low.value = '11'
		low.dispatchEvent(new Event('input', { bubbles: true }))
		await waitForCondition('the empty state shows', () => readRowKeys(stage).length === 0)
		const empty = requireValue(stage.querySelector<HTMLElement>('[data-vn-empty]'))
		expect(empty.querySelector('h2')?.textContent).toBe('No products match')
		expect(empty.querySelector('p')?.textContent).toBe(
			'Clear the search and the price filter to see every product. Unsaved changes stay.',
		)
		await TASK.getByRole('button', { name: 'Clear', exact: true }).click()
		await waitForCondition('all page 1 rows return', () => readRowKeys(stage).length === 5)
		expect([
			searchInput.value,
			low.value,
			high.value,
			output.textContent,
			track.getAttribute(ATTRIBUTE_NAMES.veneer.interval.start),
			track.getAttribute(ATTRIBUTE_NAMES.veneer.interval.end),
		]).toStrictEqual(['', '0', '25', 'Any price', '0', '100'])
		// A saved price over 25 stays visible on the whole track, hides when narrowed, and returns on the whole track.
		await typeAccessible('Price (required) PL-101', '30.00')
		await save.click()
		await waitForCondition(
			'the 30.00 price saves',
			() => STATUS.element().textContent === 'Saved 1 change in 1 product.',
		)
		expect(readRowKeys(stage)).toContain('PL-101')
		low.value = '0.5'
		low.dispatchEvent(new Event('input', { bubbles: true }))
		await waitForCondition(
			'narrowing hides the 30.00 row',
			() => !readRowKeys(stage).includes('PL-101'),
		)
		low.value = '0'
		low.dispatchEvent(new Event('input', { bubbles: true }))
		await waitForCondition('the whole track shows the 30.00 row again', () =>
			readRowKeys(stage).includes('PL-101'),
		)
		expect(output.textContent).toBe('Any price')
		// Reset clears both search and price filter and puts both knobs back to the ends.
		await search.fill('label')
		low.value = '2.5'
		low.dispatchEvent(new Event('input', { bubbles: true }))
		high.value = '10'
		high.dispatchEvent(new Event('input', { bubbles: true }))
		await reset.click()
		await reset.click()
		await waitForCondition(
			'reset restores the sample',
			() => STATUS.element().textContent === 'Sample prices restored.' && searchInput.value === '',
		)
		expect([
			searchInput.value,
			low.value,
			high.value,
			output.textContent,
			track.getAttribute(ATTRIBUTE_NAMES.veneer.interval.start),
			track.getAttribute(ATTRIBUTE_NAMES.veneer.interval.end),
		]).toStrictEqual(['', '0', '25', 'Any price', '0', '100'])
		// Reset without unsaved or saved changes clears both filters at once.
		await search.fill('label')
		low.value = '2.5'
		low.dispatchEvent(new Event('input', { bubbles: true }))
		await reset.click()
		await waitForCondition(
			'reset clears both filters at once',
			() => readRowKeys(stage).length === 5,
		)
		expect([searchInput.value, low.value, high.value, output.textContent]).toStrictEqual([
			'',
			'0',
			'25',
			'Any price',
		])
	}, 90_000)

	it('clears a price filter that hides a refused cell, focuses the cell, and says Filters cleared', async () => {
		await buildShowcase()
		await enterExample('Prices')
		const stage = requireValue(document.querySelector<HTMLElement>('#prices'))
		const track = requireValue(stage.querySelector<HTMLElement>('[data-vn-interval]'))
		const low = requireValue(stage.querySelector<HTMLInputElement>('#prices-low'))
		const high = requireValue(stage.querySelector<HTMLInputElement>('#prices-high'))
		const output = TASK.getByRole('status', { name: 'Price filter', exact: true }).element()
		const price = resolveRendered('Price (required) PL-102')
		await typeAccessible('Price (required) PL-102', '0.00')
		low.value = '5'
		low.dispatchEvent(new Event('input', { bubbles: true }))
		await waitForCondition('the price filter hides PL-102', () => !price.isConnected)
		const arrival = createRecorder<[string | null]>()
		price.addEventListener('focus', () => arrival.handler(price.getAttribute('aria-invalid')))
		await TASK.getByRole('button', { name: 'Save', exact: true }).click()
		await waitForCondition('the refused cell takes focus', () => document.activeElement === price)
		expect(arrival.calls).toStrictEqual([['true']])
		expect(STATUS.element().textContent).toBe('Fix 1 cell before saving. Filters cleared.')
		expect([
			low.value,
			high.value,
			output.textContent,
			track.getAttribute(ATTRIBUTE_NAMES.veneer.interval.start),
			track.getAttribute(ATTRIBUTE_NAMES.veneer.interval.end),
		]).toStrictEqual(['0', '25', 'Any price', '0', '100'])
		expect(readRowKeys(stage)).toHaveLength(5)
		expect(readPriceFeedback('Price (required) PL-102')).toBe('Use 0.01 or more.')
	}, 90_000)

	it('keeps an edited price outside the price filter until Save, matching an edited name under search', async () => {
		await buildShowcase()
		await enterExample('Prices')
		const stage = requireValue(document.querySelector<HTMLElement>('#prices'))
		const high = requireValue(stage.querySelector<HTMLInputElement>('#prices-high'))
		const search = TASK.getByRole('searchbox', { name: 'Find a product', exact: true })
		const save = TASK.getByRole('button', { name: 'Save', exact: true })
		// Under the price filter, editing PL-101 to 15.00 keeps the row until Save.
		high.value = '10'
		high.dispatchEvent(new Event('input', { bubbles: true }))
		await waitForCondition(
			'the price filter narrows to 10.00 and under',
			() => !readRowKeys(stage).includes('PL-104'),
		)
		const price = resolveRendered('Price (required) PL-101')
		await typeAccessible('Price (required) PL-101', '15.00')
		expect(price.isConnected).toBe(true)
		expect(readRowKeys(stage, CHANGED)).toStrictEqual(['PL-101'])
		await save.click()
		await waitForCondition(
			'Save hides PL-101 under the price filter',
			() => !price.isConnected && STATUS.element().textContent === 'Saved 1 change in 1 product.',
		)
		high.value = '25'
		high.dispatchEvent(new Event('input', { bubbles: true }))
		await waitForCondition('widening brings PL-101 back', () =>
			readRowKeys(stage).includes('PL-101'),
		)
		expect(resolveRendered('Price (required) PL-101')).toHaveProperty('value', '15.00')
		// Under search, editing PL-101 name outside the query keeps the row until Save too.
		await search.fill('Small')
		await waitForCondition(
			'search shows PL-101 alone',
			() => readRowKeys(stage).join() === 'PL-101',
		)
		const name = resolveRendered('Product (required) PL-101')
		await typeAccessible('Product (required) PL-101', 'Tiny kraft mailer')
		expect(name.isConnected).toBe(true)
		expect(readRowKeys(stage, CHANGED)).toStrictEqual(['PL-101'])
		await save.click()
		await waitForCondition(
			'Save hides PL-101 under search',
			() => !name.isConnected && STATUS.element().textContent === 'Saved 1 change in 1 product.',
		)
	}, 90_000)

	it('keeps the table stationary at 320 px when the price filter readout changes and gives the filter half the card from sm and a quarter from lg', async () => {
		await page.viewport(320, 640)
		await buildShowcase()
		await enterExample('Prices')
		const stage = requireValue(document.querySelector<HTMLElement>('#prices'))
		const fieldset = TASK.getByRole('group', { name: 'Price', exact: true }).element()
		const legend = requireValue(fieldset.querySelector('legend'))
		const output = TASK.getByRole('status', { name: 'Price filter', exact: true }).element()
		const track = requireValue(fieldset.querySelector<HTMLElement>('[data-vn-interval]'))
		const low = requireValue(stage.querySelector<HTMLInputElement>('#prices-low'))
		const high = requireValue(stage.querySelector<HTMLInputElement>('#prices-high'))
		const table = requireValue(stage.querySelector('table'))
		expect(stage.querySelectorAll('[data-vn-interval]')).toHaveLength(1)
		const legendBox = legend.getBoundingClientRect()
		const outputBox = output.getBoundingClientRect()
		const trackBox = track.getBoundingClientRect()
		// Legend and output stand in one row, and the track stands under them.
		expect(outputBox.left).toBeGreaterThanOrEqual(legendBox.right)
		expect(outputBox.top).toBeLessThan(legendBox.bottom)
		expect(legendBox.top).toBeLessThan(outputBox.bottom)
		expect(trackBox.top).toBeGreaterThanOrEqual(legendBox.bottom)
		expect(trackBox.top).toBeGreaterThanOrEqual(outputBox.bottom)
		const top = table.getBoundingClientRect().top
		for (const [lowValue, highValue, text] of [
			['2.5', '10', '2.50 to 10.00'],
			['10.5', '25', '10.50 to 25.00'],
			['0', '25', 'Any price'],
		] as const) {
			high.value = highValue
			high.dispatchEvent(new Event('input', { bubbles: true }))
			low.value = lowValue
			low.dispatchEvent(new Event('input', { bubbles: true }))
			expect(output.textContent).toBe(text)
			expect(table.getBoundingClientRect().top).toBe(top)
		}
		expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(320)
		const row = requireValue(requireValue(stage.querySelector('#prices-search')).closest('.gap-2'))
		for (const [width, share] of [
			[576, 0.5],
			[991, 0.5],
			[992, 0.25],
			[1440, 0.25],
		] as const) {
			await page.viewport(width, 844)
			expect(
				fieldset.getBoundingClientRect().width / row.getBoundingClientRect().width,
				`width ${width}`,
			).toBeCloseTo(share, 2)
		}
	}, 90_000)

	it.each([390, 1280])(
		'hides Clear search while the search field shows its placeholder and shows it with text at %i px',
		async (width) => {
			await page.viewport(width, 844)
			await buildShowcase()
			await enterExample('Prices')
			const stage = requireValue(document.querySelector<HTMLElement>('#prices'))
			const field = requireValue(stage.querySelector<HTMLInputElement>('#prices-search'))
			const clear = requireValue(
				stage.querySelector<HTMLButtonElement>(
					'button[command="--clear"][commandfor="prices-search"]',
				),
			)
			expect(field.placeholder).not.toBe('')
			expect(readStyle(clear, 'visibility')).toBe('hidden')
			await TASK.getByRole('searchbox', { name: 'Find a product', exact: true }).fill('label')
			expect(readStyle(clear, 'visibility')).toBe('visible')
			await userEvent.click(clear)
			expect(field.value).toBe('')
			expect(readStyle(clear, 'visibility')).toBe('hidden')
		},
	)

	it('paints disabled pager buttons directly without mirroring disabled on page items', async () => {
		await buildShowcase()
		await enterExample('Prices')
		const pager = page.getByRole('navigation', { name: 'Product pages', exact: true })
		const previous = pager.getByRole('button', { name: 'Previous', exact: true }).element()
		const next = pager.getByRole('button', { name: 'Next', exact: true }).element()
		expect(previous.matches(':disabled')).toBe(true)
		expect(next.matches(':disabled')).toBe(false)
		expect(requireValue(previous.closest('.page-item')).classList.contains('disabled')).toBe(false)
		expect(readStyle(previous, 'pointer-events')).toBe('none')
		expect(readStyle(previous, 'color')).not.toBe(readStyle(next, 'color'))
		await pager.getByRole('button', { name: 'Next', exact: true }).click()
		await waitForCondition('Next disables on page 2', () => next.matches(':disabled'))
		expect(previous.matches(':disabled')).toBe(false)
		expect(requireValue(next.closest('.page-item')).classList.contains('disabled')).toBe(false)
		expect(readStyle(next, 'pointer-events')).toBe('none')
	})

	it('rewinds the table region to the top on page, filter, and sort changes while keeping sideways scroll', async () => {
		await page.viewport(390, 844)
		await buildShowcase()
		await enterExample('Prices')
		const stage = requireValue(document.querySelector<HTMLElement>('#prices'))
		const region = page.getByRole('region', { name: 'Products', exact: true }).element()
		const search = TASK.getByRole('searchbox', { name: 'Find a product', exact: true })
		region.classList.add('svh-25')
		try {
			region.scrollTop = 40
			region.scrollLeft = 24
			await TASK.getByRole('button', { name: 'Next', exact: true }).click()
			await waitForCondition('page 2 rewinds scrollTop', () => readRowKeys(stage)[0] === 'PL-106')
			expect([region.scrollTop, region.scrollLeft]).toStrictEqual([0, 24])
			region.scrollTop = 40
			await TASK.getByRole('button', { name: 'Product', exact: true }).click()
			await waitForCondition('sort rewinds scrollTop', () => region.scrollTop === 0)
			expect(region.scrollLeft).toBe(24)
			region.scrollTop = 40
			await search.fill('kraft')
			await waitForCondition('filter rewinds scrollTop', () => region.scrollTop === 0)
			expect(region.scrollLeft).toBe(24)
		} finally {
			region.classList.remove('svh-25')
		}
	})

	it('returns focus to the last edited cell or search when Save, Discard, or Clear turns off or leaves', async () => {
		await buildShowcase()
		await enterExample('Prices')
		const stage = requireValue(document.querySelector<HTMLElement>('#prices'))
		const search = requireValue(stage.querySelector<HTMLInputElement>('#prices-search'))
		const price = resolveRendered('Price (required) PL-101')
		await typeAccessible('Price (required) PL-101', '0.95')
		await TASK.getByRole('button', { name: 'Save', exact: true }).click()
		await waitForCondition(
			'Save disables and returns focus to PL-101 price',
			() => document.activeElement === price,
		)
		expect(document.activeElement).toBe(price)
		await typeAccessible('Price (required) PL-101', '1.15')
		await TASK.getByRole('button', { name: 'Discard', exact: true }).click()
		await TASK.getByRole('button', { name: 'Discard', exact: true }).click()
		await waitForCondition(
			'Discard disables and returns focus to PL-101 price',
			() => document.activeElement === price,
		)
		expect(document.activeElement).toBe(price)
		const high = requireValue(stage.querySelector<HTMLInputElement>('#prices-high'))
		high.value = '10'
		high.dispatchEvent(new Event('input', { bubbles: true }))
		await waitForCondition(
			'price filter hides PL-104',
			() => !readRowKeys(stage).includes('PL-104'),
		)
		await typeAccessible('Price (required) PL-101', '15.00')
		await TASK.getByRole('button', { name: 'Save', exact: true }).click()
		await waitForCondition(
			'Save hides PL-101 and falls back to search',
			() => !price.isConnected && document.activeElement === search,
		)
		expect(document.activeElement).toBe(search)
		await TASK.getByRole('searchbox', { name: 'Find a product', exact: true }).fill(
			'no such product',
		)
		await waitForCondition('empty state shows', () => readRowKeys(stage).length === 0)
		await TASK.getByRole('button', { name: 'Clear', exact: true }).click()
		await waitForCondition(
			'Clear returns focus to search',
			() => readRowKeys(stage).length === 5 && document.activeElement === search,
		)
		expect(document.activeElement).toBe(search)
	})

	it('filters products through data-table-filter, resets to page 1, keeps the price filter in force, and clears the field after paint', async () => {
		await buildShowcase()
		await enterExample('Prices')
		const stage = requireValue(document.querySelector<HTMLElement>('#prices'))
		const search = TASK.getByRole('searchbox', { name: 'Find a product', exact: true })
		const searchInput = requireValue(stage.querySelector<HTMLInputElement>('#prices-search'))
		const low = requireValue(stage.querySelector<HTMLInputElement>('#prices-low'))
		const high = requireValue(stage.querySelector<HTMLInputElement>('#prices-high'))
		const readout = TASK.getByRole('status', { name: 'Price filter', exact: true }).element()
		const summary = requireValue(stage.querySelector<HTMLOutputElement>('[data-table-range]'))
		const wipe = requireValue(
			stage.querySelector<HTMLButtonElement>(
				'button[command="--clear"][commandfor="prices-search"]',
			),
		)
		expect(searchInput.getAttribute('data-table-filter')).toBe('name')
		await TASK.getByRole('button', { name: 'Next', exact: true }).click()
		await waitForCondition(
			'page 2 draws',
			() => readRowKeys(stage)[0] === 'PL-106' && summary.textContent === '6–8 of 8 products',
		)
		low.value = '2.5'
		low.dispatchEvent(new Event('input', { bubbles: true }))
		high.value = '10'
		high.dispatchEvent(new Event('input', { bubbles: true }))
		await waitForCondition(
			'price filter narrows rows',
			() =>
				readRowKeys(stage).join() === 'PL-105,PL-106,PL-108' &&
				summary.textContent === '1–3 of 3 products',
		)
		await search.fill('label')
		await waitForCondition(
			'search narrows rows to page 1',
			() => readRowKeys(stage).join() === 'PL-105' && summary.textContent === '1–1 of 1 products',
		)
		expect([searchInput.value, readout.textContent, summary.textContent]).toStrictEqual([
			'label',
			'2.50 to 10.00',
			'1–1 of 1 products',
		])
		await userEvent.click(wipe)
		await waitForCondition(
			'clearing search restores price-filtered rows',
			() =>
				readRowKeys(stage).join() === 'PL-105,PL-106,PL-108' &&
				summary.textContent === '1–3 of 3 products',
		)
		expect([searchInput.value, readout.textContent, summary.textContent]).toStrictEqual([
			'',
			'2.50 to 10.00',
			'1–3 of 3 products',
		])
		await search.fill('no such product')
		await waitForCondition('empty state shows', () => readRowKeys(stage).length === 0)
		const clearButton = requireValue(
			stage.querySelector<HTMLButtonElement>('button[data-price-clear]'),
		)
		clearButton.click()
		// The binding writes the cleared search field on its queued render task, never in the click turn.
		expect(searchInput.value).toBe('no such product')
		await waitForCondition(
			'binding clears search field and restores page 1',
			() =>
				searchInput.value === '' &&
				readRowKeys(stage).length === 5 &&
				summary.textContent === '1–5 of 8 products',
		)
		expect([searchInput.value, readout.textContent, summary.textContent]).toStrictEqual([
			'',
			'Any price',
			'1–5 of 8 products',
		])
	}, 90_000)
})

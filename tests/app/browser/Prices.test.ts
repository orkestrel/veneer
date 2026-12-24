import {
	clickAccessible,
	clickAccessibleWithin,
	collectScrollRegions,
	isRendered,
	pressKeys,
	readClasses,
	readName,
	resolveRendered,
	typeAccessible,
} from '@orkestrel/test/browser'
import { requireValue, waitForCondition } from '@orkestrel/test'
import { ATTRIBUTE_NAMES, CLASS_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { collectNames } from '../../../app/browser/helpers.js'
import { ICONS } from '../../../app/browser/templates.js'
import {
	buildShowcase,
	collectRequiredControls,
	enterExample,
	readInlineShortfall,
	readRowKeys,
	readTextEdge,
	recordBlockSizes,
	resetShowcase,
	settleShowcaseScroll,
} from '../../setupBrowser.js'

const VIEWPORT = Object.freeze({ width: innerWidth, height: innerHeight })
const TASK = 'Update the price list'
const STATUS = page.getByRole('status', { name: 'Prices status', exact: true })
const UNSAVED = '[data-price-unsaved]'
const CHANGED = `[${ATTRIBUTE_NAMES.veneer.form.changed}]`
// The registry's classes and the icon glyphs' own tokens, the only class names the app may author.
const ADMITTED: ReadonlySet<string> = new Set([
	...collectNames(CLASS_NAMES),
	...Object.values(ICONS).flatMap((markup) => {
		const template = document.createElement('template')
		template.innerHTML = markup
		return [...readClasses(template.content)]
	}),
])

describe('Prices', () => {
	afterEach(() => resetShowcase(VIEWPORT))

	it('keeps a typed price across a sort, a page, and a search that hides its row, and saves it into the table', async () => {
		await buildShowcase()
		await enterExample('Prices')
		const stage = requireValue(document.querySelector('#prices'))
		const price = resolveRendered('Price (required) PL-101')
		await typeAccessible('Price (required) PL-101', '1.50')
		await clickAccessibleWithin(TASK, 'button', 'Price')
		// Sort reads the saved prices, so the row keeps its saved place while its edit is pending.
		await waitForCondition('the rows sort by saved price', () => readRowKeys(stage)[0] === 'PL-101')
		expect(readRowKeys(stage)).toStrictEqual(['PL-101', 'PL-102', 'PL-103', 'PL-106', 'PL-105'])
		expect(price).toHaveProperty('value', '1.50')
		await clickAccessibleWithin(TASK, 'button', 'Next')
		await waitForCondition('page 2 draws', () => !price.isConnected)
		await clickAccessibleWithin(TASK, 'button', 'Previous')
		await waitForCondition('page 1 draws', () => price.isConnected)
		expect(price).toHaveProperty('value', '1.50')
		await typeAccessible('Find a product', 'Large')
		await waitForCondition('the search hides the row', () => !price.isConnected)
		await typeAccessible('Find a product', '')
		await waitForCondition('the cleared search shows the row', () => price.isConnected)
		expect(price).toHaveProperty('value', '1.50')
		expect(readRowKeys(stage, UNSAVED)).toStrictEqual(['PL-101'])
		await clickAccessible('button', 'Save')
		await waitForCondition(
			'the save lands',
			() => STATUS.element().textContent === 'Saved 1 change in 1 product.',
		)
		// The table sorts by the saved 1.50, after 1.20.
		await waitForCondition('the saved price sorts', () => readRowKeys(stage)[1] === 'PL-101')
		expect(readRowKeys(stage)).toStrictEqual(['PL-102', 'PL-101', 'PL-103', 'PL-106', 'PL-105'])
		expect(resolveRendered('Price (required) PL-101')).toHaveProperty('value', '1.50')
		expect(readRowKeys(stage, UNSAVED)).toStrictEqual([])
	}, 30_000)

	it('marks an edited row Unsaved, counts unsaved changes across pages, and clears both on Save', async () => {
		await buildShowcase()
		await enterExample('Prices')
		const stage = requireValue(document.querySelector('#prices'))
		expect(STATUS.element().textContent).toBe('No unsaved changes.')
		expect(readRowKeys(stage, UNSAVED)).toStrictEqual([])
		expect(stage.querySelectorAll(CHANGED)).toHaveLength(0)
		await typeAccessible('Price (required) PL-101', '0.95')
		await typeAccessible('Pack size (required) PL-101', '120')
		expect(readRowKeys(stage, UNSAVED)).toStrictEqual(['PL-101'])
		// Each edited cell carries the form's changed mark, and the row's untouched cells do not.
		expect(Array.from(stage.querySelectorAll(CHANGED), (cell) => readName(cell))).toStrictEqual([
			'Price (required) PL-101',
			'Pack size (required) PL-101',
		])
		expect(STATUS.element().textContent).toBe('2 unsaved changes in 1 product.')
		await clickAccessibleWithin(TASK, 'button', 'Next')
		await waitForCondition('page 2 draws', () => readRowKeys(stage)[0] === 'PL-106')
		expect(readRowKeys(stage, UNSAVED)).toStrictEqual([])
		expect(stage.querySelectorAll(CHANGED)).toHaveLength(0)
		await typeAccessible('Pack size (required) PL-107', '2')
		expect(readRowKeys(stage, UNSAVED)).toStrictEqual(['PL-107'])
		expect(Array.from(stage.querySelectorAll(CHANGED), (cell) => readName(cell))).toStrictEqual([
			'Pack size (required) PL-107',
		])
		expect(STATUS.element().textContent).toBe(
			'3 unsaved changes in 2 products. 1 product is out of view.',
		)
		// A page drawn again marks the cells whose edits it kept.
		await clickAccessibleWithin(TASK, 'button', 'Previous')
		await waitForCondition('page 1 draws', () => readRowKeys(stage)[0] === 'PL-101')
		await waitForCondition(
			'page 1 marks its kept edits',
			() => stage.querySelectorAll(CHANGED).length > 0,
		)
		expect(Array.from(stage.querySelectorAll(CHANGED), (cell) => readName(cell))).toStrictEqual([
			'Price (required) PL-101',
			'Pack size (required) PL-101',
		])
		await clickAccessibleWithin(TASK, 'button', 'Next')
		await waitForCondition('page 2 draws', () => readRowKeys(stage)[0] === 'PL-106')
		await clickAccessible('button', 'Save')
		await waitForCondition(
			'the save lands',
			() => STATUS.element().textContent === 'Saved 3 changes in 2 products.',
		)
		expect(readRowKeys(stage, UNSAVED)).toStrictEqual([])
		expect(stage.querySelectorAll(CHANGED)).toHaveLength(0)
		await clickAccessibleWithin(TASK, 'button', 'Previous')
		await waitForCondition('page 1 draws', () => readRowKeys(stage)[0] === 'PL-101')
		expect(readRowKeys(stage, UNSAVED)).toStrictEqual([])
		expect(stage.querySelectorAll(CHANGED)).toHaveLength(0)
		expect(resolveRendered('Pack size (required) PL-101')).toHaveProperty('value', '120')
	}, 30_000)

	it('refuses Save with an invalid cell on another page, shows that page, and focuses the cell', async () => {
		await buildShowcase()
		await enterExample('Prices')
		const stage = requireValue(document.querySelector('#prices'))
		await clickAccessibleWithin(TASK, 'button', 'Next')
		await waitForCondition('page 2 draws', () => readRowKeys(stage)[0] === 'PL-106')
		const price = resolveRendered('Price (required) PL-107')
		await typeAccessible('Price (required) PL-107', '24')
		await clickAccessibleWithin(TASK, 'button', 'Previous')
		await waitForCondition('page 1 draws', () => !price.isConnected)
		await typeAccessible('Product (required) PL-101', 'Small kraft mailer, recycled')
		await clickAccessible('button', 'Save')
		await waitForCondition('the refused cell takes focus', () => document.activeElement === price)
		expect(STATUS.element().textContent).toBe('Fix 1 cell before saving. Showing page 2.')
		expect(readRowKeys(stage)).toStrictEqual(['PL-106', 'PL-107', 'PL-108'])
		await waitForCondition('the cell shows its refusal', () =>
			price.classList.contains('is-invalid'),
		)
		expect(price.getAttribute('aria-invalid')).toBe('true')
		expect(readName(price)).toBe('Price (required) PL-107')
		const feedback = requireValue(
			document.getElementById(String(price.getAttribute('aria-describedby'))),
		)
		expect(feedback.textContent).toBe('Use cents, as in 12.50.')
		expect(getComputedStyle(requireValue(feedback.parentElement)).display).toBe('block')
		// The refusal saved nothing and kept every edit, on this page and the other.
		expect(readRowKeys(stage, UNSAVED)).toStrictEqual(['PL-107'])
		await clickAccessibleWithin(TASK, 'button', 'Previous')
		await waitForCondition('page 1 draws', () => readRowKeys(stage)[0] === 'PL-101')
		expect(readRowKeys(stage, UNSAVED)).toStrictEqual(['PL-101'])
		expect(resolveRendered('Product (required) PL-101')).toHaveProperty(
			'value',
			'Small kraft mailer, recycled',
		)
	})

	it('clears a search that hides the refused cell and says so', async () => {
		await buildShowcase()
		await enterExample('Prices')
		await typeAccessible('Price (required) PL-102', '0.00')
		await typeAccessible('Find a product', 'Small')
		const stage = requireValue(document.querySelector('#prices'))
		await waitForCondition('the search hides the row', () => readRowKeys(stage).length === 1)
		await clickAccessible('button', 'Save')
		await waitForCondition(
			'the refused cell takes focus',
			() =>
				document.activeElement instanceof HTMLInputElement &&
				document.activeElement.name === 'PL-102.price',
		)
		const price = resolveRendered('Price (required) PL-102')
		expect(STATUS.element().textContent).toBe('Fix 1 cell before saving. Search cleared.')
		expect(resolveRendered('Find a product')).toHaveProperty('value', '')
		expect(readRowKeys(stage)).toHaveLength(5)
		await waitForCondition('the cell shows its refusal', () =>
			price.classList.contains('is-invalid'),
		)
		expect(
			document.getElementById(String(price.getAttribute('aria-describedby')))?.textContent,
		).toBe('Use more than 0.00.')
	})

	it('refuses a duplicate product name, keeps every edit, and saves after the fix', async () => {
		await buildShowcase()
		await enterExample('Prices')
		const stage = requireValue(document.querySelector('#prices'))
		await typeAccessible('Price (required) PL-103', '2.45')
		await typeAccessible('Product (required) PL-102', ' small KRAFT mailer ')
		await clickAccessible('button', 'Save')
		const name = resolveRendered('Product (required) PL-102')
		await waitForCondition('the duplicate takes focus', () => document.activeElement === name)
		expect(STATUS.element().textContent).toBe('Fix 1 cell before saving.')
		await waitForCondition('the name shows its refusal', () =>
			name.classList.contains('is-invalid'),
		)
		expect(
			document.getElementById(String(name.getAttribute('aria-describedby')))?.textContent,
		).toBe('Another product has this name.')
		expect(resolveRendered('Price (required) PL-103')).toHaveProperty('value', '2.45')
		expect(readRowKeys(stage, UNSAVED)).toStrictEqual(['PL-102', 'PL-103'])
		await typeAccessible('Product (required) PL-102', 'Large kraft mailer, padded')
		expect(name.classList.contains('is-invalid')).toBe(false)
		await clickAccessible('button', 'Save')
		await waitForCondition(
			'the save lands',
			() => STATUS.element().textContent === 'Saved 2 changes in 2 products.',
		)
		expect(readRowKeys(stage, UNSAVED)).toStrictEqual([])
		expect(resolveRendered('Product (required) PL-102')).toHaveProperty(
			'value',
			'Large kraft mailer, padded',
		)
	})

	it('confirms Discard with a second press and restores a paged-out row', async () => {
		await buildShowcase()
		await enterExample('Prices')
		const stage = requireValue(document.querySelector('#prices'))
		await clickAccessibleWithin(TASK, 'button', 'Next')
		await waitForCondition('page 2 draws', () => readRowKeys(stage)[0] === 'PL-106')
		const far = resolveRendered('Price (required) PL-107')
		await typeAccessible('Price (required) PL-107', '25.00')
		await clickAccessibleWithin(TASK, 'button', 'Previous')
		await waitForCondition('page 1 draws', () => !far.isConnected)
		await typeAccessible('Price (required) PL-101', '0.90')
		await clickAccessible('button', 'Discard')
		// The first press arms the button and drops nothing.
		expect(STATUS.element().textContent).toBe(
			'Discard drops 2 unsaved changes. Choose Confirm to discard.',
		)
		expect(resolveRendered('Price (required) PL-101')).toHaveProperty('value', '0.90')
		await clickAccessible('button', 'Confirm')
		await waitForCondition(
			'the discard lands',
			() => STATUS.element().textContent === 'Unsaved changes discarded.',
		)
		expect(resolveRendered('Price (required) PL-101')).toHaveProperty('value', '0.85')
		expect(readRowKeys(stage, UNSAVED)).toStrictEqual([])
		// Focus leaves the disabled Discard for the edited cell in view.
		expect(document.activeElement).toBe(resolveRendered('Price (required) PL-101'))
		await clickAccessibleWithin(TASK, 'button', 'Next')
		await waitForCondition('page 2 draws', () => far.isConnected)
		expect(far).toHaveProperty('value', '24.00')
		expect(readRowKeys(stage, UNSAVED)).toStrictEqual([])
	})

	it('confirms Reset while anything differs from the sample and acts at once otherwise', async () => {
		await buildShowcase()
		await enterExample('Prices')
		const stage = requireValue(document.querySelector('#prices'))
		await typeAccessible('Find a product', 'tape')
		await waitForCondition('the search narrows the rows', () => readRowKeys(stage).length === 1)
		await clickAccessible('button', 'Reset')
		// Nothing differs from the sample, so the first press clears the search at once.
		await waitForCondition('the search clears', () => readRowKeys(stage).length === 5)
		expect(resolveRendered('Find a product')).toHaveProperty('value', '')
		expect(STATUS.element().textContent).toBe('Sample prices restored.')
		await typeAccessible('Price (required) PL-101', '0.99')
		await clickAccessible('button', 'Save')
		await waitForCondition(
			'the save lands',
			() => STATUS.element().textContent === 'Saved 1 change in 1 product.',
		)
		await clickAccessible('button', 'Reset')
		expect(STATUS.element().textContent).toBe(
			'Reset restores the sample prices and drops every change. Choose Confirm to reset.',
		)
		expect(resolveRendered('Price (required) PL-101')).toHaveProperty('value', '0.99')
		await clickAccessible('button', 'Confirm')
		await waitForCondition(
			'the reset lands',
			() => STATUS.element().textContent === 'Sample prices restored.',
		)
		await waitForCondition(
			'the sample price returns',
			() => resolveRendered('Price (required) PL-101') instanceof HTMLInputElement,
		)
		expect(resolveRendered('Price (required) PL-101')).toHaveProperty('value', '0.85')
		// A disabled Save is out of the focus order, so it is read by its role rather than resolved
		// as a target a person can reach.
		expect(page.getByRole('button', { name: 'Save', exact: true }).element()).toHaveProperty(
			'disabled',
			true,
		)
		// An edit alone is something to lose: Reset arms again.
		await typeAccessible('Price (required) PL-102', '1.25')
		await clickAccessible('button', 'Reset')
		expect(STATUS.element().textContent).toBe(
			'Reset restores the sample prices and drops every change. Choose Confirm to reset.',
		)
	}, 30_000)

	it('names each control by its column and SKU, and declares autocomplete off on every one', async () => {
		await buildShowcase()
		await enterExample('Prices')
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

	it('carries only registry and icon class tokens and no style attribute through edits, a refusal, and an empty search', async () => {
		await buildShowcase()
		await enterExample('Prices')
		const stage = requireValue(document.querySelector<HTMLElement>('#prices'))
		const arrival = [...readClasses(stage)]
		await typeAccessible('Price (required) PL-101', '0')
		await clickAccessible('button', 'Save')
		await waitForCondition('the refusal paints', () => stage.querySelector('.is-invalid') !== null)
		expect(readRowKeys(stage, UNSAVED)).toStrictEqual(['PL-101'])
		const refused = [...readClasses(stage)]
		await clickAccessible('button', 'Discard')
		const armed = [...readClasses(stage)]
		await typeAccessible('Find a product', 'no such product')
		await waitForCondition('the empty state shows', () => readRowKeys(stage).length === 0)
		const empty = [...readClasses(stage)]
		expect(refused).toContain('is-invalid')
		expect(empty).toContain('h-100')
		expect(
			[...new Set([...arrival, ...refused, ...armed, ...empty])].filter(
				(token) => !ADMITTED.has(token),
			),
		).toStrictEqual([])
		expect(stage.querySelectorAll('[style]')).toHaveLength(0)
		// Control: a planted class outside the registry and a planted style attribute are both read.
		const planted = stage.appendChild(document.createElement('span'))
		try {
			planted.className = 'veneer-planted'
			planted.setAttribute('style', 'color: red')
			expect([...readClasses(stage)].filter((token) => !ADMITTED.has(token))).toStrictEqual([
				'veneer-planted',
			])
			expect(stage.querySelectorAll('[style]')).toHaveLength(1)
		} finally {
			planted.remove()
		}
	})

	it.each([
		[1280, 800],
		[390, 844],
	])(
		'sets each editable header label on its control text edge within 1 px at %i px',
		async (width, height) => {
			await page.viewport(width, height)
			await buildShowcase()
			await enterExample('Prices')
			const table = requireValue(document.querySelector<HTMLTableElement>('#prices table'))
			const headers = Array.from(requireValue(table.tHead?.rows[0]).cells)
			const first = requireValue(table.tBodies[0]?.rows[0])
			const offsets = [1, 2, 3, 4, 5].map((index) => {
				const header = requireValue(headers[index])
				const control = requireValue(
					first.cells[index]?.querySelector<HTMLElement>('input, select'),
				)
				const end = header.classList.contains('text-end')
				const label = Array.from(header.querySelectorAll('[id^="prices-"]'), (part) =>
					part.getBoundingClientRect(),
				)
				const edge = end
					? Math.max(...label.map((box) => box.right))
					: Math.min(...label.map((box) => box.left))
				return Math.abs(edge - readTextEdge(control, end))
			})
			expect(offsets.filter((offset) => offset > 1)).toStrictEqual([])
			// Control: a header without `px-3` keeps Bootstrap's cell padding and starts its label off the text.
			const product = requireValue(headers[1])
			try {
				product.classList.remove('px-3')
				const button = requireValue(product.querySelector('button'))
				const control = requireValue(first.cells[1]?.querySelector<HTMLElement>('input'))
				expect(
					Math.abs(button.getBoundingClientRect().left - readTextEdge(control, false)),
				).toBeGreaterThan(1)
			} finally {
				product.classList.add('px-3')
			}
		},
	)

	it.each([
		[1280, 800],
		[390, 844],
		[320, 640],
	])('shows every sample value whole in its control at %i px', async (width, height) => {
		await page.viewport(width, height)
		await buildShowcase()
		await enterExample('Prices')
		const stage = requireValue(document.querySelector('#prices'))
		const sizer = requireValue(stage.querySelector('thead [aria-hidden="true"].invisible'))
		// Each view reads three states: the page as built, the page without the Category sizer, and the
		// page without the sizer and with `min-w-max` on one select and no input touched. A control cuts
		// its value when an input scrolls or a select or date field falls short of its natural width.
		for (const view of ['page 1', 'page 2', 'ten rows'] as const) {
			for (const next of view === 'page 2' ? ['Next'] : []) {
				await clickAccessibleWithin(TASK, 'button', next)
				await waitForCondition('page 2 draws', () => readRowKeys(stage)[0] === 'PL-106')
			}
			for (const size of view === 'ten rows' ? ['10'] : []) {
				await page.getByRole('combobox', { name: 'Rows per page', exact: true }).selectOptions(size)
				await waitForCondition('ten rows draw', () => readRowKeys(stage).length === 8)
			}
			const selects = Array.from(stage.querySelectorAll<HTMLSelectElement>('tbody select'))
			expect(selects.length).toBeGreaterThan(0)
			for (const state of ['sizer', 'bare', 'class'] as const) {
				// Control: without the sizer, the select's column takes the label's width and cuts the
				// longest category.
				sizer.classList.toggle('d-none', state !== 'sizer')
				requireValue(selects[0]).classList.toggle('min-w-max', state === 'class')
				const cut = Array.from(
					stage.querySelectorAll<HTMLInputElement | HTMLSelectElement>('tbody input, tbody select'),
				)
					.filter((control) =>
						control instanceof HTMLInputElement && control.type !== 'date'
							? control.scrollWidth > control.clientWidth
							: readInlineShortfall(control) > 0.5,
					)
					.map((control) => control.name)
				expect(cut, `${view} at ${width} px, ${state}`).toStrictEqual(
					state === 'bare' ? selects.map((select) => select.name) : [],
				)
				// Every select fills the one Category column, so every select reads one width.
				const widths = selects.map((select) => select.getBoundingClientRect().width)
				expect(widths.every((held) => Math.abs(held - requireValue(widths[0])) < 0.5)).toBe(true)
			}
			sizer.classList.remove('d-none')
			requireValue(selects[0]).classList.remove('min-w-max')
		}
	})

	it('holds the region height from lg across pages, search, and saves', async () => {
		await page.viewport(1280, 800)
		await buildShowcase()
		await enterExample('Prices')
		const stage = requireValue(document.querySelector('#prices'))
		const region = page.getByRole('region', { name: 'Products', exact: true }).element()
		const arrival = region.getBoundingClientRect().height
		const recording = recordBlockSizes([region])
		try {
			await clickAccessibleWithin(TASK, 'button', 'Next')
			await waitForCondition('page 2 draws', () => readRowKeys(stage).length === 3)
			await typeAccessible('Find a product', 'no such product')
			await waitForCondition('the empty state shows', () => readRowKeys(stage).length === 0)
			expect(STATUS.element().textContent).toBe('No unsaved changes.')
			await typeAccessible('Find a product', '')
			await waitForCondition('the rows return', () => readRowKeys(stage).length === 5)
			await typeAccessible('Price (required) PL-101', '0.95')
			await clickAccessible('button', 'Save')
			await waitForCondition(
				'the save lands',
				() => STATUS.element().textContent === 'Saved 1 change in 1 product.',
			)
			await settleShowcaseScroll()
			expect(recording.sizes.length).toBeGreaterThan(0)
			expect(recording.sizes.filter((size) => size !== Math.round(arrival))).toStrictEqual([])
		} finally {
			recording.disconnect()
		}
		// Control: without its viewport height, the region follows its rows.
		region.classList.remove('svh-lg-50')
		try {
			const full = region.getBoundingClientRect().height
			await clickAccessibleWithin(TASK, 'button', 'Next')
			await waitForCondition('page 2 draws', () => readRowKeys(stage).length === 3)
			expect(region.getBoundingClientRect().height).toBeLessThan(full)
		} finally {
			region.classList.add('svh-lg-50')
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

	it.each([
		[390, true],
		[992, true],
		[1199, false],
		[1200, false],
		[1280, false],
	])(
		'shows the sideways hint at %i px where the region overflows: %s',
		async (width, overflows) => {
			await page.viewport(width, 800)
			await buildShowcase()
			await enterExample('Prices')
			const region = page.getByRole('region', { name: 'Products', exact: true }).element()
			const hint = requireValue(document.getElementById('prices-table-help'))
			expect(region.scrollWidth > region.clientWidth).toBe(overflows)
			expect(isRendered(hint)).toBe(overflows)
		},
	)

	it('catches a hint tied to the xl breakpoint at 1199 px, where nothing overflows', async () => {
		await page.viewport(1199, 800)
		await buildShowcase()
		await enterExample('Prices')
		const region = page.getByRole('region', { name: 'Products', exact: true }).element()
		const hint = requireValue(document.getElementById('prices-table-help'))
		expect(region.scrollWidth > region.clientWidth).toBe(false)
		// Control: the breakpoint class shows the hint here, which the measured case above refuses.
		hint.classList.remove('d-none')
		hint.classList.add('d-xl-none')
		try {
			expect(isRendered(hint)).toBe(true)
		} finally {
			hint.classList.remove('d-xl-none')
		}
	})

	it('follows the region when the window resizes after the example mounts', async () => {
		await page.viewport(1280, 800)
		await buildShowcase()
		await enterExample('Prices')
		const region = page.getByRole('region', { name: 'Products', exact: true }).element()
		const hint = requireValue(document.getElementById('prices-table-help'))
		expect(isRendered(hint)).toBe(false)
		await page.viewport(390, 800)
		await waitForCondition('the hint appears', () => isRendered(hint))
		expect(region.scrollWidth).toBeGreaterThan(region.clientWidth)
		await page.viewport(1280, 800)
		await waitForCondition('the hint leaves', () => !isRendered(hint))
	})

	it('moves focus from a disabled Save to the edited cell, or to the search when the save moves it away', async () => {
		await buildShowcase()
		await enterExample('Prices')
		const stage = requireValue(document.querySelector('#prices'))
		const save = page.getByRole('button', { name: 'Save', exact: true })
		await typeAccessible('Price (required) PL-103', '2.55')
		await clickAccessible('button', 'Save')
		await waitForCondition(
			'the save lands',
			() => STATUS.element().textContent === 'Saved 1 change in 1 product.',
		)
		// A disabled Save is out of the focus order, so it is read by its role rather than resolved
		// as a target a person can reach.
		expect(save.element()).toHaveProperty('disabled', true)
		expect(document.activeElement).toBe(resolveRendered('Price (required) PL-103'))
		await clickAccessibleWithin(TASK, 'button', 'Price')
		await waitForCondition('the rows sort by price', () => readRowKeys(stage)[0] === 'PL-101')
		const moved = resolveRendered('Price (required) PL-101')
		await typeAccessible('Price (required) PL-101', '30.00')
		await clickAccessible('button', 'Save')
		await waitForCondition(
			'the save lands',
			() => STATUS.element().textContent === 'Saved 1 change in 1 product.',
		)
		await waitForCondition('the moved row leaves the page', () => !moved.isConnected)
		expect(save.element()).toHaveProperty('disabled', true)
		expect(document.activeElement).toBe(resolveRendered('Find a product'))
	})

	it('saves with Enter in a cell and keeps focus and the caret there as its row re-sorts', async () => {
		await buildShowcase()
		await enterExample('Prices')
		const stage = requireValue(document.querySelector('#prices'))
		await clickAccessibleWithin(TASK, 'button', 'Price')
		await waitForCondition('the rows sort by price', () => readRowKeys(stage)[4] === 'PL-105')
		const price = resolveRendered('Price (required) PL-105')
		if (!(price instanceof HTMLInputElement)) throw new Error('The price cell is not a text field')
		await typeAccessible('Price (required) PL-105', '0.50')
		await pressKeys('{Enter}')
		await waitForCondition(
			'the save lands',
			() => STATUS.element().textContent === 'Saved 1 change in 1 product.',
		)
		await waitForCondition('the row re-sorts', () => readRowKeys(stage)[0] === 'PL-105')
		expect(document.activeElement).toBe(price)
		expect(price.selectionStart).toBe(price.value.length)
		expect(price.value).toBe('0.50')
	})
})

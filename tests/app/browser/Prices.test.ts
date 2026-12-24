import {
	collectScrollRegions,
	isRendered,
	readName,
	resolveRendered,
	typeAccessible,
} from '@orkestrel/test/browser'
import { requireValue, waitForCondition } from '@orkestrel/test'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import {
	buildShowcase,
	collectRequiredControls,
	enterExample,
	readRowKeys,
	resetShowcase,
} from '../../setupBrowser.js'

const VIEWPORT = Object.freeze({ width: innerWidth, height: innerHeight })
const STATUS = page.getByRole('status', { name: 'Prices status', exact: true })
const UNSAVED = '[data-price-unsaved]'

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
		await search.fill('Large')
		await waitForCondition('the search hides the row', () => !price.isConnected)
		await search.fill('')
		await waitForCondition('the cleared search shows the row', () => price.isConnected)
		expect(price).toHaveProperty('value', '1.50')
		expect(readRowKeys(stage, UNSAVED)).toStrictEqual(['PL-101'])
		await task.getByRole('button', { name: 'Save', exact: true }).click()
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
})

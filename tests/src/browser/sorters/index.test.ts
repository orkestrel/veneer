import { createBootstrapPlugins } from '@src/browser'
import * as entry from '../../../../src/browser/sorters/index.js'
import { expect, it } from 'vitest'

it('mints sorter keys without a secure-context API', () => {
	const sources = import.meta.glob<string>('../../../../src/browser/sorters/*.ts', {
		query: '?raw',
		import: 'default',
		eager: true,
	})
	expect(sources).toHaveProperty('../../../../src/browser/sorters/Sorter.ts')
	for (const source of Object.values(sources)) expect(source).not.toContain('randomUUID')
})

it('keeps sorting and the table dependency outside the Bootstrap root engine', () => {
	const sources = import.meta.glob<string>('../../../../src/browser/*.ts', {
		query: '?raw',
		import: 'default',
		eager: true,
	})
	expect(Object.keys(sources).length).toBeGreaterThan(20)
	for (const [path, source] of Object.entries(sources)) {
		if (path.endsWith('/index.ts')) continue
		expect(source).not.toMatch(/\.\/sorters\/|@orkestrel\/table|aria-sort|data-vn-sort/u)
	}
	expect(createBootstrapPlugins().map(({ name }) => name)).toEqual([
		'alert',
		'button',
		'carousel',
		'collapse',
		'dropdown',
		'modal',
		'offcanvas',
		'popover',
		'scrollspy',
		'tab',
		'toast',
		'tooltip',
	])
	expect(Object.keys(entry).sort()).toEqual([
		'SORTER_DECIMAL',
		'SORTER_DEFAULTS',
		'SORTER_EVENTS',
		'SORTER_KEY',
		'Sorter',
		'createSorter',
		'createSorterPlugin',
		'readSorterCell',
		'readSorterColumns',
	])
	expect(entry.SORTER_EVENTS).toEqual({ sort: 'sort.vn.sorter' })
	expect(entry.SORTER_DEFAULTS).toEqual({})
	expect(Object.isFrozen(entry.SORTER_EVENTS)).toBe(true)
	expect(Object.isFrozen(entry.SORTER_DEFAULTS)).toBe(true)
})

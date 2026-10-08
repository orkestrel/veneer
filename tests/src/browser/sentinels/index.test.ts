import { createBootstrapPlugins } from '@src/browser'
import * as entry from '../../../../src/browser/sentinels/index.js'
import { expect, it } from 'vitest'

it('keeps the form dependency and departure sentinel out of the Bootstrap root engine', () => {
	const sources = import.meta.glob<string>('../../../../src/browser/*.ts', {
		query: '?raw',
		import: 'default',
		eager: true,
	})
	expect(Object.keys(sources).length).toBeGreaterThan(20)
	for (const [path, source] of Object.entries(sources)) {
		if (path.endsWith('/index.ts')) continue
		expect(source).not.toMatch(/\.\/sentinels\/|@orkestrel\/form|beforeunload|data-vn-sentinel/u)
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
		'SENTINEL_DEFAULTS',
		'SENTINEL_EVENTS',
		'Sentinel',
		'createSentinel',
		'createSentinelPlugin',
	])
	expect(entry.SENTINEL_DEFAULTS).toEqual({})
	expect(entry.SENTINEL_EVENTS).toEqual({ dirty: 'dirty.vn.sentinel', clean: 'clean.vn.sentinel' })
	expect(Object.isFrozen(entry.SENTINEL_DEFAULTS)).toBe(true)
	expect(Object.isFrozen(entry.SENTINEL_EVENTS)).toBe(true)
})

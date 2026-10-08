import { createBootstrapPlugins } from '@src/browser'
import * as entry from '../../../../src/browser/times/index.js'
import { expect, it } from 'vitest'

it('keeps native time out of every Bootstrap root file and plugin list', () => {
	const sources = import.meta.glob<string>('../../../../src/browser/*.ts', {
		query: '?raw',
		import: 'default',
		eager: true,
	})
	expect(Object.keys(sources).length).toBeGreaterThan(20)
	for (const [path, source] of Object.entries(sources)) {
		if (path.endsWith('/index.ts')) continue
		expect(source).not.toMatch(/\.\/times\/|RelativeTimeFormat|data-vn-time/u)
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
		'TIME_DEFAULTS',
		'TIME_EVENTS',
		'Time',
		'createTime',
		'createTimePlugin',
	])
})

import { createBootstrapPlugins } from '@src/browser'
import * as entry from '../../../../src/browser/fullscreens/index.js'
import { expect, it } from 'vitest'

it('keeps native fullscreen out of every Bootstrap root file and plugin list', () => {
	const sources = import.meta.glob<string>('../../../../src/browser/*.ts', {
		query: '?raw',
		import: 'default',
		eager: true,
	})
	expect(Object.keys(sources).length).toBeGreaterThan(20)
	for (const [path, source] of Object.entries(sources)) {
		if (path.endsWith('/index.ts')) continue
		expect(source).not.toMatch(
			/\.\/fullscreens\/|requestFullscreen|exitFullscreen|fullscreenElement|--fullscreen/u,
		)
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
		'FULLSCREEN_DEFAULTS',
		'FULLSCREEN_EVENTS',
		'Fullscreen',
		'createFullscreen',
		'createFullscreenPlugin',
	])
})

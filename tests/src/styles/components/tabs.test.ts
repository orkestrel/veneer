import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import partial from '../../../../src/styles/components/_tabs.scss?inline'
import { createTeardown, requireValue, waitForEvent } from '@orkestrel/test'
import { readStyle, render } from '@orkestrel/test/browser'
import { createTab } from '@src/browser'
import { CLASS_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { walkShowcaseFocus } from '../../../setupBrowser.js'
import { adoptSheet, readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()
afterEach(() => teardown.destroy())

const LEVEL = CLASS_NAMES.veneer.modifiers.level
const FADE = CLASS_NAMES.bootstrap.composables.fade
const SHOW = CLASS_NAMES.bootstrap.composables.show

// The panes hold 100px, 300px, and 200px blocks in tab order, so the tallest pane is neither the
// first nor the last, and each pane holds one button that only a rendered, visible pane exposes.
const MARKUP =
	'<div style="inline-size: 480px"><button type="button">Before</button><ul class="nav nav-tabs"><li class="nav-item"><button type="button" class="nav-link active" data-bs-target="#level-short">Short</button></li><li class="nav-item"><button type="button" class="nav-link" data-bs-target="#level-tall">Tall</button></li><li class="nav-item"><button type="button" class="nav-link" data-bs-target="#level-middle">Middle</button></li></ul><div class="tab-content level"><div id="level-short" class="tab-pane active show"><div style="block-size: 100px"><button type="button">Short action</button></div></div><div id="level-tall" class="tab-pane"><div style="block-size: 300px"><button type="button">Tall action</button></div></div><div id="level-middle" class="tab-pane"><div style="block-size: 200px"><button type="button">Middle action</button></div></div></div><button type="button">After</button></div>'

describe('tabs components', () => {
	it('writes the tabs component partial in one components block, beside a planted bootstrap control', () => {
		const control = partial.replace('@layer components', '@layer bootstrap')
		expect(control).not.toBe(partial)
		const readings = [partial, control].map((text) => {
			const adopted = adoptSheet(text)
			try {
				return {
					blocks: readAtPlacement(adopted.sheet),
					layers: [...new Set(readPlacement(adopted.sheet).map(({ layer }) => layer))],
					selectors: [...new Set(readPlacement(adopted.sheet).map(({ selector }) => selector))],
				}
			} finally {
				adopted.release()
			}
		})
		const selectors = [
			'.tab-content.level',
			'.tab-content.level > .tab-pane',
			'.tab-content.level > .tab-pane.active',
		]
		expect(readings).toEqual([
			{
				blocks: [{ keyword: '@layer', name: 'components', layer: undefined }],
				layers: ['components'],
				selectors,
			},
			{
				blocks: [{ keyword: '@layer', name: 'bootstrap', layer: undefined }],
				layers: ['bootstrap'],
				selectors,
			},
		])
	})

	it('holds a level content at its tallest pane at every tab and moves no pane, beside an unlevelled Bootstrap control', () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(MARKUP)
		teardown.add(() => fixture.remove())
		const content = requireValue(fixture.querySelector('.tab-content'))
		const panes = Array.from(content.children)
		const tabs = Array.from(fixture.querySelectorAll<HTMLElement>('.nav-link'), (toggle) =>
			createTab(toggle),
		)
		for (const tab of tabs) teardown.add(() => tab.destroy())
		const readings = [true, false].map((level) => {
			content.classList.toggle(LEVEL, level)
			return [1, 2, 0].map((index) => {
				requireValue(tabs[index]).show()
				return {
					height: content.getBoundingClientRect().height,
					visibility: panes.map((pane) => readStyle(pane, 'visibility')),
					boxes: panes.map((pane) => {
						const { top, left, width, height } = pane.getBoundingClientRect()
						return [top, left, width, height, requireValue(pane.firstElementChild).clientHeight]
					}),
				}
			})
		})
		const [levelled, unlevelled] = readings.map((switches) =>
			switches.map(({ height, visibility }) => ({ height, visibility })),
		)
		expect(levelled).toEqual([
			{ height: 300, visibility: ['hidden', 'visible', 'hidden'] },
			{ height: 300, visibility: ['hidden', 'hidden', 'visible'] },
			{ height: 300, visibility: ['visible', 'hidden', 'hidden'] },
		])
		const boxes = requireValue(readings[0]).map((reading) => reading.boxes)
		const first = requireValue(boxes[0])
		// Every pane fills the shared cell while its own block keeps its height.
		expect(new Set(first.map(([top, left, width]) => `${top} ${left} ${width}`)).size).toBe(1)
		expect(first.map(([, , , height, block]) => [height, block])).toEqual([
			[300, 100],
			[300, 300],
			[300, 200],
		])
		for (const switched of boxes) expect(switched).toEqual(first)
		expect(unlevelled).toEqual([
			{ height: 300, visibility: ['visible', 'visible', 'visible'] },
			{ height: 200, visibility: ['visible', 'visible', 'visible'] },
			{ height: 100, visibility: ['visible', 'visible', 'visible'] },
		])
	})

	it('keeps inactive level panes out of the tab order and the accessibility tree, beside a planted visible control', async () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(MARKUP)
		teardown.add(() => fixture.remove())
		const tabs = Array.from(fixture.querySelectorAll<HTMLElement>('.nav-link'), (toggle) =>
			createTab(toggle),
		)
		for (const tab of tabs) teardown.add(() => tab.destroy())
		requireValue(tabs[1]).show()
		const before = requireValue(fixture.querySelector('button'))
		const readings: unknown[] = []
		for (const planted of [false, true]) {
			const visible = planted
				? adoptSheet('.tab-content.level > .tab-pane { visibility: visible }')
				: undefined
			try {
				before.focus()
				const stops = await walkShowcaseFocus((element) => element.textContent === 'After')
				readings.push({
					stops: stops.map((element) => element.textContent),
					panels: page
						.getByRole('tabpanel')
						.elements()
						.map((panel) => panel.id),
					actions: ['Short action', 'Tall action', 'Middle action'].filter(
						(name) => page.getByRole('button', { name, exact: true }).elements().length > 0,
					),
				})
			} finally {
				visible?.release()
			}
		}
		expect(readings).toEqual([
			{
				stops: ['Before', 'Tall', 'Tall action', 'After'],
				panels: ['level-tall'],
				actions: ['Tall action'],
			},
			{
				stops: ['Before', 'Tall', 'Short action', 'Tall action', 'Middle action', 'After'],
				panels: ['level-short', 'level-tall', 'level-middle'],
				actions: ['Short action', 'Tall action', 'Middle action'],
			},
		])
	})

	it('keeps the active level pane hidden inside a hidden ancestor, beside a planted visible control', async () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		// A closed drawer or dialog parks its content at `visibility: hidden`; the active pane
		// inherits that rather than forcing itself visible, so it stays out of the tab order.
		const fixture = render(`<div style="visibility: hidden">${MARKUP}</div>`)
		teardown.add(() => fixture.remove())
		const content = requireValue(fixture.querySelector('.tab-content'))
		const panes = Array.from(content.children)
		const tabs = Array.from(fixture.querySelectorAll<HTMLElement>('.nav-link'), (toggle) =>
			createTab(toggle),
		)
		for (const tab of tabs) teardown.add(() => tab.destroy())
		requireValue(tabs[1]).show()
		const outside = render('<button type="button">Outside</button>')
		teardown.add(() => outside.remove())
		const readings: unknown[] = []
		for (const planted of [false, true]) {
			const visible = planted
				? adoptSheet('.tab-content.level > .tab-pane.active { visibility: visible }')
				: undefined
			try {
				readings.push({
					visibility: panes.map((pane) => readStyle(pane, 'visibility')),
					panels: page
						.getByRole('tabpanel')
						.elements()
						.map((panel) => panel.id),
					actions: ['Short action', 'Tall action', 'Middle action'].filter(
						(name) => page.getByRole('button', { name, exact: true }).elements().length > 0,
					),
				})
			} finally {
				visible?.release()
			}
		}
		expect(readings).toEqual([
			{ visibility: ['hidden', 'hidden', 'hidden'], panels: [], actions: [] },
			{
				visibility: ['hidden', 'visible', 'hidden'],
				panels: ['level-tall'],
				actions: ['Tall action'],
			},
		])
		// The wrapper's own visibility still rules the page: made visible, the active pane shows.
		requireValue(fixture.querySelector<HTMLElement>('div')).style.visibility = 'visible'
		expect(panes.map((pane) => readStyle(pane, 'visibility'))).toEqual([
			'hidden',
			'visible',
			'hidden',
		])
	})

	it('runs the pane fade on show inside a level content, where an immediate pane runs none', async () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(MARKUP)
		teardown.add(() => fixture.remove())
		const content = requireValue(fixture.querySelector('.tab-content'))
		const panes = Array.from(content.children)
		for (const pane of panes) pane.classList.add(FADE)
		const tabs = Array.from(fixture.querySelectorAll<HTMLElement>('.nav-link'), (toggle) =>
			createTab(toggle),
		)
		for (const tab of tabs) teardown.add(() => tab.destroy())
		const incoming = requireValue(fixture.querySelector<HTMLElement>('#level-tall'))
		const run = waitForEvent<[TransitionEvent]>(
			(listener) => {
				incoming.addEventListener('transitionrun', listener)
				return () => incoming.removeEventListener('transitionrun', listener)
			},
			'the incoming level pane fade',
			{ budget: 2000 },
		)
		requireValue(tabs[1]).show()
		expect(panes.map((pane) => readStyle(pane, 'visibility'))).toEqual([
			'hidden',
			'visible',
			'hidden',
		])
		const [event] = await run
		expect([event.propertyName, incoming.classList.contains(SHOW)]).toEqual(['opacity', true])
		expect(content.getBoundingClientRect().height).toBe(300)
		for (const pane of panes) pane.classList.remove(FADE)
		const immediate = requireValue(panes[2])
		requireValue(tabs[2]).show()
		expect([
			immediate.classList.contains(SHOW),
			readStyle(immediate, 'opacity'),
			immediate.getAnimations().length,
		]).toEqual([true, '1', 0])
		expect(content.getBoundingClientRect().height).toBe(300)
	})

	it('keeps a wide scrolling pane inside the level content inline size, beside an unlevelled Bootstrap control', () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(MARKUP)
		teardown.add(() => fixture.remove())
		const content = requireValue(fixture.querySelector('.tab-content'))
		const panes = Array.from(content.children)
		const wide = requireValue(panes[1])
		wide.innerHTML =
			'<div style="overflow-x: auto"><div style="inline-size: 2000px; block-size: 300px"></div></div>'
		const tabs = Array.from(fixture.querySelectorAll<HTMLElement>('.nav-link'), (toggle) =>
			createTab(toggle),
		)
		for (const tab of tabs) teardown.add(() => tab.destroy())
		const widths = [true, false].map((level) => {
			content.classList.toggle(LEVEL, level)
			return [0, 1].map((index) => {
				requireValue(tabs[index]).show()
				return [content, wide, requireValue(wide.firstElementChild)].map(
					(element) => element.getBoundingClientRect().width,
				)
			})
		})
		expect(widths).toEqual([
			[
				[480, 480, 480],
				[480, 480, 480],
			],
			[
				[480, 0, 0],
				[480, 480, 480],
			],
		])
	})
})

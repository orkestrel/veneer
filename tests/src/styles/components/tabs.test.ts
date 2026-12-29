import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import onehalf from '../../../../dist/src/onehalf/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import themes from '../../../../dist/src/styles/themes/index.css?raw'
import partial from '../../../../src/styles/components/_tabs.scss?inline'
import scriptless from '../../../../src/styles/utilities/_scriptless.scss?inline'
import stateMatrix from '../../../fixtures/matrices/state.md?raw'
import type { MatrixCase } from '@orkestrel/test'
import {
	buildMatrixSubjects,
	createTeardown,
	filterMatrixRows,
	parseMatrix,
	replaceMatrixOutcome,
	requireValue,
	scanMatrixCases,
	waitForEvent,
} from '@orkestrel/test'
import {
	adoptSheet,
	readName,
	readStyle,
	releaseMedia,
	render,
	stageMedia,
	walkFocus,
} from '@orkestrel/test/browser'
import { createBootstrapTab } from '@src/browser'
import { CLASS_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { CONTRAST_LOOKS, renderContrastLook, waitForPaint } from '../../../setupBrowser.js'
import { readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()
const LEVEL = CLASS_NAMES.veneer.modifiers.level
const FADE = CLASS_NAMES.bootstrap.composables.fade
const SHOW = CLASS_NAMES.bootstrap.composables.show
const GLYPH = '<svg width="16" height="16" aria-hidden="true"></svg>'

// The panes hold 100px, 300px, and 200px blocks in tab order, so the tallest pane is neither the
// first nor the last, and each pane holds one button that only a rendered, visible pane exposes.
const MARKUP =
	'<div style="inline-size: 480px"><button type="button">Before</button><ul class="nav nav-tabs"><li class="nav-item"><button type="button" class="nav-link active" data-bs-target="#level-short">Short</button></li><li class="nav-item"><button type="button" class="nav-link" data-bs-target="#level-tall">Tall</button></li><li class="nav-item"><button type="button" class="nav-link" data-bs-target="#level-middle">Middle</button></li></ul><div class="tab-content level"><div id="level-short" class="tab-pane active show"><div style="block-size: 100px"><button type="button">Short action</button></div></div><div id="level-tall" class="tab-pane"><div style="block-size: 300px"><button type="button">Tall action</button></div></div><div id="level-middle" class="tab-pane"><div style="block-size: 200px"><button type="button">Middle action</button></div></div></div><button type="button">After</button></div>'

const WIZARD_MARKUP =
	'<div style="inline-size: 480px"><button type="button">Before</button><form data-vn-wizard><div class="level" data-wizard-level><fieldset data-vn-wizard-step><legend class="float-none p-0 m-0" style="block-size: 20px; line-height: 20px">Short</legend><div style="block-size: 100px"><button type="button">Short action</button></div></fieldset><fieldset data-vn-wizard-step hidden><legend class="float-none p-0 m-0" style="block-size: 20px; line-height: 20px">Tall</legend><div style="block-size: 300px"><button type="button">Tall action</button></div></fieldset><fieldset data-vn-wizard-step hidden><legend class="float-none p-0 m-0" style="block-size: 20px; line-height: 20px">Middle</legend><div style="block-size: 200px"><button type="button">Middle action</button></div></fieldset></div></form><button type="button">After</button></div>'

const WIZARD_MODAL_MARKUP =
	'<div class="modal-dialog" style="inline-size: 480px"><form class="modal-content" data-vn-wizard><div class="modal-header"><h4 class="modal-title fs-5">Plan a lane</h4></div><div class="level" data-wizard-level><fieldset class="d-flex flex-column" data-vn-wizard-step><legend class="float-none fs-6 fw-semibold px-3 pt-3 mb-0">Route</legend><div class="modal-body flex-grow-1"><div style="block-size: 60px">Route fields</div></div><div class="modal-footer"><button type="button" class="btn btn-body">Next</button></div></fieldset><fieldset class="d-flex flex-column" data-vn-wizard-step hidden><legend class="float-none fs-6 fw-semibold px-3 pt-3 mb-0">Carrier</legend><div class="modal-body flex-grow-1"><div style="block-size: 220px">Carrier fields</div></div><div class="modal-footer"><button type="button" class="btn btn-body">Back</button><button type="button" class="btn btn-body">Next</button></div></fieldset><fieldset class="d-flex flex-column" data-vn-wizard-step hidden><legend class="float-none fs-6 fw-semibold px-3 pt-3 mb-0">Check</legend><div class="modal-body flex-grow-1"><div style="block-size: 120px">Check summary</div></div><div class="modal-footer"><button type="button" class="btn btn-body">Back</button><button type="submit" class="btn btn-primary">Save</button></div></fieldset></div></form></div>'

const STATE_MARKUP = [
	'<div class="d-flex flex-wrap gap-2">',
	'<button type="button" class="btn btn-body" aria-busy="false" data-state-control="busy-button"><span class="tab-content level"><span class="tab-pane">Save</span><span class="tab-pane active">Saving work</span></span></button>',
	`<a href="#pin" class="btn btn-body d-inline-flex align-items-center gap-2" aria-pressed="false" data-state-control="pressed-link"><span class="tab-content level" aria-hidden="true"><span class="tab-pane">${GLYPH}</span><span class="tab-pane active">${GLYPH}</span></span><span>Pin</span></a>`,
	`<span role="button" tabindex="0" class="btn btn-body d-inline-flex align-items-center gap-2" aria-expanded="false" data-state-control="expanded-role"><span class="tab-content level" aria-hidden="true"><span class="tab-pane active">${GLYPH}</span><span class="tab-pane">${GLYPH}</span></span><span>Details</span></span>`,
	`<button type="button" class="btn btn-body d-inline-flex align-items-center gap-2" aria-busy="false" aria-expanded="false" data-state-control="dual"><span class="tab-content level" aria-hidden="true"><span class="tab-pane">${GLYPH}</span><span class="tab-pane">${GLYPH}</span></span><span>Menu</span></button>`,
	'<button type="button" class="btn btn-body" data-state-control="unstated"><span class="tab-content level"><span class="tab-pane">Rest</span><span class="tab-pane active">Chosen</span></span></button>',
	'<button type="button" class="btn btn-body" aria-busy="true" data-state-control="nested"><span><span class="tab-content level"><span class="tab-pane active">Nested one</span><span class="tab-pane">Nested two</span></span></span></button>',
	'<form aria-busy="true" data-state-control="form"><div class="tab-content level"><div class="tab-pane active">Form one</div><div class="tab-pane">Form two</div></div></form>',
	'</div>',
].join('')

// Each host of state.md: its element and its attributes.
const STATE_HOSTS: Readonly<Record<string, readonly [name: string, state: string]>> = {
	button: ['button', 'type="button" class="btn btn-body"'],
	a: ['a', 'href="#load" class="btn btn-body"'],
	'role-button': ['span', 'role="button" class="btn btn-body"'],
	form: ['form', 'class="d-flex"'],
	row: ['div', 'class="d-flex"'],
	region: ['section', 'class="d-flex" aria-label="Loads"'],
}
const STATE_CONTROLS = ['button', 'a', 'role-button']
const STATE_ATTRIBUTES = ['aria-busy', 'aria-pressed', 'aria-expanded']
// The values of the one attribute, and of the two that `two` stands for.
const STATE_VALUES: Readonly<Record<string, readonly [one: string, other: string]>> = {
	off: ['false', 'false'],
	on: ['true', 'true'],
	other: ['mixed', 'mixed'],
	mixed: ['true', 'false'],
}

describe('tabs components', () => {
	afterEach(async () => {
		await releaseMedia()
		teardown.destroy()
	})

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
			':is(button, a, [role="button"]):is([aria-busy], [aria-pressed], [aria-expanded]) > .tab-content.level > .tab-pane',
			':is(button, a, [role="button"]):is([aria-busy], [aria-pressed], [aria-expanded]):not(:is([aria-busy="true"], [aria-pressed="true"], [aria-expanded="true"])) > .tab-content.level > .tab-pane:first-child, :is(button, a, [role="button"]):is([aria-busy="true"], [aria-pressed="true"], [aria-expanded="true"]) > .tab-content.level > .tab-pane:nth-child(2)',
			'.level:has(> fieldset[data-vn-wizard-step])',
			'.level > fieldset[data-vn-wizard-step]',
			'.level > fieldset[data-vn-wizard-step][hidden]',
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
			createBootstrapTab(toggle),
		)
		for (const tab of tabs) teardown.add(() => tab.dispose())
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
			createBootstrapTab(toggle),
		)
		for (const tab of tabs) teardown.add(() => tab.dispose())
		requireValue(tabs[1]).show()
		const before = requireValue(fixture.querySelector('button'))
		const readings: unknown[] = []
		for (const planted of [false, true]) {
			const visible = planted
				? adoptSheet('.tab-content.level > .tab-pane { visibility: visible }')
				: undefined
			try {
				before.focus()
				const stops = await walkFocus((element) => element.textContent === 'After')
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
			createBootstrapTab(toggle),
		)
		for (const tab of tabs) teardown.add(() => tab.dispose())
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
			createBootstrapTab(toggle),
		)
		for (const tab of tabs) teardown.add(() => tab.dispose())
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
			createBootstrapTab(toggle),
		)
		for (const tab of tabs) teardown.add(() => tab.dispose())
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

	it.each(CONTRAST_LOOKS)(
		'turns the direct-child level of a stated control over authored active, keeps its box and accessible name contract, and leaves unstated, nested, and form levels on active in $name',
		async (look) => {
			for (const text of [bootstrap, styles, themes, onehalf]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const fixture = renderContrastLook(look, '', STATE_MARKUP)
			teardown.add(() => fixture.remove())
			const surface = requireValue(fixture.querySelector('[data-surface="body"]'))
			await waitForPaint()

			for (const [key, attribute, role, restName, heldName] of [
				['busy-button', 'aria-busy', 'button', 'Save', 'Saving work'],
				['pressed-link', 'aria-pressed', 'link', 'Pin', 'Pin'],
				['expanded-role', 'aria-expanded', 'button', 'Details', 'Details'],
			] as const) {
				const control = requireValue(
					surface.querySelector<HTMLElement>(`[data-state-control="${key}"]`),
				)
				const panes = [...requireValue(control.querySelector('.level')).children]
				const restBox = control.getBoundingClientRect()
				expect(panes.map((pane) => readStyle(pane, 'visibility'))).toEqual(['visible', 'hidden'])
				expect(
					page.elementLocator(surface).getByRole(role, { name: restName, exact: true }).element(),
				).toBe(control)

				control.setAttribute(attribute, 'true')
				await waitForPaint()
				const heldBox = control.getBoundingClientRect()
				expect(panes.map((pane) => readStyle(pane, 'visibility'))).toEqual(['hidden', 'visible'])
				expect([heldBox.width, heldBox.height]).toEqual([restBox.width, restBox.height])
				expect(
					page.elementLocator(surface).getByRole(role, { name: heldName, exact: true }).element(),
				).toBe(control)

				control.setAttribute(attribute, 'false')
				await waitForPaint()
				expect(panes.map((pane) => readStyle(pane, 'visibility'))).toEqual(['visible', 'hidden'])
			}

			// A dual-state control shows the second pane while either attribute is true.
			const dual = requireValue(surface.querySelector<HTMLElement>('[data-state-control="dual"]'))
			const dualPanes = [...requireValue(dual.querySelector('.level')).children]
			expect(dualPanes.map((pane) => readStyle(pane, 'visibility'))).toEqual(['visible', 'hidden'])
			dual.setAttribute('aria-expanded', 'true')
			await waitForPaint()
			expect(dualPanes.map((pane) => readStyle(pane, 'visibility'))).toEqual(['hidden', 'visible'])
			dual.setAttribute('aria-expanded', 'false')
			dual.setAttribute('aria-busy', 'true')
			await waitForPaint()
			expect(dualPanes.map((pane) => readStyle(pane, 'visibility'))).toEqual(['hidden', 'visible'])
			dual.setAttribute('aria-busy', 'false')
			await waitForPaint()
			expect(dualPanes.map((pane) => readStyle(pane, 'visibility'))).toEqual(['visible', 'hidden'])

			// Unstated controls, nested levels, and non-controls stay driven by authored active.
			for (const [key, expected] of [
				['unstated', ['hidden', 'visible']],
				['nested', ['visible', 'hidden']],
				['form', ['visible', 'hidden']],
			] as const) {
				const host = requireValue(
					surface.querySelector<HTMLElement>(`[data-state-control="${key}"]`),
				)
				const panes = [...requireValue(host.querySelector('.level')).children]
				expect(panes.map((pane) => readStyle(pane, 'visibility'))).toEqual(expected)
			}
		},
	)

	it('turns a stated control level under forced colors and keeps it hidden inside a hidden ancestor', async () => {
		for (const text of [bootstrap, styles, themes]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		await stageMedia({ forced: true })
		const fixture = render(
			`<div class="bg-body text-body p-3">${STATE_MARKUP}<div style="visibility: hidden"><button type="button" class="btn btn-body" aria-busy="true" data-state-control="hidden-host"><span class="tab-content level"><span class="tab-pane">Rest</span><span class="tab-pane">Busy</span></span></button></div></div>`,
		)
		teardown.add(() => fixture.remove())
		await waitForPaint()
		const button = requireValue(
			fixture.querySelector<HTMLElement>('[data-state-control="busy-button"]'),
		)
		const panes = [...requireValue(button.querySelector('.level')).children]
		expect(panes.map((pane) => readStyle(pane, 'visibility'))).toEqual(['visible', 'hidden'])
		button.setAttribute('aria-busy', 'true')
		await waitForPaint()
		expect(panes.map((pane) => readStyle(pane, 'visibility'))).toEqual(['hidden', 'visible'])
		const concealed = requireValue(
			fixture.querySelector<HTMLElement>('[data-state-control="hidden-host"]'),
		)
		expect(
			[...requireValue(concealed.querySelector('.level')).children].map((pane) =>
				readStyle(pane, 'visibility'),
			),
		).toEqual(['hidden', 'hidden'])
	})

	it('shows the pane of a control as state.md rules for each attribute, value, content, and authored pane, with and without script and forced colors', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('state', stateMatrix),
			(row) => row.section === 'Control level',
		)
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const cases: MatrixCase[] = []
		for (const [forced, script] of [
			['off', 'on'],
			['active', 'on'],
			['off', 'absent'],
			['active', 'absent'],
		] as const) {
			await stageMedia({ forced: forced === 'active' })
			// The page without script takes each rule that the style sheet keeps for it.
			const plain = adoptSheet(
				script === 'on' ? '' : scriptless.replace('@media (scripting: none)', '@media all'),
			)
			// A style rule reads the attribute alone, so one source stands for each part that writes it.
			const axes = {
				source: ['page'],
				host: STATE_CONTROLS,
				part: ['level'],
				authored: ['absent', 'first', 'second'],
				mode: ['light', 'dark'],
				forced: [forced],
				script: [script],
			}
			for (const subject of [
				...buildMatrixSubjects({
					...axes,
					attribute: ['aria-busy'],
					value: ['off', 'other', 'on'],
					content: ['words', 'glyph'],
				}),
				...buildMatrixSubjects({
					...axes,
					attribute: ['aria-pressed', 'aria-expanded'],
					value: ['off', 'other', 'on'],
					content: ['glyph'],
				}),
				...buildMatrixSubjects({
					...axes,
					attribute: ['two'],
					value: ['off', 'on', 'mixed'],
					content: ['glyph'],
				}),
			]) {
				const [name, state] = requireValue(STATE_HOSTS[String(subject.host)])
				const attributes =
					subject.attribute === 'two' ? ['aria-busy', 'aria-expanded'] : [subject.attribute]
				const values = requireValue(STATE_VALUES[String(subject.value)])
				const other = values.includes('true') ? 'false' : 'true'
				const panes = ['first', 'second'].map(
					(pane, index) =>
						`<span class="tab-pane${subject.authored === pane ? ' active' : ''}">${subject.content === 'words' ? ['Save', 'Saving work'][index] : GLYPH}</span>`,
				)
				const content =
					subject.content === 'words'
						? `<span class="tab-content level">${panes.join('')}</span>`
						: `<span class="tab-content level" aria-hidden="true">${panes.join('')}</span><span>Pin</span>`
				const [stated, twin] = [values, [other, other]].map((written) => {
					const fixture = render(
						`<div data-bs-theme="${subject.mode}"><${name} ${state} ${attributes.map((attribute, index) => `${attribute}="${written[index]}"`).join(' ')} data-host>${content}</${name}></div>`,
					)
					const host = requireValue(fixture.querySelector<HTMLElement>('[data-host]'))
					const reading = {
						shown: ['first', 'second']
							.filter(
								(_pane, index) =>
									readStyle(
										requireValue(host.querySelectorAll('.tab-pane')[index]),
										'visibility',
									) === 'visible',
							)
							.join(),
						name: readName(host),
						box: [host.offsetWidth, host.offsetHeight].join(),
					}
					fixture.remove()
					return reading
				})
				const reading = requireValue(stated)
				const rest = requireValue(twin)
				cases.push({
					subject,
					observed: {
						shown: reading.shown,
						name: reading.name === rest.name ? 'stable' : 'updates',
						box: reading.box === rest.box ? 'held' : 'moved',
					},
				})
			}
			plain.release()
		}
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
		expect(
			scanMatrixCases(replaceMatrixOutcome(matrix, 'state-6', 'shown', 'first'), cases),
		).not.toHaveLength(0)
	})

	it('leaves a level on its authored pane as state.md rules for each other host, unstated control, and nested level, with and without script', () => {
		const matrix = filterMatrixRows(
			parseMatrix('state', stateMatrix),
			(row) => row.section === 'Untouched levels',
		)
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const cases = ['on', 'absent'].flatMap((script) => {
			const plain = adoptSheet(
				script === 'on' ? '' : scriptless.replace('@media (scripting: none)', '@media all'),
			)
			const authored = ['absent', 'first', 'second']
			const hosts = Object.keys(STATE_HOSTS)
			const readings = [
				...buildMatrixSubjects({
					attribute: ['unset'],
					value: ['absent'],
					host: hosts,
					part: ['level', 'nested-level'],
					authored,
					script: [script],
				}),
				...buildMatrixSubjects({
					attribute: STATE_ATTRIBUTES,
					value: ['off', 'on'],
					host: hosts.filter((host) => !STATE_CONTROLS.includes(host)),
					part: ['level'],
					authored,
					script: [script],
				}),
				...buildMatrixSubjects({
					attribute: STATE_ATTRIBUTES,
					value: ['off', 'on'],
					host: hosts,
					part: ['nested-level'],
					authored,
					script: [script],
				}),
				...buildMatrixSubjects({
					attribute: ['two'],
					value: ['off', 'on', 'mixed'],
					host: hosts,
					part: ['nested-level'],
					authored,
					script: [script],
				}),
			].map((subject): MatrixCase => {
				const [name, state] = requireValue(STATE_HOSTS[String(subject.host)])
				const values = STATE_VALUES[String(subject.value)] ?? []
				const attributes =
					subject.attribute === 'two' ? ['aria-busy', 'aria-expanded'] : [subject.attribute]
				const written = values
					.slice(0, attributes.length)
					.map((value, index) => `${attributes[index]}="${value}"`)
				const panes = ['first', 'second'].map(
					(pane) =>
						`<span class="tab-pane${subject.authored === pane ? ' active' : ''}">${pane}</span>`,
				)
				const level = `<span class="tab-content level">${panes.join('')}</span>`
				const content = subject.part === 'level' ? level : `<span>${level}</span>`
				const [reading, twin] = [written.join(' '), ''].map((attribute) => {
					const fixture = render(
						`<div><${name} ${state} ${attribute} data-host>${content}</${name}></div>`,
					)
					const host = requireValue(fixture.querySelector<HTMLElement>('[data-host]'))
					const shown = [...host.querySelectorAll('.tab-pane')].filter(
						(pane) => readStyle(pane, 'visibility') === 'visible',
					)
					const box = [host.offsetWidth, host.offsetHeight].join()
					fixture.remove()
					return { shown: shown.map((pane) => pane.textContent).join(), box }
				})
				const { shown, box } = requireValue(reading)
				return {
					subject,
					observed: {
						shown:
							shown === (subject.authored === 'absent' ? '' : subject.authored)
								? 'authored'
								: shown,
						box: box === requireValue(twin).box ? 'held' : 'moved',
					},
				}
			})
			plain.release()
			return readings
		})
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
		expect(
			scanMatrixCases(replaceMatrixOutcome(matrix, 'state-14', 'shown', 'first'), cases),
		).not.toHaveLength(0)
	})

	it('shows the resting pane of a stated control on a page without script, beside a tabpanel level that scriptless unstacks', async () => {
		const unwrapped = scriptless.replace('@media (scripting: none)', '@media all')
		expect(unwrapped).not.toBe(scriptless)
		expect(scriptless).toContain('.tab-content.level > .tab-pane[role=tabpanel]')
		for (const text of [bootstrap, styles, unwrapped]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			'<div class="p-3"><button type="submit" class="btn btn-primary" aria-busy="false" data-scriptless="submit"><span class="tab-content level"><span class="tab-pane">Save</span><span class="tab-pane">Saving</span></span></button><div class="tab-content level" data-scriptless="panels"><div class="tab-pane active" role="tabpanel">Panel one</div><div class="tab-pane" role="tabpanel">Panel two</div></div></div>',
		)
		teardown.add(() => fixture.remove())
		await waitForPaint()
		const submit = requireValue(fixture.querySelector<HTMLElement>('[data-scriptless="submit"]'))
		const submitPanes = [...requireValue(submit.querySelector('.level')).children]
		const tabPanels = [
			...requireValue(fixture.querySelector<HTMLElement>('[data-scriptless="panels"]')).children,
		]
		// The unwrapped scriptless sheet unstacks role="tabpanel" panes while leaving the control's resting pane alone.
		expect(tabPanels.map((pane) => readStyle(pane, 'visibility'))).toEqual(['visible', 'visible'])
		expect(submitPanes.map((pane) => readStyle(pane, 'visibility'))).toEqual(['visible', 'hidden'])
		expect(page.getByRole('button', { name: 'Save', exact: true }).element()).toBe(submit)
	})

	it('holds a level wizard at its tallest step with hidden steps displayed in the cell, keeps hidden steps out of the tab order and tree, inherits hidden ancestors, and bounds wide steps', async () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(WIZARD_MARKUP)
		teardown.add(() => fixture.remove())
		const wrapper = requireValue(fixture.querySelector<HTMLElement>('[data-wizard-level]'))
		const steps = [
			...wrapper.querySelectorAll<HTMLFieldSetElement>('fieldset[data-vn-wizard-step]'),
		]
		const states = [true, false].map((level) => {
			wrapper.classList.toggle(LEVEL, level)
			return [0, 1, 2].map((active) => {
				for (const [index, step] of steps.entries()) step.hidden = index !== active
				return {
					height: Math.round(wrapper.getBoundingClientRect().height),
					display: steps.map((step) => readStyle(step, 'display')),
					visibility: steps.map((step) => readStyle(step, 'visibility')),
					boxes: steps.map((step) => {
						const { top, left, width, height } = step.getBoundingClientRect()
						return [Math.round(top), Math.round(left), Math.round(width), Math.round(height)]
					}),
				}
			})
		})
		const [levelled, plain] = states
		expect(
			requireValue(levelled).map(({ height, display, visibility }) => ({
				height,
				display,
				visibility,
			})),
		).toEqual([
			{
				height: 320,
				display: ['block', 'block', 'block'],
				visibility: ['visible', 'hidden', 'hidden'],
			},
			{
				height: 320,
				display: ['block', 'block', 'block'],
				visibility: ['hidden', 'visible', 'hidden'],
			},
			{
				height: 320,
				display: ['block', 'block', 'block'],
				visibility: ['hidden', 'hidden', 'visible'],
			},
		])
		const firstBoxes = requireValue(requireValue(levelled)[0]).boxes
		expect(new Set(firstBoxes.map((box) => box.join(' '))).size).toBe(1)
		for (const entry of requireValue(levelled)) expect(entry.boxes).toEqual(firstBoxes)
		expect(
			requireValue(plain).map(({ height, display, visibility }) => ({
				height,
				display,
				visibility,
			})),
		).toEqual([
			{
				height: 120,
				display: ['block', 'none', 'none'],
				visibility: ['visible', 'visible', 'visible'],
			},
			{
				height: 320,
				display: ['none', 'block', 'none'],
				visibility: ['visible', 'visible', 'visible'],
			},
			{
				height: 220,
				display: ['none', 'none', 'block'],
				visibility: ['visible', 'visible', 'visible'],
			},
		])

		// Hidden steps leave the tab order and the accessibility tree, beside a planted visible control.
		wrapper.classList.add(LEVEL)
		for (const [index, step] of steps.entries()) step.hidden = index !== 1
		const before = requireValue(fixture.querySelector<HTMLElement>('button'))
		const accessibility: unknown[] = []
		for (const planted of [false, true]) {
			const visible = planted
				? adoptSheet('.level > fieldset[data-vn-wizard-step][hidden] { visibility: visible }')
				: undefined
			try {
				before.focus()
				const stops = await walkFocus((element) => element.textContent === 'After')
				accessibility.push({
					stops: stops.map((element) => element.textContent),
					groups: ['Short', 'Tall', 'Middle'].filter(
						(name) => page.getByRole('group', { name, exact: true }).elements().length > 0,
					),
					actions: ['Short action', 'Tall action', 'Middle action'].filter(
						(name) => page.getByRole('button', { name, exact: true }).elements().length > 0,
					),
				})
			} finally {
				visible?.release()
			}
		}
		expect(accessibility).toEqual([
			{ stops: ['Before', 'Tall action', 'After'], groups: ['Tall'], actions: ['Tall action'] },
			{
				stops: ['Before', 'Short action', 'Tall action', 'Middle action', 'After'],
				groups: ['Short', 'Tall', 'Middle'],
				actions: ['Short action', 'Tall action', 'Middle action'],
			},
		])

		// A hidden ancestor keeps the shown step hidden until the ancestor shows.
		const concealed = render(`<div style="visibility: hidden">${WIZARD_MARKUP}</div>`)
		teardown.add(() => concealed.remove())
		const concealedSteps = [
			...concealed.querySelectorAll<HTMLFieldSetElement>('fieldset[data-vn-wizard-step]'),
		]
		expect(concealedSteps.map((step) => readStyle(step, 'visibility'))).toEqual([
			'hidden',
			'hidden',
			'hidden',
		])
		requireValue(concealed.querySelector<HTMLElement>('div')).style.visibility = 'visible'
		expect(concealedSteps.map((step) => readStyle(step, 'visibility'))).toEqual([
			'visible',
			'hidden',
			'hidden',
		])

		// A wide scrolling step stays inside the wrapper's inline size.
		const tallStep = requireValue(steps[1])
		requireValue(tallStep.querySelector('div')).innerHTML =
			'<div style="overflow-x: auto"><div style="inline-size: 2000px; block-size: 300px"></div></div>'
		const scroller = requireValue(tallStep.querySelector<HTMLElement>('[style*="overflow-x"]'))
		for (const active of [0, 1]) {
			for (const [index, step] of steps.entries()) step.hidden = index !== active
			expect(
				[wrapper, tallStep, scroller].map((element) =>
					Math.round(element.getBoundingClientRect().width),
				),
			).toEqual([480, 480, 480])
		}
	})

	it('stands each modal-footer of a flex-column fieldset wizard step at the bottom of the shared level cell', () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(WIZARD_MODAL_MARKUP)
		teardown.add(() => fixture.remove())
		const form = requireValue(fixture.querySelector<HTMLElement>('form'))
		const wrapper = requireValue(fixture.querySelector<HTMLElement>('[data-wizard-level]'))
		const steps = [
			...wrapper.querySelectorAll<HTMLFieldSetElement>('fieldset[data-vn-wizard-step]'),
		]
		const footers = steps.map((step) =>
			requireValue(step.querySelector<HTMLElement>('.modal-footer')),
		)
		const settled = [true, false].map((level) => {
			wrapper.classList.toggle(LEVEL, level)
			return [0, 1, 2].map((active) => {
				for (const [index, step] of steps.entries()) step.hidden = index !== active
				const formBox = form.getBoundingClientRect()
				const wrapperBox = wrapper.getBoundingClientRect()
				const footerBox = requireValue(footers[active]).getBoundingClientRect()
				return {
					formHeight: Math.round(formBox.height),
					wrapperHeight: Math.round(wrapperBox.height),
					wrapperBottom: Math.round(wrapperBox.bottom),
					footerTop: Math.round(footerBox.top),
					footerBottom: Math.round(footerBox.bottom),
					shownDisplay: readStyle(requireValue(steps[active]), 'display'),
					hiddenDisplays: steps
						.filter((_, index) => index !== active)
						.map((step) => readStyle(step, 'display')),
				}
			})
		})
		const [levelled, plain] = settled
		const first = requireValue(requireValue(levelled)[0])
		for (const entry of requireValue(levelled)) {
			expect([entry.formHeight, entry.wrapperHeight, entry.footerTop, entry.footerBottom]).toEqual([
				first.formHeight,
				first.wrapperHeight,
				first.footerTop,
				first.wrapperBottom,
			])
			expect([entry.shownDisplay, entry.hiddenDisplays]).toEqual(['flex', ['block', 'block']])
		}
		// Without `level`, the shorter steps lift the footer above the tallest step's footer edge.
		expect(requireValue(plain).map(({ footerTop }) => footerTop)).not.toEqual([
			first.footerTop,
			first.footerTop,
			first.footerTop,
		])
		expect(requireValue(requireValue(plain)[0]).footerTop).toBeLessThan(
			requireValue(requireValue(plain)[1]).footerTop,
		)
	})
})

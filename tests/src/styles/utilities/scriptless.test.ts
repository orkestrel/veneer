import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import partial from '../../../../src/styles/utilities/_scriptless.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import { adoptSheet, render } from '@orkestrel/test/browser'
import { afterEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { flattenRules, readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()
// Each panel that stays closed without script, under the words the rendered case reads it by.
const PANELS = [
	'<div class="collapse" data-part="collapse">Gate 4</div>',
	'<div class="accordion"><div class="accordion-item"><div class="accordion-collapse collapse" data-part="accordion">Gate 4</div></div></div>',
	'<div class="tab-content"><div class="tab-pane show active">Gate 3</div><div class="tab-pane fade" data-part="pane">Gate 4</div></div>',
	'<div class="tab-content level"><div class="tab-pane active" role="tabpanel" data-part="level active">Gate 3</div><div class="tab-pane fade" role="tabpanel" data-part="level pane">Gate 4</div></div>',
	'<div class="level"><fieldset data-vn-wizard-step data-part="level step"><legend>Route</legend>Gate 3</fieldset><fieldset data-vn-wizard-step hidden data-part="level hidden step"><legend>Carrier</legend>Gate 4</fieldset></div>',
]
// Each control that only script answers.
const CONTROLS = [
	'<button type="button" class="btn btn-body" data-bs-toggle="collapse" data-part="toggle">Hours</button>',
	'<button type="button" class="btn btn-body d-block" data-bs-toggle="modal" data-part="toggle under d-block">Hours</button>',
	'<button type="button" class="nav-link" data-bs-toggle="tab" data-part="tab">Hours</button>',
	'<button type="button" class="btn btn-body" data-bs-dismiss="alert" data-part="dismiss">Close</button>',
	'<button type="button" class="btn btn-body" data-vn-confirm data-part="confirm">Remove</button>',
	'<button type="button" class="btn btn-body" data-vn-menu data-part="menu">Actions</button>',
	'<button type="button" class="btn btn-body" commandfor="log" command="--copy" data-part="command">Copy</button>',
	'<span data-vn-separator data-part="separator">|</span>',
]
// What the browser answers itself, a panel its author hides, and stacked copies of one label.
const KEPT = [
	'<button type="submit" class="btn btn-body" data-vn-confirm data-part="submit">Send</button>',
	'<button type="reset" class="btn btn-body" data-vn-confirm data-part="reset">Clear</button>',
	'<button type="button" class="btn btn-body" commandfor="log" command="show-modal" data-part="native command">Open</button>',
	'<a href="#log" data-bs-toggle="tooltip" title="Log" data-part="tooltip">Log</a>',
	'<div class="collapse show" data-bs-toggle="false" data-part="open panel">Gate 4</div>',
	'<div class="collapse d-none" data-part="collapse under d-none">Gate 4</div>',
	'<div class="tab-content level"><div class="tab-pane active">Copy</div><div class="tab-pane" data-part="swap">Copied</div></div>',
	'<nav class="navbar navbar-expand-lg"><div class="collapse navbar-collapse" data-part="navbar">Lanes</div></nav>',
]
const MARKUP = `${[...PANELS, ...CONTROLS, ...KEPT].join('')}<pre id="log">Berth 7</pre>`

describe('script preference utilities', () => {
	afterEach(() => teardown.destroy())

	it('writes the script preference partial in one utilities block under the script condition alone, beside a planted bootstrap control', () => {
		const control = partial.replace('@layer utilities', '@layer bootstrap')
		expect(control).not.toBe(partial)
		const readings = [partial, control].map((text) => {
			const adopted = adoptSheet(text)
			try {
				return {
					blocks: readAtPlacement(adopted.sheet).filter(({ keyword }) => keyword === '@layer'),
					layers: [...new Set(readPlacement(adopted.sheet).map(({ layer }) => layer))],
					conditions: [...new Set(flattenRules(adopted.sheet).map(({ context }) => context))],
				}
			} finally {
				adopted.release()
			}
		})
		expect(readings).toEqual(
			['utilities', 'bootstrap'].map((name) => ({
				blocks: [{ keyword: '@layer', name, layer: undefined }],
				layers: [name],
				conditions: ['@media (scripting: none)'],
			})),
		)
	})

	it.each([
		['a closed collapse and a closed accordion panel', '[class~="collapse"]', 'display: block'],
		['the panes of a tab content', '[class~="tab-pane"]', 'display: block'],
		[
			'the steps of a level wizard',
			'.level > fieldset[data-vn-wizard-step]',
			'grid-row-start: auto',
		],
		[
			'the steps of a level wizard',
			'.level > fieldset[data-vn-wizard-step]',
			'visibility: inherit',
		],
		['a Bootstrap toggle', '[data-bs-toggle="collapse"]', 'display: none !important'],
		['a dismiss button', '[data-bs-dismiss]', 'display: none !important'],
		['a two-press button', '[data-vn-confirm]', 'display: none !important'],
		['a menu toggle', '[data-vn-menu]', 'display: none !important'],
		['a separator', '[data-vn-separator]', 'display: none !important'],
		['a command of Veneer', '[command^="--"]', 'display: none !important'],
	])('declares the paint of %s without script', (_part, selector, declaration) => {
		const adopted = adoptSheet(partial)
		teardown.add(() => adopted.release())
		expect(
			flattenRules(adopted.sheet)
				.filter((rule) => rule.selector.replaceAll("'", '"').includes(selector))
				.flatMap(({ declarations }) =>
					declarations.map(
						({ property, value, important }) =>
							`${property}: ${value}${important ? ' !important' : ''}`,
					),
				),
		).toContain(declaration)
	})

	it('changes nothing while the page runs script', () => {
		const base = adoptSheet(bootstrap)
		teardown.add(() => base.release())
		const fixture = render(MARKUP)
		teardown.add(() => fixture.remove())
		expect(matchMedia('(scripting: none)').matches).toBe(false)
		// The same sheet without the rules, which no condition lets apply.
		const without = styles.replace(/\(scripting:\s*none\)/gu, '(max-width: 0px)')
		const readings = [without, styles].map((text) => {
			const adopted = adoptSheet(text)
			try {
				return [...fixture.querySelectorAll('[data-part]')].map((part) => {
					const { display, opacity, visibility } = getComputedStyle(part)
					return `${part.getAttribute('data-part')}: ${display} ${visibility} ${opacity}`
				})
			} finally {
				adopted.release()
			}
		})
		expect(without).not.toBe(styles)
		expect(readings[1]).toStrictEqual(readings[0])
	})

	it('shows each closed panel and removes each control that only script answers, in a frame without script', async () => {
		const original = { width: innerWidth, height: innerHeight }
		teardown.add(() => page.viewport(original.width, original.height))
		await page.viewport(1100, 800)
		const readings = []
		for (const width of [390, 1000]) {
			const frame = document.createElement('iframe')
			// Without `allow-scripts`, the frame runs no script, and the page still reads its styles.
			frame.setAttribute('sandbox', 'allow-same-origin')
			frame.width = String(width)
			frame.srcdoc = `<!doctype html><style>${bootstrap}</style><style>${styles}</style>${MARKUP}<script>document.body.id = 'ran'</script>`
			const loaded = new Promise((resolve) => {
				frame.addEventListener('load', resolve, { once: true })
			})
			document.body.append(frame)
			teardown.add(() => frame.remove())
			await loaded
			const realm = requireValue(frame.contentWindow)
			const inner = requireValue(frame.contentDocument)
			expect([inner.body.id, realm.matchMedia('(scripting: none)').matches]).toEqual(['', true])
			const [first, second] = ['level active', 'level pane'].map((part) =>
				requireValue(inner.querySelector(`[data-part="${part}"]`)).getBoundingClientRect(),
			)
			// The panes of a level tab content share one cell, and each takes a row of its own here.
			expect(requireValue(second).top).toBeGreaterThanOrEqual(requireValue(first).bottom)
			const [firstStep, secondStep] = ['level step', 'level hidden step'].map((part) =>
				requireValue(inner.querySelector(`[data-part="${part}"]`)).getBoundingClientRect(),
			)
			// The steps of a level wizard share one cell under script, and stand one after another here.
			expect(requireValue(secondStep).top).toBeGreaterThanOrEqual(requireValue(firstStep).bottom)
			readings.push(
				Object.fromEntries(
					[...inner.querySelectorAll('[data-part]')].map((part) => {
						const { display, opacity, visibility } = realm.getComputedStyle(part)
						return [part.getAttribute('data-part') ?? '', `${display} ${visibility} ${opacity}`]
					}),
				),
			)
		}
		const shown = {
			...Object.fromEntries(
				[
					'collapse',
					'accordion',
					'pane',
					'level active',
					'level pane',
					'level step',
					'level hidden step',
				].map((part) => [part, 'block visible 1']),
			),
			...Object.fromEntries(
				[
					'toggle',
					'toggle under d-block',
					'tab',
					'dismiss',
					'confirm',
					'menu',
					'command',
					'separator',
				].map((part) => [part, 'none visible 1']),
			),
			submit: 'inline-block visible 1',
			reset: 'inline-block visible 1',
			'native command': 'inline-block visible 1',
			tooltip: 'inline visible 1',
			'open panel': 'block visible 1',
			'collapse under d-none': 'none visible 1',
			swap: 'block hidden 1',
		}
		// A navbar that its breakpoint expands keeps its row.
		expect(readings).toEqual([
			{ ...shown, navbar: 'block visible 1' },
			{ ...shown, navbar: 'flex visible 1' },
		])
	})
})

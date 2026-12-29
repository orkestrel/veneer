import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import themes from '../../../../dist/src/styles/themes/index.css?raw'
import onehalf from '../../../../dist/src/onehalf/index.css?raw'
import partial from '../../../../src/styles/components/_button.scss?inline'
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
} from '@orkestrel/test'
import {
	adoptSheet,
	readColorContrast,
	readPixels,
	readStyle,
	releaseMedia,
	render,
	stageMedia,
} from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { CONTRAST_LOOKS, renderContrastLook, waitForPaint } from '../../../setupBrowser.js'
import { readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()
const SIZES = ['btn-xs', 'btn-sm', '', 'btn-lg', 'btn-xl']
const LOOKS = [
	{ name: 'the default pack in light', pack: 'default', mode: 'light' },
	{ name: 'the default pack in dark', pack: 'default', mode: 'dark' },
	{ name: 'One Half in light', pack: 'onehalf', mode: 'light' },
	{ name: 'One Half in dark', pack: 'onehalf', mode: 'dark' },
] as const
const SPINNER_MARKUP = [
	'<div class="vstack gap-2">',
	'<button type="button" class="btn btn-body d-inline-flex align-items-center gap-2" aria-busy="false" data-spinner-host="button-border"><span class="spinner-border spinner-border-sm" aria-hidden="true"></span><span>Save</span></button>',
	'<button type="button" class="btn btn-body d-inline-flex align-items-center gap-2" aria-busy="false" data-spinner-host="button-grow"><span class="spinner-grow spinner-grow-sm" aria-hidden="true"></span><span>Sync</span></button>',
	'<form class="d-flex align-items-center gap-2" aria-busy="false" data-spinner-host="form"><span class="spinner-border spinner-border-sm" aria-hidden="true"></span><span>Form</span></form>',
	'<div class="d-flex align-items-center gap-2" aria-busy="false" data-spinner-host="row"><span class="spinner-border spinner-border-sm" aria-hidden="true"></span><span>Row</span></div>',
	'<button type="button" class="btn btn-body d-inline-flex align-items-center gap-2" data-spinner-host="unstated"><span class="spinner-border spinner-border-sm" aria-hidden="true"></span><span>Plain</span></button>',
	'<button type="button" class="btn btn-body d-inline-flex align-items-center gap-2" aria-busy="false" data-spinner-host="nested"><span><span class="spinner-border spinner-border-sm" aria-hidden="true"></span></span><span>Nested</span></button>',
	'</div>',
].join('')

describe('button components', () => {
	afterEach(async () => {
		await releaseMedia()
		teardown.destroy()
	})

	it('names the two outer sizes and writes the button component partial in one components block, beside a planted bootstrap control', () => {
		expect(CLASS_NAMES.veneer.components.btn.xs).toBe('btn-xs')
		expect(CLASS_NAMES.veneer.components.btn.xl).toBe('btn-xl')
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
		expect(readings).toEqual(
			['components', 'bootstrap'].map((name) => ({
				blocks: [{ keyword: '@layer', name, layer: undefined }],
				layers: [name],
				selectors: [
					'.btn-xs',
					'.btn-xl',
					'.btn-icon',
					'.btn-icon > span:not([class])',
					'[aria-busy="false"] > :is([class~="spinner-border"], [class~="spinner-grow"])',
				],
			})),
		)
	})

	it('hides the word of a btn-icon button in the components layer, and keeps it in the name of the button', () => {
		expect(CLASS_NAMES.veneer.components.btn.icon).toBe('btn-icon')
		for (const text of [bootstrap, styles, themes]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const icon = '<svg width="16" height="16" aria-hidden="true"></svg>'
		const fixture = render(
			`<div class="d-flex align-items-start gap-2"><button type="button" class="btn btn-body btn-icon d-inline-flex align-items-center gap-2">${icon}<span>Print the label</span></button><button type="button" class="btn btn-body btn-icon d-inline-flex align-items-center gap-2">${icon}</button><button type="button" class="btn btn-body d-inline-flex align-items-center gap-2">${icon}<span>Send</span></button><button type="button" class="btn btn-body btn-icon d-inline-flex align-items-center gap-2" aria-label="Alerts">${icon}<span class="badge">4</span></button></div>`,
		)
		teardown.add(() => fixture.remove())
		const [hidden, bare, shown, badge] = [...fixture.querySelectorAll('button')].map((button) => ({
			button,
			word: button.querySelector('span'),
		}))
		const word = requireValue(hidden?.word)
		const button = requireValue(hidden?.button)
		expect(
			['position', 'width', 'height', 'clip-path', 'overflow'].map((property) =>
				readStyle(word, property),
			),
		).toEqual(['absolute', '1px', '1px', 'inset(50%)', 'hidden'])
		expect(page.getByRole('button', { name: 'Print the label', exact: true }).element()).toBe(
			button,
		)
		expect(readPixels(button, 'padding-left')).toBe(8)
		expect(button.getBoundingClientRect().height).toBe(
			requireValue(shown?.button).getBoundingClientRect().height,
		)
		expect(button.getBoundingClientRect().height).toBe(button.getBoundingClientRect().width)
		expect(readStyle(requireValue(badge?.word), 'position')).toBe('relative')
		// The button is as wide as one that holds no word at all.
		expect(button.getBoundingClientRect().width).toBe(
			requireValue(bare?.button).getBoundingClientRect().width,
		)
		expect(readStyle(requireValue(shown?.word), 'position')).toBe('static')
	})

	it.each(LOOKS)(
		'continues the padding, text, and height steps of btn-sm and btn-lg at both ends and never takes a smaller corner than its neighbor, in $name',
		({ pack, mode }) => {
			for (const text of [bootstrap, styles, themes, onehalf]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const fixture = render(
				`<div data-vn-theme="${pack}" data-bs-theme="${mode}">${SIZES.map((size) => `<button type="button" class="btn btn-body ${size}">Book</button>`).join('')}</div>`,
			)
			teardown.add(() => fixture.remove())
			const buttons = [...fixture.querySelectorAll('button')]
			expect(
				buttons.map((button) =>
					['padding-top', 'padding-left', 'font-size'].map((property) =>
						readPixels(button, property),
					),
				),
			).toEqual([
				[2, 4, 12],
				[4, 8, 14],
				[6, 12, 16],
				[8, 16, 20],
				[10, 20, 24],
			])
			expect(buttons.map((button) => button.getBoundingClientRect().height)).toEqual([
				24, 31, 38, 48, 58,
			])
			const corners = buttons.map((button) => readPixels(button, 'border-top-left-radius'))
			expect(corners).toEqual(corners.toSorted((first, second) => first - second))
			expect(corners[0]).toBe(corners[1])
			expect(requireValue(corners[4])).toBeGreaterThan(requireValue(corners[3]))
			// The size classes set geometry alone, so every size wears one paint.
			expect(new Set(buttons.map((button) => readStyle(button, 'background-color'))).size).toBe(1)
		},
	)

	it('keeps the light fill of btn-light in the dark mode, where btn-body turns with the mode, in the default pack and One Half', () => {
		for (const text of [bootstrap, styles, themes, onehalf]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			LOOKS.map(
				({ pack, mode }) =>
					`<div data-vn-theme="${pack}" data-bs-theme="${mode}" data-look="${pack} ${mode}"><button type="button" class="btn btn-light">Book</button><button type="button" class="btn btn-body">Book</button></div>`,
			).join(''),
		)
		teardown.add(() => fixture.remove())
		// A light fill holds black at a higher ratio than white.
		expect(
			Array.from(fixture.querySelectorAll('[data-look]'), (look) => [
				look.getAttribute('data-look'),
				...Array.from(
					look.querySelectorAll('button'),
					(button) =>
						readColorContrast(button, 'rgb(0, 0, 0)') >
						readColorContrast(button, 'rgb(255, 255, 255)'),
				),
			]),
		).toEqual([
			['default light', true, true],
			['default dark', true, false],
			['onehalf light', true, true],
			['onehalf dark', true, false],
		])
	})

	it.each(CONTRAST_LOOKS)(
		'hides a direct-child spinner under aria-busy="false" while keeping its box across button, form, and row hosts, and leaves unstated and nested spinners visible in $name',
		async (look) => {
			for (const text of [bootstrap, styles, themes, onehalf]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const fixture = renderContrastLook(look, '', SPINNER_MARKUP)
			teardown.add(() => fixture.remove())
			const surface = requireValue(fixture.querySelector('[data-surface="body"]'))
			await waitForPaint()

			for (const key of ['button-border', 'button-grow', 'form', 'row'] as const) {
				const host = requireValue(
					surface.querySelector<HTMLElement>(`[data-spinner-host="${key}"]`),
				)
				const spinner = requireValue(
					host.querySelector<HTMLElement>('.spinner-border, .spinner-grow'),
				)
				const restHost = host.getBoundingClientRect()
				const restBox = [spinner.offsetWidth, spinner.offsetHeight]
				expect(readStyle(spinner, 'visibility')).toBe('hidden')
				expect(spinner.offsetWidth).toBeGreaterThan(0)
				expect(spinner.offsetHeight).toBeGreaterThan(0)
				host.setAttribute('aria-busy', 'true')
				await waitForPaint()
				const busyHost = host.getBoundingClientRect()
				expect(readStyle(spinner, 'visibility')).toBe('visible')
				expect([spinner.offsetWidth, spinner.offsetHeight]).toEqual(restBox)
				expect([busyHost.width, busyHost.height]).toEqual([restHost.width, restHost.height])
				host.setAttribute('aria-busy', 'false')
				await waitForPaint()
				expect(readStyle(spinner, 'visibility')).toBe('hidden')
			}

			for (const key of ['unstated', 'nested'] as const) {
				const host = requireValue(
					surface.querySelector<HTMLElement>(`[data-spinner-host="${key}"]`),
				)
				const spinner = requireValue(
					host.querySelector<HTMLElement>('.spinner-border, .spinner-grow'),
				)
				expect(readStyle(spinner, 'visibility')).toBe('visible')
			}
		},
	)

	it('shows a spinner as state.md rules for each host, attribute, value, and place of the spinner, with and without forced colors', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('state', stateMatrix),
			(row) => row.section === 'Spinner',
		)
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const hosts: Readonly<Record<string, readonly [name: string, state: string]>> = {
			button: ['button', 'type="button" class="btn btn-body"'],
			a: ['a', 'href="#load" class="btn btn-body"'],
			'role-button': ['span', 'role="button" class="btn btn-body"'],
			form: ['form', 'class="d-flex"'],
			row: ['div', 'class="d-flex"'],
			region: ['section', 'class="d-flex" aria-label="Loads"'],
		}
		const values: Readonly<Record<string, string>> = { off: 'false', on: 'true', other: 'mixed' }
		const cases: MatrixCase[] = []
		for (const forced of ['off', 'active']) {
			await stageMedia({ forced: forced === 'active' })
			// A style rule reads the attribute alone, so one source stands for each part that writes it.
			const axes = {
				source: ['page'],
				host: Object.keys(hosts),
				part: ['spinner-border', 'spinner-grow'],
				mode: ['light', 'dark'],
				forced: [forced],
			}
			for (const subject of [
				...buildMatrixSubjects({ ...axes, attribute: ['aria-busy'], value: Object.keys(values) }),
				...buildMatrixSubjects({
					...axes,
					attribute: ['aria-pressed', 'aria-expanded'],
					value: ['off', 'on'],
				}),
				...buildMatrixSubjects({ ...axes, attribute: ['unset'], value: ['absent'] }),
				...buildMatrixSubjects({
					...axes,
					attribute: ['aria-busy'],
					value: ['off', 'on'],
					part: ['nested-spinner'],
				}),
			]) {
				const [name, state] = requireValue(hosts[String(subject.host)])
				const spinner = `<span class="${subject.part === 'spinner-grow' ? 'spinner-grow' : 'spinner-border'}" aria-hidden="true" data-spinner></span>`
				const content = subject.part === 'nested-spinner' ? `<span>${spinner}</span>` : spinner
				const value = `${subject.attribute}="${values[String(subject.value)]}"`
				const [stated, twin] = [subject.attribute === 'unset' ? '' : value, ''].map((attribute) => {
					const fixture = render(
						`<div data-bs-theme="${subject.mode}"><${name} ${state} ${attribute} data-host>${content}<span>Load</span></${name}></div>`,
					)
					const part = requireValue(fixture.querySelector<HTMLElement>('[data-spinner]'))
					const host = requireValue(fixture.querySelector<HTMLElement>('[data-host]'))
					const shown = readStyle(part, 'visibility')
					const box = [host, part].map(({ offsetWidth, offsetHeight }) => [
						offsetWidth,
						offsetHeight,
					])
					fixture.remove()
					return { shown, box: box.join() }
				})
				cases.push({
					subject,
					observed: {
						spinner: requireValue(stated).shown,
						box: requireValue(stated).box === requireValue(twin).box ? 'held' : 'moved',
					},
				})
			}
		}
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
		expect(
			scanMatrixCases(replaceMatrixOutcome(matrix, 'state-4', 'spinner', 'hidden'), cases),
		).not.toHaveLength(0)
	})

	it('hides and shows a direct-child spinner from aria-busy without shifting its box under forced colors', async () => {
		for (const text of [bootstrap, styles, themes]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		await stageMedia({ forced: true })
		const fixture = render(`<div class="bg-body text-body p-3">${SPINNER_MARKUP}</div>`)
		teardown.add(() => fixture.remove())
		await waitForPaint()
		const host = requireValue(
			fixture.querySelector<HTMLElement>('[data-spinner-host="button-border"]'),
		)
		const spinner = requireValue(host.querySelector<HTMLElement>('.spinner-border'))
		// The offset box leaves out the turn of the animation, which a bounding box takes in.
		const rest = [spinner.offsetWidth, spinner.offsetHeight]
		expect(readStyle(spinner, 'visibility')).toBe('hidden')
		host.setAttribute('aria-busy', 'true')
		await waitForPaint()
		expect(readStyle(spinner, 'visibility')).toBe('visible')
		expect([spinner.offsetWidth, spinner.offsetHeight]).toEqual(rest)
	})
})

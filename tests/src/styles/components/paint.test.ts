import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import themes from '../../../../dist/src/styles/themes/index.css?raw'
import partial from '../../../../src/styles/components/_paint.scss?inline'
import pack from '../../../fixtures/styles/paint.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import {
	adoptSheet,
	driveHold,
	matchesColor,
	readContrast,
	readStyle,
	readToken,
	releaseMedia,
	releasePointer,
	render,
	stageMedia,
	waitForAnimations,
} from '@orkestrel/test/browser'
import { afterEach, describe, expect, it } from 'vitest'
import { userEvent } from 'vitest/browser'
import {
	CONTRAST_LOOKS,
	collectOwnedElements,
	readOwnedInks,
	readOwnedState,
	readPaintStates,
	renderContrastLook,
	renderSurfaceLook,
	walkTabRings,
} from '../../../setupBrowser.js'
import {
	THEME_KEYS,
	buildPaintRows,
	readAtPlacement,
	readPlacement,
	readSequences,
} from '../../../setupStyles.js'

const teardown = createTeardown()
const ROWS = buildPaintRows()
const GUARD = ':not(.is-valid, .is-invalid, .was-validated :valid, .was-validated :invalid)'
const SUBJECTS = ROWS.map(
	({ subject }, index) => `<div class="${subject}" data-row="${index}"></div>`,
).join('')
const TEXT =
	'<p class="blockquote-footer">Harbor log</p><div class="form-floating"><input class="form-control" id="paint-name" placeholder="Name" disabled><label for="paint-name">Name</label></div><div class="form-floating"><select class="form-select" id="paint-choice" disabled><option>Pier</option></select><label for="paint-choice">Choice</label></div>'
// The five enabled floating labels Bootstrap paints at its rest opacity, and one disabled label
// beside them, which the label rule leaves to the disabled ink.
const LABELS =
	'<div class="form-floating"><input class="form-control" id="paint-empty" placeholder="Empty"><label for="paint-empty">Empty</label></div><div class="form-floating"><input class="form-control" id="paint-filled" placeholder="Filled" value="Ada"><label for="paint-filled">Filled</label></div><div class="form-floating"><textarea class="form-control" id="paint-note" placeholder="Note">Log</textarea><label for="paint-note">Note</label></div><div class="form-floating"><select class="form-select" id="paint-pick"><option>Pier</option></select><label for="paint-pick">Pick</label></div><div class="form-floating"><input class="form-control-plaintext" id="paint-plain" placeholder="Plain" value="Ada" readonly><label for="paint-plain">Plain</label></div><div class="form-floating"><input class="form-control" id="paint-off" placeholder="Off" value="Ada" disabled><label for="paint-off">Off</label></div>'
const ENABLED = '.form-floating > :enabled ~ label'
const DISABLED = '.form-floating > :disabled ~ label'
const INKS = THEME_KEYS.flatMap((key) => [
	[`btn btn-${key}`, '--bs-btn-color'],
	[`btn btn-${key}`, '--bs-btn-hover-color'],
	[`btn btn-${key}`, '--bs-btn-active-color'],
	[`btn btn-${key}`, '--bs-btn-disabled-color'],
	[`btn btn-outline-${key}`, '--bs-btn-hover-color'],
	[`btn btn-outline-${key}`, '--bs-btn-active-color'],
]).concat([
	['dropdown-menu', '--bs-dropdown-link-active-color'],
	['nav nav-pills', '--bs-nav-pills-link-active-color'],
	['pagination', '--bs-pagination-active-color'],
	['list-group', '--bs-list-group-active-color'],
	['progress', '--bs-progress-bar-color'],
])
// A light navbar, a `navbar-dark` navbar, and a navbar that carries its own dark mode, each with a
// link and navbar text, which Bootstrap paints from `--bs-navbar-color`.
const NAVBARS = [
	'<nav class="navbar" data-navbar="light">',
	'<nav class="navbar navbar-dark" data-navbar="dark-class">',
	'<nav class="navbar" data-bs-theme="dark" data-navbar="dark-theme">',
]
	.map(
		(open) =>
			`${open}<ul class="navbar-nav"><li class="nav-item"><a class="nav-link" href="#harbor">Harbor</a></li></ul><span class="navbar-text">Docked</span></nav>`,
	)
	.join('')
// The controls whose focus ring Bootstrap draws and the paint partial re-expresses, in Tab order.
const NAMES = ['Berth', 'Pier', 'Ready', 'Dock', 'Next', 'Shipping', 'Close', 'Send', 'Menu']
const STATES =
	'<input class="form-control" data-state="control"><select class="form-select" data-state="select"><option>Pier</option></select><input type="checkbox" class="form-check-input" data-state="focus" aria-label="Focus"><input type="checkbox" class="form-check-input" data-state="checked" checked aria-label="Checked"><input type="radio" class="form-check-input" data-state="radio" checked aria-label="Radio"><input type="checkbox" class="form-check-input" data-state="mixed" aria-label="Mixed"><input class="form-control is-invalid" data-state="invalid"><form class="was-validated"><input type="checkbox" class="form-check-input" data-state="valid" checked aria-label="Valid"><input type="checkbox" class="form-check-input" data-state="disabled" checked disabled aria-label="Disabled"></form><input type="range" class="form-range" data-state="range" aria-label="Range"><input type="range" class="form-range" data-state="inert" disabled aria-label="Inert">'

describe('paint components', () => {
	afterEach(() => teardown.destroy())

	it('writes the paint component partial in one components block, beside a planted bootstrap control', () => {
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
			'.btn[aria-disabled="true"]:not(.disabled, :disabled), .btn[aria-busy="true"]:not(.disabled, :disabled)',
			'.btn',
			...THEME_KEYS.flatMap((key) => [`.btn-${key}`, `.btn-outline-${key}`, `.table-${key}`]),
			'.btn-link',
			'.dropdown-menu',
			'.dropdown-menu:not(.dropdown-menu-dark)',
			'.nav-pills',
			'.pagination',
			'.list-group',
			'.progress, .progress-stacked',
			'.accordion',
			'.btn-close',
			'.nav-link:focus-visible',
			'.navbar',
			'.navbar-toggler:focus',
			'.navbar:not(.navbar-dark, [data-bs-theme="dark"])',
			'.form-floating > label',
			'.blockquote-footer, .form-floating > :disabled ~ label, .form-floating > .form-control:disabled ~ label',
			`.form-control:focus${GUARD}, .form-select:focus${GUARD}, .form-check-input:focus${GUARD}`,
			`.form-check-input:checked${GUARD}, .form-check-input[type="checkbox"]:indeterminate${GUARD}`,
			'.form-range::-webkit-slider-thumb',
			'.form-range::-webkit-slider-thumb:active',
			'.form-range:disabled::-webkit-slider-thumb',
			'.form-range:focus::-webkit-slider-thumb',
			'.was-validated .form-control:valid, .form-control.is-valid',
			'.was-validated .form-control:invalid, .form-control.is-invalid',
			'.was-validated .form-select:valid:not([multiple]):not([size]), .was-validated .form-select:valid:not([multiple])[size="1"], .form-select.is-valid:not([multiple]):not([size]), .form-select.is-valid:not([multiple])[size="1"]',
			'.was-validated .form-select:invalid:not([multiple]):not([size]), .was-validated .form-select:invalid:not([multiple])[size="1"], .form-select.is-invalid:not([multiple]):not([size]), .form-select.is-invalid:not([multiple])[size="1"]',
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

	it("resolves every re-expressed paint to Bootstrap's value with no pack in light and dark, beside a planted wrong default", () => {
		const fixture = render(
			`<div data-mode="light">${SUBJECTS}${TEXT}</div><div data-mode="dark" data-bs-theme="dark">${SUBJECTS}${TEXT}</div>`,
		)
		teardown.add(() => fixture.remove())
		const planted = '@layer theme { :where(:root) { --vn-btn-primary-hover-bg: #010203; } }'
		const readings = [[bootstrap], [bootstrap, styles], [bootstrap, styles, planted]].map(
			(texts) => {
				const sheets = texts.map((text) => adoptSheet(text))
				try {
					return Array.from(fixture.children).flatMap((mode) => [
						...ROWS.map(
							({ property }, index) =>
								`${property} ${readToken(requireValue(mode.querySelector(`[data-row="${index}"]`)), property)}`,
						),
						...Array.from(
							mode.querySelectorAll('.blockquote-footer, label'),
							(element) => `color ${readStyle(element, 'color')}`,
						),
					])
				} finally {
					for (const sheet of sheets) sheet.release()
				}
			},
		)
		const alone = requireValue(readings[0])
		const added = requireValue(readings[1])
		const wrong = requireValue(readings[2])
		expect(alone).toHaveLength((ROWS.length + 3) * 2)
		expect(added).toEqual(alone)
		const hover = ROWS.findIndex(
			({ subject, property }) => subject === 'btn btn-primary' && property === '--bs-btn-hover-bg',
		)
		expect(
			wrong.flatMap((reading, index) => (reading === alone[index] ? [] : [[index, reading]])),
		).toEqual([
			[hover, '--bs-btn-hover-bg #010203'],
			[ROWS.length + 3 + hover, '--bs-btn-hover-bg #010203'],
		])
	})

	it("paints every enabled floating label at Bootstrap's own color with no pack in light, dark, and an opposite-mode section, beside a planted root default that moves them but not the disabled label", () => {
		const fixture = render(
			`<div data-mode="light">${LABELS}<div data-bs-theme="dark">${LABELS}</div></div><div data-mode="dark" data-bs-theme="dark">${LABELS}<div data-bs-theme="light">${LABELS}</div></div>`,
		)
		teardown.add(() => fixture.remove())
		const planted = '@layer theme { :where(:root) { --vn-form-floating-label-opacity: 0.5; } }'
		const labels = Array.from(fixture.querySelectorAll('label'))
		const readings = [[bootstrap], [bootstrap, styles], [bootstrap, styles, planted]].map(
			(texts) => {
				const sheets = texts.map((text) => adoptSheet(text))
				try {
					return labels.map((label) => readStyle(label, 'color'))
				} finally {
					for (const sheet of sheets) sheet.release()
				}
			},
		)
		const alone = requireValue(readings[0])
		const added = requireValue(readings[1])
		const moved = requireValue(readings[2])
		// Five enabled labels and one disabled label, in each of four scopes.
		expect(alone).toHaveLength(24)
		expect(added).toEqual(alone)
		const enabled = labels.flatMap((label, index) =>
			requireValue(label.previousElementSibling).matches(':enabled') ? [index] : [],
		)
		expect(enabled).toHaveLength(20)
		// Bootstrap paints an enabled label at 0.65 of the scope's own body color, so the island keeps its mode's ink.
		expect(enabled.every((index) => requireValue(alone[index]).endsWith(', 0.65)'))).toBe(true)
		expect(new Set(enabled.map((index) => alone[index])).size).toBe(2)
		expect(moved.flatMap((reading, index) => (reading === alone[index] ? [] : [index]))).toEqual(
			enabled,
		)
		expect(enabled.every((index) => requireValue(moved[index]).endsWith(', 0.5)'))).toBe(true)
	})

	it("paints every navbar link and text as Bootstrap does with no pack in light, dark, and opposite-mode sections, and keeps navbar-dark and a dark-mode navbar on Bootstrap's own ink, beside a planted root default that moves the light navbars alone", () => {
		const markup = `<div data-mode="light">${NAVBARS}<div data-bs-theme="dark">${NAVBARS}</div></div><div data-mode="dark" data-bs-theme="dark">${NAVBARS}<div data-bs-theme="light">${NAVBARS}</div></div>`
		const planted = '@layer theme { :where(:root) { --vn-navbar-opacity: 0.5; } }'
		// Each reading mounts its own nodes, because Chromium can keep a link's resolved color when a
		// custom property it reads changes in place.
		const readings = [[bootstrap], [bootstrap, styles], [bootstrap, styles, planted]].map(
			(texts) => {
				const sheets = texts.map((text) => adoptSheet(text))
				const fixture = render(markup)
				try {
					return Array.from(fixture.querySelectorAll('.nav-link, .navbar-text'), (element) => ({
						navbar: requireValue(element.closest<HTMLElement>('[data-navbar]')).dataset.navbar,
						color: readStyle(element, 'color'),
					}))
				} finally {
					fixture.remove()
					for (const sheet of sheets) sheet.release()
				}
			},
		)
		const alone = requireValue(readings[0])
		const added = requireValue(readings[1])
		const moved = requireValue(readings[2])
		// A link and a text in each of three navbars, in each of four scopes.
		expect(alone).toHaveLength(24)
		expect(added).toEqual(alone)
		// Bootstrap paints a light navbar at 0.65 of the scope's own emphasis color, so the opposite-mode
		// section keeps its mode's ink, and paints both dark navbars in its fixed white ink.
		const light = alone.flatMap(({ navbar }, index) => (navbar === 'light' ? [index] : []))
		expect(light).toHaveLength(8)
		expect(light.every((index) => requireValue(alone[index]).color.endsWith(', 0.65)'))).toBe(true)
		expect(new Set(light.map((index) => requireValue(alone[index]).color)).size).toBe(2)
		expect(
			alone.filter(({ navbar }) => navbar !== 'light').map(({ color }) => color),
		).toStrictEqual(Array.from({ length: 16 }, () => 'rgba(255, 255, 255, 0.55)'))
		expect(
			moved.flatMap(({ color }, index) =>
				color === requireValue(alone[index]).color ? [] : [index],
			),
		).toEqual(light)
		expect(light.every((index) => requireValue(moved[index]).color.endsWith(', 0.5)'))).toBe(true)
	})

	it("draws the validation icons from paint tokens, equal to Bootstrap's with no pack in light and dark, beside a pack that retunes one token", () => {
		const icons =
			'<input class="form-control is-valid"><input class="form-control is-invalid"><textarea class="form-control is-valid"></textarea><select class="form-select is-valid"><option>Pier</option></select><select class="form-select is-invalid"><option>Pier</option></select><form class="was-validated"><input class="form-control" value="x" required><input class="form-control" required></form>'
		const fixture = render(
			`<div data-mode="light">${icons}</div><div data-mode="dark" data-bs-theme="dark">${icons}</div>`,
		)
		teardown.add(() => fixture.remove())
		const planted =
			"@layer theme { :root { --vn-form-valid-icon: url(\"data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 8 8'%3e%3cpath fill='%23123456' d='M0 0h1v1z'/%3e%3c/svg%3e\"); } }"
		const readings = [[bootstrap], [bootstrap, styles], [bootstrap, styles, planted]].map(
			(texts) => {
				const sheets = texts.map((text) => adoptSheet(text))
				try {
					return Array.from(fixture.children).flatMap((mode) =>
						Array.from(mode.querySelectorAll('.form-control, .form-select'), (element) =>
							readStyle(element, 'background-image'),
						),
					)
				} finally {
					for (const sheet of sheets) sheet.release()
				}
			},
		)
		const [alone, added, retuned] = readings
		// Seven fields in two modes, each painting an icon.
		expect(requireValue(alone)).toHaveLength(14)
		expect(requireValue(alone).every((image) => image.includes('data:image/svg+xml'))).toBe(true)
		expect(added).toEqual(alone)
		// The valid token feeds the valid field, the textarea, the select, and the validated field,
		// and leaves the invalid ones as they were.
		const changed = requireValue(retuned).flatMap((image, index) =>
			image === requireValue(alone)[index] ? [] : [index % 7],
		)
		expect(changed).toEqual([0, 2, 3, 5, 0, 2, 3, 5])
		expect(requireValue(retuned).filter((image) => image.includes('%23123456'))).toHaveLength(8)
	})

	it("keeps hover, keyboard focus, press, and disabled paint equal to Bootstrap's through a real pointer and Tab", async () => {
		const variants = ['btn-primary', 'btn-warning', 'btn-outline-danger', 'btn-light', 'btn-dark']
		const fixture = render(
			variants
				.map(
					(variant) =>
						`<span tabindex="0">Before ${variant}</span><button type="button" class="btn ${variant}">Action ${variant}</button><button type="button" class="btn ${variant}" disabled>Disabled ${variant}</button>`,
				)
				.join(''),
		)
		teardown.add(() => fixture.remove())
		const readings = []
		for (const texts of [[bootstrap], [bootstrap, styles]]) {
			const sheets = texts.map((text) => adoptSheet(text))
			try {
				const states = []
				const buttons = fixture.querySelectorAll<HTMLButtonElement>('.btn:not(:disabled)')
				for (const [index, before] of fixture
					.querySelectorAll<HTMLElement>('span[tabindex]')
					.entries()) {
					const button = requireValue(buttons[index])
					await releasePointer()
					await waitForAnimations(button)
					const rest = readPaintStates(button)
					await userEvent.hover(button)
					await waitForAnimations(button)
					const hover = readPaintStates(button)
					await releasePointer()
					before.focus()
					await userEvent.tab()
					await waitForAnimations(button)
					expect(button.matches(':focus-visible')).toBe(true)
					const focus = readPaintStates(button)
					before.focus()
					await driveHold(() => button, requireValue(button.textContent))
					await waitForAnimations(button)
					expect(button.matches(':active')).toBe(true)
					const press = readPaintStates(button)
					await releasePointer()
					before.focus()
					states.push({
						rest,
						hover,
						focus,
						press,
						disabled: readPaintStates(requireValue(button.nextElementSibling)),
					})
				}
				readings.push(states)
			} finally {
				for (const sheet of sheets) sheet.release()
				await releasePointer()
			}
		}
		const [alone, added] = readings
		expect(added).toEqual(alone)
		// Each interaction reached its state: hover and keyboard focus change every variant's paint.
		expect(
			requireValue(alone).map(({ rest, hover, focus }) => [
				`${rest}` === `${hover}`,
				`${rest}` === `${focus}`,
			]),
		).toEqual(variants.map(() => [false, false]))
		expect(new Set(requireValue(alone).map(({ rest, hover }) => `${rest} ${hover}`)).size).toBe(
			variants.length,
		)
	})

	it('paints focus, checked, indeterminate, and range states from tokens and keeps validation paint, beside the partial with its guard removed', async () => {
		const unguarded = styles.replaceAll(GUARD, '')
		expect(unguarded).not.toBe(styles)
		expect(unguarded).not.toContain('.was-validated :valid')
		const fixture = render(
			`<div data-vn-theme="fixture">${STATES}<div data-bs-theme="dark">${STATES}</div></div>`,
		)
		teardown.add(() => fixture.remove())
		for (const mixed of fixture.querySelectorAll<HTMLInputElement>('[data-state="mixed"]'))
			mixed.indeterminate = true
		const readings = []
		for (const text of [styles, unguarded]) {
			const sheets = [bootstrap, text, pack].map((entry) => adoptSheet(entry))
			try {
				for (const scope of [
					requireValue(fixture.firstElementChild),
					requireValue(fixture.querySelector('[data-bs-theme="dark"]')),
				]) {
					const focused: Array<{ readonly border: string; readonly shadow: string }> = []
					for (const name of ['control', 'select', 'focus', 'invalid']) {
						const element = readOwnedState(scope, name)
						element.focus()
						await waitForAnimations(element)
						focused.push({
							border: readStyle(element, 'border-top-color'),
							shadow: readStyle(element, 'box-shadow'),
						})
						element.blur()
						await waitForAnimations(element)
					}
					const [control, select, focus, invalid] = [0, 1, 2, 3].map((index) =>
						requireValue(focused[index]),
					)
					readings.push({
						focus: [control, select, focus].map((entry) => [
							matchesColor(requireValue(entry).border, readToken(scope, '--vn-form-focus-border')),
							requireValue(entry).shadow.includes(readToken(scope, '--bs-focus-ring-color')),
						]),
						fills: ['checked', 'radio', 'mixed', 'disabled'].map((name) =>
							matchesColor(
								readStyle(readOwnedState(scope, name), 'background-color'),
								readToken(scope, '--bs-primary'),
							),
						),
						invalid: matchesColor(
							requireValue(invalid).border,
							readToken(scope, '--bs-form-invalid-border-color'),
						),
						valid: matchesColor(
							readStyle(readOwnedState(scope, 'valid'), 'background-color'),
							readToken(scope, '--bs-form-valid-color'),
						),
					})
				}
			} finally {
				for (const sheet of sheets) sheet.release()
			}
		}
		const guarded = {
			focus: [
				[true, true],
				[true, true],
				[true, true],
			],
			fills: [true, true, true, true],
			invalid: true,
			valid: true,
		}
		expect(readings).toEqual([
			guarded,
			guarded,
			{ ...guarded, invalid: false, valid: false },
			{ ...guarded, invalid: false, valid: false },
		])
		// Chromium computes no style for `::-webkit-slider-thumb`, so the thumb states are read where
		// they are declared: the styles sheet points them at tokens, and Bootstrap's sheet bakes literals.
		const thumbs = [styles, bootstrap].map((text) => {
			const adopted = adoptSheet(text)
			try {
				return readSequences(adopted.sheet).normal.flatMap(({ selector, property, value }) =>
					selector.includes('::-webkit-slider-thumb') &&
					['background-color', 'box-shadow'].includes(property)
						? [`${selector} ${property}: ${value}`]
						: [],
				)
			} finally {
				adopted.release()
			}
		})
		expect(thumbs).toEqual([
			[
				'.form-range::-webkit-slider-thumb background-color: var(--bs-primary)',
				'.form-range::-webkit-slider-thumb:active background-color: var(--vn-form-range-active-bg)',
				'.form-range:disabled::-webkit-slider-thumb background-color: var(--bs-secondary-color)',
				'.form-range:focus::-webkit-slider-thumb box-shadow: 0 0 0 1px var(--bs-white), 0 0 0 var(--bs-focus-ring-width) var(--bs-focus-ring-color)',
			],
			[
				'.form-range:focus::-webkit-slider-thumb box-shadow: rgb(255, 255, 255) 0px 0px 0px 1px, rgba(13, 110, 253, 0.25) 0px 0px 0px 0.25rem',
				'.form-range::-webkit-slider-thumb background-color: rgb(13, 110, 253)',
				'.form-range::-webkit-slider-thumb:active background-color: rgb(182, 212, 254)',
				'.form-range:disabled::-webkit-slider-thumb background-color: var(--bs-secondary-color)',
			],
		])
	})

	it('draws every focus ring it re-expresses at the ring width a scope sets, beside the stock width', async () => {
		teardown.add(() => releaseMedia())
		await stageMedia({ motion: false })
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			'<div class="bg-body text-body p-3"><button type="button" data-start>Start</button><input class="form-control" aria-label="Berth"><select class="form-select" aria-label="Pier"><option>North</option></select><input type="checkbox" class="form-check-input" aria-label="Ready"><ul class="nav"><li class="nav-item"><a class="nav-link" href="#dock">Dock</a></li></ul><ul class="pagination"><li class="page-item"><a class="page-link" href="#next">Next</a></li></ul><div class="accordion"><button type="button" class="accordion-button">Shipping</button></div><button type="button" class="btn-close" aria-label="Close"></button><button type="button" class="btn btn-primary">Send</button><nav class="navbar"><button type="button" class="navbar-toggler" aria-label="Menu"><span class="navbar-toggler-icon"></span></button></nav></div>',
		)
		teardown.add(() => fixture.remove())
		const root = requireValue(fixture.firstElementChild)
		const start = requireValue(root.querySelector<HTMLElement>('[data-start]'))
		// Each Tab stop reads its name and the spread that ends its ring shadow.
		expect(await walkTabRings(start, NAMES.length)).toEqual(NAMES.map((name) => `${name} 4px`))
		// A scope that retunes the ring width moves every ring Bootstrap draws and this partial repaints.
		const width = adoptSheet('[data-ring] { --bs-focus-ring-width: 3px; }')
		teardown.add(() => width.release())
		root.setAttribute('data-ring', '')
		expect(await walkTabRings(start, NAMES.length)).toEqual(NAMES.map((name) => `${name} 3px`))
	})

	it("repaints every covered component from a sentinel pack in a light root and a dark island, keeping Bootstrap's inks", () => {
		const fixture = render(
			`<div data-vn-theme="fixture">${SUBJECTS}${TEXT}${LABELS}<div data-bs-theme="dark">${SUBJECTS}${TEXT}${LABELS}</div></div>`,
		)
		teardown.add(() => fixture.remove())
		const root = requireValue(fixture.firstElementChild)
		const island = requireValue(root.querySelector('[data-bs-theme="dark"]'))
		const inks = INKS.map(([subject]) => `<div class="${subject}" data-ink></div>`).join('')
		root.insertAdjacentHTML('afterbegin', inks)
		island.insertAdjacentHTML('afterbegin', inks)
		const scopes = [root, island]
		const stock = adoptSheet(bootstrap)
		const bootstrapInks = readOwnedInks(
			scopes,
			INKS.map((entry) => entry[1] ?? ''),
		)
		stock.release()
		const readings = [
			[bootstrap, styles, pack],
			[bootstrap, pack],
		].map((texts) => {
			const sheets = texts.map((text) => adoptSheet(text))
			try {
				return {
					rows: scopes.map((scope) =>
						ROWS.map(({ property, token, prefix, suffix, channels }, index) => {
							const subject = requireValue(collectOwnedElements(scope, `[data-row="${index}"]`)[0])
							return (
								readToken(subject, property) ===
								prefix +
									(channels === undefined ? '' : `${readToken(scope, channels)}, `) +
									readToken(scope, token) +
									(suffix ?? '')
							)
						}),
					),
					values: scopes.map((scope) =>
						ROWS.map(({ property }, index) =>
							readToken(
								requireValue(collectOwnedElements(scope, `[data-row="${index}"]`)[0]),
								property,
							),
						),
					),
					text: scopes.map((scope) =>
						collectOwnedElements(scope, `.blockquote-footer, ${DISABLED}`).map((element) =>
							matchesColor(readStyle(element, 'color'), readToken(scope, '--bs-gray-600')),
						),
					),
					labels: scopes.map((scope) =>
						collectOwnedElements(scope, ENABLED).map((element) =>
							matchesColor(
								readStyle(element, 'color'),
								`rgba(${readToken(scope, '--bs-body-color-rgb')}, ${readToken(scope, '--vn-form-floating-label-opacity')})`,
							),
						),
					),
					colors: scopes.map((scope) =>
						collectOwnedElements(scope, ENABLED).map((element) => readStyle(element, 'color')),
					),
					inks: readOwnedInks(
						scopes,
						INKS.map((entry) => entry[1] ?? ''),
					),
				}
			} finally {
				for (const sheet of sheets) sheet.release()
			}
		})
		const painted = requireValue(readings[0])
		const bare = requireValue(readings[1])
		expect(painted.rows).toEqual([ROWS.map(() => true), ROWS.map(() => true)])
		expect(painted.text).toEqual([
			[true, true, true, true],
			[true, true, true, true],
		])
		// Each enabled label paints its own scope's channels at its own scope's opacity, and the two
		// scopes' sentinels leave no label the same color.
		expect(painted.labels).toEqual([
			[true, true, true, true, true],
			[true, true, true, true, true],
		])
		expect(
			requireValue(painted.colors[0]).filter((color) =>
				requireValue(painted.colors[1]).includes(color),
			),
		).toEqual([])
		// A width token carries no mode sentinel, so its row reads one width in both scopes; the rows
		// reading above hold it to each scope's own width.
		expect(
			requireValue(painted.values[0]).filter(
				(value, index) =>
					value === requireValue(painted.values[1])[index] &&
					requireValue(ROWS[index]).token !== '--bs-focus-ring-width',
			),
		).toEqual([])
		expect(painted.inks).toEqual(bootstrapInks)
		// Bootstrap alone compiles the toggler's width as the token's own default, so its row reads true there.
		expect(
			bare.rows.flatMap((row) =>
				row.filter(
					(matched, index) =>
						matched && requireValue(ROWS[index]).token !== '--bs-focus-ring-width',
				),
			),
		).toEqual([])
		expect(bare.text.flat().filter(Boolean)).toEqual([])
		expect(bare.labels.flat().filter(Boolean)).toEqual([])
	})

	it("keeps the dark dropdown menu's own header gray under a sentinel pack, beside a light menu that follows it", () => {
		for (const text of [bootstrap, styles, pack]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			'<div data-vn-theme="fixture"><div class="dropdown-menu dropdown-menu-dark"><h6 class="dropdown-header">Harbor</h6></div><div class="dropdown-menu"><h6 class="dropdown-header">Harbor</h6></div></div>',
		)
		teardown.add(() => fixture.remove())
		const [dark, light] = Array.from(fixture.querySelectorAll('.dropdown-header'), (header) =>
			readStyle(header, 'color'),
		)
		expect(matchesColor(requireValue(dark), '#adb5bd')).toBe(true)
		expect(
			matchesColor(
				requireValue(light),
				readToken(requireValue(fixture.firstElementChild), '--bs-gray-600'),
			),
		).toBe(true)
	})

	it.each(CONTRAST_LOOKS)(
		'reads a text-body-secondary blockquote footer at 4.5:1 in every look and a bare one under it only in Bootstrap dark, in $name',
		(look) => {
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const fixture = renderContrastLook(
				look,
				'',
				'<figcaption class="blockquote-footer" data-state="bare">Harbor master</figcaption><figcaption class="blockquote-footer text-body-secondary" data-state="authored">Harbor master</figcaption>',
			)
			teardown.add(() => fixture.remove())
			for (const surface of fixture.querySelectorAll('[data-surface="body"]')) {
				const authored = requireValue(surface.querySelector('[data-state="authored"]'))
				const bare = requireValue(surface.querySelector('[data-state="bare"]'))
				expect(readContrast(authored), `${look.name} authored`).toBeGreaterThanOrEqual(4.5)
				// The bare footer's `--bs-gray-600` falls under the bar on Bootstrap's dark body alone, which is
				// why the guide tells a page to author the utility; a bound that moves means the sentence is stale.
				expect(readContrast(bare) < 4.5, `${look.name} bare`).toBe(
					look.mode === 'dark' && !look.pack,
				)
			}
		},
	)

	it.each(CONTRAST_LOOKS)(
		'reads a btn-link with link-body-emphasis at 4.5:1 at rest and under the pointer on tertiary and secondary surfaces, and a bare btn-link on tertiary under it in Bootstrap light alone, in $name',
		async (look) => {
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const fixture = renderSurfaceLook(
				look,
				'',
				'<button type="button" class="btn btn-link link-body-emphasis" data-state="authored">Reset</button><button type="button" class="btn btn-link" data-state="bare">Reset</button>',
			)
			teardown.add(() => fixture.remove())
			try {
				for (const surface of ['tertiary', 'secondary']) {
					const authored = requireValue(
						fixture.querySelector<HTMLElement>(
							`[data-surface="${surface}"] [data-state="authored"]`,
						),
					)
					expect(readContrast(authored), `${look.name} ${surface} rest`).toBeGreaterThanOrEqual(4.5)
					await userEvent.hover(authored)
					await waitForAnimations(authored)
					expect(authored.matches(':hover'), `${look.name} ${surface} hover`).toBe(true)
					expect(readContrast(authored), `${look.name} ${surface} hover`).toBeGreaterThanOrEqual(
						4.5,
					)
					await releasePointer()
				}
			} finally {
				await releasePointer()
			}
			// Bootstrap's link color reads under the bar on its own light tertiary surface alone, which is
			// why the guide keeps a bare btn-link on a body-colored surface; a bound that moves means the
			// sentence is stale.
			const bare = requireValue(
				fixture.querySelector<HTMLElement>('[data-surface="tertiary"] [data-state="bare"]'),
			)
			expect(readContrast(bare) < 4.5, `${look.name} bare`).toBe(
				look.mode === 'light' && !look.pack,
			)
		},
	)

	it('authors shadow-lg on no responsive offcanvas panel in the app, where a dialog and a fixed panel carry it, beside a planted responsive panel', () => {
		const pages = import.meta.glob<string>('../../../../app/**/*.html', {
			query: '?raw',
			import: 'default',
			eager: true,
		})
		const scripts = import.meta.glob<string>('../../../../app/**/*.ts', {
			query: '?raw',
			import: 'default',
			eager: true,
		})
		const planted = '<div class="offcanvas-lg offcanvas-start shadow-lg"></div>'
		const responsive = /^offcanvas-(?:sm|md|lg|xl|xxl)$/u
		// Each element of a page that carries `shadow-lg`, and each script line that names it, as its
		// file name and class tokens.
		const [authored, controlled] = [pages, { ...pages, 'planted.html': planted }].map((markup) => [
			...Object.entries(markup).flatMap(([path, text]) =>
				Array.from(
					new DOMParser().parseFromString(text, 'text/html').querySelectorAll('.shadow-lg'),
					(element) => [path.split('/').at(-1), ...element.classList].join(' '),
				),
			),
			...Object.entries(scripts).flatMap(([path, text]) =>
				text
					.split('\n')
					.filter((line) => line.includes('shadow-lg'))
					.map((line) =>
						[
							path.split('/').at(-1),
							...line.split(/[\s"'`]+/u).filter((token) => token !== ''),
						].join(' '),
					),
			),
		])
		// The pages hold responsive panels, and the dialog and fixed panel that carry the shadow, so an
		// empty reading cannot pass.
		expect(Object.values(pages).some((text) => /\boffcanvas-lg\b/u.test(text))).toBe(true)
		expect(
			requireValue(authored).filter((entry) => entry.split(' ').includes('modal-content')),
		).not.toEqual([])
		expect(
			requireValue(authored).filter((entry) => entry.split(' ').includes('offcanvas')),
		).not.toEqual([])
		expect(
			requireValue(authored).filter((entry) =>
				entry.split(' ').some((token) => responsive.test(token)),
			),
		).toEqual([])
		expect(
			requireValue(controlled).filter((entry) =>
				entry.split(' ').some((token) => responsive.test(token)),
			),
		).toEqual(['planted.html offcanvas-lg offcanvas-start shadow-lg'])
	})
})

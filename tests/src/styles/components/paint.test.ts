import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import themes from '../../../../dist/src/styles/themes/index.css?raw'
import onehalf from '../../../../dist/src/onehalf/index.css?raw'
import partial from '../../../../src/styles/components/_paint.scss?inline'
import pack from '../../../fixtures/styles/paint.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import {
	adoptSheet,
	driveHold,
	matchesColor,
	readColorContrast,
	readContrast,
	readStyle,
	readToken,
	releaseMedia,
	releasePointer,
	render,
	stageMedia,
	waitForAnimations,
} from '@orkestrel/test/browser'
import {
	BOOTSTRAP_DROPDOWN_INLINE_CLASSES,
	createBootstrapPlugins,
	createVeneer,
} from '@src/browser'
import { afterEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import {
	CONTRAST_LOOKS,
	collectOwnedElements,
	readOwnedInks,
	readOwnedState,
	readPaintStates,
	walkTabRings,
} from '../../../setupBrowser.js'
import {
	THEME_KEYS,
	buildPaintRows,
	readAtPlacement,
	readPlacement,
	readSequences,
	scanSheetRules,
} from '../../../setupStyles.js'

const teardown = createTeardown()
const ROWS = buildPaintRows()
const CARET = `[class~="dropend"] > [class~="dropdown-item"][class~="dropdown-toggle"]:has(+ [class~="show"]${BOOTSTRAP_DROPDOWN_INLINE_CLASSES.map((name) => `[class~="${name}"]`).join('')})::after`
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
// The neutral button's ink and fill at rest, its ink and fill under the pointer, in focus, and
// pressed, its edge, and its ring. The default pack's values are Bootstrap's own body, secondary,
// border, and primary ring colors; the One Half values are its palette's.
const NEUTRALS = [
	{
		name: 'the default pack in light',
		pack: 'default',
		mode: 'light',
		rest: ['#212529', '#fff'],
		reached: ['#000', '#e9ecef'],
		edge: '#dee2e6',
		ring: 'rgba(49, 132, 253, 0.5) 0px 0px 0px 4px',
	},
	{
		name: 'the default pack in dark',
		pack: 'default',
		mode: 'dark',
		rest: ['#dee2e6', '#212529'],
		reached: ['#fff', '#343a40'],
		edge: '#495057',
		ring: 'rgba(49, 132, 253, 0.5) 0px 0px 0px 4px',
	},
	{
		name: 'One Half in light',
		pack: 'onehalf',
		mode: 'light',
		rest: ['#383a42', '#fafafa'],
		reached: ['#383a42', '#e5e5e5'],
		edge: '#d4d4d4',
		ring: 'rgb(1, 119, 169) 0px 0px 0px 2px',
	},
	{
		name: 'One Half in dark',
		pack: 'onehalf',
		mode: 'dark',
		rest: ['#dcdfe4', '#282c34'],
		reached: ['#dcdfe4', '#373c45'],
		edge: '#474e5d',
		ring: 'rgb(97, 175, 239) 0px 0px 0px 2px',
	},
] as const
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
			'.page-link:disabled:not(.disabled > *)',
			'.btn',
			...THEME_KEYS.flatMap((key) => [`.btn-${key}`, `.btn-outline-${key}`, `.table-${key}`]),
			'.btn-body',
			'.btn-body:where(.active, .btn-check:checked + *), .btn.btn-body:is([aria-disabled="true"], [aria-busy="true"]):where(.active, .btn-check:checked + *)',
			'.btn-link',
			'.dropdown-menu',
			'.dropdown-menu:not(.dropdown-menu-dark)',
			CARET,
			'.dropdown-toggle:not(:empty, .dropdown-toggle-split)::after',
			'.dropstart .dropdown-toggle:not(:empty, .dropdown-toggle-split)::before',
			'.accordion-button',
			'.nav-pills',
			'.pagination',
			'.list-group',
			'.progress, .progress-stacked',
			'.accordion',
			'.toast',
			'.btn-close',
			'.nav-link:focus-visible',
			'.navbar',
			'.navbar-toggler:focus',
			'.navbar:not(.navbar-dark, [data-bs-theme="dark"])',
			'.form-floating > label',
			'.blockquote-footer, .form-floating > :disabled ~ label, .form-floating > .form-control:disabled ~ label',
			`.form-control:focus${GUARD}, .form-select:focus${GUARD}, .form-check-input:focus${GUARD}`,
			'.form-select::placeholder',
			'.was-validated .form-control:valid:focus, .form-control.is-valid:focus, .was-validated .form-select:valid:focus, .form-select.is-valid:focus, .was-validated .form-check-input:valid:focus, .form-check-input.is-valid:focus',
			'.was-validated .form-control:invalid:focus, .form-control.is-invalid:focus, .was-validated .form-select:invalid:focus, .form-select.is-invalid:focus, .was-validated .form-check-input:invalid:focus, .form-check-input.is-invalid:focus',
			`.form-check-input:checked${GUARD}, .form-check-input[type="checkbox"]:indeterminate${GUARD}`,
			'.form-range::-webkit-slider-thumb',
			'.form-range::-webkit-slider-thumb:active',
			'.form-range:disabled::-webkit-slider-thumb',
			'.form-range:focus::-webkit-slider-thumb',
			'.was-validated .form-control:valid, .form-control.is-valid',
			'.was-validated .form-control:invalid, .form-control.is-invalid',
			'.was-validated .form-select:valid:not([multiple]):not([size]), .was-validated .form-select:valid:not([multiple])[size="1"], .form-select.is-valid:not([multiple]):not([size]), .form-select.is-valid:not([multiple])[size="1"]',
			'.was-validated .form-select:invalid:not([multiple]):not([size]), .was-validated .form-select:invalid:not([multiple])[size="1"], .form-select.is-invalid:not([multiple]):not([size]), .form-select.is-invalid:not([multiple])[size="1"]',
			'[class~="carousel-control-prev"]:focus-visible, [class~="carousel-control-next"]:focus-visible',
			'[class~="form-control-plaintext"]:focus-visible',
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

	it("draws the ring of a focused field under validation from its state's ring token, equal to Bootstrap's with no pack and in the Default pack in light and dark, beside a page that retunes the valid token and the ring width", async () => {
		teardown.add(() => releaseMedia())
		await stageMedia({ motion: false })
		const fields =
			'<input class="form-control is-valid"><select class="form-select is-valid"><option>Pier</option></select><input type="checkbox" class="form-check-input is-valid"><input class="form-control is-invalid"><select class="form-select is-invalid"><option>Pier</option></select><input type="checkbox" class="form-check-input is-invalid"><form class="was-validated"><input class="form-control" value="x" required><select class="form-select" required><option>Pier</option></select><input type="checkbox" class="form-check-input" checked required><input class="form-control" required><select class="form-select" required><option value="">Pick</option></select><input type="checkbox" class="form-check-input" required></form>'
		const fixture = render(
			['', 'data-vn-theme="default"']
				.flatMap((scope) =>
					['light', 'dark'].map((mode) => `<div ${scope} data-bs-theme="${mode}">${fields}</div>`),
				)
				.join(''),
		)
		teardown.add(() => fixture.remove())
		const planted =
			'@layer theme { :root { --vn-form-valid-focus-ring: rgb(1, 2, 3); } [data-bs-theme] { --bs-focus-ring-width: 3px; } }'
		const readings = [[bootstrap], [bootstrap, styles, themes], [bootstrap, styles, planted]].map(
			(texts) => {
				const sheets = texts.map((text) => adoptSheet(text))
				try {
					return Array.from(
						fixture.querySelectorAll<HTMLElement>('.form-control, .form-select, .form-check-input'),
						(element) => {
							element.focus()
							return readStyle(element, 'box-shadow')
						},
					)
				} finally {
					for (const sheet of sheets) sheet.release()
				}
			},
		)
		// Each scope and mode holds three valid and three invalid fields by class, then three of each by
		// pseudo-class.
		const [alone, added, retuned] = readings.map((shadows) =>
			[0, 12, 24, 36].map((start) =>
				[0, 3, 6, 9].map((offset) => shadows.slice(start + offset, start + offset + 3)),
			),
		)
		const valid = Array.from({ length: 3 }, () => 'rgba(25, 135, 84, 0.25) 0px 0px 0px 4px')
		const invalid = Array.from({ length: 3 }, () => 'rgba(220, 53, 69, 0.25) 0px 0px 0px 4px')
		expect(readings[0]).toHaveLength(48)
		expect(alone).toEqual(Array.from({ length: 4 }, () => [valid, invalid, valid, invalid]))
		expect(added).toEqual(alone)
		const moved = valid.map(() => 'rgb(1, 2, 3) 0px 0px 0px 3px')
		const narrow = invalid.map(() => 'rgba(220, 53, 69, 0.25) 0px 0px 0px 3px')
		expect(retuned).toEqual(Array.from({ length: 4 }, () => [moved, narrow, moved, narrow]))
	})

	it("keeps hover, keyboard focus, press, and disabled paint equal to Bootstrap's through a real pointer and Tab", async () => {
		teardown.add(() => releaseMedia())
		await stageMedia({ motion: false })
		const variants = ['btn-primary', 'btn-outline-danger']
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

	it.each(NEUTRALS)(
		"paints btn-body in the body's ink and fill at rest, in the emphasis ink on the secondary surface under the pointer, in keyboard focus, and pressed, behind a form control's edge, inside the ring of btn-primary, and in the box of btn-outline-secondary in every state, in $name",
		async ({ pack: theme, mode, rest, reached, edge, ring }) => {
			teardown.add(() => releaseMedia())
			teardown.add(() => releasePointer())
			await stageMedia({ motion: false })
			for (const text of [bootstrap, styles, themes, onehalf]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const fixture = render(
				`<div data-vn-theme="${theme}" data-bs-theme="${mode}" class="p-5"><input class="form-control" aria-label="Berth">${[
					'btn-body',
					'btn-outline-secondary',
					'btn-primary',
				]
					.map(
						(variant) =>
							`<p><span tabindex="0">Dock</span><button type="button" class="btn ${variant}">Edit berth</button></p>`,
					)
					.join('')}</div>`,
			)
			teardown.add(() => fixture.remove())
			const rows = []
			for (const row of fixture.querySelectorAll('p')) {
				const before = requireValue(row.querySelector<HTMLElement>('span'))
				const button = requireValue(row.querySelector<HTMLButtonElement>('button'))
				const readings = []
				await releasePointer()
				await waitForAnimations(button)
				readings.push({
					paint: readPaintStates(button),
					box: button.getBoundingClientRect(),
					ratio: readContrast(button),
				})
				await userEvent.hover(button)
				await waitForAnimations(button)
				expect(button.matches(':hover')).toBe(true)
				readings.push({
					paint: readPaintStates(button),
					box: button.getBoundingClientRect(),
					ratio: readContrast(button),
				})
				await releasePointer()
				before.focus()
				await userEvent.tab()
				await waitForAnimations(button)
				expect(button.matches(':focus-visible')).toBe(true)
				readings.push({
					paint: readPaintStates(button),
					box: button.getBoundingClientRect(),
					ratio: readContrast(button),
				})
				before.focus()
				await driveHold(() => button, 'Edit berth')
				await waitForAnimations(button)
				expect(button.matches(':active')).toBe(true)
				readings.push({
					paint: readPaintStates(button),
					box: button.getBoundingClientRect(),
					ratio: readContrast(button),
				})
				await releasePointer()
				before.focus()
				rows.push(readings)
			}
			const [neutral, outline, primary] = rows.map((readings) => requireValue(readings))
			const states = [rest, reached, reached, reached]
			expect(requireValue(neutral)).toHaveLength(states.length)
			expect(
				requireValue(neutral).map(({ paint }, index) =>
					[...requireValue(states[index]), edge].map((color, at) =>
						matchesColor(requireValue(paint[at]), color),
					),
				),
			).toEqual(states.map(() => [true, true, true]))
			// The edge is the one a form control draws, live beside the button.
			const field = requireValue(fixture.querySelector('input'))
			expect(neutral?.map(({ paint }) => paint[2])).toEqual(
				states.map(() => readStyle(field, 'border-color')),
			)
			// The focus ring is the primary button's, and no other state draws one.
			expect(neutral?.map(({ paint }) => paint[3])).toEqual(primary?.map(({ paint }) => paint[3]))
			expect(neutral?.[2]?.paint[3]).toBe(ring)
			expect(neutral?.[0]?.paint[3]).not.toBe(ring)
			for (const { ratio } of requireValue(neutral)) expect(ratio).toBeGreaterThanOrEqual(4.5)
			expect(neutral?.map(({ box }) => [box.width, box.height])).toEqual(
				outline?.map(({ box }) => [box.width, box.height]),
			)
			// A held toggle draws its edge in the emphasis ink, which no other state does.
			const held = requireValue(fixture.querySelector<HTMLElement>('.btn-body'))
			held.classList.add('active')
			await waitForAnimations(held)
			expect(readStyle(held, 'border-color')).toBe(readStyle(held, 'color'))
			expect(readStyle(held, 'border-color')).not.toBe(readStyle(field, 'border-color'))
			// Control: the outline button paints another ink and no fill at rest.
			expect(outline?.[0]?.paint.slice(0, 2)).not.toEqual(neutral?.[0]?.paint.slice(0, 2))
			console.info(
				`btn-body in ${theme} ${mode}`,
				neutral?.map(({ paint, ratio }) => `${paint.join(' | ')} ${ratio.toFixed(2)}`).join('; '),
			)
		},
	)

	it.each(NEUTRALS)(
		"keeps a disabled, aria-disabled, and pending btn-body on its rest paint at Bootstrap's disabled opacity, and gives its sizes, icon child, and group the box of btn-outline-secondary, in $name",
		({ pack: theme, mode, rest, edge }) => {
			for (const text of [bootstrap, styles, themes, onehalf]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const icon = '<svg width="1em" height="1em" aria-hidden="true"></svg>'
			const fixture = render(
				`<div data-vn-theme="${theme}" data-bs-theme="${mode}">${[
					'btn-body',
					'btn-outline-secondary',
				]
					.map(
						(variant) =>
							`<p><button type="button" class="btn ${variant}" disabled>Off</button><button type="button" class="btn ${variant}" aria-disabled="true">Held</button><button type="button" class="btn ${variant}" aria-busy="true">Wait</button><button type="button" class="btn btn-sm ${variant}">Small</button><button type="button" class="btn btn-lg ${variant}">Large</button><button type="button" class="btn ${variant} d-inline-flex align-items-center gap-2">${icon}Icon</button><span class="btn-group"><button type="button" class="btn ${variant}">North</button><button type="button" class="btn ${variant}">South</button></span></p>`,
					)
					.join('')}</div>`,
			)
			teardown.add(() => fixture.remove())
			const [neutral, outline] = Array.from(fixture.querySelectorAll('p'), (row) =>
				Array.from(row.querySelectorAll('button'), (button) => ({
					paint: readPaintStates(button),
					opacity: readStyle(button, 'opacity'),
					shape: [
						button.getBoundingClientRect().width,
						button.getBoundingClientRect().height,
						...['border-radius', 'border-width', 'margin', 'padding', 'font-size'].map((property) =>
							readStyle(button, property),
						),
					],
				})),
			)
			expect(requireValue(neutral)).toHaveLength(8)
			// Every button here wears the rest paint; the first three are disabled and dim as Bootstrap dims.
			expect(
				neutral?.map(({ paint }) =>
					[...rest, edge].map((color, index) => matchesColor(requireValue(paint[index]), color)),
				),
			).toEqual(neutral?.map(() => [true, true, true]))
			expect(neutral?.map(({ opacity }) => opacity)).toEqual(
				['0.65', '0.65', '0.65'].concat(Array.from({ length: 5 }, () => '1')),
			)
			expect(neutral?.map(({ opacity, shape }) => [opacity, shape])).toEqual(
				outline?.map(({ opacity, shape }) => [opacity, shape]),
			)
		},
	)

	it.each(NEUTRALS)(
		'keeps the emphasis edge of a held btn-body while it is aria-disabled or pending, beside a twin at rest that keeps the edge of a form control, in $name',
		({ pack: theme, mode, reached, edge }) => {
			for (const text of [bootstrap, styles, themes, onehalf]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const fixture = render(
				`<div data-vn-theme="${theme}" data-bs-theme="${mode}">${['aria-disabled', 'aria-busy']
					.map(
						(state) =>
							`<button type="button" class="btn btn-body active" ${state}="true">Dock</button><button type="button" class="btn btn-body" ${state}="true">Dock</button><input type="checkbox" class="btn-check" checked><label class="btn btn-body" ${state}="true">Dock</label><input type="checkbox" class="btn-check"><label class="btn btn-body" ${state}="true">Dock</label>`,
					)
					.join('')}</div>`,
			)
			teardown.add(() => fixture.remove())
			const edges = Array.from(fixture.querySelectorAll('.btn'), (button) =>
				readStyle(button, 'border-top-color'),
			)
			expect(edges).toHaveLength(8)
			// Each pair holds the held button first.
			expect(
				edges.map((color, index) => matchesColor(color, index % 2 === 0 ? reached[0] : edge)),
			).toEqual(edges.map(() => true))
		},
	)

	it('paints focus, checked, indeterminate, and range states from tokens and keeps validation paint, beside the partial with its guard removed', async () => {
		const unguarded = styles.replaceAll(GUARD, '')
		expect(unguarded).not.toBe(styles)
		expect(unguarded).not.toContain('.was-validated :valid')
		teardown.add(() => releaseMedia())
		await stageMedia({ motion: false })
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

	it('draws no ring on a focused btn with no variant class, or on a control with a shadow class, beside the ring of its twin', async () => {
		teardown.add(() => releaseMedia())
		await stageMedia({ motion: false })
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const looks = ['btn btn-body', 'btn btn-primary', 'btn btn-link', 'form-control', 'nav-link']
		const rows = [
			['btn', false],
			...looks.map((look) => [look, true] as const),
			...['shadow', 'shadow-sm', 'shadow-lg', 'shadow-none'].flatMap((shadow) =>
				looks.map((look) => [`${look} ${shadow}`, false] as const),
			),
		] as const
		const fixture = render(
			`<button type="button">Start</button>${rows
				.map(([name]) =>
					name.startsWith('form-control')
						? `<input class="${name}" aria-label="Berth">`
						: `<button type="button" class="${name}">Go</button>`,
				)
				.join('')}`,
		)
		teardown.add(() => fixture.remove())
		requireValue(fixture.querySelector('button')).focus()
		const readings = []
		for (const [name] of rows) {
			await userEvent.tab()
			const active = requireValue(document.activeElement)
			expect(active.className).toBe(name)
			expect(active.matches(':focus-visible')).toBe(true)
			expect(readStyle(active, 'outline-style')).toBe('none')
			readings.push([name, / 0px 0px 0px 4px$/u.test(readStyle(active, 'box-shadow'))])
		}
		expect(readings).toEqual(rows)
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

	it('turns the caret of an item in one rule that names each class of an inline submenu, beside no other rule that rotates', () => {
		const adopted = adoptSheet(styles)
		teardown.add(() => adopted.release())
		const carets = scanSheetRules(adopted.sheet).flatMap(({ rule }) =>
			rule instanceof CSSStyleRule &&
			rule.selectorText.includes('dropdown-toggle') &&
			rule.style.rotate !== ''
				? [{ selector: rule.selectorText, written: [...rule.style], rotate: rule.style.rotate }]
				: [],
		)
		expect(carets).toStrictEqual([
			{
				selector: CARET,
				written: ['rotate'],
				rotate: '90deg',
			},
		])
	})

	it.each([
		{ width: 390, stands: 'under its item', inline: true, rotate: '90deg' },
		{ width: 1280, stands: 'at the side', inline: false, rotate: 'none' },
	])(
		'points the caret of an open submenu that stands $stands at $width px where the submenu is, and to the side again after it closes, at once',
		async ({ width, inline, rotate }) => {
			const original = { width: innerWidth, height: innerHeight }
			teardown.add(() => page.viewport(original.width, original.height))
			for (const text of [bootstrap, styles]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			await page.viewport(width, 844)
			const levels = ['Night lanes', 'Road carriers of the northern corridor'].reduce(
				(inner, name) =>
					`<li class="dropend"><button type="button" class="dropdown-item dropdown-toggle" data-bs-toggle="dropdown" aria-expanded="false">${name}</button><ul class="dropdown-menu">${inner}</ul></li>`,
				'<li><button type="button" class="dropdown-item">Tern Haulage</button></li>',
			)
			const fixture = render(
				`<div class="dropdown"><button type="button" class="btn dropdown-toggle" data-bs-toggle="dropdown" aria-expanded="false">Carrier</button><ul class="dropdown-menu">${levels}</ul></div>`,
			)
			teardown.add(() => fixture.remove())
			const scope = createVeneer(fixture, { plugins: createBootstrapPlugins() })
			teardown.add(() => scope.destroy())
			const [root, first, second] = [...fixture.querySelectorAll('button')]
			// Each press opens or closes one level, and each item reads the turn of its caret, whether its
			// menu stands in the flow, and the motions that run on it.
			const side = { rotate: 'none', stands: false, motions: 0 }
			const open = { rotate, stands: inline, motions: 0 }
			for (const { press, carets } of [
				{ press: root, carets: [side, side] },
				{ press: first, carets: [open, side] },
				{ press: second, carets: [open, open] },
				{ press: second, carets: [open, side] },
			]) {
				requireValue(press).click()
				expect(
					[requireValue(first), requireValue(second)].map((item) => ({
						rotate: readStyle(item, 'rotate', '::after'),
						stands: requireValue(item.nextElementSibling).classList.contains('position-static'),
						motions: item.getAnimations({ subtree: true }).length,
					})),
				).toStrictEqual(carets)
			}
			// The caret is a triangle whose left border is its base, so it points right until it turns.
			expect(
				['left', 'right'].map(
					(edge) => readStyle(requireValue(first), `border-${edge}-width`, '::after') === '0px',
				),
			).toStrictEqual([false, true])
		},
	)

	it.each(CONTRAST_LOOKS)(
		'paints the placeholder of an input with form-select in the ink of form-control at 4.5:1 or more, in $name',
		(look) => {
			for (const text of [bootstrap, styles, themes, onehalf]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const theme = look.pack ? ' data-vn-theme="onehalf"' : ''
			const fixture = render(
				`<div data-bs-theme="${look.mode}"${theme} class="bg-body text-body p-3">${[
					'form-control',
					'form-select',
				]
					.map(
						(name) =>
							`<input class="${name}" aria-label="Port" placeholder="Choose a port"><input class="${name}" aria-label="Closed port" placeholder="Choose a port" disabled>`,
					)
					.join('')}</div>`,
			)
			teardown.add(() => fixture.remove())
			const [field, closed, select, shut] = Array.from(
				fixture.querySelectorAll('input'),
				(input) => {
					const color = readStyle(input, 'color', '::placeholder')
					return {
						color,
						opacity: readStyle(input, 'opacity', '::placeholder'),
						ratio: readColorContrast(input, color),
					}
				},
			)
			expect([select, shut]).toStrictEqual([field, closed])
			expect(Math.min(requireValue(select).ratio, requireValue(shut).ratio)).toBeGreaterThanOrEqual(
				4.5,
			)
		},
	)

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
		'paints a disabled page-link button like a disabled page item across sizes, a disabled fieldset, and current state, while leaving links and items carrying disabled alone, in $name',
		(look) => {
			for (const text of [bootstrap, styles, themes, onehalf]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const theme = look.pack ? ' data-vn-theme="onehalf"' : ''
			const sizes = ['', 'pagination-sm', 'pagination-lg']
				.map(
					(size) =>
						`<ul class="pagination ${size}" data-size="${size || 'md'}"><li class="page-item"><button type="button" class="page-link" disabled data-subject="native">Previous</button></li><li class="page-item disabled"><button type="button" class="page-link" data-subject="class">Previous</button></li><li class="page-item disabled"><button type="button" class="page-link" disabled data-subject="both">Previous</button></li><li class="page-item"><button type="button" class="page-link" data-subject="enabled">2</button></li><li class="page-item"><a class="page-link" href="#next" data-subject="anchor">Next</a></li></ul>`,
				)
				.join('')
			const fixture = render(
				`<div data-bs-theme="${look.mode}"${theme} class="bg-body text-body p-3">${sizes}<fieldset disabled><ul class="pagination"><li class="page-item"><button type="button" class="page-link" data-subject="fieldset">Previous</button></li></ul></fieldset></div>`,
			)
			teardown.add(() => fixture.remove())
			const properties = ['color', 'background-color', 'border-top-color', 'pointer-events']
			for (const list of fixture.querySelectorAll('[data-size]')) {
				const native = requireValue(list.querySelector('[data-subject="native"]'))
				const classed = requireValue(list.querySelector('[data-subject="class"]'))
				const both = requireValue(list.querySelector('[data-subject="both"]'))
				const enabled = requireValue(list.querySelector('[data-subject="enabled"]'))
				const anchor = requireValue(list.querySelector('[data-subject="anchor"]'))
				const disabledPaint = properties.map((property) => readStyle(classed, property))
				expect(
					properties.map((property) => readStyle(native, property)),
					`${look.name} ${list.getAttribute('data-size')} native`,
				).toStrictEqual(disabledPaint)
				expect(readStyle(native, 'pointer-events')).toBe('none')
				expect(
					properties.map((property) => readStyle(both, property)),
					`${look.name} ${list.getAttribute('data-size')} both`,
				).toStrictEqual(disabledPaint)
				expect(both.matches('.page-link:disabled:not(.disabled > *)')).toBe(false)
				expect(properties.map((property) => readStyle(enabled, property))).not.toStrictEqual(
					disabledPaint,
				)
				expect(readStyle(anchor, 'pointer-events')).toBe('auto')
			}
			const fieldset = requireValue(fixture.querySelector('[data-subject="fieldset"]'))
			const reference = requireValue(
				fixture.querySelector('[data-size="md"] [data-subject="class"]'),
			)
			expect(properties.map((property) => readStyle(fieldset, property))).toStrictEqual(
				properties.map((property) => readStyle(reference, property)),
			)
		},
	)

	it.each(CONTRAST_LOOKS)(
		'draws the focus ring of a plain readonly form-control on a keyboard-focused readonly form-control-flush and keeps rest readonly and disabled looks, in $name',
		async (look) => {
			teardown.add(() => releaseMedia())
			await stageMedia({ motion: false })
			for (const text of [bootstrap, styles, themes, onehalf]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const theme = look.pack ? ' data-vn-theme="onehalf"' : ''
			const fixture = render(
				`<div data-bs-theme="${look.mode}"${theme} class="bg-body text-body p-3"><button type="button" data-start>Start</button><input class="form-control form-control-flush" readonly value="Berth 4" aria-label="Flush readonly" data-subject="flush"><input class="form-control" readonly value="Berth 4" aria-label="Plain readonly" data-subject="plain"><input class="form-control form-control-flush" readonly value="Berth 4" aria-label="Rest readonly" data-subject="rest"><input class="form-control form-control-flush" disabled value="Berth 4" aria-label="Disabled flush" data-subject="disabled"></div>`,
			)
			teardown.add(() => fixture.remove())
			const start = requireValue(fixture.querySelector<HTMLElement>('[data-start]'))
			const flush = requireValue(fixture.querySelector<HTMLInputElement>('[data-subject="flush"]'))
			const plain = requireValue(fixture.querySelector<HTMLInputElement>('[data-subject="plain"]'))
			const rest = requireValue(fixture.querySelector<HTMLInputElement>('[data-subject="rest"]'))
			const disabled = requireValue(
				fixture.querySelector<HTMLInputElement>('[data-subject="disabled"]'),
			)
			start.focus()
			await userEvent.tab()
			await waitForAnimations(flush)
			expect(document.activeElement).toBe(flush)
			expect(flush.matches(':focus-visible')).toBe(true)
			const flushFocus = [
				readStyle(flush, 'box-shadow'),
				readStyle(flush, 'outline-style'),
				readStyle(flush, 'border-top-color'),
				readStyle(flush, 'border-top-left-radius'),
			]
			await userEvent.tab()
			await waitForAnimations(plain)
			expect(document.activeElement).toBe(plain)
			expect(plain.matches(':focus-visible')).toBe(true)
			const plainFocus = [
				readStyle(plain, 'box-shadow'),
				readStyle(plain, 'outline-style'),
				readStyle(plain, 'border-top-color'),
				readStyle(plain, 'border-top-left-radius'),
			]
			expect(flushFocus[0], `${look.name} flush shadow`).not.toBe('none')
			expect(flushFocus, `${look.name} flush focus`).toStrictEqual(plainFocus)
			for (const control of [rest, disabled]) {
				expect(readStyle(control, 'background-color')).toBe('rgba(0, 0, 0, 0)')
				expect(readStyle(control, 'border-bottom-color')).toBe('rgba(0, 0, 0, 0)')
				expect(readStyle(control, 'border-top-left-radius')).toBe('0px')
				expect(readStyle(control, 'box-shadow')).toBe('none')
			}
		},
	)

	it.each(CONTRAST_LOOKS)(
		'draws the inset focus ring of the pack on keyboard-focused carousel arrows inside the carousel box, and draws none at rest or on a pointer click, in $name',
		async (look) => {
			teardown.add(() => releaseMedia())
			teardown.add(() => releasePointer())
			await stageMedia({ motion: false })
			for (const text of [bootstrap, styles, themes, onehalf]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const theme = look.pack ? ' data-vn-theme="onehalf"' : ''
			const fixture = render(
				`<div data-bs-theme="${look.mode}"${theme} class="bg-body text-body p-3"><button type="button" data-start>Start</button><div class="carousel slide" data-subject="carousel"><div class="carousel-inner"><div class="carousel-item active"><div class="p-5">Slide</div></div></div><button class="carousel-control-prev" type="button" data-subject="prev"><span class="carousel-control-prev-icon" aria-hidden="true"></span><span class="visually-hidden">Previous</span></button><button class="carousel-control-next" type="button" data-subject="next"><span class="carousel-control-next-icon" aria-hidden="true"></span><span class="visually-hidden">Next</span></button></div><input class="form-control" aria-label="Reference" data-subject="plain"></div>`,
			)
			teardown.add(() => fixture.remove())
			const start = requireValue(fixture.querySelector<HTMLElement>('[data-start]'))
			const carousel = requireValue(fixture.querySelector<HTMLElement>('[data-subject="carousel"]'))
			const inner = requireValue(carousel.querySelector<HTMLElement>('.carousel-inner'))
			const prev = requireValue(fixture.querySelector<HTMLButtonElement>('[data-subject="prev"]'))
			const next = requireValue(fixture.querySelector<HTMLButtonElement>('[data-subject="next"]'))
			const plain = requireValue(fixture.querySelector<HTMLInputElement>('[data-subject="plain"]'))
			expect(readStyle(carousel, 'overflow')).toBe('visible')
			expect(readStyle(inner, 'overflow')).toBe('hidden')
			for (const arrow of [prev, next]) {
				expect(readStyle(arrow, 'box-shadow')).toBe('none')
				expect(readStyle(arrow, 'outline-style')).toBe('none')
			}
			await userEvent.click(prev)
			await waitForAnimations(prev)
			expect(prev.matches(':focus')).toBe(true)
			expect(prev.matches(':focus-visible')).toBe(false)
			expect(readStyle(prev, 'box-shadow')).toBe('none')
			expect(readStyle(prev, 'outline-style')).toBe('none')
			await releasePointer()
			start.focus()
			const frame = carousel.getBoundingClientRect()
			const arrows: Array<{
				readonly name: string
				readonly shadow: string
				readonly outline: string
				readonly inside: boolean
				readonly flushEdge: boolean
			}> = []
			const targets: ReadonlyArray<readonly [string, HTMLButtonElement]> = [
				['prev', prev],
				['next', next],
			]
			for (const [name, arrow] of targets) {
				await userEvent.tab()
				await waitForAnimations(arrow)
				expect(document.activeElement).toBe(arrow)
				expect(arrow.matches(':focus-visible')).toBe(true)
				const box = arrow.getBoundingClientRect()
				arrows.push({
					name,
					shadow: readStyle(arrow, 'box-shadow'),
					outline: readStyle(arrow, 'outline-style'),
					inside:
						box.left >= frame.left &&
						box.right <= frame.right &&
						box.top >= frame.top &&
						box.bottom <= frame.bottom,
					flushEdge: name === 'prev' ? box.left === frame.left : box.right === frame.right,
				})
			}
			await userEvent.tab()
			await waitForAnimations(plain)
			const expected = `${readStyle(plain, 'box-shadow')} inset`
			expect(arrows, `${look.name} carousel arrows`).toStrictEqual([
				{ name: 'prev', shadow: expected, outline: 'none', inside: true, flushEdge: true },
				{ name: 'next', shadow: expected, outline: 'none', inside: true, flushEdge: true },
			])
		},
	)

	it.each(CONTRAST_LOOKS)(
		'draws the focus ring of the pack on a keyboard-focused form-control-plaintext, and draws none at rest, in $name',
		async (look) => {
			teardown.add(() => releaseMedia())
			await stageMedia({ motion: false })
			for (const text of [bootstrap, styles, themes, onehalf]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const theme = look.pack ? ' data-vn-theme="onehalf"' : ''
			const fixture = render(
				`<div data-bs-theme="${look.mode}"${theme} class="bg-body text-body p-3"><button type="button" data-start>Start</button><input class="form-control-plaintext" readonly value="Kiel" aria-label="Plaintext port" data-subject="plaintext"><input class="form-control" readonly value="Kiel" aria-label="Plain port" data-subject="plain"></div>`,
			)
			teardown.add(() => fixture.remove())
			const start = requireValue(fixture.querySelector<HTMLElement>('[data-start]'))
			const plaintext = requireValue(
				fixture.querySelector<HTMLInputElement>('[data-subject="plaintext"]'),
			)
			const plain = requireValue(fixture.querySelector<HTMLInputElement>('[data-subject="plain"]'))
			expect(readStyle(plaintext, 'box-shadow')).toBe('none')
			expect(readStyle(plaintext, 'outline-style')).toBe('none')
			start.focus()
			await userEvent.tab()
			await waitForAnimations(plaintext)
			expect(document.activeElement).toBe(plaintext)
			expect(plaintext.matches(':focus-visible')).toBe(true)
			const plaintextFocus = [
				readStyle(plaintext, 'box-shadow'),
				readStyle(plaintext, 'outline-style'),
			]
			await userEvent.tab()
			await waitForAnimations(plain)
			expect(document.activeElement).toBe(plain)
			expect(plain.matches(':focus-visible')).toBe(true)
			const plainFocus = [readStyle(plain, 'box-shadow'), readStyle(plain, 'outline-style')]
			expect(plaintextFocus[0], `${look.name} plaintext shadow`).not.toBe('none')
			expect(plaintextFocus, `${look.name} plaintext focus`).toStrictEqual(plainFocus)
		},
	)
})

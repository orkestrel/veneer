import type { MatrixCase } from '@orkestrel/test'
import derived from '../../fixtures/styles/onehalf.json'
import highcontrastDerived from '../../fixtures/styles/highcontrast.json'
import mountMatrix from '../../fixtures/matrices/mount.md?raw'
import bootstrapSheet from '../../../dist/src/bootstrap/index.css?raw'
import stylesSheet from '../../../dist/src/styles/index.css?raw'
import * as browser from '@src/browser'
import {
	createVeneerTime,
	createVeneer,
	createVeneerWake,
	createVeneerFullscreen,
	createVeneerSplitter,
	Veneer,
	VeneerRegistry,
	createBootstrapCarouselPlugin,
	createBootstrapModalPlugin,
	createVeneerSplitterPlugin,
	BOOTSTRAP_MODAL_EVENTS,
} from '@src/browser'
import {
	buildMatrixSubjects,
	createRecorder,
	filterMatrixRows,
	parseMatrix,
	replaceMatrixOutcome,
	requireValue,
	scanMatrixCases,
	waitForCondition,
} from '@orkestrel/test'
import {
	adoptSheet,
	clickAccessible,
	matchesColor,
	mount,
	parkPointer,
	pressKeys,
	readAccessibilityNode,
	readClasses,
	readColorContrast,
	readPixels,
	readRole,
	readStyle,
	render,
	sendProtocol,
	tapTouch,
} from '@orkestrel/test/browser'
import { CLASS_NAMES, TOKEN_NAMES } from '@src/core'
import { attempt, isObject, isString } from '@orkestrel/contract'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import {
	EVENT_ROWS,
	FRAGMENTS,
	OWNERSHIP,
	PACK_STORAGE,
	SECTIONS,
} from '../../../app/browser/constants.js'
import { createScreen, createShell } from '../../../app/browser/factories.js'
import {
	collectFamilies,
	collectNames,
	describeColor,
	inferSection,
	scanFragments,
} from '../../../app/browser/helpers.js'
import { Reference } from '../../../app/browser/Reference.js'
import tokens from '../../../app/browser/sections/tokens.html?raw'
import tree from '../../../app/browser/sections/tree.html?raw'
import {
	readPaintedContrast,
	BODY_BACKGROUNDS,
	COMPONENT_WAIT,
	PACK_BACKGROUNDS,
	THEME_LABELS,
	applyPack,
	applyTheme,
	buildShowcase,
	clickContents,
	destroyShowcase,
	dispatchIntakeSelection,
	enterShowcaseRegion,
	readDisabledContrast,
	readLineBoxes,
	readMarkContrast,
	readOpacityChain,
	readSelectorText,
	readTheme,
	resetShowcase,
	resolveSpecimen,
	waitForPaint,
	recordWindowErrors,
} from '../../setupBrowser.js'

const VIEWPORT = Object.freeze({ width: innerWidth, height: innerHeight })
// One address of each kind, each on a screen of its own, so a first pass meets every screen empty.
const MOUNT_ADDRESSES = [
	{ hash: 'section', id: 'badge', owner: 'badge' },
	{ hash: 'authored', id: 'splitter-horizontal-host', owner: 'splitter' },
	{ hash: 'generated', id: 'sequence-timeline', owner: 'steps-timeline' },
	{ hash: 'generated', id: 'spacing-tab-gap', owner: 'spacing' },
	{ hash: 'stale', id: 'accordion-nothing', owner: 'accordion' },
	{ hash: 'unknown', id: 'nowhere', owner: 'nowhere' },
] as const
const FILLED_SCREENS = '[data-workbench-screen]:not(:empty)'
const SHOWN_SCREEN = '[data-workbench-screen]:not([hidden])'
const MOUNT_STATES: Readonly<Record<string, (reference: Reference) => unknown>> = {
	empty: () => undefined,
	filled: (reference) => reference.mount('charts'),
	ended: (reference) => reference.destroy(),
}
const MOUNT_EVENTS: Readonly<Record<string, (reference: Reference) => unknown>> = {
	arrive: (reference) => reference.mount('charts'),
	// The Charts specimen measures through this interface, so it refuses to start without it.
	throw: (reference) => {
		Reflect.deleteProperty(window, 'ResizeObserver')
		return reference.mount('charts')
	},
	hide: () => {
		window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }))
	},
}
const TREE_SPECIMENS = ['Lines between levels', 'Checkbox outline', 'Reporting lines'] as const
// The first press only waits, so the shape at rest is read beside each later one.
const LANE_PRESSES: ReadonlyArray<(parent: HTMLElement, leaf: HTMLElement) => Promise<unknown>> = [
	() => waitForPaint(),
	() => pressKeys(' '),
	() => pressKeys('{ArrowDown}{ArrowDown} '),
	(parent) => userEvent.click(parent),
	(_parent, leaf) => {
		// A click can stop the smooth scroll of a key press before the row stands on the screen.
		leaf.scrollIntoView({ behavior: 'instant', block: 'center' })
		return tapTouch(leaf)
	},
	(parent) => tapTouch(parent),
	(parent) => tapTouch(parent),
]

describe('Customize', () => {
	afterEach(() => {
		destroyShowcase()
		localStorage.removeItem(PACK_STORAGE)
		history.replaceState(null, '', `${location.pathname}${location.search}`)
	})

	it('draws a figure for every group of Veneer tokens but the six another section shows in use', () => {
		const host = document.createElement('div')
		host.innerHTML = tokens
		// The engine or the section of each of these groups lists its tokens where it uses them.
		const elsewhere = ['row', 'content', 'inset', 'palette', 'toast', 'toaster']
		const groups = Object.keys(TOKEN_NAMES.veneer)
		expect(elsewhere.filter((group) => !groups.includes(group))).toStrictEqual([])
		expect(
			Array.from(host.querySelectorAll('figure[aria-labelledby]'), (figure) =>
				figure.getAttribute('aria-labelledby'),
			).toSorted(),
		).toStrictEqual(
			groups
				.filter((group) => !elsewhere.includes(group))
				.map((group) => `tokens-${group}-title`)
				.toSorted(),
		)
	})

	it('contrasts the default progress glide against none in Tokens and sets resize offset and floor tokens without a style attribute', async () => {
		const sheetsBefore = document.adoptedStyleSheets.length
		await buildShowcase()
		await enterShowcaseRegion('Tokens')
		const figure = requireValue(document.getElementById('tokens-progress'))
		const bars = [...figure.querySelectorAll<HTMLElement>('.progress-bar[data-vn-share]')]
		const button = requireValue(
			figure.querySelector<HTMLButtonElement>('[data-tokens-progress-move]'),
		)
		expect(bars).toHaveLength(2)
		expect(
			figure.querySelector('[data-workbench-read="--vn-progress-transition"]')?.textContent,
		).toBe('inline-size 0.6s ease')
		expect(bars.map((bar) => getComputedStyle(bar).transitionProperty)).toStrictEqual([
			'inline-size',
			'none',
		])
		expect(bars.map((bar) => bar.dataset.vnShare)).toStrictEqual(['25', '25'])
		await page.elementLocator(button).click()
		expect(bars.map((bar) => bar.dataset.vnShare)).toStrictEqual(['75', '75'])
		await page.elementLocator(button).click()
		expect(bars.map((bar) => bar.dataset.vnShare)).toStrictEqual(['25', '25'])

		await enterShowcaseRegion('Resize')
		const cap = requireValue(document.getElementById('resize-cap'))
		const dock = requireValue(cap.querySelector<HTMLElement>('[data-resize-offset]'))
		expect(cap.querySelectorAll('[style]')).toHaveLength(0)
		expect([
			getComputedStyle(dock).getPropertyValue('--vn-svh-offset').trim(),
			getComputedStyle(dock).getPropertyValue('--vn-svh-min').trim(),
			dock.scrollHeight > dock.clientHeight,
		]).toStrictEqual(['80svh', '8rem', true])
		destroyShowcase()
		expect(document.adoptedStyleSheets.length).toBe(sheetsBefore)
	})

	it.each([undefined, 'onehalf', 'highcontrast'] as const)(
		'frames each Themes specimen in both packs and both modes on a page with the pack %s',
		async (packed) => {
			await buildShowcase()
			await applyPack(packed)
			await enterShowcaseRegion('Themes')
			const figures = [...document.querySelectorAll('#themes figure')].filter(
				(figure) => figure.id !== 'themes-packs',
			)
			expect(figures.map((figure) => figure.id)).toStrictEqual([
				'themes-buttons',
				'themes-tables',
				'themes-checks',
				'themes-validation',
				'themes-navs',
				'themes-list-group',
				'themes-status',
			])
			for (const figure of figures) {
				const grid = requireValue(figure.querySelector('.card-body > .row'))
				expect(grid.classList.contains('row-cols-1')).toBe(true)
				expect(grid.classList.contains('row-cols-md-2')).toBe(true)
				const frames = [...figure.querySelectorAll<HTMLElement>('[data-vn-theme][data-bs-theme]')]
				expect(
					frames.map((frame) => `${frame.dataset.vnTheme ?? ''} ${frame.dataset.bsTheme ?? ''}`),
				).toStrictEqual([
					'default light',
					'default dark',
					'onehalf light',
					'onehalf dark',
					'highcontrast light',
					'highcontrast dark',
				])
				const backgrounds = [
					BODY_BACKGROUNDS.light,
					BODY_BACKGROUNDS.dark,
					PACK_BACKGROUNDS.light,
					PACK_BACKGROUNDS.dark,
					highcontrastDerived.light['--bs-body-bg'],
					highcontrastDerived.dark['--bs-body-bg'],
				]
				expect(
					frames.map((frame, index) =>
						matchesColor(readStyle(frame, 'background-color'), requireValue(backgrounds[index])),
					),
				).toStrictEqual([true, true, true, true, true, true])
			}
			// Each pack's frames resolve their own hover token whatever pack stands on the page root.
			const hovers = [
				['[data-vn-theme="default"][data-bs-theme="light"]', '#0b5ed7'],
				['[data-vn-theme="default"][data-bs-theme="dark"]', '#0b5ed7'],
				[
					'[data-vn-theme="onehalf"][data-bs-theme="dark"]',
					derived.dark['--vn-btn-primary-hover-bg'],
				],
				[
					'[data-vn-theme="highcontrast"][data-bs-theme="light"]',
					highcontrastDerived.light['--vn-btn-primary-hover-bg'],
				],
				[
					'[data-vn-theme="highcontrast"][data-bs-theme="dark"]',
					highcontrastDerived.dark['--vn-btn-primary-hover-bg'],
				],
			] as const
			expect(
				hovers.map(([selector, expected]) =>
					matchesColor(
						getComputedStyle(requireValue(document.querySelector(`#themes-buttons ${selector}`)))
							.getPropertyValue('--vn-btn-primary-hover-bg')
							.trim(),
						expected,
					),
				),
			).toStrictEqual([true, true, true, true, true])
		},
	)

	it('reads the color mode of the page and of each frame, and rereads the page after a mode change', async () => {
		await buildShowcase()
		const theme = readTheme()
		await enterShowcaseRegion('Color modes')
		const other = theme === 'light' ? 'dark' : 'light'
		const root = '#color-modes-page [data-workbench-read="--bs-body-bg"]'
		expect(matchesColor(readSelectorText(root), BODY_BACKGROUNDS[theme])).toBe(true)
		const cells = [
			...document.querySelectorAll(
				'#color-modes-packs tbody tr:first-child code[data-workbench-read]',
			),
		].map((cell) => cell.textContent)
		expect(cells.filter((cell) => !/^#[\da-f]{6}(?:[\da-f]{2})?$/u.test(cell ?? ''))).toStrictEqual(
			[],
		)
		expect(
			cells.map((cell, index) =>
				matchesColor(
					cell,
					requireValue(
						[
							BODY_BACKGROUNDS.light,
							BODY_BACKGROUNDS.dark,
							PACK_BACKGROUNDS.light,
							PACK_BACKGROUNDS.dark,
						][index],
					),
				),
			),
		).toStrictEqual([true, true, true, true])
		// The Chosen mode specimen shows Light and Dark too, so the header scopes the button.
		const header = page.getByRole('banner')
		await header.getByRole('button', { name: THEME_LABELS[other], exact: true }).click()
		await waitForPaint()
		expect(matchesColor(readSelectorText(root), BODY_BACKGROUNDS[other])).toBe(true)
		// A subtree keeps its own mode whatever the page's.
		expect(
			matchesColor(
				readSelectorText('#color-modes-subtree-dark [data-workbench-read]'),
				BODY_BACKGROUNDS.dark,
			),
		).toBe(true)
		expect(
			matchesColor(
				readSelectorText('#color-modes-subtree-light [data-workbench-read]'),
				BODY_BACKGROUNDS.light,
			),
		).toBe(true)
	})

	it('paints the chosen mode on the Color modes specimen alone and states the choice and the mode', async () => {
		await sendProtocol('Emulation.setEmulatedMedia', {
			features: [{ name: 'prefers-color-scheme', value: 'dark' }],
		})
		try {
			await buildShowcase()
			const theme = readTheme()
			await enterShowcaseRegion('Color modes')
			const host = requireValue(document.querySelector<HTMLElement>('#color-modes-choice'))
			expect([host.dataset.bsTheme, host.querySelector('output')?.value]).toStrictEqual([
				'dark',
				'Choice: system. Mode: dark.',
			])
			const pressed: unknown[] = []
			for (const name of ['Light', 'Dark', 'System']) {
				await page.elementLocator(host).getByRole('button', { name, exact: true }).click()
				pressed.push([
					host.dataset.bsTheme,
					matchesColor(getComputedStyle(host).backgroundColor, BODY_BACKGROUNDS.dark),
					host.querySelector('output')?.value,
					[...host.querySelectorAll('[aria-pressed="true"].active')].map((button) =>
						button.textContent.trim(),
					),
				])
			}
			expect(pressed).toStrictEqual([
				['light', false, 'Choice: light. Mode: light.', ['Light']],
				['dark', true, 'Choice: dark. Mode: dark.', ['Dark']],
				['dark', true, 'Choice: system. Mode: dark.', ['System']],
			])
			expect(document.documentElement.getAttribute('data-bs-theme')).toBe(theme)
			destroyShowcase()
			expect(host.hasAttribute('data-bs-theme')).toBe(false)
		} finally {
			await sendProtocol('Emulation.setEmulatedMedia', { features: [] })
		}
	}, 60_000)

	it('reads each contrast scope beside the Bootstrap value it replaces', async () => {
		await buildShowcase()
		await enterShowcaseRegion('Contrast')
		const hold = requireValue(document.getElementById('contrast-boundary-hold'))
		// The Color modes section reads the same token for its own frames, so each reading names its section.
		const boundary = readSelectorText('#contrast [data-workbench-read="border-top-color"]')
		const bootstrapBoundary = readSelectorText(
			'#contrast [data-workbench-read="--bs-border-color"]',
		)
		// Each reading prints the computed color as lowercase hex, and the hex is the same color.
		const hex = /^#[\da-f]{6}(?:[\da-f]{2})?$/u
		expect(boundary).toMatch(hex)
		expect(bootstrapBoundary).toMatch(hex)
		expect(boundary).toBe(describeColor(readStyle(hold, 'border-top-color')))
		expect(matchesColor(boundary, readStyle(hold, 'border-top-color'))).toBe(true)
		expect(matchesColor(boundary, bootstrapBoundary)).toBe(false)
		expect(readMarkContrast(hold)).toBeGreaterThanOrEqual(3)
		const cancel = requireValue(document.getElementById('contrast-lift-secondary'))
		const ink = readSelectorText(
			'[data-workbench-probe="#contrast-lift-secondary"][data-workbench-read="color"]',
		)
		expect(ink).toMatch(hex)
		expect(ink).toBe(describeColor(readStyle(cancel, 'color')))
		expect(matchesColor(ink, readStyle(cancel, 'color'))).toBe(true)
		expect(
			matchesColor(
				ink,
				readSelectorText(
					'[data-workbench-probe="#contrast-lift-secondary"][data-workbench-read="--bs-btn-color"]',
				),
			),
		).toBe(false)
		// A `contrast-none` group in each specimen reads Bootstrap's own value, the token the scope replaces.
		const stockBoundary = readSelectorText(
			'[data-workbench-probe="#contrast-boundary-stock-hold"][data-workbench-read="border-top-color"]',
		)
		const stockHold = requireValue(document.getElementById('contrast-boundary-stock-hold'))
		expect(stockBoundary).toMatch(hex)
		expect(stockBoundary).toBe(describeColor(readStyle(stockHold, 'border-top-color')))
		expect(matchesColor(stockBoundary, readStyle(stockHold, 'border-top-color'))).toBe(true)
		expect(matchesColor(stockBoundary, bootstrapBoundary)).toBe(true)
		const stockInk = readSelectorText(
			'[data-workbench-probe="#contrast-lift-stock-secondary"][data-workbench-read="color"]',
		)
		const stockSecondary = requireValue(document.getElementById('contrast-lift-stock-secondary'))
		expect(stockInk).toMatch(hex)
		expect(stockInk).toBe(describeColor(readStyle(stockSecondary, 'color')))
		expect(matchesColor(stockInk, readStyle(stockSecondary, 'color'))).toBe(true)
		expect(
			matchesColor(
				stockInk,
				readSelectorText(
					'[data-workbench-probe="#contrast-lift-secondary"][data-workbench-read="--bs-btn-color"]',
				),
			),
		).toBe(true)
		// The field specimen reads its boundary in the secondary text color, and its stock twin reads
		// Bootstrap's border color, which is the token the scope replaces.
		const berth = requireValue(document.getElementById('contrast-field-berth'))
		const fieldBoundary = readSelectorText(
			'[data-workbench-probe="#contrast-field-berth"][data-workbench-read="border-top-color"]',
		)
		const stockField = readSelectorText(
			'[data-workbench-probe="#contrast-field-stock-berth"][data-workbench-read="border-top-color"]',
		)
		expect(fieldBoundary).toBe(describeColor(readStyle(berth, 'border-top-color')))
		expect(fieldBoundary).toMatch(hex)
		expect(stockField).toMatch(hex)
		expect(matchesColor(fieldBoundary, stockField)).toBe(false)
		expect(
			matchesColor(
				stockField,
				readSelectorText(
					'[data-workbench-probe="#contrast-field-berth"][data-workbench-read="--bs-border-color"]',
				),
			),
		).toBe(true)
		expect(readMarkContrast(berth)).toBeGreaterThanOrEqual(3)
		// The disabled specimen reads the secondary pair, and its stock twin reads Bootstrap's own fill.
		const save = requireValue(document.getElementById('contrast-disabled-save'))
		const disabledInk = readSelectorText(
			'[data-workbench-probe="#contrast-disabled-save"][data-workbench-read="color"]',
		)
		const stockDisabledInk = readSelectorText(
			'[data-workbench-probe="#contrast-disabled-stock-save"][data-workbench-read="color"]',
		)
		expect(disabledInk).toMatch(hex)
		expect(disabledInk).toBe(describeColor(readStyle(save, 'color')))
		expect(matchesColor(disabledInk, stockDisabledInk)).toBe(false)
		expect(
			matchesColor(
				readSelectorText(
					'[data-workbench-probe="#contrast-disabled-save"][data-workbench-read="background-color"]',
				),
				readStyle(save, 'background-color'),
			),
		).toBe(true)
		expect(readOpacityChain(save)).toBe(1)
		expect(readPaintedContrast(save)).toBeGreaterThanOrEqual(4.5)
		expect(
			readOpacityChain(requireValue(document.getElementById('contrast-disabled-stock-save'))),
		).toBeLessThan(1)
		// Every specimen sits inside the shell's contrast scopes.
		for (const id of [
			'contrast-boundary-specimen',
			'contrast-lift-specimen',
			'contrast-field-specimen',
			'contrast-disabled-specimen',
		]) {
			const shell = document.getElementById(id)?.parentElement?.closest('.contrast-check')
			expect(
				['contrast-outline', 'contrast-field', 'contrast-disabled'].map((name) =>
					shell?.classList.contains(name),
				),
				`${id}`,
			).toEqual([true, true, true])
		}
	})
})

describe('Reference', () => {
	afterEach(() => {
		destroyShowcase()
		localStorage.removeItem(PACK_STORAGE)
		history.replaceState(null, '', `${location.pathname}${location.search}`)
	})

	it('owns one root scope and releases acquired wake and fullscreen on destroy', async () => {
		const sheet = adoptSheet(bootstrapSheet + stylesSheet)
		const root = mount(createShell(document, 'light'))
		const reference = new Reference(root)
		const scope = createVeneer(root)
		try {
			for (const id of ['wake-lock', 'fullscreen']) {
				expect(reference.mount(id)).toBe(true)
				const section = requireValue(root.querySelector<HTMLElement>(`#${id}`))
				requireValue(section.closest<HTMLElement>('[data-workbench-screen]')).hidden = false
			}
			expect(createVeneer(root)).toBe(scope)
			expect(() => new Veneer(root)).toThrow('The root has a live scope')
			const wake = createVeneerWake(
				requireValue(root.querySelector<HTMLElement>('#dispatch-checklist')),
			)
			const host = requireValue(root.querySelector<HTMLElement>('#fullscreen-preview'))
			const fullscreen = createVeneerFullscreen(host)
			// Control: the unacquired engines hold no platform resource.
			expect(wake.requested).toBe(false)
			expect(fullscreen.active).toBe(false)
			await wake.acquire()
			expect(wake.requested).toBe(true)
			await page
				.getByRole('region', { name: 'Dispatch preview', exact: true })
				.getByRole('button', { name: 'Fullscreen', exact: true })
				.click()
			await waitForCondition(
				'the reference preview enters native fullscreen',
				() => document.fullscreenElement === host,
				COMPONENT_WAIT,
			)
			expect(fullscreen.active).toBe(true)
			const status = requireValue(host.querySelector('output'))
			await waitForCondition(
				'the status line names fullscreen',
				() => status.textContent === 'Fullscreen',
				COMPONENT_WAIT,
			)
			expect(status.parentElement?.dataset.vnTone).toBe('success')
			reference.destroy()
			await waitForCondition(
				'destroy releases fullscreen',
				() => document.fullscreenElement === null,
				COMPONENT_WAIT,
			)
			expect(wake.requested).toBe(false)
			expect(wake.active).toBe(false)
			expect(scope.destroyed).toBe(true)
			expect(fullscreen.destroyed).toBe(true)
			reference.destroy()
		} finally {
			reference.destroy()
			const exit = document.fullscreenElement === null ? undefined : document.exitFullscreen()
			await exit
			root.remove()
			sheet.release()
		}
	})

	it('refuses a File drop file over the size its own host states, and holds a host that states none to no limit', () => {
		const root = mount(document.createElement('div'))
		root.append(
			createScreen(
				document,
				requireValue(SECTIONS.find(({ id }) => id === 'file-drop')),
				collectFamilies([], OWNERSHIP),
			),
		)
		const [area, form] = ['file-drop-input', 'file-drop-attach-input'].map((id) =>
			requireValue(root.querySelector<HTMLElement>(`[data-vn-intake="${id}"]`)),
		)
		const hosts = [requireValue(area), requireValue(form)]
		expect(
			hosts.map((host) => [
				host.getAttribute('data-vn-limit-size'),
				host.getAttribute('data-vn-limit-count'),
			]),
		).toStrictEqual([
			['5242880', '5'],
			['5242880', '5'],
		])
		// The form's host loses its size before the scope boots, so a limit the plugin carried would
		// still refuse its file.
		requireValue(form).removeAttribute('data-vn-limit-size')
		const reference = new Reference(root)
		try {
			const large = new File([new Uint8Array(5_242_881)], 'large.txt', { type: 'text/plain' })
			for (const host of hosts)
				dispatchIntakeSelection(requireValue(host.querySelector('input')), [large])
			expect(root.querySelector('#file-drop-refused')?.textContent).toBe('large.txt exceeds 5 MiB.')
			expect(root.querySelector('#file-drop-accepted')?.textContent).toBe('None yet')
			expect(requireValue(form).closest('form')?.querySelector('output')?.value).toBe(
				'1 file attached.',
			)
		} finally {
			reference.destroy()
			root.remove()
		}
	})

	it('keeps the word and width of each armed specimen Reset in the danger fill, and states its loss beside it', async () => {
		await buildShowcase()
		await enterShowcaseRegion('Form state')
		await page
			.getByRole('textbox', { name: 'Dispatch reference', exact: true })
			.fill('Southbound parcels')
		await enterShowcaseRegion('Tags input')
		requireValue(
			document.querySelector<HTMLSelectElement>('#tags-recipients')?.options[0],
		).selected = false
		await enterShowcaseRegion('File drop')
		dispatchIntakeSelection(
			requireValue(document.querySelector<HTMLInputElement>('#file-drop-attach-input')),
			[new File(['berth'], 'berth.txt', { type: 'text/plain' })],
		)
		for (const [title, selector, sentence, rest] of [
			[
				'Form state',
				'#form-state form[data-vn-form]',
				'Press Reset again to return the dispatch preferences to their last saved values.',
				'btn-body',
			],
			[
				'Tags input',
				'#tags-input form:has([data-tags-reset])',
				'Press Reset again to return the recipients to Harbor desk.',
				'btn-body',
			],
			[
				'File drop',
				'#file-drop form:has(button[type="reset"])',
				'Press Reset again to remove every attached file.',
				'btn-body',
			],
		] as const) {
			await enterShowcaseRegion(title)
			const form = requireValue(document.querySelector<HTMLFormElement>(selector))
			const reset = requireValue(form.querySelector<HTMLButtonElement>('button[type="reset"]'))
			const status = requireValue(
				form.querySelector<HTMLOutputElement>('output[aria-label$=" status"]'),
			)
			const width = reset.getBoundingClientRect().width
			await userEvent.click(reset)
			expect(status.value, `${title}`).toBe(sentence)
			expect(reset.textContent.trim(), `${title}`).toBe('Reset')
			expect(reset.getBoundingClientRect().width, `${title}`).toBe(width)
			expect([...reset.classList], `${title}`).toStrictEqual(['btn', 'btn-danger'])
			await userEvent.keyboard('{Escape}')
			expect([...reset.classList], `${title}`).toStrictEqual(['btn', rest])
			expect(status.value, `${title}`).not.toBe(sentence)
		}
	}, 60_000)

	it('uses the same reference lifetime for a test mount and production departure', async () => {
		await buildShowcase()
		await enterShowcaseRegion('Relative time')
		const time = createVeneerTime(
			requireValue(document.querySelector<HTMLElement>('#relative-time time')),
		)
		window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }))
		expect(time.destroyed).toBe(false)
		window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: false }))
		expect(time.destroyed).toBe(true)
		expect(document.querySelector('main')).toBeNull()
	})
})

describe('mount.md', () => {
	const matrix = parseMatrix('mount', mountMatrix)
	const families = collectFamilies(
		[...collectNames(CLASS_NAMES.bootstrap), ...collectNames(CLASS_NAMES.veneer.utilities)],
		OWNERSHIP,
	)

	afterEach(() => {
		destroyShowcase()
		localStorage.removeItem(PACK_STORAGE)
		history.replaceState(null, '', `${location.pathname}${location.search}`)
	})

	it('fills a screen on its first arrival alone, and shows and focuses what each address names', async () => {
		const table = filterMatrixRows(matrix, (row) => row.section === 'Arrivals')
		const cases: MatrixCase[] = []
		await buildShowcase()
		for (const screen of ['empty', 'filled'])
			for (const { hash, id, owner } of MOUNT_ADDRESSES) {
				location.hash = '#board'
				await waitForCondition('Board shows', () => document.activeElement?.id === 'board-title')
				const count = document.querySelectorAll(FILLED_SCREENS).length
				location.hash = `#${id}`
				await waitForCondition(
					`${id} arrives`,
					() =>
						document.querySelector<HTMLElement>(SHOWN_SCREEN)?.dataset.workbenchScreen !== 'board',
				)
				const shown = document.querySelector<HTMLElement>(SHOWN_SCREEN)?.dataset.workbenchScreen
				cases.push({
					subject: { screen, hash, departure: 'accepted' },
					observed: {
						fills: document.querySelectorAll(FILLED_SCREENS).length > count ? 'yes' : 'no',
						shows: shown === owner ? 'section' : (shown ?? 'nothing'),
						lands:
							new Map([
								[id, 'element'],
								[`${owner}-title`, 'heading'],
								['missing-title', 'heading'],
							]).get(document.activeElement?.id ?? '') ?? 'nothing',
						address: location.hash === `#${id}` ? 'kept' : 'restored',
					},
				})
			}
		expect(scanMatrixCases(table, cases)).toStrictEqual([])
		// Control: the same cases contradict a table with one planted outcome.
		expect(
			scanMatrixCases(replaceMatrixOutcome(table, 'mount-2', 'fills', 'yes'), cases),
		).not.toHaveLength(0)
	}, 60_000)

	it('keeps the screen and the address of a refused departure and focuses no target, with the screen of the target filled behind it', async () => {
		const table = filterMatrixRows(matrix, (row) => row.section === 'Arrivals')
		const cases: MatrixCase[] = []
		await buildShowcase()
		await enterShowcaseRegion('JavaScript')
		await clickAccessible('button', 'Dialog')
		const host = requireValue(document.getElementById('example-modal'))
		const modal = requireValue(
			new VeneerRegistry(document).component(createBootstrapModalPlugin(), host),
		)
		await waitForCondition('the dialog opens', () => modal.phase === 'shown', COMPONENT_WAIT)
		host.addEventListener(BOOTSTRAP_MODAL_EVENTS.hide, (event) => event.preventDefault())
		for (const screen of ['empty', 'filled'])
			for (const { hash, id, owner } of MOUNT_ADDRESSES) {
				const count = document.querySelectorAll(FILLED_SCREENS).length
				location.hash = `#${id}`
				await waitForCondition(
					`${id} is refused`,
					() => location.hash === '#javascript',
					COMPONENT_WAIT,
				)
				const shown = document.querySelector<HTMLElement>(SHOWN_SCREEN)?.dataset.workbenchScreen
				cases.push({
					subject: { screen, hash, departure: 'refused' },
					observed: {
						fills: document.querySelectorAll(FILLED_SCREENS).length > count ? 'yes' : 'no',
						shows: shown === 'javascript' ? 'current' : (shown ?? 'nothing'),
						lands: [id, `${owner}-title`, 'missing-title'].includes(
							document.activeElement?.id ?? '',
						)
							? 'element'
							: 'nothing',
						address: 'restored',
					},
				})
			}
		expect(scanMatrixCases(table, cases)).toStrictEqual([])
	}, 60_000)

	it('fills and shows the last address alone when one task changes the address two times', async () => {
		const table = filterMatrixRows(matrix, (row) => row.section === 'Changes in one task')
		await buildShowcase()
		location.hash = '#badge'
		location.hash = '#splitter'
		await waitForCondition(
			'the last address arrives',
			() => document.activeElement?.id === 'splitter-title',
		)
		const shown = [...document.querySelectorAll<HTMLElement>(SHOWN_SCREEN)].map(
			(screen) => screen.dataset.workbenchScreen,
		)
		expect(shown).toStrictEqual(['splitter'])
		expect(
			scanMatrixCases(
				table,
				[
					['first', 'badge'],
					['last', 'splitter'],
				].map(([turn = '', name = '']) => ({
					subject: { turn },
					observed: {
						builds:
							document.querySelector(`[data-workbench-screen="${name}"]:empty`) === null
								? 'yes'
								: 'no',
						arrives: shown.includes(name) ? 'yes' : 'no',
					},
				})),
			),
		).toStrictEqual([])
	})

	it('answers each call from an empty, a filled, and an ended page, and takes back a mount whose specimen throws', () => {
		const table = filterMatrixRows(matrix, (row) => row.section === 'Lifecycle transitions')
		const cases: MatrixCase[] = []
		const observer = requireValue(Object.getOwnPropertyDescriptor(window, 'ResizeObserver'))
		for (const subject of buildMatrixSubjects({
			from: Object.keys(MOUNT_STATES),
			event: Object.keys(MOUNT_EVENTS),
		})) {
			const { from, event } = subject
			const sheet = adoptSheet(bootstrapSheet + stylesSheet)
			const root = mount(createShell(document, 'light'))
			const reference = new Reference(root)
			const carrier = requireValue(root.querySelector('[data-workbench-screen="charts"]'))
			try {
				requireValue(MOUNT_STATES[String(from)])(reference)
				const before = [...carrier.childNodes]
				const answer = attempt(() => requireValue(MOUNT_EVENTS[String(event)])(reference))
				Object.defineProperty(window, 'ResizeObserver', observer)
				const after = [...carrier.childNodes]
				cases.push({
					subject,
					observed: {
						to: from === 'ended' ? 'ended' : after.length === 0 ? 'empty' : 'filled',
						answers: answer.success
							? (new Map<unknown, string>([
									[true, 'yes'],
									[false, 'no'],
								]).get(answer.value) ?? 'nothing')
							: 'error',
						nodes:
							after.length === 0
								? 'nothing'
								: after.every((node, index) => node === before[index])
									? 'same'
									: 'fresh',
					},
				})
			} finally {
				Object.defineProperty(window, 'ResizeObserver', observer)
				reference.destroy()
				root.remove()
				sheet.release()
			}
		}
		expect(scanMatrixCases(table, cases)).toStrictEqual([])
	})

	it('ends the scope of a mount whose specimen throws, and starts the same screen on the next call', () => {
		const sheet = adoptSheet(bootstrapSheet + stylesSheet)
		const root = mount(createShell(document, 'light'))
		const reference = new Reference(root)
		const carrier = requireValue(
			root.querySelector<HTMLElement>('[data-workbench-screen="charts"]'),
		)
		const observer = requireValue(Object.getOwnPropertyDescriptor(window, 'ResizeObserver'))
		try {
			Reflect.deleteProperty(window, 'ResizeObserver')
			expect(() => reference.mount('charts')).toThrow('ResizeObserver is not defined')
			Object.defineProperty(window, 'ResizeObserver', observer)
			expect(carrier.childNodes).toHaveLength(0)
			// A live scope refuses a second one, so this scope can start only where the first one ended.
			new Veneer(carrier).destroy()
			expect(reference.mount('charts')).toBe(true)
			expect(carrier.querySelector('#charts-title')).not.toBeNull()
			// Control: the filled screen has a live scope.
			expect(() => new Veneer(carrier)).toThrow('The root has a live scope')
		} finally {
			sheet.release()
			Object.defineProperty(window, 'ResizeObserver', observer)
			reference.destroy()
			root.remove()
		}
	})

	it('ends every filled screen without an error, and starts again with empty screens', async () => {
		const table = filterMatrixRows(matrix, (row) => row.section === 'Lifecycle transitions')
		const errors = createRecorder<readonly [string]>()
		const stop = recordWindowErrors(window, ({ message }) => errors.handler(message))
		try {
			const showcase = await buildShowcase()
			await enterShowcaseRegion('Splitter')
			await enterShowcaseRegion('Badge')
			expect(
				Array.from(
					document.querySelectorAll<HTMLElement>(
						'[data-workbench-screen].sticky-target:not(:empty)',
					),
					(screen) => screen.dataset.workbenchScreen,
				),
			).toStrictEqual(['reference', 'splitter', 'badge', 'missing'])
			const splitter = requireValue(
				new VeneerRegistry(document).component(
					createVeneerSplitterPlugin(),
					requireValue(document.getElementById('splitter-horizontal-host')),
				),
			)
			history.replaceState(null, '', '#board')
			showcase.destroy()
			expect(splitter.destroyed).toBe(true)
			expect(document.querySelector('[data-workbench-screen]')).toBeNull()
			showcase.destroy()
			showcase.start()
			const screens = SECTIONS.map(({ id }) =>
				requireValue(document.querySelector(`[data-workbench-screen="${id}"]`)),
			)
			expect(screens.filter((screen) => screen.hasChildNodes())).toStrictEqual([])
			expect(errors.calls).toStrictEqual([])
			const observed = { to: 'ended', answers: 'nothing', nodes: 'nothing' }
			expect(
				scanMatrixCases(table, [
					{ subject: { from: 'empty', event: 'destroy' }, observed },
					{ subject: { from: 'filled', event: 'destroy' }, observed },
					{ subject: { from: 'ended', event: 'destroy' }, observed },
					{
						subject: { from: 'ended', event: 'start' },
						observed: { to: 'empty', answers: 'nothing', nodes: 'nothing' },
					},
				]),
			).toStrictEqual([])
		} finally {
			stop()
		}
	})

	it('keeps the nodes and the typed value of a filled screen through a departure, a persisted pagehide, and a return', async () => {
		await buildShowcase()
		await enterShowcaseRegion('Form state')
		const field = requireValue(document.querySelector<HTMLInputElement>('#form-state input'))
		await userEvent.fill(field, 'Southbound parcels')
		await enterShowcaseRegion('Badge')
		window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }))
		await enterShowcaseRegion('Form state')
		expect(document.querySelector('#form-state input')).toBe(field)
		expect(field.value).toBe('Southbound parcels')
		expect(document.querySelectorAll('#form-state')).toHaveLength(1)
	})

	it('reads an element of its section, of the root, or of the shell, and never of another screen', async () => {
		const table = filterMatrixRows(matrix, (row) => row.section === 'Readings')
		await buildShowcase()
		const root = mount(createShell(document, 'light'))
		const holder = requireValue(root.querySelector('[data-workbench-screen="reference"]'))
		const probes = {
			section: '#mount-probe',
			root: 'html',
			shell: '[data-workbench-banner]',
			another: '#badge-title',
			nowhere: '#nowhere',
		}
		const section = document.createElement('section')
		section.innerHTML = [
			'<p id="mount-probe"></p>',
			...Object.values(probes).map(
				(probe) =>
					`<code data-workbench-read="display" data-workbench-probe="${probe}">words</code>`,
			),
		].join('')
		holder.append(section)
		const reference = new Reference(root)
		try {
			reference.mount('badge')
			// A change of the pack rereads every reading, with the other screen filled.
			document.documentElement.setAttribute('data-vn-theme', 'onehalf')
			await waitForPaint()
			const readings = [...section.querySelectorAll('code')].map((code) => code.textContent)
			expect(
				scanMatrixCases(
					table,
					Object.keys(probes).map((match, index) => ({
						subject: { match },
						observed: { reads: readings[index] === 'words' ? 'words' : 'value' },
					})),
				),
			).toStrictEqual([])
			// Control: the element of the other screen stands in the page.
			expect(root.querySelector(probes.another)).not.toBeNull()
		} finally {
			reference.destroy()
			root.remove()
		}
	})

	it('resolves every token of Tokens to one text with its screen alone and with every screen filled, and again after a change of mode and pack', async () => {
		await buildShowcase()
		const passes = []
		// One page at a time, because each engine requires a unique document id for the parts it names.
		for (const ids of [['tokens'], SECTIONS.map(({ id }) => id)]) {
			const root = mount(createShell(document, 'light'))
			const reference = new Reference(root)
			try {
				expect(ids.filter((id) => !reference.mount(id))).toStrictEqual([])
				const readings: Array<readonly string[]> = []
				for (const [mode, pack] of [
					['light', 'default'],
					['dark', 'default'],
					['dark', 'onehalf'],
				] as const) {
					document.documentElement.setAttribute('data-bs-theme', mode)
					document.documentElement.setAttribute('data-vn-theme', pack)
					await waitForPaint()
					readings.push(
						Array.from(
							root.querySelectorAll<HTMLElement>('#tokens [data-workbench-read]'),
							(reading) => `${reading.dataset.workbenchRead ?? ''} ${reading.textContent}`,
						),
					)
				}
				passes.push(readings)
			} finally {
				reference.destroy()
				root.remove()
			}
		}
		const [alone, filled] = passes
		expect(filled).toStrictEqual(alone)
		expect(
			alone?.flat().filter((text) => text.endsWith('Not resolved on this page')),
		).toStrictEqual([])
		expect(alone?.every((texts) => texts.length > 100)).toBe(true)
		// Control: each look resolves the tokens to other values.
		expect(new Set(alone?.map((texts) => texts.join())).size).toBe(3)
	}, 120_000)

	it('names the screen of every id that a built screen holds, and holds no id on two screens or on the shell', () => {
		const table = filterMatrixRows(matrix, (row) => row.section === 'Ids')
		const index = scanFragments(FRAGMENTS)
		const shell = createShell(document, 'light')
		const ids = SECTIONS.flatMap((section) =>
			Array.from(createScreen(document, section, families).querySelectorAll('[id]'), ({ id }) => ({
				id,
				owner: section.id,
				part: id === section.id ? 'section' : index.has(id) ? 'authored' : 'generated',
			})),
		)
		expect(new Set(ids.map(({ part }) => part))).toStrictEqual(
			new Set(['section', 'authored', 'generated']),
		)
		const strays = ids.filter(({ id, owner }) => inferSection(id, index, SECTIONS)?.id !== owner)
		expect(strays).toStrictEqual([])
		const names = [
			...ids.map(({ id }) => id),
			...Array.from(shell.querySelectorAll('[id]'), ({ id }) => id),
		]
		const repeated = names.filter((id, place) => names.indexOf(id) !== place)
		expect(repeated).toStrictEqual([])
		expect(
			scanMatrixCases(
				table,
				['section', 'authored', 'generated'].map((part) => ({
					subject: { part },
					observed: { owner: 'own', holders: 1 },
				})),
			),
		).toStrictEqual([])
	})

	it('holds a carousel that cycles by itself until its screen shows, and again after the screen leaves', async () => {
		const table = filterMatrixRows(matrix, (row) => row.section === 'Carousels')
		await buildShowcase()
		const root = mount(createShell(document, 'light'))
		const screen = requireValue(
			root.querySelector<HTMLElement>('[data-workbench-screen="reference"]'),
		)
		const host = document.createElement('div')
		host.className = 'carousel slide'
		host.dataset.bsRide = 'carousel'
		host.innerHTML =
			'<div class="carousel-inner"><div class="carousel-item active">1</div><div class="carousel-item">2</div></div>'
		screen.append(host)
		// The page and a first visit start a screen in one step, and no authored carousel cycles by itself.
		const reference = new Reference(root)
		try {
			const carousel = requireValue(
				new VeneerRegistry(document).component(createBootstrapCarouselPlugin(), host),
			)
			const cycles = [carousel.isCycling()]
			screen.hidden = false
			reference.reveal(screen)
			cycles.push(carousel.isCycling())
			await reference.depart(screen, new AbortController().signal)
			cycles.push(carousel.isCycling())
			expect(
				scanMatrixCases(
					table,
					['filled', 'shown', 'left'].map((moment, index) => ({
						subject: { moment },
						observed: { cycles: cycles[index] === true ? 'yes' : 'no' },
					})),
				),
			).toStrictEqual([])
		} finally {
			reference.destroy()
			root.remove()
		}
	})
})

describe('getting started sections', () => {
	afterEach(() => {
		destroyShowcase()
		localStorage.removeItem(PACK_STORAGE)
		history.replaceState(null, '', `${location.pathname}${location.search}`)
	})

	it('lists the layer order every loaded sheet declares and lets a later layer win over a more specific earlier rule', async () => {
		await buildShowcase()
		await clickContents('Stylesheets')
		const section = requireValue(document.getElementById('stylesheets'))
		const listed = [...section.querySelectorAll('#stylesheets-layers ol > li > code')].map(
			(code) => code.textContent,
		)
		expect(listed).toStrictEqual([
			'reset',
			'bootstrap',
			'theme',
			'elements',
			'components',
			'surfaces',
			'composables',
			'modifiers',
			'utilities',
		])
		const rows = [...section.querySelectorAll('#stylesheets-sheets tbody th code')].map(
			(code) => code.textContent,
		)
		expect(rows).toStrictEqual([
			'@orkestrel/veneer/bootstrap',
			'@orkestrel/veneer/styles',
			'@orkestrel/veneer/styles/themes',
			'@orkestrel/veneer/onehalf',
			'@orkestrel/veneer/highcontrast',
		])
		const imports = [...section.querySelectorAll('#stylesheets-sheets .bg-body-tertiary code')].map(
			(code) => code.textContent,
		)
		expect(imports).toStrictEqual([
			"@import '@orkestrel/veneer/bootstrap';",
			"@import '@orkestrel/veneer/styles';",
			"@import '@orkestrel/veneer/styles/themes';",
			"@import '@orkestrel/veneer/onehalf';",
			"@import '@orkestrel/veneer/highcontrast';",
		])
		const statements = [...document.styleSheets]
			.filter(
				(sheet) =>
					sheet.ownerNode instanceof HTMLStyleElement &&
					[
						'veneer-bootstrap',
						'veneer-styles',
						'veneer-themes',
						'veneer-onehalf',
						'veneer-highcontrast',
					].includes(sheet.ownerNode.id),
			)
			.map((sheet) =>
				[...sheet.cssRules].flatMap((rule) =>
					rule instanceof CSSLayerStatementRule ? [[...rule.nameList]] : [],
				),
			)
		expect(statements).toStrictEqual([[listed], [listed], [listed], [listed], [listed]])
		const bare = requireValue(document.getElementById('stylesheets-bare'))
		expect(readStyle(bare, 'border-top-left-radius')).toBe('6px')
		// An id rule in the earlier bootstrap layer loses to the element default's selector of no
		// specificity, because the elements layer comes later.
		const layered = adoptSheet('@layer bootstrap { #stylesheets-bare { border-radius: 0 } }')
		try {
			expect(readStyle(bare, 'border-top-left-radius')).toBe('6px')
		} finally {
			layered.release()
		}
		// Control: the same rule outside every layer wins, so the reading tells the cascades apart.
		const unlayered = adoptSheet('#stylesheets-bare { border-radius: 0 }')
		try {
			expect(readStyle(bare, 'border-top-left-radius')).toBe('0px')
		} finally {
			unlayered.release()
		}
	})

	it('generates one Events row for every published wire event and cancels a show while the switch is on', async () => {
		await buildShowcase()
		await clickContents('Events')
		const table = requireValue(document.getElementById('events-table'))
		const rendered = [...table.querySelectorAll('tbody tr')].map(
			(row) => row.querySelector('td:nth-child(3)')?.textContent ?? '',
		)
		// The published maps are read from the entry, apart from the rows the table renders.
		const published = Object.entries(browser)
			.filter(([key]) => key.endsWith('_EVENTS'))
			.flatMap(([, map]) => (isObject(map) ? Object.values(map) : []))
			.flatMap((value) =>
				isString(value) ? [value] : isObject(value) ? Object.values(value).filter(isString) : [],
			)
		expect(published).toContain('hidePrevented.bs.modal')
		expect(published).toContain('inserted.bs.popover')
		expect([...rendered].sort()).toStrictEqual([...published].sort())
		for (const row of EVENT_ROWS) {
			expect(Object.keys(row.payload).sort()).toStrictEqual(Object.keys(row.events).sort())
			expect(row.cancelable.filter((hook) => !Object.hasOwn(row.events, hook))).toStrictEqual([])
		}
		const log = requireValue(document.getElementById('events-entries'))
		const dialog = requireValue(document.getElementById('events-modal'))
		await clickAccessible('switch', 'Cancel show events')
		await clickAccessible('button', 'Dialog')
		await waitForCondition(
			'the canceled show is logged',
			() => log.textContent.includes('show.bs.modal canceled'),
			COMPONENT_WAIT,
		)
		expect(dialog.classList.contains('show')).toBe(false)
		expect([...log.children].map((entry) => entry.textContent)).toStrictEqual([
			'show.bs.modal canceled',
		])
		// Control: with the switch off, the same press opens the dialog and logs an uncanceled show.
		await clickAccessible('switch', 'Cancel show events')
		await clickAccessible('button', 'Dialog')
		await waitForCondition(
			'the dialog opens',
			() => log.lastElementChild?.textContent === 'shown.bs.modal',
			COMPONENT_WAIT,
		)
		await clickAccessible('button', 'Done')
		await waitForCondition(
			'the dialog closes',
			() => log.lastElementChild?.textContent === 'hidden.bs.modal',
			COMPONENT_WAIT,
		)
		expect([...log.children].map((entry) => entry.textContent).slice(0, 2)).toStrictEqual([
			'show.bs.modal canceled',
			'show.bs.modal',
		])
		await clickAccessible('button', 'Clear')
		expect(log.childElementCount).toBe(0)
		const region = page.getByRole('log', { name: 'Event log', exact: true }).element()
		expect(region instanceof HTMLElement ? region.innerText.trim() : '').toBe('No events yet.')
	}, 60_000)
})

describe('Suggestion lists, Status dots, and Scrollspy', () => {
	afterEach(() => {
		destroyShowcase()
		localStorage.removeItem(PACK_STORAGE)
		history.replaceState(null, '', `${location.pathname}${location.search}`)
	})

	it('reads each Timeline and Grouped history timestamp at 4.5:1 or more against its row in every look, where a current row dimmed by a color class reads under it', async () => {
		await buildShowcase()
		await enterShowcaseRegion('Steps and timeline')
		const stamps = ['Timeline', 'Grouped history'].flatMap((title) => [
			...resolveSpecimen(title).querySelectorAll<HTMLElement>('.timeline > .list-group-item > p'),
		])
		expect(stamps.map((stamp) => stamp.innerText)).toStrictEqual([
			'2026-10-14, 09:00 UTC',
			'2026-10-14, 10:00 UTC',
			'2026-10-14, 11:00 UTC',
			'09:00 UTC',
			'10:00 UTC',
			'08:30 UTC',
			'14:00 UTC',
		])
		const current = stamps.filter(
			(stamp) => stamp.parentElement?.hasAttribute('aria-current') === true,
		)
		expect(current.map((stamp) => stamp.innerText)).toStrictEqual([
			'2026-10-14, 11:00 UTC',
			'14:00 UTC',
		])
		for (const [pack, mode] of [
			[false, 'light'],
			[false, 'dark'],
			[true, 'light'],
			[true, 'dark'],
		] as const) {
			await applyPack(pack)
			await applyTheme(mode)
			const look = `${pack ? 'One Half ' : ''}${mode}`
			for (const stamp of stamps)
				expect(readPaintedContrast(stamp), `${look} ${stamp.innerText}`).toBeGreaterThanOrEqual(4.5)
			// Control: the current row's time dimmed through the secondary text class reads under the bar.
			for (const stamp of current) {
				stamp.classList.add('text-body-secondary')
				try {
					expect(readPaintedContrast(stamp), `${look} dimmed ${stamp.innerText}`).toBeLessThan(4.5)
				} finally {
					stamp.classList.remove('text-body-secondary')
				}
			}
		}
	}, 60_000)
})

describe('Phone specimens', () => {
	afterEach(() => resetShowcase(VIEWPORT))

	it.each([
		['Commands', '#commands table'],
		['Events', '#events table'],
		['Options', '#options table'],
		['State classes', '#state-classes table'],
		['Stylesheets', '#stylesheets table'],
	])(
		'holds every row of the %s table to 96 px and every cell to 3 lines at 390 px, and scrolls it sideways under its hint',
		async (title, selector) => {
			await page.viewport(390, 844)
			await buildShowcase()
			await enterShowcaseRegion(title)
			const table = requireValue(document.querySelector(selector))
			const rows = [...table.querySelectorAll('tr')]
			expect(rows.length).toBeGreaterThan(1)
			expect(
				rows
					.filter((row) => row.getBoundingClientRect().height > 96)
					.map((row) => `${row.getBoundingClientRect().height} ${row.children[0]?.textContent}`),
			).toStrictEqual([])
			expect(
				rows
					.flatMap((row) => [...row.children])
					.filter((cell) => {
						const boxes = readLineBoxes(cell)
						const top = Math.min(...boxes.map((box) => box.top))
						const bottom = Math.max(...boxes.map((box) => box.bottom))
						return (
							Math.round((bottom - top) / Number.parseFloat(readStyle(cell, 'line-height'))) > 3
						)
					})
					.map((cell) => cell.textContent.trim()),
			).toStrictEqual([])
			const region = requireValue(table.parentElement)
			expect(readRole(region)).toBe('region')
			expect(region.scrollWidth).toBeGreaterThan(region.clientWidth)
			const hint = requireValue(region.previousElementSibling)
			expect(hint.textContent.trim()).toMatch(/^Scroll sideways to read every/u)
			expect(hint.checkVisibility()).toBe(true)
			expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(390)
			// From xl no floor holds a column, so the table fits its card and the hint leaves.
			await page.viewport(1280, 844)
			expect(region.scrollWidth).toBeLessThanOrEqual(region.clientWidth)
			expect(hint.checkVisibility()).toBe(false)
		},
	)

	it('stands each Splitter reference name over its meaning at 390 px, inside its card, and beside it from xl', async () => {
		await page.viewport(390, 844)
		await buildShowcase()
		await enterShowcaseRegion('Splitter')
		const lists = [...document.querySelectorAll<HTMLElement>('#splitter dl')]
		expect(lists).toHaveLength(2)
		const names = lists.flatMap((list) => [...list.querySelectorAll('dt')])
		expect(names.length).toBeGreaterThan(2)
		for (const [width, stacked] of [
			[390, true],
			[1280, false],
		] as const) {
			await page.viewport(width, 844)
			expect(
				names
					.filter(
						(name) =>
							requireValue(name.nextElementSibling).getBoundingClientRect().top >=
								name.getBoundingClientRect().bottom !==
							stacked,
					)
					.map((name) => name.textContent.trim()),
			).toStrictEqual([])
			for (const list of lists) {
				const body = requireValue(list.parentElement)
				expect(body.scrollWidth).toBeLessThanOrEqual(body.clientWidth)
			}
			expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(width)
		}
	})

	it('keeps every token name of the Color modes table on one line at 390 px and scrolls the table sideways under its hint', async () => {
		await page.viewport(390, 844)
		await buildShowcase()
		await enterShowcaseRegion('Color modes')
		const table = requireValue(document.querySelector('#color-modes table'))
		const names = [...table.querySelectorAll('tbody th')]
		expect(names.length).toBeGreaterThan(1)
		expect(
			names.filter((name) => readLineBoxes(name).length > 1).map((name) => name.textContent.trim()),
		).toStrictEqual([])
		const region = requireValue(table.parentElement)
		expect(readRole(region)).toBe('region')
		expect(region.scrollWidth).toBeGreaterThan(region.clientWidth)
		const hint = requireValue(region.previousElementSibling)
		expect(hint.textContent.trim()).toBe('Scroll sideways to read every column.')
		expect(hint.checkVisibility()).toBe(true)
	})

	it('gives the Drop area file control the full width under its glyph and sentence at 390 px, with room for its whole text', async () => {
		await page.viewport(390, 844)
		await buildShowcase()
		await enterShowcaseRegion('File drop')
		const input = requireValue(document.querySelector<HTMLInputElement>('#file-drop-input'))
		const area = requireValue(input.closest<HTMLElement>('.drop-zone'))
		const glyph = requireValue(area.querySelector('svg'))
		const help = requireValue(document.getElementById('file-drop-help'))
		const box = input.getBoundingClientRect()
		const pad = Number.parseFloat(readStyle(area, 'padding-left'))
		expect(box.left).toBeCloseTo(area.getBoundingClientRect().left + pad, 0)
		expect(box.right).toBeCloseTo(area.getBoundingClientRect().right - pad, 0)
		expect(box.top).toBeGreaterThanOrEqual(glyph.getBoundingClientRect().bottom)
		expect(box.top).toBeGreaterThanOrEqual(help.getBoundingClientRect().bottom)
		// The browser draws the control's text itself, so its room is read against the text's own width:
		// the selector button with its padding, border, and margin, then the sentence.
		const pen = requireValue(document.createElement('canvas').getContext('2d'))
		pen.font = readStyle(input, 'font')
		const edges = ['padding-left', 'padding-right', 'border-right-width'].map((property) =>
			Number.parseFloat(readStyle(input, property, '::file-selector-button')),
		)
		const needed =
			pen.measureText('Choose Files').width +
			pen.measureText('No file chosen').width +
			edges.reduce((total, edge) => total + edge, 0)
		expect(input.files).toHaveLength(0)
		expect(
			input.clientWidth - 2 * Number.parseFloat(readStyle(input, 'padding-left')),
		).toBeGreaterThan(needed)
	})

	it('names the Log tail return command Follow in its button and its caption', async () => {
		await buildShowcase()
		await enterShowcaseRegion('Log tail')
		const section = requireValue(document.getElementById('log-tail'))
		const button = requireValue(section.querySelector('button[command="--follow"]'))
		expect(button.textContent.trim()).toBe('Follow')
		expect(
			requireValue(document.getElementById('log-tail-activity-title')).closest('figcaption')
				?.lastElementChild?.textContent,
		).toBe('Scroll up to read earlier activity. Follow returns to the end and focuses the log.')
		expect(section.textContent).not.toMatch(/newest/iu)
	})

	it('stands the contract limit directly under the rate field at 390 px, with the reserved message line after it', async () => {
		await page.viewport(390, 844)
		await buildShowcase()
		await enterShowcaseRegion('Button states')
		const field = requireValue(document.getElementById('button-states-rate'))
		const help = requireValue(document.getElementById('button-states-rate-help'))
		const line = requireValue(
			document.querySelector('#button-states-save-receipt [aria-label="Rate result"]'),
		)
		expect(help.textContent).toBe('The contract limit is 200.00.')
		expect(field.nextElementSibling).toBe(help)
		// Bootstrap's own gap from a field to its help text stands between the two.
		expect(help.getBoundingClientRect().top - field.getBoundingClientRect().bottom).toBeCloseTo(
			4,
			0,
		)
		expect(line.getBoundingClientRect().height).toBeGreaterThan(0)
		expect(line.getBoundingClientRect().top).toBeGreaterThanOrEqual(
			help.getBoundingClientRect().bottom,
		)
	})

	it('prints each splitter share rounded to one decimal place', async () => {
		await buildShowcase()
		await enterShowcaseRegion('Splitter')
		const host = requireValue(document.getElementById('splitter-horizontal-host'))
		const output = requireValue(host.parentElement?.querySelector(':scope > output'))
		const splitter = createVeneerSplitter(host)
		expect(splitter.resize(63.42281879194631)).toBe(true)
		expect(output.textContent).toBe('change.vn.splitter {"from":50,"to":63.4,"by":"api"}')
		// The rounding is the readout's alone; the panes hold the share they were given.
		expect(splitter.size).toBe(63.42281879194631)
		expect(splitter.collapse()).toBe(true)
		expect(output.textContent).toBe('change.vn.splitter {"from":63.4,"to":0,"by":"api"}')
	})

	it('states an archive that fails in the danger tint, its glyph, and the word, and drops the tint when another folder opens', async () => {
		await page.viewport(390, 844)
		await buildShowcase()
		await enterShowcaseRegion('Tree')
		const figure = resolveSpecimen('Lazy children')
		const line = requireValue(figure.querySelector<HTMLElement>('div[data-vn-tone]'))
		const status = requireValue(line.querySelector<HTMLOutputElement>(':scope > output'))
		const dot = requireValue(line.querySelector(':scope > .status-dot'))
		expect(status.value).toBe('No folder opened')
		expect(readStyle(line, 'background-color')).toBe('rgba(0, 0, 0, 0)')
		const height = line.getBoundingClientRect().height
		for (const [name, text, tone, tinted] of [
			['Offline archive', 'The archive is offline. Open it to retry.', 'danger', true],
			['Sailing archive', '2 folders opened', 'secondary', false],
		] as const) {
			await page.elementLocator(figure).getByRole('treeitem', { name, exact: true }).click()
			await waitForCondition(`the ${name} answers`, () => status.value === text, COMPONENT_WAIT)
			await waitForPaint()
			expect(line.dataset.vnTone).toBe(tone)
			expect(readStyle(line, 'background-color') !== 'rgba(0, 0, 0, 0)').toBe(tinted)
			expect(dot.classList.contains('status-dot')).toBe(true)
			expect(dot.checkVisibility({ visibilityProperty: true })).toBe(true)
			expect(readPaintedContrast(status)).toBeGreaterThan(4.5)
			expect(line.getBoundingClientRect().height).toBe(height)
		}
		expect(document.documentElement.scrollWidth).toBe(document.documentElement.clientWidth)
	}, 60_000)

	it('empties the Archive status and writes the same words again when the archive fails a second time', async () => {
		await buildShowcase()
		await enterShowcaseRegion('Tree')
		const figure = resolveSpecimen('Lazy children')
		const status = requireValue(
			figure.querySelector<HTMLOutputElement>('div[data-vn-tone] > output'),
		)
		const folder = page
			.elementLocator(figure)
			.getByRole('treeitem', { name: 'Offline archive', exact: true })
		const text = 'The archive is offline. Open it to retry.'
		await folder.click()
		await waitForCondition('the archive fails', () => status.value === text, COMPONENT_WAIT)
		const written: string[] = []
		const observer = new MutationObserver(() => written.push(status.value))
		observer.observe(status, { childList: true, characterData: true, subtree: true })
		try {
			await folder.click()
			await waitForCondition(
				'the archive fails again',
				() => written.length > 1 || status.value !== text,
				COMPONENT_WAIT,
			)
			await waitForPaint()
			expect(written).toStrictEqual(['', text])
		} finally {
			observer.disconnect()
		}
	}, 60_000)

	it('keeps the refused screen lock to one sentence, with its facts in a closed Reading disclosure under it', async () => {
		await buildShowcase()
		await enterShowcaseRegion('Wake lock')
		const card = requireValue(document.getElementById('dispatch-checklist'))
		const status = requireValue(card.querySelector('output'))
		const facts = requireValue(document.getElementById('dispatch-checklist-detail'))
		const toggle = page.getByRole('switch', { name: 'Keep screen on', exact: true })
		const descriptor = requireValue(
			Object.getOwnPropertyDescriptor(Navigator.prototype, 'wakeLock'),
		)
		expect(card.innerText).not.toContain('Reading')
		try {
			Reflect.deleteProperty(Navigator.prototype, 'wakeLock')
			await toggle.click()
			await waitForCondition('the refusal shows', () => status.textContent !== 'Screen can sleep')
			expect(status.parentElement?.dataset.vnTone).toBe('danger')
			const disclosure = requireValue(facts.closest('details'))
			expect(disclosure.checkVisibility()).toBe(true)
			expect(disclosure.open).toBe(false)
			expect(facts.checkVisibility()).toBe(false)
			const summary = requireValue(disclosure.querySelector('summary'))
			expect(summary.textContent).toBe('Reading')
			expect(summary.getBoundingClientRect().top).toBeGreaterThanOrEqual(
				status.getBoundingClientRect().bottom,
			)
			await page.elementLocator(summary).click()
			expect(disclosure.open).toBe(true)
			expect([...facts.children].slice(0, 4).map((line) => line.textContent)).toStrictEqual([
				'error name: NotSupportedError',
				`location.protocol: ${location.protocol}`,
				'isSecureContext: true',
				'navigator.wakeLock === undefined: true',
			])
		} finally {
			Object.defineProperty(Navigator.prototype, 'wakeLock', descriptor)
		}
		// An accepted request leaves no refusal to read, so the disclosure leaves with its facts.
		await toggle.click()
		await waitForCondition('the lock holds', () => status.textContent === 'Screen stays on')
		expect(status.parentElement?.dataset.vnTone).toBe('success')
		expect(facts.childElementCount).toBe(0)
		expect(card.innerText).not.toContain('Reading')
	})
})

describe('Wave 1 specimens', () => {
	afterEach(() => {
		destroyShowcase()
		localStorage.removeItem(PACK_STORAGE)
		history.replaceState(null, '', `${location.pathname}${location.search}`)
	})

	it('reads both Button states specimen buttons at 4.5:1 or more with no dimming in light and dark, where the same buttons outside the contrast-disabled scope read dimmed', async () => {
		await buildShowcase()
		await enterShowcaseRegion('Button states')
		const section = requireValue(document.getElementById('button-states'))
		const buttons = Array.from(section.querySelectorAll('button[aria-disabled="true"]'))
		expect(buttons.map((button) => button.textContent.trim())).toEqual(['Save', 'Export'])
		// The twin is the same figure outside the shell, where no `contrast-disabled` scope reaches it.
		const fixture = render('<div></div>')
		try {
			const twin = requireValue(section.querySelector('figure')).cloneNode(true)
			if (!(twin instanceof HTMLElement)) throw new TypeError('The figure is not an HTML element')
			for (const node of twin.querySelectorAll('[id]')) node.removeAttribute('id')
			twin.removeAttribute('id')
			requireValue(fixture.firstElementChild).append(twin)
			const twins = Array.from(twin.querySelectorAll('button[aria-disabled="true"]'))
			expect(twins).toHaveLength(2)
			for (const theme of ['light', 'dark']) {
				await applyTheme(theme)
				expect(
					buttons.map((button) => [readOpacityChain(button), readDisabledContrast(button) >= 4.5]),
					`${theme}`,
				).toEqual([
					[1, true],
					[1, true],
				])
				// Control: outside the scope Bootstrap dims each button, and the outline button's dimmed text
				// reads under 4.5:1 against the page.
				expect(
					twins.map((button) => readOpacityChain(button) < 1),
					`${theme}`,
				).toEqual([true, true])
				const outline = requireValue(twins[1])
				expect(
					readColorContrast(requireValue(outline.parentElement), readStyle(outline, 'color'), {
						opacity: readOpacityChain(outline),
					}),
					`${theme}`,
				).toBeLessThan(4.5)
			}
			// The shell's scope reaches the specimen and never the twin, so the two readings differ by it.
			expect(
				buttons.map((button) => button.closest('.contrast-disabled:not(.contrast-none)') !== null),
			).toEqual([true, true])
			expect(twins.map((button) => button.closest('.contrast-disabled'))).toEqual([null, null])
		} finally {
			fixture.remove()
		}
	}, 120_000)
})

describe('Tree specimens', () => {
	describe.each([
		['default', 'light', false],
		['default', 'dark', false],
		['One Half', 'light', true],
		['One Half', 'dark', true],
	] as const)('in the %s pack and %s mode at 390 px', (_pack, mode, packed) => {
		// One mount serves the cases of a look: each case drives its own figure.
		beforeAll(async () => {
			await page.viewport(1280, 844)
			await buildShowcase()
			await enterShowcaseRegion('Tree')
			await applyPack(packed)
			await applyTheme(mode)
		}, 120_000)

		beforeEach(async () => {
			await parkPointer()
			await page.viewport(390, 844)
			await waitForPaint()
		})

		afterAll(async () => {
			localStorage.removeItem(PACK_STORAGE)
			await resetShowcase(VIEWPORT)
		})

		it.each(TREE_SPECIMENS)(
			'keeps %s inside its frame at 390 px and 1280 px, with its text over 4.5:1',
			async (title) => {
				const root = document.documentElement
				const figure = resolveSpecimen(title)
				const frame = requireValue(figure.querySelector('.card-body'))
				for (const width of [390, 1280]) {
					await page.viewport(width, 844)
					await waitForPaint()
					expect(root.scrollWidth).toBe(root.clientWidth)
					const edge = frame.getBoundingClientRect().right
					const parts = [...frame.querySelectorAll('*')].filter((part) => part.checkVisibility())
					expect(parts.length).toBeGreaterThan(7)
					expect(parts.filter((part) => part.getBoundingClientRect().right > edge)).toStrictEqual(
						[],
					)
					for (const part of parts.filter(
						({ childElementCount, textContent }) =>
							childElementCount === 0 && textContent.trim() !== '',
					))
						expect(readPaintedContrast(part)).toBeGreaterThanOrEqual(4.5)
				}
			},
		)

		it('draws the lines of Lines between levels at two depths, marks a changed and a faulty file in paint and in words, and keeps the focus as a branch closes', async () => {
			const figure = resolveSpecimen('Lines between levels')
			const rows = [...figure.querySelectorAll<HTMLElement>('[role="treeitem"]')]
			const depths = rows.map((row) => Number(row.getAttribute('aria-level')))
			expect(Math.max(...depths)).toBe(3)
			// The mark of a row spans the lines of the levels around it and its own branch.
			expect(rows.map((row) => readPixels(row, 'width', '::after') || 0)).toStrictEqual(
				depths.map((depth) => (depth === 1 ? 0 : (depth - 2) * 20 + 15)),
			)
			const marked = [...figure.querySelectorAll('[role="treeitem"]:has(.visually-hidden)')]
			const names: unknown[] = []
			for (const row of marked) names.push((await readAccessibilityNode(row)).name)
			expect(names).toStrictEqual(['northeast.csv changed', '2026-11.csv faulty'])
			const changed = requireValue(figure.querySelector('[data-vn-changed]'))
			expect(readStyle(changed, 'border-bottom-style')).toBe('dashed')
			expect(readColorContrast(changed, readStyle(changed, 'border-bottom-color'))).toBeGreaterThan(
				3,
			)
			const glyph = requireValue(figure.querySelector('svg.bi'))
			expect(readColorContrast(glyph, readStyle(glyph, 'color'))).toBeGreaterThan(3)
			// The open file is the one row in the solid active fill.
			const fills = rows.map((row) => readStyle(row, 'background-color'))
			const open = rows.filter((row) => row.matches('[aria-current="true"]'))
			expect(open.map((row) => row.textContent.trim())).toStrictEqual(['drivers.csv'])
			expect(
				open.map((row) => fills.filter((fill) => fill === fills[rows.indexOf(row)]).length),
			).toStrictEqual([1])
			const branch = requireValue(rows[0])
			await userEvent.click(branch)
			expect(rows.slice(1, 5).every((row) => row.hidden)).toBe(true)
			expect(document.activeElement).toBe(branch)
			await pressKeys('{ArrowRight}')
			expect(rows.some((row) => row.hidden)).toBe(false)
			expect(document.activeElement).toBe(branch)
		})

		it('checks and unchecks the lanes of Checkbox outline by key, mouse, and touch, posts the checked ones, says the count, and holds the focus and every box', async () => {
			const figure = resolveSpecimen('Checkbox outline')
			const form = requireValue(figure.querySelector('form'))
			const rows = [...figure.querySelectorAll<HTMLElement>('[role="treeitem"]')]
			const line = requireValue(figure.querySelector<HTMLElement>('[data-vn-tone]'))
			const status = requireValue(line.querySelector('output'))
			const parent = requireValue(rows[0])
			const parentBox = requireValue(parent.querySelector('input'))
			const leaf = requireValue(rows[2])
			const readings: unknown[] = []
			// The figure's own top moves with the page, so each box reads from it.
			const shapes = new Set<string>()
			expect(status.value).toBe('1 lane selected')
			expect(parentBox.indeterminate).toBe(true)
			// A press target of 44 px stands on every checkbox, and a parent leaves its name to open the branch.
			for (const label of figure.querySelectorAll('label')) {
				const box = label.getBoundingClientRect()
				expect(
					label.checkVisibility() ? Math.min(box.width, box.height) : 44,
				).toBeGreaterThanOrEqual(44)
			}
			parent.focus()
			for (const press of LANE_PRESSES) {
				await press(parentBox, requireValue(leaf.querySelector('label')))
				await waitForPaint()
				readings.push([
					rows.findIndex((row) => row === document.activeElement),
					parent.getAttribute('aria-checked'),
					new FormData(form).getAll('lane').length,
					status.value,
				])
				const origin = figure.getBoundingClientRect().top
				shapes.add(
					[line, ...rows.filter((row) => !row.hidden)]
						.map((part) => part.getBoundingClientRect())
						.map(({ top, height }) => `${(top - origin).toFixed(1)} ${height.toFixed(1)}`)
						.join('\n'),
				)
			}
			expect(readings).toStrictEqual([
				[0, 'mixed', 1, '1 lane selected'],
				[0, 'true', 3, '3 lanes selected'],
				[2, 'mixed', 2, '2 lanes selected'],
				[0, 'true', 3, '3 lanes selected'],
				[2, 'mixed', 2, '2 lanes selected'],
				[0, 'true', 3, '3 lanes selected'],
				[0, 'false', 0, 'No lanes selected'],
			])
			expect([...shapes].slice(1)).toStrictEqual([])
			expect(parent.getAttribute('aria-expanded')).toBe('true')
			await userEvent.click(requireValue(parent.lastElementChild))
			expect(parent.getAttribute('aria-expanded')).toBe('false')
			expect(status.value).toBe('No lanes selected')
			await pressKeys('{ArrowRight}')
			expect(rows.slice(1, 4).some((row) => row.hidden)).toBe(false)
		})

		it('draws Reporting lines as three rows of boxes at 1280 px and as one indented outline at 390 px', async () => {
			const figure = resolveSpecimen('Reporting lines')
			const people = [...figure.querySelectorAll('li')].map((item) =>
				requireValue(item.firstElementChild),
			)
			expect(people).toHaveLength(7)
			const outline = people.map((person) => person.getBoundingClientRect())
			expect(outline.map(({ left }) => left - requireValue(outline[0]).left)).toStrictEqual([
				0, 20, 40, 40, 20, 40, 40,
			])
			expect(outline.map(({ top }) => top)).toStrictEqual(
				outline.map(({ top }) => top).toSorted((first, second) => first - second),
			)
			await page.viewport(1280, 844)
			await waitForPaint()
			const chart = people.map((person) => person.getBoundingClientRect())
			expect(new Set(chart.map(({ top }) => Math.round(top))).size).toBe(3)
			// Each box stands midway between the middles of the two boxes that report to it.
			const middles = chart.map(({ left, width }) => left + width / 2)
			for (const [index, first, last] of [
				[0, 1, 4],
				[1, 2, 3],
				[4, 5, 6],
			] as const)
				expect(middles[index]).toBeCloseTo(
					(requireValue(middles[first]) + requireValue(middles[last])) / 2,
					0,
				)
			const [, manager] = [...figure.querySelectorAll('li')]
			expect(readStyle(requireValue(manager), 'content', '::after')).toBe('""')
		})
	})

	it('carries no style attribute and only registry and glyph classes in every specimen of Tree', () => {
		const host = document.createElement('div')
		host.innerHTML = tree
		const titles = [...host.querySelectorAll('figcaption .fw-semibold')].map((title) =>
			title.textContent.trim(),
		)
		expect(titles).toEqual(expect.arrayContaining([...TREE_SPECIMENS]))
		expect(host.querySelectorAll('[style]')).toHaveLength(0)
		const registry = new Set(collectNames(CLASS_NAMES))
		// A `bi-NAME` class names a Bootstrap Icons glyph and carries no rule.
		for (const glyph of host.querySelectorAll('svg.bi'))
			glyph.classList.remove(...[...glyph.classList].filter((name) => name.startsWith('bi-')))
		expect([...readClasses(host)].filter((name) => !registry.has(name))).toStrictEqual([])
	})
})

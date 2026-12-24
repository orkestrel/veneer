import { GROUPS } from '../../../../app/browser/constants.js'
import {
	collectStripLinks,
	readSection,
	holdsScrollSpy,
	readGroupSections,
	readHostOverrun,
	readButton,
	readMenu,
	readShown,
	findOverlayBackdrop,
	readPanel,
	readSlide,
	readLook,
	readOthers,
	openMenu,
	closeMenu,
	clickElement,
	waitForOpen,
	waitForClosed,
	waitForPanel,
	waitForNoPanel,
	sizeFigures,
	restoreFigures,
} from '../../../setupBrowser.js'
import { createRecorder, requireValue, waitForCondition, waitForDelay } from '@orkestrel/test'
import {
	clickAccessible,
	clickDisclosure,
	collectScrollRegions,
	describeFocus,
	hoverAccessible,
	isRendered,
	parkPointer,
	pressKeys,
	readClasses,
	readPerception,
	readStates,
	readStyle,
	resolveRendered,
	traverseAccessible,
	waitForAnimations,
} from '@orkestrel/test/browser'
import {
	VENEER_ATTACH_EVENTS,
	VENEER_INTAKE_EVENTS,
	VENEER_SPLITTER_EVENTS,
	UNDECLARED_CLASS_NAMES,
	readListboxAnatomy,
} from '@src/browser'
import { CLASS_NAMES, TOKEN_NAMES } from '@src/core'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import {
	BREAKPOINTS,
	ENGINE_ROWS,
	EXAMPLE_SECTIONS,
	FRAGMENTS,
	OWNERSHIP,
	SECTIONS,
} from '../../../../app/browser/constants.js'
import { createSection } from '../../../../app/browser/factories.js'
import {
	collectFamilies,
	collectNames,
	describeFileRefusal,
} from '../../../../app/browser/helpers.js'
import { ICONS } from '../../../../app/browser/templates.js'
import {
	COMPONENT_WAIT,
	buildShowcase,
	clickContents,
	collectCatalogs,
	collectClassed,
	collectFrozenWordIds,
	collectNonDisplayTokens,
	destroyShowcase,
	enterShowcaseRegion,
	isPageLocked,
	readControlTypes,
	readListboxOptions,
	readTableCells,
	readTreeLines,
} from '../../../setupBrowser.js'

const REGISTRY: readonly string[] = collectNames(CLASS_NAMES)
const FAMILIES = collectFamilies(REGISTRY, OWNERSHIP)

const JOURNEYS = requireValue(
	Object.values(
		import.meta.glob<string>('../integration.test.ts', {
			query: '?raw',
			import: 'default',
			eager: true,
		}),
	)[0],
)
const ICON_TOKENS: ReadonlySet<string> = new Set(
	Object.values(ICONS).flatMap((markup) => {
		const template = document.createElement('template')
		template.innerHTML = markup
		return [...readClasses(template.content)]
	}),
)
// The engine reads `slide` from a carousel host's markup and writes `modal-open` to the body and
// `hide` to a closed toast, and no sheet rule declares any of the three.
const ADMITTED: ReadonlySet<string> = new Set([
	...REGISTRY,
	...ICON_TOKENS,
	UNDECLARED_CLASS_NAMES.slide,
	UNDECLARED_CLASS_NAMES.modal.open,
	UNDECLARED_CLASS_NAMES.hide,
])
// A specimen drawn in an engine state the engine would otherwise move, close, or open on load.
const FROZEN_STATES =
	'.modal.show, .offcanvas.showing, .offcanvas.hiding, .collapsing, .carousel-item-next, .carousel-item-prev, .tooltip.show, .popover.show'
// The attributes the engine's click, key, and load routes select.
const ROUTES =
	'[data-bs-toggle], [data-bs-dismiss], [data-bs-target], [data-bs-slide], [data-bs-slide-to]'
// The Combobox host ships its text input hidden so the select stands as the field until the
// engine reveals the input; no other element of a section is hidden.
const PROGRESSIVE_INPUT = '[data-vn-combobox] > input[type="text"]'
const UNADMITTED_HIDDEN = `[hidden]:not(${PROGRESSIVE_INPUT})`
// The Combobox hosts each section holds: its own searchable and grouped figures, and the Clear
// button's combobox figure.
const COMBOBOX_SECTIONS: ReadonlyMap<string, number> = new Map([
	['combobox', 2],
	['clear-button', 1],
])
const LISTBOX_HOSTS = '[data-vn-autocomplete], [data-vn-combobox], [data-vn-tagger]'
// The tolerance of the host-box reading, in pixels.
const HOST_TOLERANCE = 0.5
// The field of every listbox host the app authors, each of which opens a popup frame.
const POPUP_FIELDS: readonly string[] = [
	'autocomplete-port',
	'clear-destination',
	'clear-harbor',
	'combobox-cargo',
	'combobox-port',
	'environments-port',
	'mail-compose-recipients',
	'remote-port',
	'suggestion-lists-anchorage',
	'suggestion-lists-directory',
	'suggestion-lists-port',
	'suggestion-lists-vessel',
	'tags-recipients',
	'tags-reviewers',
	'tags-statuses',
]

describe('section census', () => {
	// AF
	it('frames every open modal, drawer, and palette placement through the viewport', () => {
		const states = [
			'command-palette-open',
			'offcanvas-options',
			'modal-options',
			'focus-management-trap',
			'go-to-open',
			'go-to-empty',
			'go-to-filtered',
			'go-to-recent',
			'accounts-detail',
			'accounts-editor-invalid',
			'mail-compose-invalid',
			'mail-compose-suggestions',
			'workspace-rename-collision',
			'workspace-remove-confirmation',
			'card-editor-screen',
			'contents-filtered',
			'contents-first-focused',
			'contents-empty',
			'contents-panel',
			'contents-current',
			'launch-contact-sent',
		]
		for (const state of states) {
			expect(
				new RegExp(
					`placeViewportCapture\\(\\s*(?:PORTFOLIO|requireValue\\(DRAWER_PORTFOLIO\\)),\\s*'${state}'`,
					'u',
				).test(JOURNEYS),
			).toBe(true)
		}
	})

	// AF2
	it('retires the duplicate Contents index capture while keeping the navigation assertion', () => {
		expect(JOURNEYS.includes("'contents-index'")).toBe(false)
		expect(JOURNEYS.includes("'contents-panel'")).toBe(true)
		expect(JOURNEYS.includes('expect(index).toHaveLength(1)')).toBe(true)
	})

	// AF2
	it.each(['dispatch-menu', 'mail-reader'])(
		'frames %s as a viewport below lg and a whole page from lg',
		(state) => {
			expect(
				new RegExp(
					`if \\(OWN\\.width < 992\\)\\s*await placeViewportCapture\\(PORTFOLIO, '${state}', CAPTURE\\)\\s*else await placeShowcaseCapture\\(PORTFOLIO, '${state}', CAPTURE\\)`,
					'u',
				).test(JOURNEYS),
			).toBe(true)
		},
	)

	// AF
	it('records the reference skip link focused through a keyboard journey', () => {
		expect(JOURNEYS.includes("'visually-hidden-specimen-focused',")).toBe(true)
		expect(JOURNEYS.includes("await traverseFocus('link', 'Skip to the shipment list')")).toBe(true)
		expect(
			/placeShowcaseCapture\(\s*PORTFOLIO,\s*'visually-hidden-specimen-focused'/u.test(JOURNEYS),
		).toBe(true)
		expect(JOURNEYS.includes('`${describeTree(region)}\\n${describeFocus(region)}`')).toBe(true)
	})

	it('places the rest capture and the named states of each Getting started section the rewrite adds', () => {
		for (const state of [
			'stylesheets-rest',
			'environments-rest',
			'environments-reduced-motion',
			'environments-forced',
			'environments-coarse',
			'options-rest',
			'events-rest',
			'events-logged',
			'commands-rest',
			'commands-copied',
		]) {
			expect(JOURNEYS.includes(`'${state}',`)).toBe(true)
			expect(
				new RegExp(`placeShowcaseCapture\\(PORTFOLIO, '${state}', CAPTURE, region\\)`, 'u').test(
					JOURNEYS,
				),
			).toBe(true)
		}
	})

	it.each(['stylesheets', 'environments', 'options', 'events', 'commands'])(
		'captions every %s figure with its titled span and ends with a Related line of reference links',
		(id) => {
			const element = createSection(
				document,
				requireValue(SECTIONS.find((section) => section.id === id)),
				FAMILIES,
			)
			const figures = [...element.querySelectorAll(':scope > .row > .col > figure.card')]
			expect(figures.length).toBeGreaterThan(1)
			for (const figure of figures) {
				const title = figure.querySelector(':scope > figcaption > span:first-child')
				expect(title?.id).toBe(`${figure.id}-title`)
				expect(title?.className).toBe('d-block fw-semibold mb-1')
				expect(figure.getAttribute('aria-labelledby')).toBe(`${figure.id}-title`)
			}
			expect(element.querySelectorAll('figcaption h3, figcaption h4')).toHaveLength(0)
			const related = requireValue(element.lastElementChild)
			expect(related.textContent.trim().startsWith('Related:')).toBe(true)
			const links = [...related.querySelectorAll('a')].map((link) => link.getAttribute('href'))
			expect(links.length).toBeGreaterThan(0)
			expect(
				links.filter((href) => !SECTIONS.some((section) => `#${section.id}` === href)),
			).toStrictEqual([])
		},
	)

	it.each(SECTIONS.map((section) => [section.title, section] as const))(
		'shows every owned class and only admitted classes in %s',
		(_title, section) => {
			const owned = [...FAMILIES]
				.filter(([owner]) => owner.section === section.id)
				.flatMap(([, names]) => names)
			expect(owned.length > 0).toBe(OWNERSHIP.some((owner) => owner.section === section.id))
			const matrix = OWNERSHIP.some(
				(owner) => owner.section === section.id && owner.template !== undefined,
			)
			expect(
				matrix || Object.hasOwn(FRAGMENTS, section.id),
				`app/browser/sections/${section.id}.html is absent`,
			).toBe(true)
			const element = createSection(document, section, FAMILIES)
			const tokens = readClasses(element)
			expect(owned.filter((name) => !tokens.has(name))).toStrictEqual([])
			expect([...tokens].filter((token) => !ADMITTED.has(token))).toStrictEqual([])
			expect(element.querySelectorAll('[style]')).toHaveLength(0)
			expect(
				[...element.querySelectorAll('figure.card')].filter(
					(figure) =>
						figure.className !==
						(figure.parentElement?.matches('.row > .col.d-flex, .row > .col-xl-12.d-flex') === true
							? 'card flex-fill mb-0'
							: 'card mb-0'),
				),
			).toStrictEqual([])
			expect(element.querySelectorAll(UNADMITTED_HIDDEN)).toHaveLength(0)
			expect(element.querySelectorAll(`${PROGRESSIVE_INPUT}[hidden]`)).toHaveLength(
				COMBOBOX_SECTIONS.get(section.id) ?? 0,
			)
		},
	)

	it('gives the status marks to Status dots and the Scrollspy state to the section that spies, and keeps no selection scope', () => {
		expect(OWNERSHIP.find((owner) => owner.prefix === 'status-dot')?.section).toBe('status-dots')
		expect(OWNERSHIP.find((owner) => owner.prefix === 'avatar')?.section).toBe('avatars')
		// Selection is Bootstrap's own solid fill, so no Veneer class or section owns it.
		expect(OWNERSHIP.filter((owner) => owner.prefix.startsWith('select'))).toStrictEqual([])
		const row = requireValue(ENGINE_ROWS.find((entry) => entry.module === 'Scrollspy'))
		expect(row.sections).toStrictEqual(['scrollspy'])
		expect(row.sections.filter((id) => !holdsScrollSpy(id, FRAGMENTS))).toStrictEqual([])
		// Control: the sections the row named before hold no spied region, so the reading refuses them.
		expect(
			['navs-tabs', 'list-group'].filter((id) => !holdsScrollSpy(id, FRAGMENTS)),
		).toStrictEqual(['navs-tabs', 'list-group'])
		expect(FRAGMENTS['steps-timeline']?.includes('status-dot')).toBe(false)
	})

	it('frames the flipped suggestion list through the viewport, where a section frame would restage the room it flips for', () => {
		const viewport = /placeViewportCapture\(\s*PORTFOLIO,\s*'suggestion-lists-flipped'/u
		expect(viewport.test(JOURNEYS)).toBe(true)
		// Control: the same state placed as a section frame does not satisfy the reading.
		expect(
			viewport.test("placeShowcaseCapture(PORTFOLIO, 'suggestion-lists-flipped', CAPTURE, region)"),
		).toBe(false)
	})

	it('frames the Customize specimens in every pack and mode, one catalog per token group, and one scope per contrast figure', () => {
		const themes = readSection('themes', createSection, SECTIONS, FAMILIES)
		const figures = [...themes.querySelectorAll('figure')].filter(
			(figure) => figure.id !== 'themes-packs',
		)
		expect(figures).toHaveLength(7)
		for (const figure of figures)
			expect(
				[...figure.querySelectorAll<HTMLElement>('[data-vn-theme]')].map(
					(frame) => `${frame.dataset.vnTheme ?? ''} ${frame.dataset.bsTheme ?? ''}`,
				),
			).toStrictEqual(['default light', 'default dark', 'one-half light', 'one-half dark'])
		const tokens = readSection('tokens', createSection, SECTIONS, FAMILIES)
		const groups = Object.keys(TOKEN_NAMES.veneer)
		expect(collectCatalogs(tokens, groups)).toStrictEqual(groups)
		// Control: a group whose figure is missing is reported.
		requireValue(tokens.querySelector('#tokens-tree')).remove()
		expect(groups.filter((key) => !collectCatalogs(tokens, groups).includes(key))).toStrictEqual([
			'tree',
		])
		const contrast = readSection('contrast', createSection, SECTIONS, FAMILIES)
		expect(
			['contrast-boundary', 'contrast-lift', 'contrast-field', 'contrast-disabled'].map((id) =>
				contrast
					.querySelector(`#${id}-specimen`)
					?.className.split(' ')
					.find((name) => name.startsWith('contrast-')),
			),
		).toStrictEqual(['contrast-check', 'contrast-outline', 'contrast-field', 'contrast-disabled'])
		expect(contrast.querySelectorAll('figure')).toHaveLength(4)
		// Every reading names a probe that the section or the document root renders.
		const unmatched = [
			readSection('color-modes', createSection, SECTIONS, FAMILIES),
			contrast,
		].flatMap((section) =>
			[...section.querySelectorAll<HTMLElement>('[data-workbench-read]')]
				.map((reading) => requireValue(reading.dataset.workbenchProbe))
				.filter((selector) => selector !== ':root' && section.querySelector(selector) === null),
		)
		expect(unmatched).toStrictEqual([])
	})

	it('places each documented specimen directly after the figure it complements', () => {
		for (const [id, slug, title, preceding] of [
			[
				'alerts',
				'alerts-documented',
				"Alert heading in Bootstrap's markup",
				'Heading and additional content',
			],
			[
				'card',
				'card-documented-titles',
				"Card titles in Bootstrap's markup",
				'Image, title, subtitle, and links',
			],
			[
				'card',
				'card-documented-header',
				"Card header heading in Bootstrap's markup",
				'Header and footer with icons',
			],
			[
				'dropdowns',
				'dropdowns-documented-header',
				"Dropdown header in Bootstrap's markup",
				'Menu content',
			],
			[
				'typography',
				'typography-documented-display',
				"Display headings in Bootstrap's markup",
				'Display headings',
			],
			[
				'typography',
				'typography-documented-inline',
				"Inline list in Bootstrap's markup",
				'Unstyled and inline lists',
			],
			[
				'typography',
				'typography-documented-description',
				"Description list in Bootstrap's markup",
				"Inline list in Bootstrap's markup",
			],
			['figures', 'figures-documented', "Figure in Bootstrap's markup", 'Figure with a caption'],
			[
				'placeholders',
				'placeholders-documented-animation',
				"Placeholder animations in Bootstrap's markup",
				'Glow and wave',
			],
			[
				'images',
				'images-documented-thumbnail',
				"Image thumbnail in Bootstrap's markup",
				'Image thumbnails',
			],
			[
				'navbar',
				'navbar-documented-text',
				'Navbar text with a link',
				'Open menu with a dropdown and text',
			],
			[
				'accordion',
				'accordion-documented',
				"Accordion in Bootstrap's markup",
				'One item open, two closed',
			],
		] as const) {
			const section = requireValue(SECTIONS.find((entry) => entry.id === id))
			const element = createSection(document, section, FAMILIES)
			const figures = element.querySelectorAll(`figure[aria-labelledby="${slug}-title"]`)
			expect(figures).toHaveLength(1)
			const figure = requireValue(figures[0])
			expect(
				requireValue(
					figure.querySelector(':scope > figcaption > span:first-child'),
				).textContent.trim(),
			).toBe(title)
			const column = requireValue(figure.parentElement)
			const previous = requireValue(column.previousElementSibling)
			expect(
				column.previousElementSibling
					?.querySelector(':scope > figure > figcaption > span:first-child')
					?.textContent.trim(),
			).toBe(preceding)
			previous.before(column)
			try {
				expect(() =>
					expect(
						column.previousElementSibling
							?.querySelector(':scope > figure > figcaption > span:first-child')
							?.textContent.trim(),
					).toBe(preceding),
				).toThrow('to be')
			} finally {
				previous.after(column)
			}
		}
	})

	it('reports a removed owned class, a planted class, a style attribute, and a hidden element', () => {
		const display = requireValue(SECTIONS.find((section) => section.id === 'display'))
		const element = createSection(document, display, FAMILIES)
		const owned = FAMILIES.get(requireValue(OWNERSHIP.find((owner) => owner.prefix === 'd'))) ?? []
		expect(owned.length).toBeGreaterThan(0)
		requireValue(element.querySelector('.d-md-none')).classList.remove('d-md-none')
		const planted = element.appendChild(document.createElement('div'))
		planted.className = 'veneer-planted px-8'
		planted.setAttribute('style', 'color: red')
		planted.hidden = true
		const host = element.appendChild(document.createElement('div'))
		host.setAttribute('data-vn-combobox', '')
		const progressive = host.appendChild(document.createElement('input'))
		progressive.type = 'text'
		progressive.hidden = true
		const stray = element.appendChild(document.createElement('input'))
		stray.type = 'text'
		stray.hidden = true
		const tokens = readClasses(element)
		expect(owned.filter((name) => !tokens.has(name))).toStrictEqual(['d-md-none'])
		expect([...tokens].filter((token) => !ADMITTED.has(token))).toStrictEqual([
			'veneer-planted',
			'px-8',
		])
		expect(element.querySelectorAll('[style]')).toHaveLength(1)
		expect([...element.querySelectorAll(UNADMITTED_HIDDEN)]).toStrictEqual([planted, stray])
		expect([...element.querySelectorAll(`${PROGRESSIVE_INPUT}[hidden]`)]).toStrictEqual([
			progressive,
		])
	})

	it('keeps every frozen-state specimen off the engine routes, and reports a planted route', () => {
		const frozen = SECTIONS.flatMap((section) => [
			...createSection(document, section, FAMILIES).querySelectorAll(FROZEN_STATES),
		])
		expect(frozen.length).toBeGreaterThan(0)
		expect(
			frozen.filter((element) => element.matches('.offcanvas, .modal')).length,
		).toBeGreaterThan(0)
		expect(
			frozen.filter(
				(element) => element.matches('.offcanvas.show') || element.querySelector(ROUTES) !== null,
			),
		).toStrictEqual([])
		const planted = requireValue(frozen.find((element) => element.matches('.modal')))
		requireValue(planted.querySelector('button')).setAttribute('data-bs-dismiss', 'modal')
		expect(planted.querySelector(ROUTES)).not.toBeNull()
	})

	it('speaks no harness word in a caption, a lead, or an accessible name of any section', () => {
		const sections = SECTIONS.map((section) => createSection(document, section, FAMILIES))
		expect(sections.length).toBeGreaterThan(0)
		expect(collectFrozenWordIds(sections)).toStrictEqual([])
		// Control: a caption and a label that use the word are caught by the same reading.
		const planted = document.createElement('section')
		planted.id = 'veneer-planted'
		planted.append('Frozen placement preview.')
		const labelled = document.createElement('button')
		labelled.id = 'veneer-labelled'
		labelled.setAttribute('aria-label', 'Frozen dismissal preview')
		const host = document.createElement('div')
		host.append(labelled)
		host.id = 'veneer-host'
		expect(collectFrozenWordIds([planted, host])).toStrictEqual(['veneer-planted', 'veneer-host'])
	})

	it("runs the command palette specimen's copy, full-screen, and link actions after its dialog closes", async () => {
		const original = { width: innerWidth, height: innerHeight }
		try {
			await page.viewport(1280, 800)
			await buildShowcase()
			await clickContents('Command palette')
			const section = requireValue(document.getElementById('command-palette'))
			const palette = requireValue(section.querySelector<HTMLElement>('.modal[data-vn-palette]'))
			const field = requireValue(palette.querySelector('input'))
			const listbox = requireValue(palette.querySelector('[role="listbox"]'))
			const preview = requireValue(document.getElementById('command-palette-preview'))
			const status = requireValue(section.querySelector('output[aria-label="Action status"]'))
			const actions = resolveRendered('button', 'Actions')
			const keys = [...palette.querySelectorAll('.modal-footer kbd')]
			expect(keys.map((key) => key.textContent)).toEqual(['↑', '↓', 'Enter', 'Esc'])
			expect(keys.every((key) => key.classList.contains('keycap'))).toBe(true)
			// Control: the specimen claims no shortcut, so Control+K stays with Go to.
			expect(field.hasAttribute('aria-keyshortcuts')).toBe(false)
			expect(status.textContent).toBe('')
			for (const [query, label] of [
				['copy', 'Copy the dispatch note'],
				['full', 'Full screen'],
				['full', 'Full screen'],
			] as const) {
				await clickAccessible('button', 'Actions')
				await waitForCondition(
					'the actions open with their field focused',
					() => palette.classList.contains('show') && document.activeElement === field,
					COMPONENT_WAIT,
				)
				expect(readListboxOptions(listbox).map((text) => text.trim())).toStrictEqual([
					'Copy the dispatch note',
					'Full screen',
					'Go to Sortable list',
				])
				await pressKeys(query)
				expect(readListboxOptions(listbox).map((text) => text.trim())).toStrictEqual([label])
				const active = document.fullscreenElement
				await pressKeys('{Enter}')
				await waitForCondition(
					`${label} runs after the actions close`,
					() =>
						!palette.classList.contains('show') &&
						(query === 'copy'
							? status.textContent === 'Copied'
							: active === null
								? document.fullscreenElement === preview && status.textContent === 'Fullscreen'
								: document.fullscreenElement === null && status.textContent === 'Windowed'),
					COMPONENT_WAIT,
				)
				expect(document.activeElement).toBe(actions)
			}
			await clickAccessible('button', 'Actions')
			await waitForCondition(
				'the actions open for the link',
				() => palette.classList.contains('show') && document.activeElement === field,
				COMPONENT_WAIT,
			)
			await pressKeys('sortable{Enter}')
			await waitForCondition(
				'the link lands on the Sortable list heading',
				() => document.activeElement?.id === 'sortable-list-title',
				COMPONENT_WAIT,
			)
			expect(location.hash).toBe('#sortable-list')
			expect(palette.classList.contains('show')).toBe(false)
		} finally {
			const exit = document.fullscreenElement === null ? undefined : document.exitFullscreen()
			await exit
			destroyShowcase()
			history.replaceState(null, '', `${location.pathname}${location.search}`)
			await page.viewport(original.width, original.height)
		}
	})

	it("starts each Command palette route 0.5rem in from its group label's text, as the grouped Combobox sets its options", async () => {
		const original = { width: innerWidth, height: innerHeight }
		const range = document.createRange()
		try {
			await page.viewport(1280, 800)
			await buildShowcase()
			await clickContents('Command palette')
			const routes = requireValue(document.getElementById('command-palette-recent'))
			// One nested step, 0.5rem at the root's font size: the option's 1.5rem inset less the label's 1rem.
			const step = Number.parseFloat(getComputedStyle(document.documentElement).fontSize) * 0.5
			const properties = [
				'font-size',
				'font-weight',
				'text-transform',
				'color',
				'padding-top',
				'padding-right',
				'padding-bottom',
				'padding-left',
			]
			await clickAccessible('button', 'Recent routes')
			await waitForCondition(
				'the routes open',
				() => routes.classList.contains('show') && isRendered(routes),
				COMPONENT_WAIT,
			)
			const group = requireValue(routes.querySelector('[role="group"]:not([data-vn-recent])'))
			const label = requireValue(group.querySelector<HTMLElement>('[role="presentation"]'))
			range.selectNodeContents(requireValue(label.lastChild))
			const labelLeft = range.getBoundingClientRect().left
			// An option's title is its last child, after any glyph the markup writes first.
			const palette = [...group.querySelectorAll('[role="option"]')].map((option) => {
				range.selectNodeContents(requireValue(option.lastChild))
				return range.getBoundingClientRect().left - labelLeft
			})
			expect(palette).toHaveLength(3)
			const labelStyle = properties.map((property) => readStyle(label, property))
			// Control: a stock item with no inset starts at the label's text, so the step can read zero.
			const plain = group.appendChild(document.createElement('a'))
			plain.className = 'dropdown-item'
			plain.setAttribute('role', 'option')
			plain.textContent = 'Plain option'
			range.selectNodeContents(requireValue(plain.firstChild))
			const control = range.getBoundingClientRect().left - labelLeft
			plain.remove()
			await pressKeys('{Escape}')
			await waitForCondition(
				'the routes close',
				() => !routes.classList.contains('show'),
				COMPONENT_WAIT,
			)
			await clickContents('Combobox')
			resolveRendered('combobox', 'Cargo class').scrollIntoView({
				block: 'center',
				behavior: 'instant',
			})
			await clickAccessible('combobox', 'Cargo class')
			await pressKeys('{ArrowDown}')
			const listbox = requireValue(
				document.querySelector<HTMLElement>('[role="listbox"][aria-label="Cargo classes"]'),
			)
			await waitForCondition(
				'the grouped list opens',
				() => isRendered(listbox) && listbox.querySelectorAll('[role="group"]').length > 0,
				COMPONENT_WAIT,
			)
			const grouped = requireValue(listbox.querySelector('[role="group"]'))
			const cargo = requireValue(grouped.querySelector<HTMLElement>('[role="presentation"]'))
			range.selectNodeContents(requireValue(cargo.lastChild))
			const cargoLeft = range.getBoundingClientRect().left
			const nested = [...grouped.querySelectorAll('[role="option"]')].map((option) => {
				range.selectNodeContents(requireValue(option.lastChild))
				return range.getBoundingClientRect().left - cargoLeft
			})
			expect(nested).toHaveLength(3)
			for (const reading of [...nested, ...palette]) expect(reading).toBeCloseTo(step, 0)
			for (const [index, reading] of palette.entries())
				expect(Math.abs(reading - requireValue(nested[index]))).toBeLessThanOrEqual(0.5)
			expect(properties.map((property) => readStyle(cargo, property))).toStrictEqual(labelStyle)
			expect(Math.abs(control)).toBeLessThanOrEqual(0.5)
			await pressKeys('{Escape}')
		} finally {
			destroyShowcase()
			history.replaceState(null, '', `${location.pathname}${location.search}`)
			await page.viewport(original.width, original.height)
		}
	}, 60_000)

	it('draws every Command palette option as a dropdown item, the grouped routes with the Combobox classes and no glyph', async () => {
		try {
			await buildShowcase()
			await clickContents('Command palette')
			const section = requireValue(document.getElementById('command-palette'))
			const actions = requireValue(section.querySelector('#command-palette-actions'))
			const routes = requireValue(section.querySelector('#command-palette-recent'))
			const flat = [...actions.querySelectorAll('[role="option"]')]
			expect(flat).toHaveLength(3)
			for (const option of flat) {
				expect(option.className).toBe('dropdown-item text-wrap hstack gap-2')
				expect(option.firstElementChild?.matches('svg.bi.flex-shrink-0')).toBe(true)
			}
			const grouped = [...routes.querySelectorAll('[role="option"]')]
			expect(grouped).toHaveLength(3)
			for (const option of grouped) {
				expect(option.className).toBe('dropdown-item text-wrap ps-4')
				expect(option.querySelector('svg')).toBeNull()
			}
			const labels = [...routes.querySelectorAll('[role="presentation"]')]
			expect(labels.map((label) => label.textContent.trim())).toStrictEqual(['Recent', 'Routes'])
			for (const label of labels) {
				expect(label.className).toBe(
					'small fw-semibold text-uppercase text-body-secondary px-3 pt-2 pb-1',
				)
				expect(label.querySelector('svg')).toBeNull()
			}
			const hints = [...actions.querySelectorAll('.modal-footer > span')]
			expect(hints.map((hint) => hint.className)).toStrictEqual(['', '', 'd-none d-sm-inline'])
			expect(hints.map((hint) => hint.textContent?.trim())).toStrictEqual([
				'↑ ↓ to move',
				'Enter to run',
				'Esc to close',
			])
		} finally {
			destroyShowcase()
			history.replaceState(null, '', `${location.pathname}${location.search}`)
		}
	})

	it('ends every popup listbox host where its field ends, so the open frame sits under the field', async () => {
		try {
			await buildShowcase()
			const hosts = [...document.querySelectorAll<HTMLElement>(LISTBOX_HOSTS)]
			const overruns: string[] = []
			for (const host of hosts) {
				const screen = host.closest<HTMLElement>('[data-workbench-screen]')
				const modal = host.closest<HTMLElement>('.modal')
				const name = `${host.closest('figure, .modal')?.id ?? 'unplaced'} > ${host.querySelector('input[id], select[id]')?.id ?? 'unnamed'}`
				for (const concealed of screen !== null && screen.hidden ? [screen] : []) {
					location.hash = `#${concealed.dataset.workbenchScreen ?? ''}`
					await waitForCondition('the host screen shows', () => !concealed.hidden, COMPONENT_WAIT)
				}
				const closed = modal !== null && !modal.classList.contains('show') ? modal : undefined
				const held = closed !== undefined && closed.id !== 'mail-compose'
				overruns.push(...(held ? [`${name}: held by a closed dialog`] : []))
				for (const dialog of closed === undefined || held ? [] : [closed]) {
					await clickAccessible('button', 'Compose')
					await waitForCondition(
						'the compose dialog shows',
						() => dialog.classList.contains('show') && host.getBoundingClientRect().height > 0,
						COMPONENT_WAIT,
					)
				}
				const popup = !held && readListboxAnatomy(host).frame.matches('[popover]')
				for (const framed of popup ? [host] : []) {
					const { block, inline } = readHostOverrun(framed)
					const over = Math.abs(block) > HOST_TOLERANCE || Math.abs(inline) > HOST_TOLERANCE
					overruns.push(
						...(over
							? [`${name}: block-end ${block.toFixed(1)}px, inline-end ${inline.toFixed(1)}px`]
							: []),
					)
				}
			}
			const popups = hosts.filter((host) => readListboxAnatomy(host).frame.matches('[popover]'))
			expect(
				popups.map((host) => host.querySelector('input[id], select[id]')?.id).sort(),
			).toStrictEqual([...POPUP_FIELDS].sort())
			expect(overruns).toStrictEqual([])
			// Control: a feedback line planted inside a host is the overrun the reading reports.
			const planted = requireValue(hosts.find((host) => host.getBoundingClientRect().height > 0))
			const line = planted.appendChild(document.createElement('p'))
			line.textContent = 'Planted feedback'
			try {
				expect(readHostOverrun(planted).block).toBeGreaterThan(HOST_TOLERANCE)
			} finally {
				line.remove()
			}
		} finally {
			destroyShowcase()
			history.replaceState(null, '', `${location.pathname}${location.search}`)
		}
	})

	it('opens the no-match Remote suggestions list within the dropdown spacer of its field', async () => {
		try {
			await buildShowcase()
			await clickContents('Remote suggestions')
			const input = requireValue(document.querySelector<HTMLInputElement>('#remote-port'))
			const host = requireValue(input.closest<HTMLElement>('[data-vn-autocomplete]'))
			const { frame } = readListboxAnatomy(host)
			await clickAccessible('combobox', 'Search the port directory')
			await pressKeys('zz')
			await waitForCondition(
				'the no-match list is open after the real debounce and the sample delay',
				() =>
					frame.matches(':popover-open') &&
					document.querySelector<HTMLOutputElement>('output[aria-label="Directory status"]')
						?.value === 'No matching ports. Try another name.',
				{ budget: 5_000 },
			)
			const spacer = getComputedStyle(frame).getPropertyValue('--bs-dropdown-spacer')
			const reach =
				Number.parseFloat(spacer) *
				Number.parseFloat(getComputedStyle(document.documentElement).fontSize)
			const gap = frame.getBoundingClientRect().top - input.getBoundingClientRect().bottom
			expect(reach).toBeGreaterThan(0)
			expect(Math.abs(gap - reach)).toBeLessThanOrEqual(HOST_TOLERANCE)
			await pressKeys('{Escape}')
		} finally {
			destroyShowcase()
			history.replaceState(null, '', `${location.pathname}${location.search}`)
		}
	})

	it('admits the icon tokens the icon templates name, and no other bi- token', () => {
		expect([...ICON_TOKENS].sort()).toStrictEqual(
			['bi', ...Object.keys(ICONS).map((name) => `bi-${name}`)].sort(),
		)
		expect(ADMITTED.has('bi-house')).toBe(true)
		expect(ADMITTED.has('bi-veneer-absent')).toBe(false)
	})
})

describe('reference foundations', () => {
	// The element sheet admits these input types, a select, a textarea, and an unclassed button.
	const BARE_TYPES = [
		'text',
		'search',
		'email',
		'url',
		'tel',
		'password',
		'number',
		'date',
		'time',
		'datetime-local',
	]

	it('places Breakpoints and Splitter around Layout, Reboot first in Content, and File drop after Flush controls, and links Files to both engines', () => {
		expect(readGroupSections('layout', GROUPS)).toStrictEqual([
			'breakpoints',
			'containers',
			'grid',
			'columns',
			'gutters',
			'splitter',
		])
		expect(readGroupSections('content', GROUPS)[0]).toBe('reboot')
		const forms = readGroupSections('forms', GROUPS)
		expect(forms.slice(0, 3)).toStrictEqual(['form-controls', 'flush-controls', 'file-drop'])
		expect(
			['breakpoints', 'splitter', 'reboot', 'file-drop'].map((id) => {
				const section = requireValue(SECTIONS.find((entry) => entry.id === id))
				return [section.title, section.group, section.kind]
			}),
		).toStrictEqual([
			['Breakpoints', 'layout', 'bootstrap-class'],
			['Splitter', 'layout', 'native'],
			['Reboot', 'content', 'bootstrap-class'],
			['File drop', 'forms', 'native'],
		])
		expect(
			requireValue(EXAMPLE_SECTIONS.find((example) => example.id === 'files')).links,
		).toStrictEqual(['form-controls', 'file-drop', 'splitter', 'list-group'])
	})

	it('builds the Breakpoints strip from display classes alone, one mark for each row of its table', () => {
		const element = readSection('breakpoints', createSection, SECTIONS, FAMILIES)
		const rows = readTableCells(element, '#breakpoints-widths')
		expect(rows.map((row) => row[1])).toStrictEqual(['None', ...BREAKPOINTS])
		// The widths table scrolls in a named, keyboard-reachable region that pins its first column.
		const region = requireValue(element.querySelector('#breakpoints-widths .table-responsive'))
		expect(region.getAttribute('role')).toBe('region')
		expect(region.getAttribute('tabindex')).toBe('0')
		expect(region.getAttribute('aria-labelledby')).toBe('breakpoints-widths-title')
		const headers = [...region.querySelectorAll('thead th:first-child, tbody th')]
		expect(headers).toHaveLength(1 + rows.length)
		expect(headers.every((cell) => cell.matches('.position-sticky.start-0.z-1'))).toBe(true)
		expect(region.querySelectorAll('tbody th[scope="row"]')).toHaveLength(rows.length)
		const marks = [...requireValue(element.querySelector('#breakpoints-active')).children]
		expect(marks.map((mark) => mark.textContent.split(',')[0])).toStrictEqual([
			'Base',
			...BREAKPOINTS,
		])
		expect(collectNonDisplayTokens(marks)).toStrictEqual([])
		expect(marks.filter((mark) => mark.attributes.length !== 1)).toStrictEqual([])
		// Control: a class outside the display utilities is caught by the same reading.
		requireValue(marks[0]).classList.add('fw-bold')
		expect(collectNonDisplayTokens(marks)).toStrictEqual(['fw-bold'])
	})

	it('shows every bare control the element sheet admits with no class, required at rest, disabled, and read-only', () => {
		const element = readSection('reboot', createSection, SECTIONS, FAMILIES)
		expect(readControlTypes(element, 'reboot-controls')).toStrictEqual([
			...BARE_TYPES,
			'select',
			'textarea',
			'button',
		])
		expect(readControlTypes(element, 'reboot-disabled')).toStrictEqual([
			...BARE_TYPES,
			'select',
			'textarea',
			'button',
		])
		expect(readControlTypes(element, 'reboot-readonly')).toStrictEqual([...BARE_TYPES, 'textarea'])
		const controls = [
			...element.querySelectorAll('#reboot-controls, #reboot-disabled, #reboot-readonly'),
		].flatMap((figure) => [...figure.querySelectorAll('input, select, textarea, button')])
		expect(collectClassed(controls)).toStrictEqual([])
		const fields = controls.filter(
			(control) =>
				control instanceof HTMLInputElement ||
				control instanceof HTMLSelectElement ||
				control instanceof HTMLTextAreaElement,
		)
		// The rendered section is detached, so a label is read by its `for` attribute.
		expect(
			fields.filter((field) => element.querySelectorAll(`label[for="${field.id}"]`).length !== 1),
		).toStrictEqual([])
		const rest = [
			...requireValue(element.querySelector('#reboot-controls')).querySelectorAll(
				'input, select, textarea',
			),
		]
		expect(rest.filter((field) => !field.hasAttribute('required'))).toStrictEqual([])
		expect(
			requireValue(element.querySelector('#reboot-controls form')).getAttribute('method'),
		).toBe('dialog')
		expect(
			[
				...requireValue(element.querySelector('#reboot-disabled')).querySelectorAll(
					'input, select, textarea, button',
				),
			].filter((control) => !control.hasAttribute('disabled')),
		).toStrictEqual([])
		expect(
			[
				...requireValue(element.querySelector('#reboot-readonly')).querySelectorAll(
					'input, textarea',
				),
			].filter((control) => !control.hasAttribute('readonly')),
		).toStrictEqual([])
		// Control: a component class on one control is caught by the same reading.
		requireValue(controls[0]).classList.add('form-control')
		expect(collectClassed(controls)).toStrictEqual([controls[0]])
	})

	it.each([
		['Splitter', 'splitter', '#splitter-events', VENEER_SPLITTER_EVENTS],
		[
			'File drop',
			'file-drop',
			'#file-drop-events',
			{ ...VENEER_INTAKE_EVENTS, ...VENEER_ATTACH_EVENTS },
		],
	] as const)('lists every %s event in the order of its map', (_title, id, selector, events) => {
		const element = readSection(id, createSection, SECTIONS, FAMILIES)
		const rows = readTableCells(element, selector)
		expect(rows.map((row) => row[0])).toStrictEqual(Object.values(events))
		expect(rows.every((row) => row[2] === 'Yes' || row[2] === 'No')).toBe(true)
	})

	it('scrolls each Splitter table in a named, keyboard-reachable region, and pins the Events names', () => {
		const element = readSection('splitter', createSection, SECTIONS, FAMILIES)
		for (const id of ['splitter-events', 'splitter-state']) {
			const region = requireValue(element.querySelector(`#${id} .table-responsive`))
			expect(region.getAttribute('role')).toBe('region')
			expect(region.getAttribute('tabindex')).toBe('0')
			expect(region.getAttribute('aria-labelledby')).toBe(`${id}-title`)
		}
		const events = requireValue(element.querySelector('#splitter-events'))
		const names = [...events.querySelectorAll('tbody tr')].map((row) => row.firstElementChild)
		expect(names).toHaveLength(Object.values(VENEER_SPLITTER_EVENTS).length)
		expect(names.every((cell) => cell?.matches('th[scope="row"].fw-normal'))).toBe(true)
		expect(
			[...events.querySelectorAll('thead th:first-child, tbody th')].every((cell) =>
				cell.matches('.position-sticky.start-0.z-1'),
			),
		).toBe(true)
		// The State and tokens table scrolls without a pin: its names stay data cells.
		const state = requireValue(element.querySelector('#splitter-state'))
		expect(state.querySelectorAll('.position-sticky, tbody th')).toHaveLength(0)
	})

	it('words each File drop refusal reason as the page reports it', () => {
		const rows = readTableCells(
			readSection('file-drop', createSection, SECTIONS, FAMILIES),
			'#file-drop-reasons',
		)
		const files = [new File([''], 'NAME')]
		expect(rows).toStrictEqual(
			(['format', 'size', 'count', 'payload'] as const).map((reason) => [
				reason,
				describeFileRefusal(
					reason === 'format' || reason === 'size' ? { reason, index: 0 } : { reason },
					files,
					'CONTROL',
				),
			]),
		)
	})
})

const VIEWPORT = Object.freeze({ width: innerWidth, height: innerHeight })

describe('component Options figures', () => {
	beforeEach(sizeFigures)
	afterEach(() => restoreFigures(VIEWPORT))

	it('applies each Dropdown option its Options figure sets', async () => {
		await buildShowcase()
		await enterShowcaseRegion('Dropdowns')
		const heading = requireValue(document.getElementById('dropdowns-options-title'))
		const outside = requireValue(document.getElementById('dropdowns-options-outside'))
		await openMenu('Close outside', outside)
		// The engine writes the side the menu resolved to.
		expect(readMenu(outside).getAttribute('data-popper-placement')).toMatch(/^bottom/u)
		await clickAccessible('button', 'Pin column')
		await waitForDelay(150)
		expect(outside.getAttribute('aria-expanded')).toBe('true')
		await clickElement(heading)
		await waitForCondition(
			'a click elsewhere closes the menu',
			() => outside.getAttribute('aria-expanded') === 'false',
			COMPONENT_WAIT,
		)

		const inside = requireValue(document.getElementById('dropdowns-options-inside'))
		await openMenu('Close inside', inside)
		await clickElement(heading)
		await waitForDelay(150)
		expect(inside.getAttribute('aria-expanded')).toBe('true')
		await clickAccessible('button', 'Sort ascending')
		await waitForCondition(
			'an item closes the menu',
			() => inside.getAttribute('aria-expanded') === 'false',
			COMPONENT_WAIT,
		)

		const manual = requireValue(document.getElementById('dropdowns-options-manual'))
		await openMenu('Close manually', manual)
		await clickAccessible('button', 'Compact rows')
		await clickElement(heading)
		await waitForDelay(150)
		expect(manual.getAttribute('aria-expanded')).toBe('true')
		await closeMenu(manual)

		const fixed = requireValue(document.getElementById('dropdowns-options-static'))
		await openMenu('Static display', fixed)
		expect(readMenu(fixed).getAttribute('data-bs-popper')).toBe('static')
		await closeMenu(fixed)

		const offset = requireValue(document.getElementById('dropdowns-options-offset'))
		await openMenu('Offset 24', offset)
		const gap = readMenu(offset).getBoundingClientRect().top - offset.getBoundingClientRect().bottom
		expect(Math.abs(gap - 24)).toBeLessThanOrEqual(1)
		await closeMenu(offset)

		const reference = requireValue(document.getElementById('dropdowns-options-reference'))
		await openMenu('Menu aligned to the group', reference)
		const group = requireValue(reference.parentElement)
		const menu = readMenu(reference).getBoundingClientRect()
		expect(Math.abs(menu.left - group.getBoundingClientRect().left)).toBeLessThanOrEqual(1)
		expect(
			reference.getBoundingClientRect().left - group.getBoundingClientRect().left,
		).toBeGreaterThan(20)
		await closeMenu(reference)

		const boundary = requireValue(document.getElementById('dropdowns-options-boundary'))
		await openMenu('Figure boundary', boundary)
		expect(readMenu(boundary).getBoundingClientRect().right).toBeLessThanOrEqual(
			requireValue(document.getElementById('dropdowns-options-body')).getBoundingClientRect()
				.right + 1,
		)
		await closeMenu(boundary)

		const popper = requireValue(document.getElementById('dropdowns-options-popper'))
		await openMenu('Popper placement', popper)
		expect(readMenu(popper).getBoundingClientRect().bottom).toBeLessThanOrEqual(
			popper.getBoundingClientRect().top + 1,
		)
		await closeMenu(popper)
	}, 60_000)

	it('applies each Offcanvas option its Options figure sets', async () => {
		await buildShowcase()
		await enterShowcaseRegion('Offcanvas')

		const scrolling = requireValue(document.getElementById('offcanvas-options-scroll'))
		await clickAccessible('button', 'Scrolling page')
		await waitForOpen(scrolling, false)
		expect(isPageLocked()).toBe(false)
		expect(findOverlayBackdrop()).toBeDefined()
		await clickElement(requireValue(scrolling.querySelector<HTMLElement>('.btn-close')))
		await waitForClosed(scrolling)

		const bare = requireValue(document.getElementById('offcanvas-options-none'))
		await clickAccessible('button', 'No backdrop')
		await waitForOpen(bare, false)
		expect(findOverlayBackdrop()).toBeUndefined()
		await clickElement(requireValue(bare.querySelector<HTMLElement>('.btn-close')))
		await waitForClosed(bare)

		const fixed = requireValue(document.getElementById('offcanvas-options-static'))
		await clickAccessible('button', 'Static backdrop')
		await waitForOpen(fixed, false)
		await clickElement(requireValue(findOverlayBackdrop()))
		await waitForDelay(400)
		expect(readShown(fixed)).toBe(true)
		await clickElement(requireValue(fixed.querySelector<HTMLElement>('.btn-close')))
		await waitForClosed(fixed)

		const silent = requireValue(document.getElementById('offcanvas-options-keyboard'))
		await clickAccessible('button', 'Escape ignored')
		await waitForOpen(silent, true)
		await pressKeys('{Escape}')
		await waitForDelay(400)
		expect(readShown(silent)).toBe(true)
		await clickElement(requireValue(silent.querySelector<HTMLElement>('.btn-close')))
		await waitForClosed(silent)
	}, 60_000)

	it('applies each Carousel option its Options figure sets', async () => {
		await buildShowcase()
		await enterShowcaseRegion('Carousel')
		const ride = requireValue(document.getElementById('carousel-options-ride'))
		expect(readSlide(ride)).toBe('Stage 1 of 3')
		await waitForDelay(1800)
		// A carousel that rides on interaction moves nothing before one.
		expect(readSlide(ride)).toBe('Stage 1 of 3')
		await clickAccessible('button', 'Next stage')
		await waitForCondition(
			'the carousel reaches its last stage by itself',
			() => readSlide(ride) === 'Stage 3 of 3',
			{ budget: 8000 },
		)
		await waitForDelay(2400)
		// Without wrapping, cycling stops at the last stage.
		expect(readSlide(ride)).toBe('Stage 3 of 3')

		// A carousel answers its keys once an interaction has constructed it.
		const plain = requireValue(document.getElementById('carousel-slides'))
		await clickAccessible('button', 'Next route')
		await waitForCondition(
			'the control moves the default carousel',
			() => readSlide(plain).startsWith('Valley route'),
			COMPONENT_WAIT,
		)
		requireValue(plain.querySelector<HTMLElement>('.carousel-control-next')).focus()
		await pressKeys('{ArrowRight}')
		await waitForCondition(
			'the arrow key moves the default carousel',
			() => readSlide(plain).startsWith('Lakeside route'),
			COMPONENT_WAIT,
		)

		const inert = requireValue(document.getElementById('carousel-options-inert'))
		await clickAccessible('button', 'Next gate')
		await waitForCondition(
			'the control moves the keyless carousel',
			() => readSlide(inert) === 'Gate B',
			COMPONENT_WAIT,
		)
		requireValue(inert.querySelector<HTMLElement>('.carousel-control-next')).focus()
		await pressKeys('{ArrowLeft}')
		await waitForDelay(900)
		expect(readSlide(inert)).toBe('Gate B')
	}, 60_000)

	it('opens the Modal without moving focus when its Options figure turns focus off', async () => {
		await buildShowcase()
		await enterShowcaseRegion('Modal')
		const opener = requireValue(document.getElementById('modal-options-opener'))
		const modal = requireValue(document.getElementById('modal-options-focus'))
		await clickAccessible('button', 'Open without moving focus')
		await waitForOpen(modal, false)
		expect(document.activeElement).toBe(opener)
		await clickElement(requireValue(modal.querySelector<HTMLElement>('.btn-close')))
		await waitForClosed(modal)
	}, 60_000)

	it('applies each Tooltip option its Options figure sets', async () => {
		await buildShowcase()
		await enterShowcaseRegion('Tooltips')
		const body = requireValue(document.getElementById('tooltips-options-body'))

		const html = readButton(body, 'HTML content')
		await hoverAccessible('button', 'HTML content')
		expect((await waitForPanel(html)).querySelector('strong')?.textContent).toBe('first')
		await parkPointer()
		await waitForNoPanel(html)

		const sanitized = readButton(body, 'Sanitized HTML')
		await hoverAccessible('button', 'Sanitized HTML')
		const clean = await waitForPanel(sanitized)
		expect(clean.querySelector('em')?.textContent).toBe('text')
		expect(clean.querySelector('button')).toBeNull()
		expect(clean.textContent).not.toContain('Removed control')
		await parkPointer()
		await waitForNoPanel(sanitized)

		const container = readButton(body, 'Container')
		await hoverAccessible('button', 'Container')
		expect((await waitForPanel(container)).parentElement).toBe(body)
		await parkPointer()
		await waitForNoPanel(container)

		const delay = readButton(body, 'Delay')
		await hoverAccessible('button', 'Delay')
		await waitForDelay(200)
		expect(readPanel(delay)).toBeUndefined()
		await waitForPanel(delay)
		await parkPointer()
		await waitForNoPanel(delay)

		const click = readButton(body, 'Click trigger')
		await hoverAccessible('button', 'Click trigger')
		await waitForDelay(500)
		expect(readPanel(click)).toBeUndefined()
		await clickAccessible('button', 'Click trigger')
		await waitForPanel(click)
		await clickAccessible('button', 'Click trigger')
		await parkPointer()
		await waitForNoPanel(click)

		const custom = readButton(body, 'Custom class')
		await hoverAccessible('button', 'Custom class')
		const bold = await waitForPanel(custom)
		expect(bold.classList.contains('fw-bold')).toBe(true)
		expect(Number(readStyle(bold, 'font-weight'))).toBeGreaterThanOrEqual(700)
		await parkPointer()
		await waitForNoPanel(custom)

		const first = readButton(body, 'Delegated first')
		await hoverAccessible('button', 'Delegated first')
		expect((await waitForPanel(first)).textContent).toContain('Opened for the first child')
		await parkPointer()
		await waitForNoPanel(first)
	}, 60_000)

	it('applies each Popover option its Options figure sets', async () => {
		await buildShowcase()
		await enterShowcaseRegion('Popovers')
		const body = requireValue(document.getElementById('popovers-options-body'))

		const html = readButton(body, 'HTML content')
		await clickAccessible('button', 'HTML content')
		const rich = await waitForPanel(html)
		expect(rich.querySelector('.popover-header em')?.textContent).toBe('freight')
		expect(rich.querySelector('.popover-body strong')?.textContent).toBe('first')
		await clickAccessible('button', 'HTML content')
		await waitForNoPanel(html)

		const sanitized = readButton(body, 'Sanitized HTML')
		await clickAccessible('button', 'Sanitized HTML')
		const clean = await waitForPanel(sanitized)
		expect(clean.querySelector('.popover-body em')?.textContent).toBe('text')
		expect(clean.querySelector('button')).toBeNull()
		await clickAccessible('button', 'Sanitized HTML')
		await waitForNoPanel(sanitized)

		const container = readButton(body, 'Container')
		await clickAccessible('button', 'Container')
		expect((await waitForPanel(container)).parentElement).toBe(body)
		await clickAccessible('button', 'Container')
		await waitForNoPanel(container)

		// The hover and focus trigger replaces the click trigger and waits out its delay.
		const hover = readButton(body, 'Hover trigger and delay')
		await hoverAccessible('button', 'Hover trigger and delay')
		await waitForDelay(200)
		expect(readPanel(hover)).toBeUndefined()
		await waitForPanel(hover)
		await parkPointer()
		await waitForNoPanel(hover)

		const custom = readButton(body, 'Custom class')
		await clickAccessible('button', 'Custom class')
		expect((await waitForPanel(custom)).classList.contains('fw-bold')).toBe(true)
		await clickAccessible('button', 'Custom class')
		await waitForNoPanel(custom)

		const first = readButton(body, 'Delegated first')
		await clickAccessible('button', 'Delegated first')
		expect((await waitForPanel(first)).textContent).toContain('Opened for the first child.')
		await clickAccessible('button', 'Delegated first')
		await waitForNoPanel(first)
	}, 60_000)
})

describe('focus management figures', () => {
	beforeEach(sizeFigures)
	afterEach(restoreFigures)

	it('returns focus from a menu only where the attribute asks for it', async () => {
		await buildShowcase()
		await enterShowcaseRegion('Focus management')
		const plain = requireValue(document.getElementById('focus-management-plain'))
		await openMenu('Default menu', plain)
		await clickAccessible('button', 'Choose Rotterdam')
		await waitForCondition(
			'the default menu closes',
			() => plain.getAttribute('aria-expanded') === 'false',
			COMPONENT_WAIT,
		)
		expect(document.activeElement).not.toBe(plain)
		const returning = requireValue(document.getElementById('focus-management-returning'))
		await openMenu('Returning menu', returning)
		await clickAccessible('button', 'Choose Hamburg')
		await waitForCondition(
			'focus returns to the toggle',
			() => document.activeElement === returning,
			COMPONENT_WAIT,
		)
	}, 60_000)

	it('returns focus to the opener of a dialog and a panel that name it', async () => {
		await buildShowcase()
		await enterShowcaseRegion('Focus management')
		const dialog = requireValue(document.getElementById('focus-management-dialog'))
		const dialogOpener = requireValue(document.getElementById('focus-management-dialog-opener'))
		await clickAccessible('button', 'Open a returning dialog')
		await waitForOpen(dialog, true)
		await pressKeys('{Escape}')
		await waitForClosed(dialog)
		expect(document.activeElement).toBe(dialogOpener)
		const panel = requireValue(document.getElementById('focus-management-panel'))
		const panelOpener = requireValue(document.getElementById('focus-management-panel-opener'))
		await clickAccessible('button', 'Open a returning panel')
		await waitForOpen(panel, true)
		await pressKeys('{Escape}')
		await waitForClosed(panel)
		expect(document.activeElement).toBe(panelOpener)
	}, 60_000)

	it('keeps Tab inside an open dialog in both directions', async () => {
		await buildShowcase()
		await enterShowcaseRegion('Focus management')
		const dialog = requireValue(document.getElementById('focus-management-trap-dialog'))
		await clickAccessible('button', 'Open a trapping dialog')
		await waitForOpen(dialog, true)
		const seen = new Set<Element>()
		for (const _ of Array.from({ length: 6 })) {
			await pressKeys('{Tab}')
			expect(dialog.contains(document.activeElement)).toBe(true)
			for (const focused of document.activeElement === null ? [] : [document.activeElement])
				seen.add(focused)
		}
		// The close button, the field, Cancel, and Save take focus before the trap wraps.
		expect(seen.size).toBe(4)
		await pressKeys('{Shift>}{Tab}{/Shift}')
		expect(dialog.contains(document.activeElement)).toBe(true)
		await pressKeys('{Escape}')
		await waitForClosed(dialog)
	}, 60_000)

	it('holds a popover open while the pointer is over it and dismisses it with Escape', async () => {
		await buildShowcase()
		await enterShowcaseRegion('Focus management')
		const trigger = requireValue(document.getElementById('focus-management-popover-trigger'))
		await hoverAccessible('button', 'Draft storage details')
		const panel = await waitForPanel(trigger)
		await page.elementLocator(panel).hover()
		await waitForDelay(500)
		expect(readPanel(trigger)).toBe(panel)
		await pressKeys('{Escape}')
		await waitForNoPanel(trigger)
		await traverseAccessible('Draft storage details')
		expect(document.activeElement).toBe(trigger)
	}, 60_000)
})

describe('state class figures', () => {
	beforeEach(sizeFigures)
	afterEach(restoreFigures)

	it('lists the engine modules that write inline values and draws the three unstyled classes', async () => {
		await buildShowcase()
		await enterShowcaseRegion('State classes')
		const modules = [...document.querySelectorAll('[aria-label="Engine modules"] tbody th')].map(
			(cell) => cell.textContent,
		)
		expect(modules).toStrictEqual(ENGINE_ROWS.map((row) => row.module))
		expect(modules.slice(-3)).toStrictEqual(['Lock', 'Placement', 'Hold'])
		const region = requireValue(document.getElementById('state-classes'))
		const body = requireValue(region.querySelector('.modal-open'))
		expect(getComputedStyle(body).display).toBe('block')
		const toast = requireValue(region.querySelector('.toast.hide'))
		expect(getComputedStyle(toast).display).toBe('none')
		const carousel = requireValue(region.querySelector('.carousel.slide'))
		expect(carousel.hasAttribute('data-bs-ride')).toBe(false)
	}, 60_000)

	it('writes scroll compensation while a dialog shows and restores it after', async () => {
		await buildShowcase()
		await enterShowcaseRegion('Modal')
		const dialog = requireValue(document.getElementById('modal-live-archive'))
		await clickAccessible('button', 'Open the archive dialog')
		await waitForOpen(dialog, true)
		expect(document.body.classList.contains('modal-open')).toBe(true)
		expect(isPageLocked()).toBe(true)
		await pressKeys('{Escape}')
		await waitForClosed(dialog)
		expect(document.body.classList.contains('modal-open')).toBe(false)
		expect(isPageLocked()).toBe(false)
	}, 60_000)
})

describe('current mark figures', () => {
	beforeEach(sizeFigures)
	afterEach(restoreFigures)

	it.each([
		['Navs and tabs', 'navs-tabs-current', '.nav-link'],
		['Pagination', 'pagination-current', '.page-link'],
		['Navbar', 'navbar-current', '.nav-link'],
		['List group', 'list-group-current', '.list-group-item'],
	])(
		'paints the current mark of %s from aria-current alone',
		async (title, id, selector) => {
			await buildShowcase()
			await enterShowcaseRegion(title)
			const figure = requireValue(document.getElementById(id))
			expect(figure.querySelectorAll('.active')).toHaveLength(0)
			const marks = [...figure.querySelectorAll<HTMLElement>(`${selector}[aria-current]`)]
			expect(marks.length).toBeGreaterThan(0)
			for (const mark of marks) {
				const others = readOthers(mark, selector)
				expect(others.length).toBeGreaterThan(0)
				expect(others.map(readLook)).not.toContain(readLook(mark))
			}
		},
		60_000,
	)
})

describe('Log tail figure', () => {
	it('holds the Follow host as the only scroller of the specimen, at a height bounded by svh-25, at 390', async () => {
		const original = { width: innerWidth, height: innerHeight }
		try {
			await page.viewport(390, 800)
			await buildShowcase()
			await clickContents('Log tail')
			const section = requireValue(document.getElementById('log-tail'))
			const host = requireValue(section.querySelector<HTMLElement>('[data-vn-follow]'))
			const quarter = innerHeight * 0.25
			// The log scrolls its entries down, and nothing else in the specimen scrolls on either axis.
			expect(host.scrollHeight).toBeGreaterThan(host.clientHeight)
			expect(collectScrollRegions(section)).toStrictEqual([host])
			expect(collectScrollRegions(section, 'block')).toStrictEqual([host])
			expect(collectScrollRegions(section, 'inline')).toStrictEqual([])
			expect(collectScrollRegions(host).filter((region) => region !== host)).toStrictEqual([])
			// The host keeps its bounded height, a quarter of the small viewport.
			expect(host.classList.contains('svh-25')).toBe(true)
			expect(host.getBoundingClientRect().height).toBeGreaterThan(0)
			expect(host.getBoundingClientRect().height).toBeLessThanOrEqual(quarter + HOST_TOLERANCE)
			// Control: a scroller planted inside the host is read beside it.
			const entry = requireValue(host.querySelector<HTMLElement>('article'))
			entry.classList.add('overflow-auto')
			entry.style.height = '1rem'
			try {
				expect(collectScrollRegions(section)).toStrictEqual([host, entry])
			} finally {
				entry.classList.remove('overflow-auto')
				entry.style.removeProperty('height')
			}
			// Control: a host that drops its bound grows past a quarter of the viewport and scrolls nothing.
			host.classList.remove('svh-25')
			try {
				expect(host.getBoundingClientRect().height).toBeGreaterThan(quarter + HOST_TOLERANCE)
				expect(collectScrollRegions(section)).toStrictEqual([])
			} finally {
				host.classList.add('svh-25')
			}
		} finally {
			destroyShowcase()
			history.replaceState(null, '', `${location.pathname}${location.search}`)
			await page.viewport(original.width, original.height)
		}
	}, 60_000)
})

describe('nested, disabled-trigger, and refusal figures', () => {
	const viewport = { width: innerWidth, height: innerHeight }
	afterEach(() => restoreFigures(viewport))

	it.each([1280, 390])(
		'keeps each Accordion group exclusive and opens an inner item of the nested accordion while its outer item stays open, at %s',
		async (width) => {
			await page.viewport(width, 800)
			await buildShowcase()
			await enterShowcaseRegion('Accordion')
			// The One item open accordion holds one item open: Returns and exchanges replaces Shipping and delivery.
			const shipping = page
				.getByRole('button', { name: 'Shipping and delivery', exact: true })
				.element()
			const returns = page
				.getByRole('button', { name: 'Returns and exchanges', exact: true })
				.element()
			expect(readStates(shipping)).toContain('expanded')
			await clickAccessible('button', 'Returns and exchanges')
			await waitForCondition(
				'Returns and exchanges replaces Shipping and delivery',
				() =>
					readStates(returns).includes('expanded') && readStates(shipping).includes('collapsed'),
				COMPONENT_WAIT,
			)
			const figure = page.getByRole('figure', { name: 'Nested accordion', exact: true }).element()
			const outer = page.getByRole('button', { name: 'Freight services', exact: true }).element()
			const pallets = page.getByRole('button', { name: 'Pallet shipping', exact: true }).element()
			const containers = page
				.getByRole('button', { name: 'Container shipping', exact: true })
				.element()
			const panels = ['freight', 'pallets', 'containers'].map((id) =>
				requireValue(document.getElementById(`accordion-nested-${id}`)),
			)
			expect(readStates(outer)).toContain('expanded')
			await clickAccessible('button', 'Pallet shipping')
			await waitForCondition(
				'the nested accordion settles with Pallet shipping open',
				() =>
					readStates(pallets).includes('expanded') && figure.querySelector('.collapsing') === null,
				COMPONENT_WAIT,
			)
			// The inner panels name the inner accordion as their parent, so the outer item stays open.
			expect(readStates(outer), 'the outer item stays open').toContain('expanded')
			await clickAccessible('button', 'Container shipping')
			await waitForCondition(
				'the nested accordion settles with Container shipping open',
				() =>
					readStates(containers).includes('expanded') &&
					figure.querySelector('.collapsing') === null,
				COMPONENT_WAIT,
			)
			// Opening the other inner item closes only its inner sibling.
			expect(readStates(outer), 'the outer item stays open').toContain('expanded')
			expect(readStates(pallets), 'the inner sibling closes').toContain('collapsed')
			expect(panels.map((panel) => isRendered(panel))).toStrictEqual([true, false, true])
			expect(figure.scrollWidth).toBeLessThanOrEqual(figure.clientWidth)
		},
		60_000,
	)

	it.each([1280, 390])(
		'lists the Exclusive details figure by its title in the Details On this page strip, at %s',
		async (width) => {
			await page.viewport(width, 800)
			await buildShowcase()
			await enterShowcaseRegion('Details')
			const region = requireValue(
				page.getByRole('region', { name: 'Details', exact: true }).element().closest('section'),
			)
			const links = collectStripLinks(region)
			expect(links.map((link) => link.textContent)).toStrictEqual([
				'Exclusive details',
				'Nested details',
			])
			expect(
				page.getByRole('figure', { name: 'Exclusive details', exact: true }).element().id,
				'the first link lands on the figure it names',
			).toBe(requireValue(links[0]?.getAttribute('href')).slice(1))
		},
		60_000,
	)

	it.each([1280, 390])(
		'draws one chevron on each nested summary and keeps the inner chevron closed inside an open outer details, at %s',
		async (width) => {
			await page.viewport(width, 800)
			await buildShowcase()
			await enterShowcaseRegion('Details')
			const figure = page.getByRole('figure', { name: 'Nested details', exact: true }).element()
			const outer = requireValue(figure.querySelector('details'))
			const inner = requireValue(outer.querySelector('details'))
			const outerSummary = requireValue(outer.querySelector(':scope > summary'))
			const innerSummary = requireValue(inner.querySelector(':scope > summary'))
			// The outer summary draws the closed chevron the inner one must match once the outer opens.
			expect(outer.open).toBe(false)
			const closed = readStyle(outerSummary, 'transform', '::before')
			await clickDisclosure('Customs documents')
			await waitForCondition(
				'the outer chevron turns open',
				() => outer.open && readStyle(outerSummary, 'transform', '::before') !== closed,
				COMPONENT_WAIT,
			)
			await waitForAnimations(figure, COMPONENT_WAIT)
			const open = readStyle(outerSummary, 'transform', '::before')
			expect(open).not.toBe(closed)
			expect(inner.open).toBe(false)
			expect(
				readStyle(innerSummary, 'transform', '::before'),
				'the inner chevron draws closed',
			).toBe(closed)
			// Each summary draws one chevron and no native marker, and each details draws none of its own.
			for (const summary of [outerSummary, innerSummary]) {
				expect(readStyle(summary, 'content', '::before')).not.toBe('none')
				expect(readStyle(summary, 'border-right-width', '::before')).not.toBe('0px')
				expect(readStyle(summary, 'content', '::after')).toBe('none')
				expect(readStyle(summary, 'list-style-type')).toBe('none')
			}
			for (const details of [outer, inner]) {
				expect(readStyle(details, 'content', '::before')).toBe('none')
				expect(readStyle(details, 'content', '::after')).toBe('none')
			}
			// Control: opening the inner details by keyboard turns its own chevron open.
			await pressKeys('{Tab}')
			expect(document.activeElement).toBe(innerSummary)
			await pressKeys('{Enter}')
			await waitForCondition(
				'the inner chevron turns open',
				() => inner.open && readStyle(innerSummary, 'transform', '::before') !== closed,
				COMPONENT_WAIT,
			)
			await waitForAnimations(figure, COMPONENT_WAIT)
			expect(readStyle(innerSummary, 'transform', '::before')).toBe(open)
			expect(figure.scrollWidth).toBeLessThanOrEqual(figure.clientWidth)
		},
		60_000,
	)

	it.each([
		['Tooltips', 'Book a berth', 1280, 'Hint to the left', 'Berth booking opens at 06:00', true],
		['Tooltips', 'Book a berth', 390, 'Hint to the left', 'Berth booking opens at 06:00', true],
		[
			'Popovers',
			'Release parcel',
			1280,
			'Billing status',
			'The parcel stays at customs until its commercial invoice is uploaded.',
			false,
		],
		[
			'Popovers',
			'Release parcel',
			390,
			'Billing status',
			'The parcel stays at customs until its commercial invoice is uploaded.',
			false,
		],
	] as const)(
		'opens the %s disabled-trigger tip on its wrapper by Tab and by hover and keeps %s disabled and out of the tab order, at %s',
		async (title, name, width, previous, text, contained) => {
			await page.viewport(width, 800)
			await buildShowcase()
			await enterShowcaseRegion(title)
			const region = page.getByRole('region', { name: title, exact: true }).element()
			const button = page.getByRole('button', { name, exact: true }).element()
			const wrapper = requireValue(button.parentElement)
			expect(button.matches(':disabled')).toBe(true)
			expect(readTreeLines(region)).toContain(`button "${name}" [disabled]`)
			// One Tab from the live trigger before it reaches the wrapper, which opens its tip on focus.
			await traverseAccessible(previous)
			await pressKeys('{Tab}')
			expect(document.activeElement, 'Tab reaches the wrapper').toBe(wrapper)
			const panel = await waitForPanel(wrapper)
			expect(panel.textContent).toContain(text)
			// The tip reads whole: its box lies inside the viewport and inside its figure's horizontal bounds.
			const figure = requireValue(wrapper.closest('figure'))
			const box = panel.getBoundingClientRect()
			const bounds = figure.getBoundingClientRect()
			expect([box.left >= 0, box.right <= innerWidth]).toStrictEqual([true, true])
			// A popover's wider panel is outside this claim: only the tooltip's reads inside its figure.
			expect([
				box.left >= bounds.left || !contained,
				box.right <= bounds.right || !contained,
			]).toStrictEqual([true, true])
			// The next Tab leaves the wrapper and never stops on the disabled button.
			await pressKeys('{Tab}')
			expect([wrapper, button]).not.toContain(document.activeElement)
			await waitForNoPanel(wrapper)
			expect(describeFocus(region)).not.toContain(name)
			// The disabled button lets the pointer through, so hovering the wrapper opens the same tip.
			await parkPointer()
			await page.elementLocator(wrapper).hover()
			expect((await waitForPanel(wrapper)).textContent).toContain(text)
			await parkPointer()
			await waitForNoPanel(wrapper)
			expect(figure.scrollWidth).toBeLessThanOrEqual(figure.clientWidth)
		},
		60_000,
	)

	it.each([1280, 390])(
		'refuses a pushed receipt while Refuse new receipts is on, holding the stack and its waiting count and reporting the refusal, at %s',
		async (width) => {
			await page.viewport(width, 800)
			await buildShowcase()
			await enterShowcaseRegion('Toast queue')
			const stack = page.getByRole('group', { name: 'Receipts', exact: true })
			const host = stack.element()
			const more = requireValue(host.querySelector('[data-vn-toaster-more]'))
			// Closing the silent receipt frees a place, so the next push reaches admission at once.
			await clickAccessible('button', 'Close silent receipt')
			await waitForCondition(
				'a place frees in the stack',
				() => stack.getByRole('button').elements().length === 1,
				COMPONENT_WAIT,
			)
			await clickAccessible('switch', 'Refuse new receipts')
			await waitForCondition(
				'Refuse new receipts turns on',
				() => readStates(resolveRendered('switch', 'Refuse new receipts')).includes('checked'),
				COMPONENT_WAIT,
			)
			const held = {
				toasts: host.querySelectorAll(':scope > .toast').length,
				waiting: host.getAttribute('data-vn-hidden-count'),
				more: more.textContent,
			}
			await clickAccessible('button', 'Push receipt')
			await waitForCondition(
				'the refusal line reads',
				() => readPerception('Toast queue').includes('Receipt refused.'),
				COMPONENT_WAIT,
			)
			expect(
				{
					toasts: host.querySelectorAll(':scope > .toast').length,
					waiting: host.getAttribute('data-vn-hidden-count'),
					more: more.textContent,
				},
				'the stack and its waiting count hold',
			).toStrictEqual(held)
			expect(stack.getByRole('button').elements()).toHaveLength(1)
			expect(readPerception('Toast queue')).not.toContain('Receipt saved.')
			// Control: with the switch off, the next push is admitted and the line clears.
			await clickAccessible('switch', 'Refuse new receipts')
			await clickAccessible('button', 'Push receipt')
			await waitForCondition(
				'the next receipt is admitted',
				() => readPerception('Toast queue').includes('Receipt saved.'),
				COMPONENT_WAIT,
			)
			expect(readPerception('Toast queue')).not.toContain('Receipt refused.')
			const figure = requireValue(host.closest('figure'))
			expect(figure.scrollWidth).toBeLessThanOrEqual(figure.clientWidth)
		},
		60_000,
	)

	it('hands focus from a closed receipt to the next shown receipt, then back to where focus entered the stack', async () => {
		await page.viewport(1280, 800)
		await buildShowcase()
		await enterShowcaseRegion('Toast queue')
		const host = page.getByRole('group', { name: 'Receipts', exact: true }).element()
		const lifetime = new AbortController()
		const entries = createRecorder<readonly [EventTarget | null]>()
		const readings = createRecorder<readonly [string, Element | null]>()
		host.addEventListener(
			'focusin',
			(event) => {
				if (!(event instanceof FocusEvent)) return
				if (!(event.relatedTarget instanceof Node && host.contains(event.relatedTarget)))
					entries.handler(event.relatedTarget)
			},
			{ signal: lifetime.signal },
		)
		host.addEventListener(
			'release.vn.toaster',
			() => {
				readings.handler('release', document.activeElement)
				requestAnimationFrame(() => readings.handler('frame', document.activeElement))
			},
			{ signal: lifetime.signal },
		)
		try {
			await traverseAccessible('Close silent receipt')
			await pressKeys('{Enter}')
			await waitForCondition(
				'the silent receipt releases and a frame passes',
				() => readings.count === 2,
				COMPONENT_WAIT,
			)
			const alert = resolveRendered('button', 'Close alert receipt')
			expect(readings.calls.map(([moment, element]) => [moment, element === alert])).toStrictEqual([
				['release', true],
				['frame', true],
			])
			// One receipt remains, so its close returns focus to where focus entered the stack.
			await pressKeys('{Enter}')
			await waitForCondition(
				'the alert receipt releases and a frame passes',
				() => readings.count === 4,
				COMPONENT_WAIT,
			)
			const origin = requireValue(entries.calls[0])[0]
			expect(entries.count).toBe(1)
			expect(origin).toBeInstanceOf(HTMLElement)
			expect(origin).not.toBe(document.body)
			expect(
				readings.calls.slice(2).map(([moment, element]) => [moment, element === origin]),
			).toStrictEqual([
				['release', true],
				['frame', true],
			])
			expect(host.querySelectorAll(':scope > .toast.show')).toHaveLength(0)
		} finally {
			lifetime.abort()
		}
	}, 60_000)
})

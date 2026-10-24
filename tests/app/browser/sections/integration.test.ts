import { requireValue, waitForCondition, waitForDelay } from '@orkestrel/test'
import {
	clickAccessible,
	hoverAccessible,
	parkPointer,
	pressKeys,
	readClasses,
	readName,
	readStyle,
	resolveRendered,
	traverseAccessible,
	waitForAnimations,
} from '@orkestrel/test/browser'
import {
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
	GROUPS,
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
	destroyShowcase,
	enterShowcaseRegion,
	isPageLocked,
	readListboxOptions,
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
// The sections that hold one Combobox: its own and the Clear button's combobox figure.
const COMBOBOX_SECTIONS: ReadonlySet<string> = new Set(['combobox', 'clear-button'])
const LISTBOX_HOSTS = '[data-vn-autocomplete], [data-vn-combobox], [data-vn-tagger]'
// The tolerance of the host-box reading, in pixels.
const HOST_TOLERANCE = 0.5
// The field of every listbox host the app authors, each of which opens a popup frame.
const POPUP_FIELDS: readonly string[] = [
	'autocomplete-port',
	'clear-destination',
	'clear-harbor',
	'combobox-port',
	'environments-port',
	'mail-compose-recipients',
	'remote-port',
	'suggestion-lists-directory',
	'suggestion-lists-port',
	'suggestion-lists-vessel',
	'tags-recipients',
	'tags-reviewers',
]

/**
 * Reads how far a listbox host's rendered box runs past its field's box.
 *
 * The field's box is the input group that holds the input inside the host (the Clear destination);
 * otherwise the closest `form-control` or `form-select` box around the input inside the host (the
 * input for a plain Autocomplete, the `form-control tags` box for Tags input); otherwise the input.
 *
 * @param host - A rendered listbox host.
 * @returns The pixels the host's bottom and physical right edges lie beyond the field's.
 */
function readHostOverrun(host: HTMLElement): { readonly block: number; readonly inline: number } {
	const { input } = readListboxAnatomy(host)
	const group = input.closest('.input-group')
	const box = input.closest('.form-control, .form-select')
	const field = [group, box].find((candidate) => candidate !== null && host.contains(candidate))
	const outer = host.getBoundingClientRect()
	const inner = (field ?? input).getBoundingClientRect()
	return { block: outer.bottom - inner.bottom, inline: outer.right - inner.right }
}

describe('section census', () => {
	it('AF frames every open modal, drawer, and palette placement through the viewport', () => {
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

	it('AF2 retires the duplicate Contents index capture while keeping the navigation assertion', () => {
		expect(JOURNEYS.includes("'contents-index'")).toBe(false)
		expect(JOURNEYS.includes("'contents-panel'")).toBe(true)
		expect(JOURNEYS.includes('expect(index).toHaveLength(1)')).toBe(true)
	})

	it.each(['dispatch-menu', 'mail-reader'])(
		'AF2 frames %s as a viewport below lg and a whole page from lg',
		(state) => {
			expect(
				new RegExp(
					`if \\(OWN\\.width < 992\\)\\s*await placeViewportCapture\\(PORTFOLIO, '${state}', CAPTURE\\)\\s*else await placeShowcaseCapture\\(PORTFOLIO, '${state}', CAPTURE\\)`,
					'u',
				).test(JOURNEYS),
			).toBe(true)
		},
	)

	it('AF records the reference skip link focused through a keyboard journey', () => {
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
		'%s shows every class it owns and only admitted classes',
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
				COMBOBOX_SECTIONS.has(section.id) ? 1 : 0,
			)
		},
	)

	it('gives the status marks to Status dots and the Scrollspy state to the section that spies, and keeps no selection scope', () => {
		expect(OWNERSHIP.find((owner) => owner.prefix === 'status-dot')?.section).toBe('status-dots')
		// Selection is Bootstrap's own solid fill, so no Veneer class or section owns it.
		expect(OWNERSHIP.filter((owner) => owner.prefix.startsWith('select'))).toStrictEqual([])
		const spies = (id: string): boolean => (FRAGMENTS[id] ?? '').includes('data-bs-spy="scroll"')
		const row = requireValue(ENGINE_ROWS.find((entry) => entry.module === 'Scrollspy'))
		expect(row.sections).toStrictEqual(['scrollspy'])
		expect(row.sections.filter((id) => !spies(id))).toStrictEqual([])
		// Control: the sections the row named before hold no spied region, so the reading refuses them.
		expect(['navs-tabs', 'list-group'].filter((id) => !spies(id))).toStrictEqual([
			'navs-tabs',
			'list-group',
		])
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
		const build = (id: string): HTMLElement =>
			createSection(document, requireValue(SECTIONS.find((section) => section.id === id)), FAMILIES)
		const themes = build('themes')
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
		const tokens = build('tokens')
		const groups = Object.keys(TOKEN_NAMES.veneer)
		const catalogs = (root: HTMLElement): readonly string[] =>
			groups.filter(
				(key) =>
					root.querySelector(`#tokens-${key} .card-body > table:last-child > tbody:empty`) !== null,
			)
		expect(catalogs(tokens)).toStrictEqual(groups)
		// Control: a group whose figure is missing is reported.
		requireValue(tokens.querySelector('#tokens-tree')).remove()
		expect(groups.filter((key) => !catalogs(tokens).includes(key))).toStrictEqual(['tree'])
		const contrast = build('contrast')
		expect(
			['contrast-boundary', 'contrast-lift'].map((id) =>
				contrast
					.querySelector(`#${id}-specimen`)
					?.className.split(' ')
					.find((name) => name.startsWith('contrast-')),
			),
		).toStrictEqual(['contrast-check', 'contrast-outline'])
		expect(contrast.querySelectorAll('figure')).toHaveLength(2)
		// Every reading names a probe that the section or the document root renders.
		const unmatched = [build('color-modes'), contrast].flatMap((section) =>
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
		const readOffenders = (elements: readonly Element[]): readonly string[] =>
			elements.flatMap((element) => {
				const words = [
					element.textContent,
					...[...element.querySelectorAll('[aria-label]')].map((labelled) =>
						labelled.getAttribute('aria-label'),
					),
				]
				return words.some((word) => /\bfrozen\b/iu.test(word ?? '')) ? [element.id] : []
			})
		const sections = SECTIONS.map((section) => createSection(document, section, FAMILIES))
		expect(sections.length).toBeGreaterThan(0)
		expect(readOffenders(sections)).toStrictEqual([])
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
		expect(readOffenders([planted, host])).toStrictEqual(['veneer-planted', 'veneer-host'])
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
			if (document.fullscreenElement !== null) await document.exitFullscreen()
			destroyShowcase()
			history.replaceState(null, '', `${location.pathname}${location.search}`)
			await page.viewport(original.width, original.height)
		}
	})

	it("draws every Command palette option as a dropdown item with a leading glyph, the grouped routes under their label's text", async () => {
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
				expect(option.className).toBe('dropdown-item text-wrap hstack gap-2 ps-5')
				expect(option.firstElementChild?.matches('svg.bi-flag.flex-shrink-0')).toBe(true)
			}
			const headers = [...routes.querySelectorAll('.dropdown-header')]
			expect(
				headers.map((header) => header.firstElementChild?.getAttribute('class')),
			).toStrictEqual(['bi bi-clock-history', 'bi bi-truck'])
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
				if (screen !== null && screen.hidden) {
					location.hash = `#${screen.dataset.workbenchScreen ?? ''}`
					await waitForCondition('the host screen shows', () => !screen.hidden, COMPONENT_WAIT)
				}
				if (modal !== null && !modal.classList.contains('show')) {
					if (modal.id !== 'mail-compose') {
						overruns.push(`${name}: held by a closed dialog`)
						continue
					}
					await clickAccessible('button', 'Compose')
					await waitForCondition(
						'the compose dialog shows',
						() => modal.classList.contains('show') && host.getBoundingClientRect().height > 0,
						COMPONENT_WAIT,
					)
				}
				if (!readListboxAnatomy(host).frame.matches('[popover]')) continue
				const { block, inline } = readHostOverrun(host)
				if (Math.abs(block) > HOST_TOLERANCE || Math.abs(inline) > HOST_TOLERANCE)
					overruns.push(
						`${name}: block-end ${block.toFixed(1)}px, inline-end ${inline.toFixed(1)}px`,
					)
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
	const readSection = (id: string): HTMLElement =>
		createSection(document, requireValue(SECTIONS.find((section) => section.id === id)), FAMILIES)
	const readCells = (root: Element, selector: string): ReadonlyArray<readonly string[]> =>
		[...root.querySelectorAll(`${selector} tbody tr`)].map((row) =>
			[...row.children].map((cell) => cell.textContent.replaceAll(/\s+/gu, ' ').trim()),
		)

	it('places Breakpoints and Splitter around Layout, Reboot first in Content, and File drop after Flush controls, and links Files to both engines', () => {
		const readGroup = (id: string): readonly string[] =>
			requireValue(GROUPS.find((group) => group.id === id)).sections.map((section) => section.id)
		expect(readGroup('layout')).toStrictEqual([
			'breakpoints',
			'containers',
			'grid',
			'columns',
			'gutters',
			'splitter',
		])
		expect(readGroup('content')[0]).toBe('reboot')
		const forms = readGroup('forms')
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
		const element = readSection('breakpoints')
		const rows = readCells(element, '#breakpoints-widths')
		expect(rows.map((row) => row[1])).toStrictEqual(['None', ...BREAKPOINTS])
		const marks = [...requireValue(element.querySelector('#breakpoints-active')).children]
		expect(marks.map((mark) => mark.textContent.split(',')[0])).toStrictEqual([
			'Base',
			...BREAKPOINTS,
		])
		const readForeign = (): readonly string[] =>
			marks.flatMap((mark) => [...mark.classList].filter((token) => !token.startsWith('d-')))
		expect(readForeign()).toStrictEqual([])
		expect(marks.filter((mark) => mark.attributes.length !== 1)).toStrictEqual([])
		// Control: a class outside the display utilities is caught by the same reading.
		requireValue(marks[0]).classList.add('fw-bold')
		expect(readForeign()).toStrictEqual(['fw-bold'])
	})

	it('shows every bare control the element sheet admits with no class, required at rest, disabled, and read-only', () => {
		const element = readSection('reboot')
		const readTypes = (id: string): readonly string[] =>
			[
				...requireValue(element.querySelector(`#${id}`)).querySelectorAll(
					'input, select, textarea, button',
				),
			].map((control) => (control instanceof HTMLInputElement ? control.type : control.localName))
		expect(readTypes('reboot-controls')).toStrictEqual([
			...BARE_TYPES,
			'select',
			'textarea',
			'button',
		])
		expect(readTypes('reboot-disabled')).toStrictEqual([
			...BARE_TYPES,
			'select',
			'textarea',
			'button',
		])
		expect(readTypes('reboot-readonly')).toStrictEqual([...BARE_TYPES, 'textarea'])
		const controls = [
			...element.querySelectorAll('#reboot-controls, #reboot-disabled, #reboot-readonly'),
		].flatMap((figure) => [...figure.querySelectorAll('input, select, textarea, button')])
		const readClassed = (): readonly Element[] =>
			controls.filter((control) => control.hasAttribute('class'))
		expect(readClassed()).toStrictEqual([])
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
		expect(readClassed()).toStrictEqual([controls[0]])
	})

	it.each([
		['Splitter', 'splitter', '#splitter-events', VENEER_SPLITTER_EVENTS],
		['File drop', 'file-drop', '#file-drop-events', VENEER_INTAKE_EVENTS],
	] as const)('lists every %s event in the order of its map', (_title, id, selector, events) => {
		const element = readSection(id)
		const rows = readCells(element, selector)
		expect(rows.map((row) => row[0])).toStrictEqual(Object.values(events))
		expect(rows.every((row) => row[2] === 'Yes' || row[2] === 'No')).toBe(true)
	})

	it('words each File drop refusal reason as the page reports it', () => {
		const rows = readCells(readSection('file-drop'), '#file-drop-reasons')
		const files = [new File([''], 'NAME')]
		expect(rows).toStrictEqual(
			(['format', 'size', 'count', 'payload'] as const).map((reason) => [
				reason,
				describeFileRefusal(
					reason === 'format' || reason === 'size' ? { reason, index: 0 } : { reason },
					files,
				),
			]),
		)
	})
})

const VIEWPORT = Object.freeze({ width: innerWidth, height: innerHeight })
const LOOK = Object.freeze([
	'color',
	'background-color',
	'font-weight',
	'border-bottom-color',
	'border-top-color',
])

/** Reads the first button inside a scope whose accessible name is the given name. */
function readButton(scope: HTMLElement, name: string): HTMLElement {
	return requireValue(
		[...scope.querySelectorAll<HTMLElement>('button')].find((button) => readName(button) === name),
	)
}

/** Reads the menu that sits beside a dropdown toggle. */
function readMenu(toggle: HTMLElement): HTMLElement {
	return requireValue(
		toggle.parentElement?.querySelector<HTMLElement>('.dropdown-menu') ?? undefined,
	)
}

/** Reports whether an overlay is open and has finished sliding or fading in. */
function readShown(element: HTMLElement): boolean {
	return (
		element.classList.contains('show') &&
		!element.classList.contains('showing') &&
		!element.classList.contains('hiding')
	)
}

/** Reads the backdrop the engine inserted; a static preview draws its own with `position-absolute`. */
function findOverlayBackdrop(): HTMLElement | undefined {
	return (
		document.querySelector<HTMLElement>(
			'.modal-backdrop:not(.position-absolute), .offcanvas-backdrop:not(.position-absolute)',
		) ?? undefined
	)
}

/** Reads the tip or popover panel that a trigger names as its description. */
function readPanel(trigger: HTMLElement): HTMLElement | undefined {
	const id = trigger.getAttribute('aria-describedby')
	return id === null ? undefined : (document.getElementById(id) ?? undefined)
}

/** Reads the text of the active slide of a carousel. */
function readSlide(carousel: HTMLElement): string {
	return requireValue(carousel.querySelector('.carousel-item.active')).textContent.trim()
}

/** Joins the resolved properties that tell a current mark from its siblings. */
function readLook(element: Element): string {
	return LOOK.map((property) => readStyle(element, property)).join('|')
}

/** Reads the siblings of a mark that share its selector and carry no `aria-current`. */
function readOthers(mark: HTMLElement, selector: string): readonly Element[] {
	const group = requireValue(mark.parentElement?.parentElement ?? undefined)
	return [...group.querySelectorAll(selector)].filter(
		(other) => other !== mark && !other.hasAttribute('aria-current'),
	)
}

/** Opens a dropdown through its toggle and waits for the engine to mark it expanded. */
async function openMenu(name: string, toggle: HTMLElement): Promise<void> {
	await clickAccessible('button', name)
	await waitForCondition(
		`${name} opens`,
		() => toggle.getAttribute('aria-expanded') === 'true',
		COMPONENT_WAIT,
	)
}

/** Closes the open dropdown with Escape from its toggle and waits for the engine to collapse it. */
async function closeMenu(toggle: HTMLElement): Promise<void> {
	toggle.focus()
	await pressKeys('{Escape}')
	await waitForCondition(
		'the menu closes',
		() => toggle.getAttribute('aria-expanded') === 'false',
		COMPONENT_WAIT,
	)
}

/** Clicks the center of an element with the pointer. */
async function clickElement(element: HTMLElement): Promise<void> {
	await page.elementLocator(element).click({ timeout: COMPONENT_WAIT.budget })
}

/** Waits for an overlay to finish opening and, when it takes focus, to hold it. */
async function waitForOpen(element: HTMLElement, focused: boolean): Promise<void> {
	await waitForCondition(
		`${element.id} opens`,
		() => readShown(element) && (!focused || element.contains(document.activeElement)),
		COMPONENT_WAIT,
	)
	await waitForAnimations(document.body, COMPONENT_WAIT)
}

/** Waits for an overlay to lose `show` and for its backdrop to leave. */
async function waitForClosed(element: HTMLElement): Promise<void> {
	await waitForCondition(
		`${element.id} closes`,
		() => !element.classList.contains('show') && findOverlayBackdrop() === undefined,
		COMPONENT_WAIT,
	)
}

/** Waits for a hovered or clicked trigger to name a shown panel and returns it. */
async function waitForPanel(trigger: HTMLElement): Promise<HTMLElement> {
	await waitForCondition(
		`the panel of ${trigger.textContent.trim()} shows`,
		() => readPanel(trigger)?.classList.contains('show') === true,
		{ budget: 5000 },
	)
	return requireValue(readPanel(trigger))
}

/** Waits for a trigger to drop its panel. */
async function waitForNoPanel(trigger: HTMLElement): Promise<void> {
	await waitForCondition(
		`the panel of ${trigger.textContent.trim()} goes`,
		() => readPanel(trigger) === undefined,
		{ budget: 5000 },
	)
}

/** Sizes the viewport the figures are read in. */
async function sizeFigures(): Promise<void> {
	await page.viewport(1280, 800)
}

/** Tears the showcase down and restores the viewport and the address the figures changed. */
async function restoreFigures(): Promise<void> {
	destroyShowcase()
	history.replaceState(null, '', `${location.pathname}${location.search}`)
	await page.viewport(VIEWPORT.width, VIEWPORT.height)
}

describe('component Options figures', () => {
	beforeEach(sizeFigures)
	afterEach(restoreFigures)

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
		for (let step = 0; step < 6; step += 1) {
			await pressKeys('{Tab}')
			expect(dialog.contains(document.activeElement)).toBe(true)
			if (document.activeElement !== null) seen.add(document.activeElement)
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

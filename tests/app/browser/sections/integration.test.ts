import { createRecorder, requireValue, waitForCondition } from '@orkestrel/test'
import {
	matchesColor,
	pressKeys,
	readClasses,
	readPixels,
	readRootToken,
	readStyle,
	readToken,
	render,
	sendTouch,
} from '@orkestrel/test/browser'
import {
	VENEER_ATTACH_EVENTS,
	VENEER_INTAKE_EVENTS,
	VENEER_SPLITTER_EVENTS,
	UNDECLARED_CLASS_NAMES,
} from '@src/browser'
import { ATTRIBUTE_NAMES, CLASS_NAMES, TOKEN_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import {
	EXAMPLE_SECTIONS,
	FRAGMENTS,
	OWNERSHIP,
	PACK_STORAGE,
	SECTIONS,
} from '../../../../app/browser/constants.js'
import { createExample, createSection } from '../../../../app/browser/factories.js'
import { collectFamilies, collectNames } from '../../../../app/browser/helpers.js'
import { ICONS } from '../../../../app/browser/templates.js'
import {
	readPaintedContrast,
	COMPONENT_WAIT,
	applyPack,
	applyTheme,
	buildShowcase,
	collectShownClasses,
	enterShowcaseRegion,
	readOffsetBoxes,
	readRingWidth,
	renderCatalogSection,
	resetShowcase,
	resolveSpecimen,
	waitForPaint,
} from '../../../setupBrowser.js'
import { GROUPS } from '../../../../app/browser/constants.js'
import {
	SHOWCASE_FIELD_DEPARTURES,
	SHOWCASE_FIELD_FACTS,
	auditShowcaseFields,
	collectCollapseJumps,
	collectShowcaseFields,
	matchesAutofillToken,
	mountShowcaseForFields,
	collectDepartures,
	readSectionMarkup,
	scanCaptions,
	scanFieldHints,
	scanFieldLegends,
	scanFigureForms,
	scanFigureLabels,
	scanMonthDates,
	scanReferenceTables,
	scanRelatedLine,
	scanSectionColumns,
	scanSectionLayout,
	scanSectionLead,
	scanSectionRow,
	scanStructuralLabels,
	scanStyleAttributes,
} from '../../../setupBrowser.js'

const VIEWPORT = Object.freeze({ width: innerWidth, height: innerHeight })
const REGISTRY: readonly string[] = collectNames(CLASS_NAMES)
const FAMILIES = collectFamilies(REGISTRY, OWNERSHIP)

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
	// Markdown names the language of a code block in this class, and no sheet reads it.
	'language-ts',
])
// The Combobox host ships its text input hidden so the select stands as the field until the
// engine reveals the input.
const PROGRESSIVE_INPUT = '[data-vn-combobox] > input[type="text"]'
// A palette leaves a hidden option out of its list, so a section withholds a command with the
// attribute until its script offers it.
const WITHHELD_OPTION = '[data-vn-palette] [role="option"]'
// A timer names the element that shows at its end, so the section ships that element hidden; each
// census reads the ids its section's timers name. No other element of a section is hidden.
const TIMER_FOLLOWER = '[data-vn-timer-next]'
// A Caps Lock hint ships hidden, because its sentence is false until a key event reports the lock.
const CAPS_HINT = '[data-vn-password-caps]'
// The More part of a row that folds ships hidden, because its menu holds nothing until an item folds.
const MORE_PART = '[data-vn-overflow] > [data-vn-overflow-more]'
// The control of an editor ships hidden, because its region shows and edits the value that it submits.
const EDITOR_CONTROL = '[data-vn-editor] > textarea[data-vn-editor-control]'
// The line of an empty table ships hidden beside its table, and VeneerTable shows it for no row.
const EMPTY_LINE = '.table-responsive ~ [data-vn-empty]'
// The later steps of a wizard that keeps one height ship hidden, and VeneerWizard shows each in turn.
const LEVEL_STEP = '.level > fieldset[data-vn-wizard-step]'
const UNADMITTED_HIDDEN = `[hidden]:not(${PROGRESSIVE_INPUT}, ${WITHHELD_OPTION}, ${CAPS_HINT}, ${MORE_PART}, ${EDITOR_CONTROL}, ${EMPTY_LINE}, ${LEVEL_STEP})`
// The Combobox hosts each section holds: one for each specimen of the Combobox section, and the
// Clear button's combobox figure.
const COMBOBOX_SECTIONS: ReadonlyMap<string, number> = new Map([
	['combobox', 6],
	['clear-button', 1],
])
// The withheld options each section holds: Restore the note, which follows Delete the note.
const WITHHELD_SECTIONS: ReadonlyMap<string, number> = new Map([['command-palette', 1]])
// The More parts that each section holds: one for each row that folds.
const MORE_SECTIONS: ReadonlyMap<string, number> = new Map([
	['navs-tabs', 2],
	['rich-text', 1],
])
// The hidden elements that follow a timer in each section: the next step of the five-minute timer
// and of the weekly deadline.
const TIMER_SECTIONS: ReadonlyMap<string, number> = new Map([['clock', 2]])

describe('section census', () => {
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
			const tokens = collectShownClasses(element)
			// An engine writes this class with the words of its first refusal.
			expect(
				owned.filter(
					(name) => !tokens.has(name) && name !== CLASS_NAMES.veneer.components.status.tooltip,
				),
			).toStrictEqual([])
			expect([...tokens].filter((token) => !ADMITTED.has(token))).toStrictEqual([])
			expect(element.querySelectorAll('[style]')).toHaveLength(0)
			// A figure that scrolls a table or a row sideways or truncates one line can add min-w-0, which
			// keeps it to its column.
			expect(
				[...element.querySelectorAll('figure.card')].filter(
					(figure) =>
						figure.className.replace(
							figure.querySelector('.overflow-auto, .table-responsive, .text-truncate') === null
								? ''
								: / min-w-0$/u,
							'',
						) !==
						(figure.parentElement?.matches('.row > .col.d-flex, .row > .col-lg-12.d-flex') === true
							? 'card flex-fill mb-0'
							: 'card mb-0'),
				),
			).toStrictEqual([])
			const followers = new Set(
				[...element.querySelectorAll(TIMER_FOLLOWER)].map((host) =>
					host.getAttribute('data-vn-timer-next'),
				),
			)
			const hidden = [...element.querySelectorAll(UNADMITTED_HIDDEN)]
			expect(hidden.filter(({ id }) => !followers.has(id))).toStrictEqual([])
			expect(hidden).toHaveLength(TIMER_SECTIONS.get(section.id) ?? 0)
			expect(element.querySelectorAll(`${PROGRESSIVE_INPUT}[hidden]`)).toHaveLength(
				COMBOBOX_SECTIONS.get(section.id) ?? 0,
			)
			expect(element.querySelectorAll(`${WITHHELD_OPTION}[hidden]`)).toHaveLength(
				WITHHELD_SECTIONS.get(section.id) ?? 0,
			)
			expect(element.querySelectorAll(`${CAPS_HINT}[hidden]`)).toHaveLength(
				section.id === 'password-fields' ? 1 : 0,
			)
			expect(element.querySelectorAll(`${MORE_PART}[hidden]`)).toHaveLength(
				MORE_SECTIONS.get(section.id) ?? 0,
			)
			expect(element.querySelectorAll(`${LEVEL_STEP}[hidden]`)).toHaveLength(
				section.id === 'modal' ? 2 : 0,
			)
		},
	)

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
		const palette = element.appendChild(document.createElement('div'))
		palette.setAttribute('data-vn-palette', '')
		const withheld = palette.appendChild(document.createElement('div'))
		withheld.setAttribute('role', 'option')
		withheld.hidden = true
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
		expect([...element.querySelectorAll(`${WITHHELD_OPTION}[hidden]`)]).toStrictEqual([withheld])
	})

	it('refuses a hidden element that no timer of its section names', () => {
		const section = requireValue(SECTIONS.find(({ id }) => id === 'clock'))
		const element = createSection(document, section, FAMILIES)
		const planted = element.appendChild(document.createElement('p'))
		planted.id = 'clock-late-next'
		planted.hidden = true
		const nameless = element.appendChild(document.createElement('p'))
		nameless.hidden = true
		const followers = new Set(
			[...element.querySelectorAll(TIMER_FOLLOWER)].map((host) =>
				host.getAttribute('data-vn-timer-next'),
			),
		)
		const hidden = [...element.querySelectorAll(UNADMITTED_HIDDEN)]
		expect(hidden.filter(({ id }) => followers.has(id)).map(({ id }) => id)).toStrictEqual([
			'clock-timer-next',
			'clock-deadline-next',
		])
		expect(hidden.filter(({ id }) => !followers.has(id))).toStrictEqual([planted, nameless])
	})

	it('lists every Splitter event in the order of its map', () => {
		const element = renderCatalogSection('splitter', createSection, SECTIONS, FAMILIES)
		const names = [...element.querySelectorAll('#splitter-events dt')]
		expect(names.map((name) => name.textContent.trim())).toStrictEqual(
			Object.values(VENEER_SPLITTER_EVENTS),
		)
		// Each meaning closes on whether a handler can cancel the event.
		expect(
			names.filter(
				(name) =>
					!/\. (?:Cancelable|Not cancelable)\b/u.test(name.nextElementSibling?.textContent ?? ''),
			),
		).toStrictEqual([])
	})

	it.each([
		[
			'File drop',
			'file-drop',
			'#file-drop-events',
			[...Object.values(VENEER_INTAKE_EVENTS), ...Object.values(VENEER_ATTACH_EVENTS)],
		],
	] as const)('lists every %s event in the order of its map', (_title, id, selector, events) => {
		const element = renderCatalogSection(id, createSection, SECTIONS, FAMILIES)
		const names = [...element.querySelectorAll(`${selector} dt`)]
		expect(names.map((name) => name.textContent.trim())).toStrictEqual(events)
		// Each meaning closes on whether a handler can cancel the event.
		expect(
			names.filter(
				(name) =>
					!/\.\s+(?:Cancelable|Not cancelable)\b/u.test(name.nextElementSibling?.textContent ?? ''),
			),
		).toStrictEqual([])
	})
})

describe('section specimens', () => {
	afterEach(() => resetShowcase(VIEWPORT))

	it.each([390, 1280])(
		'opens and closes every collapse panel with no jump of the page at %i px',
		async (width) => {
			await page.viewport(width, 900)
			await buildShowcase()
			const main = requireValue(document.querySelector('main'))
			const parts = [
				...SECTIONS.map((section) => createSection(document, section, FAMILIES)),
				...EXAMPLE_SECTIONS.map((example) => createExample(document, example)),
			]
			const faults = parts.flatMap((part) => {
				main.append(part)
				// A menu whose toggler hides at this width stands open and never moves.
				const jumps = [...part.querySelectorAll<HTMLElement>('.collapse')]
					.filter((panel) =>
						part.querySelector(`[data-bs-target="#${panel.id}"]`)?.checkVisibility(),
					)
					.flatMap((panel) => collectCollapseJumps(part, panel))
				part.remove()
				return jumps
			})
			expect(parts.flatMap((part) => [...part.querySelectorAll('.collapse')])).not.toStrictEqual([])
			expect(faults).toStrictEqual([])

			// A gap of the parent, a margin on the content, and a border on the panel each jump.
			const planted = document.createElement('div')
			planted.innerHTML =
				'<div class="vstack gap-3"><p>Hours</p><div id="gap" class="collapse">Gate 4</div></div><div id="margin" class="collapse"><p class="mt-3 mb-0">Gate 4</p></div><div id="border" class="collapse border">Gate 4</div><div id="padding" class="collapse"><p class="pt-3 mb-0">Gate 4</p></div>'
			main.append(planted)
			expect(
				[...planted.querySelectorAll<HTMLElement>('.collapse')].flatMap((panel) =>
					collectCollapseJumps(planted, panel),
				),
			).toStrictEqual([
				'gap opening',
				'margin opened',
				'margin closing',
				'border opening',
				'border opened',
			])
		},
	)

	it('lands each stage of the Scrollspy list group under the sticky header in the upper half of a phone view', async () => {
		await page.viewport(390, 700)
		await buildShowcase()
		await enterShowcaseRegion('Scrollspy')
		const links = [...resolveSpecimen('List group').querySelectorAll('a.list-group-item')]
		expect(links.map((link) => link.textContent)).toStrictEqual([
			'Booked',
			'Loaded',
			'At sea',
			'Berthed',
		])
		const banner = Number.parseFloat(readRootToken(TOKEN_NAMES.veneer.sticky.size))
		expect(banner).toBeLessThan(innerHeight / 2)
		for (const link of links) {
			link.scrollIntoView({ block: 'center', behavior: 'instant' })
			await waitForPaint()
			const heading = requireValue(
				document.querySelector(`${requireValue(link.getAttribute('href'))} > h2`),
			)
			expect(heading.getBoundingClientRect().top).toBeGreaterThan(innerHeight / 2)
			await userEvent.click(link)
			await waitForCondition(
				`the ${link.textContent} heading stands under the sticky header`,
				() => Math.abs(heading.getBoundingClientRect().top - banner) <= 1,
				{ budget: 5000 },
			)
		}
	})

	it('moves a section of the Reorderable outline by a finger on its grip while the page holds its scroll', async () => {
		await page.viewport(390, 844)
		await buildShowcase()
		await enterShowcaseRegion('Tree')
		const outline = requireValue(
			resolveSpecimen('Reorderable outline').querySelector('[role="tree"]'),
		)
		const [, briefing, checks] = [...outline.children]
		const grip = requireValue(briefing?.querySelector('[draggable="true"]'))
		outline.scrollIntoView({ block: 'center', behavior: 'instant' })
		await waitForPaint()
		const start = grip.getBoundingClientRect()
		const target = requireValue(checks).getBoundingClientRect()
		const x = start.width / 2
		const y = start.height / 2
		const travel = target.top + target.height * 0.75 - (start.top + y)
		const scroll = window.scrollY
		const cancels = createRecorder<readonly [Event]>()
		document.addEventListener('pointercancel', cancels.handler)
		try {
			await sendTouch('touchStart', grip, { x, y })
			for (const step of [0.25, 0.5, 0.75, 1])
				await sendTouch('touchMove', grip, { x, y: y + travel * step })
			await sendTouch('touchEnd')
		} finally {
			document.removeEventListener('pointercancel', cancels.handler)
		}
		await waitForPaint()
		expect([...outline.children].map((row) => row.textContent.trim())).toStrictEqual([
			'Departure',
			'Cargo checks',
			'Crew briefing',
			'At sea',
			'Watch rota',
			'Arrival',
		])
		expect(cancels.count).toBe(0)
		expect(window.scrollY).toBe(scroll)
	})

	it('stands every grip of the Reorderable outline in one column at the row end, in the box of a Sortable list grip, and leaves the press on the text to the row', async () => {
		await page.viewport(390, 844)
		await buildShowcase()
		await enterShowcaseRegion('Sortable list')
		const model = requireValue(
			resolveSpecimen('Returns queue').querySelector('[draggable="true"]'),
		).getBoundingClientRect()
		await enterShowcaseRegion('Tree')
		const outline = requireValue(
			resolveSpecimen('Reorderable outline').querySelector('[role="tree"]'),
		)
		const rows = [...outline.children]
		outline.scrollIntoView({ block: 'center', behavior: 'instant' })
		await waitForPaint()
		const grips = rows.map((row) => requireValue(row.lastElementChild))
		expect(grips.map((grip) => grip.getAttribute('draggable'))).toStrictEqual(
			rows.map(() => 'true'),
		)
		const boxes = grips.map((grip) => grip.getBoundingClientRect())
		expect(boxes.map(({ width, height }) => [width, height])).toStrictEqual(
			rows.map(() => [model.width, model.height]),
		)
		expect(new Set(boxes.map(({ right }) => right)).size).toBe(1)
		// The grip alone sets the row's height, as it does in a Sortable list row.
		for (const row of rows) {
			const frame = ['padding-top', 'padding-bottom', 'border-top-width', 'border-bottom-width']
				.map((property) => Number.parseFloat(readStyle(row, property)))
				.reduce((sum, length) => sum + length, 0)
			expect(row.getBoundingClientRect().height).toBeCloseTo(model.height + frame, 1)
		}
		const row = requireValue(rows[4])
		const text = document.createRange()
		text.selectNodeContents(
			requireValue([...row.childNodes].find((node) => node.textContent?.trim() === 'Watch rota')),
		)
		const place = text.getBoundingClientRect()
		const box = row.getBoundingClientRect()
		await userEvent.click(row, {
			position: {
				x: place.left - box.left + place.width / 2,
				y: place.top - box.top + place.height / 2,
			},
		})
		expect(row.hasAttribute(ATTRIBUTE_NAMES.veneer.tree.current)).toBe(true)
		expect(document.activeElement).toBe(row)
	})

	it('rings the wide table region under keyboard focus, scrolls it with the arrow keys, and holds the page still', async () => {
		await page.viewport(390, 844)
		await buildShowcase()
		await enterShowcaseRegion('Tables')
		const figure = resolveSpecimen('Wide table')
		const region = requireValue(figure.querySelector<HTMLElement>('[role="region"]'))
		expect(
			page.getByRole('region', { name: 'Carrier invoices due in 2027-01', exact: true }).elements(),
		).toStrictEqual([region])
		expect(requireValue(region.querySelector('table')).offsetWidth).toBeGreaterThan(390)
		expect(readStyle(region, 'box-shadow')).toBe('none')
		expect(readStyle(region, 'outline-style')).toBe('none')
		region.scrollIntoView({ behavior: 'instant', block: 'center' })
		// The header stands before the region in the Tab order and takes focus from script alone.
		const header = requireValue(figure.querySelector<HTMLElement>('.card-header'))
		header.tabIndex = -1
		header.focus({ preventScroll: true })
		await pressKeys('{Tab}')
		expect(document.activeElement).toBe(region)
		await waitForPaint()
		expect(readStyle(region, 'outline-style')).toBe('solid')
		expect(readPixels(region, 'outline-width')).toBe(readRingWidth(region))
		expect(
			matchesColor(readStyle(region, 'outline-color'), readToken(region, '--bs-focus-ring-color')),
		).toBe(true)
		const top = scrollY
		const size = [figure.offsetWidth, figure.offsetHeight]
		await pressKeys('{ArrowRight}')
		await waitForCondition(
			'the table scrolls sideways',
			() => region.scrollLeft > 0,
			COMPONENT_WAIT,
		)
		expect([scrollX, scrollY]).toStrictEqual([0, top])
		expect(document.documentElement.scrollWidth).toBe(document.documentElement.clientWidth)
		region.blur()
		await waitForPaint()
		expect(readStyle(region, 'outline-style')).toBe('none')
		expect([figure.offsetWidth, figure.offsetHeight]).toStrictEqual(size)
		// The hint stands at every width, because the columns outgrow the card on a wide page too.
		await page.viewport(1440, 900)
		await waitForPaint()
		expect(region.scrollWidth).toBeGreaterThan(region.clientWidth)
		expect(header.innerText).toContain('Scroll sideways')
		expect(document.documentElement.scrollWidth).toBe(document.documentElement.clientWidth)
	})

	it.each([
		['list-group', 'list-group-row-list'],
		['input-group', 'input-group-compound-field'],
		['file-drop', 'file-drop-page-drop'],
		['tables', 'tables-wide-table'],
		['spinners', 'spinners-working-line'],
		['button-states', 'button-states-save-receipt'],
		['badge', 'badge-button-count'],
		['avatars', 'avatars-icon-tile'],
		['card', 'card-footer-band'],
		['placeholders', 'placeholders-loading-block'],
		['form-state', 'form-state-save-state'],
		['buttons', 'buttons-phone-actions'],
	])(
		'carries no style attribute and only registry classes in the worked %s specimen',
		(id, figure) => {
			const template = document.createElement('template')
			template.innerHTML = requireValue(FRAGMENTS[id])
			const specimen = requireValue(template.content.querySelector(`#${figure}`))
			expect(specimen.querySelectorAll('[style]')).toHaveLength(0)
			const registry = new Set(REGISTRY)
			expect([...readClasses(specimen)].filter((name) => !registry.has(name))).toStrictEqual([])
		},
	)

	it('draws one square tile for each of the five roles from its own subtle tint, border, and emphasis ink', async () => {
		await page.viewport(390, 844)
		await buildShowcase()
		await enterShowcaseRegion('Avatars')
		const tiles = [...resolveSpecimen('Icon tile').querySelectorAll<HTMLElement>('.rounded-3.fs-5')]
		expect(tiles).toHaveLength(6)
		for (const [index, role] of [
			'primary',
			'success',
			'warning',
			'danger',
			'purple',
			'primary',
		].entries()) {
			const tile = requireValue(tiles[index])
			expect(tile.classList.contains(`bg-${role}-subtle`)).toBe(true)
			expect(tile.classList.contains(`border-${role}-subtle`)).toBe(true)
			expect(tile.classList.contains(`text-${role}-emphasis`)).toBe(true)
			expect(tile.getAttribute('aria-hidden')).toBe('true')
			expect(tile.offsetWidth).toBe(tile.offsetHeight)
			expect(tile.offsetWidth).toBe(tiles[0]?.offsetWidth)
			expect(tile.nextElementSibling?.textContent.trim()).not.toBe('')
		}
	})

	it.each([
		['default', 'light', false],
		['default', 'dark', false],
		['One Half', 'light', true],
		['One Half', 'dark', true],
	] as const)(
		'reads each icon tile over 3:1 on its own tint in the %s pack and %s mode at 390 px',
		async (_pack, mode, packed) => {
			await page.viewport(1280, 844)
			await buildShowcase()
			await enterShowcaseRegion('Avatars')
			await applyPack(packed)
			await applyTheme(mode)
			await page.viewport(390, 844)
			await waitForPaint()
			try {
				const tiles = [
					...resolveSpecimen('Icon tile').querySelectorAll<HTMLElement>('.rounded-3.fs-5'),
				]
				expect(tiles).toHaveLength(6)
				for (const tile of tiles) expect(readPaintedContrast(tile)).toBeGreaterThan(3)
				expect(
					new Set(tiles.slice(0, 5).map((tile) => readStyle(tile, 'background-color'))).size,
				).toBe(5)
			} finally {
				localStorage.removeItem(PACK_STORAGE)
			}
		},
		60_000,
	)

	it('stands the label and the value of each upright control over the middle of its bar at 390 and 1280 px', async () => {
		await page.viewport(1280, 844)
		await buildShowcase()
		await enterShowcaseRegion('Range')
		const figure = resolveSpecimen('Upright controls')
		const bars = [...figure.querySelectorAll('.range-vertical')]
		const progress = requireValue(figure.querySelector('progress'))
		expect(bars.map((bar) => bar.localName)).toStrictEqual(['input', 'progress', 'meter'])
		for (const [width, centered, off] of [
			[1280, true, []],
			[390, true, []],
			// Control: a progress bar is a block, so without its auto margins it stands at the start.
			[1280, false, ['progress']],
		] as const) {
			progress.classList.toggle('mx-auto', centered)
			await page.viewport(width, 844)
			await waitForPaint()
			const strays = bars
				.filter((bar) => {
					const box = bar.getBoundingClientRect()
					return [bar.parentElement?.firstElementChild, bar.parentElement?.lastElementChild].some(
						(part) => {
							const range = document.createRange()
							range.selectNodeContents(requireValue(part))
							const words = range.getBoundingClientRect()
							return Math.abs(words.left + words.width / 2 - box.left - box.width / 2) > 1
						},
					)
				})
				.map((bar) => bar.localName)
			expect(strays, `${width}`).toStrictEqual([...off])
		}
	}, 60_000)

	it('gives every row of each Theme colors lane of the Sortable list the role its drag class names', () => {
		const element = renderCatalogSection('sortable-list', createSection, SECTIONS, FAMILIES)
		const figure = requireValue(element.querySelector('[aria-labelledby="sortable-roles-title"]'))
		const lanes = [...figure.querySelectorAll('ul')].map((lane) => [
			Object.entries(CLASS_NAMES.veneer.modifiers.drag).flatMap(([role, name]) =>
				lane.classList.contains(name) ? [role] : [],
			),
			[...lane.children].map((row) =>
				Object.entries(CLASS_NAMES.bootstrap.components.list.group.item).flatMap(([role, name]) =>
					role !== 'base' && row.classList.contains(name) ? [role] : [],
				),
			),
		])
		expect(lanes).toStrictEqual(
			['primary', 'secondary', 'success', 'danger', 'warning', 'info', 'light', 'dark'].map(
				(role) => [[role], [[role], [role]]],
			),
		)
	})
})

describe('clipboard copy formats', () => {
	afterEach(async () => {
		localStorage.removeItem(PACK_STORAGE)
		await resetShowcase(VIEWPORT)
	})

	it.each([
		['default', 'light', false],
		['default', 'dark', false],
		['One Half', 'light', true],
		['One Half', 'dark', true],
	] as const)(
		'pastes the copied table as a table and the copied label as a picture in the %s pack and %s mode at 390 px, and moves no box',
		async (_pack, mode, packed) => {
			const root = document.documentElement
			await page.viewport(1280, 844)
			await buildShowcase()
			await enterShowcaseRegion('Clipboard copy')
			await applyPack(packed)
			await applyTheme(mode)
			await page.viewport(390, 844)
			await waitForPaint()
			const figure = resolveSpecimen('Table and picture')
			const target = requireValue(figure.querySelector<HTMLElement>('[role="textbox"]'))
			const held = [...figure.querySelectorAll('.card-body :is(p, table, img, .col)')].slice(0, -2)
			// The last two are the title and the column of the paste target, which grows by what arrives.
			const rest = readOffsetBoxes(held, figure)
			const spoken: string[] = []
			for (const [name, selector] of [
				['Copy table', 'table'],
				['Copy label', 'img'],
			] as const) {
				const button = requireValue(
					figure.querySelector<HTMLButtonElement>(`button[aria-label="${name}"]`),
				)
				const output = requireValue(
					figure.querySelector<HTMLOutputElement>(`output[for="${button.id}"]`),
				)
				await page.elementLocator(button).click()
				await waitForCondition(`${name} reports its result`, () => output.value !== '')
				spoken.push(output.value)
				expect(document.activeElement).toBe(button)
				expect(button.textContent.trim()).toBe('Copied')
				expect(readPaintedContrast(button)).toBeGreaterThan(4.5)
				// The result word widens the button into the free space of its row, and moves nothing else.
				expect(readOffsetBoxes(held, figure)).toStrictEqual(rest)
				target.focus()
				await pressKeys('{Control>}a{/Control}{Control>}v{/Control}')
				await waitForCondition(`${name} arrives`, () => target.querySelector(selector) !== null)
			}
			expect(spoken).toStrictEqual(['Copied', 'Copied'])
			const picture = requireValue(target.querySelector('img'))
			await picture.decode()
			const drawn = requireValue(figure.querySelector('img'))
			expect([picture.naturalWidth, picture.naturalHeight]).toStrictEqual([
				drawn.naturalWidth,
				drawn.naturalHeight,
			])
			expect(target.scrollWidth).toBeLessThanOrEqual(target.clientWidth)
			for (const width of [390, 1280]) {
				await page.viewport(width, 844)
				await waitForPaint()
				expect(root.scrollWidth).toBe(root.clientWidth)
				const frame = requireValue(figure.querySelector('.card-body')).getBoundingClientRect()
				expect(
					held
						.map((part) => part.getBoundingClientRect())
						.filter((box) => box.left < frame.left || box.right > frame.right),
				).toStrictEqual([])
			}
			expect(
				[...figure.querySelectorAll('.card-body :is(p, th, td), figcaption span')]
					.filter((element) => readPaintedContrast(element) < 4.5)
					.map((element) => element.outerHTML),
			).toStrictEqual([])
		},
		60_000,
	)

	it.each(['clipboard-copy', 'file-drop'])(
		'carries no style attribute and only registry and glyph classes in the section %s',
		(id) => {
			const template = document.createElement('template')
			template.innerHTML = requireValue(FRAGMENTS[id])
			const admitted = new Set([...REGISTRY, ...ICON_TOKENS])
			expect(template.content.querySelectorAll('[style]')).toHaveLength(0)
			expect(
				[...readClasses(template.content)].filter((name) => !admitted.has(name)),
			).toStrictEqual([])
		},
	)
})

describe('section standard', () => {
	it.each([
		[1, 'the top-level elements and their order', scanSectionLayout],
		[2, 'the class list of the root row', scanSectionRow],
		[3, 'the columns of the root row', scanSectionColumns],
		[4, 'the Related line', scanRelatedLine],
		[6, 'the registry lead', scanSectionLead],
		[7, 'the form of each figure', scanFigureForms],
		[8, 'the label of each figure', scanFigureLabels],
		[9, 'the caption of each figure', scanCaptions],
		[10, 'the form of each reference table', scanReferenceTables],
		[11, 'the structural labels', scanStructuralLabels],
		[14, 'the absence of a style attribute', scanStyleAttributes],
		[17, 'the form of each date', scanMonthDates],
		[20, 'the hint of each field', scanFieldHints],
		[21, 'the gap under the title of a field group', scanFieldLegends],
	] as const)('holds rule %i, %s, in every reference section', (_rule, _subject, scan) => {
		const readings = readSectionMarkup(GROUPS, FRAGMENTS)
		expect(readings.map(({ section }) => section.id).toSorted()).toStrictEqual(
			Object.keys(FRAGMENTS).toSorted(),
		)
		const departures = collectDepartures(readings, scan)
		expect(departures, `departures:\n${departures.join('\n')}`).toStrictEqual([])
	})

	it('sets autofill tokens on own-detail fields and autocomplete off on record fields across reference sections', () => {
		const emails = Object.entries(FRAGMENTS)
			.flatMap(([section, markup]) => {
				const template = document.createElement('template')
				template.innerHTML = markup
				return [...template.content.querySelectorAll('input[type="email"]')].map((field) => [
					section,
					field.id,
					field.getAttribute('autocomplete'),
				])
			})
			.toSorted(([leftSection, leftId], [rightSection, rightId]) =>
				`${leftSection}:${leftId}`.localeCompare(`${rightSection}:${rightId}`),
			)
		expect(emails).toStrictEqual([
			['cart', 'cart-email', 'email'],
			['floating-labels', 'floating-labels-email', 'email'],
			['form-controls', 'form-controls-email', 'email'],
			['form-layout', 'form-layout-email', 'email'],
			['form-layout', 'form-layout-letter', 'email'],
			['form-layout', 'form-layout-work', 'email'],
			['form-state', 'form-state-email', 'email'],
			['form-wizard', 'form-wizard-checkout-email', 'email'],
			['heroes', 'heroes-sign-up-email', 'email'],
			['input-group', '', 'off'],
			['newsletter', 'newsletter-bar-email', 'email'],
			['newsletter', 'newsletter-card-email', 'email'],
			['newsletter', 'newsletter-prompt-email', 'email'],
			['newsletter', 'newsletter-topics-email', 'email'],
			['prelaunch', 'prelaunch-launch-email', 'email'],
			['questionnaire', 'questionnaire-office-mail', 'off'],
			['reboot', 'reboot-disabled-email', 'off'],
			['reboot', 'reboot-email', 'off'],
			['reboot', 'reboot-readonly-email', 'off'],
		])
		const checked = [
			['form-layout', 'form-layout-person', 'name'],
			['form-layout', 'form-layout-company', 'organization'],
			['search-bar', 'search-bar-facts-from', 'off'],
			['search-bar', 'search-bar-facts-to', 'off'],
			['search-bar', 'search-bar-facts-date', 'off'],
			['buttons', 'buttons-inputs-count', 'off'],
			['progress', 'progress-label-stops', 'off'],
			['progress', 'progress-range-pallets', 'off'],
			['floater', 'floater-note-input', 'off'],
		] as const
		expect(
			checked.map(([section, id]) => {
				const template = document.createElement('template')
				template.innerHTML = requireValue(FRAGMENTS[section])
				return [section, id, template.content.querySelector(`#${id}`)?.getAttribute('autocomplete')]
			}),
		).toStrictEqual(checked.map(([section, id, token]) => [section, id, token]))
		const ownNamedOff = Object.entries(FRAGMENTS)
			.flatMap(([section, markup]) => {
				const template = document.createElement('template')
				template.innerHTML = markup
				return [
					...template.content.querySelectorAll(
						'input[autocomplete="off"]:not([type="radio"], [type="checkbox"])',
					),
				].flatMap((field) => {
					const label =
						(field.id === ''
							? null
							: template.content.querySelector(`label[for="${field.id}"]`)?.textContent) ??
						field.getAttribute('aria-label') ??
						''
					return /\b(?:your|full|first|last|work)\s+name\b|^name\b|\bemail\b/iu.test(label.trim())
						? [[section, field.id, label.trim()]]
						: []
				})
			})
			.toSorted(([leftSection, leftId], [rightSection, rightId]) =>
				`${leftSection}:${leftId}`.localeCompare(`${rightSection}:${rightId}`),
			)
		expect(ownNamedOff).toStrictEqual([
			['input-group', '', 'Recipient email'],
			['questionnaire', 'questionnaire-driver-1-name', 'Name'],
			['questionnaire', 'questionnaire-driver-2-name', 'Name'],
			['questionnaire', 'questionnaire-office-mail', 'Invoice email'],
			['reboot', 'reboot-disabled-email', 'Contact email (disabled)'],
			['reboot', 'reboot-email', 'Contact email (required)'],
			['reboot', 'reboot-readonly-email', 'Contact email (read only)'],
		])
	})
})

describe('showcase field matrix audit', () => {
	it('fails for a planted select of 3 options in a form, an unstated field, orphan facts, and a stale accepted departure', () => {
		const root = render(`
			<form>
				<label for="planted-service">Service level</label>
				<select id="planted-service" name="service" class="form-select" autocomplete="off">
					<option value="standard">Standard</option>
					<option value="express">Express</option>
					<option value="overnight">Overnight</option>
				</select>
				<label for="planted-extra">Extra note</label>
				<input id="planted-extra" name="extra" type="text" class="form-control" autocomplete="off" />
				<label for="planted-clean">Account</label>
				<input id="planted-clean" name="account" type="text" class="form-control" autocomplete="off" />
			</form>
		`)
		try {
			const observed = collectShowcaseFields('planted', root)
			const audit = auditShowcaseFields(
				observed,
				{
					planted: {
						service: { answer: 'choice', own: false },
						account: { answer: 'text', own: false },
						phantom: { answer: 'text', own: false },
					},
				},
				[
					{
						line: 'planted | account | inputs-1 | type=text | <absent>',
						state: 'ruled',
						cause: 'page',
						reason: 'Planted departure that no longer departs.',
					},
				],
			)
			expect(audit.unexpected).toEqual([
				'planted | service | inputs-68 | control=radios | select',
				'planted | service | fields-22 | task=Pick one of a few | Choose one of a short list',
				'planted | service | inputs-68 | type=radio | <absent>',
			])
			expect(audit.unstated).toEqual(['planted | extra'])
			expect(audit.orphan).toEqual(['planted | phantom'])
			expect(audit.stale).toEqual(['planted | account | inputs-1 | type=text | <absent>'])
		} finally {
			root.remove()
		}
	})

	it('reads an intake file input, a tagger host, a one-time code input, a calendar carrier, and split table checkboxes', () => {
		const root = render(`
			<form>
				<div data-vn-intake="probe-papers" data-vn-attach>
					<label for="probe-papers">Papers</label>
					<input id="probe-papers" name="papers" type="file" class="d-none" tabindex="-1" multiple />
					<ul data-vn-files></ul>
				</div>
				<div data-vn-tagger>
					<label for="probe-tags">Recipients</label>
					<select id="probe-tags" name="tags" multiple autocomplete="off" hidden></select>
					<div class="form-control tags">
						<ul data-vn-tokens></ul>
						<input class="tags-input" type="text" inputmode="email" role="combobox" autocomplete="off" />
					</div>
					<div class="dropdown-menu" popover="manual">
						<div role="listbox">
							<div role="option" data-vn-value="a@example.test">Alice</div>
						</div>
					</div>
				</div>
				<label for="probe-code">Code from the message</label>
				<input
					id="probe-code"
					name="code"
					type="text"
					class="form-control form-control-code"
					inputmode="numeric"
					autocomplete="one-time-code"
				/>
				<div id="probe-calendar" data-vn-calendar data-vn-calendar-ranged aria-label="Window"></div>
				<input type="hidden" name="window" />
				<table>
					<tbody>
						<tr>
							<td><label><input type="checkbox" name="alerts" value="a" /><span>Arrivals by email</span></label></td>
							<td><label><input type="checkbox" name="alerts" value="b" autocomplete="off" /><span>Delays by email</span></label></td>
						</tr>
					</tbody>
				</table>
			</form>
		`)
		try {
			const observed = collectShowcaseFields('probe', root)
			expect(observed.map((entry) => entry.field)).toEqual([
				'papers',
				'tags',
				'code',
				'window',
				'Arrivals by email',
				'Delays by email',
			])
			const audit = auditShowcaseFields(
				observed,
				{
					probe: {
						papers: { answer: 'files', screened: true },
						tags: { answer: 'emails' },
						code: { answer: 'code' },
						window: { answer: 'date', paired: true, marked: true, own: false },
						'Arrivals by email': { answer: 'flag', place: 'cell' },
						'Delays by email': { answer: 'flag', place: 'cell' },
					},
				},
				[],
			)
			expect(audit.departures).toEqual([
				'probe | Delays by email | inputs-23 | autocomplete=<absent> | off',
			])
			expect(audit.unstated).toEqual([])
			expect(audit.orphan).toEqual([])
			expect(matchesAutofillToken('organization')).toBe(true)
			expect(matchesAutofillToken('shipping street-address')).toBe(true)
			expect(matchesAutofillToken('off')).toBe(false)
			expect(matchesAutofillToken(undefined)).toBe(false)
		} finally {
			root.remove()
		}
	})

	it('matches every field across EXAMPLE_SECTIONS and PAGE_SECTIONS against inputs.md and fields.md', async () => {
		const started = performance.now()
		const mounted = await mountShowcaseForFields()
		try {
			const audit = auditShowcaseFields(
				mounted.observed,
				SHOWCASE_FIELD_FACTS,
				SHOWCASE_FIELD_DEPARTURES,
			)
			const elapsed = Math.round(performance.now() - started)
			expect(elapsed).toBeLessThan(60_000)
			expect(audit.observed.length).toBe(148)
			expect(audit.unstated).toEqual([])
			expect(audit.orphan).toEqual([])
			expect(audit.stale).toEqual([])
			expect(audit.unexpected).toEqual([])
		} finally {
			mounted.destroy()
		}
	})
})
